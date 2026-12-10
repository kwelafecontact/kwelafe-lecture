// Paille-en-queue libres, en couple (10 déc. 2026) : vrais oiseaux autonomes qui volent où ils veulent (côte, terres, cirques, crêtes, large)
// et le plus souvent à deux. Le couple choisit sa destination, les deux oiseaux volent côte à côte, planent en cercles au-dessus des falaises,
// et font parfois leur parade nuptiale (ils se poursuivent en spirale, aile frémissante) ; au-dessus de la mer, ils pêchent en piqué l'un après l'autre.
// Aucune mission, aucune contrainte : ils ne se posent pas et ne gênent jamais l'oiseau du joueur. Au-dessus des terres ils volent assez haut pour passer au-dessus de la forêt.
export function creerPeqLibres({scene,creer,E,solKm,KM,W,H,MER,eclabousser,small}){
 const NP=small?1:3,list=[],pairs=[],rnd=(a,b)=>a+Math.random()*(b-a);
 const GOLD=Math.PI*(3-Math.sqrt(5));
 const sol=(x,z)=>Math.max(0,solKm(x,z)),mer=(x,z)=>solKm(x,z)<=.0008;
 const dedans=(x,z)=>Math.abs(x)<W*KM/2*.92&&Math.abs(z)<H*KM/2*.92;
 const lis=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
 const angd=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
 const HAUT_TERRE=.22;           // au-dessus de la forêt (les arbres du jeu sont agrandis)
 function oiseau(){const m=creer();m.bird.scale.setScalar(2);m.bird.visible=false;scene.add(m.bird);
  return {m,x:0,y:MER+.03,z:0,cap:0,tang:0,roul:0,t:Math.random()*9,aile:0,dive:-1,plouf:false,vx:0,vz:0,vy:0};}
 for(let i=0;i<NP;i++){const a=oiseau(),b=oiseau();list.push(a,b);
  pairs.push({a,b,x:0,z:0,y:MER+.05,cap:0,etat:'voyage',tx:0,tz:0,haut:.05,tpl:0,phi:0,cx:0,cz:0,rayon:.06,sens:1,tEtat:0,tParade:rnd(18,45),pecheT:rnd(8,20),init:false,ph:Math.random()*6.28});}
 // ---------- destination : n'importe où dans l'île, avec un goût pour les crêtes, les falaises et la côte ----------
 function but(p){
  for(let k=0;k<24;k++){
   const r=Math.random(),a=r<.55?p.cap+rnd(-1.4,1.4):rnd(0,6.28),d=rnd(.5,2.2),x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;
   if(!dedans(x,z))continue;
   const g=sol(x,z),mr=mer(x,z);
   // tirage de goût : crête haute (planer), côte, intérieur, large
   if(k<16&&Math.random()<.5&&!(g>.5||(g>.05&&Math.random()<.5)||(mr&&Math.random()<.25)))continue;
   p.tx=x;p.tz=z;p.haut=mr?rnd(.02,.05):HAUT_TERRE+rnd(0,.12);return;}
  p.tx=p.x;p.tz=p.z;}
 function respawn(p){
  for(let k=0;k<40;k++){const a=E.cap+rnd(-2.2,2.2),d=rnd(.6,2.2),x=E.x+Math.sin(a)*d,z=E.z+Math.cos(a)*d;if(!dedans(x,z))continue;
   p.x=x;p.z=z;p.etat='voyage';p.tEtat=0;p.tParade=rnd(15,40);p.pecheT=rnd(8,20);but(p);p.cap=Math.atan2(p.tx-p.x,p.tz-p.z);
   p.y=Math.max(MER,sol(x,z))+(mer(x,z)?.04:HAUT_TERRE);
   for(const [o,s] of [[p.a,-1],[p.b,1]]){o.x=x+Math.cos(p.cap)*.03*s;o.z=z-Math.sin(p.cap)*.03*s;o.y=p.y;o.cap=p.cap;o.dive=-1;o.m.bird.visible=true;}
   return true;}
  p.a.m.bird.visible=false;p.b.m.bird.visible=false;return false;}
 // altitude de croisière : suit le relief avec de l'avance (monte avant la crête), reste bas seulement au-dessus de la mer
 function altitudeCible(p){
  const dx=Math.sin(p.cap),dz=Math.cos(p.cap);let g=sol(p.x,p.z);
  for(const d of [.15,.35,.6]){const gx=sol(p.x+dx*d,p.z+dz*d);if(gx>g)g=gx;}
  const mr=g<.002,haut=mr?p.haut:lis(.0,.03,g)*(Math.max(p.haut,HAUT_TERRE))+(1-lis(.0,.03,g))*p.haut;
  return Math.max(MER+.012,g)+haut;}
 function maj(t,dt){
  for(const p of pairs){
   if(!p.init){p.init=true;if(!respawn(p))continue;}
   const dj=Math.hypot(p.x-E.x,p.z-E.z);if(dj>3.4){if(!respawn(p))continue;}
   p.tEtat+=dt;p.tParade-=dt;
   let vit=.075;
   // ----- machine d'état du couple -----
   if(p.etat==='voyage'){
    const dx=p.tx-p.x,dz=p.tz-p.z,dd=Math.hypot(dx,dz);if(dd<.12||!dedans(p.tx,p.tz))but(p);
    const dc=angd(Math.atan2(dx,dz)-p.cap);p.cap+=dc*Math.min(1,dt*1.1);
    p.pecheT-=dt;
    if(p.tParade<=0&&p.tEtat>6){p.etat='parade';p.tEtat=0;p.phi=0;p.sens=Math.random()<.5?1:-1;p.cx=p.x;p.cz=p.z;p.cy=p.y;p.rayon=.03;vit=0;}
    else if(p.pecheT<=0){if(mer(p.x,p.z)&&p.y<MER+.07){p.etat='peche';p.tEtat=0;p.a.dive=0;p.b.dive=-.8;}else p.pecheT=rnd(3,7);}
    else if(sol(p.x,p.z)>.3&&Math.random()<dt*.012){p.etat='plane';p.tEtat=0;p.cx=p.x+Math.sin(p.cap+1.4)*.12;p.cz=p.z+Math.cos(p.cap+1.4)*.12;p.cy=p.y;p.phi=Math.atan2(p.x-p.cx,p.z-p.cz);p.sens=Math.random()<.5?1:-1;p.rayon=.12;}
   }else if(p.etat==='plane'){      // plané en cercles sur un courant ascendant, le couple monte lentement
    p.phi+=p.sens*dt*.45;p.cap=p.phi+(p.sens>0?Math.PI/2:-Math.PI/2);vit=0;
    p.x=p.cx+Math.sin(p.phi)*p.rayon;p.z=p.cz+Math.cos(p.phi)*p.rayon;
    if(p.tEtat>rnd(14,22)||!dedans(p.x,p.z)){p.etat='voyage';p.tEtat=0;but(p);p.tParade=rnd(12,35);}
   }else if(p.etat==='parade'){      // parade nuptiale : poursuite en spirale, un peu plus haut, un peu plus bas
    p.phi+=p.sens*dt*1.05;vit=.02;p.rayon=.03+.01*Math.sin(p.tEtat*.9);
    p.cx+=Math.sin(p.cap)*vit*dt;p.cz+=Math.cos(p.cap)*vit*dt;
    p.x=p.cx;p.z=p.cz;
    if(p.tEtat>rnd(9,14)||!dedans(p.cx,p.cz)){p.etat='voyage';p.tEtat=0;but(p);p.tParade=rnd(28,60);}
   }else if(p.etat==='peche'){
    vit=.085;if(p.tEtat>8){p.etat='voyage';p.tEtat=0;p.pecheT=rnd(14,28);but(p);}
   }
   if(p.etat!=='plane'&&p.etat!=='parade'){p.x+=Math.sin(p.cap)*vit*dt;p.z+=Math.cos(p.cap)*vit*dt;if(!dedans(p.x,p.z)){p.cap+=Math.PI*.5;but(p);}}
   // altitude du couple
   const yc=p.etat==='parade'?p.cy+.012*Math.sin(p.tEtat*.8):p.etat==='plane'?Math.max(altitudeCible(p),p.cy+p.tEtat*.0035):altitudeCible(p);
   const montee=yc>p.y?Math.min(1,dt*2.6):Math.min(1,dt*1.2);p.y+=(yc-p.y)*montee;
   // ----- les deux oiseaux : places dans la formation -----
   const sin=Math.sin(p.cap),cos=Math.cos(p.cap);
   [p.a,p.b].forEach((o,i)=>{
    const s=i?1:-1;let sx,sz,sy;
    if(p.etat==='parade'){      // deux oiseaux qui tournent l'un autour de l'autre, l'un montant quand l'autre descend
     const ph=p.phi+(i?Math.PI:0);sx=p.cx+Math.sin(ph)*p.rayon;sz=p.cz+Math.cos(ph)*p.rayon;sy=p.y+.011*Math.sin(p.phi*1.7+(i?Math.PI:0));
    }else if(p.etat==='plane'){  // en cercle, l'un derrière l'autre
     const ph=p.phi-s*.28*p.sens;sx=p.cx+Math.sin(ph)*p.rayon;sz=p.cz+Math.cos(ph)*p.rayon;sy=p.y+(i?.005:0);
    }else{                       // côte à côte, un peu décalés : le mâle devant
     const ec=.026+.006*Math.sin(t*.4+p.ph),av=i?.012:-.01;sx=p.x+cos*ec*s+sin*av;sz=p.z-sin*ec*s+cos*av;sy=p.y+(i?.006:-.002)+.003*Math.sin(t*.7+i);
    }
    const ox=o.x,oz=o.z,oy=o.y,k=Math.min(1,dt*(p.etat==='parade'?4:2.4));
    o.x+=(sx-o.x)*k;o.z+=(sz-o.z)*k;o.y+=(sy-o.y)*k;
    o.t+=dt;let tang=0,aile,vy=(o.y-oy)/Math.max(dt,.001);
    // cap = direction du déplacement (sinon celle du couple)
    const vx=(o.x-ox)/Math.max(dt,.001),vz=(o.z-oz)/Math.max(dt,.001),v=Math.hypot(vx,vz);
    const capVoulu=v>.01?Math.atan2(vx,vz):p.cap,dc=angd(capVoulu-o.cap);o.cap+=dc*Math.min(1,dt*5);
    const rol=-Math.max(-.7,Math.min(.7,dc*3));o.roul+=(rol-o.roul)*Math.min(1,dt*3);
    tang=Math.max(-.5,Math.min(.6,vy/Math.max(.05,v)*1.2));
    const pl=Math.sin(o.t*.3+p.ph)>.4;
    aile=p.etat==='parade'?Math.sin(o.t*11)*.55+.1:p.etat==='plane'?.1+Math.sin(o.t*.9)*.04:Math.sin(o.t*(pl?9:2))*.55*(pl?1:.12)+.12;
    // piqué de pêche (un oiseau après l'autre)
    if(o.dive>=-.8&&p.etat==='peche'){o.dive+=dt;const u=o.dive;
     if(u>=0&&u<.9){tang=-1.0;o.y+=(MER+.0012-o.y)*Math.min(1,dt*3.2);aile=-.35;}
     else if(u>=.9&&u<1.15){tang=-.2;o.y=MER+.0012;aile=-.1;if(!o.plouf){o.plouf=true;if(Math.hypot(o.x-E.x,o.z-E.z)<1.5)eclabousser(o.x,o.z);}}
     else if(u>=1.15){o.plouf=false;tang=.7;aile=Math.sin(o.t*14)*.7+.1;if(u>2.6)o.dive=-1;}}
    o.tang+=(tang-o.tang)*Math.min(1,dt*5);
    const g2=sol(o.x,o.z);if(g2>0&&o.y<g2+.01)o.y=g2+.01;
    const m=o.m,bd=m.bird;bd.visible=true;bd.position.set(o.x,o.y,o.z);bd.rotation.order='YXZ';bd.rotation.set(-o.tang,o.cap,-o.roul);
    m.aileG.rotation.z=aile;m.aileD.rotation.z=-aile;m.aileG.userData.hand.rotation.z=aile*.5;m.aileD.userData.hand.rotation.z=-aile*.5;
    m.corps.userData.pailles.forEach((q,j)=>{q.rotation.y=Math.sin(o.t*3+j)*.05;q.rotation.x=Math.sin(o.t*2.3+j*2)*.03-o.tang*.3;});
   });
  }}
 return {maj,list,couples:pairs};}
