const CACHE_NAME = 'wisdom-camp-v1';

// 1. Install Phase
self.addEventListener('install', event => {
    self.skipWaiting(); // Forces the browser to immediately activate the new version
});

// 2. Activate Phase
self.addEventListener('activate', event => {
    event.waitUntil(clients.claim());
});

// 3. Fetch Phase (Required by Chrome/Safari to trigger the "Install" button)
// This strictly passes requests to the network so your Google data is always live!
self.addEventListener('fetch', event => {
    event.respondWith(
        fetch(event.request).catch(() => caches.match(event.request))
    );
});