import { useMemo, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Bell, LogIn } from "lucide-react";
import { useI18n } from "@/hooks/useI18n";
import { useFloodData } from "@/hooks/useFloodData";
import { useAuth } from "@/hooks/useAuth";
import type { AlertSubscription } from "@/lib/types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { SubscriptionForm } from "./SubscriptionForm";
import { ActiveChannelsList } from "./ActiveChannelsList";
import { IS_MOCK_MODE } from "@/services/mockMode";
import { subscribeToPushNotifications, unsubscribeFromPushNotifications } from "@/services/pushNotifications";

const ALERT_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
const SERVER_TIMEOUT = 10000; // 10 seconds

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeout: number
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

export function AlertsPage() {
  const { t } = useI18n();
  const { districts } = useFloodData();
  const { isAuthenticated, isLoading, getIdToken, signIn } = useAuth();
  const [subscriptions, setSubscriptions] = useState<AlertSubscription[]>([]);
  const [isLoadingSubscriptions, setIsLoadingSubscriptions] = useState(false);

  // Fetch subscriptions from server API on page load when authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      setSubscriptions([]);
      return;
    }

    // Mock mode: subscriptions live in local state only, no server fetch
    if (IS_MOCK_MODE) return;
    let cancelled = false;

    async function fetchServerSubscriptions() {
      setIsLoadingSubscriptions(true);
      try {
        const token = await getIdToken();
        if (!token || cancelled) return;

        const response = await fetchWithTimeout(
          `${ALERT_API_BASE_URL}/subscriptions`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
          SERVER_TIMEOUT
        );

        if (!response.ok) {
          throw new Error(`Server responded with status ${response.status}`);
        }

        const data: AlertSubscription[] = await response.json();
        if (!cancelled) {
          setSubscriptions(data);
        }
      } catch {
        if (!cancelled) {
          toast.error("Could not load subscriptions from server.");
          setSubscriptions([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSubscriptions(false);
        }
      }
    }

    fetchServerSubscriptions();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, getIdToken]);

  // Derive unique states and district-by-state mapping from flood data
  const { states, districtsByState } = useMemo(() => {
    const stateSet = new Set<string>();
    const mapping: Record<string, string[]> = {};

    for (const district of districts) {
      stateSet.add(district.state);
      if (!mapping[district.state]) {
        mapping[district.state] = [];
      }
      if (!mapping[district.state].includes(district.name)) {
        mapping[district.state].push(district.name);
      }
    }

    const sortedStates = Array.from(stateSet).sort();
    for (const state of sortedStates) {
      mapping[state]?.sort();
    }

    return { states: sortedStates, districtsByState: mapping };
  }, [districts]);

  async function handleSubscribe(
    subscription: Omit<AlertSubscription, "subscriptionId" | "createdAt">
  ): Promise<{ success: boolean }> {
    const newSubscription: AlertSubscription = {
      ...subscription,
      subscriptionId: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    if (IS_MOCK_MODE) {
      setSubscriptions((prev) => [...prev, newSubscription]);
      return { success: true };
    }
    try {
      const token = await getIdToken();
      if (!token) {
        toast.error("Unable to authenticate. Please sign in again.");
        return { success: false };
      }

      const url = `${ALERT_API_BASE_URL}/subscriptions`;

      const response = await fetchWithTimeout(
        url,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(newSubscription),
        },
        SERVER_TIMEOUT
      );

      if (!response.ok) {
        const errorBody = await response.text().catch(() => "");
        console.error("[AlertsPage] Server error:", response.status, errorBody);
        throw new Error(`Server responded with status ${response.status}: ${errorBody}`);
      }

      // Register push notification if enabled
      if (subscription.pushEnabled) {
        const districtId = `${subscription.state}#${subscription.district}`;
        const threshold = subscription.threshold;
        const pushSub = await subscribeToPushNotifications(token, districtId, threshold);
        if (!pushSub) {
          toast.warning("Subscription saved, but push notifications could not be enabled. Check browser permissions.");
        }
      }

      setSubscriptions((prev) => [...prev, newSubscription]);
      return { success: true };
    } catch (err) {
      console.error("[AlertsPage] Subscription failed:", err);
      toast.error("Could not save subscription. Please try again.");
      return { success: false };
    }
  }

  const handleDelete = useCallback(
    async (id: string) => {
      if (IS_MOCK_MODE) {
        setSubscriptions((prev) => prev.filter((sub) => sub.subscriptionId !== id));
        return;
      }
      try {
        const token = await getIdToken();
        if (!token) {
          toast.error("Unable to authenticate. Please sign in again.");
          return;
        }

        // Find the subscription to check if push was enabled
        const targetSub = subscriptions.find((sub) => sub.subscriptionId === id);

        const response = await fetchWithTimeout(
          `${ALERT_API_BASE_URL}/subscriptions/${id}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
          SERVER_TIMEOUT
        );

        if (!response.ok) {
          throw new Error(`Server responded with status ${response.status}`);
        }

        // Deregister push subscription if it was enabled
        if (targetSub?.pushEnabled) {
          const districtId = `${targetSub.state}#${targetSub.district}`;
          await unsubscribeFromPushNotifications(token, districtId);
        }

        setSubscriptions((prev) => prev.filter((sub) => sub.subscriptionId !== id));
      } catch {
        toast.error("Could not delete subscription. Please try again.");
      }
    },
    [getIdToken, subscriptions]
  );

  // Show sign-in prompt when not authenticated
  if (!isLoading && !isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 px-4 text-center">
        <div className="w-16 h-16 rounded-full bg-teal-50 flex items-center justify-center">
          <Bell className="w-8 h-8 text-teal-600" />
        </div>
        <h2 className="text-lg font-semibold text-gray-800">{t("alerts.title")}</h2>
        <p className="text-sm text-gray-500 max-w-xs">
          Sign in to manage your flood alert subscriptions. Your subscriptions are saved to your account and synced across devices.
        </p>
        <button
          onClick={signIn}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
        >
          <LogIn className="w-4 h-4" />
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("alerts.title")}</h1>
        <p className="text-muted-foreground">{t("alerts.subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subscription Form */}
        <Card>
          <CardHeader>
            <CardTitle>{t("alerts.title")}</CardTitle>
          </CardHeader>
          <CardContent>
            <SubscriptionForm
              states={states}
              districtsByState={districtsByState}
              existingSubscriptions={subscriptions}
              onSubmit={handleSubscribe}
            />
          </CardContent>
        </Card>

        {/* Active Channels List */}
        <Card>
          <CardHeader>
            <CardTitle>{t("channels.title")}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingSubscriptions ? (
              <p className="text-sm text-muted-foreground">Loading subscriptions...</p>
            ) : (
              <ActiveChannelsList
                subscriptions={subscriptions}
                onDelete={handleDelete}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
