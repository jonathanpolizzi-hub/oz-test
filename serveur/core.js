// Règles du jeu côté serveur (copie automatique de celles de la page)
const R=[],S=[],CAP=[3,5,5];
const rnd=n=>{const a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;do crypto.getRandomValues(a);while(a[0]>=lim);return a[0]%n};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const rank=c=>c%13,suit=c=>c/13|0;
// valeur d'une ligne : [combinaison, hauteurs…]
function val(cs){if(!cs.length)return[0];const n=new Array(13).fill(0);cs.forEach(c=>n[rank(c)]++);
 const g=[];for(let r=12;r>=0;r--)if(n[r])g.push([n[r],r]);g.sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
 const k=g.map(x=>x[1]),five=cs.length===5,fl=five&&cs.every(c=>suit(c)===suit(cs[0]));let st=-1;
 if(five&&g.length===5){if(k[0]-k[4]===4)st=k[0];else if(k[0]===12&&k[1]===3)st=3}
 if(st>=0&&fl)return[8,st];if(g[0][0]===4)return[7,...k];if(g[0][0]===3&&g[1]&&g[1][0]===2)return[6,...k];
 if(fl)return[5,...k];if(st>=0)return[4,st];if(g[0][0]===3)return[3,...k];
 if(g[0][0]===2)return[g[1]&&g[1][0]===2?2:1,...k];return[0,...k]}
function cmp(a,b){for(let i=0;i<Math.max(a.length,b.length);i++){const x=a[i]??-1,y=b[i]??-1;if(x!==y)return x>y?1:-1}return 0}
function bonus(v,k){const[c,h]=v;if(k===0)return c===1?Math.max(0,h-3):c===3?10+h:0;if(k===1&&c===3)return 2;const b={4:2,5:4,6:6,7:10,8:h===12?25:15}[c]||0;return k===1?b*2:b}
function judge(b){const v=b.map(val),foul=cmp(v[0],v[1])>0||cmp(v[1],v[2])>0;return{v,foul,roy:foul?0:v.reduce((t,x,k)=>t+bonus(x,k),0)}}
function duel(a,b){if(a.foul&&b.foul)return 0;if(a.foul)return -6-b.roy;if(b.foul)return 6+a.roy;return[0,1,2].reduce((s,k)=>s+cmp(a.v[k],b.v[k]),0)+a.roy-b.roy}
function fantasy(j,was,mode,rs){const[t,m,b]=j.v;if(j.foul||mode===0)return null;if(was)return rs!==0&&was.s<2&&(m[0]>=6||b[0]>=7)?{n:14,s:2}:null;
 if(t[0]===3||(t[0]===1&&t[1]>=10))return{n:mode===1?14:t[0]===3?17:t[1]+4,s:1};return null}
// explication en clair de la Fantasy, à partir de la décision déjà prise
function why(j,was,now,mode,rs){if(mode===0)return'';const t=j.v[0];
 if(!was)return now?'Entre en Fantasy : '+(t[0]===3?'brelan':'paire de Dames ou mieux')+' en haut':'';
 if(j.foul)return'En Fantasy, a sauté : c’est fini';
 if(now)return'2e Fantasy : '+(j.v[2][0]>=7?'carré ou mieux en bas':'full ou mieux au milieu');
 if(rs===0)return'Fantasy finie (rester : non)';
 if(was.s>=2)return'Déjà 2 Fantasy de suite : jamais 3';
 return'Pas de 2e Fantasy : il fallait full au milieu ou carré en bas'}
// joueurs fictifs : essaient des placements et imaginent la suite
const strength=(v,k)=>(v[0]*13+(v[1]??0))*[.02,.03,.04][k];
function placements(cards,board,need){const out=[];(function go(i,b,used){if(used===need){out.push(b);return}if(i>=cards.length||cards.length-i<need-used)return;
 for(let k=0;k<3;k++)if(b[k].length<CAP[k]){const n=b.map(x=>x.slice());n[k].push(cards[i]);go(i+1,n,used+1)}go(i+1,b,used)})(0,board,0);return out}
function rollout(b,deck){const f=b.map(x=>x.slice());let p=0;const pool=deck.slice();
 for(let k=2;k>=0;k--)while(f[k].length<CAP[k]){const i=p+rnd(pool.length-p),c=pool[i];pool[i]=pool[p];pool[p++]=c;f[k].push(c)}
 const j=judge(f);return j.foul?-9:j.roy+j.v.reduce((t,v,k)=>t+strength(v,k),0)+(j.v[0][0]===1&&j.v[0][1]>=10?6:0)}
function botPlace(board,cards,need,unseen){const opts=placements(cards,board,need),n=need===5?30:100;let best,top=-1e9;
 for(const o of opts){let s=0;for(let i=0;i<n;i++)s+=rollout(o,unseen);if(s>top){top=s;best=o}}return best}
function botFantasy(cards){let best,top=-1e9;for(let i=0;i<8000;i++){const d=shuffle(cards.slice()),f=[d.slice(0,3),d.slice(3,8),d.slice(8,13)];
  if(cmp(val(f[1]),val(f[2]))>0)[f[1],f[2]]=[f[2],f[1]];const j=judge(f);if(j.foul)continue;
  const s=j.roy+j.v.reduce((t,v,k)=>t+strength(v,k),0)+(j.v[1][0]>=6?5:0);if(s>top){top=s;best=f}}
 return best||[cards.slice(0,3),cards.slice(3,8),cards.slice(8,13)]}
const clean=t=>String(t??'').replace(/[<>&"]/g,'').trim().slice(0,12);
const sign=n=>(n>0?'+':'')+n,publish=()=>{},saveGame=()=>{};
const newId=(l=12)=>Array.from({length:l},()=>'abcdefghjkmnpqrstuvwxyz23456789'[rnd(31)]).join('');
let G=null,V=null,put=[],sel=null,vkey='',online=false,isGuest=false;
const count=p=>p.board.flat().length;
const needOf=(p,i)=>G.done||p.sub||p.off?0:p.f?13:i!==G.cur?0:count(p)===0?5:2;
const deal=n=>G.deck.splice(0,n);
const sortHand=h=>h.sort((a,b)=>rank(b)-rank(a)||a-b);
function botAct(p){
 if(p.f){p.pending=botFantasy(p.hand);p.sub=true;return}
 const n=count(p)===0?5:2,seen=new Set([...p.hand,...p.dis,...G.P.filter(q=>!q.f).flatMap(q=>q.board.flat())]);
 return botPlace(p.board,p.hand,n,[...Array(52).keys()].filter(c=>!seen.has(c)))}
// joueur déconnecté : sa main saute
const juge=p=>p.out?{v:[[0],[0],[0]],foul:true,roy:0}:judge(p.board);
function forfeit(i){const p=G.P[i];p.out=true;p.sub=true;p.pending=null;p.dis.push(...p.hand);p.hand=[];
 if(G.cur===i||G.cur===null&&G.P.every(q=>q.off||!q.f||q.sub))nextTurn();else publish()}
function newRound(){G.v=2;G.deck=shuffle([...Array(52).keys()]);G.done=false;G.res=null;G.rounds++;G.cur=null;
 // on tourne dans l'ordre de la table ; le premier à parler change à chaque donne
 G.pos=(G.rounds-1)%G.P.length-1;
 // à 4 ou 5 : trois jouent, les autres se reposent à tour de rôle ; tant qu'il y a une Fantaisie, les mêmes rejouent
 const garde=G.P.some(p=>p.f&&!p.off&&!p.absent);if(!garde)G.rot=(G.rot??G.rounds-2)+1;
 G.P.forEach((p,i)=>{const n=G.P.length;// un nouveau venu n'entre jamais sur une donne de Fantaisie : il attend une donne normale
  if(!garde){p.off=(i-G.rot%n+n)%n>=3;p.late=false}else if(p.late)p.off=true;p.board=[[],[],[]];p.dis=[];p.hand=[];p.sub=false;p.pending=null;p.out=false});
 // un déconnecté ne reçoit pas de cartes ; un joueur au repos le remplace
 const ici=G.P.filter(p=>!p.absent).length;G.P.forEach(p=>{if(G.P.length<=3&&!(garde&&p.late))p.off=false;if(p.absent){p.off=true;p.f=null}});
 for(const p of G.P)if(p.off&&!p.absent&&!(garde&&p.late)&&G.P.filter(q=>!q.off).length<Math.min(garde?2:3,ici))p.off=false;
 G.P.forEach(p=>{if(p.f&&!p.off){p.hand=sortHand(deal(p.f.n));if(p.bot)botAct(p)}});
 nextTurn()}
function nextTurn(){const n=G.P.length;G.cur=null;
 for(let k=1;k<=n;k++){const i=(G.pos+k)%n,p=G.P[i];if(!p.off&&!p.out&&!p.f&&count(p)<13){G.pos=i;G.cur=i;p.hand=sortHand(deal(count(p)===0?5:3));break}}
 if(G.cur===null&&G.P.every(p=>p.off||!p.f||p.sub)){G.P.forEach(p=>{if(p.f&&p.pending){p.board=p.pending;p.pending=null}});return finish()}
 publish();botLater()}
const botLater=()=>{};
function place(p,board){p.board=board;p.dis.push(...p.hand.filter(c=>!board.flat().includes(c)));p.hand=[]}
function submit(i,cards){const p=G.P[i];if(!p||G.done||p.sub||p.off||!(p.f||i===G.cur)||!Array.isArray(cards)||cards.length!==needOf(p,i))return false;
 const b=p.board.map(r=>r.slice()),used=new Set();
 for(const x of cards){if(!p.hand.includes(x.c)||used.has(x.c)||!b[x.k]||b[x.k].length>=CAP[x.k])return false;used.add(x.c);b[x.k].push(x.c)}
 if(p.f){p.pending=b;p.sub=true;p.dis.push(...p.hand.filter(c=>!used.has(c)));p.hand=[];
   if(G.cur===null&&G.P.every(q=>q.off||!q.f||q.sub)){nextTurn()}else publish();return true}
 place(p,b);nextTurn();return true}
function finish(){G.done=true;G.fin=Date.now();G.cur=null;const J=G.P.map(juge);if(G.nb)J.forEach(j=>j.roy=0);const pts=G.P.map(()=>0),lines=[];
 for(let a=0;a<J.length;a++)for(let b=a+1;b<J.length;b++){if(G.P[a].off||G.P[b].off)continue;const s=duel(J[a],J[b]);pts[a]+=s;pts[b]-=s;lines.push(G.P[a].name+' / '+G.P[b].name+' : '+sign(s))}
 const avant=G.P.map(p=>p.f);
 G.P.forEach((p,i)=>{p.score+=pts[i];if(!p.off)p.f=fantasy(J[i],p.f,G.mode,G.rs);p.hand=[]});
 // les dernières donnes, pour pouvoir vérifier après coup (cartes et raison de la Fantasy)
 G.hist=[...(G.hist||[]),{r:G.rounds,p:G.P.flatMap((p,i)=>p.off?[]:[{n:p.name,s:pts[i],b:p.board.map(x=>x.slice()),foul:J[i].foul,fan:p.f?p.f.n:0,why:why(J[i],avant[i],p.f,G.mode,G.rs)}])}].slice(-15);
 G.res={lines,rows:G.P.map((p,i)=>({n:p.name,off:p.off,pts:pts[i],foul:!p.off&&J[i].foul,out:!!p.out,roy:p.off?0:J[i].roy,fan:p.f?p.f.n:0}))};
 saveGame({id:G.id,r:G.rounds,p:G.P.map(p=>({n:p.name,s:p.score}))});publish()}
function viewOf(i){const me=G.P[i];return{t:'game',me:i,id:G.id,round:G.rounds,done:G.done,reste:G.done&&G.fin?Math.max(0,20000-(Date.now()-G.fin)):null,res:G.res,cur:G.cur,need:needOf(me,i),nb:G.nb,pv:G.pv,hand:me.sub?[]:me.hand,
 wait:G.P.filter(p=>p.f&&!p.sub&&!p.off).map(p=>p.name),
 P:G.P.map((p,j)=>{let b=(j===i||me.sub)&&p.pending?p.pending:p.board;
  // Fantasy validée : plus de retour possible, on peut donc voir les jeux des autres
  if(j!==i&&!p.off&&!G.done&&!me.sub&&(p.f||(me.f&&!me.off)))b=(p.f?[[],[],[]]:b).map((r,k)=>p.f?Array(CAP[k]).fill(-1):r.map(()=>-1));
  return{name:p.name,bot:!!p.bot,late:!!p.late,off:p.off,out:!!p.out,score:p.score,fan:p.f?p.f.n:0,board:b}})}}

const HAND=(c,h)=>{const N=['2','3','4','5','6','7','8','9','10','Valet','Dame','Roi','As'],PL=['2','3','4','5','6','7','8','9','10','Valets','Dames','Rois','As'],de=(h===12?'d’':'de ')+PL[h];
 return['carte haute '+N[h],'paire '+de,'double paire','brelan '+de,'suite','couleur','full','carré '+de,h===12?'quinte flush royale':'quinte flush'][c]};
// résumé d'une donne terminée, pour l'historique du groupe
function summary(){const J=G.P.map(juge),d=[];let best=null;
 for(let a=0;a<J.length;a++)for(let b=a+1;b<J.length;b++)if(!G.P[a].off&&!G.P[b].off)d.push([G.P[a].name,G.P[b].name,G.nb?duel({...J[a],roy:0},{...J[b],roy:0}):duel(J[a],J[b])]);
 J.forEach((j,i)=>{if(!G.P[i].off&&!j.foul)j.v.forEach((v,k)=>{const pts=bonus(v,k);if(pts&&(!best||pts>best.pts))best={n:G.P[i].name,pts,t:HAND(v[0],v[1])+' ('+['haut','milieu','bas'][k]+')'}})});
 return{id:G.id,r:G.rounds,p:G.P.map(p=>({n:p.name,s:p.score})),pv:G.pv||0,data:{d,best}}}
const setG=g=>{G=g},botTurn=()=>{const p=G.P[G.cur];place(p,botAct(p));nextTurn()};
export{summary,setG,forfeit,newRound,submit,botTurn,viewOf,newId,clean};
