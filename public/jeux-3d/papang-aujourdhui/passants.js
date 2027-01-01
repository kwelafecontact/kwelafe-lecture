// Les passants de Saint-Denis (28 déc. 2026) : des personnes légères de KwFX Personnages, tirées au hasard, marchent sur les trottoirs dessinés.
// Elles sont imaginées : ni leur nombre, ni leur visage, ni leur chemin ne sont relevés. Les trottoirs, les passages piétons, les murs, les poteaux et les arbres sont ceux du jeu.
// Version 2 : de petits groupes s'arrêtent pour causer là où le trottoir est assez large, et des gens s'assoient sur les bancs déjà modelés dans la ville (donnees/bancs.json, relevés par outils/papang-aujourdhui/bancs.py) ; aucun banc n'est ajouté.
// ?passants=0 les retire, ?passants=30 en demande trente. Copies des modules et de la garde-robe : outils/papang-aujourdhui/ranger_passants.cjs.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import './passants/kwelafe-fx-generateur.js';
import './passants/kwelafe-fx-visages.js';
import './passants/kwelafe-fx-personnages.js';
import './passants/kwelafe-fx-passants.js';
const R1=75,R2=118; // au-delà de R1 on peut apparaître même devant le joueur ; au-delà de R2 on s'en va
export async function creerPassants({T,ren,cam,sc,ville,PARC,E,dansBat,petit,tablette,combien,passages,bancs=[]}){
  const K=globalThis.KwFX_PERSONNAGES,W=globalThis.KwFX_PASSANTS,{mx,mz,kx,kz}=PARC,N0=ville.interne,NB=combien||(petit?6:tablette?10:18),NS=combien?Math.ceil(combien/2):petit?3:tablette?5:9;
  let N=N0,TRO=N.TRO; // la ville où l'on est (changer, plus bas)
  const G=new T.Group();G.name='passants';G.position.set(kx(0),0,kz(0));G.scale.setScalar(.001);sc.add(G);
  const sol=(x,z)=>PARC.surface(x,z,null).y,tas=[];
  // où l'on peut mettre le pied : ni mur, ni poteau, ni arbre, ni véhicule, ni gare, ni voiture dessinée au bord
  const libre=(x,z,r)=>{const X=kx(x),Z=kz(z);if(dansBat(X,Z)||ville.bute(X,Z)||PARC.bute(X,Z))return false;tas.length=0;if(PARC.fixes(x,z,r,tas).length)return false;return true};
  const trottoir=(x,z)=>{const X=kx(x),Z=kz(z);if(TRO&&TRO.haut(X,Z)!=null)return TRO.surTrottoir(X,Z);const s=PARC.surface(x,z,null);return!s.rue&&s.bord>.2&&s.bord<1.55};
  const chaussee=(x,z)=>PARC.surface(x,z,null).rue;
  const caniveau=(x,z)=>{const s=PARC.surface(x,z,null);if(!s.rue)return false;const X=kx(x),Z=kz(z);if(TRO&&TRO.haut(X,Z)!=null){for(let a=0;a<6.3;a+=1.05)if(TRO.surTrottoir(kx(x+Math.sin(a)*.75),kz(z+Math.cos(a)*.75)))return true;return false}return s.bord>-.75}; // au plus 75 cm sur la chaussée
  const bati=P=>W.reseau({libre,trottoir,chaussee,caniveau,passages:P.map(p=>[mx(p[0]),mz(p[1]),p[2],p[3],p[4]])});let R=bati(passages);
  // les rues qui ont un trottoir dessiné (même règle que ville.js)
  const rues=N=>{const RUES=[];N.RU.forEach((L,k)=>L.forEach((r,i)=>{if(r.pos!==0||!(r.t===0||r.t===4)||!(r.f&4)||r.im>5||r.w<.0035)return;const X=r.X.map(mx),Z=r.Z.map(mz);let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let q=0;q<X.length;q++){a=Math.min(a,X[q]);b=Math.max(b,X[q]);c=Math.min(c,Z[q]);d=Math.max(d,Z[q])}RUES.push({id:k*4096+i,X,Z,demi:r.w*500,b:[a,b,c,d]})}));return RUES};let RUES=rues(N);
  const loin=(r,x,z)=>Math.hypot(Math.max(r.b[0]-x,0,x-r.b[1]),Math.max(r.b[2]-z,0,z-r.b[3]));
  let file=[],trace=null,fx=1e9,fz=1e9,aRelier=0;
  function tracer(x,z,ms){const t=performance.now();if(Math.hypot(x-fx,z-fz)>25){fx=x;fz=z;file=RUES.filter(r=>!R.a(r.id)&&loin(r,x,z)<R2).sort((a,b)=>loin(b,x,z)-loin(a,x,z))}
    while(performance.now()-t<ms){if(!trace){const r=file.pop();if(!r){if(aRelier){R.relier(x,z,R2+40);aRelier=0}break}trace=R.tracer(r)}if(trace.next().done){trace=null;if(++aRelier>=12){R.relier(x,z,R2+40);aRelier=0}}}}
  const base='passants/',api=K.installer({THREE:T,GLTFLoader,MeshoptDecoder,scene:G,base:'heroine/',garderobe:base,mouvements:base,visage:base,sol}),L=[],S=[],SC=[],h=W.des(20261228),st={ms:0,trace:0,crees:0,creation:0};
  let moi=null,actif=false,depuis=0,nuit=0,part=null,pluie=0,cap=0,fin=false,stock=null;
  const TOUS=[],X=[],tous=()=>{if(TOUS.length!==L.length+S.length+X.length){TOUS.length=0;TOUS.push(...L,...S,...X)}return TOUS}; // X : les familles du dimanche (dimanche.js), qui comptent comme tout le monde
  // le corps refuse d'avancer dans un mur ou dans quelqu'un ; s'il y est déjà, il peut toujours en sortir
  // à quelle distance de la carrosserie la plus proche (négatif : dedans) : on ne marche jamais vers l'intérieur d'un véhicule
  const carrosserie=(x,z)=>{let m=9;for(const c of N.CI.AUT){if(!c.r)continue;const dx=x-mx(c.x),dz=z-mz(c.z);if(Math.abs(dx)>9||Math.abs(dz)>9)continue;const s=Math.sin(c.a),k=Math.cos(c.a);m=Math.min(m,Math.max(Math.abs(dx*s+dz*k)-c.lg*1000,Math.abs(dx*k-dz*s)-c.la*1000))}return m};
  const passe=(p,x,z)=>{const q=p.P.position;const dv=carrosserie(x,z);if(dv<.24&&dv<carrosserie(q.x,q.z)-1e-6)return false;if(surVoie(x,z,1.6))return false;const ici=libre(q.x,q.z,.17);if(ici&&!libre(x,z,.17))return false;if(p.M&&p.M.etat==='marche'&&!p.fuit&&chaussee(x,z)&&!caniveau(x,z)&&(!chaussee(q.x,q.z)||caniveau(q.x,q.z)))return false;for(const o of tous())if(o!==p&&(o.M||o.S)){const a=o.P.position,d=Math.hypot(a.x-x,a.z-z);if(d<.5&&d<Math.hypot(a.x-q.x,a.z-q.z)-1e-6)return false}if(moi){const d=Math.hypot(moi.x-x,moi.z-z);if(d<.55&&d<Math.hypot(moi.x-q.x,moi.z-q.z)-1e-6)return false}return true};
  // une image dessinée 50 m sous la rue, pendant l'écran titre : le programme de l'ombre des habits (que compileAsync ne connaît pas) et les images des visages sont prêts avant la première rencontre
  const montrer=async c=>{if(typeof requestAnimationFrame!=='function'||stock)return;const F=[];c.traverse(o=>{if(o.isMesh&&o.frustumCulled){F.push(o);o.frustumCulled=false}});c.visible=true;await Promise.race([new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),new Promise(r=>setTimeout(r,400))]);c.visible=false;for(const o of F)o.frustumCulled=true};
  async function creer(i,pose,choix){let F=K_G().tirer(1+(i*377+41)%9973,choix);if(pose&&i%3)for(let k=1;/jupe/.test(F.tenue.bas);k++)F=K_G().tirer(1+(i*377+41+k*1009)%9973,choix); // deux sur trois en pantalon ou en short : ceux-là peuvent s'asseoir
    const p={i,P:null,M:null,S:null,y:null,F,assoir:!/jupe/.test(F.tenue.bas)},t=performance.now();p.P=api.creer({fiche:F,leger:true,position:[0,-50,0],sol:(x,z)=>p.y!=null?p.y:sol(x,z),libre:(x,z)=>passe(p,x,z)});p.P.corps.visible=false;await p.P.pret;p.P.charge(!pose&&i%3!==1);await ren.compileAsync(p.P.corps,cam,sc).catch(()=>{});await montrer(p.P.corps);st.creation=Math.max(st.creation,performance.now()-t);st.crees++;return p}
  const K_G=()=>globalThis.KwFX_GENERATEUR;
  function placer(p,ici,debut){for(let e=0;e<14;e++){const c=R.chemins[Math.floor(h()*R.chemins.length)];if(!c||c.n>Math.max(1,c.L/14)||c.L<25&&!c.liens[0].length&&!c.liens[1].length)continue;const s=h()*c.L,q=R.point(c,s,{}),dx=q.x-ici.x,dz=q.z-ici.z,d=Math.hypot(dx,dz);if(d>R2-8||d<(debut?7:22))continue;
      if(!debut&&d<R1&&(dx*Math.sin(cap)+dz*Math.cos(cap))/d>.25)continue;if(tous().some(o=>(o.M||o.S)&&Math.hypot(o.P.position.x-q.x,o.P.position.z-q.z)<2.5)||!libre(q.x,q.z,.25)||surVoie(q.x,q.z,1.8))continue;
      p.M=R.marcheur({id:p.i+1,graine:p.i*31+Math.floor(h()*1e6),chemin:c,s});p.P.position.set(q.x,sol(q.x,q.z),q.z);p.P.cap=Math.atan2(q.dx,q.dz)+(p.M.sens<0?Math.PI:0);p.P.vitesse=0;p.P.rythme=1;p.P.regarder(null);p.P.corps.visible=true;p.P.maj(0);return true}return false}
  const ranger=p=>{if(p.abri)lacherAbri(p);if(p.M)p.M.quitter();p.M=null;p.P.corps.visible=false;p.P.arreter()};
  // ---- les groupes et les bancs : chacun arrive hors de la vue du joueur, déjà installé, et s'en va quand on est loin
  const BANCS=bancs.map(([lieu,x,z,ux,uz,l,p,h,y])=>({lieu,x,z,u:[ux,uz],l,p,h,y,gare:/^Gare/.test(lieu),pris:0})),cache_=(x,z,ici,debut)=>{const dx=x-ici.x,dz=z-ici.z,d=Math.hypot(dx,dz);return d<R2-10&&d>(debut?6:20)&&(debut||d>R1||(dx*Math.sin(cap)+dz*Math.cos(cap))/d<.2)};
  // ---- les arrêts de bus (30 déc. 2026) : on attend le bus assis sur le banc de l'abri ou debout sous son toit, et quand il pleut les passants courent s'y mettre au sec
  const REFS=new Map();const refuges=()=>{let r=REFS.get(N);if(!r){r=N.ARB&&N.ARB.refuges?N.ARB.refuges(mx,mz):[];REFS.set(N,r)}return r};
  const lacherAbri=p=>{if(p.abri.q.par===p)p.abri.q.par=null;p.abri=null},IMMOBILE={x:0,z:0,part:0,regarde:null,geste:null};
  function attendre(ici,debut,lb,dispo){const t=performance.now();for(const r of refuges()){if(r.pris||r.refus>t||!cache_(r.x,r.z,ici,debut))continue;if(h()<(pluie>.3?.1:.3)){r.refus=t+40000;continue}
      const sieges=r.bancs.flatMap(b=>W.placesBanc(b).map(q=>({...q,y:b.y}))),deb=r.debout.filter(q=>!q.par),n=Math.min(dispo,lb.length,1+Math.floor(h()*(pluie>.3?5:4))),ps=[],pl=[];
      for(const p of lb.slice().sort((a,b)=>b.assoir-a.assoir)){if(ps.length>=n)break;let q=null;if(p.assoir&&sieges.length&&h()<.8)q=sieges.splice(Math.floor(h()*sieges.length),1)[0];else if(deb.length){q=deb.splice(Math.floor(h()*deb.length),1)[0];q.par=p;q={...q,y:r.y,fixe:true,cap:q.cap+(h()-.5)*.7}}if(q){ps.push(p);pl.push(q)}}
      if(!ps.length)continue;r.pris=1;installer(ps,pl,{refuge:r,gare:true});return true}return false}
  const cheminLibre=(a,b)=>{const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/.7);for(let i=1;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;if(!libre(x,z,.17)||chaussee(x,z)&&!caniveau(x,z))return false}return true}; // sans traverser la rue ni un mur
  // un passant surpris par la pluie : devant l'abri d'abord, puis dessous ; il y reste jusqu'à l'éclaircie
  function abriter(p,dt){const a=p.abri,q=p.P.position,fx=Math.sin(a.q.cap),fz=Math.cos(a.q.cap),X=a.dedans?a.q.x:a.q.x+fx*.75,Z=a.dedans?a.q.z:a.q.z+fz*.75,dx=X-q.x,dz=Z-q.z,d=Math.hypot(dx,dz);
    if(pluie<.12){lacherAbri(p);return}if(d<(a.dedans?.2:.45)){if(a.dedans){a.la=true;p.P.diriger(0,0);const e=Math.atan2(Math.sin(a.q.cap-p.P.cap),Math.cos(a.q.cap-p.P.cap));p.P.cap+=e*Math.min(1,dt*4);return}a.dedans=true;a.mieux=9;a.t=0;return}
    if(d<(a.mieux||1e9)-.05){a.mieux=d;a.t=0}else if((a.t+=dt)>3){lacherAbri(p);p.tAb=45;return}p.P.diriger(dx/d,dz/d,!a.dedans&&d>2)}
  function installer(ps,places,o){const G_=W.groupe({corps:ps.map(p=>p.P),places,graine:1+Math.floor(h()*1e6)}),s={...o,G:G_,ps,x:places.reduce((a,q)=>a+q.x,0)/places.length,z:places.reduce((a,q)=>a+q.z,0)/places.length};
    ps.forEach((p,i)=>{p.S=s;p.y=places[i].siege||places[i].fixe?places[i].y:null;p.P.rythme=1;p.P.temps='beau';for(let k=0;k<17;k++)p.P.maj(.1);p.P.corps.visible=true});SC.push(s);return s}
  function defaire(s){s.G.quitter();for(const p of s.ps){p.P.corps.visible=false;p.P.rythme=1;for(let k=0;k<13;k++)p.P.maj(.1);p.S=null;p.y=null}if(s.banc)s.banc.pris--;if(s.refuge){s.refuge.pris=0;for(const q of s.refuge.debout)if(s.ps.includes(q.par))q.par=null}SC.splice(SC.indexOf(s),1)}
  let tS=0;function scenes(dt,ici,debut){tS-=dt;for(const s of SC.slice()){const d=Math.hypot(s.x-ici.x,s.z-ici.z);if(d>R2||pluie>.3&&!s.gare&&cache_(s.x,s.z,ici,false))defaire(s)}if(tS>0)return;tS=.35;
    const quota=Math.max(2,Math.round(NS*(part!=null?Math.max(.2,part):nuit>2?.3:nuit>1?.75:1))),la=S.filter(p=>p.S).length,lb=S.filter(p=>!p.S),dispo=Math.min(quota-la,lb.length);if(dispo<1)return;if(attendre(ici,debut,lb,dispo))return;const as=lb.filter(p=>p.assoir);
    if(as.length)for(const b of BANCS){if(b.pris||pluie>.3&&!b.gare||!cache_(b.x,b.z,ici,debut))continue;if(b.refus>performance.now())continue;if(h()<.25){b.refus=performance.now()+40000;continue}const m=W.placesBanc(b).length,n=Math.min(as.length,dispo,1+Math.floor(h()*Math.min(3,m)),4),pl=W.placesBanc(b),k=Math.floor(h()*(pl.length-n+1)),P=pl.slice(k,k+n).map(q=>({...q,y:b.y}));b.pris++;installer(as.slice(0,n),P,{banc:b,gare:b.gare});return}
    if(dispo>1&&R.chemins.length>3&&pluie<=.3&&SC.filter(s=>!s.banc).length<Math.ceil(NS/3))for(let e=0;e<8;e++){const n=dispo>2&&h()<.45?3:2,q=R.halte(n,h);if(!q||!cache_(q.x,q.z,ici,debut)||SC.some(s=>Math.hypot(s.x-q.x,s.z-q.z)<14)||tous().some(p=>(p.M||p.S)&&q.places.some(a=>Math.hypot(p.P.position.x-a.x,p.P.position.z-a.z)<1.2)))continue;if(q.places.some(a=>Math.abs(sol(a.x,a.z)-sol(q.x,q.z))>.12))continue;installer(lb.slice(0,n),q.places.map(a=>({...a,y:sol(a.x,a.z)})),{});return}}
  const voulus=()=>combien||Math.max(2,Math.round(NB*(part!=null?part:nuit>2?.35:nuit>1?.8:1)*(pluie>.3?.5:1)));
  // la garde-robe et les personnes arrivent une par une pendant qu'on joue déjà ; le cache garde les gens, on ne les refabrique pas
  async function peupler(){for(let i=0;i<NB&&!fin;i++){try{L.push(await creer(i))}catch(e){console.warn('passants',e);return}if(!stock)await new Promise(r=>setTimeout(r,petit?350:180))}for(let i=0;i<NS&&!fin;i++){try{S.push(await creer(500+i,true))}catch(e){console.warn('passants',e);return}if(!stock)await new Promise(r=>setTimeout(r,petit?350:180))}}
  let vx_=1e9,vz_=1e9;const autres=[],eng={id:-2,x:0,z:0,vx:0,vz:0,engin:true},joueur={id:-1,x:0,z:0,vx:0,vz:0,joueur:true},Fr=new T.Frustum(),M4=new T.Matrix4(),Sp=new T.Sphere();
  const surVoie=(x,z,r)=>!!(ville.interne.ote&&ville.interne.ote(kx(x),kz(z),r)); // le Ti train est là : personne ne marche ni ne s'attarde sur sa voie
  function maj(dt,o){const ici=ville.dans(E.x,E.z)&&o.montrer;if(!ici){if(actif){actif=false;G.visible=false;for(const p of L)if(p.M)ranger(p);for(const s of SC.slice())defaire(s)}return}
    const t0=performance.now(),x=mx(E.x),z=mz(E.z);if(!actif||Math.hypot(x-vx_,z-vz_)>60){actif=true;depuis=0;G.visible=true;tS=0}vx_=x;vz_=z; // on vient d'arriver (« Y aller », cabine) : les gens sont déjà là
    depuis+=dt;nuit=o.nuit;part=o.part;pluie=o.pluie||0;cap=o.cap;tracer(x,z,depuis<4?4:1.2);st.trace=performance.now()-t0;
    moi=o.pied?joueur:null;if(moi){moi.vx=(x-moi.x)/Math.max(dt,.001);moi.vz=(z-moi.z)/Math.max(dt,.001);if(Math.hypot(moi.vx,moi.vz)>9)moi.vx=moi.vz=0;moi.x=x;moi.z=z}
    const V=o.engin;if(V){eng.x=V.x;eng.z=V.z;eng.vx=Math.sin(V.cap)*V.v;eng.vz=Math.cos(V.cap)*V.v}
    scenes(dt,{x,z},depuis<3);let n=0;const nb=voulus();M4.multiplyMatrices(o.cam.projectionMatrix,o.cam.matrixWorldInverse);Fr.setFromProjectionMatrix(M4);
    for(const p of L){const P=p.P;if(!p.M){if(n<nb&&R.chemins.length>3)placer(p,{x,z},depuis<3);if(p.M)n++;continue}n++;const q=P.position,d=Math.hypot(q.x-x,q.z-z);if(surVoie(q.x,q.z,1.6)){ranger(p);continue}Sp.center.set(kx(q.x),q.y*.001+.0009,kz(q.z));Sp.radius=.0014;const vu=Fr.intersectsSphere(Sp);
      if(d>R2||(p.M.perdu||n>nb)&&(d>R1||!vu&&d>9)){ranger(p);continue}
      autres.length=0;for(const a of tous())if(a!==p&&(a.M||a.S)){const b=a.P.position;if(Math.abs(b.x-q.x)<5&&Math.abs(b.z-q.z)<5)autres.push({id:a.i+1,x:b.x,z:b.z,vx:Math.sin(a.P.cap)*a.P.vitesse,vz:Math.cos(a.P.cap)*a.P.vitesse})}
      if(moi)autres.push(moi);if(V)autres.push(eng);
      if(pluie>.3&&!p.abri&&!p.enRue&&(p.tAb=(p.tAb||0)-dt)<0){p.tAb=1;for(const r of refuges()){if(Math.hypot(r.x-q.x,r.z-q.z)>24)continue;const a=r.debout.find(a=>!a.par);if(a&&cheminLibre(q,{x:a.x+Math.sin(a.cap)*.75,z:a.z+Math.cos(a.cap)*.75})){a.par=p;p.abri={q:a,r,t:0};break}}}
      const v=p.abri?IMMOBILE:p.M.penser(dt,q,autres);p.fuit=v.part>1.5;p.enRue=chaussee(q.x,q.z);p.surRue=p.enRue&&!caniveau(q.x,q.z);p.attend=false;
      if(!p.surRue&&!p.fuit&&v.part>.2&&N.CI.AUT.length){const l=Math.hypot(v.x,v.z)||1,ux=v.x/l,uz=v.z/l,bx=q.x+ux*1.3,bz=q.z+uz*1.3;if(chaussee(bx,bz)&&!caniveau(bx,bz)&&vient(q.x,q.z,ux,uz)){p.attend=true;v.part=0;p.vers=Math.atan2(ux,uz);p.M.bloques=0}}if(p.M.perdu)P.diriger(0,0);else if(v.part<.25)P.diriger(0,0);else P.diriger(v.x*Math.min(1,v.part),v.z*Math.min(1,v.part),v.part>1.5);
      if(p.abri)abriter(p,dt);
      if(v.regarde){(p.ou||(p.ou=new T.Vector3())).set(v.regarde.x,sol(v.regarde.x,v.regarde.z)+1.55,v.regarde.z);P.regarder(p.ou);p.r=1}else if(p.r){p.r=0;P.regarder(null)}
      if(v.geste&&!P.occupe())P.geste(v.geste);
      const m=pluie>.3&&!(p.abri&&p.abri.la)?'pluie':'beau';if(P.temps!==m)P.temps=m;
      P.rythme=Math.max(1,Math.min(!vu&&d>6?5:d>50?3:d>22?2:1,Math.floor(.1/Math.max(dt,.008))));const om=d<34;if(p.om!==om){p.om=om;P.corps.traverse(m=>{if(m.isMesh)m.castShadow=om})}
      P.maj(dt)}
    for(const s of SC){const d=Math.hypot(s.x-x,s.z-z);if(d<48)s.G.maj(dt,moi?{x:moi.x,z:moi.z,y:sol(moi.x,moi.z)}:null);for(const p of s.ps){const P=p.P,q=P.position;Sp.center.set(kx(q.x),q.y*.001+.0009,kz(q.z));Sp.radius=.0014;const vu=Fr.intersectsSphere(Sp);P.rythme=Math.max(1,Math.min(!vu&&d>6?6:d>50?5:d>22?3:d>9?2:1,Math.floor(.12/Math.max(dt,.008))));const om=d<34;if(p.om!==om){p.om=om;P.corps.traverse(m=>{if(m.isMesh)m.castShadow=om})}P.maj(dt)}}
    st.ms=performance.now()-t0;st.poses=SC.reduce((a,s)=>a+s.ps.length,0);st.n=n}
  // avant de quitter le trottoir : quelqu'un arrive-t-il ici dans les quatre secondes sans ralentir ?
  function vient(x,z,ux,uz){for(const c of N.CI.AUT){if(!c.r||c.v<.0008)continue;const dx=x+ux*2.2-mx(c.x),dz=z+uz*2.2-mz(c.z),s=Math.sin(c.a),k=Math.cos(c.a),lo=dx*s+dz*k-c.lg*1000,la=Math.abs(dx*k-dz*s);if(lo>-2&&lo<c.v*4000+2&&la<3.4)return true}return false}
  // une personne arrête le marcheur, sauf s'il s'en éloigne
  const bute=(X,Z)=>{if(!actif)return false;const x=mx(X),z=mz(Z);for(const p of tous())if(p.M||p.S){const q=p.P.position,d=Math.hypot(q.x-x,q.z-z);if(d<.5&&d<Math.hypot(q.x-mx(E.x),q.z-mz(E.z))-1e-6)return true}return false};
  // ce qu'un véhicule conduit trouve devant lui : il s'arrête, personne n'est renversé
  const gens=(x,z,r,D)=>{if(actif)for(const p of tous())if(p.M||p.S){const q=p.P.position;if(Math.hypot(q.x-x,q.z-z)<r)D.push({x:q.x,z:q.z,r:.34,haut:q.y+1.7})}return D};
  // les véhicules qui roulent : ils s'arrêtent devant qui traverse, et laissent passer qui attend au bord du passage
  gens.route=O=>{if(!actif)return;for(const p of tous())if(p.M||p.S){const q=p.P.position,o=p.oC||(p.oC={r:true,corps:true,v:0,a:0,lg:.0003,la:.0003});o.x=kx(q.x);o.z=kz(q.z);O.push(o)}for(const p of L)if(p.M&&(p.enRue||p.attend)){const q=p.P.position,o=p.oA||(p.oA={r:true,gens:true,v:0}),w=!!p.attend&&!p.surRue,cp=w?p.vers:p.P.cap,s=Math.sin(cp),c=Math.cos(cp),a=w?2.6:.7;o.attend=w;o.x=kx(q.x+s*a);o.z=kz(q.z+c*a);o.a=cp;o.lg=w?.0022:.0012;o.la=.00045;O.push(o)}};
  // une autre ville entière (cites.js) : ses trottoirs ; sans passage piéton relevé, personne n'y traverse
  const VILLES=new Map([[N0,{R,RUES}]]);
  function changer(M){M=M||N0;if(M===N)return;for(const p of L)if(p.M)ranger(p);for(const q of SC.slice())defaire(q);let e=VILLES.get(M);if(!e){e={R:bati(M.passages||[]),RUES:rues(M)};VILLES.set(M,e)}N=M;TRO=M.TRO;({R,RUES}=e);trace=null;file=[];fx=1e9;aRelier=0;actif=false}
  function oublier(M){if(N===M)changer(null);VILLES.delete(M)}
  peupler();
  return{changer,oublier,maj,bute,gens,L,S,X,SC,creer,sol,get actif(){return actif},BANCS,get R(){return R},G,st,get RUES(){return RUES},libre,trottoir,chaussee,refuges,tout:async()=>{stock=true;actif=actif||false;while(L.length+S.length<NB+NS&&!fin)await new Promise(r=>setTimeout(r,60))},etat:()=>({attendent:SC.filter(s=>s.refuge).reduce((a,s)=>a+s.ps.length,0),abrites:L.filter(p=>p.abri&&p.abri.la).length,n:L.filter(p=>p.M).length,crees:L.length+S.length,assis:SC.filter(s=>s.banc).reduce((a,s)=>a+s.ps.length,0),groupes:SC.filter(s=>!s.banc).length,chemins:R.chemins.length,...st})}
}
