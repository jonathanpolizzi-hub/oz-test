// Partagé par le jeu, le compteur et le classement (même historique, mêmes règles)
const PC=(()=>{
 const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
 const N=['2','3','4','5','6','7','8','9','10','Valet','Dame','Roi','As'],PL=['2','3','4','5','6','7','8','9','10','Valets','Dames','Rois','As'];
 const de=r=>(r===12?'d’':'de ')+PL[r];
 const label=(c,h)=>[()=>'carte haute '+N[h],()=>'paire '+de(h),()=>'double paire',()=>'brelan '+de(h),()=>'suite',()=>'couleur',()=>'full',()=>'carré '+de(h),()=>h===12?'quinte flush royale':'quinte flush'][c]();
 const rules=()=>({fm:2,rs:1,bo:1,pv:0,...get('pcj-rules',{})});
 // valeur du point en centimes (0 = on joue pour les points)
 const euro=c=>(c/100).toFixed(2).replace('.',',')+' €',money=c=>(c>0?'+':'')+euro(c);
 function valueSelect(sel,free,value,change){const V=[0,5,10,20,50,100,200];
  sel.innerHTML=V.map(c=>'<option value="'+c+'">'+(c?'1 point = '+euro(c):'Valeur du point : aucune (juste les points)')+'</option>').join('')+'<option value="x">Autre montant…</option>';
  const read=()=>sel.value==='x'?Math.max(0,Math.min(100000,Math.round(parseFloat(String(free.value).replace(',','.'))*100)||0)):+sel.value;
  if(V.includes(value))sel.value=value;else{sel.value='x';free.value=value/100}
  free.hidden=sel.value!=='x';sel.onchange=()=>{free.hidden=sel.value!=='x';change()};free.oninput=change;return read}
 // qui doit combien à qui, avec le moins de versements possible
 function debts(players,pv){const due=players.filter(p=>p.s<0).map(p=>({n:p.n,c:-p.s*pv})).sort((a,b)=>b.c-a.c),get_=players.filter(p=>p.s>0).map(p=>({n:p.n,c:p.s*pv})).sort((a,b)=>b.c-a.c),out=[];
  let i=0,j=0;while(pv&&i<due.length&&j<get_.length){const c=Math.min(due[i].c,get_[j].c);out.push({from:due[i].n,to:get_[j].n,c});due[i].c-=c;get_[j].c-=c;if(!due[i].c)i++;if(!get_[j].c)j++}return out}
 // une manche : d = [[joueurA, joueurB, points de A]], best = plus grosse main
 function record(id,src,players,round,data,pv){const all=get('pcj-games',[]),old=all.find(g=>g.id===id),rd={...(old?.rd||{})};
  if(data)rd[round]=data;for(const k in rd)if(+k>round)delete rd[k];
  const g={id,src,r:round,p:players,rd,pv:pv||0},rest=all.filter(x=>x.id!==id);if(round>0)rest.unshift(g);rest.sort((a,b)=>b.id-a.id);put('pcj-games',rest.slice(0,200))}
 return{get,put,label,rules,record,euro,money,valueSelect,debts}
})();
