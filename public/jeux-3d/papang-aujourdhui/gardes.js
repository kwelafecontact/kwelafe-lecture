// Les garde-fous de Papang (31 déc. 2026, demande de KWélafé : « quand le même bug revient, il faut une règle dans le jeu, pour toutes les villes »).
// Toutes les villes sont bâties sur des relevés, et un relevé se trompe toujours aux mêmes endroits. Ces règles passent sur chaque ville
// à son ouverture, celles d'aujourd'hui et les prochaines, sans rien à régler :
//   1. une maison n'empiète jamais sur la chaussée : elle recule (4 m au plus) ; si elle ne peut pas, son coin est taillé au bord de la rue ;
//      un petit appentis posé en pleine rue est retiré ;
//   2. aucun objet sur la chaussée (mur, arbre, lampadaire, arrêt de bus, mobilier), quelle que soit la largeur de la rue ;
//   3. aucun arbre dans la mer ni dans une maison, aucun mur de clôture à l'intérieur d'une maison ;
//   5. les volumes sont solides : deux maisons ne s'emboîtent pas, la plus petite s'écarte ;
//   6. une rue n'est jamais coupée par un bâtiment : la maison basse s'écarte ou est taillée, le bâtiment haut reçoit un porche (passages.js) ;
//   4. aucune rue plus raide que ce qu'un véhicule peut monter, et aucune rue au sol qui vole ou s'enterre à plus de 6 m du terrain (chaussees.js).
// Calcul pur, sans rendu : tests/papang-gardes.test.cjs. ?gardes=0 rend le jeu d'avant. Le bilan se lit dans __pap.ville.interne.GARDES.
export const ACTIF=typeof location==='undefined'||new URLSearchParams(location.search).get('gardes')!=='0';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
import{besoin}from'./passages.js';
export const REGLES={recul:4,ecart:12,marge:.15,tolere:.3,appentis:40,vol:6,pente:.28,penteChemin:.32};

/* la courbe la plus proche de Y (m) qui ne monte jamais plus vite que M ; `tenu(i)` : points qui ne bougent pas (carrefours, relevés) */
export function pente(S,Y,M,tenu=()=>false){const n=Y.length;let raide=false;for(let i=1;i<n&&!raide;i++)if(Math.abs(Y[i]-Y[i-1])>M*(S[i]-S[i-1])+1e-6)raide=true;if(!raide)return Y;
  const F=[];for(let i=0;i<n;i++)if(tenu(i))F.push(i);let m=M;for(let k=1;k<F.length;k++){const d=S[F[k]]-S[F[k-1]];if(d>1)m=Math.max(m,Math.abs(Y[F[k]]-Y[F[k-1]])/d+1e-6)} // deux carrefours trop proches : la pente régulière entre eux
  const env=(V,q)=>{const E=Float64Array.from(V);for(let i=1;i<n;i++)E[i]=q>0?Math.min(E[i],E[i-1]+m*(S[i]-S[i-1])):Math.max(E[i],E[i-1]-m*(S[i]-S[i-1]));for(let i=n-2;i>=0;i--)E[i]=q>0?Math.min(E[i],E[i+1]+m*(S[i+1]-S[i])):Math.max(E[i],E[i+1]-m*(S[i+1]-S[i]));return E};
  const a=env(Y,1),b=env(Y,-1),H=new Float64Array(n);for(let i=0;i<n;i++)H[i]=(a[i]+b[i])/2;
  if(F.length){const T=new Set(F),hi=env(Array.from({length:n},(_,i)=>T.has(i)?Y[i]:1e9),1),lo=env(Array.from({length:n},(_,i)=>T.has(i)?Y[i]:-1e9),-1);for(let i=0;i<n;i++)H[i]=clamp(H[i],Math.min(lo[i],hi[i]),Math.max(lo[i],hi[i]))}
  return H}

/* les chaussées dessinées, rangées par cases de 10 m. BORDS : { r:{t,w}, X, Z, n } en km */
export function indexer(BORDS){const G=new Map(),cl=(x,z)=>Math.floor(x/.01)*65536+Math.floor(z/.01);
  for(const B of BORDS){if(B.r.t>4||B.r.pos)continue;const m=B.r.w/2;for(let q=1;q<B.n;q++){const a0=Math.floor((Math.min(B.X[q-1],B.X[q])-m)/.01),a1=Math.floor((Math.max(B.X[q-1],B.X[q])+m)/.01),b0=Math.floor((Math.min(B.Z[q-1],B.Z[q])-m)/.01),b1=Math.floor((Math.max(B.Z[q-1],B.Z[q])+m)/.01);
    for(let a=a0;a<=a1;a++)for(let b=b0;b<=b1;b++){const c=a*65536+b,L=G.get(c);if(L)L.push(B,q);else G.set(c,[B,q])}}}
  /* enfoncement (m) dans la chaussée la plus couverte, et la direction qui en sort le plus vite ; null au dehors */
  const O={d:0,nx:0,nz:0};
  return(x,z)=>{const L=G.get(cl(x,z));if(!L)return null;O.d=0;for(let i=0;i<L.length;i+=2){const B=L[i],q=L[i+1],ax=B.X[q-1],az=B.Z[q-1],dx=B.X[q]-ax,dz=B.Z[q]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1e-14),0,1),u=x-ax-dx*t,v=z-az-dz*t,l=Math.hypot(u,v),e=(B.r.w/2-l)*1000;
      if(e>O.d){O.d=e;if(l>1e-7){O.nx=u/l;O.nz=v/l}else{const w=Math.hypot(dx,dz)||1;O.nx=-dz/w;O.nz=dx/w}}}return O.d>0?O:null}}

const aireDe=F=>{let A=0;for(let i=0,m=F.length/2;i<m;i++){const j=(i+1)%m;A+=F[i*2]*F[j*2+1]-F[j*2]*F[i*2+1]}return A/2};
/* un nouveau contour, avec son aire et sa boîte */
function poser(b,F){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(let i=0;i<F.length;i+=2){x0=Math.min(x0,F[i]);x1=Math.max(x1,F[i]);z0=Math.min(z0,F[i+1]);z1=Math.max(z1,F[i+1])}b.a=[Float32Array.from(F)];b.S=aireDe(F);b.bb=[x0,z0,x1,z1]}
/* le plus grand des deux côtés d'une maison coupée par une rue droite ; null si la rue tourne dedans ou s'il en reste moins de 45 % */
function partager(b,t,dans,reste=1){const e=b.a[0],P=t.P,I=[];for(let i=0;i<P.length;i+=3)if(dans(e,P[i],P[i+1]))I.push(P[i],P[i+1]);let p=I.slice(0,2),q=I.slice(-2);if(Math.hypot(q[0]-p[0],q[1]-p[1])<2){p=P.slice(0,2);q=P.slice(-3,-1)}const l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<1)return null;const nx=-(q[1]-p[1])/l,nz=(q[0]-p[0])/l;
  for(let i=0;i<I.length;i+=2)if(Math.abs((I[i]-p[0])*nx+(I[i+1]-p[1])*nz)>.6)return null;let best=null,tot=0;
  for(const f of[1,-1]){const h=(x,z)=>((x-p[0])*nx+(z-p[1])*nz)*f-t.hw+.2,F=[];for(let i=0,m=e.length/2;i<m;i++){const j=(i+1)%m,ax=e[i*2],az=e[i*2+1],bx=e[j*2],bz=e[j*2+1],a=h(ax,az),c=h(bx,bz);if(a>=0)F.push(ax,az);if(a*c<0){const k=a/(a-c);F.push(ax+(bx-ax)*k,az+(bz-az)*k)}}const A=F.length>=6?aireDe(F):0;if(A*b.S>0)tot+=Math.abs(A);if(A*b.S>0&&(!best||Math.abs(A)>best[0]))best=[Math.abs(A),F]}
  return best&&best[0]>=Math.abs(b.S)*.45&&best[0]>=12&&tot-best[0]<=Math.abs(b.S)*reste?best[1]:null}

/* règle 1. BAT : bâtiments par dalle (contours en mètres dans la dalle) ; ce qui est modelé à la main (cache, absent, nu, labo) ne bouge pas */
export function ecarter({BAT,DX,X0,Z0,LX,LZ,route,traverse=new Map(),toucher=()=>{}}){const o={n:0,ecartes:0,partages:0,vus:0,recules:0,tailles:0,retires:0,restes:0,emboites:0,separes:0,max:0};if(!ACTIF)return o;const R=REGLES;
  BAT.forEach((L,k)=>{const wx=X0+(k%DX)*LX,wz=Z0+(k/DX|0)*LZ;let bouge=false;
    // points du contour, un par mètre : le plus enfoncé dans la rue
    const pire=(e,ex,ez)=>{let d=0,nx=0,nz=0,c=0;for(let i=0,m=e.length/2;i<m;i++){const j=(i+1)%m,ax=e[i*2]+ex,az=e[i*2+1]+ez,bx=e[j*2]-e[i*2],bz=e[j*2+1]-e[i*2+1],s=Math.max(1,Math.ceil(Math.hypot(bx,bz)));for(let q=0;q<s;q++){const r=route(wx+(ax+bx*q/s)/1000,wz+(az+bz*q/s)/1000);if(r){c++;if(r.d>d){d=r.d;nx=r.nx;nz=r.nz}}}}return{d,nx,nz,c}};
    const boites=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
    const dans=(e,x,z)=>{let r=false;for(let i=0,n=e.length/2,j=n-1;i<n;j=i++){const zi=e[i*2+1],zj=e[j*2+1];if((zi>z)!==(zj>z)&&x<(e[j*2]-e[i*2])*(z-zi)/(zj-zi)+e[i*2])r=!r}return r};
    const bord=(e,x,z)=>{let d=1e9;for(let i=0,n=e.length/2;i<n;i++){const j=(i+1)%n,ax=e[i*2],az=e[i*2+1],u=e[j*2]-ax,w=e[j*2+1]-az,t=clamp(((x-ax)*u+(z-az)*w)/(u*u+w*w||1),0,1);d=Math.min(d,Math.hypot(ax+u*t-x,az+w*t-z))}return d};
    // les volumes sont solides : de combien (m) un contour entre dans celui d'un voisin (sommets et milieux des murs), et le voisin le plus touché
    const heurts=(b,ex,ez)=>{const e=b.a[0],B=[b.bb[0]+ex,b.bb[1]+ez,b.bb[2]+ex,b.bb[3]+ez];let p=0,qui=null;const voir=(f,x,z,v)=>{if(dans(f,x,z)){const d=bord(f,x,z);if(d>p){p=d;qui=v}}};for(const v of L){if(v===b||v.absent||!v.a[0]||v.a[0].length<6||!boites(B,v.bb))continue;const f=v.a[0];for(let i=0,m=e.length/2;i<m;i++){const j=(i+1)%m;voir(f,e[i*2]+ex,e[i*2+1]+ez,v);voir(f,(e[i*2]+e[j*2])/2+ex,(e[i*2+1]+e[j*2+1])/2+ez,v)}for(let i=0,m=f.length/2;i<m;i++){const j=(i+1)%m;voir(e,f[i*2]-ex,f[i*2+1]-ez,v);voir(e,(f[i*2]+f[j*2])/2-ex,(f[i*2+1]+f[j*2+1])/2-ez,v)}}return{p,qui}};
    const glisser=(b,ex,ez)=>{b.gx=(b.gx||0)+ex;b.gz=(b.gz||0)+ez;for(const q of b.a)for(let i=0;i<q.length;i+=2){q[i]+=ex;q[i+1]+=ez}b.bb=[b.bb[0]+ex,b.bb[1]+ez,b.bb[2]+ex,b.bb[3]+ez];b.recule=Math.hypot(ex,ez);bouge=true};
    const retirer=b=>{b.absent=b.cache=true;b.a=[new Float32Array(0)];bouge=true};
    for(const b of L){const e=b.a[0];if(b.cache||b.absent||b.nu||!e||e.length<6)continue;o.n++;const p0=pire(e,0,0);if(p0.d<=R.tolere)continue;o.vus++;const TV=traverse.get(b);
      if(TV&&b.h>=besoin(b,TV)&&Math.abs(b.S)>=R.appentis){
        // il ne dépasse que d'un côté de la rue : un coin de trop, pas un passage. Il est taillé
        const F=TV.length===1&&b.a.length===1?partager(b,TV[0],dans,.12):null;if(F&&pire(F,0,0).d<=.6){poser(b,F);b.taille=p0.d;o.partages++;bouge=true;continue}
        o.porches=(o.porches||0)+1;continue} // assez haut : la rue passe dessous
      let ex=0,ez=0,p=p0;for(let t=0;t<5&&p.d>R.tolere;t++){ex+=p.nx*(p.d+R.marge);ez+=p.nz*(p.d+R.marge);if(Math.hypot(ex,ez)>R.recul)break;p=pire(e,ex,ez)}
      const D=Math.hypot(ex,ez);if(p.d<=R.tolere&&D<=R.recul&&heurts(b,ex,ez).p<=Math.max(.15,heurts(b,0,0).p)){glisser(b,ex,ez);o.recules++;o.max=Math.max(o.max,D);continue}
      const S=Math.abs(b.S);if(S<R.appentis&&p0.d>1.2){retirer(b);o.retires++;continue} // un appentis en pleine rue
      if(TV){ // règle 6 : une maison basse posée en travers de la rue s'écarte jusqu'à 12 m, sinon on n'en garde que le plus grand côté
        let best=null;if(S<450)for(let r=1;r<=R.ecart&&!best;r+=.5)for(let a=0;a<24;a++){const ux=Math.cos(a*Math.PI/12)*r,uz=Math.sin(a*Math.PI/12)*r;if(pire(e,ux,uz).d<=0&&heurts(b,ux,uz).p<=.15){best=[ux,uz];break}}
        if(best){glisser(b,best[0],best[1]);o.ecartes++;continue}
        const F=TV.length===1&&b.a.length===1?partager(b,TV[0],dans):null;if(F&&pire(F,0,0).d<=.6){poser(b,F);b.taille=p0.d;o.partages++;bouge=true;continue}}
      // le coin est taillé : chaque point du contour qui dépasse revient au bord de la chaussée. Les cours intérieures ne se taillent pas
      if(b.a.length===1){const N=[];for(let i=0,m=e.length/2;i<m;i++){const j=(i+1)%m,bx=e[j*2]-e[i*2],bz=e[j*2+1]-e[i*2+1],s=Math.max(1,Math.ceil(Math.hypot(bx,bz)/1.5));let av=false;const P=[];for(let q=0;q<=s;q++){const x=e[i*2]+bx*q/s,z=e[i*2+1]+bz*q/s,r=route(wx+x/1000,wz+z/1000);P.push(r&&r.d>.05?[x+r.nx*(r.d+R.marge),z+r.nz*(r.d+R.marge),1]:[x,z,0])}
          for(let q=0;q<s;q++)if(q===0||P[q][2]||P[q-1][2]||P[q+1][2])N.push(P[q][0],P[q][1])}
        // garder une forme simple et assez grande
        const F=[];for(let i=0;i<N.length;i+=2){const l=F.length;if(l&&Math.hypot(N[i]-F[l-2],N[i+1]-F[l-1])<.35)continue;F.push(N[i],N[i+1])}
        let A=0;const m=F.length/2;for(let i=0;i<m;i++){const j=(i+1)%m;A+=F[i*2]*F[j*2+1]-F[j*2]*F[i*2+1]}A/=2;const cr=(a,c,d)=>(F[c*2]-F[a*2])*(F[d*2+1]-F[a*2+1])-(F[c*2+1]-F[a*2+1])*(F[d*2]-F[a*2]);let croise=false;for(let i=0;i<m&&!croise;i++)for(let j=i+2;j<m;j++){if(i===0&&j===m-1)continue;const i1=(i+1)%m,j1=(j+1)%m;if(cr(i,i1,j)*cr(i,i1,j1)<0&&cr(j,j1,i)*cr(j,j1,i1)<0){croise=true;break}}
        if(m>=3&&m<250&&!croise&&A*b.S>0&&Math.abs(A)>S*.6&&pire(F,0,0).d<p0.d*.7){poser(b,F);b.taille=p0.d;o.tailles++;bouge=true;continue}}
      o.restes++}
    // règle 5 : deux maisons ne s'emboîtent pas. La plus petite s'écarte (3 m au plus, jamais vers la rue) ; tout entière dans la grande, elle est retirée
    for(const b of [...L].sort((p,q)=>Math.abs(p.S)-Math.abs(q.S))){const e=b.a[0];if(b.cache||b.absent||b.nu||!e||e.length<6)continue;const h=heurts(b,0,0);if(h.p<=R.tolere)continue;const v=h.qui;if(!v.cache&&!v.nu&&Math.abs(v.S)<Math.abs(b.S))continue;o.emboites++;
      let cx=0,cz=0,m=e.length/2,dd=0;for(let i=0;i<m;i++){cx+=e[i*2]/m;cz+=e[i*2+1]/m;if(dans(v.a[0],e[i*2],e[i*2+1]))dd++}if(dd>=m*.75&&Math.abs(b.S)<Math.abs(v.S)*.5){retirer(b);o.retires++;continue}
      let best=null;for(let a=0;a<16&&!(best&&best[0]<1);a++)for(let r=.4;r<=3;r+=.4){if(best&&r>=best[0])break;const ux=Math.cos(a*Math.PI/8)*r,uz=Math.sin(a*Math.PI/8)*r;if(heurts(b,ux,uz).p<=.15&&pire(e,ux,uz).d<=R.tolere){best=[r,ux,uz];break}}
      if(best){glisser(b,best[1],best[2]);o.separes++}}
    if(bouge)toucher(k)});return o}
