import * as T from './lib/kwworld-marcheur/three-kw.js';
import {PAP_DATA} from './papangue-data.js';
import {creerCoeur} from './papangue-core.js';
// Papangue (busard de Maillard, Circus maillardi) : modelé dans Blender, habillé ici en une seule pièce (un appel de dessin).
// Même interface que creerOiseauReel (oiseau.js) : bird, corps, hauteurSol… ; l'animation passe par anime(dt, {bat, pose, marche, pas}).
// Échelle : même demi-envergure que l'ancien oiseau (OI.aile cm), pour ne pas changer la caméra ni la jouabilité. 1 cm = KM_CM km.
const KM_CM=.000092;
export function creerPapangue(OI,opts={}){
 const core=creerCoeur(PAP_DATA),nv=core.nv,sc=(OI.aile*KM_CM)/.669;
 const pos=new Float32Array(nv*3),nrm=new Float32Array(nv*3);
 core.animer(0,{});core.habiller(pos,nrm,sc);
 const g=new T.BufferGeometry(),aP=new T.Float32BufferAttribute(pos,3),aN=new T.Float32BufferAttribute(nrm,3);
 if(T.DynamicDrawUsage){aP.setUsage(T.DynamicDrawUsage);aN.setUsage(T.DynamicDrawUsage);}
 g.setAttribute('position',aP);g.setAttribute('normal',aN);g.setAttribute('color',new T.Float32BufferAttribute(core.couleurs(!!opts.femelle),3));
 g.setIndex(new T.Uint16BufferAttribute(core.idx,1));
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0,side:T.DoubleSide});
 const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;
 const bird=new T.Group(),corps=new T.Group();corps.add(mesh);bird.add(corps);
 corps.userData.pailles=[];
 // anciennes poignées d'ailes : gardées vides pour que le code d'appel existant ne casse pas
 const aG=new T.Group(),aD=new T.Group();aG.userData.hand=new T.Group();aD.userData.hand=new T.Group();
 // hauteur du sol : posé, pattes dressées
 core.animer(0,{});for(let i=0;i<40;i++)core.animer(.1,{pose:1});core.habiller(pos,nrm,sc);
 let bas=0;for(let i=0;i<nv;i++)bas=Math.min(bas,pos[i*3+1]);
 const hauteurSol=-bas;
 core.animer(0,{});for(let i=0;i<40;i++)core.animer(.1,{});
 return {bird,corps,aileG:aG,aileD:aD,pose(){},pieds:[],hauteurSol,papangue:true,
  anime(dt,E){core.animer(dt,E);core.habiller(aP.array,aN.array,sc);aP.needsUpdate=true;aN.needsUpdate=true;}};
}
