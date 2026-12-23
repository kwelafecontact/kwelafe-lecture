// Copie de jeux/papang-aujourdhui/circulation.js pour Mayotte : on y roule à droite, et les rues arrivent dalle par dalle (ajouter).
// La circulation : chaque véhicule suit une vraie rue, garde sa distance avec celui de devant, attend son tour au carrefour
// et s'arrête devant ce qui se trouve sur son chemin. Longueurs en km, comme le reste de la ville.
import * as T from 'three';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
export const REGLES={ecart:.0025,temps:1.4,acc:.0019,frein:.0032,carrefour:.0065,patience:9}; // 2,5 m à l'arrêt, plus 1,4 s de route
export function creerCirculation({sc,MOD,mMod,sol,petit,arret,toit}){
  const NOE=new Map(),cn=(x,z)=>Math.round(x*2e4)+','+Math.round(z*2e4),ROUL=[];
  const GRR=new Map();
  function ajouter(L){for(const r of L){if(r.t>4||r.im>5||r.w<.0036)continue;ROUL.push(r);const n=r.X.length-1;r.no=[0,0];for(const[b,i]of[[0,0],[1,n]]){const c=cn(r.X[i],r.Z[i]);let q=NOE.get(c);if(!q)NOE.set(c,q={L:[],qui:null});q.L.push([r,b]);r.no[b]=q}
    const m=r.X.length>>1,c=Math.floor(r.X[m]/.2)+','+Math.floor(r.Z[m]/.2);let q=GRR.get(c);if(!q)GRR.set(c,q=[]);q.push(r)}}
  const NV=petit?34:70,NC=petit?4:8,mV=new T.InstancedMesh(MOD['voiture'],mMod,NV),mC=new T.InstancedMesh(MOD['car'],mMod,NC);for(const m of[mV,mC]){m.frustumCulled=false;m.castShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(m)}
  const taille=g=>{g.computeBoundingBox();const b=g.boundingBox;return[(b.max.z-b.min.z)/2,(b.max.x-b.min.x)/2]},TV=taille(MOD['voiture']),TC=taille(MOD['car']),kc=new T.Color();
  const TEI=[[.86,.86,.85],[.80,.80,.80],[.05,.05,.06],[.34,.36,.38],[.42,.03,.03],[.04,.10,.30],[.55,.56,.58],[.62,.60,.52]],AUT=[];
  for(let i=0;i<NV+NC;i++){const bus=i>=NV,m=bus?mC:mV,c=bus?[[.85,.85,.82],[.10,.36,.52],[.72,.62,.10]][i%3]:TEI[i%TEI.length];m.setColorAt(bus?i-NV:i,kc.setRGB(...c));AUT.push({i,bus,lg:bus?TC[0]:TV[0],la:bus?TC[1]:TV[1],r:null,n:null,s:0,d:1,v:0,x:0,z:0,a:0,ex:0,ez:0,att:0,tient:[]})}
  const Rm=petit?.38:.55,M4=new T.Matrix4(),Q4=new T.Quaternion(),E3=new T.Euler(),v3=new T.Vector3(),s1=new T.Vector3(1,1,1);
  // ---------- la place libre sous le ciel : dans une ruelle, un toit ou un auvent dépasse souvent sur la rue. Tous les 1,5 m, jusqu'où peut-on
  // se tenir à droite de l'axe (dans un sens, puis dans l'autre) sans passer dessous ? Si l'axe lui-même est couvert, aucune voiture n'y va.
  const PAS=.0015,LARG=TV[1]+.00025;
  function profil(r){if(r.pr!==undefined)return r.pr;const of=(r.f&3)===0?clamp(r.w*.25,.00102,.0024):0;if(!toit)return r.pr={of};
    const n=Math.max(1,Math.ceil(r.L/PAS)),A=[new Float32Array(n+1),new Float32Array(n+1)];let ferme=false,ras=true,a=1;const der=r.S.length-1;
    for(let k=0;k<=n&&!ferme;k++){const s=r.L*k/n;while(a<der&&r.S[a]<s)a++;const f=clamp((s-r.S[a-1])/Math.max(1e-7,r.S[a]-r.S[a-1]),0,1),dx=r.X[a]-r.X[a-1],dz=r.Z[a]-r.Z[a-1],l=Math.hypot(dx,dz)||1,x=r.X[a-1]+dx*f,z=r.Z[a-1]+dz*f,nx=-dz/l,nz=dx/l;
      const lib=[0,1].map(c=>{const e=c?-1:1;let q=0;while(q<of+LARG&&toit(x+nx*e*q,z+nz*e*q)<0)q+=.0002;return q});
      if(lib[0]+lib[1]<2*LARG){ferme=true;break}for(const c of[0,1]){const v=Math.max(lib[c]-LARG,-(lib[1-c]-LARG));A[c][k]=Math.min(of,v);if(v<of)ras=false}}
    if(ferme)return r.pr={ferme};if(ras)return r.pr={of};
    // on s'écarte et on revient en douceur : le plus étroit des 6 m alentour, puis une moyenne
    return r.pr={of,n,T:A.map(B=>{const m=B.map((v,i)=>{let w=v;for(let j=Math.max(0,i-4);j<=Math.min(n,i+4);j++)w=Math.min(w,B[j]);return w});return m.map((v,i)=>{let t=0,q=0;for(let j=Math.max(0,i-2);j<=Math.min(n,i+2);j++){t+=m[j];q++}return Math.min(t/q,B[i])})})}}
  const cotes=(r,s,d)=>{const p=profil(r);if(p.ferme)return 0;if(!p.T)return p.of;const u=clamp(s/r.L,0,1)*p.n,i=Math.min(p.n-1,Math.floor(u)),B=p.T[d>0?0:1];return B[i]+(B[i+1]-B[i])*(u-i)};
  // ---------- où est un point de la route, à droite de l'axe
  function surRoute(r,s,d,o){let a=1;const n=r.S.length-1;while(a<n&&r.S[a]<s)a++;const f=clamp((s-r.S[a-1])/Math.max(1e-7,r.S[a]-r.S[a-1]),0,1),dx=(r.X[a]-r.X[a-1])*d,dz=(r.Z[a]-r.Z[a-1])*d,l=Math.hypot(dx,dz)||1,of=cotes(r,s,d);o.x=r.X[a-1]+(r.X[a]-r.X[a-1])*f-dz/l*of;o.z=r.Z[a-1]+(r.Z[a]-r.Z[a-1])*f+dx/l*of;o.a=Math.atan2(dx,dz);o.y=r.pos?r.Y[a-1]+(r.Y[a]-r.Y[a-1])*f:-1;return o}
  // la suite de la route est choisie d'avance : on peut regarder au-delà du carrefour
  function issues(r,d,bus){const b=d>0?1:0,o=r.no[b].L.filter(([q,e])=>q!==r&&!profil(q).ferme&&!((q.f&3)===1&&e===1)&&!((q.f&3)===2&&e===0)&&(!bus||q.im<=4&&q.w>=.0055));return o.length?o:(r.f&3)===0?[[r,b]]:[]}
  function suite(c){const o=issues(c.r,c.d,c.bus);return o.length?o[Math.random()*o.length|0]:null}
  const P={};
  function devant(c,a,o){let r=c.r,s=c.s+c.d*a,d=c.d;if(s>r.L||s<0){if(!c.n)return null;const re=s>r.L?s-r.L:-s;[r,d]=[c.n[0],c.n[1]?-1:1];if(re>r.L)return null;s=c.n[1]?r.L-re:re}return surRoute(r,s,d,o)}
  // deux rectangles se touchent-ils ? (axes séparateurs), marge m
  function touche(x,z,a,l,w,o,m){const dx=o.x-x,dz=o.z-z;if(dx*dx+dz*dz>(l+o.lg+w+o.la+m)**2)return false;const s=Math.sin(a),c=Math.cos(a),S=Math.sin(o.a),C=Math.cos(o.a),k=Math.abs(s*S+c*C),q=Math.abs(s*C-c*S);return Math.abs(dx*s+dz*c)<l+m+o.lg*k+o.la*q&&Math.abs(dx*c-dz*s)<w+m*.4+o.lg*q+o.la*k&&Math.abs(dx*S+dz*C)<o.lg+m+l*k+w*q&&Math.abs(dx*C-dz*S)<o.la+m*.4+l*q+w*k}
  const lacher=c=>{for(const n of c.tient)if(n.qui===c)n.qui=null;c.tient.length=0};
  function semer(c,x,z,loin){lacher(c);for(let t=0;t<16;t++){const a=Math.random()*6.28,d=loin?Rm*(.65+Math.random()*.3):Rm*Math.sqrt(Math.random()),q=GRR.get(Math.floor((x+Math.cos(a)*d)/.2)+','+Math.floor((z+Math.sin(a)*d)/.2));if(!q)continue;const r=q[Math.random()*q.length|0];if(c.bus&&(r.im>4||r.w<.0055)||r.L<.012||profil(r).ferme)continue;
      const dd=(r.f&3)===1?1:(r.f&3)===2?-1:Math.random()<.5?1:-1,s=c.lg+Math.random()*(r.L-2*c.lg);surRoute(r,s,dd,P);if(arret&&arret(P.x,P.z))continue;let libre=true;for(const o of AUT)if(o!==c&&o.r&&Math.hypot(o.x-P.x,o.z-P.z)<.011+o.lg+c.lg){libre=false;break}if(!libre)continue;
      c.r=r;c.d=dd;c.s=s;c.x=P.x;c.z=P.z;c.a=P.a;c.ex=c.ez=0;c.v=.004;c.att=0;c.ne=(c.ne||0)+1;c.n=suite(c);return true}c.r=null;return false}
  const cacher=c=>{const m=c.bus?mC:mV;M4.makeScale(0,0,0);m.setMatrixAt(c.bus?c.i-NV:c.i,M4)};
  // distance libre devant, le long du chemin, jusqu'au véhicule o
  function libre(c,o,vue){for(let a=.0015;a<vue;a+=.0018){if(!devant(c,a,P))return 1;if(touche(P.x,P.z,P.a,.001,c.la,o,.0003))return Math.max(0,a-.001-c.lg)}return 1}
  // le pas suivant, sans regarder les autres : la place, le cap, et le glissement doux d'une rue à l'autre
  function avance(c,av){const r=c.r;let nr=r,ns=c.s+c.d*av,nd=c.d,nn=c.n,ex=c.ex,ez=c.ez;const fo=Math.exp(-av/.0028);ex*=fo;ez*=fo;
      if(ns>r.L||ns<0){if(!c.n)return null;surRoute(r,clamp(ns,0,r.L),nd,P);const ax=P.x+ex,az=P.z+ez,rs=ns>r.L?ns-r.L:-ns;nr=c.n[0];nd=c.n[1]?-1:1;ns=c.n[1]?nr.L-Math.min(rs,nr.L):Math.min(rs,nr.L);surRoute(nr,ns,nd,P);ex=ax-P.x;ez=az-P.z;nn=null}
      surRoute(nr,ns,nd,P);const nx=P.x+ex,nz=P.z+ez;let vise=P.a;if(Math.hypot(ex,ez)>.0002){const q=Math.hypot(nx-c.x,nz-c.z);if(q>1e-6){const w=Math.atan2(nx-c.x,nz-c.z);let e=w-P.a;e=Math.atan2(Math.sin(e),Math.cos(e));vise=P.a+clamp(e,-.9,.9)*Math.min(1,Math.hypot(ex,ez)/.0012)}}
      let da=vise-c.a;da=Math.atan2(Math.sin(da),Math.cos(da));const na=c.a+da*Math.min(1,av/.0016),yy=P.y;return{nr,ns,nd,nn,nx,nz,na,ex,ez,yy}}
  function pas(dt,x,z,pieton){
    for(const c of AUT)if(!c.r||Math.hypot(c.x-x,c.z-z)>Rm*1.15){if(!semer(c,x,z,!!c.vu)){c.x=x;c.z=z;c.r=null}c.vu=true}
    for(const c of AUT){const r=c.r;if(!r)continue;const vue=c.lg+.006+c.v*1.4+c.v*c.v/(2*REGLES.frein)+.004;
      let v0=(r.t===2?.022:r.im<=3?.0125:.0085)*(c.bus?.85:.9+.2*hash(c.i,3));
      if(devant(c,.007+c.v*.6,P)){let da=P.a-c.a;da=Math.abs(Math.atan2(Math.sin(da),Math.cos(da)));v0*=clamp(1.15-da*.62,.30,1)}
      let acc=REGLES.acc*(1-(c.v/v0)**4),ret=null;
      const suivre=(g,dv,s0)=>{const st=s0+Math.max(0,c.v*REGLES.temps+c.v*dv/(2*Math.sqrt(REGLES.acc*REGLES.frein)));acc=Math.min(acc,REGLES.acc*(1-(c.v/v0)**4-(st/Math.max(g,.0002))**2));if(g<s0)acc=Math.min(acc,-REGLES.frein)};
      for(const o of AUT){if(o===c||!o.r)continue;const dx=o.x-c.x,dz=o.z-c.z;if(dx*dx+dz*dz>(vue+o.lg+.002)**2)continue;const g=libre(c,o,vue);if(g<1){const k=Math.cos(o.a-c.a);suivre(g,c.v-o.v*k,k>.5?REGLES.ecart:.0018);ret=o}}
      if(pieton){const o={x,z,a:0,lg:.0006,la:.0006};if(Math.hypot(x-c.x,z-c.z)<vue+.002){const g=libre(c,o,vue);if(g<1)suivre(g,c.v,.002)}}
      // carrefour : un seul véhicule à la fois ; les autres attendent avant la ligne
      const b=c.d>0?1:0,no=r.no[b],re=b?r.L-c.s:c.s;for(let k=c.tient.length-1;k>=0;k--){const[n,px,pz]=[c.tient[k],c.tient[k].x,c.tient[k].z];if(n!==no&&Math.hypot(c.x-px,c.z-pz)>c.lg+REGLES.carrefour){if(n.qui===c)n.qui=null;c.tient.splice(k,1)}}
      if(no.L.length>2&&no.qui!==c){if(no.x===undefined){const e=b?r.X.length-1:0;no.x=r.X[e];no.z=r.Z[e]}const ligne=re-REGLES.carrefour-c.lg;if(ligne<Math.max(.004,c.v*c.v/(2*REGLES.frein)+.004)){if(!no.qui||!no.qui.r){no.qui=c;c.tient.push(no)}else if(ligne>-.004)suivre(Math.max(0,ligne)+.0006,c.v,.0006)}}
      c.v=clamp(c.v+Math.max(acc,-REGLES.frein*2.2)*dt,0,v0*1.1);
      // le pas, puis la garantie : aucun véhicule n'entre dans un autre
      const av=c.v*dt,m=avance(c,av);if(!m){lacher(c);c.r=null;cacher(c);continue}const{nr,ns,nd,nn,nx,nz,na,ex,ez,yy}=m;let bloc=false;
      for(const o of AUT){if(o===c||!o.r)continue;if(touche(nx,nz,na,c.lg,c.la,o,.0004)&&!(touche(c.x,c.z,c.a,c.lg,c.la,o,.0004)&&Math.hypot(nx-o.x,nz-o.z)>Math.hypot(c.x-o.x,c.z-o.z))){bloc=true;break}}
      if(bloc)c.v=0;else{c.x=nx;c.z=nz;c.a=na;c.s=ns;c.ex=ex;c.ez=ez;c.y=yy;if(nr!==r||nn===null&&c.n){c.r=nr;c.d=nd;c.n=suite(c)}}
      // patience : bloqué trop longtemps, il repart d'ailleurs, loin des yeux si possible
      c.att=c.v<.0004?c.att+dt:0;const D=Math.hypot(c.x-x,c.z-z);if(c.att>REGLES.patience*(D>.09?1:D>.04?2.5:5)){lacher(c);if(!semer(c,x,z,true)){c.r=null;cacher(c)}}
    }}
  function circuler(dt,x,z,pieton){dt=Math.min(dt,.1);const n=Math.ceil(dt/.034);for(let i=0;i<n;i++)pas(dt/n,x,z,pieton);
    for(const c of AUT){if(!c.r){cacher(c);continue}const q=c.y,S=(a,b)=>q>=0?Math.max(sol(a,b),q)+.00014:sol(a,b)+.00016,e=c.bus?.004:.0014,y1=S(c.x+Math.sin(c.a)*e,c.z+Math.cos(c.a)*e),y2=S(c.x-Math.sin(c.a)*e,c.z-Math.cos(c.a)*e);E3.set(-Math.atan2(y1-y2,2*e),c.a,0,'YXZ');Q4.setFromEuler(E3);M4.compose(v3.set(c.x,(y1+y2)/2,c.z),Q4,s1);(c.bus?mC:mV).setMatrixAt(c.bus?c.i-NV:c.i,M4)}
    mV.instanceMatrix.needsUpdate=mC.instanceMatrix.needsUpdate=true}
  const montrer=v=>{mV.visible=mC.visible=v};
  return{circuler,ajouter,montrer,AUT,touche};
}
