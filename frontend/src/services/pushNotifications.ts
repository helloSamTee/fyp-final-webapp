/**
 * Web Push Notification Service
 *
 * Handles browser push notification subscription/unsubscription
 * and registration with the backend API.
 *
 * Flow:
 * 1. Request Notification permission from the user
 * 2. Ensure the PWA service worker is registered
 * 3. Subscribe to the browser's PushManager with our VAPID public key
 * 4. Send the PushSubscription object to our backend for storage
 */

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
import { IS_MOCK_MODE } from "@/services/mockMode";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string;
const PUSH_SERVICE_WORKER_PATH = "/sw-push.js";
let serviceWorkerRegistrationPromise: Promise<ServiceWorkerRegistration> | null = null;

/**
 * Check if the browser supports push notifications.
 */
export function isPushSupported(): boolean {
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

/**
 * Get current notification permission state.
 */
export function getNotificationPermission(): NotificationPermission {
  if (!("Notification" in window)) return "denied";
  return Notification.permission;
}

/**
 * Request notification permission from the user.
 * Returns the permission result.
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!("Notification" in window)) return "denied";
  return Notification.requestPermission();
}

/**
 * Ensure the browser has an active service worker registration before we attempt to
 * subscribe to push messages. VitePWA does not register the generated worker unless
 * this helper is invoked, so the push manager would otherwise never become ready.
 */
async function getOrRegisterServiceWorker(): Promise<ServiceWorkerRegistration> {
  if (!("serviceWorker" in navigator)) {
    throw new Error("Service workers are not supported in this browser");
  }

  if (!serviceWorkerRegistrationPromise) {
    serviceWorkerRegistrationPromise = (async () => {
      const existingRegistration = await navigator.serviceWorker.getRegistration();
      if (existingRegistration) {
        await navigator.serviceWorker.ready;
        return existingRegistration;
      }

      const registration = await navigator.serviceWorker.register(PUSH_SERVICE_WORKER_PATH, {
        scope: "/",
      });

      await navigator.serviceWorker.ready;
      return registration;
    })();
  }

  return serviceWorkerRegistrationPromise;
}

/**
 * Subscribe to push notifications and register the subscription with our backend.
 *
 * @param authToken - JWT token for authenticated API calls
 * @param districtId - The district_id to associate with this push subscription
 * @returns The PushSubscription object, or null on failure
 */
export async function subscribeToPushNotifications(
  authToken: string,
  districtId: string,
  threshold: string,
): Promise<PushSubscription | null> {
  if (IS_MOCK_MODE) return null;
  if (!isPushSupported()) {
    console.warn("[Push] Push notifications not supported in this browser");
    return null;
  }

  if (!VAPID_PUBLIC_KEY) {
    console.warn("[Push] VITE_VAPID_PUBLIC_KEY not configured");
    return null;
  }

  // Request permission
  const permission = await requestNotificationPermission();
  if (permission !== "granted") {
    console.warn("[Push] Notification permission denied");
    return null;
  }

  try {
    // Get the service worker registration (with timeout to avoid hanging)
    const registration = await Promise.race([
      getOrRegisterServiceWorker(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Service worker not ready within 10s")), 10000)
      ),
    ]);

    // Subscribe to push
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });

    // Send subscription to backend
    const success = await registerPushSubscription(authToken, subscription, districtId, threshold);
    if (!success) {
      // Unsubscribe if backend registration failed
      await subscription.unsubscribe();
      return null;
    }

    console.log("[Push] Successfully subscribed to push notifications");
    return subscription;
  } catch (error) {
    console.error("[Push] Failed to subscribe:", error);
    return null;
  }
}

/**
 * Unsubscribe from push notifications and remove the subscription from backend.
 *
 * @param authToken - JWT token for authenticated API calls
 * @param districtId - The district_id to unsubscribe from
 */
export async function unsubscribeFromPushNotifications(
  authToken: string,
  districtId: string
): Promise<boolean> {
  if (IS_MOCK_MODE) return true;
  if (!isPushSupported()) return false;

  try {
    const registration = await getOrRegisterServiceWorker();
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      // Remove from backend
      await deregisterPushSubscription(authToken, subscription.endpoint, districtId);
      // Don't unsubscribe from browser — user might have other district subscriptions
    }

    return true;
  } catch (error) {
    console.error("[Push] Failed to unsubscribe:", error);
    return false;
  }
}

/**
 * Check if the user currently has an active push subscription.
 */
export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;

  try {
    const registration = await getOrRegisterServiceWorker();
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

// --- Backend API calls ---

async function registerPushSubscription(
  authToken: string,
  subscription: PushSubscription,
  districtId: string,
  threshold: string,
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/push-subscriptions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        district_id: districtId,
        threshold: threshold,
      }),
    });

    if (!response.ok) {
      console.error("[Push] Backend registration failed:", response.status);
      return false;
    }

    return true;
  } catch (error) {
    console.error("[Push] Backend registration error:", error);
    return false;
  }
}

async function deregisterPushSubscription(
  authToken: string,
  endpoint: string,
  districtId: string
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/push-subscriptions`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        endpoint,
        district_id: districtId,
      }),
    });

    return response.ok;
  } catch (error) {
    console.error("[Push] Backend deregistration error:", error);
    return false;
  }
}

// --- Utilities ---

/**
 * Convert a URL-safe base64 string to a Uint8Array (for applicationServerKey).
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
