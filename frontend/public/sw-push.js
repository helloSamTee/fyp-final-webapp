/**
 * Push Notification Service Worker Handler
 *
 * This file is imported by VitePWA's generated service worker.
 * It handles incoming push events and notification click interactions.
 */

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle incoming push notifications
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch {
    data = {
      title: "Banjir Intelligence",
      body: event.data.text(),
    };
  }

  const title = data.title || "Banjir Intelligence";
  const options = {
    body: data.body || "New flood update available",
    icon: "/icon-192x192.png",
    badge: "/icon-192x192.png",
    tag: data.tag || "flood-alert",
    renotify: true,
    data: {
      url: data.url || "/",
      district_id: data.district_id || null,
      type: data.type || "alert",
    },
    actions: data.actions || [],
    vibrate: [200, 100, 200],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Handle notification click — open the app to the relevant page
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = event.notification.data?.url || "/";

  // Handle action button clicks (e.g., "View Details", "Dismiss")
  if (event.action === "view") {
    event.waitUntil(clients.openWindow(url));
    return;
  }

  if (event.action === "dismiss") {
    return; // Just close
  }

  // Default click — focus existing window or open new one
  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        // Try to focus on an existing window
        for (const client of windowClients) {
          if (client.url.includes(self.location.origin) && "focus" in client) {
            client.navigate(url);
            return client.focus();
          }
        }
        // Open a new window
        return clients.openWindow(url);
      })
  );
});

// Handle notification close (optional analytics)
self.addEventListener("notificationclose", (_event) => {
  // Could send analytics about dismissed notifications
});
