import * as T from './lib/kwworld-marcheur/three-kw.js';
// Roches sculptées du style « dessin peint » (12 déc. 2026) : blocs à facettes, gris-bleu sombre, mousse sur les faces du dessus.
// Posées sur les pentes raides et le long de la côte, hors rivières, forêt habitée et villages. Seulement avec ?textures=peint (?rochers=0 les coupe).
export function creerRochers({scene,W,H,KM,land,solKm,small,exclu}){
 const h1=(a,b=0)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n);};
 // géométrie d'un bloc : icosaèdre déformé, normales à plat, couleur par face (mousse si la face regarde vers le haut)
 function bloc(graine){
  const g0=new T.IcosahedronGeometry(1,1),g=g0.toNonIndexed(),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=Math.round(x*3)*7+Math.round(y*3)*13+Math.round(z*3)*29+graine;const f=.78+.42*h1(k,graine);p.setXYZ(i,x*f*(1+.22*Math.sin(y*3+graine)),y*f*.78,z*f);}
  g.computeVertexNormals();const n=g.attributes.normal,c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const up=n.getY(i),v=.8+.35*h1(i>>2,graine+3);let r=.30*v,gg=.33*v,b=.40*v;if(up>.45){const m=Math.min(1,(up-.45)*3);r=r*(1-m)+.22*m;gg=gg*(1-m)+.46*m;b=b*(1-m)+.13*m;}c[3*i]=r;c[3*i+1]=gg;c[3*i+2]=b;}
  g.setAttribute('color',new T.BufferAttribute(c,3));return g;}
 const formes=[bloc(1),bloc(2),bloc(3),bloc(4)];
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,flatShading:true});
 // placement : cases de 4 px ; pente forte, ou bord de mer, selon un tirage fixe
 const cand=[];const NMAX=small?500:1100;
 for(let py=6;py<H-6;py+=4)for(let px=6;px<W-6;px+=4){
  const e=land(px,py);if(e<3)continue;
  const dx=land(px+2,py)-land(px-2,py),dy=land(px,py+2)-land(px,py-2),pente=Math.hypot(dx,dy)/(4*KM*1000);
  const cote=e<30&&(land(px+8,py)<1||land(px-8,py)<1||land(px,py+8)<1||land(px,py-8)<1);
  let pr=0;if(pente>.55)pr=.55;else if(pente>.38)pr=.22;else if(cote)pr=.35;
  if(pr&&h1(px,py)<pr)cand.push([px+h1(py,px)*3,py+h1(px,py+1)*3,pente,cote]);}
 const pas=Math.max(1,Math.ceil(cand.length/NMAX));
 // cases de regroupement pour que chaque morceau soit masqué quand il sort de l'image
 const G=new Map();let n=0;
 for(let i=0;i<cand.length;i+=pas){const [px,py,pente,cote]=cand[i],x=(px-W/2)*KM,z=(py-H/2)*KM;
  if(exclu&&exclu(x,z))continue;
  const k=Math.floor(px/160)+','+Math.floor(py/160);if(!G.has(k))G.set(k,[]);G.get(k).push({x,z,pente,cote,i});n++;}
 const meshes=[];const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),s3=new T.Vector3();
 G.forEach(list=>{
  // une forme par morceau et par lot de 4 : on répartit les formes entre plusieurs maillages
  for(let f=0;f<formes.length;f++){
   const sel=list.filter((_,j)=>j%formes.length===f);if(!sel.length)continue;
   const im=new T.InstancedMesh(formes[f],mat,sel.length);
   sel.forEach((o,j)=>{
    const gr=(.004+.014*Math.pow(h1(o.i,5),2))*(o.pente>.55?1.5:1)*(o.cote?.8:1),y=solKm(o.x,o.z);
    e.set((h1(o.i,6)-.5)*.35,h1(o.i,7)*6.283,(h1(o.i,8)-.5)*.35);q.setFromEuler(e);
    s3.set(gr*(1+.4*h1(o.i,9)),gr*(.8+.5*h1(o.i,10)),gr*(1+.4*h1(o.i,11)));
    v.set(o.x,y-gr*.18,o.z);m4.compose(v,q,s3);im.setMatrixAt(j,m4);});
   im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere&&im.computeBoundingSphere();im.frustumCulled=true;scene.add(im);meshes.push(im);}
 });
 return {nombre:n,meshes};
}
