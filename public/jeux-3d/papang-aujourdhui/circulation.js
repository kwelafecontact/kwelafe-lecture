// La circulation : chaque véhicule suit une vraie rue, garde sa distance avec celui de devant, attend son tour au carrefour
// et s'arrête devant ce qui se trouve sur son chemin. Longueurs en km, comme le reste de la ville.
import * as T from 'three';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
export const REGLES={ecart:.0025,temps:1.4,acc:.0019,frein:.0032,carrefour:.0065,patience:9}; // 2,5 m à l'arrêt, plus 1,4 s de route
import {etatFeu} from './signalisation.js';
const TR=()=>globalThis.KwFX_TRAFIC; // les règles communes des conducteurs (KwFX Trafic)
export const TEMPS_ROUTE={allure:1}; // par mauvais temps, tout le monde lève le pied
export function creerCirculation({sc,MOD,mMod,RU,sol,petit,arret,temps=()=>0}){
  const NOE=new Map(),cn=(x,z)=>Math.round(x*2e4)+','+Math.round(z*2e4),ROUL=[];
  RU.forEach(L=>L.forEach(r=>{if(r.t>4||r.im>5||r.w<.0036||(!r.nom&&r.t<3))return;ROUL.push(r);const n=r.X.length-1;r.no=[0,0];for(const[b,i]of[[0,0],[1,n]]){const c=cn(r.X[i],r.Z[i]);let q=NOE.get(c);if(!q)NOE.set(c,q={L:[],qui:null});q.L.push([r,b]);r.no[b]=q}}));
  const GRR=new Map();ROUL.forEach(r=>{const m=r.X.length>>1,c=Math.floor(r.X[m]/.2)+','+Math.floor(r.Z[m]/.2);let q=GRR.get(c);if(!q)GRR.set(c,q=[]);q.push(r)});
  /* aucune voiture qui roule : la circulation n'est pas relevée (25 décembre 2026, demande de KWélafé) ; ?trafic=1 la remet pour les essais */
  const TRAF=new URLSearchParams(location.search).get('trafic')==='1',NV=TRAF?(petit?34:70):0,NC=TRAF?(petit?4:8):0,mV=new T.InstancedMesh(MOD['voiture'],mMod,NV),mC=new T.InstancedMesh(MOD['car'],mMod,NC);for(const m of[mV,mC]){m.frustumCulled=false;m.castShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(m)}
  const taille=g=>{g.computeBoundingBox();const b=g.boundingBox;return[(b.max.z-b.min.z)/2,(b.max.x-b.min.x)/2]},TV=taille(MOD['voiture']),TC=taille(MOD['car']),kc=new T.Color();
  const TEI=[[.86,.86,.85],[.80,.80,.80],[.05,.05,.06],[.34,.36,.38],[.42,.03,.03],[.04,.10,.30],[.55,.56,.58],[.62,.60,.52]],AUT=[];
  for(let i=0;i<NV+NC;i++){const bus=i>=NV,m=bus?mC:mV,c=bus?[[.85,.85,.82],[.10,.36,.52],[.72,.62,.10]][i%3]:TEI[i%TEI.length];m.setColorAt(bus?i-NV:i,kc.setRGB(...c));AUT.push({i,bus,lg:bus?TC[0]:TV[0],la:bus?TC[1]:TV[1],r:null,n:null,s:0,d:1,v:0,x:0,z:0,a:0,ex:0,ez:0,att:0,tient:[]})}
  let TOUS=AUT,PA=null; // PA : le parc de vehicules.js, s'il est là ; TOUS : les véhicules et ce qui est arrêté sur la route
  const Rm=petit?.38:.55,M4=new T.Matrix4(),Q4=new T.Quaternion(),E3=new T.Euler(),v3=new T.Vector3(),s1=new T.Vector3(1,1,1);
  // ---------- où est un point de la route, à droite de l'axe
  function surRoute(r,s,d,o){let a=1;const n=r.S.length-1;while(a<n&&r.S[a]<s)a++;const f=clamp((s-r.S[a-1])/Math.max(1e-7,r.S[a]-r.S[a-1]),0,1),dx=(r.X[a]-r.X[a-1])*d,dz=(r.Z[a]-r.Z[a-1])*d,l=Math.hypot(dx,dz)||1,of=(r.f&3)===0?clamp(r.w*.25,.00102,.0024):0;o.x=r.X[a-1]+(r.X[a]-r.X[a-1])*f-dz/l*of;o.z=r.Z[a-1]+(r.Z[a]-r.Z[a-1])*f+dx/l*of;o.a=Math.atan2(dx,dz);o.y=r.pos?r.Y[a-1]+(r.Y[a]-r.Y[a-1])*f:-1;return o}
  // la suite de la route est choisie d'avance : on peut regarder au-delà du carrefour
  function issues(r,d,bus){const b=d>0?1:0,o=r.no[b].L.filter(([q,e])=>q!==r&&!((q.f&3)===1&&e===1)&&!((q.f&3)===2&&e===0)&&(!bus||q.im<=4&&q.w>=.0055));return o.length?o:(r.f&3)===0?[[r,b]]:[]}
  function suite(c){const o=issues(c.r,c.d,c.bus);if(!o.length)return null;const K=TR();if(!K)return o[Math.random()*o.length|0];
    const cap=(q,debut,sens)=>{const n=q.X.length-1,i=debut?0:n,j=debut?Math.min(n,2):Math.max(0,n-2);return Math.atan2((q.X[j]-q.X[i])*sens,(q.Z[j]-q.Z[i])*sens)};
    const fin=cap(c.r,c.d<0,c.d>0?-1:1);return o[K.choisir(o.map(([q,e])=>{let v=(e?cap(q,false,-1):cap(q,true,1))-fin;return{virage:Math.atan2(Math.sin(v),Math.cos(v)),rang:q.im||3}}),Math.random)]}
  const P={};
  function devant(c,a,o){let r=c.r,s=c.s+c.d*a,d=c.d;if(s>r.L||s<0){if(!c.n)return null;const re=s>r.L?s-r.L:-s;[r,d]=[c.n[0],c.n[1]?-1:1];if(re>r.L)return null;s=c.n[1]?r.L-re:re}return surRoute(r,s,d,o)}
  // deux rectangles se touchent-ils ? (axes séparateurs), marge m
  function touche(x,z,a,l,w,o,m){const dx=o.x-x,dz=o.z-z;if(dx*dx+dz*dz>(l+o.lg+w+o.la+m)**2)return false;const s=Math.sin(a),c=Math.cos(a),S=Math.sin(o.a),C=Math.cos(o.a),k=Math.abs(s*S+c*C),q=Math.abs(s*C-c*S);return Math.abs(dx*s+dz*c)<l+m+o.lg*k+o.la*q&&Math.abs(dx*c-dz*s)<w+m*.4+o.lg*q+o.la*k&&Math.abs(dx*S+dz*C)<o.lg+m+l*k+w*q&&Math.abs(dx*C-dz*S)<o.la+m*.4+l*q+w*k}
  const lacher=c=>{for(const n of c.tient)if(n.qui===c)n.qui=null;c.tient.length=0};
  function semer(c,x,z,loin){lacher(c);for(let t=0;t<16;t++){const a=Math.random()*6.28,d=loin?Rm*(.65+Math.random()*.3):Rm*Math.sqrt(Math.random()),q=GRR.get(Math.floor((x+Math.cos(a)*d)/.2)+','+Math.floor((z+Math.sin(a)*d)/.2));if(!q)continue;const r=q[Math.random()*q.length|0];if(c.bus&&(r.im>4||r.w<.0055)||r.L<.012)continue;
      const dd=(r.f&3)===1?1:(r.f&3)===2?-1:Math.random()<.5?1:-1,s=c.lg+Math.random()*(r.L-2*c.lg);surRoute(r,s,dd,P);if(arret&&arret(P.x,P.z))continue;let libre=true;for(const o of TOUS)if(o!==c&&o.r&&Math.hypot(o.x-P.x,o.z-P.z)<.011+o.lg+c.lg){libre=false;break}if(!libre)continue;
      c.r=r;c.d=dd;c.s=s;c.x=P.x;c.z=P.z;c.a=P.a;c.ex=c.ez=0;c.v=.004;c.att=0;c.ne=(c.ne||0)+1;c.n=suite(c);return true}c.r=null;return false}
  const cacher=c=>{if(PA)return PA.cacher(c);const m=c.bus?mC:mV;M4.makeScale(0,0,0);m.setMatrixAt(c.bus?c.i-NV:c.i,M4)};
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
      // 50 km/h en ville, ou la limitation relevée dans la rue (elle vaut 400 m après le panneau)
      {const L=r.lim&&r.lim[c.d>0?1:0];if(L){c.lim=L;c.limD=0}if(c.lim&&(c.limD+=c.v*dt)>.4)c.lim=0}v0=Math.min(v0,(c.lim||50)/3600);
      if(devant(c,.007+c.v*.6,P)){let da=P.a-c.a;da=Math.abs(Math.atan2(Math.sin(da),Math.cos(da)));v0*=clamp(1.15-da*.62,.30,1)}
      v0*=TEMPS_ROUTE.allure;if(c.halte)v0=.0001;let acc=REGLES.acc*(1-(c.v/v0)**4),ret=null;
      const suivre=(g,dv,s0)=>{const st=s0+Math.max(0,c.v*REGLES.temps+c.v*dv/(2*Math.sqrt(REGLES.acc*REGLES.frein)));acc=Math.min(acc,REGLES.acc*(1-(c.v/v0)**4-(st/Math.max(g,.0002))**2));if(g<s0)acc=Math.min(acc,-REGLES.frein)};
      for(const o of TOUS){if(o===c||!o.r)continue;const dx=o.x-c.x,dz=o.z-c.z;if(dx*dx+dz*dz>(vue+o.lg+.002)**2)continue;const g=libre(c,o,vue);if(g<1){const k=Math.cos(o.a-c.a);suivre(g,c.v-o.v*k,k>.5?REGLES.ecart:.0018);ret=o}}
      if(pieton){const o={x,z,a:0,lg:.0006,la:.0006};if(Math.hypot(x-c.x,z-c.z)<vue+.002){const g=libre(c,o,vue);if(g<1)suivre(g,c.v,.002)}}
      // carrefour : un seul véhicule à la fois ; les autres attendent avant la ligne
      const b=c.d>0?1:0,no=r.no[b],re=b?r.L-c.s:c.s;for(let k=c.tient.length-1;k>=0;k--){const[n,px,pz]=[c.tient[k],c.tient[k].x,c.tient[k].z];if(n!==no&&Math.hypot(c.x-px,c.z-pz)>c.lg+REGLES.carrefour){if(n.qui===c)n.qui=null;c.tient.splice(k,1)}}
      if(no.L.length>2&&no.qui!==c){if(no.x===undefined){const e=b?r.X.length-1:0;no.x=r.X[e];no.z=r.Z[e]}const ligne=re-REGLES.carrefour-c.lg;if(ligne<Math.max(.004,c.v*c.v/(2*REGLES.frein)+.004)){if(!no.qui||!no.qui.r){no.qui=c;c.tient.push(no)}else if(ligne>-.004)suivre(Math.max(0,ligne)+.0006,c.v,.0006)}}
      // feu : on s'arrête à la ligne au rouge ; à l'orange seulement si on peut encore freiner sans à-coup
      const F=r.feu&&r.feu[b];c.auFeu=false;if(F){const e=etatFeu(F,temps()),ligne=re-F.recul-c.lg-.0004;if(e!=='vert'&&ligne>-.0015&&ligne<vue+.02&&(e==='rouge'||ligne>c.v*c.v/(2*REGLES.frein))){suivre(Math.max(0,ligne)+.0006,c.v,.0006);c.auFeu=ligne<.03}}
      // stop : arrêt complet à la ligne, puis on repart
      c.auStop=false;const RS=r.stop&&r.stop[b];if(RS&&TR()){const ligne=re-RS-c.lg-.0004;if(ligne>-.0015&&ligne<vue+.02){const M=c.memStop||(c.memStop={});const id=r.X[0]+','+r.Z[0]+','+b;
          if(M.fait!==id){if(ligne<.0015&&!TR().stop(M,id,c.v*1000,dt)){}else{suivre(Math.max(0,ligne)+.0006,c.v,.0006);c.auStop=ligne<.02}}}}
      // nous : à pied, ils ralentissent, s'écartent, s'arrêtent et préviennent ; au volant, ils attendent derrière et klaxonnent
      c.klaxon=false;c.detresse=false;let ecart=0,vous=false;
      if(TR()&&pieton&&Math.hypot(x-c.x,z-c.z)<vue+.02){const fx=Math.sin(c.a),fz=Math.cos(c.a),dx=(x-c.x)*1000,dz=(z-c.z)*1000,long=dx*fx+dz*fz-c.lg*1000,cote=dx*fz-dz*fx;
        const R=TR().reaction({v:c.v*1000,la:c.la*2000},{long,cote,pieton:true,bouge:false},c.att);
        if(R.vmax<Infinity){vous=true;v0=Math.min(v0,R.vmax/1000);acc=Math.min(acc,REGLES.acc*(1-(c.v/v0)**4));ecart=R.ecart/1000;c.klaxon=R.klaxon;c.detresse=R.detresse;if(R.distance!=null)suivre(Math.max(.0002,R.distance/1000),c.v,.0003)}}
      if(ret&&ret.lg!==undefined&&!ret.tient&&c.v<.0004&&c.att>2.5){c.klaxon=true;vous=true} // arrêté derrière nous, resté au milieu
      c.ec=(c.ec||0)+clamp(ecart-(c.ec||0),-.0007*dt,.0007*dt);
      c.v=clamp(c.v+Math.max(acc,-REGLES.frein*2.2)*dt,0,v0*1.1);
      // le pas, puis la garantie : aucun véhicule n'entre dans un autre
      const av=c.v*dt,m=avance(c,av);if(!m){lacher(c);c.r=null;cacher(c);continue}const{nr,ns,nd,nn,na,ex,ez,yy}=m;let{nx,nz}=m,bloc=false;nx+=Math.cos(na)*c.ec;nz-=Math.sin(na)*c.ec;
      for(const o of TOUS){if(o===c||!o.r)continue;if(touche(nx,nz,na,c.lg,c.la,o,.0004)&&!(touche(c.x,c.z,c.a,c.lg,c.la,o,.0004)&&Math.hypot(nx-o.x,nz-o.z)>Math.hypot(c.x-o.x,c.z-o.z))){bloc=true;break}}
      // ni dans le marcheur : s'il surgit trop près pour freiner, on s'arrête net avant lui (personne n'est renversé)
      if(pieton&&!bloc){const o={x,z,a:0,lg:.0006,la:.0006};if(touche(nx,nz,na,c.lg,c.la,o,.0004)&&!(touche(c.x,c.z,c.a,c.lg,c.la,o,.0004)&&Math.hypot(nx-x,nz-z)>Math.hypot(c.x-x,c.z-z)))bloc=true}
      if(bloc)c.v=0;else{c.x=nx;c.z=nz;c.a=na;c.s=ns;c.ex=ex;c.ez=ez;c.y=yy;if(nr!==r||nn===null&&c.n){c.r=nr;c.d=nd;c.n=suite(c)}}
      // patience : bloqué trop longtemps, il repart d'ailleurs, loin des yeux si possible
      c.att=c.v<.0004&&!c.halte&&!c.auFeu&&!c.auStop?c.att+dt:0;const D=Math.hypot(c.x-x,c.z-z);if(!vous&&c.att>REGLES.patience*(D>.09?1:D>.04?2.5:5)){lacher(c);if(!semer(c,x,z,true)){c.r=null;cacher(c)}}
    }}
  function circuler(dt,x,z,pieton){dt=Math.min(dt,.1);if(PA){const E=PA.arrets(x,z);TOUS=E.length?AUT.concat(E):AUT}const n=Math.ceil(dt/.034);for(let i=0;i<n;i++)pas(dt/n,x,z,pieton);
    if(PA){for(const c of AUT){if(!c.r){cacher(c);continue}
        // clignotant : la rue choisie tourne-t-elle ? on regarde où l'on sera quinze mètres plus loin
        c.tourne=0;if(c.n&&devant(c,.015+c.lg,P)){let d=P.a-c.a;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)>.5)c.tourne=d>0?1:-1}PA.poser(c,dt)}return}
    for(const c of AUT){if(!c.r){cacher(c);continue}const q=c.y,S=(a,b)=>q>=0?Math.max(sol(a,b),q)+.00014:sol(a,b)+.00016,e=c.bus?.004:.0014,y1=S(c.x+Math.sin(c.a)*e,c.z+Math.cos(c.a)*e),y2=S(c.x-Math.sin(c.a)*e,c.z-Math.cos(c.a)*e);E3.set(-Math.atan2(y1-y2,2*e),c.a,0,'YXZ');Q4.setFromEuler(E3);M4.compose(v3.set(c.x,(y1+y2)/2,c.z),Q4,s1);(c.bus?mC:mV).setMatrixAt(c.bus?c.i-NV:c.i,M4)}
    mV.instanceMatrix.needsUpdate=mC.instanceMatrix.needsUpdate=true}
  // contrôle de fabrication : toutes les places garées qui gênent le passage d'un car ou d'une voiture (outils/papang-aujourdhui/collisions/garees.py)
  function genantes(garees,n){const C=new Map(),cl=(x,z)=>Math.floor(x/.02)+','+Math.floor(z/.02),R=[],V=new Set();for(let k=0;k<n;k++)garees(k).forEach((g,q)=>{const c=cl(g.x,g.z);let l=C.get(c);if(!l)C.set(c,l=[]);l.push({x:g.x,z:g.z,a:g.a,lg:TV[0],la:TV[1],k,q})});
    for(const r of ROUL)for(const d of(r.f&3)===1?[1]:(r.f&3)===2?[-1]:[1,-1])for(const bus of r.im<=4&&r.w>=.0055?[false,true]:[false]){const S0=issues(r,d,bus);for(const n of S0.length?S0:[null])for(let e=0;e<4;e++){
      surRoute(r,d>0?0:r.L,d,P);const c={r,s:d>0?0:r.L,d,n,x:P.x,z:P.z,a:P.a,ex:0,ez:0},T0=bus?TC:TV;let reste=.09;c.bus=bus;
      for(let t=0;t<9999&&reste>0;t++){const m=avance(c,.0004);if(!m)break;c.x=m.nx;c.z=m.nz;c.a=m.na;c.s=m.ns;c.ex=m.ex;c.ez=m.ez;c.r=m.nr;c.d=m.nd;if(m.nn===null&&c.n){c.n=suite(c);reste-=1e-9}if(reste<.09)reste-=.0004;
        const i=Math.floor(c.x/.02),j=Math.floor(c.z/.02);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const g of C.get((i+a)+','+(j+b))||[]){const q=g.k+':'+g.q;if(!V.has(q)&&touche(c.x,c.z,c.a,T0[0],T0[1],g,bus?.0002:.0003)){V.add(q);R.push([g.k,g.q])}}}}}
    return R}
  // les véhicules du labo prennent la place des deux anciens modèles : chacun a sa taille, tout le monde repart d'une place libre
  function equiper(p){PA=p;sc.remove(mV,mC);for(const c of AUT){lacher(c);c.r=null;p.donner(c)}}
  const liberer=c=>{lacher(c);c.r=null;c.halte=0;PA.donner(c)};
  return{circuler,AUT,touche,genantes,equiper,liberer};
}
