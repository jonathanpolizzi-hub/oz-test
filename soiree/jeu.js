// Qui suis-je, Le menteur, L'intrus, Tu préfères : écran du joueur
const $=i=>document.getElementById(i),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const COL=['#ff9500','#007aff','#af52de','#34c759','#ff2d55','#5ac8fa','#ff3b30','#5856d6'],TEAM=['🟠 Orange','🟣 Violets'];
const onoff=[[false,'Non'],[true,'Oui']],secs=a=>a.map(x=>[x,x+' s']),nbs=a=>a.map(x=>[x,String(x)]);
const GAMES={
qui:{name:'Qui suis-je ?',icon:'❓',opts:[['cat','Catégorie',[['tout','🎲 Tout'],['celebrites','⭐ Stars'],['cinema','🎬 Cinéma'],['musique','🎵 Musique'],['sport','⚽ Sport'],['fictifs','🦸 Héros'],['objets','☂️ Objets'],['animaux','🦒 Animaux']]],['level','Niveau',[[0,'Facile'],[1,'Difficile']]],['du','⏳',[[120,'2 min'],[180,'3 min'],[300,'5 min']]],['rounds','Manches',nbs([1,3,5])],['teams','En équipes',onoff]],
 rules:[['🎭','Chacun a un personnage'],['👀','Tu vois ceux des autres, pas le tien'],['🙋','Pose des questions : oui ou non'],['🏆','Trouve vite : plus de points']]},
menteur:{name:'Le menteur',icon:'🤥',opts:[['du','⏳',secs([45,60,90])],['rounds','Manches',nbs([3,5,10])]],
 rules:[['🙋','Une question sur toi'],['🤥','Un seul joueur invente'],['👉','Votez : qui ment ?'],['🏆','Trouvé : 1 point. Sinon le menteur gagne']]},
intrus:{name:'L’intrus',icon:'🕵️',opts:[['level','Niveau',[['facile','Facile'],['difficile','Difficile']]],['rounds','Manches',nbs([3,5,8])],['du','⏳',secs([30,45,60])],['many','2 intrus à 7 joueurs',onoff],['guess','L’intrus devine le mot',onoff]],
 rules:[['🤫','Chacun a un mot secret'],['🕵️','Un joueur a un autre mot'],['🗣️','Chacun dit un indice'],['👉','Votez : qui est l’intrus ?']]},
prefere:{name:'Tu préfères ?',icon:'🤔',opts:[['cat','Catégorie',[['tout','🎲 Tout'],['humour','😂 Humour'],['absurde','🤪 Absurde'],['quotidien','🏠 Quotidien'],['extreme','🔥 Extrême'],['culture','📚 Culture'],['insolite','👽 Insolite']]],['rounds','Questions',nbs([5,10,15])],['du','⏳',secs([30,45,60])],['points','Point à la minorité',onoff]],
 rules:[['👆','Choisis en secret'],['👀','Regarde les choix des autres'],['💬','Explique le tien']]}};
const q=new URLSearchParams(location.search);const G=GAMES[q.get('j')]?q.get('j'):'qui';
let code=location.hash.slice(1),sess=get('jeu:'+code),V=null,endAt=0,myName=acc()?.name||get('gs-name',''),busy=false,ch=null,sb=null,last='',gone='',chosen=get('opts:'+G,{}),screen='home';
try{sb=supabase.createClient(SB,KEY)}catch(e){}
document.title=GAMES[G].name;
const title='<h1>'+GAMES[G].name+'</h1>';
const rules=()=>'<div class="how">'+GAMES[G].rules.map(r=>'<p><i>'+r[0]+'</i>'+r[1]+'</p>').join('')+'</div>';
const img=(n,cls)=>'<img class="art '+(cls||'')+'" src="img/'+n+'.png" alt="">';
function setup(){const d={qui:{cat:'tout',level:0,du:180,rounds:3,teams:false},menteur:{du:60,rounds:5},intrus:{level:'facile',rounds:3,du:30,many:true,guess:false},prefere:{cat:'tout',rounds:10,du:30,points:false}}[G];// un ancien réglage gardé sur le téléphone et qui n'existe plus reprend la valeur normale
 for(const[k,,vals]of GAMES[G].opts)if(!vals.some(v=>v[0]===chosen[k]))delete chosen[k];chosen={...d,...chosen}}
setup();
function paint(html){const open=[...document.querySelectorAll('#body details')].map(d=>d.open),typed=$('in')?.value,focus=document.activeElement?.id==='in';
 $('body').innerHTML=html;document.querySelectorAll('#body details').forEach((d,i)=>d.open=!!open[i]);
 if($('in')&&typed!==undefined&&$('in').dataset.k===paint.k){$('in').value=typed;if(focus)$('in').focus()}paint.k=$('in')?.dataset.k}
const nameInput=()=>'<input id="in" data-k="name" maxlength="12" placeholder="Prénom" value="'+esc(myName)+'">';
function local(){ // écrans avant d'être dans une partie
 $('manage').hidden=$('panel').hidden=$('paused').hidden=true;
 if(screen==='join')return paint(img(G)+nameInput()+'<button class="go big" data-do="join">▶︎</button>'+(gone?'<p class="say">'+gone+'</p>':'')+rules());
 if(screen==='set'){const opt=([k,label,vals])=>'<h2>'+label+'</h2><div class="opt">'+vals.map((v,i)=>'<button data-opt="'+k+'" data-i="'+i+'" class="'+(chosen[k]===v[0]?'on':'')+'">'+v[1]+'</button>').join('')+'</div>';
  return paint(img(G)+nameInput()+'<button class="go big" data-do="create">▶︎</button><details><summary class="ico gear" aria-label="Réglages">⚙️</summary>'+GAMES[G].opts.map(opt).join('')+'</details>')}
 paint(title+img(G)+'<button class="go big" data-do="new">▶︎</button>'+rules())}
async function api2(b){const r=await api('jeux',b);$('net').textContent='.';$('net').classList.toggle('ok',r.error!=='net');return r}
function take(r){if(r.error){if(r.error==='net')return;const why={partie:'Partie introuvable',exclu:'Tu n’es plus dans la partie',plein:'Partie complète',finie:'Partie terminée'}[r.error]||'Réessaie';gone=why;V=null;sess=null;put('jeu:'+code,null);screen='join';return local()}
 if(V&&r.view.gid===V.gid&&r.view.step<V.step)return;V=r.view;endAt=Date.now()+V.left;render()}
async function poll(){if(!sess||busy)return;busy=true;try{take(await api2({a:'view',code,...sess}))}finally{busy=false}}
const ping=()=>ch&&ch.send({type:'broadcast',event:'maj',payload:{}});
async function send(t,v,id){if(!sess)return;navigator.vibrate&&navigator.vibrate(30);const r=await api2({a:'act',code,...sess,t,v,id,step:V?.step});take(r);if(r.changed)ping()}
function listen(){if(!sb||ch)return;ch=sb.channel('jx-'+code);ch.on('broadcast',{event:'maj'},()=>setTimeout(poll,Math.random()*250)).subscribe(s=>{if(s==='SUBSCRIBED')ping()})}
async function enter(kind){const n=($('in')?.value||'').trim()||(kind==='create'?'Hôte':'Ami');myName=n;put('gs-name',n);put('opts:'+G,chosen);
 const b=document.querySelector('[data-do="'+kind+'"]');if(b){b.disabled=true;b.textContent='…'}
 const r=await api2(kind==='create'?{a:'create',game:G,name:n,u:acc()?.id,opts:chosen}:{a:'join',code,name:n,u:acc()?.id});
 if(r.error){gone={partie:'Partie introuvable',plein:'Partie complète',finie:'Partie terminée',net:'Pas de réseau'}[r.error]||'Réessaie';return local()}
 code=r.view.code;sess={pid:r.pid,key:r.key};put('jeu:'+code,sess);try{history.replaceState(null,'','?j='+G+'#'+code)}catch(e){}gone='';listen();take(r);ping()}
const link=()=>location.origin+location.pathname+'?j='+G+'#'+code;
const wa=()=>'<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent('Rejoins ma partie « '+GAMES[G].name+' » : '+link())+'">Inviter</a>';
const P=id=>V.players.find(p=>p.id===id)||{name:'?'};
const N=id=>esc(P(id).name);
const color=id=>COL[Math.max(0,V.players.findIndex(p=>p.id===id))%8];
// pastille d'un joueur : la couleur et la première lettre, faciles à reconnaître
const av=(id,extra,cls)=>'<span class="av '+(cls||'')+(P(id).on?'':' away')+'"><i style="background:'+color(id)+'">'+esc([...P(id).name][0].toUpperCase())+(extra?'<u>'+extra+'</u>':'')+'</i>'+N(id)+'</span>';
const row=(ids,f)=>'<div class="avs">'+ids.map(id=>f?f(id):av(id)).join('')+'</div>';
const waiting=done=>row(V.players.filter(p=>!V.ids||V.ids.includes(p.id)).map(p=>p.id),id=>av(id,done.includes(id)?'✓':'',done.includes(id)?'ok':'wait'));
const scores=gain=>V.opts.teams?'<div class="teams">'+[0,1].map(i=>'<div class="t'+i+'"><b>'+V.teamPts[i]+'</b></div>').join('')+'</div>':
 row([...V.players].sort((a,b)=>b.pts-a.pts).map(p=>p.id),id=>'<span class="sco">'+av(id,gain&&gain[id]?'+'+gain[id]:'')+'<b>'+P(id).pts+'</b></span>');
const isHost=()=>V.me===V.host;
const nextBtn=(extra)=>isHost()||extra?'<button class="go big" data-t="next">▶︎</button>':'<div class="emo">⏳</div>';
// l'organisateur peut toujours avancer depuis l'écran, sans chercher dans le menu
const skip=(t)=>isHost()?'<button class="small" data-t="'+(t||'force')+'">⏭ Passer</button>':'';
const spect=()=>'<div class="emo">👀</div><p class="say">Bientôt à toi</p>';
const who=(id,word)=>'<div class="who pop">'+av(id,'','xl')+(word?'<p class="say">'+word+'</p>':'')+'</div>';
const field=(k,ph,max,act)=>'<input id="in" data-k="'+k+'" maxlength="'+max+'" placeholder="'+ph+'" enterkeyhint="send"><button class="green big" data-do="'+act+'">✓</button>';
const VIEWS={
qui(){const ids=Object.keys(V.secrets),reveal=V.phase==='reveal',mine=V.done[V.me];
 const line=(id,end)=>'<div class="perso">'+av(id)+'<b>'+esc(V.secrets[id])+'</b>'+end+'</div>';
 const mark=id=>V.done[id]===undefined?'<em></em>':'<em>'+(V.done[id]?'+'+V.done[id]:'❌')+'</em>';
 if(reveal)return ids.map(id=>line(id,mark(id))).join('')+scores(Object.fromEntries(Object.entries(V.done).filter(x=>x[1])))+nextBtn();
 let top;
 if(!V.playing)top=spect();
 else if(mine===undefined)top='<p class="huge">Qui es-tu ?</p>'+(V.miss?'<p class="say pop">❌ Essaie encore</p>':'')+field('who'+V.round+'-'+V.miss,'Je suis…',30,'guess')+'<button class="small" data-t="giveup">🙊 Je ne trouve pas</button>';
 else top=who(V.me,mine?'Trouvé ! +'+mine:'Raté')+'<div class="card">'+esc(V.secrets[V.me])+'</div>';
 return top+ids.filter(id=>id!==V.me).map(id=>line(id,V.done[id]===undefined?'<button class="ok" data-t="found" data-v="'+id+'" aria-label="Trouvé">✓</button>':mark(id))).join('')+skip()},
menteur(){const q='<p class="q">'+esc(V.q)+'</p>';
 if(V.phase==='write'){if(!V.playing)return q+spect();
  const role=V.mine?'':V.liarMe?img('menteur')+'<p class="huge red">Mens !</p>':img('crayon')+'<p class="huge vrai">Dis vrai !</p>';
  return q+role+(V.mine?'<div class="card">'+esc(V.mine)+'</div>'+waiting(V.done)+skip():field('ans'+V.round,'Réponse',60,'answer'))}
 if(V.phase==='vote')return q+'<p class="huge">Qui ment ?</p>'+V.answers.map(a=>'<button class="pick'+(V.mine===a.id?' sel':'')+'" data-t="vote" data-v="'+a.id+'"'+(a.id===V.me||!V.playing?' disabled':'')+'>'+av(a.id)+'<b>'+esc(a.t)+'</b></button>').join('')+(V.mine||!V.playing?waiting(V.done)+skip():'');
 return who(V.liar,'Menteur !')+'<p class="q">'+esc(V.q)+'</p><div class="card">'+esc((V.answers.find(a=>a.id===V.liar)||{}).t||'…')+'</div>'+scores(V.gain)+nextBtn()},
intrus(){
 if(V.phase==='reveal')return row(V.bad,id=>av(id,V.caught.includes(id)?'✓':'','xl pop'))+'<p class="huge">'+(V.caught.length?'Trouvé !':'Bien caché !')+'</p><div class="duo"><div class="card">'+esc(V.major)+'</div><div class="card red">'+esc(V.minor)+'</div></div>'+Object.entries(V.guesses||{}).map(([id,g])=>'<p class="say">'+N(id)+' : '+esc(g)+' '+(V.right.includes(id)?'✅':'❌')+'</p>').join('')+scores(V.gain)+nextBtn();
 if(!V.playing)return spect();
 if(V.phase==='clue'){const me=V.speaker===V.me;return '<div class="card word">'+esc(V.word)+'</div>'+who(V.speaker,me?'🗣️ À toi !':'🗣️')+(me?'<button class="green big" data-t="said">✓</button>':skip('said'))}
 if(V.phase==='vote')return '<p class="huge">Qui est l’intrus ?</p><div class="grid2">'+V.ids.filter(id=>id!==V.me&&V.players.some(p=>p.id===id)).map(id=>'<button class="face'+(V.mine===id?' sel':'')+'" data-t="vote" data-v="'+id+'">'+av(id,'','xl')+'</button>').join('')+'</div><div class="card small">'+esc(V.word)+'</div>'+(V.mine?waiting(V.done)+skip():'');
 if(V.badMe&&!V.done.includes(V.me))return '<p class="huge">Leur mot ?</p><div class="card red">'+esc(V.word)+'</div>'+field('guess'+V.round,'Mot',30,'guess');
 return row(V.bad,id=>av(id,'','xl'))+'<div class="emo">🤔</div>'+skip()},
prefere(){
 if(V.phase==='vote')return [V.a,V.b].map((t,k)=>'<button class="ab ab'+k+(V.mine===k?' sel':V.mine!==undefined?' dim':'')+'" data-t="vote" data-v="'+k+'">'+esc(t)+'</button>').join('')+waiting(V.done)+(V.mine!==undefined?skip():'');
 const ids=Object.keys(V.votes),side=[0,1].map(k=>ids.filter(id=>V.votes[id]===k));
 return [V.a,V.b].map((t,k)=>'<div class="res res'+k+' pop"><p>'+esc(t)+'</p><b>'+(ids.length?Math.round(side[k].length*100/ids.length):0)+' %</b>'+row(side[k],id=>av(id,V.gain[id]?'+1':''))+'</div>').join('')+(V.talk?who(V.talk,'💬 Pourquoi ?'):'')+(isHost()?'<div class="two"><button class="big" data-t="talk" aria-label="Qui s’explique ?">💬</button><button class="go big" data-t="next">▶︎</button></div>':'<div class="emo">⏳</div>')}
};
const dots=()=>'<div class="dots">'+Array.from({length:V.opts.rounds},(_,i)=>'<i class="'+(i<V.round?'on':'')+'"></i>').join('')+'</div>';
function render(){if(!V)return;const host=isHost(),away=!V.players.find(p=>p.id===V.host)?.on;
 $('manage').hidden=false;$('paused').hidden=!V.paused;$('resume').hidden=!host;
 let h='';
 if(V.phase==='lobby'){h=(host?'<div class="box"><div id="qr"></div></div>'+wa():img(G))+'<div class="avs">'+V.players.map(p=>av(p.id)).join('')+(host&&V.players.length<12?'<button class="add" data-t="bot" aria-label="Ajouter un faux joueur">🤖<small>+</small></button>':'')+'</div>';
  const miss=V.min-V.players.length;
  h+=host?'<button class="go big" data-t="start"'+(miss>0?' disabled':'')+'>'+(miss>0?'+ '+miss+' 🙂':'▶︎')+'</button>':'<div class="emo">⏳</div>';h+=rules()}
 else if(V.phase==='end'){const best=Math.max(...V.players.map(p=>p.pts)),win=V.players.filter(p=>p.pts===best);
  const noPts=G==='prefere'&&!V.opts.points,tw=V.opts.teams?(V.teamPts[0]===V.teamPts[1]?'Égalité':TEAM[V.teamPts[0]>V.teamPts[1]?0:1]):win.map(p=>p.name).join(' · ');
  h=img('coupe','xl pop')+(noPts?'<p class="huge">Bravo !</p>':(V.opts.teams?'<p class="huge">'+tw+'</p>':(win.length===1?row(win.map(p=>p.id),id=>av(id,'','xl')):''))+scores())+(host?'<button class="go big" data-t="again">↻</button>':'<a class="btn go big" href="./">🏠</a>');
  S={gid:V.gid,players:V.players};keepGame(GAMES[G].name,noPts?'':tw,V.opts.teams?V.teamPts.join(' - '):String(best))}
 else h=dots()+(V.left?'<div id="clock"><i></i></div>':'')+VIEWS[G]();
 if(away&&!host)h+='<button class="go big" data-t="takeover">👑</button>';
 const sig=h;if(sig!==last){const top=scrollY;paint(h);last=sig;if($('qr')&&window.QRCode)new QRCode($('qr'),{text:link(),width:180,height:180});scrollTo(0,top)}
 clock();if(!$('panel').hidden&&!$('panel').dataset.help)panel()}
let S=null;
function clock(){const c=$('clock');if(!c||!V)return;const left=V.paused?V.left:Math.max(0,endAt-Date.now());
 const total=(V.phase==='guess'?45:G==='intrus'&&V.phase==='vote'?60:V.opts.du)*1000;
 c.firstChild.style.width=Math.min(100,left/total*100)+'%';c.classList.toggle('hurry',left<10000);if(!left&&V.left&&!V.paused)poll()}
function panel(){const host=isHost();const durations={qui:[120,180,300],menteur:[45,60,90],intrus:[30,45,60],prefere:[30,45,60]}[G];
 const live=!['lobby','end','reveal'].includes(V.phase);
 const h='<div class="avs">'+V.players.map(p=>host&&p.id!==V.me?'<button class="plain" data-rm="'+p.id+'">'+av(p.id,'✕')+'</button>':av(p.id)).join('')+'</div>'+
 
 (live&&host&&G==='intrus'&&V.phase==='clue'?'<button data-t="said">⏭ Au suivant</button>':'')+
 (live&&host&&V.phase!=='clue'?'<button data-t="force">⏭ Continuer</button>':'')+wa()+
 (host&&V.phase!=='lobby'&&V.phase!=='end'?'<div class="opt">'+durations.map(d=>'<button data-du="'+d+'" class="'+(V.opts.du===d?'on':'')+'">⏳ '+d+'</button>').join('')+'</div><button data-t="pause">⏸ Pause</button><button data-stop style="color:#ff3b30">⏹ Finir</button>':'')+
 '<button data-do="help">❓ Règles</button><button data-do="quit" style="color:#ff3b30">🚪 Quitter</button><button class="go big" data-close>✓</button>';
 if(panel.last!==h){$('panel').innerHTML=h;panel.last=h}}
function help(){$('panel').innerHTML=img(G)+'<div class="how">'+GAMES[G].rules.map(r=>'<p><i>'+r[0]+'</i>'+r[1]+'</p>').join('')+'</div><button class="go big" data-close>✓</button>';panel.last='';$('panel').hidden=false;$('panel').dataset.help=1}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.opt){const o=GAMES[G].opts.find(x=>x[0]===d.opt);chosen[d.opt]=o[2][+d.i][0];myName=$('in').value;return local()}
 if(d.do==='new'){screen='set';return local()}
 if(d.do==='create'||d.do==='join')return enter(d.do);
 if(d.do==='copy')return navigator.clipboard.writeText(link()).then(()=>b.textContent='Lien copié',()=>b.textContent=link());
 if(d.do==='quit')return twoTap(b,'Sûr ?',async()=>{await send('leave');put('jeu:'+code,null);location.href='./'});
 if(d.do==='answer'||d.do==='guess'){const v=$('in').value.trim();if(!v){$('in').focus();return}send(d.do,v);return}
 if(d.do==='help')return help();
 if(b.id==='manage'){delete $('panel').dataset.help;$('panel').hidden=false;panel.last='';return panel()}
 if('close' in d){$('panel').hidden=true;return}
 if(d.rm)return twoTap(b,'Enlever ?',()=>send('remove',undefined,d.rm));
 if(d.du)return send('du',+d.du);
 if('stop' in d)return twoTap(b,'Sûr ?',()=>{$('panel').hidden=true;send('stop')});
 if(b.id==='resume')return send('pause');
 if(d.t){if(b.closest('#panel'))$('panel').hidden=true;
  // ✓ sur un autre joueur : deux touches, pour ne pas valider par erreur
  if(d.t==='found')return twoTap(b,'?',()=>send('found',undefined,d.v));
  send(d.t,d.v===undefined?undefined:(G==='prefere'?+d.v:d.v))}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='in')document.querySelector('[data-do="answer"],[data-do="guess"],[data-do="join"],[data-do="create"]')?.click()});
setInterval(clock,250);setInterval(()=>{if(!document.hidden)poll()},1500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
addEventListener('hashchange',()=>location.reload());
if(code&&sess){listen();paint('<p class="hero">⏳</p>');poll()}
else{screen=code?'join':'home';local();if(code)listen()}
