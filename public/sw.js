// Minimal service worker — just enough for installability. The collector app's offline work is
// already owned by the IndexedDB write-queue in lib/client/zd-api.ts; this isn't a cache layer,
// so every request simply passes through to the network.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => event.respondWith(fetch(event.request)));
