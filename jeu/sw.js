// toujours la version en ligne d'abord ; la copie locale sert sans réseau (mode test)
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open('pc1').then(k=>k.put(u.pathname,c))}return r}).catch(()=>caches.match(u.pathname).then(r=>r||Response.error())))});
