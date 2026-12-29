// Terrain fin (29 déc. 2026) : là où le relief de la ville, un point tous les 6,3 m, est trop grossier pour un parvis, une nappe d'un point tous les 50 cm relevée au laser de l'IGN se pose dessus.
// Données : donnees/terrain-fin.json (outils/papang-aujourdhui/terrain_fin.py). `corriger` remet d'abord les points du relief qui l'entourent à leur vraie hauteur. ?parvis=0 le retire.
export const PARVIS=!/[?&]parvis=0/.test(location.search);
const VIDE={liste:[],corriger(){},garde:()=>false,rues(){},pieds:()=>[],sol:null,poser(){},habiller(){}};
export async function lireTerrainFin(base){
  if(!PARVIS)return VIDE;
  let L;try{const r=await fetch(base+'terrain-fin.json');if(!r.ok)return VIDE;L=await r.json()}catch(e){console.warn('terrain fin',e);return VIDE}
  const G=new Set();
  for(const q of L){q.H=new Float32Array(q.n*q.m).fill(NaN);q.h.forEach((l,j)=>{if(l)for(let i=1;i<l.length;i++)if(l[i]!=null)q.H[j*q.n+l[0]+i-1]=q.y0+l[i]*1e-6});delete q.h}
  const haut=(q,x,z)=>{const a=(x-q.x0)/q.pas,b=(z-q.z0)/q.pas,i=Math.floor(a),j=Math.floor(b);if(i<0||j<0||i>=q.n-1||j>=q.m-1)return -1;const k=j*q.n+i,A=q.H[k],D=q.H[k+1],B=q.H[k+q.n],C=q.H[k+q.n+1],u=a-i,v=b-j,h=u+v<=1?A+u*(D-A)+v*(B-A):C+(1-u)*(B-C)+(1-v)*(D-C);return h===h?h:-1};
  return{liste:L,
    corriger(FH,VX){for(const q of L)for(const [i,j,h] of q.mailles){FH[j*VX+i]=h;G.add(j*VX+i)}},
    garde:k=>G.has(k),
    pieds:(i,j)=>L.filter(q=>q.rues&&q.rues.pied&&q.dalle[0]===i&&q.dalle[1]===j).map(({rues:{pied:p}})=>{const r={sansBord:1,t:0,im:6,pos:0,f:4,g:0,w:p.w,X:p.l.map(a=>a[0]),Z:p.l.map(a=>a[1]),Y:p.l.map(()=>0),S:[0]};for(let a=1;a<r.X.length;a++)r.S[a]=r.S[a-1]+Math.hypot(r.X[a]-r.X[a-1],r.Z[a]-r.Z[a-1]);r.L=r.S[r.S.length-1];return r}),
    // la BD TOPO fait passer une rue par l'escalier : elle est retirée ; l'allée du porche est remise à sa place sur la photo aérienne (points au plus près, 25 cm)
    rues(RU){const p=(a,b,c,d)=>Math.abs(a-c)<2.5e-4&&Math.abs(b-d)<2.5e-4;for(const {rues:q} of L){if(!q)continue;
      RU.forEach((l,k)=>{for(let i=l.length;i--;){const r=l[i],n=r.X.length-1,bout=(x,z)=>p(r.X[0],r.Z[0],x,z)||p(r.X[n],r.Z[n],x,z);if(q.oter.some(o=>bout(o[0],o[1])&&bout(o[2],o[3]))){l.splice(i,1);continue}
        if(q.allees.some(o=>bout(o[0],o[1]))){r.im=Math.max(r.im,6);r.w=Math.min(r.w,.0032)}
        let t=0;for(let a=0;a<=n;a++){const m=q.points.find(m=>p(r.X[a],r.Z[a],m[0],m[1]));if(m){r.X[a]=m[2];r.Z[a]=m[3];t=1}}
        if(t){for(let a=1;a<=n;a++)r.S[a]=r.S[a-1]+Math.max(1e-7,Math.hypot(r.X[a]-r.X[a-1],r.Z[a]-r.Z[a-1]));r.L=r.S[n]}}})}},
    sol:(x,z)=>{let h=-1;for(const q of L)h=Math.max(h,haut(q,x,z));return h},
    // une nappe par dalle, enfant du sol de la dalle : même photo, même grain, mêmes ombres
    poser(T,d,{LX,LZ,DX,DZ}){for(const q of L){if(q.dalle[0]!==d.i||q.dalle[1]!==d.j)continue;
      if(!d.fin){const P=[],N=[],U=[],E=[],I=[],R=new Int32Array(q.n*q.m).fill(-1);
        for(let j=0;j<q.m;j++)for(let i=0;i<q.n;i++){const k=j*q.n+i,h=q.H[k];if(h!==h)continue;R[k]=P.length/3;const x=q.x0+i*q.pas-d.x,z=q.z0+j*q.pas-d.z,g=(a,b)=>{const y=i+a<0||j+b<0||i+a>=q.n||j+b>=q.m?NaN:q.H[k+a+b*q.n];return y===y?y:h};
          P.push(x,h,z);const nx=(g(-1,0)-g(1,0))/(2*q.pas),nz=(g(0,-1)-g(0,1))/(2*q.pas),l=Math.hypot(nx,1,nz);N.push(nx/l,1/l,nz/l);U.push(x/LX,z/LZ);E.push((d.i+x/LX)/DX,(d.j+z/LZ)/DZ)}
        for(let j=0;j<q.m-1;j++)for(let i=0;i<q.n-1;i++){const a=R[j*q.n+i],b=R[j*q.n+i+1],c=R[(j+1)*q.n+i],e=R[(j+1)*q.n+i+1];if(a<0||b<0||c<0||e<0)continue;I.push(a,c,b,c,e,b)}
        const F=new T.BufferGeometry(),f=(t,n)=>new T.BufferAttribute(new Float32Array(t),n);F.setAttribute('position',f(P,3));F.setAttribute('normal',f(N,3));F.setAttribute('aA',f(new Array(P.length/3).fill(1),1));F.userData.pr=f(U,2);F.userData.en=f(E,2);F.userData.pr.garde=F.userData.en.garde=true;F.setAttribute('uv',F.userData.en);F.setIndex(I);F.computeBoundingSphere();
        d.fin=new T.Mesh(F,d.sol.material);d.fin.receiveShadow=true;d.fin.name='terrain-fin';d.sol.add(d.fin)}
      d.fin.visible=d.pas<4}},
    habiller(d,photo,mat){if(d.fin){d.fin.geometry.setAttribute('uv',photo?d.fin.geometry.userData.pr:d.fin.geometry.userData.en);d.fin.material=mat}}};
}
