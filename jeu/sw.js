// toujours la version en ligne d'abord ; la copie locale sert sans réseau (mode test)
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open('pc1').then(k=>k.put(u.pathname,c))}return r}).catch(()=>caches.match(u.pathname).then(r=>r||Response.error())))});
// invitation d'un ami
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}
 e.waitUntil(self.registration.showNotification(d.title||'Poker chinois',{body:d.body||'Un ami t’invite à jouer',icon:'icon-192.png',data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=e.notification.data?.url||'./';
 e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const w=l[0];return w?w.navigate(url).then(c=>(c||w).focus()).catch(()=>clients.openWindow(url)):clients.openWindow(url)}))});
