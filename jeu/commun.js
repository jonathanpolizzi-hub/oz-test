// Partagé par le jeu, le compteur et le classement (même historique, mêmes règles)
const PC=(()=>{
 // remise à zéro du 30 déc. 2026 : efface une seule fois les parties d'essai gardées sur le téléphone
 try{if(!localStorage.getItem('pcj-zero')){['pcj-games','pcj-live','pc-hist','pc-game'].forEach(k=>localStorage.removeItem(k));localStorage.setItem('pcj-zero','1')}}catch(e){}
 const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
 const N=['2','3','4','5','6','7','8','9','10','Valet','Dame','Roi','As'],PL=['2','3','4','5','6','7','8','9','10','Valets','Dames','Rois','As'];
 const de=r=>(r===12?'d’':'de ')+PL[r];
 const label=(c,h)=>[()=>'carte haute '+N[h],()=>'paire '+de(h),()=>'double paire',()=>'brelan '+de(h),()=>'suite',()=>'couleur',()=>'full',()=>'carré '+de(h),()=>h===12?'quinte flush royale':'quinte flush'][c]();
 const rules=()=>({fm:2,rs:1,pv:0,...get('pcj-rules',{})});
 // identifiant secret de cet appareil pour le carnet commun
 const pid=()=>{let v=get('pcj-pid',null);if(!v){v=Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join('');put('pcj-pid',v)}return v};
 // valeur du point en centimes (0 = on joue pour les points)
 const euro=c=>(c/100).toFixed(2).replace('.',',')+' €',money=c=>(c>0?'+':'')+euro(c);
 function valueSelect(sel,free,value,change){const V=[0,5,10,20,50,100,200];
  sel.innerHTML=V.map(c=>'<option value="'+c+'">'+(c?'1 point = '+euro(c):'Sans argent (juste les points)')+'</option>').join('')+'<option value="x">Autre montant…</option>';
  const read=()=>sel.value==='x'?Math.max(0,Math.min(100000,Math.round(parseFloat(String(free.value).replace(',','.'))*100)||0)):+sel.value;
  if(V.includes(value))sel.value=value;else{sel.value='x';free.value=value/100}
  free.hidden=sel.value!=='x';sel.onchange=()=>{free.hidden=sel.value!=='x';change()};free.oninput=change;return read}
 // qui doit combien à qui, avec le moins de versements possible
 function debts(players,pv){const due=players.filter(p=>p.s<0).map(p=>({n:p.n,c:-p.s*pv})).sort((a,b)=>b.c-a.c),get_=players.filter(p=>p.s>0).map(p=>({n:p.n,c:p.s*pv})).sort((a,b)=>b.c-a.c),out=[];
  let i=0,j=0;while(pv&&i<due.length&&j<get_.length){const c=Math.min(due[i].c,get_[j].c);out.push({from:due[i].n,to:get_[j].n,c});due[i].c-=c;get_[j].c-=c;if(!due[i].c)i++;if(!get_[j].c)j++}return out}
 // les comptes entre deux personnes : chaque partie ajoute sa dette, sans jamais redistribuer entre les autres
 function owed(list,me){const t={},add=(a,b,c)=>{const[x,y,v]=a<b?[a,b,c]:[b,a,-c],k=x+'\u0000'+y;t[k]=(t[k]||0)+v};
  list.forEach(g=>{if(g.pay)add(g.pay.from,g.pay.to,-g.pay.c);else if(g.pv)debts(g.p,g.pv).forEach(d=>add(d.from,d.to,d.c))});
  return Object.entries(t).filter(([,v])=>v).map(([k,v])=>{const[x,y]=k.split('\u0000');return v>0?{from:x,to:y,c:v}:{from:y,to:x,c:-v}}).filter(d=>!me||d.from===me||d.to===me).sort((a,b)=>b.c-a.c)}
 // une manche : d = [[joueurA, joueurB, points de A]], best = plus grosse main
 function record(id,src,players,round,data,pv){const all=get('pcj-games',[]),old=all.find(g=>g.id===id),rd={...(old?.rd||{})};
  if(data)rd[round]=data;for(const k in rd)if(+k>round)delete rd[k];
  const g={id,src,r:round,p:players,rd,pv:pv||0},rest=all.filter(x=>x.id!==id);if(round>0)rest.unshift(g);rest.sort((a,b)=>b.id-a.id);put('pcj-games',rest.slice(0,1000));return g}
 // soldes en centimes : gains des parties, corrigés des remboursements notés
 function balances(list){const t={};list.forEach(g=>{if(g.pay){t[g.pay.from]=(t[g.pay.from]||0)+g.pay.c;t[g.pay.to]=(t[g.pay.to]||0)-g.pay.c}else if(g.pv)g.p.forEach(p=>t[p.n]=(t[p.n]||0)+p.s*g.pv)});
  return Object.entries(t).map(([n,s])=>({n,s}))}
 // enregistre (ou annule avec r:0) un remboursement sur ce téléphone
 function savePay(x){const l=get('pcj-games',[]).filter(g=>g.id!==x.id);if(x.r)l.push(x);l.sort((a,b)=>b.id-a.id);put('pcj-games',l.slice(0,1000))}
 // groupes : gardés sur le serveur, le code dans le lien sert de clé
 const URL_SB='https://pypvwsoujoyjclnguphb.supabase.co',KEY='sb_publishable_A2gwINuR6XH0xa4kwJJt8w_Lu6JNIXw',FN=URL_SB+'/functions/v1/poker';
 const acc=()=>{try{return JSON.parse(localStorage.getItem('pcj-compte'))||undefined}catch(e){return undefined}};
 const call=body=>fetch(FN,{method:'POST',headers:{'content-type':'application/json',apikey:KEY},body:JSON.stringify({...body,acc:acc()})}).then(r=>r.json()).catch(()=>({error:'net'}));
 const text=t=>String(t??'').replace(/[<>&"]/g,'').trim().slice(0,24),code=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,12);
 const groups=()=>get('pcj-groups',[]).filter(g=>code(g.c));
 function addGroup(g){if(!g||!code(g.c))return;const l=groups().filter(x=>x.c!==code(g.c));l.push({c:code(g.c),n:text(g.n)||'Groupe'});l.sort((a,b)=>a.n.localeCompare(b.n));put('pcj-groups',l);if(get('pcj-group',null)===null)put('pcj-group',code(g.c))}
 const leave=c=>{put('pcj-groups',groups().filter(g=>g.c!==c));if(get('pcj-group','')===c)put('pcj-group','')};
 function groupSelect(sel){const l=groups(),cur=get('pcj-group','');
  sel.innerHTML='<option value="">Sans groupe</option>'+l.map(g=>'<option value="'+g.c+'">Groupe : '+text(g.n)+'</option>').join('')+'<option value="+">Créer ou rejoindre un groupe…</option>';
  sel.value=l.some(g=>g.c===cur)?cur:'';sel.onchange=()=>{if(sel.value==='+')location.href='classement.html#groupes';else put('pcj-group',sel.value)}}
 return{acc,owed,pid,balances,savePay,get,put,label,rules,record,euro,money,valueSelect,debts,call,text,code,groups,addGroup,leave,groupSelect}
})();
