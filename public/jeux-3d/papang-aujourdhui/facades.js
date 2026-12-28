// La rue du Maréchal Leclerc autour du Petit Marché, modelée en volume dans Blender : planches, renfoncements,
// garde-corps à barreaux, vitrines transparentes, étals, brise-soleil. Aucune photo collée : les photos Panoramax
// (Licence Ouverte 2.0) n'ont servi qu'à mesurer. Source : outils/papang-aujourdhui/quartiers/facades3d.py.
import * as T from 'three';
export async function creerFacades({sc,air,sol,donnees}){
  const D=await donnees,tete=JSON.parse(new TextDecoder().decode(new Uint8Array(D.buffer,D.byteOffset+4,D.getUint32(0,true))));let o=D.byteOffset+4+D.getUint32(0,true);
  const lire=(Type,n)=>{const v=new Type(D.buffer.slice(o,o+n*Type.BYTES_PER_ELEMENT));o+=Math.ceil(n*Type.BYTES_PER_ELEMENT/4)*4;return v};
  const peint=air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'facade',{},{emis:'totalEmissiveRadiance+=diffuseColor.rgb*.04;'});
  const verre=new T.MeshPhongMaterial({color:0x7c93a8,transparent:true,opacity:.26,shininess:140,specular:0xffffff,side:T.DoubleSide,depthWrite:false});
  const liste=[],obst=[],taches=[],zones=[],c=new T.Color();let graine=7;const hasard=()=>(graine=(graine*16807)%2147483647)/2147483647;
  const geo=(pos,idx,col)=>{const g=new T.BufferGeometry(),f=new Float32Array(pos.length);for(let i=0;i<pos.length;i++)f[i]=pos[i]/1000;g.setAttribute('position',new T.BufferAttribute(f,3));if(col)g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals();g.computeBoundingSphere();return g};
  for(const t of tete){const P=lire(Int16Array,t.n*3),C=lire(Uint8Array,t.n*3),I=lire(Uint32Array,t.ni),G=lire(Int16Array,t.g*3),J=lire(Uint32Array,t.gi);
    const lin=new Float32Array(C.length);for(let i=0;i<C.length;i+=3){c.setRGB(C[i]/255,C[i+1]/255,C[i+2]/255,T.SRGBColorSpace);lin[i]=c.r;lin[i+1]=c.g;lin[i+2]=c.b}
    const[ax,az]=t.A,[bx,bz]=t.B,dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,nx=-uz,nz=ux;
    const monde=(x,e)=>[ax+ux*x*.001+nx*(.00036+e*.001),az+uz*x*.001+nz*(.00036+e*.001)]; // x le long du mur, e vers la rue (m)
    const y=(sol(...monde(0,.6))+sol(...monde(t.largeur,.6)))/2,m=new T.Group();m.name='facade-'+t.nom;const[px,pz]=monde(0,0);m.position.set(px,y,pz);m.rotation.y=Math.atan2(-dz,dx);m.scale.setScalar(.001);
    const a=new T.Mesh(geo(P,I,lin),peint);a.castShadow=a.receiveShadow=true;m.add(a);if(t.g)m.add(new T.Mesh(geo(G,J),verre));sc.add(m);liste.push({...t,objet:m});zones.push([ax,az,ux,uz,nx,nz,l]);
    for(const[x,e,r]of t.obst){const[qx,qz]=monde(x,e);obst.push([qx,qz,r*.001])}
    // trottoir sale : taches, chewing-gums et papiers, semés devant les boutiques
    for(let i=0,n=Math.round(t.largeur*16);i<n;i++){const k=hasard(),x=hasard()*t.largeur,e=.12+hasard()*hasard()*2.4,[qx,qz]=monde(x,e);
      taches.push(k<.6?[qx,qz,.03+hasard()*.04,0x1e1c1a,.7]:k<.91?[qx,qz,.16+hasard()*.42,0x3c3428,.3]:[qx,qz,.05+hasard()*.07,0xd8d4c6,.95])}
    for(let x=.2;x<t.largeur;x+=.45){const[qx,qz]=monde(x,.14+hasard()*.12);taches.push([qx,qz,.26+hasard()*.16,0x3c3428,.3])}} // crasse au pied des murs
  { const rond=new T.CircleGeometry(1,7);rond.rotateX(-Math.PI/2);const M4=new T.Matrix4(),ox=taches[0]?taches[0][0]:0,oz=taches[0]?taches[0][1]:0;
    for(const op of[.7,.3,.95]){const L=taches.filter(q=>q[4]===op);if(!L.length)continue;
      const mat=new T.MeshLambertMaterial({transparent:true,opacity:op,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-16}),im=new T.InstancedMesh(rond,mat,L.length);
      L.forEach(([x,z,r,col],i)=>{M4.makeScale(r*.001,1,r*.001*(.5+hasard()*.7));M4.setPosition(x-ox,sol(x,z)+.00017,z-oz);im.setMatrixAt(i,M4);im.setColorAt(i,c.set(col))});
      im.position.set(ox,0,oz);im.frustumCulled=false;im.name='trottoir-taches';sc.add(im)} }
  // poteaux, pieds d'étals et abribus : on ne passe pas au travers
  const bute=(x,z)=>{for(let i=0;i<obst.length;i++){const o=obst[i];if((x-o[0])*(x-o[0])+(z-o[1])*(z-o[1])<(o[2]+.0002)**2)return true}return false};
  // devant une façade : ni muret, ni haie, ni jardin du jeu (ils cachaient les boutiques)
  const devant=(x,z)=>zones.some(([ax,az,ux,uz,nx,nz,l])=>{const s=(x-ax)*ux+(z-az)*uz,e=(x-ax)*nx+(z-az)*nz;return s>-.0005&&s<l+.0005&&e>-.0003&&e<.0035});
  return{murs:liste,bute,devant}}
