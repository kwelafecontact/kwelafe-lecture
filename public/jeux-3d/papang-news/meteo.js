import * as T from './lib/kwworld-marcheur/three-kw.js';
// Météo dynamique de « Paille-en-queue » : pluie en traits, brume, ciel qui s'assombrit, mer plus agitée, éclairs et tonnerre.
// Les règles (quel temps, où, quand) sont dans le cœur KwFX (commun/kwelafe-fx-vol-meteo.js) ; ce fichier ne fait que dessiner.
import {ARBRES_METEO} from './arbres-meteo.js';
export function creerMeteo({scene:s,host,E,MET,VIVA,SON,cam,solKm,EX,small,onTemps}){
 const ST={forcee:null,cur:{pluie:0,brume:0,nuages:.2,sombre:0,orage:0,vent:.3},glob:MET.ETATS.clair,eclT:8,flash:0,dernier:null,vus:{}};
 const lerp=(a,b,k)=>a+(b-a)*k,mix=(h,g,k)=>{const a=new T.Color(h),b=new T.Color(g);a.lerp(b,k);return a.getHex();};
 const altM=(x,z)=>Math.max(0,solKm(x,z))*1000/EX;
 // pluie : des traits qui tombent autour de la caméra
 const N=small?260:520,R=.2,HH=.16,L=.007,pos=new Float32Array(N*6),sd=[];for(let i=0;i<N;i++)sd.push({x:(Math.random()*2-1)*R,y:Math.random()*HH,z:(Math.random()*2-1)*R,v:.26+Math.random()*.12});
 const gr=new T.BufferGeometry();gr.setAttribute('position',new T.BufferAttribute(pos,3));
 const pluie=new T.LineSegments(gr,new T.LineBasicMaterial({color:0xd5e6f0,transparent:true,opacity:.0,depthWrite:false,fog:false}));pluie.frustumCulled=false;pluie.renderOrder=5;s.add(pluie);
 // éclair : un trait brisé qui descend d'un nuage
 const bpos=new Float32Array(12*3),bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(bpos,3));
 const bolt=new T.Line(bg,new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:1,fog:false,depthWrite:false}));bolt.visible=false;bolt.frustumCulled=false;bolt.renderOrder=6;s.add(bolt);let boltT=0;
 function eclair(){const f=new T.Vector3();cam.getWorldDirection(f);const a=Math.atan2(f.x,f.z)+(Math.random()-.5)*1.1,d=.7+Math.random()*2.2,x=cam.position.x+Math.sin(a)*d,z=cam.position.z+Math.cos(a)*d,g=Math.max(0,solKm(x,z)),top=2.6;
  let px=x,pz=z;for(let i=0;i<12;i++){const u=i/11,y=top+(g-top)*u;if(i>0&&i<11){px+=(Math.random()-.5)*.09;pz+=(Math.random()-.5)*.09;}bpos[i*3]=px;bpos[i*3+1]=y;bpos[i*3+2]=pz;}
  bg.attributes.position.needsUpdate=true;bolt.visible=true;boltT=.2;ST.flash=1;
  const dist=d,delai=Math.min(5,.5+dist*1.4)*1000;setTimeout(()=>{try{SON.tonnerre(Math.max(.25,1-dist/3.2),Math.sin(a-Math.atan2(f.x,f.z))*.8);}catch(e){}},delai);}
 let last=null;
 // à appeler avant de calculer le ciel : choisit le temps, l'adoucit, renvoie l'état local
 function maj(t,sais){const dt=last===null?0:Math.min(.1,t-last);last=t;
  ST.glob=MET.global(E.temps||0,sais.id,ST.forcee);
  const L0=MET.local(ST.glob,E.x,E.z,altM(E.x,E.z),E.temps||0),k=ST.forcee?1-Math.exp(-dt*1.2):1-Math.exp(-dt*.3);
  for(const q in L0)ST.cur[q]=lerp(ST.cur[q],L0[q],k);
  if(ST.glob.id!==ST.dernier){ST.dernier=ST.glob.id;if(onTemps)onTemps(ST.glob);}
  // éclairs
  if(ST.cur.orage>.25){ST.eclT-=dt;if(ST.eclT<=0){ST.eclT=MET.prochainEclair(ST.cur.orage);eclair();}}
  ST.flash=Math.max(0,ST.flash-dt*5);if(boltT>0){boltT-=dt;if(boltT<=0)bolt.visible=false;else bolt.material.opacity=Math.min(1,boltT*8)*(Math.random()<.3?.5:1);}
  ARBRES_METEO.vent.value=ST.cur.vent;ARBRES_METEO.pluie.value=Math.min(1,ST.cur.pluie*1.2);
  // pluie autour de la caméra
  const p=ST.cur.pluie,n=Math.round(N*Math.min(1,p*1.15));gr.setDrawRange(0,p>.03?n*2:0);pluie.visible=p>.03;pluie.material.opacity=.15+.35*p;
  if(pluie.visible){const sl=.004+.01*ST.cur.vent,cx=cam.position.x,cy=cam.position.y,cz=cam.position.z;
   for(let i=0;i<n;i++){const q=sd[i];q.y-=q.v*dt;if(q.y<0)q.y+=HH;const x=cx+q.x,y=cy-HH*.4+q.y,z=cz+q.z;pos.set([x,y,z,x+sl,y-L,z+sl*.4],i*6);}gr.attributes.position.needsUpdate=true;}
  // mer plus agitée, sans reflets quand le ciel est sombre
  const ou=host.oceanUniforms;ou.uRough.value=1+.7*Math.min(1,p+ST.cur.orage*.4);ou.uDay.value=1-.5*ST.cur.sombre;ou.uSpark.value=Math.max(0,1-ST.cur.sombre*1.6);ou.uMotion.value=1+.4*ST.cur.vent;
  VIVA.ST.meteo=ST.cur.nuages;VIVA.ST.meteoBrume=ST.cur.brume;VIVA.ST.meteoSombre=ST.cur.sombre;
  return ST.cur;}
 // assombrit et grise le ciel (c : couleurs de VOL.ciel)
 function teinter(c){const so=ST.cur.sombre,br=ST.cur.brume,g=Math.max(so,br*.7);
  if(g>.005){c.zenith=mix(c.zenith,0x4f5963,Math.min(1,so*1.25));c.brume=mix(c.brume,0x8e989e,g);c.fond=mix(c.fond,0x8e989e,g);c.soleil=mix(c.soleil,0xb7bdc3,so*.8);
   c.intensiteSoleil*=1-.78*so;c.intensiteCiel*=1-.3*so;c.dore*=1-so;}
  c.intensiteCiel+=ST.flash*2.4;c.intensiteSoleil+=ST.flash*1.2;return c;}
 function brume(fog){const b=Math.max(ST.cur.brume,ST.cur.pluie*.6);if(b>.01){fog.far=Math.max(6.5,fog.far*(1-.82*b));fog.near=Math.max(1.1,fog.near*(1-.92*b));}}
 function label(){const c=ST.cur;return c.orage>.5?'⛈️ Orage':c.pluie>.3?'🌧️ Pluie':c.pluie>.08?'🌦️ Bruine':c.brume>.5?'🌫️ Brume':c.nuages>.6?'☁️ Nuageux':'☀️ Dégagé';}
 return {maj,teinter,brume,label,ST,eclair,setForcee(id){ST.forcee=id||null;}};
}
