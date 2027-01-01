// Compte (prénom seul, gardé sur ce téléphone), amis et notifications
const AMIS=(()=>{
 const URL_FN='https://pypvwsoujoyjclnguphb.supabase.co/functions/v1/amis',KEY='sb_publishable_A2gwINuR6XH0xa4kwJJt8w_Lu6JNIXw';
 const get=()=>{try{return JSON.parse(localStorage.getItem('pcj-compte'))}catch(e){return null}};
 const call=b=>fetch(URL_FN,{method:'POST',headers:{'content-type':'application/json',apikey:KEY},body:JSON.stringify(b)}).then(r=>r.json()).catch(()=>({error:'net'}));
 const act=(a,x)=>{const c=get();return c?call({a,id:c.id,key:c.key,...x}):Promise.resolve({error:'compte'})};
 const register=async name=>{const d=await call({a:'register',name});if(d.id){try{localStorage.setItem('pcj-compte',JSON.stringify({id:d.id,key:d.key}));localStorage.setItem('pcj-n0',d.name)}catch(e){}}return d};
 const ios=/iP(hone|ad|od)/.test(navigator.userAgent),installed=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches;
 const bytes=s=>Uint8Array.from(atob((s+'='.repeat((4-s.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
 const canRing=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
 async function ring(vapid,ask){if(!canRing())return false;
  if(Notification.permission!=='granted'&&(!ask||await Notification.requestPermission()!=='granted'))return false;
  try{const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(vapid)});
   return !(await act('subscribe',{sub:sub.toJSON()})).error}catch(e){return false}}
 const login=async(name,pin)=>{const d=await call({a:'login',name,pin});if(d.id){try{localStorage.setItem('pcj-compte',JSON.stringify({id:d.id,key:d.key}));localStorage.setItem('pcj-n0',d.name)}catch(e){}}return d};
 // recopie sur cet appareil les parties du compte ; vrai si la liste a changé
 function sync(seats){let changed=false;try{const list=JSON.parse(localStorage.getItem('pcj-tables'))||[];for(const s of seats||[]){if(!list.includes(s.code)){list.push(s.code);localStorage.setItem('pcj-me-'+s.code,JSON.stringify({code:s.code,id:s.pid,key:s.seat}));changed=true}}if(changed)localStorage.setItem('pcj-tables',JSON.stringify(list))}catch(e){}return changed}
 // présence : tant que le jeu est ouvert à l'écran, mes amis me voient connecté
 const beat=()=>{if(!document.hidden&&get())act('ping')};
 setTimeout(beat,500);setInterval(beat,45000);document.addEventListener('visibilitychange',beat);
 return{login,sync,get,call,act,register,ios,installed,canRing,ring}
})();
