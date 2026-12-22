// Missions de Papangue de l'île (8 déc. 2026) : 150 niveaux, un objectif de vol puis une question éducative, et un album des fiches apprises.
// Aucun chronomètre, aucune punition, aucune récompense cachée : +20 plumes pour l'objectif, +10 pour une bonne réponse, c'est écrit à l'écran.
// Une mauvaise réponse montre la bonne réponse et reste à retenter dans l'album. « Passer ce niveau » est toujours possible. ?missions=0 pour couper.
import {NIVEAUX,CHAPITRES} from './missions-data.js';
import {creerDecouvertes} from './decouvertes.js';
const CLE='kwPailleMis';
export const NB=NIVEAUX.length;
export function creerMissions({E,SITES,bassins=[],oiseaux={},vus=new Set(),solKm,panel,card,fxe,pause,occupe,sauve,rel=null,altM=()=>0}){
 if(/[?&]missions=0\b/.test(location.search))return {tick(){},photo(){},courant:()=>null,cible:()=>null,actif:false};
 const $=id=>document.getElementById(id);
 let S={i:0,g:{},q:{},acc:{}};
 try{const v=JSON.parse(localStorage.getItem(CLE)||'null');if(v&&typeof v.i==='number')S=Object.assign(S,v);}catch(e){}
 const raz=()=>{S.acc={p:0,pr:0,pa:0,km:0,bas:0,pl:0,ph:0};};
 if(!S.acc||S.acc.km===undefined)raz();
 const enregistre=()=>{try{localStorage.setItem(CLE,JSON.stringify(S));}catch(e){}};
 const prev={p:E.poissons||0,pr:E.proies||0,pa:E.parades||0,d:E.distance||0};
 let attente=null,delai=0,hudT=0,question=false;
 // le premier niveau non répondu après un rechargement : la question revient
 if(S.i<NB&&S.g[S.i]&&S.q[S.i]===undefined){attente=S.i;delai=2.5;}
 const fin=()=>S.i>=NB;
 const DEC=creerDecouvertes({E,rel,altM,solKm,panel,card,fxe,sauve,pause,occupe});
 const bonnes=()=>Object.values(S.q).filter(v=>v===1).length;
 const lues=()=>Object.values(S.q).filter(v=>v===1||v===2).length;
 const pl=n=>n>1?'s':'';
 const site=id=>SITES.find(q=>q.id===id),bassin=id=>bassins.find(b=>b.id===id);
 function cibleDe(m){
  if(m.but==='lieu'){const q=site(m.arg);return q?{x:q.x,z:q.z,nom:q.nom,r:q.r*.8,h:1}:null;}
  if(m.but==='bassin'){const b=bassin(m.arg);return b?{x:b.x,z:b.z,nom:b.nom,r:Math.max(b.r*2,.3),h:.6}:null;}
  return null;}
 function titre(m){
  const c=cibleDe(m),n=m.arg;
  switch(m.but){
   case'lieu':return c?'Survole '+c.nom:'Survole un lieu';
   case'bassin':return c?'Survole le bassin : '+c.nom:'Survole un bassin';
   case'oiseau':{const o=oiseaux[m.arg];return 'Rencontre un oiseau : '+(o?o.nom:m.arg);}
   case'proie':return 'Réussis '+n+' chasse'+pl(n);
   case'peche':return 'Pêche '+n+' poisson'+pl(n);
   case'haut':return 'Monte à '+n+' m d\'altitude';
   case'bas':return 'Vole à moins de 40 m du sol pendant '+n+' secondes';
   case'km':return 'Parcours '+n+' km en vol';
   case'photo':return 'Prends '+n+' photo'+pl(n)+' avec le bouton 📷';
   case'parade':return 'Réussis une parade avec un autre oiseau';
   case'plane':return 'Plane '+n+' secondes dans un courant ascendant';
   case'pose':return 'Pose-toi quelque part';}
  return '';}
 function indice(m){
  switch(m.but){
   case'lieu':case'bassin':return 'La boussole 🎯 en bas à gauche te guide vers l\'objectif.';
   case'oiseau':{const o=oiseaux[m.arg];const a=o&&o.alt&&o.alt[0]>=0?` Il se montre plutôt entre ${o.alt[0]} et ${o.alt[1]} m d'altitude.`:'';return 'Survole la forêt et les Hauts et observe.'+a;}
   case'proie':return 'Vole bas au-dessus des champs, vise un triangle doré et appuie sur Fondre.';
   case'peche':return 'Plonge près de la mer, au-dessus d\'un banc de poissons.';
   case'haut':return 'Garde Battre appuyé et tire vers le haut.';
   case'bas':return 'Descends près du sol, de la mer ou d\'une rivière.';
   case'km':return 'Vole librement : chaque kilomètre compte.';
   case'photo':return 'Touche le bouton Photo 📷 pendant le vol.';
   case'parade':return 'Quand une lumière rose apparaît, rejoins-la et vole avec elle.';
   case'plane':return 'Cherche une falaise ou une pente : le vent monte et te porte.';
   case'pose':return 'Le bouton Se poser 🦶 apparaît quand tu vas lentement près du sol.';}
  return '';}
 const prog=m=>{const a=S.acc,n=m.arg;
  switch(m.but){
   case'peche':return Math.min(a.p,n)+' / '+n+' poissons';
   case'proie':return Math.min(a.pr,n)+' / '+n+' chasses';
   case'km':return a.km.toFixed(1).replace('.',',')+' / '+n+' km';
   case'bas':return Math.min(Math.floor(a.bas),n)+' / '+n+' secondes';
   case'plane':return Math.min(Math.floor(a.pl),n)+' / '+n+' secondes';
   case'photo':return Math.min(a.ph,n)+' / '+n+' photo'+pl(n);
   case'haut':return Math.round(E.y*1000)+' m / '+n+' m';
   case'lieu':case'bassin':{const c=cibleDe(m);if(!c)return '';const d=Math.hypot(c.x-E.x,c.z-E.z);return 'Distance : '+d.toFixed(1).replace('.',',')+' km';}
  }return '';};
 function atteint(m){
  const a=S.acc,n=m.arg;
  switch(m.but){
   case'lieu':case'bassin':{const c=cibleDe(m);if(!c)return true;if(Math.hypot(c.x-E.x,c.z-E.z)>c.r)return false;return E.y-Math.max(0,solKm(E.x,E.z))<c.h;}
   case'oiseau':return vus.has(m.arg);
   case'proie':return a.pr>=n;case'peche':return a.p>=n;case'km':return a.km>=n;case'photo':return a.ph>=n;
   case'parade':return a.pa>=1;case'plane':return a.pl>=n;case'bas':return a.bas>=n;
   case'haut':return E.y*1000>=n;case'pose':return !!E.pose;}
  return false;}
 // ---------- interface ----------
 const st=document.createElement('style');
 st.textContent=`#vmis{right:calc(170px + env(safe-area-inset-right));top:calc(96px + env(safe-area-inset-top));width:56px;height:56px;font-size:22px;border-radius:14px;background:#7a5a1eee}
#vmis small{display:block;font-size:10px;font-weight:600}
@media (max-aspect-ratio:1/1){#vmis{right:calc(38px + env(safe-area-inset-right));top:calc(192px + env(safe-area-inset-top))}}
#vpan .kq{display:block;width:100%;text-align:left;margin:7px 0 0;padding:11px 12px;min-height:44px;border-radius:12px;background:#1d4a5c;font:600 14px system-ui}
#vpan .kq.ok{background:#2f8a6a}#vpan .kq.ko{background:#8a4a3a}#vpan .kq[disabled]{opacity:.95}
#vpan .kg{background:#3a5a6b}#vpan .kbar{height:7px;border-radius:5px;background:#ffffff26;overflow:hidden;margin:4px 0 8px}#vpan .kbar b{display:block;height:100%;background:#f2b01e}
#vpan details{margin:6px 0;border:1px solid #ffffff22;border-radius:12px;padding:6px 10px}#vpan summary{font-weight:700;cursor:pointer;min-height:30px;display:flex;align-items:center}
#vpan .kf{font-size:12px;opacity:.9;margin-top:3px}#vpan .kmini{padding:6px 10px;font-size:12px;margin-top:4px}`;
 document.head.appendChild(st);
 const btn=document.createElement('button');btn.id='vmis';btn.className='vbtn zone-interactive';btn.innerHTML='<span>🎯</span><small></small>';document.body.appendChild(btn);
 const badge=btn.querySelector('small');
 const majBadge=()=>{badge.textContent=fin()?'🏆':(S.i+1)+'/'+NB;};
 majBadge();
 const mon=()=>!!document.querySelector('#vpan [data-kmis]');
 const ferme=()=>{panel('');};
 // ordre des réponses : stable pour un niveau, différent d'un niveau à l'autre
 const PERM=[[0,1,2],[1,2,0],[2,0,1],[0,2,1],[2,1,0],[1,0,2]];
 const ordre=m=>{const t=[m.bonne,m.fausses[0],m.fausses[1]],p=PERM[(m.i*5+Math.floor(m.i/6))%6];return p.map(k=>({t:t[k],ok:k===0}));};
 // ---------- la question ----------
 function ouvrirQuestion(i,retour){
  const m=NIVEAUX[i],ch=CHAPITRES[m.ch],opts=ordre(m);question=true;
  panel(`<div data-kmis></div><h2>${ch.ico} Niveau ${i+1} / ${NB}</h2>`+
   (retour?`<p><small>Tu réessaies cette question.</small></p>`:`<p><b>Objectif réussi !</b> <small>${S.g[i]===1?'+20 plumes':'Niveau passé'}</small></p>`)+
   `<p><b>${m.q}</b></p>`+opts.map((o,k)=>`<button class="kq" data-k="${k}">${o.t}</button>`).join('')+
   (retour?'':`<p><button class="kg" id="kplus">Répondre plus tard</button></p>`)+`<p><small>Pas de chrono : prends ton temps. Une mauvaise réponse ne fait rien perdre.</small></p>`,
  pn=>{
   let rep=false;
   pn.querySelectorAll('.kq').forEach(b=>b.onclick=()=>{
    if(rep)return;rep=true;const k=+b.dataset.k,bon=opts[k].ok;
    pn.querySelectorAll('.kq').forEach((x,j)=>{x.disabled=true;if(opts[j].ok)x.classList.add('ok');else if(j===k)x.classList.add('ko');});
    const avant=S.q[i];S.q[i]=bon?1:2;
    let gain=0;if(bon){gain=avant===2?5:10;E.points+=gain;}
    enregistre();sauve();fxe(bon?'bonus':'niveau');
    const f=document.createElement('div');f.innerHTML=`<p><b>${bon?'Bravo ! '+(gain?'+'+gain+' plumes.':''):'Pas tout à fait.'}</b>${bon?'':' La bonne réponse est en vert. Tu pourras réessayer depuis l\'album.'}</p><p class="kf">${m.fiche}</p><p><button id="kok">${retour?'Retour à l\'album':'Continuer à voler'}</button></p>`;
    pn.querySelector('.vp').appendChild(f);const kp=pn.querySelector('#kplus');if(kp)kp.parentNode.remove();
    pn.querySelector('#kok').onclick=()=>{question=false;if(retour){albumHtml();}else{ferme();suivant();}};
   });
   const kp=pn.querySelector('#kplus');if(kp)kp.onclick=()=>{S.q[i]=S.q[i]===undefined?0:S.q[i];question=false;enregistre();ferme();suivant();};
  });}
 function suivant(){
  S.i++;raz();prev.p=E.poissons||0;prev.pr=E.proies||0;prev.pa=E.parades||0;prev.d=E.distance||0;enregistre();majBadge();
  if(fin()){setTimeout(()=>finale(),600);return;}
  const m=NIVEAUX[S.i];setTimeout(()=>card('🎯 Niveau '+(S.i+1)+' / '+NB,'<b>'+titre(m)+'</b>',5200),700);}
 function finale(){
  fxe('victoire');
  panel(`<div data-kmis></div><h2>🏆 150 niveaux terminés !</h2><p>Tu as lu ${lues()} fiches et trouvé ${bonnes()} bonnes réponses. Tu connais maintenant beaucoup de choses sur La Réunion, ses oiseaux, ses bassins, son histoire et sa langue.</p><p>Tu peux relire toutes tes fiches dans l'album, ou continuer à voler librement.</p><button id="kal">📚 Ouvrir l'album</button> <button class="kg" id="kx">Continuer à voler</button>`,
   pn=>{pn.querySelector('#kal').onclick=albumHtml;pn.querySelector('#kx').onclick=ferme;});}
 // ---------- l'album des fiches ----------
 function albumHtml(){
  const blocs=CHAPITRES.map((c,ci)=>{
   const lv=NIVEAUX.filter(n=>n.ch===ci),ok=lv.filter(n=>S.q[n.i]===1||S.q[n.i]===2).length;
   const rows=lv.map(n=>{
    const q=S.q[n.i],fait=S.g[n.i];
    if(q===1||q===2)return `<div class="row"><b>${q===1?'✅':'💭'} ${n.i+1}. ${titre(n)}</b><div class="kf">${n.q}<br><b>${n.bonne}</b><br>${n.fiche}</div>${q===2?`<button class="kmini kg" data-r="${n.i}">Réessayer</button>`:''}</div>`;
    if(fait)return `<div class="row"><b>❓ ${n.i+1}. ${titre(n)}</b><div class="kf">Objectif réussi : la question t'attend.</div><button class="kmini" data-r="${n.i}">Répondre</button></div>`;
    if(n.i===S.i)return `<div class="row"><b>▶ ${n.i+1}. ${titre(n)}</b><div class="kf">Niveau en cours.</div></div>`;
    return `<div class="row lock">🔒 Niveau ${n.i+1}</div>`;}).join('');
   return `<details${ci===Math.min(9,Math.floor(Math.min(S.i,NB-1)/15))?' open':''}><summary>${c.ico} ${c.nom} <small style="margin-left:auto">${ok} / ${lv.length}</small></summary>${rows}</details>`;}).join('')+DEC.blocAlbum();
  panel(`<div data-kmis></div><h2>📚 Album des découvertes</h2><p><b>${lues()} / ${NB}</b> fiches lues · ${bonnes()} bonnes réponses</p><div class="kbar"><b style="width:${Math.round(lues()/NB*100)}%"></b></div>${blocs}<p><button class="kg" id="kriv">🌊 Rivières</button> <button class="kg" id="kpl">🌿 Plantes</button> <button id="kx">Fermer</button></p>`,
   pn=>{pn.querySelector('#kx').onclick=ferme;pn.querySelector('#kriv').onclick=()=>DEC.ecranRivieres(albumHtml);pn.querySelector('#kpl').onclick=()=>DEC.ecranPlantes(albumHtml);pn.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>ouvrirQuestion(+b.dataset.r,true));});}
 // ---------- le niveau en cours ----------
 function ouvrir(){
  if(fin()){albumHtml();return;}
  const m=NIVEAUX[S.i],ch=CHAPITRES[m.ch];
  panel(`<div data-kmis></div><h2>🎯 Niveau ${S.i+1} / ${NB}</h2><p><small>${ch.ico} ${ch.nom}</small></p><p><b>${titre(m)}</b></p><p>${prog(m)}</p><p><small>${indice(m)}</small></p><p><small>Récompenses : +20 plumes pour l'objectif, +10 pour une bonne réponse. Aucun chrono.</small></p><button id="kc">Continuer à voler</button> <button id="kal" class="kg">📚 Album</button> <button id="kpa" class="kg">Passer ce niveau</button><p><small>En plus des niveaux :</small><br><button id="kriv" class="kg">🌊 Rivières</button> <button id="kpl" class="kg">🌿 Plantes</button></p>`,
   pn=>{pn.querySelector('#kc').onclick=ferme;pn.querySelector('#kal').onclick=albumHtml;pn.querySelector('#kriv').onclick=()=>DEC.ecranRivieres(ouvrir);pn.querySelector('#kpl').onclick=()=>DEC.ecranPlantes(ouvrir);
    pn.querySelector('#kpa').onclick=()=>{S.g[S.i]=2;enregistre();ouvrirQuestion(S.i,false);};});}
 btn.onclick=()=>{if(mon()){ferme();return;}if($('vpan')&&$('vpan').innerHTML)return;ouvrir();};
 // ---------- boucle ----------
 const bas=()=>E.y-Math.max(0,solKm(E.x,E.z))<.04;
 function tick(dt,actif){
  DEC.tick(dt,actif&&!question);
  if(fin()||!actif||dt<=0)return;
  const a=S.acc,P=E.poissons||0,R=E.proies||0,A=E.parades||0,D=E.distance||0;
  if(P>prev.p)a.p+=P-prev.p;prev.p=P;if(R>prev.pr)a.pr+=R-prev.pr;prev.pr=R;if(A>prev.pa)a.pa+=A-prev.pa;prev.pa=A;
  if(D>prev.d)a.km+=D-prev.d;prev.d=D;
  if(!E.pose&&bas())a.bas+=dt;
  if(E.courant>.25)a.pl+=dt;
  hudT+=dt;if(hudT>.6){hudT=0;majBadge();}
  if(attente!==null){delai-=dt;if(delai<=0&&!pause()&&!occupe()){const i=attente;attente=null;ouvrirQuestion(i,false);}return;}
  if(question||pause())return;
  const m=NIVEAUX[S.i];
  if(!S.g[S.i]&&!occupe()&&atteint(m)){
   S.g[S.i]=1;E.points+=20;enregistre();sauve();fxe('niveau');
   card('🎯 Objectif réussi !','+20 plumes. Une petite question t\'attend.',2600);
   attente=S.i;delai=1.6;}
 }
 return {tick,photo(){S.acc.ph++;},courant(){return fin()?null:{n:S.i+1,titre:titre(NIVEAUX[S.i])};},cible(){const d=DEC.cible();if(d)return d;if(fin())return null;const m=NIVEAUX[S.i];return S.g[S.i]?null:cibleDe(m);},actif:true,dec:DEC,etat:()=>S,niveaux:NIVEAUX,ouvrirQuestion,album:albumHtml};
}
