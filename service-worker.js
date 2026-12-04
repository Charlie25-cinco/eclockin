const CACHE_NAME = 'ojt-dtr-pwa-v4';
const APP_SHELL = new URL('./', self.registration.scope).href;
const INDEX = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE_NAME)
        .then(cache => cache.addAll([APP_SHELL, INDEX, new URL('manifest.webmanifest', APP_SHELL).href, new URL('icon.svg', APP_SHELL).href]))
        .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(
        keys.filter(key => key.startsWith('ojt-dtr-pwa-') && key !== CACHE_NAME)
            .map(key => caches.delete(key))
    )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (request.mode === 'navigate' && url.origin === self.location.origin && url.href.startsWith(self.registration.scope)) {
        event.respondWith((async () => {
            const cache = await caches.open(CACHE_NAME);
            try {
                const response = await fetch(request);
                if (response.ok) {
                    try { await cache.put(request, response.clone()); } catch (error) { console.warn(error); }
                }
                return response;
            } catch {
                return (await cache.match(request)) || (await cache.match(INDEX)) || new Response('Offline', {status: 503});
            }
        })());
        return;
    }
    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok || response.type === 'opaque') {
            try { await cache.put(request, response.clone()); } catch (error) { console.warn(error); }
        }
        return response;
    })());
});
