// Partagé par le jeu, le compteur et le classement (même historique, mêmes règles)
const PC=(()=>{
 const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
 const N=['2','3','4','5','6','7','8','9','10','Valet','Dame','Roi','As'],PL=['2','3','4','5','6','7','8','9','10','Valets','Dames','Rois','As'];
 const de=r=>(r===12?'d’':'de ')+PL[r];
 const label=(c,h)=>[()=>'carte haute '+N[h],()=>'paire '+de(h),()=>'double paire',()=>'brelan '+de(h),()=>'suite',()=>'couleur',()=>'full',()=>'carré '+de(h),()=>h===12?'quinte flush royale':'quinte flush'][c]();
 const rules=()=>({fm:2,rs:1,bo:1,...get('pcj-rules',{})});
 // une manche : d = [[joueurA, joueurB, points de A]], best = plus grosse main
 function record(id,src,players,round,data){const all=get('pcj-games',[]),old=all.find(g=>g.id===id),rd={...(old?.rd||{})};
  if(data)rd[round]=data;for(const k in rd)if(+k>round)delete rd[k];
  const g={id,src,r:round,p:players,rd},rest=all.filter(x=>x.id!==id);if(round>0)rest.unshift(g);rest.sort((a,b)=>b.id-a.id);put('pcj-games',rest.slice(0,200))}
 return{get,put,label,rules,record}
})();
