// La kaz créole qu'on visite (24 décembre 2026) : modelée dans Blender (outils/papang-aujourdhui/kaz_visite.py), lumière calculée à l'avance.
// De la rue on ne charge que sa façade ; l'intérieur (varangue, salon, chambre, cuisine, objets lontan) n'arrive que quand on entre.
// La maison est imaginée, posée sur un terrain libre du centre : ce n'est pas une maison réelle. ?kaz=0 la coupe.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {paquet} from './ville.js';
export const KAZ_X=-7.89734,KAZ_Z=-27.47845,KAZ_R=-2.834;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,C=Math.cos(KAZ_R),S=Math.sin(KAZ_R);
// repère de la maison, en mètres : a vers la droite de la façade, b vers la rue
const monde=(a,b)=>[KAZ_X+(a*C+b*S)*.001,KAZ_Z+(-a*S+b*C)*.001];
const local=(x,z)=>{const u=(x-KAZ_X)*1000,v=(z-KAZ_Z)*1000;return[u*C-v*S,u*S+v*C]};
const PORTE=[0,6.7];
async function lire(url){const d=await paquet(url),n=d.getUint32(0,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(d.buffer,d.byteOffset+4,n))),R={};for(const k in J)R[k]=new Uint8Array(d.buffer,d.byteOffset+4+n+J[k][0],J[k][1]).slice();return R}

export function creerKaz({sc,cam,ville,sol,base,E,info,fiche,jouer,garde,ui}){
  let y0=-1e9;for(const a of[-5.2,0,5.2])for(const b of[-5.3,0,5.3]){const[x,z]=monde(a,b);y0=Math.max(y0,sol(x,z))}
  const Y=y0+.00035,G=new T.Group();G.position.set(KAZ_X,Y,KAZ_Z);G.rotation.y=KAZ_R;G.scale.setScalar(.001);sc.add(G);
  // le volume de la maison rejoint les bâtiments de la ville : on ne la traverse ni à pied, ni en véhicule, ni en papangue
  {const I=ville.interne,q=[[-5.2,-5.35],[5.2,-5.35],[5.2,6.15],[-5.2,6.15]].map(p=>monde(...p)),cases=new Map();
    const i=Math.floor((KAZ_X-I.X0)/I.LX),j=Math.floor((KAZ_Z-I.Z0)/I.LZ),k=j*I.DX+i,e=new Float32Array(8);q.forEach(([x,z],n)=>{e[n*2]=(x-I.X0-i*I.LX)*1000;e[n*2+1]=(z-I.Z0-j*I.LZ)*1000});
    const X=[e[0],e[2],e[4],e[6]],Z=[e[1],e[3],e[5],e[7]],bb=[Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z)];I.BAT[k].push({cache:true,h:3.2,y:Y*1000,re:1.7,a:[e],bb});
    const n=I.BAT[k].length-1;for(let u=Math.floor(bb[0]/30);u<=Math.floor(bb[2]/30);u++)for(let v=Math.floor(bb[1]/30);v<=Math.floor(bb[3]/30);v++){const c=u*1000+v;let l=I.GR[k].get(c);if(!l)I.GR[k].set(c,l=[]);l.push(n)}}
  // on marche sur les dalles de l'allée, pas dedans
  ville.interne.PAS.push((x,z)=>{if(Math.abs(x-KAZ_X)>.01||Math.abs(z-KAZ_Z)>.01)return 0;const[a,b]=local(x,z);return Math.abs(a)<.58&&b>6.1&&b<8.36?Y-.0004:0});
  const gl=new GLTFLoader(),dehors=new T.Group(),dedans=new T.Group();G.add(dehors,dedans);dedans.visible=false;
  const pret=lire(base+'kaz-dehors.png').then(async R=>{const g=await gl.parseAsync(R.dehors.buffer,'');g.scene.traverse(o=>{if(!o.isMesh)return;const m=o.material;o.material=new T.MeshLambertMaterial({map:m.map,color:m.color,vertexColors:m.vertexColors,side:T.DoubleSide});o.castShadow=o.receiveShadow=true});dehors.add(g.scene)});
  // ---------- l'intérieur, à la demande
  let plan=null,charge=null,teinte=new T.Color(1,1,1);const mats=[],objets=new Map(),vus=new Set(garde.lire('papAuj_kaz',[]));
  const point=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.beginPath();g.arc(32,32,22,0,7);g.fillStyle='rgba(255,210,74,.92)';g.fill();g.lineWidth=7;g.strokeStyle='#14252b';g.stroke();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.SpriteMaterial({map:t,depthWrite:false,fog:false})})();
  async function charger(){const R=await lire(base+'kaz-dedans.png');plan=JSON.parse(new TextDecoder().decode(R.plan));
    const lm=new T.Texture(await createImageBitmap(new Blob([R.lumiere],{type:'image/jpeg'})));lm.flipY=false;lm.colorSpace=T.SRGBColorSpace;lm.channel=1;lm.needsUpdate=true;
    const g=await gl.parseAsync(R.dedans.buffer,'');g.scene.traverse(o=>{if(!o.isMesh)return;const m=o.material,n=new T.MeshBasicMaterial({map:m.map,color:m.color.clone(),vertexColors:m.vertexColors,lightMap:lm,lightMapIntensity:Math.PI*2,side:T.DoubleSide});if(m.name==='verre'){n.transparent=true;n.opacity=.4;n.depthWrite=false}// les fruits de la réserve sont trop fins pour l'atlas de lumière (ils sortaient noirs) : une lumière d'intérieur unie
      if(m.name==='bananes'){n.lightMap=null;n.userData.base=m.color.clone().multiplyScalar(.6);n.color.copy(n.userData.base)}else n.userData.base=m.color.clone();o.material=n;mats.push(n)});
    dedans.add(g.scene);g.scene.updateMatrixWorld(true);
    for(const o of[...g.scene.children]){if(!o.name.startsWith('o_'))continue;const id='obj-'+o.name.slice(2),bb=new T.Box3().setFromObject(o),c=bb.getCenter(new T.Vector3());dedans.worldToLocal(c);const h=(bb.max.y-Y)/.001;const s=new T.Sprite(point);s.position.set(c.x,h+.14,c.z);s.scale.setScalar(.07);s.visible=!vus.has(id);G.add(s);s.visible=false;objets.set(id,{o,s,boite:bb,mats:[]});o.traverse(m=>{if(m.isMesh)objets.get(id).mats.push(m.material)})}
    eclairer(teinte)}
  function eclairer(c){teinte=c;for(const m of mats)m.color.copy(m.userData.base).multiply(c)}
  const heure=nu=>eclairer(nu>.9?new T.Color(.30,.23,.19):nu>.2?new T.Color(1,.80,.62):new T.Color(1,1,1));
  // ---------- la visite, à hauteur des yeux
  const J={dedans:false,a:0,b:4.3,cap:Math.PI,pitch:-.08,avant:0,occupe:false,flash:null};
  const libre=(a,b,r=.22)=>{const B=plan.bornes;if(a<B[0]+r*.3||a>B[2]-r*.3||b<B[1]+r*.3||b>B[3]-r*.3)return false;for(const[x0,z0,x1,z1]of plan.murs){const dx=a-clamp(a,x0,x1),dz=b-clamp(b,z0,z1);if(dx*dx+dz*dz<r*r)return false}return true};
  const piece=()=>J.b>2.8?'La varangue':J.b<-2?'La cuisine':J.a>1.2?'La chambre':'Le salon';
  function suivre(){const[x,z]=monde(J.a,J.b);E.x=x;E.z=z;E.y=Y;E.cap=KAZ_R+J.cap;E.tangage=E.roulis=0}
  function compte(){return plan?plan.objets.filter(i=>vus.has(i)).length:0}
  async function entrer(){if(J.dedans||J.occupe)return false;J.occupe=true;try{if(!charge){info('On ouvre la porte…');charge=charger()}await charge}catch(e){charge=null;J.occupe=false;console.warn('kaz',e);info('La porte ne s\'ouvre pas. Vérifie la connexion et réessaie.');return false}
    J.occupe=false;J.dedans=true;J.a=0;J.b=4.45;J.cap=Math.PI;J.pitch=-.1;dedans.visible=true;dehors.visible=false;for(const[id,o]of objets)o.s.visible=!vus.has(id);suivre();ui(true);info('Touche un objet pour connaître son nom en créole. Glisse à gauche pour marcher, à droite pour regarder.');return true}
  function sortir(){if(!J.dedans)return;J.dedans=false;dedans.visible=false;dehors.visible=true;for(const o of objets.values())o.s.visible=false;const[x,z]=monde(PORTE[0],PORTE[1]+.6);E.x=x;E.z=z;E.y=sol(x,z);E.cap=KAZ_R;cam.fov=cam.aspect<1?72:60;cam.near=.00035;cam.updateProjectionMatrix();ui(false)}
  function avancer(dt,tourne,avant,vite){J.cap-=tourne*dt*2.1;const v=(vite?2.7:1.5)*clamp(avant,-.6,1);let d=v*dt;const n=Math.max(1,Math.ceil(Math.abs(d)/.08));d/=n;
    for(let i=0;i<n;i++){const da=Math.sin(J.cap)*d,db=Math.cos(J.cap)*d;if(libre(J.a+da,J.b+db)){J.a+=da;J.b+=db}else if(libre(J.a+da,J.b))J.a+=da;else if(libre(J.a,J.b+db))J.b+=db;else break}
    J.avant=Math.abs(v)>.1?J.avant+dt*7:0;suivre();if(J.flash&&(J.flash.t-=dt)<=0){for(const m of J.flash.m)m.color.copy(m.userData.base).multiply(teinte);J.flash=null}}
  function regarder(dx,dy){J.cap-=dx*.006;J.pitch=clamp(J.pitch-dy*.004,-.95,.6)}
  const oeil=new T.Vector3();
  function camera(){const h=1.58+Math.abs(Math.sin(J.avant))*.018,[x,z]=monde(J.a,J.b),c=KAZ_R+J.cap,p=J.pitch;cam.position.set(x,Y+h*.001,z);cam.up.set(0,1,0);oeil.set(x+Math.sin(c)*Math.cos(p),cam.position.y+Math.sin(p),z+Math.cos(c)*Math.cos(p));cam.lookAt(oeil);
    const fov=cam.aspect<1?78:62;if(cam.near!==.00012||cam.fov!==fov){cam.near=.00012;cam.fov=fov;cam.updateProjectionMatrix()}}
  // ---------- toucher un objet
  const ray=new T.Raycaster(),nd=new T.Vector2();
  function montrer(id){const o=objets.get(id),f=plan.fiches[id];if(!o||!f)return false;const neuf=!vus.has(id);vus.add(id);o.s.visible=false;if(neuf){garde.ecrire('papAuj_kaz',[...vus]);jouer('bonus')}
    if(J.flash)for(const m of J.flash.m)m.color.copy(m.userData.base).multiply(teinte);J.flash={m:o.mats,t:.55};for(const m of o.mats)m.color.multiplyScalar(1.5);
    const fini=neuf&&compte()===plan.objets.length;fiche(f.nom,`En français : ${f.fr}. ${f.usage} ${f.fait}${f.v==='source'?'':' (Nom et détail à faire confirmer.)'}${fini?' Tu as trouvé tous les objets : raconte-les à quelqu\'un de ta famille.':''}`);return true}
  function toucher(px,py){if(!J.dedans)return false;nd.set(px/innerWidth*2-1,1-py/innerHeight*2);ray.setFromCamera(nd,cam);ray.near=0;ray.far=.0065;const h=ray.intersectObject(dedans,true);
    for(const i of h.slice(0,1)){let o=i.object;while(o&&o!==dedans){const id='obj-'+o.name.slice(2);if(o.name.startsWith('o_')&&objets.has(id))return montrer(id);o=o.parent}}
    // un objet ajouré (le fanal) : le doigt passe entre ses barreaux, sa boîte compte quand même
    {const q=new T.Vector3();for(const[id,o]of objets){if(!ray.ray.intersectBox(o.boite,q))continue;const d=q.distanceTo(cam.position);if(d<ray.far&&(!h[0]||d<h[0].distance+.00005)&&o.boite.getSize(q).length()<.0009)return montrer(id)}}
    // un petit objet : on accepte le plus proche du doigt, s'il est à portée
    let m=null,d0=38;const v=new T.Vector3();for(const[id,o]of objets){o.s.getWorldPosition(v);if(v.distanceTo(cam.position)>.004)continue;v.project(cam);if(v.z>1)continue;const d=Math.hypot((v.x+1)/2*innerWidth-px,(1-v.y)/2*innerHeight-py);if(d<d0){d0=d;m=id}}
    return m&&!(h[0]&&h[0].distance<objets.get(m).s.getWorldPosition(v).distanceTo(cam.position)-.0006)?montrer(m):false}
  return{G,Y,J,pret,entrer,sortir,avancer,regarder,camera,toucher,montrer,heure,piece,compte,libre:(a,b)=>!!plan&&libre(a,b),monde,local,
    total:()=>plan?plan.objets.length:0,objets,
    get dedans(){return J.dedans},
    // dehors : la clôture arrête le marcheur (la maison est déjà dans les bâtiments)
    bute(x,z){const[a,b]=local(x,z);return Math.abs(Math.abs(a)-3.8)<2.55&&Math.abs(b-8.2)<.2},
    devantPorte(x,z){const[a,b]=local(x,z);return Math.hypot(a-PORTE[0],b-PORTE[1])<2.6},
    portail:()=>({x:monde(0,10.2)[0],z:monde(0,10.2)[1],cap:KAZ_R+Math.PI})}}
