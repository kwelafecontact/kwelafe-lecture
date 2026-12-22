// Oiseaux perchés qui s'envolent quand on approche (10 déc. 2026).
// Des petits groupes se posent sur la cime des arbres autour du joueur (oiseau ou humain). Quand on passe à moins d'environ 150 m,
// le groupe s'éparpille, monte en battant des ailes, s'éloigne, puis se pose ailleurs plus loin. Aucun son, rien à attraper, aucun moteur modifié.
// ?envol=0 pour couper.
export function creerEnvol({T,scene,E,solKm,plantes,small}){
 if(/[?&]envol=0\b/.test(location.search))return {maj(){}};
 let sd=7741;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};
 const NG=small?10:16,NB=6,N=NG*NB;
 // oiseau simple : corps fuselé et deux ailes en triangle ; le battement écrase les ailes en hauteur
 const g=new T.BufferGeometry(),S=.0022;
 const v=[0,0,.9*S, .25*S,0,-.5*S, -.25*S,0,-.5*S,   0,0,.5*S, 1.4*S,.6*S,-.15*S, .2*S,0,-.5*S,   0,0,.5*S, -.2*S,0,-.5*S, -1.4*S,.6*S,-.15*S,   0,0,.6*S, 0,.35*S,-.5*S, 0,0,-.5*S,  0,-.2*S,.5*S, 0,0,.9*S, 0,0,-.4*S];
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();
 const mat=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,fog:true});
 const im=new T.InstancedMesh(g,mat,N);im.frustumCulled=false;im.count=N;scene.add(im);
 const COUL=[0xf4f1e6,0x7c6f62,0x2b2724,0xb9b3a6];
 const D=new T.Object3D(),C=new T.Color();
 const G=[];for(let i=0;i<NG;i++)G.push({etat:'cache',x:0,y:0,z:0,t:0,ph:rnd()*6,cap:0,b:Array.from({length:NB},()=>({dx:0,dz:0,dy:0,vx:0,vy:0,vz:0,ph:rnd()*6})),teinte:COUL[i%COUL.length]});
 const ok=p=>p.h>.2;
 function poser(gr){ // cherche une cime à 0,5 à 2 km du joueur
  const P=plantes();if(!P||!P.length){gr.etat='cache';return false;}
  const c=[];for(let i=0;i<P.length;i+=3){const p=P[i];if(!ok(p))continue;const d=Math.hypot(p.x-E.x,p.z-E.z);if(d>.5&&d<3)c.push(p);}
  if(c.length){const p=c[(rnd()*c.length)|0];gr.x=p.x;gr.z=p.z;gr.y=Math.max(solKm(p.x,p.z),p.y)+.011;gr.etat='pose';gr.t=0;
   gr.b.forEach(b=>{b.dx=(rnd()-.5)*.012;b.dz=(rnd()-.5)*.012;b.dy=rnd()*.004;});return true;}
  gr.etat='cache';return false;}
 let init=false,tAtt=0;
 function maj(t,dt){
  const P=plantes();if(!P||!P.length)return;
  if(!init){init=true;G.forEach(poser);}
  dt=Math.min(.1,dt||.016);let n=0;
  for(const gr of G){
   if(gr.etat==='cache'){tAtt+=dt;if(tAtt>1){tAtt=0;poser(gr);}}
   else if(gr.etat==='pose'){const d=Math.hypot(gr.x-E.x,gr.z-E.z,(gr.y-E.y)*.6);
    if(d<.15){gr.etat='vol';gr.t=0;const dx=gr.x-E.x,dz=gr.z-E.z,L=Math.hypot(dx,dz)||1;gr.cap=Math.atan2(dx,dz);
     gr.b.forEach((b,i)=>{const a=gr.cap+(rnd()-.5)*1.5,s=.018+rnd()*.012;b.vx=Math.sin(a)*s;b.vz=Math.cos(a)*s;b.vy=.006+rnd()*.008;b.ph=rnd()*6;});}
    else if(d>3.5){poser(gr);}}
   else if(gr.etat==='vol'){gr.t+=dt;
    gr.b.forEach(b=>{b.dx+=b.vx*dt;b.dz+=b.vz*dt;b.dy+=b.vy*dt;b.vy*=gr.t<3?1:.97;if(gr.t>3.5)b.vy-=.0035*dt;});
    if(gr.t>8){poser(gr);}}
   if(gr.etat==='cache'){for(let i=0;i<NB;i++){D.position.set(0,-9,0);D.scale.setScalar(0);D.updateMatrix();im.setMatrixAt(n+i,D.matrix);}n+=NB;continue;}
   gr.b.forEach((b,i)=>{const vol=gr.etat==='vol',bat=vol?Math.sin(t*(vol?22:0)+b.ph):0,yy=gr.y+b.dy;
    D.position.set(gr.x+b.dx,yy,gr.z+b.dz);D.rotation.set(vol?-.15:0,vol?Math.atan2(b.vx,b.vz):b.ph,vol?bat*.3:0);
    const e=vol?.55+.45*Math.abs(bat):.4;D.scale.set(vol?1:.7,e,vol?1:.7);
    // les oiseaux posés sont plus petits et plus foncés, ceux qui volent s'éclaircissent un peu en s'éloignant
    D.updateMatrix();im.setMatrixAt(n+i,D.matrix);C.setHex(gr.teinte);im.setColorAt(n+i,C);});
   n+=NB;}
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;}
 return {maj,groupes:G};
}
