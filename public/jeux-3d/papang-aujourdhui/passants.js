// Les passants de Saint-Denis (28 déc. 2026) : des personnes légères de KwFX Personnages, tirées au hasard, marchent sur les trottoirs dessinés.
// Elles sont imaginées : ni leur nombre, ni leur visage, ni leur chemin ne sont relevés. Les trottoirs, les passages piétons, les murs, les poteaux et les arbres sont ceux du jeu.
// ?passants=0 les retire, ?passants=30 en demande trente. Copies des modules et de la garde-robe : outils/papang-aujourdhui/ranger_passants.cjs.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import './passants/kwelafe-fx-generateur.js';
import './passants/kwelafe-fx-personnages.js';
import './passants/kwelafe-fx-passants.js';
const R1=75,R2=118; // au-delà de R1 on peut apparaître même devant le joueur ; au-delà de R2 on s'en va
export async function creerPassants({T,ren,cam,sc,ville,PARC,E,dansBat,petit,tablette,combien,passages}){
  const K=globalThis.KwFX_PERSONNAGES,W=globalThis.KwFX_PASSANTS,{mx,mz,kx,kz}=PARC,N=ville.interne,TRO=N.TRO,NB=combien||(petit?6:tablette?10:18);
  const G=new T.Group();G.name='passants';G.position.set(kx(0),0,kz(0));G.scale.setScalar(.001);sc.add(G);
  const sol=(x,z)=>PARC.surface(x,z,null).y,tas=[];
  // où l'on peut mettre le pied : ni mur, ni poteau, ni arbre, ni véhicule, ni gare, ni voiture dessinée au bord
  const libre=(x,z,r)=>{const X=kx(x),Z=kz(z);if(dansBat(X,Z)||ville.bute(X,Z)||PARC.bute(X,Z))return false;tas.length=0;if(PARC.fixes(x,z,r,tas).length)return false;return true};
  const trottoir=(x,z)=>{const X=kx(x),Z=kz(z);if(TRO&&TRO.haut(X,Z)!=null)return TRO.surTrottoir(X,Z);const s=PARC.surface(x,z,null);return!s.rue&&s.bord>.2&&s.bord<1.55};
  const chaussee=(x,z)=>PARC.surface(x,z,null).rue;
  const caniveau=(x,z)=>{const s=PARC.surface(x,z,null);if(!s.rue)return false;const X=kx(x),Z=kz(z);if(TRO&&TRO.haut(X,Z)!=null){for(let a=0;a<6.3;a+=1.05)if(TRO.surTrottoir(kx(x+Math.sin(a)*.75),kz(z+Math.cos(a)*.75)))return true;return false}return s.bord>-.75}; // au plus 75 cm sur la chaussée
  const R=W.reseau({libre,trottoir,chaussee,caniveau,passages:passages.map(p=>[mx(p[0]),mz(p[1]),p[2],p[3],p[4]])});
  // les rues qui ont un trottoir dessiné (même règle que ville.js)
  const RUES=[];N.RU.forEach((L,k)=>L.forEach((r,i)=>{if(r.pos!==0||!(r.t===0||r.t===4)||!(r.f&4)||r.im>5||r.w<.0035)return;const X=r.X.map(mx),Z=r.Z.map(mz);let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let q=0;q<X.length;q++){a=Math.min(a,X[q]);b=Math.max(b,X[q]);c=Math.min(c,Z[q]);d=Math.max(d,Z[q])}RUES.push({id:k*4096+i,X,Z,demi:r.w*500,b:[a,b,c,d]})}));
  const loin=(r,x,z)=>Math.hypot(Math.max(r.b[0]-x,0,x-r.b[1]),Math.max(r.b[2]-z,0,z-r.b[3]));
  let file=[],trace=null,fx=1e9,fz=1e9,aRelier=0;
  function tracer(x,z,ms){const t=performance.now();if(Math.hypot(x-fx,z-fz)>25){fx=x;fz=z;file=RUES.filter(r=>!R.a(r.id)&&loin(r,x,z)<R2).sort((a,b)=>loin(b,x,z)-loin(a,x,z))}
    while(performance.now()-t<ms){if(!trace){const r=file.pop();if(!r){if(aRelier){R.relier(x,z,R2+40);aRelier=0}break}trace=R.tracer(r)}if(trace.next().done){trace=null;if(++aRelier>=12){R.relier(x,z,R2+40);aRelier=0}}}}
  const base='passants/',api=K.installer({THREE:T,GLTFLoader,MeshoptDecoder,scene:G,base:'heroine/',garderobe:base,mouvements:base,sol}),L=[],h=W.des(20261228),st={ms:0,trace:0,crees:0,creation:0};
  let moi=null,actif=false,depuis=0,nuit=0,pluie=0,cap=0,fin=false,stock=null;
  // le corps refuse d'avancer dans un mur ou dans quelqu'un ; s'il y est déjà, il peut toujours en sortir
  const passe=(p,x,z)=>{const q=p.P.position,ici=libre(q.x,q.z,.17);if(ici&&!libre(x,z,.17))return false;if(p.M&&p.M.etat==='marche'&&!p.fuit&&chaussee(x,z)&&!caniveau(x,z)&&(!chaussee(q.x,q.z)||caniveau(q.x,q.z)))return false;for(const o of L)if(o!==p&&o.M){const a=o.P.position,d=Math.hypot(a.x-x,a.z-z);if(d<.5&&d<Math.hypot(a.x-q.x,a.z-q.z)-1e-6)return false}if(moi){const d=Math.hypot(moi.x-x,moi.z-z);if(d<.55&&d<Math.hypot(moi.x-q.x,moi.z-q.z)-1e-6)return false}return true};
  async function creer(i){const F=K_G().tirer(1+(i*377+41)%9973),p={i,P:null,M:null,F},t=performance.now();p.P=api.creer({fiche:F,leger:true,position:[0,-50,0],libre:(x,z)=>passe(p,x,z)});p.P.corps.visible=false;await p.P.pret;p.P.charge(i%3!==1);await ren.compileAsync(p.P.corps,cam,sc).catch(()=>{});st.creation=Math.max(st.creation,performance.now()-t);st.crees++;return p}
  const K_G=()=>globalThis.KwFX_GENERATEUR;
  function placer(p,ici,debut){for(let e=0;e<14;e++){const c=R.chemins[Math.floor(h()*R.chemins.length)];if(!c||c.n>Math.max(1,c.L/14)||c.L<25&&!c.liens[0].length&&!c.liens[1].length)continue;const s=h()*c.L,q=R.point(c,s,{}),dx=q.x-ici.x,dz=q.z-ici.z,d=Math.hypot(dx,dz);if(d>R2-8||d<(debut?7:22))continue;
      if(!debut&&d<R1&&(dx*Math.sin(cap)+dz*Math.cos(cap))/d>.25)continue;if(L.some(o=>o.M&&Math.hypot(o.P.position.x-q.x,o.P.position.z-q.z)<2.5)||!libre(q.x,q.z,.25))continue;
      p.M=R.marcheur({id:p.i+1,graine:p.i*31+Math.floor(h()*1e6),chemin:c,s});p.P.position.set(q.x,sol(q.x,q.z),q.z);p.P.cap=Math.atan2(q.dx,q.dz)+(p.M.sens<0?Math.PI:0);p.P.vitesse=0;p.P.rythme=1;p.P.regarder(null);p.P.corps.visible=true;p.P.maj(0);return true}return false}
  const ranger=p=>{if(p.M)p.M.quitter();p.M=null;p.P.corps.visible=false;p.P.arreter()};
  const voulus=()=>combien||Math.max(2,Math.round(NB*(nuit>2?.35:nuit>1?.8:1)*(pluie>.3?.5:1)));
  // la garde-robe et les personnes arrivent une par une pendant qu'on joue déjà ; le cache garde les gens, on ne les refabrique pas
  async function peupler(){for(let i=0;i<NB&&!fin;i++){try{L.push(await creer(i))}catch(e){console.warn('passants',e);return}if(!stock)await new Promise(r=>setTimeout(r,petit?350:180))}}
  const autres=[],eng={id:-2,x:0,z:0,vx:0,vz:0,engin:true},joueur={id:-1,x:0,z:0,vx:0,vz:0,joueur:true},Fr=new T.Frustum(),M4=new T.Matrix4(),Sp=new T.Sphere();
  function maj(dt,o){const ici=ville.dans(E.x,E.z)&&o.montrer;if(!ici){if(actif){actif=false;G.visible=false;for(const p of L)if(p.M)ranger(p)}return}
    const t0=performance.now(),x=mx(E.x),z=mz(E.z);if(!actif){actif=true;depuis=0;G.visible=true}depuis+=dt;nuit=o.nuit;pluie=o.pluie||0;cap=o.cap;tracer(x,z,depuis<4?4:1.2);st.trace=performance.now()-t0;
    moi=o.pied?joueur:null;if(moi){moi.vx=(x-moi.x)/Math.max(dt,.001);moi.vz=(z-moi.z)/Math.max(dt,.001);if(Math.hypot(moi.vx,moi.vz)>9)moi.vx=moi.vz=0;moi.x=x;moi.z=z}
    const V=o.engin;if(V){eng.x=V.x;eng.z=V.z;eng.vx=Math.sin(V.cap)*V.v;eng.vz=Math.cos(V.cap)*V.v}
    let n=0;const nb=voulus();M4.multiplyMatrices(o.cam.projectionMatrix,o.cam.matrixWorldInverse);Fr.setFromProjectionMatrix(M4);
    for(const p of L){const P=p.P;if(!p.M){if(n<nb&&R.chemins.length>3)placer(p,{x,z},depuis<3);if(p.M)n++;continue}n++;const q=P.position,d=Math.hypot(q.x-x,q.z-z);Sp.center.set(kx(q.x),q.y*.001+.0009,kz(q.z));Sp.radius=.0014;const vu=Fr.intersectsSphere(Sp);
      if(d>R2||(p.M.perdu||n>nb)&&(d>R1||!vu&&d>9)){ranger(p);continue}
      autres.length=0;for(const a of L)if(a!==p&&a.M){const b=a.P.position;if(Math.abs(b.x-q.x)<5&&Math.abs(b.z-q.z)<5)autres.push({id:a.i+1,x:b.x,z:b.z,vx:Math.sin(a.P.cap)*a.P.vitesse,vz:Math.cos(a.P.cap)*a.P.vitesse})}
      if(moi)autres.push(moi);if(V)autres.push(eng);
      const v=p.M.penser(dt,q,autres);p.fuit=v.part>1.5;if(p.M.perdu)P.diriger(0,0);else if(v.part<.25)P.diriger(0,0);else P.diriger(v.x*Math.min(1,v.part),v.z*Math.min(1,v.part),v.part>1.5);
      if(v.regarde){(p.ou||(p.ou=new T.Vector3())).set(v.regarde.x,sol(v.regarde.x,v.regarde.z)+1.55,v.regarde.z);P.regarder(p.ou);p.r=1}else if(p.r){p.r=0;P.regarder(null)}
      if(v.geste&&!P.occupe())P.geste(v.geste);
      const m=pluie>.3?'pluie':'beau';if(P.temps!==m)P.temps=m;
      P.rythme=Math.max(1,Math.min(!vu&&d>6?5:d>50?3:d>22?2:1,Math.floor(.1/Math.max(dt,.008))));const om=d<34;if(p.om!==om){p.om=om;P.corps.traverse(m=>{if(m.isMesh)m.castShadow=om})}
      P.maj(dt)}
    st.ms=performance.now()-t0;st.n=n}
  // une personne arrête le marcheur, sauf s'il s'en éloigne
  const bute=(X,Z)=>{if(!actif)return false;const x=mx(X),z=mz(Z);for(const p of L)if(p.M){const q=p.P.position,d=Math.hypot(q.x-x,q.z-z);if(d<.5&&d<Math.hypot(q.x-mx(E.x),q.z-mz(E.z))-1e-6)return true}return false};
  // ce qu'un véhicule conduit trouve devant lui : il s'arrête, personne n'est renversé
  const gens=(x,z,r,D)=>{if(actif)for(const p of L)if(p.M){const q=p.P.position;if(Math.hypot(q.x-x,q.z-z)<r)D.push({x:q.x,z:q.z,r:.34,haut:q.y+1.7})}return D};
  peupler();
  return{maj,bute,gens,L,R,G,st,RUES,libre,trottoir,chaussee,tout:async()=>{stock=true;actif=actif||false;while(L.length<NB&&!fin)await new Promise(r=>setTimeout(r,60))},etat:()=>({n:L.filter(p=>p.M).length,crees:L.length,chemins:R.chemins.length,...st})}
}
