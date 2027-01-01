// Le papangue que l'on joue : celui du Bestiaire de La Réunion (squelette, plumes peintes, gestes faits dans Blender).
// Gestes choisis d'après le vol : plané, battements, freinage quand on reste sur place, piqué en descente rapide.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const ENVERGURE=.00165; // km : un peu plus grand que nature pour rester lisible, comme avant
export async function creerPapangue(T,sc,base='donnees/'){
  const b=atob((await (await fetch(base+'papangue.json')).json()).glb),o8=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o8[i]=b.charCodeAt(i);
  const glb=await new Response(new Blob([o8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const g=await new Promise((ok,ko)=>new GLTFLoader().parse(glb,'',ok,ko));
  // les os restent à l'origine, seul le maillage suit l'oiseau : la ville est à des kilomètres, les plumes trembleraient sinon
  const os=g.scene,peaux=[];os.updateMatrixWorld(true);
  os.traverse(x=>{if(!x.isSkinnedMesh)return;let n=x;while(n&&!/^(haut|moyen|loin)/.test(n.name))n=n.parent;if(!n||n.name.startsWith('haut'))peaux.push(x);else x.visible=false});
  const mats=new Set();for(const m of peaux){m.bindMode=T.DetachedBindMode;m.castShadow=true;m.receiveShadow=false;m.frustumCulled=false;[].concat(m.material).forEach(a=>mats.add(a))}
  // la lumière passe à travers les plumes quand on regarde à contre-jour
  for(const a of mats){if(a.map)a.map.anisotropy=8;if(a.name!=='oeil')a.color.multiplyScalar(.5); /* la ville est éclairée fort, sans compression des hautes lumières : les plumes claires blanchissaient */if(a.name==='plumes'){a.alphaTest=.5;a.transparent=false;a.side=T.DoubleSide;a.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\nreflectedLight.directDiffuse+=max(0.,dot(-normal,directionalLights[0].direction))*.55*directionalLights[0].color*diffuseColor.rgb*RECIPROCAL_PI;\n#endif')}}}
  const corps=new T.Group(),oiseau=new T.Group(),o=new T.Group();o.add(oiseau);oiseau.add(corps);sc.add(o);
  for(const m of peaux){corps.add(m);m.bindMatrix.decompose(m.position,m.quaternion,m.scale)}
  const mix=new T.AnimationMixer(os),A={},P={plane:1,battement:0,freinage:0,pique:0,repos:0};
  for(const n in P){const c=g.animations.find(c=>c.name===n);A[n]=mix.clipAction(c);A[n].play();A[n].setEffectiveWeight(P[n])}
  A.battement.timeScale=A.battement.getClip().duration*3.19;A.freinage.timeScale=A.freinage.getClip().duration*3.6; // 3,19 battements par seconde, comme au Bestiaire
  const pose=()=>{os.updateMatrixWorld(true);for(const m of peaux)m.skeleton.update()};
  // à l'échelle et centré d'après le vol plané
  mix.update(0);pose();o.updateMatrixWorld(true);const boite=new T.Box3(),v=new T.Box3();for(const m of peaux){m.computeBoundingBox();boite.union(v.copy(m.boundingBox).applyMatrix4(m.matrixWorld))}
  const t=boite.getSize(new T.Vector3()),c=boite.getCenter(new T.Vector3()),ec=ENVERGURE/t.x;corps.position.copy(c).negate();oiseau.scale.setScalar(ec);
  const vers=(n,w,dt)=>{P[n]+=(w-P[n])*Math.min(1,dt*5);A[n].setEffectiveWeight(P[n])};
  // posé : de combien le centre de l'oiseau doit être au-dessus du sol pour que ses serres le touchent
  for(const n in P)A[n].setEffectiveWeight(n==='repos'?1:0);mix.update(0);pose();o.updateMatrixWorld(true);boite.makeEmpty();for(const m of peaux){m.computeBoundingBox();boite.union(v.copy(m.boundingBox).applyMatrix4(m.matrixWorld))}
  const pied=Math.max(0,-(boite.min.y-o.position.y));for(const n in P)A[n].setEffectiveWeight(P[n]);mix.update(0);pose();
  return{o,pied,anime(dt,{bat=0,pique=0,frein=0,repos=0}){const r=repos,f=frein*(1-r),p=pique*(1-f)*(1-r),b=Math.min(1,bat)*(1-f)*(1-p)*(1-r);vers('repos',r,dt);vers('freinage',f,dt);vers('pique',p,dt);vers('battement',b,dt);vers('plane',Math.max(0,1-r-f-p-b),dt);mix.update(dt);pose()},
    etat:()=>({envergure:t.x*ec,poids:{...P},triangles:peaux.reduce((s,m)=>s+m.geometry.index.count/3,0),os:peaux[0].skeleton.bones.length})};
}

// « Se poser » (31 déc. 2026) : le papangue descend sur la terre ou sur un toit, replie ses ailes et attend.
// On redécolle avec le même bouton, en poussant le manche vers le haut, ou avec « Aller vite ».
export function creerPose({$,E,pap,sol,toit,eau,libre,info}){
  let etat=null,px=0,pz=0,ax=0,az=0,avant=false;const b=$('bPoser');
  const appui=()=>Math.max(sol(E.x,E.z),toit(E.x,E.z))+pap.pied;
  function maj(humain){const off=humain||!libre();if(off&&etat)etat=null;b.hidden=off;b.textContent=etat?'Redécoller':'Se poser';b.classList.toggle('on',!!etat);
    if(!!etat!==avant){avant=!!etat;$('bPlace').hidden=humain||avant;$('bVite').hidden=avant}}
  function decoller(){if(!etat)return;etat=null;E.y+=.007;E.vit=.02;E.tangage=.45;maj(false)}
  function poser(){const d=Math.min(.025,E.vit*.6);let x=E.x+Math.sin(E.cap)*d,z=E.z+Math.cos(E.cap)*d;
    if(eau(x,z)){x=E.x;z=E.z} // au-dessus de l'eau : on va se poser sur le bord le plus proche, à 1,5 km au plus
    for(let r=.012;eau(x,z)&&r<=1.5;r+=.012)for(let a=0;a<6.28;a+=Math.min(.35,.05/r)){const u=E.x+Math.sin(E.cap+a)*r,v=E.z+Math.cos(E.cap+a)*r;if(!eau(u,v)){x=E.x+Math.sin(E.cap+a)*(r+.004);z=E.z+Math.cos(E.cap+a)*(r+.004);break}}
    if(eau(x,z)){info('Trop loin de la terre : approche-toi de la côte pour te poser.');return}
    px=x;pz=z;ax=E.x;az=E.z;etat='descente';maj(false)}
  b.onclick=()=>etat?decoller():poser();
  for(const i of['bPlace','bVite'])$(i).addEventListener('click',()=>decoller());
  return{get etat(){return etat},maj,decoller,poser,
    // rend vrai tant que le jeu ne doit pas faire voler l'oiseau lui-même
    piloter(dt,ix,iy){if(!etat)return false;
      if(Math.hypot(E.x-ax,E.z-az)>.02){etat=null;maj(false);return false} // on a été transporté ailleurs
      if(iy<-.6){decoller();return false}
      E.cap-=ix*dt*1.2;const dx=px-E.x,dz=pz-E.z,l=Math.hypot(dx,dz),k=l?Math.min(1,dt*1.6,.09*dt/l):0;E.x+=dx*k;E.z+=dz*k;ax=E.x;az=E.z;if(l>.012)E.cap+=Math.atan2(Math.sin(Math.atan2(dx,dz)-E.cap),Math.cos(Math.atan2(dx,dz)-E.cap))*Math.min(1,dt*3);E.vit*=Math.max(0,1-dt*3);E.tangage*=Math.max(0,1-dt*4);E.roulis*=Math.max(0,1-dt*4);
      const but=appui(),h=E.y-but;
      if(etat==='descente'){E.y=Math.max(but+(l>.03?.02:0),E.y-Math.max(.005,h*1.3)*dt);if(E.y-but<.00015&&Math.hypot(px-E.x,pz-E.z)<.002){etat='pose'}else if(l>.004&&l<=.03&&h<.008)E.y=but+.008;pap.anime(dt,{frein:h<.025?1:0,bat:h<.006?.8:0})}
      else{E.y=but;pap.anime(dt,{repos:1})}
      pap.o.position.set(E.x,E.y,E.z);pap.o.rotation.set(0,E.cap,E.roulis,'YXZ');return true}};
}

// « Mode film » (31 déc. 2026) : le papangue vole tout seul d'un lieu à l'autre, la caméra change de plan,
// l'écran n'a plus de boutons, et l'image du jeu s'enregistre en vidéo (sans le son) sur PC ou iPad.
import{travelling,ressort}from'./proche.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,tour=a=>Math.atan2(Math.sin(a),Math.cos(a));
// plans : angle autour de l'oiseau, distance et hauteur (km)
const PLANS=[[0,.0068,.0022],[.45,.04,.022],[1.5,.0058,.001],[2.75,.0062,.0012],[3.14,.0075,.0018],[-1.35,.009,.003],[-.5,.06,.034],[0,.026,.012]];
export function creerModeFilm({$,E,ren,cam,pap,sol,toit,lieux,noms,entrer,sortir,pause,reprendre}){
  let actif=false,cible=null,vus=new Set(),sens=1,temps=0,tourne=0,bat=0,montre=0,oeil=null;
  const V=travelling(PLANS);
  let rec=null,morceaux=[],toile=null,g=null,film=null,depart=0;
  const barre=$('filmBarre'),fini=$('filmFini');
  function choisir(){let L=lieux().filter(l=>!vus.has(l.n)&&Math.hypot(l.x-E.x,l.z-E.z)>.15);
    if(!L.length){vus.clear();L=lieux().filter(l=>Math.hypot(l.x-E.x,l.z-E.z)>.15)}
    let mieux=null,s=1e9;for(const l of L){const d=Math.hypot(l.x-E.x,l.z-E.z),a=Math.abs(tour(Math.atan2(l.x-E.x,l.z-E.z)-E.cap)),q=d+a*.25;if(q<s){s=q;mieux=l}}
    cible=mieux;if(mieux)vus.add(mieux.n);temps=0;tourne=0;sens=Math.random()<.5?-1:1}
  const appui=(x,z)=>Math.max(sol(x,z),toit(x,z),0);
  function piloter(dt){temps+=dt;if(!cible)choisir();
    let but=E.cap+.12,loin=false,d=0;
    if(cible){d=Math.hypot(cible.x-E.x,cible.z-E.z);const vers=Math.atan2(cible.x-E.x,cible.z-E.z),R=.1;loin=d>.6;
      but=d<R*1.6?vers+sens*(Math.PI/2-clamp((d-R)/R,-.8,.8)):vers}
    const w=clamp(tour(but-E.cap)*1.3,-.5,.5);E.cap+=w*dt;
    E.vit+=((loin?.075:.03)-E.vit)*Math.min(1,dt*.8);E.roulis+=(-w*.75-E.roulis)*Math.min(1,dt*2.5);
    let x=E.x+Math.sin(E.cap)*E.vit*dt,z=E.z+Math.cos(E.cap)*E.vit*dt;E.x=clamp(x,-37,37);E.z=clamp(z,-35,35);
    let plancher=0;for(const k of[0,1.5,3,5,8]){const a=appui(E.x+Math.sin(E.cap)*E.vit*k,E.z+Math.cos(E.cap)*E.vit*k);if(a>plancher)plancher=a}
    const vise=Math.max(plancher+.04,cible?cible.y+(cible.h||.02)+.065:0);let v=clamp((vise-E.y)*.7,-.018,.03);
    E.y+=v*dt;const mini=appui(E.x,E.z)+.012;if(E.y<mini)E.y+=(mini-E.y)*Math.min(1,dt*5);
    E.tangage+=(Math.atan2(v,Math.max(E.vit,.02))-E.tangage)*Math.min(1,dt*2);
    bat+=((v>.004||Math.sin(temps*.7)>.7?1:0)-bat)*Math.min(1,dt*3);
    pap.anime(dt,{bat});pap.o.position.set(E.x,E.y,E.z);pap.o.rotation.set(-E.tangage*.9,E.cap,E.roulis,'YXZ');
    if(cible&&d<.25){tourne+=Math.abs(w)*dt;if(tourne>3.8||temps>45)choisir()}else if(temps>90)choisir()}
  function camera(dt){const[az,dist,haut,avant]=V.pas(dt);
    // l'oiseau change de virage d'un coup ; l'œil, lui, prend le virage en douceur
    if(!oeil||Math.hypot(oeil.x-E.x,oeil.z-E.z)>.4)oeil={y:null,cap:E.cap};ressort(oeil,'cap',oeil.cap+tour(E.cap-oeil.cap),1.8,dt);oeil.x=E.x;oeil.z=E.z;
    const a=oeil.cap+az,x=E.x-Math.sin(a)*dist,z=E.z-Math.cos(a)*dist;
    // l'œil monte avant d'arriver sur un toit ou un relief, puis redescend lentement : jamais de saut
    const b=oeil.cap+avant,y=Math.max(E.y+haut,appui(x,z)+.0015,appui(E.x-Math.sin(b)*dist,E.z-Math.cos(b)*dist)+.0015,appui(x+Math.sin(E.cap)*E.vit*1.5,z+Math.cos(E.cap)*E.vit*1.5)+.0015);
    if(oeil.y==null){oeil.y=0;oeil.m=y-E.y}ressort(oeil,'m',y-E.y,2.2,dt);cam.position.set(x,Math.max(E.y+oeil.m,sol(x,z)+.001),z);
    const av=clamp((dist-.01)*.6,0,.04),vx=E.x-x,vz=E.z-z,n=Math.hypot(vx,vz)||1;cam.up.set(0,1,0);cam.lookAt(E.x+vx/n*av,E.y-haut*.25*clamp((dist-.008)*60,0,1),E.z+vz/n*av)}
  // ---------- enregistrement
  const TYPES=['video/mp4;codecs=avc1.640028','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'];
  const possible=()=>!!window.MediaRecorder&&!!HTMLCanvasElement.prototype.captureStream;
  function capturer(){if(!rec||rec.state!=='recording')return;const s=ren.domElement,W=toile.width,H=toile.height,k=Math.max(W/s.width,H/s.height),w=s.width*k,h=s.height*k;
    g.drawImage(s,(W-w)/2,(H-h)/2,w,h);const e=W/innerWidth;g.font='650 '+14*e+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
    for(const[t,px,py]of noms()){const l=g.measureText(t).width+18*e,ht=26*e,x=px*e,y=py*e;g.fillStyle='rgba(12,34,42,.72)';g.beginPath();g.roundRect?g.roundRect(x-l/2,y-ht,l,ht,9*e):g.rect(x-l/2,y-ht,l,ht);g.fill();g.fillStyle='#fff';g.fillText(t,x,y-ht/2)}
    const n=(performance.now()-depart)/1000;$('fTemps').textContent=Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');if(n>300)arreter()}
  function demarrerRec(){if(rec)return;const s=ren.domElement,k=Math.min(1,1920/Math.max(s.width,s.height));toile=document.createElement('canvas');toile.width=Math.round(s.width*k/2)*2;toile.height=Math.round(s.height*k/2)*2;g=toile.getContext('2d',{alpha:false});
    const type=TYPES.find(t=>MediaRecorder.isTypeSupported(t));morceaux=[];
    try{rec=new MediaRecorder(toile.captureStream(30),{mimeType:type,videoBitsPerSecond:12e6})}catch(e){rec=null;$('fTemps').textContent='Enregistrement impossible ici';return}
    const r=rec;r.ondataavailable=e=>{if(e.data.size)morceaux.push(e.data)};
    r.onstop=()=>{const t=(r.mimeType||type||'video/webm').split(';')[0],mp4=t.includes('mp4'),D=new Date(),deux=n=>String(n).padStart(2,'0');
      film=new File(morceaux,'Papang-'+D.getFullYear()+deux(D.getMonth()+1)+deux(D.getDate())+'-'+deux(D.getHours())+deux(D.getMinutes())+deux(D.getSeconds())+(mp4?'.mp4':'.webm'),{type:t});morceaux=[];montrerFilm()};
    depart=performance.now();r.start(1000);$('fRec').textContent='Arrêter';$('fRec').classList.add('on');$('fTemps').textContent='0:00';voirBarre()}
  function arreter(){if(!rec)return;const r=rec;rec=null;if(r.state!=='inactive')r.stop();$('fRec').textContent='Enregistrer';$('fRec').classList.remove('on');$('fTemps').textContent=''}
  function montrerFilm(){if(actif)quitter();pause();fini.hidden=false;const v=$('fVideo');if(v.src)URL.revokeObjectURL(v.src);v.src=URL.createObjectURL(film);
    $('fPoids').textContent=film.name+' · '+(film.size/1e6).toFixed(1).replace('.',',')+' Mo';
    $('fPartager').hidden=!(navigator.canShare&&navigator.canShare({files:[film]}))}
  $('fSauver').onclick=()=>{const a=document.createElement('a');a.href=$('fVideo').src;a.download=film.name;document.body.append(a);a.click();a.remove()};
  $('fPartager').onclick=()=>navigator.share({files:[film]}).catch(()=>{});
  $('fRefaire').onclick=()=>{fini.hidden=true;$('fVideo').pause();demarrer()};
  $('fFermer').onclick=()=>{fini.hidden=true;$('fVideo').pause();reprendre()};
  // ---------- la barre : elle s'efface, un toucher la ramène ; elle n'est jamais dans la vidéo
  function voirBarre(){barre.classList.remove('efface');clearTimeout(montre);montre=setTimeout(()=>barre.classList.add('efface'),4000)}
  for(const n of['pointerdown','pointermove','keydown'])addEventListener(n,()=>{if(actif)voirBarre()},{passive:true});
  $('fRec').onclick=()=>rec?arreter():demarrerRec();$('fQuitter').onclick=()=>{if(rec)arreter();else quitter()};
  function demarrer(){entrer();actif=true;reprendre();cible=null;vus.clear();temps=0;V.repartir();oeil=null;barre.hidden=false;$('fRec').hidden=!possible();voirBarre()}
  function quitter(){if(!actif)return;actif=false;if(rec)arreter();barre.hidden=true;clearTimeout(montre);sortir()}
  return{get actif(){return actif},get enregistre(){return!!rec},demarrer,quitter,piloter,camera,capturer,etat:()=>({actif,cible:cible&&cible.n,plan:V.plan,enregistre:!!rec,film:film&&{nom:film.name,taille:film.size,type:film.type}})};
}
