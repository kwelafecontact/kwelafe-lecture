// Une vraie rue, relevée d'après des photos libres situées : Saint Jean Road, à Quatre Bornes (données : rues-relevees.json).
// Relevé à l'œil sur les vues redressées, bâtiment par bâtiment : nombre d'étages, couleur du mur, genre de fenêtres et de rez-de-chaussée, auvents, murs, barrières du métro.
// Les photos ne sont pas dans le jeu ; aucun nom de magasin, aucune marque, aucune fresque n'est reproduit. Les tours récentes restent des volumes simples.
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export async function creerReleve(url){const J=await(await fetch(url)).json(),{c,u,n,bat,murs,voies,station}=J,s=(x,z)=>((x-c[0])*u[0]+(z-c[1])*u[1])*1000,e=(x,z)=>((x-c[0])*n[0]+(z-c[1])*n[1])*1000,pt=(a,b)=>[c[0]+(u[0]*a+n[0]*b)/1000,c[1]+(u[1]*a+n[1]*b)/1000],S0=J.s[0],S1=J.s[1];
  const dedans=(x,z,m=0)=>{const a=s(x,z);return a>S0-m&&a<S1+m&&Math.abs(e(x,z)-axe(a))<75},axe=a=>-.0835*a-28;
  const lire=(L,a)=>{let i=1;while(i<L.length-1&&L[i][0]<a)i++;const f=(a-L[i-1][0])/(L[i][0]-L[i-1][0]);return L[i-1][1]+(L[i][1]-L[i-1][1])*f};
  // chaque bâtiment relevé se retrouve par son centre
  function trouver(x,z){for(const b of bat)if(Math.hypot(b.p[0]-x,b.p[1]-z)<.0015)return b;return null}
  function decider(b,x,z){const R=trouver(x,z);if(!R)return false;b.k=14;b.kf=R.t[0][2];if(R.h)b.h=R.h;b.mc=R.t[0][3];b.rk=0;b.re=0;b.se=0;const g=b.a[0],m=g.length/2,sg=b.S>0?1:-1,F=[],a0=axe(s(x,z)),vers=e(x,z)>a0?-1:1;const dx=x-(b.bb[0]+b.bb[2])/2000,dz=z-(b.bb[1]+b.bb[3])/2000;
    for(let i=0;i<m;i++){const j=(i+1)%m,ax=g[i*2],az=g[i*2+1],bx=g[j*2],bz=g[j*2+1],D=Math.hypot(bx-ax,bz-az);if(D<2.4)continue;const nx=(bz-az)/D*sg,nz=-(bx-ax)/D*sg,fa=(nx*n[0]+nz*n[1])*vers;if(fa<-.35)continue;const tx=(bx-ax)/D,tz=(bz-az)/D;
      // les pans coupés et les côtés ont les mêmes étages ; les sections se comptent le long de la rue
      const sa=s(dx+ax/1000,dz+az/1000),sb=s(dx+bx/1000,dz+bz/1000),T=[];for(const t of R.t){let q0=0,q1=D;if(fa>.6&&R.t.length>1){const A=clamp((t[0]-sa)/(sb-sa||1),0,1)*D,B=clamp((t[1]-sa)/(sb-sa||1),0,1)*D;q0=Math.min(A,B);q1=Math.max(A,B)}else if(R.t.length>1){const mi=(sa+sb)/2;if(!(mi>=t[0]-1&&mi<=t[1]+1))continue}if(q1-q0>1.6)T.push([q0,q1,t])}
      if(T.length)F.push({i,D,ax,az,tx,tz,nx,nz,av:0,T,cote:fa<.6})}
    b.fa=F;return true}
  const nue=r=>{let k=0;for(const i of[0,r.X.length>>1,r.X.length-1])if(dedans(r.X[i],r.Z[i],6)&&Math.abs(e(r.X[i],r.Z[i])-axe(s(r.X[i],r.Z[i])))<30&&r.im<=2)k++;return k>1};
  return{J,s,e,pt,axe,lire,dedans,decider,nue,bat,murs,voies,station,S0,S1}}
