// Le papangue que l'on joue : celui du Bestiaire de La Réunion (squelette, plumes peintes, gestes faits dans Blender).
// Gestes choisis d'après le vol : plané, battements, freinage quand on reste sur place, piqué en descente rapide.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const ENVERGURE=.00165; // km : un peu plus grand que nature pour rester lisible, comme avant
export async function creerPapangue(T,sc,base='donnees/'){
  const b=atob((await (await fetch(base+'papangue.json')).json()).glb),o8=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o8[i]=b.charCodeAt(i);
  const glb=await new Response(new Blob([o8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const g=await new Promise((ok,ko)=>new GLTFLoader().parse(glb,'',ok,ko));
  // les os restent à l'origine, seul le maillage suit l'oiseau : la ville est à des kilomètres, les plumes trembleraient sinon
  const os=g.scene,peaux=[];os.updateMatrixWorld(true);
  os.traverse(x=>{if(!x.isSkinnedMesh)return;let n=x;while(n&&!/^(haut|moyen|loin)/.test(n.name))n=n.parent;if(!n||n.name.startsWith('haut'))peaux.push(x);else x.visible=false});
  const mats=new Set();for(const m of peaux){m.bindMode=T.DetachedBindMode;m.castShadow=true;m.receiveShadow=false;m.frustumCulled=false;[].concat(m.material).forEach(a=>mats.add(a))}
  // la lumière passe à travers les plumes quand on regarde à contre-jour
  for(const a of mats){if(a.map)a.map.anisotropy=8;if(a.name!=='oeil')a.color.multiplyScalar(.5); /* la ville est éclairée fort, sans compression des hautes lumières : les plumes claires blanchissaient */if(a.name==='plumes'){a.alphaTest=.5;a.transparent=false;a.side=T.DoubleSide;a.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\nreflectedLight.directDiffuse+=max(0.,dot(-normal,directionalLights[0].direction))*.55*directionalLights[0].color*diffuseColor.rgb*RECIPROCAL_PI;\n#endif')}}}
  const corps=new T.Group(),oiseau=new T.Group(),o=new T.Group();o.add(oiseau);oiseau.add(corps);sc.add(o);
  for(const m of peaux){corps.add(m);m.bindMatrix.decompose(m.position,m.quaternion,m.scale)}
  const mix=new T.AnimationMixer(os),A={},P={plane:1,battement:0,freinage:0,pique:0};
  for(const n in P){const c=g.animations.find(c=>c.name===n);A[n]=mix.clipAction(c);A[n].play();A[n].setEffectiveWeight(P[n])}
  A.battement.timeScale=A.battement.getClip().duration*3.19;A.freinage.timeScale=A.freinage.getClip().duration*3.6; // 3,19 battements par seconde, comme au Bestiaire
  const pose=()=>{os.updateMatrixWorld(true);for(const m of peaux)m.skeleton.update()};
  // à l'échelle et centré d'après le vol plané
  mix.update(0);pose();o.updateMatrixWorld(true);const boite=new T.Box3(),v=new T.Box3();for(const m of peaux){m.computeBoundingBox();boite.union(v.copy(m.boundingBox).applyMatrix4(m.matrixWorld))}
  const t=boite.getSize(new T.Vector3()),c=boite.getCenter(new T.Vector3()),ec=ENVERGURE/t.x;corps.position.copy(c).negate();oiseau.scale.setScalar(ec);
  const vers=(n,w,dt)=>{P[n]+=(w-P[n])*Math.min(1,dt*5);A[n].setEffectiveWeight(P[n])};
  return{o,anime(dt,{bat=0,pique=0,frein=0}){const f=frein,p=pique*(1-f),b=Math.min(1,bat)*(1-f)*(1-p);vers('freinage',f,dt);vers('pique',p,dt);vers('battement',b,dt);vers('plane',Math.max(0,1-f-p-b),dt);mix.update(dt);pose()},
    etat:()=>({envergure:t.x*ec,poids:{...P},triangles:peaux.reduce((s,m)=>s+m.geometry.index.count/3,0),os:peaux[0].skeleton.bones.length})};
}
