// Les sons du jeu qui manquaient (31 déc. 2026, demande de KWélafé) : les ailes et le cri du papangue, l'air qui file en vol, les pas, la ville au loin,
// les rivières, les cascades, les fontaines, et les cloches des églises. Fichiers : sons/jeu/ (outils/papang-sons/fabriquer.py). ?sonsjeu=0 les retire.
// Tout passe par le même contexte que la météo ; rien ne se lit avant d'être utile. Distances en mètres, positions de la scène en kilomètres.
const clamp=(v,a,b)=>v<a?a:v>b?b:v,MARGE=.15;
const EGLISE=/^(Église|Eglise|Cathédrale|Notre-Dame|Chapelle|Vieux clocher)/i,SANS=/ruin|Chinoise|Évangélique|Jésus Frère|Téléphérique/i;
/** les clochers : une église par endroit (les données la nomment parfois deux fois), sa cloche selon qu'elle est grande ou petite */
export function clochers(lieux){const L=[];for(const l of lieux){if(!EGLISE.test(l.n)||SANS.test(l.n)||!Number.isFinite(l.x))continue;if(L.some(q=>Math.hypot(q.x-l.x,q.z-l.z)<.09))continue;L.push({nom:l.n,x:l.x,z:l.z,h:/Cathédrale/i.test(l.n)?.026:/Chapelle/i.test(l.n)?.007:.016,chapelle:/^Chapelle/i.test(l.n),t:-1e9})}return L}
/** ce que sonne un clocher quand l'heure passe de a à b (en heures) : l'heure entière, un coup à la demie ; silence la nuit, de 21 h à 6 h */
export function coups(a,b){const h=Math.floor(b);if(b<a||b-a>.2)return 0;if(h<6||b>=21.02)return 0;if(Math.floor(a)<h)return h%12||12;if(a%1<.5&&b%1>=.5)return 1;return 0}
export function creerSonsJeu({contexte,sonOui,cam,lieux=[],eaux=[],chutes=[],base='sons/jeu/'}){
  const B={},st={joues:{},boucles:{}},CL=clochers(lieux),FO=lieux.filter(l=>/^Fontaine/i.test(l.n));let bus=null,sort=null,BO={},T=0,g=31;const h=()=>(g=(g*16807)%2147483647)/2147483647;
  const lire=(ac,n)=>B[n]||(B[n]={b:null,p:fetch(base+n+'.mp3').then(r=>{if(!r.ok)throw new Error(n+' : '+r.status);return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).then(b=>{B[n].b=b}).catch(e=>console.warn('sons du jeu',e))});
  function ouvrir(ac){if(sort===ac)return;sort=ac;bus=ac.createGain();bus.gain.value=0;const c=ac.createDynamicsCompressor();c.threshold.value=-12;c.ratio.value=4;bus.connect(c);c.connect(ac.destination);BO={}}
  const cote=(x,z)=>{const m=cam.matrixWorld.elements,dx=x-cam.position.x,dz=z-cam.position.z,d=Math.hypot(dx,dz);return d<1e-6?0:clamp((dx*m[0]+dz*m[2])/(d+.004),-1,1)*.75};
  /** un bruit : v force, r vitesse, x et z (km) d'où il vient, dans : retard en secondes, sourd : coupe des aigus */
  function jouer(n,{v=.5,r=1,x=null,z=0,dans=0,sourd=0}={}){const ac=contexte();if(!ac||!bus||!sonOui())return false;const q=lire(ac,n);if(!q.b)return false;const s=ac.createBufferSource(),a=ac.createGain();s.buffer=q.b;s.playbackRate.value=r;a.gain.value=v;let f=s;if(sourd){const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=sourd;f.connect(l);f=l}f.connect(a);if(x!=null&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=cote(x,z);a.connect(p);p.connect(bus)}else a.connect(bus);s.start(ac.currentTime+dans);st.joues[n]=(st.joues[n]||0)+1;return true}
  /** une boucle dont on règle la force et la vitesse ; elle ne se lit qu'à la première fois qu'on l'entend */
  function boucle(n,v,r=1,x=null,z=0){const ac=contexte();if(!ac||!bus)return;let q=BO[n];if(!q){if(v<.004)return;const b=lire(ac,n);if(!b.b)return;const s=ac.createBufferSource(),a=ac.createGain(),p=ac.createStereoPanner?ac.createStereoPanner():null;s.buffer=b.b;s.loop=true;s.loopStart=MARGE;s.loopEnd=b.b.duration-MARGE;a.gain.value=0;s.connect(a);if(p){a.connect(p);p.connect(bus)}else a.connect(bus);s.start(0,MARGE+h()*2);q=BO[n]={s,a,p}}
    const t=ac.currentTime;q.a.gain.setTargetAtTime(v,t,.35);q.s.playbackRate.setTargetAtTime(r,t,.2);if(q.p&&x!=null)q.p.pan.setTargetAtTime(cote(x,z),t,.2);st.boucles[n]=+v.toFixed(3)}
  // ---------- les cloches : portées par l'air, plus faibles et plus sourdes au loin, en retard comme le vrai son (340 m/s)
  function sonner(c,n,ecart,force=1){const d=Math.hypot(c.x-cam.position.x,c.z-cam.position.z,c.h+(c.y||0)-cam.position.y)*1000,v=force*.85/(1+Math.pow(d/110,1.45));if(v<.008)return 0;const f=c.chapelle?'cloche-chapelle':'cloche-grave';for(let i=0;i<n;i++)jouer(f,{v,x:c.x,z:c.z,dans:d/340+i*ecart,sourd:clamp(9000-d*7,900,9000)});return v}
  // une petite volée : deux cloches qui se répondent, pas tout à fait régulières
  function volee(c){const d=Math.hypot(c.x-cam.position.x,c.z-cam.position.z)*1000,v=.7/(1+Math.pow(d/110,1.45)),s=clamp(9000-d*7,900,9000);let ok=0;const N=c.chapelle?9:14;for(let i=0;i<N;i++){const k=Math.min(1,.45+i*.14)*Math.min(1,.4+(N-1-i)*.2);ok+=jouer(c.chapelle?'cloche-chapelle':'cloche-grave',{v:v*k,x:c.x,z:c.z,dans:d/340+i*1.62+h()*.05,sourd:s});if(!c.chapelle)jouer('cloche-aigue',{v:v*k*.62,x:c.x,z:c.z,dans:d/340+.71+i*1.33+h()*.05,sourd:s})}return ok}
  // ---------- l'eau : le point de rivière le plus proche, regardé quatre fois par seconde
  const PT=[],GR=new Map(),cle=(a,b)=>Math.floor(a/.06)+','+Math.floor(b/.06);for(const P of eaux)for(let i=0;i<P.length;i+=2){const k=cle(P[i],P[i+1]);let q=GR.get(k);if(!q)GR.set(k,q=[]);q.push(P[i],P[i+1])}
  const pres={r:null,c:null,f:null,t:0};function chercher(E){const X=E.x,Z=E.z;let m=.075,o=null;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const q=GR.get(cle(X+a*.06,Z+b*.06));if(q)for(let i=0;i<q.length;i+=2){const d=Math.hypot(q[i]-X,q[i+1]-Z);if(d<m){m=d;o=[q[i],q[i+1],d*1000]}}}pres.r=o;m=.45;o=null;for(const c of chutes){const q=c.p[c.p.length-1],d=Math.hypot(q[0]-X,q[1]-Z);if(d<m){m=d;o=[q[0],q[1],d*1000,c.h]}}pres.c=o;m=.045;o=null;for(const f of FO){const d=Math.hypot(f.x-X,f.z-Z);if(d<m){m=d;o=[f.x,f.z,d*1000]}}pres.f=o}
  let pas=0,coteP=0,aile=0,cri=14,hAv=null,saut=false,vol0=20;
  /** o : actif, dehors, E, haut (m au-dessus du sol), oiseau, bat (0..1), vit (m/s), pied, vPied (m/s), mou (0 dur, 1 herbe), saut, ville (0..1), hi, heure, pluie (0..1), delta (m/s ou 0) */
  function maj(dt,o){T+=dt;const ac=contexte();if(!ac)return;if(!o.actif){if(bus&&sort===ac)bus.gain.setTargetAtTime(0,ac.currentTime,.12);hAv=o.heure;return}if(ac.state!=='running')return;ouvrir(ac);const E=o.E,nuit=o.hi===3?1:o.hi===2?.35:0;
    bus.gain.setTargetAtTime(sonOui()?(o.dehors?.9:.22):0,ac.currentTime,.2);if(!sonOui())return;
    // le papangue : une aile à chaque battement (3,19 par seconde), un cri de temps en temps ; un vrai papangue se tait souvent en vol
    if(o.oiseau){if(o.bat>.45){aile+=dt*3.19;if(aile>=1){aile%=1;jouer('aile',{v:.04*o.bat,r:.86+h()*.14,sourd:2600})}}else aile=.8;if((cri-=dt)<0){cri=28+h()*50;if(o.hi<3)jouer('cri-'+(1+Math.floor(h()*3)),{v:.2,r:.95+h()*.1})}}
    // les pas : l'enjambée s'allonge quand on court ; plus sourds dans l'herbe et le sable
    if(o.pied){const v=Math.abs(o.vPied);if(v>.25){const enj=v<2.3?.72:v<4.8?1.12:1.45;pas+=v*dt/enj;if(pas>=1){pas%=1;coteP^=1;const n=1+Math.floor(h()*4);jouer('pas-'+n,{v:(v<2.3?.13:.22)*(1-.35*o.mou),r:(.92+h()*.14)*(1-.22*o.mou),sourd:o.mou>.4?1500:0})}}else pas=.6;if(saut&&!o.saut)jouer('pas-2',{v:.34,r:.72});saut=!!o.saut}
    // la ville : une rumeur, le jour, près des rues ; elle s'éteint en montant
    boucle('ville',o.ville*(1-.72*nuit)*(1-.5*o.pluie)*.17/(1+Math.max(0,o.haut-8)/75));
    if((pres.t-=dt)<0){pres.t=.25;chercher(E)}const eau=(q,D)=>q?1/(1+Math.pow(Math.hypot(q[2],Math.max(0,o.haut-2))/D,1.7)):0;
    if(pres.r||BO.riviere)boucle('riviere',eau(pres.r,13)*.42*(1+.5*o.pluie),1,pres.r&&pres.r[0],pres.r&&pres.r[1]);if(pres.c||BO.cascade)boucle('cascade',eau(pres.c,28+Math.min(60,pres.c?pres.c[3]*.6:0))*.6,1,pres.c&&pres.c[0],pres.c&&pres.c[1]);if(pres.f||BO.fontaine)boucle('fontaine',eau(pres.f,9)*.5,1,pres.f&&pres.f[0],pres.f&&pres.f[1]);
    // les cloches : l'heure, la demie, et une petite volée quand on arrive près d'une église
    const n=hAv==null?0:coups(hAv,o.heure);hAv=o.heure;if(n&&CL.length){lire(ac,'cloche-grave');for(const c of CL)if(Math.hypot(c.x-E.x,c.z-E.z)<1.1&&(!c.chapelle||n===1)){sonner(c,n,2.3);c.t=T-240}}
    if(T>vol0&&o.hi<3){let m=.34,p=null;for(const c of CL){const d=Math.hypot(c.x-E.x,c.z-E.z,Math.max(0,o.haut-20)/1000);if(d<m){m=d;p=c}}if(p){lire(ac,'cloche-aigue');lire(ac,p.chapelle?'cloche-chapelle':'cloche-grave');if(T-p.t>420&&volee(p)){p.t=T;vol0=T+40}}}}
  return{maj,jouer,boucle,sonner:(i=0,n=3)=>sonner(CL[i],n,2.3),volee:i=>volee(CL[i]),clochers:CL,etat:()=>({...st,pres,clochers:CL.length,charges:Object.keys(B).filter(n=>B[n].b)}),get bus(){return bus}}
}
