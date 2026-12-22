import * as T from './lib/kwworld-marcheur/three-kw.js';
// Ombres douces sous les arbres de « Paille-en-queue » (8 déc. 2026) : un disque sombre instancié par arbre, étiré à l'opposé du soleil
// (le décalage se calcule dans le vertex shader à partir de la position du soleil : aucune reconstruction quand le soleil bouge).
// Un seul appel de dessin pour tous les arbres. A utiliser ainsi : o.debut(); o.ajouter(x,y,z,rayon) ... o.fin(); et o.maj() à chaque image.
export function creerOmbres({scene,host,cap,opacite=.28}){
 const g=new T.CircleGeometry(1,9);g.rotateX(-Math.PI/2);
 const uS={value:new T.Vector2(0,0)};
 const mat=new T.MeshBasicMaterial({color:0x0b1a0b,transparent:true,opacity:opacite,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 mat.onBeforeCompile=sh=>{sh.uniforms.kwSun=uS;sh.vertexShader='uniform vec2 kwSun;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=kwSun.x;transformed.z+=kwSun.y;');};
 const m=new T.InstancedMesh(g,mat,cap);m.count=0;m.frustumCulled=false;m.renderOrder=1;scene.add(m);
 let n=0;const mx=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
 return {mesh:m,
  debut(){n=0;},
  ajouter(x,y,z,r){if(n>=cap)return false;p.set(x,y,z);s.set(r,1,r);mx.compose(p,q,s);m.setMatrixAt(n++,mx);return true;},
  fin(){m.count=n;m.instanceMatrix.needsUpdate=true;},
  maj(){const sp=host.sun.position,h=Math.hypot(sp.x,sp.z)||1,cot=Math.max(.35,Math.min(2.2,h/Math.max(5,sp.y)))*1.4;uS.value.set(-sp.x/h*cot,-sp.z/h*cot);},
  n:()=>n};
}
