// Le Ti train et les barques dans Papang, l'île d'aujourd'hui (24 décembre 2026). Tout compte en mètres depuis le milieu de la ville, comme vehicules.js.
// La voie du bord de mer est imaginée : la vraie ligne a fermé en 1976. Le tracé évite les bâtiments, les rues, les chemins, les murs et les arbres relevés (outils/papang-aujourdhui/voie.py).
import * as T from 'three';
import {flotter as flotterCoque} from './port-bateaux.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,angle=d=>Math.atan2(Math.sin(d),Math.cos(d));
// la houle du temps choisi (0..1) : les barques dansent davantage
export const MER={houle:0};
export const RAMES={locomotive:['locomotive','voiture','voiture','wagon-kann','wagon-kann','wagon-kann'],autorail:['autorail']};
const RAIL=.24,Q0=1.52,Q1=4.22,HQ=.36; // le dessus du rail au-dessus de la terre ; le quai : du bord au dos, et sa hauteur au-dessus du rail

export function creerLontan({K,Cd,P,O,J,sc,bx,bz,mx,mz,kx,kz,ville,sol,corps,surface,petit,halte,voie,front,dansBat}){
  const V=K.VEHICULES,G=new T.Group();G.scale.setScalar(.001);G.position.set(bx,0,bz);G.renderOrder=3;sc.add(G);
  const W=Cd.voieFerree(voie.p.map(([a,b,c])=>[mx(voie.X0+a*.001),c+RAIL,mz(voie.Z0+b*.001)]),{boucle:true});
  const rails=P.rails(W,{talus:1}),vap=P.vapeur({n:petit?70:140}),sil=P.sillage();for(const m of[rails.groupe,vap.points,sil.maille])G.add(m);
  // tant que la vraie ligne est revenue (gare.js), celle-ci, imaginée, s'en va avec sa halte et sa rame
  let absent=false;const HM_=[];
  // ---------- la halte
  const HA=(()=>{const q=W.proche(mx(voie.X0+voie.halte[0]*.001),mz(voie.Z0+voie.halte[1]*.001)),a=W.a(q.s,{});return{s:q.s,x:a.x,y:a.y,z:a.z,cap:a.cap}})(),hs=Math.sin(HA.cap),hc=Math.cos(HA.cap); // le quai est à gauche du train, côté boulevard
  const dansH=(x,z)=>{const a=x-HA.x,b=z-HA.z;return[a*hs+b*hc,a*hc-b*hs]},enH=(l,g)=>[HA.x+hs*l+hc*g,HA.z+hc*l-hs*g];
  if(halte){const g=halte.scene||halte;g.updateMatrixWorld(true);g.traverse(o=>{if(!o.isMesh)return;const A=o.geometry.attributes,n=A.position.count,p=new Float32Array(n*3),q=new Float32Array(n*3),c=new Float32Array(n*3),v=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(o.matrixWorld);
      for(let i=0;i<n;i++){v.fromBufferAttribute(A.position,i).applyMatrix4(o.matrixWorld);p.set([v.x,v.y,v.z],i*3);v.fromBufferAttribute(A.normal,i).applyMatrix3(nm).normalize();q.set([v.x,v.y,v.z],i*3);const k=(A.color.itemSize>3?.45+.55*A.color.getW(i):1)*.94;c.set([A.color.getX(i)*k,A.color.getY(i)*k,A.color.getZ(i)*k],i*3)}
      const B=new T.BufferGeometry();B.setAttribute('position',new T.BufferAttribute(p,3));B.setAttribute('normal',new T.BufferAttribute(q,3));B.setAttribute('color',new T.BufferAttribute(c,3));B.setIndex(o.geometry.index);const m=new T.Mesh(B,new T.MeshStandardMaterial({vertexColors:true,roughness:.82}));m.castShadow=m.receiveShadow=true;const[ox,oz]=enH(-9,Q0);m.position.set(ox,HA.y-.02,oz);m.rotation.y=HA.cap+Math.PI;/* dans le dessin, x va le long et y vers le dos du quai */G.add(m);HM_.push(m)})}
  // ---------- marcher sur le lit de cailloux et sur le quai
  let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(let i=0;i<=W.points;i++){x0=Math.min(x0,W.X[i]);x1=Math.max(x1,W.X[i]);z0=Math.min(z0,W.Z[i]);z1=Math.max(z1,W.Z[i])}x0=Math.floor(x0)-6;z0=Math.floor(z0)-6;x1=Math.ceil(x1)+6;z1=Math.ceil(z1)+6;
  const NX=x1-x0+1,NZ=z1-z0+1,ID=new Int16Array(NX*NZ).fill(-1);{const D=new Float32Array(NX*NZ).fill(9);for(let i=0;i<W.points;i++){const a=W.X[i],b=W.Z[i];for(let u=Math.floor(a-3-x0);u<=a+3-x0;u++)for(let v=Math.floor(b-3-z0);v<=b+3-z0;v++){const d=Math.hypot(x0+u+.5-a,z0+v+.5-b),k=v*NX+u;if(d<D[k]){D[k]=d;ID[k]=i}}}}
  const oA={};function voieA(x,z){if(x<x0||z<z0||x>=x1||z>=z1)return null;const i=ID[Math.floor(z-z0)*NX+Math.floor(x-x0)];if(i<0)return null;const j=(i+1)%W.points,dx=W.X[j]-W.X[i],dz=W.Z[j]-W.Z[i],l=Math.hypot(dx,dz)||1;oA.d=Math.abs((x-W.X[i])*dz-(z-W.Z[i])*dx)/l;oA.y=W.Y[i];oA.s=i*W.pas;return oA}
  function haut(X,Z){if(absent)return 0;const x=mx(X),z=mz(Z);if(x<x0-8||z<z0-8||x>x1+8||z>z1+8)return 0;let y=0;const a=voieA(x,z);if(a&&a.d<2.4)y=a.y-.2-Math.max(0,a.d-1.18)*.627;const[l,g]=dansH(x,z);if(g>Q0&&g<Q1){const m=Math.abs(l)-9;if(m<1.02)y=HA.y-.02+HQ-Math.max(0,m)*.69}return y*.001}
  ville.interne.SOLS.push(haut);
  // le quai arrête les voitures, l'abri arrête aussi les gens
  {const pan=(l0,g0,l1,g1,e,h)=>{const a=enH(l0,g0),b=enH(l1,g1);return{x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,cap:Math.atan2(b[0]-a[0],b[1]-a[1]),l:e,L:Math.hypot(b[0]-a[0],b[1]-a[1])/2,haut:HA.y+h,mur:true}};front.push(pan(-10,Q0+.1,10,Q0+.1,.1,.4),pan(-10,Q1-.1,10,Q1-.1,.1,.4),pan(-10,Q0,-10,Q1,.1,.4),pan(10,Q0,10,Q1,.1,.4),pan(-2.6,Q0+2.42,2.6,Q0+2.42,.12,2.9))}
  function bute(x,z){if(absent)return false;const[l,g]=dansH(x,z);if(Math.abs(l)>9||g<Q0||g>Q1+.4)return false;const u=g-Q0;if(Math.abs(l)<2.85&&Math.abs(u-2.42)<.28)return true;if(Math.abs(Math.abs(l)-6.8)<1.12&&Math.abs(u-1.4)<.2)return true;return[-2.6,-.87,.87,2.6].some(a=>Math.hypot(l-a,u-.95)<.24)}

  // ---------- la rame : une seule à la fois ; elle attend à la halte
  const R={nom:null,vs:[],T:null,s0:0,b:0};
  function rame(k){if(R.nom===k){R.T.s=R.s0;R.T.vf=0;R.T.pas(.005);R.T.poserTrain(R.vs);return R.vs[0]}for(const v of R.vs){(v.gens||[]).slice().forEach(p=>O.retirer(p));P.retirer(v)}
    R.nom=k;R.s0=HA.s+(k==='autorail'?6.7:9.8);R.T=Cd.train({voie:W,compo:RAMES[k],monde:{sol:(x,z,o)=>{o.y=0;return o}},aide:.7,s:R.s0});R.vs=RAMES[k].map(id=>{const v=P.ajouter(id,{couleur:V[id].couleur});v.rail=true;v.bord=1;return v});R.T.poserTrain(R.vs);R.b=0;R.plein=false;return R.vs[0]}
  // on ne remplit les voitures que de près
  function voyageurs(oui){if(oui===R.plein)return;R.plein=oui;R.vs.forEach((v,i)=>{if(v===J.v)return;if(!oui){(v.gens||[]).slice().forEach(p=>O.retirer(p));return}if(v.id==='voiture')O.remplir(v,(petit?5:8)-i*2,11+i*7)});if(oui&&R.nom==='autorail'&&R.vs[0]!==J.v){O.remplir(R.vs[0],petit?6:12,7);const m=(R.vs[0].gens||[]).find(p=>K.habitacle('autorail').places[p.place][4]);if(m)O.retirer(m)}}
  // quelqu'un ou quelque chose sur les rails, devant : le train s'arrête de lui-même
  function libre(){const t=R.T,D=t.vf*t.vf/1.55+Math.abs(t.vf)*.8+t.fiche.nez+4,L=W.longueur,w=(x,z,r)=>{const a=voieA(x,z);if(!a||a.d>1.7+r)return false;const d=(((a.s-t.s)*t.sens*(t.etat.arriere?-1:1))%L+L)%L;return d<D+r};for(const p of O.liste)if(!p.vehicule&&p!==J.p&&w(p.x,p.z,.4))return false;for(const v of P.liste)if(!v.rail&&!v.eau&&w(v.x,v.z,1.6))return false;return true}

  // ---------- les barques : trois, au mouillage devant le Barachois
  let port=null; // les bateaux du port de Sainte-Marie, quand on en est près (port-bateaux.js)
  const eauY=(x,z)=>MER.hauteur?MER.hauteur(kx(x),kz(z),x,z):(1+3*MER.houle)*(.045*Math.sin(x*.42+J.t*1.25)+.03*Math.sin(z*.61-J.t*.9)),fond=(x,z)=>{const h=sol(kx(x),kz(z))*1000;if(h>.12)return h;const p=port?port.ponton(kx(x),kz(z)):0;return p>.12?p+.6:-2.6},eau={y:eauY,fond};
  const heurts=(x,z,r,moi)=>(port?B.concat(port.B):B).filter(v=>v!==J.v&&Math.hypot(v.x-x,v.z-z)<r+5).map(corps),monde={eau,sol:(x,z,o)=>{o.y=Math.max(fond(x,z),eauY(x,z));o.nx=o.nz=0;o.ny=1;o.mou=0;o.mu=1;o.freine=0;return o},heurts};
  function flotter(v){if(v.id!=='kano')return flotterCoque(v,K.brut(V[v.id].base),eauY);const s=Math.sin(v.cap),c=Math.cos(v.cap),a=eauY(v.x+s*1.9,v.z+c*1.9),b=eauY(v.x-s*1.9,v.z-c*1.9),g=eauY(v.x+c*.5,v.z-s*.5),d=eauY(v.x-c*.5,v.z+s*.5);v.y=(a+b)/2-K.brut('kano').tirant*.95;v.pente=Math.atan2(a-b,3.8);v.devers=Math.atan2(g-d,1)*.6;v.sol=v.y-9}
  const B=[];for(const[X,Z,cap,c]of[[-8.1670,-28.0255,-2.3,'lagon'],[-8.1450,-28.0680,-1.9,'letchi'],[-8.1890,-28.0140,-2.7,'kurkuma']]){let x=mx(X),z=mz(Z);for(let k=0;k<60&&fond(x,z)>-1;k++){x-=Math.sin(.9)*1.5;z-=Math.cos(.9)*1.5}const v=P.ajouter('kano',{x,z,cap,couleur:c});v.eau=true;v.chez=[x,z,cap];flotter(v);B.push(v)}
  // l'eau contre la coque : le reflet sombre du bateau et un liseré d'écume, pour qu'il soit posé dans la mer et non dessus
  const uO={t:{value:0},j:{value:1}},mO=new T.ShaderMaterial({uniforms:uO,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 q;uniform float t,j;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float b(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float u=clamp((q.y+.5)/2.9,-1.,1.),w=.60*(1.-pow(max(u,0.),2.4))*(1.-.16*pow(max(-u,0.),3.)),d=abs(q.x)-w;d=max(d,max(-q.y-2.62,q.y-2.45));float n=b(q*3.1+vec2(t*.25,-t*.2)),s=b(q*9.+t*.4);float o=smoothstep(.62+.3*n,-.1,d)*.62,e=smoothstep(.17,.03,abs(d-.05-.07*n))*smoothstep(.42,.75,s)*.55;gl_FragColor=vec4(mix(vec3(.012,.035,.045),vec3(.80,.88,.90),e)*j,max(o,e)*smoothstep(-.16,-.06,d));}'}),gO=new T.PlaneGeometry(3.4,7.4).rotateX(-Math.PI/2);
  for(const v of B){const m=v.ombre=new T.Mesh(gO,mO);m.renderOrder=2;G.add(m)}
  // les deux lanternes de la halte, la nuit
  const mL=new T.MeshBasicMaterial({color:0xffd9a0}),mH=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;void main(){float r=length(q);gl_FragColor=vec4(vec3(1.,.72,.38)*.34*pow(max(1.-r,0.),1.7),1.);}'}),NL=new T.Group();NL.visible=false;G.add(NL);
  for(const l of[-4.6,4.6]){const[x,z]=enH(l,Q0+1.9),a=new T.Mesh(new T.SphereGeometry(.105,14,10),mL),b=new T.Mesh(new T.PlaneGeometry(5,2.68).rotateX(-Math.PI/2),mH);a.position.set(x,HA.y+HQ+2.66,z);const[u,w]=enH(l,Q0+1.35);b.position.set(u,HA.y+HQ+.012,w);b.rotation.y=HA.cap+Math.PI/2;NL.add(a,b)}
  let nuit_=0;function lumiere(n){NL.visible=n>.3&&!absent;nuit_=n;uO.j.value=1-.9*n}
  // du monde à bord de la première, seulement quand on est assez près pour le voir
  function pecheur(oui){const v=B[0];if(v===J.v||oui===!!(v.gens&&v.gens.length))return;if(oui)O.remplir(v,1,4);else(v.gens||[]).slice().forEach(p=>O.retirer(p))}
  function barqueLibre(x,z){let m=null,b=1e9;for(const v of B){const d=Math.hypot(v.x-x,v.z-z);if(d<b){b=d;m=v}}return m}
  // un coin de terre où mettre le pied, au plus près de la barque
  function terre(v){for(let r=1.5;r<=16;r+=.75)for(let a=0;a<6.28;a+=.35){const x=v.x+Math.cos(a)*r,z=v.z+Math.sin(a)*r,h=sol(kx(x),kz(z))*1000;if(h>.45&&h<9&&!dansBat(kx(x),kz(z))&&!ville.bute(kx(x),kz(z)))return[x,z];if(port){const p=port.ponton(kx(x),kz(z));/* juste avant bute : port.js garde le dernier niveau demandé */if(p>.3&&!ville.bute(kx(x),kz(z)))return[x,z,p]}}return null}

  // ---------- à chaque image ; cx, cz : l'œil, en mètres
  let bouffee=null;function maj(dt,cx,cz,hautKm,jeu){const dT=Math.hypot(cx-R.T.poses[0].x,cz-R.T.poses[0].z),dB=Math.hypot(cx-B[0].x,cz-B[0].z);G.visible=hautKm<.9;rails.groupe.visible=hautKm<.6&&!absent;if(!absent)voyageurs(jeu&&dT<160);pecheur(jeu&&dB<140);
    if(!absent&&!(J.c&&J.c.rail)&&R.T.vf===0){R.T.etat.charge=0;if(dT>300&&Math.hypot(cx-HA.x,cz-HA.z)>300&&(R.nom!=='locomotive'||Math.abs(R.T.s-R.s0)>2))rame('locomotive')} // laissé en route, il rentre à la halte dès qu'on est loin
    if(dT<700&&R.nom==='locomotive'&&dt>0){vap.machine(R.vs[0],R.T,dt);if(R.b!==R.T.etat.bouffees){R.b=R.T.etat.bouffees;if(bouffee)bouffee(R.T,dT)}}vap.maj(dt);
    if(dB<900||J.c&&J.c.bateau)for(const v of B){if(v===J.v&&J.c)continue;if(Math.hypot(v.x-cx,v.z-cz)>420&&(v.x!==v.chez[0]||v.z!==v.chez[1])){v.x=v.chez[0];v.z=v.chez[1];v.cap=v.chez[2]}flotter(v)}uO.t.value=J.t;for(const v of B){v.ombre.visible=dB<900||J.v===v;v.ombre.position.set(v.x,eauY(v.x,v.z)+.004,v.z);if(J.v===v&&J.etat==='volant'&&v.quat)v.ombre.quaternion.copy(v.quat);else v.ombre.rotation.set(0,v.cap,0)}
    if(J.c&&J.c.bateau&&J.etat==='volant')sil.suivre(J.v,J.c,dt)}
  function absente(v){if(absent===v)return;absent=v;HM_.forEach(m=>{m.visible=!v});vap.points.visible=!v;lumiere(nuit_);if(v){voyageurs(false);R.vs.forEach((q,i)=>{q.x=9e4+i*20;q.z=9e4;q.y=-900});R.T.vf=0}else{const k=R.nom;R.T.s=R.s0;R.T.pas(.005);R.T.poserTrain(R.vs);R.plein=false}}
  rame('locomotive');
  return{brancherPort(q){port=q;monde.vent=q.vent},eauY,absente,G,W,HA,lumiere,R,B,rame,libre,bute,eau,monde,terre,barqueLibre,flotter,maj,vider:()=>sil.vider(),surBouffee(f){bouffee=f},voieA,enH};
}
