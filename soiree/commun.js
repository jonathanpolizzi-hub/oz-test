const SB='https://pypvwsoujoyjclnguphb.supabase.co',KEY='sb_publishable_A2gwINuR6XH0xa4kwJJt8w_Lu6JNIXw';
const acc=()=>{try{return JSON.parse(localStorage.getItem('gs-acc'))}catch(e){return null}};
const api=(fn,b)=>fetch(SB+'/functions/v1/'+fn,{method:'POST',headers:{'content-type':'application/json',apikey:KEY},body:JSON.stringify(b)}).then(r=>r.json()).catch(()=>({error:'net'}));
// enregistre la partie terminée dans l'historique des joueurs qui ont un compte
let kept='';
function keepGame(game,winner,score){const a=acc(),k=S.gid+score;if(!a||kept===k)return;kept=k;
 api('soiree',{a:'save',id:a.id,key:a.key,game,ref:S.gid,players:S.players.filter(p=>!p.id.startsWith('bot')).map(p=>p.name),uids:S.players.map(p=>p.u).filter(Boolean),winner,score})}
// qui tient la partie : la plus récente reprise gagne
function judge(p,S,host,me){if(!S)return'take';const e=p.epoch||0,m=S.epoch||0;if(e>m)return'take';if(e<m)return host?'answer':'ignore';
 if(host)return p.host!==me&&p.host<me?'take':'ignore';return !S.host||p.host<=S.host?'take':'ignore'}
function twoTap(btn,label,fn){if(btn.dataset.armed){delete btn.dataset.armed;fn();return}const old=btn.innerHTML;btn.dataset.armed=1;btn.textContent=label;setTimeout(()=>{if(btn.dataset.armed){delete btn.dataset.armed;btn.innerHTML=old}},3000)}
