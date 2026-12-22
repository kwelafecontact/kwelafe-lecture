// Feuilles arrachées (10 déc. 2026) : quand l'oiseau frôle la couronne d'un arbre, quelques feuilles se détachent et s'envolent dans son sillage.
// Réserve fixe d'instances, aucune allocation en vol. ?feuilles=0 pour couper.
export function creerFeuilles({T,scene,plants,grid,cell,FLORE,small}){
  if(!/[?&]feuilles=1\b/.test(location.search))return {tick(){},actif:false,nombre:()=>0};
  const N=small?70:140;
  const g=new T.PlaneGeometry(1,1.5);
  const m=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,fog:true});
  const im=new T.InstancedMesh(g,m,N);im.frustumCulled=false;im.renderOrder=5;
  const col=new T.Color(),COUL=[0x3f7a3a,0x5c9a3e,0x2d5f2c,0x9bb046,0xc9a63a,0x8a5a3a];
  const L=[];for(let i=0;i<N;i++){L.push({v:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,w:0,ph:0,t:0,d:1,s:.01});im.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));im.setColorAt(i,col.set(0x3f7a3a));}
  scene.add(im);
  const O=new T.Object3D(),dernier=new Map();let t=0,px=null,py=0,pz=0,nb=0;
  const arbre=id=>FLORE[plants[id].k][5]>=4;
  function jaillir(x,y,z,vx,vy,vz,h){
    for(let i=0;i<N;i++){const l=L[i];if(l.v)continue;
      l.v=1;l.t=0;l.d=2.5+Math.random()*3;l.x=x+(Math.random()-.5)*h*.3;l.y=y+(Math.random()-.3)*h*.2;l.z=z+(Math.random()-.5)*h*.3;
      l.vx=vx*.5+(Math.random()-.5)*.05;l.vy=.03+Math.random()*.05+vy*.3;l.vz=vz*.5+(Math.random()-.5)*.05;
      l.r=Math.random()*6.28;l.w=(Math.random()-.5)*8;l.ph=Math.random()*6.28;l.s=.0045+Math.random()*.004;
      im.setColorAt(i,col.setHex(COUL[Math.floor(Math.random()*COUL.length)]));if(im.instanceColor)im.instanceColor.needsUpdate=true;return;}
  }
  function tick(cam,dt){
    dt=Math.min(dt||.016,.05);t+=dt;const c=cam.position;
    if(px!==null&&dt>0){
      const vx=(c.x-px)/dt,vy=(c.y-py)/dt,vz=(c.z-pz)/dt,vit=Math.hypot(vx,vy,vz);
      if(vit>.15){
        const gi=Math.floor(c.x/cell),gj=Math.floor(c.z/cell);
        for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=grid.get((gi+a)+','+(gj+b));if(!l)continue;
          for(const id of l){const p=plants[id];if(p.ex||!arbre(id))continue;
            const dh=Math.hypot(p.x-c.x,p.z-c.z),R=.3*p.h*1.15;
            if(dh>R||c.y<p.y||c.y>p.y+p.h*1.1)continue;
            const tt=dernier.get(id);if(tt!==undefined&&t-tt<4)continue;dernier.set(id,t);
            const n=small?5:8+Math.floor(Math.random()*5);
            for(let k=0;k<n;k++)jaillir(c.x,c.y,c.z,vx,vy,vz,p.h);
          }}
      }
    }
    px=c.x;py=c.y;pz=c.z;
    if(dernier.size>400){for(const [k,v] of dernier)if(t-v>8)dernier.delete(k);}
    nb=0;
    for(let i=0;i<N;i++){const l=L[i];if(!l.v)continue;
      l.t+=dt;if(l.t>l.d){l.v=0;O.scale.set(0,0,0);O.updateMatrix();im.setMatrixAt(i,O.matrix);continue;}
      nb++;
      l.vy-=.05*dt;l.vx*=1-.6*dt;l.vz*=1-.6*dt;if(l.vy<-.03)l.vy=-.03;
      l.x+=(l.vx+Math.sin(t*3+l.ph)*.012)*dt;l.y+=l.vy*dt;l.z+=(l.vz+Math.cos(t*2.6+l.ph)*.012)*dt;l.r+=l.w*dt;
      const f=Math.min(1,(l.d-l.t)/.8);
      O.position.set(l.x,l.y,l.z);O.quaternion.copy(cam.quaternion);O.rotateZ(l.r);O.rotateX(Math.sin(t*5+l.ph)*.9);O.scale.setScalar(l.s*f);O.updateMatrix();im.setMatrixAt(i,O.matrix);
    }
    im.instanceMatrix.needsUpdate=true;
  }
  return {tick,actif:true,nombre:()=>nb,jaillir};
}
