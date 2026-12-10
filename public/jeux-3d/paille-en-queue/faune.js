import * as T from './lib/kwworld-marcheur/three-kw.js';
import {creerEspece,SPECS,KM_CM} from './especes.js';
import {creerBarau} from './barau.js';
const BARAU=!/[?&]barau=0\b/.test(location.search);
// Les autres oiseaux de La Réunion, à leur vraie taille relative : ils volent ou se perchent autour du joueur.
export function creerFaune({scene,host,E,VOL,solKm,small,vu,onVu,W,KM,land,couleurSol,H}){
 const N=small?7:12,RMIN=.5,RMAX=2.8,ECH=2;
 const poids={papangue:2,petrel:2,merle:3,tectec:3,zoizo:3,vierge:2};
 const ids=Object.keys(poids);
 const list=[];
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const pick=()=>{const tot=ids.reduce((s,i)=>s+poids[i],0);let r=Math.random()*tot;for(const i of ids){r-=poids[i];if(r<=0)return i;}return ids[0];};
 function altReel(x,z){return Math.max(0,solKm(x,z))*1000/1.35;}
 function vert(x,z){const px=x/KM+W/2,py=z/KM+H/2;const [r,g,b]=couleurSol(px,py);return g-(r+b)/2;}
 function convient(id,x,z){const o=VOL.OISEAUX[id],g=solKm(x,z),mer=g<=.0008,alt=altReel(x,z);
  if(Math.abs(x)>W*KM/2*.9||Math.abs(z)>H*KM/2*.9)return false;
  if(id==='petrel')return mer;
  if(mer)return false;
  if(id==='papangue')return alt>=o.alt[0]&&alt<=o.alt[1];
  if(id==='zoizo')return alt<=o.alt[1]&&vert(x,z)>10;
  return alt>=o.alt[0]&&alt<=o.alt[1]&&vert(x,z)>16;}
 function creerBete(id,x,z){const o=VOL.OISEAUX[id];let m;try{m=(id==='petrel'&&BARAU)?creerBarau(T):creerEspece(SPECS[id]);}catch(e){console.warn('barau',e);m=creerEspece(SPECS[id]);}m.bird.scale.setScalar(ECH);scene.add(m.bird);
  const b={id,o,m,x,z,y:0,cap:Math.random()*6.28,t:Math.random()*10,ph:Math.random()*6.28,etat:o.vol==='plane'?'orbite':'perche',tEtat:rnd(2,7),cx:x,cz:z,r:rnd(.22,.55),ang:Math.random()*6.28,sens:Math.random()<.5?1:-1,haut:o.haut?o.haut*rnd(.5,1.1):0,
   tx:x,tz:z,x0:x,z0:z,dur:1,tv:0};
  b.vit=id==='petrel'?.2:.12;
  if(o.vol==='plane'){m.pose(0);}else{m.pose(1);}
  return b;}
 function placer(b,x,z){b.x=b.cx=x;b.z=b.cz=z;b.tx=x;b.tz=z;}
 function respawn(b){const p=host.worldTarget;for(let t=0;t<14;t++){const id=t<10?pick():b.id;const a=E.cap+rnd(-1.3,1.3),d=rnd(RMIN,RMAX),x=E.x+Math.sin(a)*d,z=E.z+Math.cos(a)*d;
   if(convient(id,x,z)){if(id!==b.id){scene.remove(b.m.bird);const nb=creerBete(id,x,z);Object.assign(b,nb);}else{placer(b,x,z);b.etat=b.o.vol==='plane'?'orbite':'perche';b.m.pose(b.o.vol==='plane'?0:1);}return true;}}
  b.m.bird.visible=false;return false;}
 for(let i=0;i<N;i++){const id=pick();list.push(creerBete(id,0,0));list[i].m.bird.visible=false;}
 let init=false;
 function maj(t,dt){
  if(!init){init=true;list.forEach(b=>{respawn(b);});}
  for(const b of list){
   const dx=b.x-E.x,dz=b.z-E.z,d=Math.hypot(dx,dz);
   if(d>RMAX+.6||!b.m.bird.visible&&Math.random()<.02){respawn(b);continue;}
   b.t+=dt;const m=b.m;
   if(b.o.vol==='plane'){
    b.ang+=b.sens*b.vit/b.r*dt;const nx=b.cx+Math.cos(b.ang)*b.r,nz=b.cz+Math.sin(b.ang)*b.r;
    b.cap=Math.atan2(nx-b.x,nz-b.z);b.x=nx;b.z=nz;
    const g=Math.max(0,solKm(b.x,b.z));b.y=g+b.haut+Math.sin(b.t*.5+b.ph)*.012;
    m.bird.position.set(b.x,b.y,b.z);m.bird.rotation.order='YXZ';m.bird.rotation.set(-.03+Math.sin(b.t*.7+b.ph)*.04,b.cap,-b.sens*.32);
    const bat=b.id==='papangue'?(Math.sin(b.t*.4+b.ph)>.55):(b.id==='petrel'?(Math.sin(b.t*.23+b.ph*3)>.62):false);if(m.maj)m.maj(dt,bat);const ang=(bat?Math.sin(b.t*6)*.45:Math.sin(b.t*1.3)*.05)+.1;
    m.aileG.rotation.z=ang;m.aileD.rotation.z=-ang;m.aileG.userData.hand.rotation.z=ang*.5;m.aileD.userData.hand.rotation.z=-ang*.5;
   }else{
    if(b.etat==='perche'){
     b.tEtat-=dt;const g=Math.max(0,solKm(b.x,b.z));b.y=g+m.hauteurSol*ECH;
     const lookX=Math.sin(b.t*.9+b.ph)*.25;
     m.bird.position.set(b.x,b.y,b.z);m.bird.rotation.order='YXZ';m.bird.rotation.set(-.12+Math.sin(b.t*5+b.ph)*.03,b.cap+lookX,0);
     if(b.tEtat<=0){const a=b.cap+rnd(-1.4,1.4),dd=rnd(.04,.16);let ok=false;for(let q=0;q<6&&!ok;q++){const tx=b.x+Math.sin(a+q)*dd,tz=b.z+Math.cos(a+q)*dd;if(convient(b.id,tx,tz)){b.tx=tx;b.tz=tz;ok=true;}}
      if(ok){b.etat='vol';b.x0=b.x;b.z0=b.z;b.tv=0;b.dur=rnd(1.1,2.2);b.cap=Math.atan2(b.tx-b.x,b.tz-b.z);m.pose(0);}else b.tEtat=rnd(3,6);}
    }else{
     b.tv+=dt;const u=Math.min(1,b.tv/b.dur);b.x=b.x0+(b.tx-b.x0)*u;b.z=b.z0+(b.tz-b.z0)*u;
     const g=Math.max(0,solKm(b.x,b.z));b.y=g+m.hauteurSol*ECH+Math.sin(u*Math.PI)*.012;
     m.bird.position.set(b.x,b.y,b.z);m.bird.rotation.order='YXZ';m.bird.rotation.set(-.2*Math.cos(u*Math.PI),b.cap,0);
     const ang=Math.sin(b.t*28)*.9;m.aileG.rotation.z=ang;m.aileD.rotation.z=-ang;m.aileG.userData.hand.rotation.z=ang*.5;m.aileD.userData.hand.rotation.z=-ang*.5;
     if(u>=1){b.etat='perche';b.tEtat=rnd(3,8);m.pose(1);m.aileG.rotation.z=0;m.aileD.rotation.z=0;}
    }
   }
   m.bird.visible=true;
   const seuil=b.o.vol==='plane'?.2:.14;
   if(d<seuil&&!vu.has(b.id)){onVu(b.id);}
  }
 }
 let last=null;
 host.extra.push(t=>{const dt=last===null?0:Math.min(.1,t-last);last=t;if(dt>0)maj(t,dt);});
 return {list,maj,
  teleporter(x,z){list.forEach(b=>respawn(b));}};
}
