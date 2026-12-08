// Parcours de rivières et plantes à repérer en vol (8 déc. 2026), en complément des 150 niveaux de missions.js.
// Aucun chrono, aucune punition : +20 plumes pour une rivière suivie jusqu'à sa cascade, +10 pour une plante repérée, c'est écrit à l'écran.
import {FLORE} from './flore-data.js';
import {PLANTES} from './plantes-data.js';
const CLE='kwPailleDec';
const km1=n=>n.toFixed(1).replace('.',',');
export function creerDecouvertes({E,rel,altM,solKm,panel,card,fxe,sauve,pause,occupe}){
 let S={R:{},rc:null,rs:0,P:{},pc:null,pt:0};
 try{const v=JSON.parse(localStorage.getItem(CLE)||'null');if(v&&typeof v==='object')S=Object.assign(S,v);}catch(e){}
 const enregistre=()=>{try{localStorage.setItem(CLE,JSON.stringify(S));}catch(e){}};
 const mon=()=>!!document.querySelector('#vpan [data-kmis]');
 // ---------- plantes : nom, latin et bande d'altitude viennent de flore-data.js ----------
 const FL=Object.fromEntries(FLORE.map(r=>[r[0],{nom:r[1],latin:r[2],a:r[6],b:r[7]}]));
 const PL=PLANTES.filter(p=>FL[p[0]]).map(p=>Object.assign({id:p[0],fiche:p[1]},FL[p[0]]));
 const bande=p=>p.a===0?`du bord de mer jusqu'à ${p.b} m`:`entre ${p.a} et ${p.b} m`;
 const prochaine=()=>PL.find(p=>!S.P[p.id]);
 const plCible=()=>PL.find(p=>p.id===S.pc&&!S.P[p.id])||prochaine();
 // ---------- rivières : étape 1 = un point en amont du vrai tracé, étape 2 = la cascade ----------
 let PAR=null;
 function parcours(){
  if(PAR)return PAR;PAR=[];
  const secs=(rel&&rel.sectionsRivieres)||[],rv=(rel&&rel.reseau&&rel.reseau.rivieres)||[];
  ((rel&&rel.cascades)||[]).forEach(c=>{
   if(!c.d||!c.d.texte)return;
   let b=null;secs.forEach((T,ri)=>T.forEach((p,k)=>{const d=Math.hypot(p.x-c.hx,p.z-c.hz);if(!b||d<b.d)b={d,ri,k};}));
   if(!b||b.d>1.2)return;
   const T=secs[b.ri],L0=T[b.k].L;let k=b.k;while(k>0&&L0-T[k].L<3)k--;
   if(L0-T[k].L<1.5)return;
   PAR.push({id:c.d.id,nom:c.d.nom,riv:(rv[b.ri]&&rv[b.ri].nom)||'la rivière',texte:c.d.texte,
    amont:{x:T[k].x,z:T[k].z},casc:{x:c.hx,z:c.hz},pied:{x:c.bx,z:c.bz},km:L0-T[k].L});});
  return PAR;}
 const pCible=()=>S.rc?parcours().find(p=>p.id===S.rc)||null:null;
 const haut=(x,z)=>E.y-Math.max(0,solKm(x,z));
 function etape(p){
  if(S.rs===0){const d=Math.hypot(p.amont.x-E.x,p.amont.z-E.z);return {d,ok:d<.5&&haut(E.x,E.z)<.4,nom:'Un point de '+p.riv,x:p.amont.x,z:p.amont.z};}
  const d1=Math.hypot(p.casc.x-E.x,p.casc.z-E.z),d2=Math.hypot(p.pied.x-E.x,p.pied.z-E.z),d=Math.min(d1,d2);
  return {d,ok:d<.4&&haut(E.x,E.z)<.5,nom:p.nom,x:d1<d2?p.casc.x:p.pied.x,z:d1<d2?p.casc.z:p.pied.z};}
 // ---------- interface ----------
 const ferme=()=>panel('');
 function ecranRivieres(retour){
  const L=parcours(),n=L.filter(p=>S.R[p.id]).length,p=pCible();
  const act=p?`<p><b>Parcours en cours : ${p.riv} jusqu'à ${p.nom}</b></p><p>${S.rs===0?'Étape 1 sur 2 : rejoins un point de la rivière, à environ '+km1(p.km)+' km en amont de la cascade. Vole bas.':'Étape 2 sur 2 : suis la rivière vers l\'aval jusqu\'à la cascade.'}</p><p>Distance : ${km1(etape(p).d)} km. <small>La boussole 🎯 te guide.</small></p><p><button class="kg" id="dab">Abandonner ce parcours</button></p>`:'';
  const lst=L.map(q=>S.R[q.id]?`<div class="row"><b>✅ ${q.nom}</b><div class="kf">${q.riv}</div></div>`:`<button class="kq" data-r="${q.id}">🌊 ${q.riv} jusqu'à ${q.nom}</button>`).join('');
  panel(`<div data-kmis></div><h2>🌊 Rivières et cascades</h2><p><b>${n} / ${L.length}</b> cascades atteintes</p>${act}${p?'':'<p><small>Choisis une rivière : tu la rejoins en amont, puis tu la suis jusqu\'à sa cascade. +20 plumes à l\'arrivée, pas de chrono, tu peux abandonner quand tu veux.</small></p>'+lst}<p><button class="kg" id="dx">Retour</button></p>`,
   pn=>{pn.querySelector('#dx').onclick=retour;
    pn.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{S.rc=b.dataset.r;S.rs=0;enregistre();ecranRivieres(retour);});
    const ab=pn.querySelector('#dab');if(ab)ab.onclick=()=>{S.rc=null;S.rs=0;enregistre();ecranRivieres(retour);};});}
 function ecranPlantes(retour){
  const n=PL.filter(p=>S.P[p.id]).length,c=plCible();
  const act=c?`<p><b>À repérer : ${c.nom}</b> <small>(${c.latin})</small></p><p>Vole à moins de 90 m du sol, ${bande(c)} d'altitude, pendant quelques secondes.</p><div class="kbar"><b style="width:${Math.min(100,Math.round(S.pt/4*100))}%"></b></div>`:'<p><b>Bravo : toutes les plantes sont repérées !</b></p>';
  const lst=PL.filter(p=>!S.P[p.id]&&(!c||p.id!==c.id)).map(p=>`<button class="kq" data-p="${p.id}">🌿 ${p.nom} <small>(${bande(p)})</small></button>`).join('');
  panel(`<div data-kmis></div><h2>🌿 Plantes à repérer</h2><p><b>${n} / ${PL.length}</b> plantes repérées</p>${act}${lst?'<p><small>Ou choisis une autre plante :</small></p>'+lst:''}<p><button class="kg" id="dx">Retour</button></p>`,
   pn=>{pn.querySelector('#dx').onclick=retour;pn.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{S.pc=b.dataset.p;S.pt=0;enregistre();ecranPlantes(retour);});});}
 // blocs ajoutés à l'album des fiches
 function blocAlbum(){
  const L=parcours(),r=L.filter(p=>S.R[p.id]),pl=PL.filter(p=>S.P[p.id]);
  return `<details><summary>🌊 Rivières et cascades <small style="margin-left:auto">${r.length} / ${L.length}</small></summary>${r.length?r.map(p=>`<div class="row"><b>✅ ${p.nom}</b><div class="kf">${p.riv}<br>${p.texte}</div></div>`).join(''):'<div class="row lock">Aucune cascade atteinte pour l\'instant.</div>'}</details>`+
   `<details><summary>🌿 Plantes repérées <small style="margin-left:auto">${pl.length} / ${PL.length}</small></summary>${pl.length?pl.map(p=>`<div class="row"><b>✅ ${p.nom}</b> <small>(${p.latin}, ${bande(p)})</small><div class="kf">${p.fiche}</div></div>`).join(''):'<div class="row lock">Aucune plante repérée pour l\'instant.</div>'}</details>`;}
 // ---------- boucle ----------
 function tick(dt,actif){
  if(!actif||dt<=0||pause()||occupe())return;
  const p=pCible();
  if(p){const e=etape(p);
   if(e.ok){
    if(S.rs===0){S.rs=1;enregistre();fxe('bonus');card('🌊 Étape 1 réussie','Suis maintenant la rivière jusqu\'à '+p.nom+'.',3600);}
    else{S.R[p.id]=1;S.rc=null;S.rs=0;E.points+=20;enregistre();sauve();fxe('niveau');card('🌊 '+p.nom,'Rivière suivie jusqu\'à sa cascade ! +20 plumes. La fiche est dans ton album.',4200);}}}
  const c=plCible();
  if(c){
   const sol=solKm(E.x,E.z),a=altM(E.x,E.z),bon=!E.pose&&sol>.004&&a>=c.a&&a<=c.b&&E.y-sol<.09;
   if(bon)S.pt+=dt;else S.pt=Math.max(0,S.pt-dt*.5);
   if(S.pt>=4){S.P[c.id]=1;S.pt=0;S.pc=null;E.points+=10;enregistre();sauve();fxe('bonus');card('🌿 Plante repérée : '+c.nom,'+10 plumes. La fiche est dans ton album.',3600);}}
 }
 const bilan=()=>({r:parcours().filter(p=>S.R[p.id]).length,rn:parcours().length,p:PL.filter(p=>S.P[p.id]).length,pn:PL.length});
 return {tick,ecranRivieres,ecranPlantes,blocAlbum,bilan,parcours,etat:()=>S,
  cible(){const p=pCible();if(!p)return null;const e=etape(p);return {x:e.x,z:e.z,nom:e.nom};}};
}
