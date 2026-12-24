// L'héroïne jouable (24 déc. 2026) : remplace la silhouette de lib/humain.js par le modèle Blender animé.
// lib/humain.js décide toujours où l'on va ; ici on choisit seulement le mouvement montré. Si le modèle ne charge pas, rien ne change.
// Unité du monde : 1 u = 1 km, le modèle est en mètres.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
export function creerHeroine({T,HM,sol,libre,info}){
  const H={ok:false,posture:'debout',passe:null,haut:1};
  const porte=new T.Group();porte.scale.setScalar(.001);porte.position.y=-.000064; // humain.js soulève son groupe de la semelle de l'ancienne silhouette
  let mix=null,A={},cour=null,pente=0;
  // vitesses de la marche capturée, en m/s : la cadence des pieds suit la vitesse réelle
  const PAS={Marche:1.3,Course:3.4,MarcheArriere:.9,AccroupiMarche:.9,Ramper:.55};
  const UNE={Saut:1.15,Accroupir:1,Relever:1,SeCoucher:2.2,SeRedresser:2};
  function jouer(n,fondu=.18){const a=A[n];if(!a||a===cour)return a;a.reset().setEffectiveWeight(1).play();if(cour)cour.crossFadeTo(a,fondu,false);cour=a;return a}
  function passer(n,apres){const a=jouer(n,.15);if(!a)return;a.timeScale=UNE[n];H.passe={n,apres,t:0,duree:a.getClip().duration/UNE[n]}}
  const place=(cap,x,z)=>{for(const d of[-.00095,-.0005,.0005,.00095])if(!libre(x+Math.sin(cap)*d,z+Math.cos(cap)*d,x,z))return false;return true};
  H.sauter=()=>{if(!H.ok||H.passe)return;if(H.posture!=='debout'){H.lever();return}passer('Saut',null)};
  H.accroupir=()=>{if(!H.ok||H.passe)return;if(H.posture==='accroupie')H.lever();else if(H.posture==='couchee')H.lever();else passer('Accroupir','accroupie')};
  H.coucher=E=>{if(!H.ok||H.passe)return;if(H.posture==='couchee'){H.lever();return}if(!place(HM.cap,E.x,E.z)){info('Pas assez de place pour s’allonger ici.');return}H.posture='couchee';passer('SeCoucher','couchee')};
  H.lever=()=>{if(!H.ok||H.passe||H.posture==='debout')return;passer(H.posture==='couchee'?'SeRedresser':'Relever','debout')};
  H.debout=()=>{H.posture='debout';H.passe=null;if(H.ok)jouer('Repos',.1)};
  // ce que le manche demande, traduit pour HM.avancer (qui compte en parts de 6,5 m/s)
  H.commande=(E,ix,iy,vite,chez)=>{let avant=-iy,vire=-ix*(chez?.7:.9),m=0;
    if(H.passe&&H.passe.n!=='Saut'){avant=0;vire=0}
    if(avant>.12){m=H.posture==='couchee'?.6:H.posture==='accroupie'?1.1:chez?1.3:vite?6:avant<.7?1.5:3.2}
    else if(avant<-.12)m=H.posture==='couchee'?-.4:-1.1;
    if(H.posture==='couchee'){const s=Math.sin(HM.cap),c=Math.cos(HM.cap),d=m<0?-.0011:.0011;if(m&&!libre(E.x+s*d,E.z+c*d,E.x,E.z))m=0;if(vire&&!place(HM.cap+vire*.12,E.x,E.z))vire=0}
    return{vire,monte:m/6.5}};
  // v : vitesse en m/s, négative en reculant
  H.maj=(dt,E,v)=>{if(!H.ok)return;HM.maj();const a=Math.abs(v);
    if(H.passe){const p=H.passe;p.t+=dt;if(p.t>=p.duree-.12){H.passe=null;if(p.apres)H.posture=p.apres}}
    if(!H.passe){const n=H.posture==='couchee'?(a>.08?'Ramper':'Couchee'):H.posture==='accroupie'?(a>.12?'AccroupiMarche':'AccroupiRepos'):a<.2?'Repos':v<0?'MarcheArriere':v<2.3?'Marche':'Course';
      const act=jouer(n,.22);if(act)act.timeScale=PAS[n]?Math.min(1.9,Math.max(.5,a/PAS[n]))*(v<0&&n!=='MarcheArriere'?-1:1):1}
    mix.update(dt);
    const cible=H.posture==='couchee'?.3:H.posture==='accroupie'?.65:1;H.haut+=(cible-H.haut)*Math.min(1,dt*4);
    // couchée, le corps suit la pente : ni la tête ni les pieds ne passent sous le sol
    let t=0,leve=0;if(H.posture==='couchee'){const s=Math.sin(HM.cap),c=Math.cos(HM.cap),d=.0008,av=sol(E.x+s*d,E.z+c*d),ar=sol(E.x-s*d,E.z-c*d);t=-Math.atan2(av-ar,2*d);leve=Math.max(0,(av+ar)/2-HM.y)}
    pente+=(t-pente)*Math.min(1,dt*6);porte.rotation.x=pente;porte.position.y=-.000064+leve};
  const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);
  // le modèle voyage dans un PNG sans perte, comme les autres fichiers binaires du jeu (l'artefact ne sert pas les .glb)
  const lire=async()=>{const im=new Image();im.src='heroine/modele.png';await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
    const p=x.getImageData(0,0,c.width,c.height).data,o=new Uint8Array(c.width*c.height*3);for(let i=0,j=0;i<p.length;i+=4){o[j++]=p[i];o[j++]=p[i+1];o[j++]=p[i+2]}
    const n=new DataView(o.buffer).getUint32(0,true);return o.buffer.slice(4,4+n)};
  H.charge=lire().then(b=>L.parseAsync(b,'heroine/')).then(g=>{const sc=g.scene;
    sc.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;o.castShadow=true;const m=o.material;
      if(m.transparent&&!/high-poly/.test(m.name)){m.transparent=false;m.alphaTest=.35;m.depthWrite=true;m.side=T.DoubleSide}});
    mix=new T.AnimationMixer(sc);for(const c of g.animations){const n=c.name.replace(/\.\d+$/,''),a=mix.clipAction(c);if(n in UNE){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true}A[n]=a}
    for(const o of HM.mesh.children)if(!(o.isMesh&&o.geometry.type==='CircleGeometry'))o.visible=false; // l'ancienne silhouette s'efface, l'ombre ronde reste
    porte.add(sc);HM.mesh.add(porte);H.ok=true;HM.heroine=true;H.actions=A;H.porte=porte;jouer('Repos',0)}).catch(e=>console.warn('héroïne',e));
  return H;
}
