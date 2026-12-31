// Onglets en bas et bouton Retour, communs à toutes les pages
(()=>{const file=location.pathname.split('/').pop(),app=file.startsWith('classement'),amis=file.startsWith('amis'),
 view=()=>app?(['comptes','classement','groupes'].includes(location.hash.slice(1))?location.hash.slice(1):'accueil'):amis?'amis':'jouer';
 const css=document.createElement('style');css.textContent=`
body{padding-bottom:calc(84px + env(safe-area-inset-bottom))!important}
#tabs{position:fixed;left:0;right:0;bottom:0;z-index:5;display:flex;justify-content:center;background:#0a1526f2;border-top:1px solid #ffffff26;padding:6px 4px calc(6px + env(safe-area-inset-bottom))}
#tabs a{flex:1;max-width:100px;padding:4px 0;color:#8d9bb0;text-decoration:none;font:700 13px -apple-system,system-ui,sans-serif;text-align:center}
#tabs a span{display:block;font-size:26px;line-height:1.4}#tabs a.on{color:#fff;background:#ffffff1f;border-radius:12px}
#back{position:absolute;top:6px;left:8px;z-index:5;width:auto;margin:0;padding:9px 14px;border:0;border-radius:999px;background:#ffffffe6;color:#1d1d1f;font:700 14px -apple-system,system-ui,sans-serif;box-shadow:0 1px 4px #0004}
body.nav-top{padding-top:54px!important}
body.playing{padding-bottom:30px!important}body.playing #tabs{display:none}body.playing.nav-top{padding-top:10px!important}`;document.head.append(css);
 const bar=document.createElement('nav');bar.id='tabs';
 bar.innerHTML=[['accueil','🏠','Accueil','classement.html#accueil'],['jouer','🃏','Jouer','./#jouer'],['amis','👥','Amis','amis.html'],['comptes','💶','Comptes','classement.html#comptes'],['classement','🏆','Scores','classement.html#classement']]
  .map(([v,i,t,u])=>'<a data-t="'+v+'" href="'+u+'"><span>'+i+'</span>'+t+'</a>').join('');
 const back=document.createElement('button');back.id='back';back.textContent='‹ Retour';
 back.onclick=()=>{if(window.onBack&&window.onBack())return;if(history.length>1&&(app||document.referrer.startsWith(location.origin)))history.back();else location.href='classement.html#accueil'};
 document.body.append(bar,back);
 const paint=()=>{const v=view();document.body.dataset.view=v;bar.querySelectorAll('a').forEach(a=>a.classList.toggle('on',a.dataset.t===v));back.hidden=v==='accueil';document.body.classList.toggle('nav-top',v!=='accueil')};
 addEventListener('hashchange',()=>{paint();scrollTo(0,0)});paint()})();
