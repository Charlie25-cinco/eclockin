const CACHE_NAME = 'ojt-dtr-pwa-v32';
const APP_SHELL = new URL('./', self.registration.scope).href;
const INDEX = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE_NAME)
        .then(cache => cache.addAll([APP_SHELL, INDEX, new URL('manifest.webmanifest', APP_SHELL).href, new URL('icon.svg', APP_SHELL).href, new URL('icons/theme-christmas.svg', APP_SHELL).href, new URL('icons/theme-halloween.svg', APP_SHELL).href, new URL('icons/theme-dry.svg', APP_SHELL).href, new URL('icons/theme-rainy.svg', APP_SHELL).href, new URL('icons/ornament-christmas.svg', APP_SHELL).href, new URL('icons/pattern-christmas.svg', APP_SHELL).href, new URL('icons/ornament-halloween.svg', APP_SHELL).href, new URL('icons/pattern-halloween.svg', APP_SHELL).href, new URL('icons/ornament-dry.svg', APP_SHELL).href, new URL('icons/pattern-dry.svg', APP_SHELL).href, new URL('icons/ornament-rainy.svg', APP_SHELL).href, new URL('icons/pattern-rainy.svg', APP_SHELL).href, new URL('manifest-christmas.webmanifest', APP_SHELL).href, new URL('manifest-halloween.webmanifest', APP_SHELL).href, new URL('manifest-dry.webmanifest', APP_SHELL).href, new URL('manifest-rainy.webmanifest', APP_SHELL).href, new URL('icons/ornament-christmas-1.svg', APP_SHELL).href, new URL('icons/ornament-christmas-2.svg', APP_SHELL).href, new URL('icons/ornament-christmas-3.svg', APP_SHELL).href, new URL('icons/trim-christmas.svg', APP_SHELL).href, new URL('icons/ornament-halloween-1.svg', APP_SHELL).href, new URL('icons/ornament-halloween-2.svg', APP_SHELL).href, new URL('icons/ornament-halloween-3.svg', APP_SHELL).href, new URL('icons/trim-halloween.svg', APP_SHELL).href, new URL('icons/ornament-dry-1.svg', APP_SHELL).href, new URL('icons/ornament-dry-2.svg', APP_SHELL).href, new URL('icons/ornament-dry-3.svg', APP_SHELL).href, new URL('icons/trim-dry.svg', APP_SHELL).href, new URL('icons/ornament-rainy-1.svg', APP_SHELL).href, new URL('icons/ornament-rainy-2.svg', APP_SHELL).href, new URL('icons/ornament-rainy-3.svg', APP_SHELL).href, new URL('icons/trim-rainy.svg', APP_SHELL).href]))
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
    // Refresh native installation metadata and icons online with offline fallback.
    if(url.origin===self.location.origin && url.href.startsWith(self.registration.scope) && (/\.webmanifest$/.test(url.pathname)||/\/(?:icon\.svg|icons\/theme-[^/]+\.svg)$/.test(url.pathname))){
        event.respondWith((async()=>{
            const cache=await caches.open(CACHE_NAME);
            try{const response=await fetch(request,{cache:'no-cache'});if(response.ok){try{await cache.put(request,response.clone());}catch(error){console.warn(error);}return response;}return (await cache.match(request))||response;}catch{return (await cache.match(request))||new Response('Offline',{status:503});}
        })());return;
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

self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const existing=windows.find(c=>c.url.startsWith(self.registration.scope));if(existing){await existing.focus();existing.postMessage({type:'OPEN_NOTIFICATIONS'});return;}await self.clients.openWindow(new URL('./?notifications=1',self.registration.scope).href);})());});
