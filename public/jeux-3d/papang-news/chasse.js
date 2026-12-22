// Chasse du papangue (busard de Maillard) : proies au sol, piqué avec les serres, battements d'ailes automatiques.
// Menu réel du papangue : surtout des rats et souris introduits (50 à 70 % de son régime), de jeunes tangues (tenrecs) happés au sol,
// des petits oiseaux (tec-tec, cardinal, moineau) et des geckos verts introduits. Aucune punition : un piqué raté coûte seulement un peu d'élan.
// Aucun moteur modifié : ce module lit l'état E du vol (x, y, z, cap, tangage…) et ne le pilote que pendant le piqué.
import * as T from './lib/kwworld-marcheur/three-kw.js';

const KM_CM=.000092;           // 1 cm réel = 0,000092 km dans le monde du jeu (monde exagéré 9 fois)
let EK=1;const VIS=2;                   // les proies sont agrandies pour rester visibles (comme les autres oiseaux de la faune)

export const PROIES={
 rat:{id:'rat',nom:'Rat',icone:'🐀',poids:5,faim:30,pts:15,vigil:1.5,esq:.5,fuite:.03,
  fait:'Les rats et les souris introduits forment 50 à 70 % du menu du papangue : en les chassant, il rend aussi service aux cultures.'},
 tangue:{id:'tangue',nom:'Jeune tangue',icone:'🦔',poids:3,faim:36,pts:20,vigil:1.9,esq:.35,fuite:.018,
  fait:'Le papangue talonne au sol les jeunes tangues (tenrecs), une espèce introduite de Madagascar. Ses longues serres lui servent à les saisir.'},
 tectec:{id:'tectec',nom:'Tec-tec',icone:'🐦',poids:2,faim:24,pts:25,vigil:.9,esq:.7,fuite:.06,
  fait:'Il attrape aussi des petits oiseaux comme le tec-tec, le cardinal ou le moineau, parfois en plein vol. Ils sont vifs : approche-toi bas pour les surprendre.'},
 gecko:{id:'gecko',nom:'Gecko vert',icone:'🦎',poids:2,faim:16,pts:12,vigil:1.2,esq:.45,fuite:.04,
  fait:'Les geckos verts introduits sont des proies possibles du papangue : on en a observé un capturé par un busard de Maillard.'}
};
const ORDRE=Object.keys(PROIES);

function fusion(parts){const pos=[],nor=[],col=[];
 for(const [g0,hex,mx] of parts){const g=g0.index?g0.toNonIndexed():g0;g.applyMatrix4(mx);g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(hex);
  for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(c.r,c.g,c.b);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g;}
const Q0=new T.Quaternion();
const mx=(x,y,z,sx,sy,sz,rx=0)=>{const q=rx?new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),rx):Q0;return new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(sx,sy,sz));};
const bl=(x,y,z,sx,sy,sz,hex)=>[new T.SphereGeometry(1,7,5),hex,mx(x,y,z,sx,sy,sz)];
const cone=(x,y,z,r,h,hex,rx=0)=>[new T.ConeGeometry(r,h,5),hex,mx(x,y,z,1,1,1,rx)];
// modèles en centimètres réels, avant = +z, sol = y 0
function modele(id){
 if(id==='rat')return fusion([bl(0,3.5,0,3.2,3.4,9,'#6e5d50'),bl(0,3.8,9,2.3,2.4,3.4,'#7d6a5a'),bl(-1.3,5.7,7.5,.9,1.3,.5,'#c9a0a0'),bl(1.3,5.7,7.5,.9,1.3,.5,'#c9a0a0'),bl(0,2.2,-11,.5,.5,8,'#c9a0a0')]);
 if(id==='tangue')return fusion([bl(0,4,0,5,4.4,8,'#8d6c46'),bl(0,3.4,8,2.4,2.4,3.6,'#b99a73'),cone(0,8.4,-1,1,3.4,'#e0d2a6'),cone(2.2,7.8,1,.9,3,'#d3c493'),cone(-2.2,7.8,1,.9,3,'#d3c493'),cone(1.4,8.2,-4,.9,3,'#d3c493'),cone(-1.4,8.2,-4,.9,3,'#d3c493')]);
 if(id==='tectec')return fusion([bl(0,5,0,3.2,3.6,5.5,'#c8682f'),bl(0,8.2,3.8,2.5,2.5,2.5,'#2a2a2a'),bl(0,9.4,5,1.7,.55,1.2,'#f2f2f2'),cone(0,5,-6.5,.8,5,'#2a2a2a',-1.4),cone(0,8.2,7,.55,1.6,'#e0a030',1.57),bl(0,1.4,.5,.4,1.4,.4,'#333'),]);
 return fusion([bl(0,1.8,0,1.9,1.6,6.5,'#3fbf4a'),bl(0,2.1,7,1.7,1.5,2.4,'#4acb55'),bl(0,1.5,-12,.9,.8,7,'#37a843'),bl(.9,3.2,1,.45,.35,.5,'#d6402f'),bl(-.9,3.2,1,.45,.35,.5,'#d6402f'),bl(0,3.2,-2.5,.45,.35,.5,'#d6402f')]);
}

export function creerChasse({scene,E,VOL,solKm,cime,small,W,H,KM,onEvent}){
 const N=small?6:10;
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:true});
 const GEO={};ORDRE.forEach(i=>GEO[i]=modele(i));
 const markGeo=new T.ConeGeometry(1,2.2,6);markGeo.rotateX(Math.PI);markGeo.translate(0,1.1,0);
 const markMat=new T.MeshBasicMaterial({color:0xffd24a,transparent:true,opacity:.92,depthTest:false,depthWrite:false,fog:false});
 const poids=ORDRE.reduce((s,i)=>s+PROIES[i].poids,0);
 const tirage=()=>{let r=Math.random()*poids;for(const i of ORDRE){r-=PROIES[i].poids;if(r<=0)return i;}return ORDRE[0];};
 const hauteurReelle=(x,z)=>Math.max(0,solKm(x,z))*1000/1.35;
 const sol=(x,z)=>Math.max(0,solKm(x,z));
 const proies=[];
 for(let i=0;i<N;i++){const grp=new T.Group(),mesh=new T.Mesh(GEO.rat,mat),mark=new T.Mesh(markGeo,markMat);mark.renderOrder=20;mesh.frustumCulled=false;mark.frustumCulled=false;grp.add(mesh);scene.add(grp);scene.add(mark);grp.visible=false;mark.visible=false;
  proies.push({grp,mesh,mark,def:PROIES.rat,etat:'vide',x:0,z:0,y:0,cap:0,vigil:0,alerte:false,t:0,fuiteT:0,dir:0,ph:Math.random()*6});}
 function convient(x,z){const g=solKm(x,z);if(g<=.0008)return false;if(hauteurReelle(x,z)>1100)return false;if(Math.abs(x)>W*KM/2*.9||Math.abs(z)>H*KM/2*.9)return false;
  try{if(cime&&cime(x,z)>0)return false;}catch(e){}return true;}
 function placer(p){for(let k=0;k<14;k++){const a=E.cap+(k<9?rnd(-1.3,1.3):rnd(-3.1,3.1)),d=rnd(.3,1.5),x=E.x+Math.sin(a)*d,z=E.z+Math.cos(a)*d;
   if(!convient(x,z))continue;const id=tirage(),df=PROIES[id];p.def=df;p.mesh.geometry=GEO[id];p.x=x;p.z=z;p.y=sol(x,z);p.cap=Math.random()*6.28;p.vigil=0;p.alerte=false;p.fuiteT=0;p.etat='repos';p.t=rnd(1,5);
   const f=KM_CM*VIS*EK;p.grp.scale.setScalar(f);p.grp.position.set(x,p.y,z);p.grp.rotation.set(0,p.cap,0);p.grp.visible=true;return true;}
  p.etat='vide';p.grp.visible=false;p.mark.visible=false;return false;}
 // état du piqué
 const S={actif:false,phase:'',t:0,v:0,dir:new T.Vector3(),cible:null,pique:0,serres:0,ab:0,batT:rnd(2,5),batD:0,cool:0,surprise:false,portee:null,proches:0,ciblable:null,sans:0};
 const tmp=new T.Vector3();
 function cherche(){let best=null,bs=1e9;for(const p of proies){if(p.etat==='vide'||p.etat==='portee'||p.etat==='mange')continue;
   const dx=p.x-E.x,dz=p.z-E.z,d=Math.hypot(dx,dz);if(d<.04||d>1.1)continue;const da=Math.atan2(Math.sin(Math.atan2(dx,dz)-E.cap),Math.cos(Math.atan2(dx,dz)-E.cap));if(Math.abs(da)>.62)continue;
   if(E.y-p.y<.003)continue;const sc=d+Math.abs(da)*.35;if(sc<bs){bs=sc;best=p;}}return best;}
 function demarrer(p){S.actif=true;S.phase='chute';S.t=0;S.v=Math.max(.18,E.vit||.2);S.cible=p;S.surprise=!p.alerte&&(E.y-p.y)>.03;
  S.dir.set(Math.sin(E.cap)*Math.cos(E.tangage),Math.sin(E.tangage),Math.cos(E.cap)*Math.cos(E.tangage)).normalize();E.ralenti=0;
  onEvent&&onEvent('pique',{prey:p});}
 function finirChute(rate){const p=S.cible;
  if(rate){E.elan=Math.max(0,E.elan-12);if(p){p.fuiteT=2.2;p.alerte=true;}onEvent&&onEvent('rate',{prey:p});S.portee=null;}
  else{const df=p.def,gain=df.faim,pts=df.pts*(S.surprise?2:1);E.faim=Math.min(100,E.faim+gain);E.elan=Math.min(100,E.elan+15);E.points+=pts;E.proies=(E.proies||0)+1;E.dernierGain=pts;
   p.etat='portee';S.portee=p;onEvent&&onEvent('prise',{prey:p,def:df,gain,pts,surprise:S.surprise});}
  S.phase=rate?'remonte':'attrape';S.t=0;}
 function pasPique(dt){
  S.t+=dt;E.temps+=dt;E.frole=0;E.faim=Math.max(0,E.faim-.28*dt);E.splash=Math.max(0,E.splash-dt);E.ralenti=Math.max(0,(E.ralenti||0)-dt);E.comboT=Math.max(0,(E.comboT||0)-dt);if(E.comboT<=0)E.combo=0;
  if(S.phase==='chute'){const p=S.cible;tmp.set(p.x-E.x,p.y+.0014-E.y,p.z-E.z);const dist=tmp.length();
   S.v=Math.min(.6,S.v+1.1*dt);E.vit=S.v;tmp.multiplyScalar(1/(dist||1));S.dir.lerp(tmp,1-Math.exp(-dt*4.5)).normalize();
   const st=Math.min(dist,S.v*dt);E.x+=S.dir.x*st;E.y+=S.dir.y*st;E.z+=S.dir.z*st;
   const ymin=sol(E.x,E.z)+.0007;if(E.y<ymin)E.y=ymin;
   const capC=Math.atan2(S.dir.x,S.dir.z);const dc=Math.atan2(Math.sin(capC-E.cap),Math.cos(capC-E.cap));E.cap+=dc*Math.min(1,dt*6);E.tangage=Math.asin(Math.max(-1,Math.min(1,S.dir.y)));E.roulis+=(dc*1.2-E.roulis)*Math.min(1,dt*5);E.bat=Math.max(0,E.bat-dt*6);
   S.pique+=(1-S.pique)*Math.min(1,dt*7);S.serres+=((dist<.05?1:0)-S.serres)*Math.min(1,dt*9);
   if(dist<.0048){const esq=p.alerte&&Math.random()<p.def.esq;finirChute(esq);}
   else if(S.t>6){finirChute(true);}
  }else if(S.phase==='attrape'){E.vit*=Math.max(0,1-dt*5);E.tangage+=(.1-E.tangage)*Math.min(1,dt*6);S.serres=1;if(S.t>.4){S.phase='remonte';S.t=0;}
  }else{ // remontée : on repart avec la proie dans les serres, en battant des ailes
   E.vit+=(.2-E.vit)*Math.min(1,dt*2);E.tangage+=(.5-E.tangage)*Math.min(1,dt*3);E.roulis*=Math.max(0,1-dt*4);
   E.x+=Math.sin(E.cap)*Math.cos(E.tangage)*E.vit*dt;E.z+=Math.cos(E.cap)*Math.cos(E.tangage)*E.vit*dt;E.y+=Math.sin(E.tangage)*E.vit*dt+.01*dt;
   const ymin=sol(E.x,E.z)+.0007;if(E.y<ymin)E.y=ymin;
   S.pique+=(0-S.pique)*Math.min(1,dt*3);if(S.t>1.6)S.serres+=(0-S.serres)*Math.min(1,dt*5);
   if(S.t>2.2){S.actif=false;S.cool=.5;S.serres=0;S.pique=0;if(S.portee){const q=S.portee;q.etat='mange';q.t=.4;S.portee=null;}onEvent&&onEvent('fin',{});}
  }
  if(S.portee){const q=S.portee;q.grp.position.set(E.x+Math.sin(E.cap)*.0012,E.y-.0016,E.z+Math.cos(E.cap)*.0012);q.grp.rotation.set(0,E.cap,0);}
 }
 function maj(dt,fond,cam){
  // battements d'ailes automatiques : de temps en temps, 2 à 4 coups d'ailes, même sans toucher le bouton
  S.cool=Math.max(0,S.cool-dt);S.batT-=dt;
  if(S.batT<=0&&!E.pose){S.batD=rnd(.9,1.9);S.batT=S.batD+rnd(3,8);}
  const tAb=(S.batD>0||(S.actif&&S.phase==='remonte'))?1:0;if(S.batD>0)S.batD-=dt;S.ab+=(tAb-S.ab)*Math.min(1,dt*7);if(E.pose)S.ab=0;
  // proies
  let proches=0;
  for(const p of proies){
   if(p.etat==='vide'){if(Math.random()<.08)placer(p);continue;}
   const dx=p.x-E.x,dz=p.z-E.z,d=Math.hypot(dx,dz);
   if(p.etat==='mange'){p.t-=dt;p.grp.scale.setScalar(Math.max(.0001,KM_CM*VIS*EK*Math.max(0,p.t/.4)));if(p.t<=0){p.etat='vide';p.grp.visible=false;p.mark.visible=false;}continue;}
   if(p.etat==='portee'){p.mark.visible=false;continue;}
   if(d>2.4){placer(p);continue;}
   if(d<1.3)proches++;
   // vigilance : une proie qui voit le papangue approcher longtemps finit par s'enfuir
   const d3=Math.hypot(d,E.y-p.y);
   if(!S.actif&&d3<.25&&!E.pose)p.vigil+=dt;else p.vigil=Math.max(0,p.vigil-dt*.5);
   if(p.vigil>p.def.vigil)p.alerte=true;else if(p.vigil<=0&&p.fuiteT<=0)p.alerte=false;
   p.t-=dt;p.ph+=dt*(p.alerte?14:2);
   let mv=0;
   if(p.alerte||p.fuiteT>0){p.fuiteT=Math.max(0,p.fuiteT-dt);const a=Math.atan2(-dx,-dz);const da=Math.atan2(Math.sin(a-p.cap),Math.cos(a-p.cap));p.cap+=da*Math.min(1,dt*6);mv=p.def.fuite*(p.fuiteT>0?2.2:1);}
   else if(p.t<=0){p.t=rnd(1.5,5);p.dir=Math.random()<.45?rnd(-1.5,1.5):0;p.etat=p.dir?'trotte':'repos';}
   else if(p.etat==='trotte'){p.cap+=p.dir*dt*.4;mv=p.def.fuite*.25;}
   if(mv>0){const nx=p.x+Math.sin(p.cap)*mv*dt,nz=p.z+Math.cos(p.cap)*mv*dt;if(convient(nx,nz)){p.x=nx;p.z=nz;}else{p.cap+=2.2;}}
   p.y=sol(p.x,p.z);
   const bob=mv>0?Math.abs(Math.sin(p.ph))*(p.def.id==='tectec'?3:1.2):(p.def.id==='gecko'?0:Math.sin(p.ph)*.25);
   p.grp.position.set(p.x,p.y+bob*KM_CM*VIS*EK,p.z);p.grp.rotation.set(0,p.cap,0);
  }
  S.proches=proches;
  // piqué ou vol normal
  if(S.actif){pasPique(dt);S.ciblable=null;}
  else{
   S.pique+=(0-S.pique)*Math.min(1,dt*6);S.serres+=(0-S.serres)*Math.min(1,dt*6);
   S.ciblable=(!E.pose&&S.cool<=0)?cherche():null;
   if(fond&&!E.pose&&S.cool<=0){if(S.ciblable)demarrer(S.ciblable);else if(S.sans<=0){S.sans=2.5;onEvent&&onEvent('sanscible',{});}}
  }
  S.sans=Math.max(0,S.sans-dt);
  // triangles dorés au-dessus des proies proches : la cible verrouillable est plus grande
  for(const p of proies){const m=p.mark;if(p.etat==='vide'||p.etat==='portee'||p.etat==='mange'){m.visible=false;continue;}
   const d=Math.hypot(p.x-E.x,p.z-E.z,E.y-p.y);if(d>1.4||S.actif&&p!==S.cible){m.visible=false;continue;}
   const e=p===S.ciblable||p===S.cible,k=(.0016+d*.0075)*(e?1.5:1);m.visible=true;m.scale.setScalar(k);m.position.set(p.x,p.y+.0045+d*.009+Math.sin(p.ph*.7+performance.now()*.004)*k*.2,p.z);
   m.material===markMat;}
  return S.actif;
 }
 const ANIM={bat:0,pose:0,marche:0,pas:0,pique:0,serres:0};
 function anim(e){ANIM.bat=Math.max(e.bat||0,S.ab);ANIM.pose=e.pose;ANIM.marche=e.marche||0;ANIM.pas=e.pas||0;ANIM.pique=S.pique;ANIM.serres=S.serres;return ANIM;}
 function reinit(){proies.forEach(p=>{p.etat='vide';p.grp.visible=false;p.mark.visible=false;});S.actif=false;S.portee=null;}
 return {echelle(k){EK=k;for(const p of proies)if(p.grp&&p.grp.visible&&p.etat!=='mange')p.grp.scale.setScalar(KM_CM*VIS*EK);},maj,anim,reinit,forcer(a,b){S.pique=a;S.serres=b;},proies,PROIES,get actif(){return S.actif;},get ciblable(){return S.ciblable;},get proches(){return S.proches;},get phase(){return S.phase;},get batAuto(){return S.ab;},get pique(){return S.pique;},get serres(){return S.serres;}};
}
