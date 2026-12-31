// Qui suis-je, Le menteur, L'intrus, Tu préfères : écran du joueur
const $=i=>document.getElementById(i),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const COL=['#ff9500','#007aff','#af52de','#34c759','#ff2d55','#5ac8fa','#ff3b30','#5856d6'],TEAM=['🟠 Orange','🟣 Violets'];
const onoff=[[false,'Non'],[true,'Oui']],secs=a=>a.map(x=>[x,x+' s']),nbs=a=>a.map(x=>[x,String(x)]);
const GAMES={
qui:{name:'Qui suis-je ?',icon:'❓',opts:[['cat','Catégorie',[['tout','🎲 Tout'],['celebrites','⭐ Stars'],['cinema','🎬 Cinéma'],['musique','🎵 Musique'],['sport','⚽ Sport'],['fictifs','🦸 Héros'],['objets','☂️ Objets'],['animaux','🦒 Animaux']]],['level','Niveau',[[0,'Facile'],[1,'Difficile']]],['du','⏳',secs([60,90,120])],['rounds','Tours',nbs([1,2,3])],['teams','En équipes',onoff]],
 rules:[['📱','Un secret sur ton nom'],['👀','Les autres le voient, pas toi'],['🙋','Pose des questions à voix haute'],['👍','Ils répondent oui ou non'],['⚡','Plus vite = plus de points']]},
menteur:{name:'Le menteur',icon:'🤥',opts:[['du','⏳',secs([45,60,90])],['rounds','Manches',nbs([3,5,10])]],
 rules:[['✏️','Tout le monde répond'],['🤥','Un menteur secret invente'],['👉','Votez : qui ment ?'],['🎯','Trouvé : 1 point'],['😈','Chaque erreur : 1 point au menteur']]},
intrus:{name:'L’intrus',icon:'🕵️',opts:[['level','Niveau',[['facile','Facile'],['difficile','Difficile']]],['rounds','Manches',nbs([3,5,8])],['du','⏳',secs([30,45,60])],['many','2 intrus à 7 joueurs',onoff],['guess','L’intrus devine le mot',onoff]],
 rules:[['🤫','Chacun reçoit un mot'],['🕵️','L’intrus en a un autre, sans le savoir'],['🗣️','Donne un indice à voix haute'],['👉','Votez : qui est l’intrus ?'],['🏆','Démasqué : 1 point aux autres. Sinon 2 à l’intrus']]},
prefere:{name:'Tu préfères ?',icon:'🤔',opts:[['cat','Catégorie',[['tout','🎲 Tout'],['humour','😂 Humour'],['absurde','🤪 Absurde'],['quotidien','🏠 Quotidien'],['extreme','🔥 Extrême'],['culture','📚 Culture'],['insolite','👽 Insolite']]],['rounds','Questions',nbs([5,10,15])],['du','⏳',secs([30,45,60])],['points','Point à la minorité',onoff]],
 rules:[['👆','Choisis en secret'],['👀','Résultats pour tous en même temps'],['💬','Expliquez vos choix !']]}};
const q=new URLSearchParams(location.search);const G=GAMES[q.get('j')]?q.get('j'):'qui';
let code=location.hash.slice(1),sess=get('jeu:'+code),V=null,endAt=0,myName=acc()?.name||get('gs-name',''),busy=false,ch=null,sb=null,last='',gone='',chosen=get('opts:'+G,{}),screen='home';
try{sb=supabase.createClient(SB,KEY)}catch(e){}
document.title=GAMES[G].name;
const rules=()=>'<details class="rules"><summary class="btn">❓ Règles</summary><div class="box">'+GAMES[G].rules.map(r=>'<p><i>'+r[0]+'</i>'+r[1]+'</p>').join('')+'</div></details>';
const title='<h1>'+GAMES[G].name+'</h1>';
function setup(){const d={qui:{cat:'tout',level:0,du:90,rounds:2,teams:false},menteur:{du:60,rounds:5},intrus:{level:'facile',rounds:3,du:30,many:true,guess:false},prefere:{cat:'tout',rounds:10,du:30,points:false}}[G];chosen={...d,...chosen}}
setup();
function paint(html){const open=[...document.querySelectorAll('#body details')].map(d=>d.open),typed=$('in')?.value,focus=document.activeElement?.id==='in';
 $('body').innerHTML=html;document.querySelectorAll('#body details').forEach((d,i)=>d.open=!!open[i]);
 if($('in')&&typed!==undefined&&$('in').dataset.k===paint.k){$('in').value=typed;if(focus)$('in').focus()}paint.k=$('in')?.dataset.k}
function local(){ // écrans avant d'être dans une partie
 $('manage').hidden=$('panel').hidden=$('paused').hidden=true;
 if(screen==='join')return paint('<h1>Toi</h1><input id="in" data-k="name" maxlength="12" placeholder="Prénom" value="'+esc(myName)+'"><button class="go" data-do="join">Entrer</button>'+(gone?'<p class="hint">'+gone+'</p>':'')+rules());
 if(screen==='set'){const opt=([k,label,vals])=>'<h2>'+label+'</h2><div class="opt">'+vals.map((v,i)=>'<button data-opt="'+k+'" data-i="'+i+'" class="'+(chosen[k]===v[0]?'on':'')+'">'+v[1]+'</button>').join('')+'</div>';
  return paint('<h1>Toi</h1><input id="in" data-k="name" maxlength="12" placeholder="Prénom" value="'+esc(myName)+'">'+GAMES[G].opts.map(opt).join('')+'<button class="go" data-do="create">C’est parti</button>')}
 paint(title+'<img class="hero" src="img/'+G+'.png" alt=""><button class="go" data-do="new">Nouvelle partie</button>'+rules())}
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
const people=()=>'<div class="people">'+V.players.map((p,i)=>'<div class="p'+(p.on?'':' away')+'"><i style="background:'+COL[i%8]+'">'+esc([...p.name][0].toUpperCase())+'</i>'+esc(p.name)+'</div>').join('')+'</div>';
const tags=done=>'<div class="tags">'+V.players.filter(p=>!V.ids||V.ids.includes(p.id)).map(p=>'<span class="'+(done.includes(p.id)?'':'off')+'">'+(done.includes(p.id)?'✓ ':p.on?'⏳ ':'💤 ')+esc(p.name)+'</span>').join('')+'</div>';
const scores=gain=>(V.opts.teams?'<div class="sc" style="margin-top:8px!important">'+TEAM.map((t,i)=>'<div><b>'+V.teamPts[i]+'</b>'+t+'</div>').join('')+'</div>':'')+[...V.players].sort((a,b)=>b.pts-a.pts).map(p=>'<div class="row"><span>'+esc(p.name)+(V.opts.teams?' '+['🟠','🟣'][p.team]:'')+'</span><b>'+(gain&&gain[p.id]?'+'+gain[p.id]+' · ':'')+p.pts+'</b></div>').join('');
const isHost=()=>V.me===V.host;
const nextBtn=(extra)=>isHost()||extra?'<button class="go" data-t="next">▶︎ Suivant</button>':'<p class="hint">⏳</p>';
const waitBtn=()=>isHost()?'<button class="small" data-t="force">▶︎ Continuer sans attendre</button>':'';
const spect='<div class="card">👀</div><p class="hint">Tu joues à la prochaine manche</p>';
const VIEWS={
qui(){const me=V.who===V.me,who=N(V.who);
 if(V.phase==='reveal'){const r=V.result;return '<div class="card pop">'+(r.found?'🎉 ':'⌛️ ')+esc(V.secret)+'</div><p class="q">'+who+(r.found?' a trouvé : +'+r.pts:' n’a pas trouvé')+'</p>'+nextBtn(me)+scores()}
 if(me)return '<p class="q">À toi !</p><div class="card">❓</div><p class="hint">Pose des questions, on répond oui ou non</p><button class="small" data-t="giveup">Je donne ma langue au chat</button>';
 return '<p class="q">'+who+' est…</p><div class="card pop">'+esc(V.secret)+'</div><p class="hint">Réponds oui ou non</p><button class="green" data-t="found">✓ '+who+' a trouvé</button>'+(isHost()?'<button class="small" data-t="giveup">Passer</button>':'')},
menteur(){const q='<p class="q">'+esc(V.q)+'</p>';
 if(V.phase==='write'){if(!V.playing)return q+spect;
  const role=V.liarMe?'<div class="card pop">🤥<br>Tu mens !</div><p class="hint">Invente une réponse crédible</p>':'<p class="hint">Réponds sincèrement</p>';
  return q+role+(V.mine?'<div class="box">✓ '+esc(V.mine)+'</div>':'<input id="in" data-k="ans'+V.round+'" maxlength="60" placeholder="Ta réponse" enterkeyhint="send"><button class="go" data-do="answer">Envoyer</button>')+tags(V.done)+waitBtn()}
 if(V.phase==='vote')return q+'<h2>Qui ment ?</h2>'+V.answers.map(a=>'<button class="pick'+(V.mine===a.id?' sel':'')+'" data-t="vote" data-v="'+a.id+'"'+(a.id===V.me||!V.playing?' disabled':'')+'><small>'+N(a.id)+(a.id===V.me?' (toi)':'')+'</small>'+esc(a.t)+'</button>').join('')+tags(V.done)+waitBtn();
 const votes=Object.values(V.votes);return q+'<div class="card pop">🤥 '+N(V.liar)+'</div><div class="box"><p class="hint">Bonne réponse</p><b>'+esc(V.a)+'</b></div>'+V.answers.map(a=>'<div class="row"><span>'+N(a.id)+' : '+esc(a.t)+'</span><b>'+votes.filter(x=>x===a.id).length+' 👉</b></div>').join('')+nextBtn()+scores(V.gain)},
intrus(){
 if(V.phase==='reveal')return '<div class="card pop">🕵️ '+V.bad.map(N).join(' & ')+'</div><p class="q">'+(V.caught.length?'Démasqué !':'Bien caché !')+'</p><div class="row"><span>Le mot</span><b>'+esc(V.major)+'</b></div><div class="row"><span>L’intrus</span><b>'+esc(V.minor)+'</b></div>'+Object.entries(V.guesses||{}).map(([id,g])=>'<div class="row"><span>'+N(id)+' a dit « '+esc(g)+' »</span><b>'+(V.right.includes(id)?'✓':'✕')+'</b></div>').join('')+nextBtn()+scores(V.gain);
 if(!V.playing)return spect;
 const word='<div class="card">'+esc(V.word)+'</div>';
 if(V.phase==='clue'){const me=V.speaker===V.me;return '<p class="hint">Ton mot secret</p>'+word+'<p class="q">'+(me?'À toi ! Un indice 🗣️':'Indice de '+N(V.speaker))+'</p>'+(me||isHost()?'<button class="'+(me?'go':'small')+'" data-t="said">'+(me?'✓ C’est dit':'Au suivant')+'</button>':'')}
 if(V.phase==='vote')return '<p class="hint">Ton mot : '+esc(V.word)+'</p><h2>Qui est l’intrus ?</h2>'+V.ids.filter(id=>id!==V.me&&V.players.some(p=>p.id===id)).map(id=>'<button class="pick'+(V.mine===id?' sel':'')+'" data-t="vote" data-v="'+id+'">'+N(id)+'</button>').join('')+tags(V.done)+waitBtn();
 const bad='<p class="q">Intrus : '+V.bad.map(N).join(' & ')+'</p>';
 if(!V.badMe)return bad+'<p class="hint">Il cherche votre mot…</p>'+word+waitBtn();
 return bad+'<p class="hint">Ton mot : '+esc(V.word)+'. Devine le leur !</p>'+(V.done.includes(V.me)?'<div class="box">✓</div>':'<input id="in" data-k="guess'+V.round+'" maxlength="30" placeholder="Le mot" enterkeyhint="send"><button class="go" data-do="guess">Envoyer</button>')+waitBtn()},
prefere(){
 if(V.phase==='vote')return '<p class="q">Tu préfères…</p>'+[V.a,V.b].map((t,k)=>(k?'<div class="or">ou</div>':'')+'<button class="ab ab'+k+(V.mine===k?' sel':V.mine!==undefined?' dim':'')+'" data-t="vote" data-v="'+k+'">'+esc(t)+'</button>').join('')+tags(V.done)+waitBtn();
 const ids=Object.keys(V.votes),side=[0,1].map(k=>ids.filter(id=>V.votes[id]===k));
 return [V.a,V.b].map((t,k)=>{const pc=ids.length?Math.round(side[k].length*100/ids.length):0;return '<div class="box pop"><b>'+esc(t)+'</b><div class="bar" style="width:'+Math.max(pc,2)+'%;background:'+['#007aff','#ff9500'][k]+'"></div><h2>'+pc+' % · '+side[k].length+'</h2><div class="hint">'+(side[k].map(id=>N(id)+(V.gain[id]?' +1':'')).join(' · ')||'personne')+'</div></div>'}).join('')+(V.talk?'<div class="card pop">💬 '+N(V.talk)+', pourquoi ?</div>':'')+(isHost()?'<button data-t="talk">💬 Qui s’explique ?</button>':'')+nextBtn()+(V.opts.points?scores():'')}
};
function render(){if(!V)return;const host=isHost(),away=!V.players.find(p=>p.id===V.host)?.on;
 $('manage').hidden=V.phase==='end';$('paused').hidden=!V.paused;$('resume').hidden=!host;
 let h='';
 if(V.phase==='lobby'){h='<h1>Qui joue ?</h1>'+(host?'<div class="box"><div id="qr"></div></div>'+wa()+'<button class="small" data-do="copy">Copier le lien</button>':'')+people();
  const miss=V.min-V.players.length;
  h+=host?'<button class="go" data-t="start"'+(miss>0?' disabled':'')+'>'+(miss>0?'Encore '+miss:'▶︎ Jouer')+'</button><button class="small" data-t="bot">🤖 Ajouter un faux joueur</button>':'<p class="hero">⏳</p>';h+=rules()}
 else if(V.phase==='end'){const best=Math.max(...V.players.map(p=>p.pts)),win=V.players.filter(p=>p.pts===best).map(p=>p.name).join(' · ');
  const noPts=G==='prefere'&&!V.opts.points,tw=V.opts.teams?(V.teamPts[0]===V.teamPts[1]?'Égalité':TEAM[V.teamPts[0]>V.teamPts[1]?0:1]):win;
  h='<div class="card pop" style="margin-top:52px">'+(noPts?'👏 Fini !':'🏆 '+esc(tw))+'</div>'+(noPts?'':scores())+(host?'<button class="go" data-t="again">↻ Rejouer</button>':'');
  S={gid:V.gid,players:V.players};keepGame(GAMES[G].name,noPts?'':tw,V.opts.teams?V.teamPts.join(' - '):String(best))}
 else h='<div id="head">'+(G==='qui'?'Tour ':'Manche ')+V.round+' / '+V.opts.rounds+'</div>'+(V.left?'<div id="clock"></div>':'')+VIEWS[G]();
 if(away&&!host)h+='<button class="go" data-t="takeover">👑 Reprendre la partie</button>';
 h+='<button class="small" data-do="quit">Quitter</button>';
 const sig=h;if(sig!==last){const top=scrollY;paint(h);last=sig;if($('qr')&&window.QRCode)new QRCode($('qr'),{text:link(),width:180,height:180});scrollTo(0,top)}
 clock();if(!$('panel').hidden)panel()}
let S=null;
function clock(){const c=$('clock');if(!c||!V)return;const left=V.paused?V.left:Math.max(0,endAt-Date.now());c.textContent=Math.ceil(left/1000);if(!left&&V.left&&!V.paused)poll()}
function panel(){const host=isHost();const durations={qui:[60,90,120],menteur:[45,60,90],intrus:[30,45,60],prefere:[30,45,60]}[G];
 const h='<h1>Joueurs</h1>'+V.players.map(p=>host&&p.id!==V.me?'<button class="row" data-rm="'+p.id+'"><span>'+(p.on?'🟢 ':'⚫️ ')+esc(p.name)+'</span><span>✕</span></button>':'<div class="row"><span>'+(p.on?'🟢 ':'⚫️ ')+esc(p.name)+'</span></div>').join('')+wa()+
 (host&&V.phase!=='lobby'?'<h2>⏳</h2><div class="opt">'+durations.map(d=>'<button data-du="'+d+'" class="'+(V.opts.du===d?'on':'')+'">'+d+' s</button>').join('')+'</div><button data-t="pause">⏸ Pause</button><button data-stop style="color:#ff3b30">⏹ Finir la partie</button>':'')+'<button class="go" data-close>Retour au jeu</button>';
 if(panel.last!==h){$('panel').innerHTML=h;panel.last=h}}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.opt){const o=GAMES[G].opts.find(x=>x[0]===d.opt);chosen[d.opt]=o[2][+d.i][0];myName=$('in').value;return local()}
 if(d.do==='new'){screen='set';return local()}
 if(d.do==='create'||d.do==='join')return enter(d.do);
 if(d.do==='copy')return navigator.clipboard.writeText(link()).then(()=>b.textContent='Lien copié',()=>b.textContent=link());
 if(d.do==='quit')return twoTap(b,'Sûr ?',async()=>{await send('leave');put('jeu:'+code,null);location.href='./'});
 if(d.do==='answer'||d.do==='guess'){const v=$('in').value.trim();if(v)send(d.do,v);return}
 if(b.id==='manage'){$('panel').hidden=false;panel.last='';return panel()}
 if('close' in d){$('panel').hidden=true;return}
 if(d.rm)return twoTap(b,'Enlever ?',()=>send('remove',undefined,d.rm));
 if(d.du)return send('du',+d.du);
 if('stop' in d)return twoTap(b,'Sûr ?',()=>{$('panel').hidden=true;send('stop')});
 if(b.id==='resume')return send('pause');
 if(d.t){if(d.t==='pause')$('panel').hidden=true;send(d.t,d.v===undefined?undefined:(G==='prefere'?+d.v:d.v))}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='in')document.querySelector('[data-do="answer"],[data-do="guess"],[data-do="join"],[data-do="create"]')?.click()});
setInterval(clock,250);setInterval(()=>{if(!document.hidden)poll()},1500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
addEventListener('hashchange',()=>location.reload());
if(code&&sess){listen();paint('<p class="hero">⏳</p>');poll()}
else{screen=code?'join':'home';local();if(code)listen()}
