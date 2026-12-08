// Paille-en-queue libres : vrais oiseaux autonomes qui volent où ils veulent, planent le long de la côte et pêchent seuls en piqué.
export function creerPeqLibres({scene,creer,E,solKm,KM,W,H,MER,eclabousser,small}){
 const N=small?2:3,list=[],rnd=(a,b)=>a+Math.random()*(b-a);
 const mer=(x,z)=>solKm(x,z)<=.0008, dedans=(x,z)=>Math.abs(x)<W*KM/2*.9&&Math.abs(z)<H*KM/2*.9;
 function nouveau(){const m=creer();m.bird.scale.setScalar(2);m.bird.visible=false;scene.add(m.bird);
  return {m,x:0,z:0,y:MER+.03,cap:0,t:Math.random()*9,ph:Math.random()*6,etat:'croisiere',tx:0,tz:0,haut:.03,tang:0,roul:0,pique:0,pecheT:rnd(6,14),init:false};}
 for(let i=0;i<N;i++)list.push(nouveau());
 function but(b){for(let k=0;k<12;k++){const a=rnd(0,6.28),d=rnd(.25,1.1),x=b.x+Math.sin(a)*d,z=b.z+Math.cos(a)*d;if(dedans(x,z)){b.tx=x;b.tz=z;b.haut=rnd(.018,.05);return;}}b.tx=b.x;b.tz=b.z;}
 function respawn(b){for(let k=0;k<30;k++){const a=E.cap+rnd(-1.6,1.6),d=rnd(.5,1.8),x=E.x+Math.sin(a)*d,z=E.z+Math.cos(a)*d;if(!dedans(x,z))continue;
   if(k<18&&!mer(x,z)&&!mer(x+.1,z)&&!mer(x,z+.1))continue; // de préférence au bord de la mer
   b.x=x;b.z=z;b.etat='croisiere';b.pecheT=rnd(5,12);but(b);b.cap=Math.atan2(b.tx-b.x,b.tz-b.z);b.m.bird.visible=true;return;}
  b.m.bird.visible=false;}
 function maj(t,dt){
  for(const b of list){
   if(!b.init){b.init=true;respawn(b);}
   const d=Math.hypot(b.x-E.x,b.z-E.z);if(d>2.6){respawn(b);continue;}
   b.t+=dt;let vit=.09,tang=0,roul=0,aile;
   if(b.etat==='croisiere'){
    const dx=b.tx-b.x,dz=b.tz-b.z,dd=Math.hypot(dx,dz);if(dd<.05||!dedans(b.tx,b.tz))but(b);
    const cibleCap=Math.atan2(dx,dz);let da=cibleCap-b.cap;da=Math.atan2(Math.sin(da),Math.cos(da));b.cap+=da*Math.min(1,dt*1.4);roul=-Math.max(-.5,Math.min(.5,da))*.8;
    const g=Math.max(0,solKm(b.x,b.z));const yc=Math.max(MER,g)+b.haut;b.y+=(yc-b.y)*Math.min(1,dt*1.2);
    aile=Math.sin(b.t*(Math.sin(b.t*.3+b.ph)>.4?9:2))*.55*(Math.sin(b.t*.3+b.ph)>.4?1:.12)+.12;
    b.pecheT-=dt;if(b.pecheT<=0&&mer(b.x,b.z)&&b.y>MER+.012){b.etat='pique';b.pique=0;}else if(b.pecheT<=0)b.pecheT=rnd(2,5);
   }else if(b.etat==='pique'){ // piqué sur le banc, éclaboussure, remontée
    b.pique+=dt;vit=.16;const u=b.pique;
    if(u<.9){tang=-1.0;b.y+=(MER+.0012-b.y)*Math.min(1,dt*3.2);aile=-.35;}
    else if(u<1.15){tang=-.2;b.y=MER+.0012;aile=-.1;if(!b.plouf){b.plouf=true;if(Math.hypot(b.x-E.x,b.z-E.z)<1.5)eclabousser(b.x,b.z);}}
    else{b.plouf=false;tang=.7;b.y+=(MER+b.haut-b.y)*Math.min(1,dt*1.6);aile=Math.sin(b.t*14)*.7+.1;if(u>2.6){b.etat='croisiere';b.pecheT=rnd(8,18);b.haut=rnd(.02,.045);}}
    if(u>=.9&&u<1.15)aile=-.1;
   }
   b.tang+=(tang-b.tang)*Math.min(1,dt*5);b.roul+=(roul-b.roul)*Math.min(1,dt*3);
   b.x+=Math.sin(b.cap)*vit*dt;b.z+=Math.cos(b.cap)*vit*dt;
   if(!dedans(b.x,b.z)){b.cap+=Math.PI*.5;}
   const g2=Math.max(0,solKm(b.x,b.z));if(g2>0&&b.y<g2+.002)b.y=g2+.002;
   const m=b.m,bd=m.bird;bd.visible=true;bd.position.set(b.x,b.y,b.z);bd.rotation.order='YXZ';bd.rotation.set(-b.tang,b.cap,-b.roul);
   m.aileG.rotation.z=aile;m.aileD.rotation.z=-aile;m.aileG.userData.hand.rotation.z=aile*.5;m.aileD.userData.hand.rotation.z=-aile*.5;
   m.corps.userData.pailles.forEach((q,i)=>{q.rotation.y=Math.sin(b.t*3+i)*.05;q.rotation.x=Math.sin(b.t*2.3+i*2)*.03-b.tang*.3;});
  }}
 return {maj,list};}
