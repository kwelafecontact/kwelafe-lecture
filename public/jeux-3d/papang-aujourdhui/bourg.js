// Les bourgs hors de Saint-Denis : relief, photo du sol, bâtiments et rues de l'IGN (outils/papang-aujourdhui/bourg.py), arbres d'après le laser.
// Façades, fenêtres, forme des toits et espèces des arbres sont imaginées. Un bourg ne se charge que quand on s'en approche.
import {octets} from './lib/octets.js';
import * as T from 'three';
import {creerFlore} from './flore.js';
// centre et demi-côté en km dans le repère de l'île (bourg.py les écrit aussi dans bourg.json)
export const BOURGS=[{id:'cilaos',nom:'Cilaos',cx:-5.47346,cz:1.02461,demi:1.2}];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)},doux=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const MURS=[0xf4efe2,0xf1e3b8,0xbfdccd,0xc4d9ec,0xf0cbb4,0xe9e9e4,0xd9e4b4,0xf6d98a];
export function creerBourgs({ren,sc,ile,petit,tablette,ville,base}){
  const {U,air,sols:SOLP}=ville.outils,aniso=Math.min(8,ren.capabilities.getMaxAnisotropy()),charge=new T.TextureLoader();
  const L=BOURGS.map(b=>({...b,X0:b.cx-b.demi,Z0:b.cz-b.demi,pret:false,attente:null}));
  const dedans=(b,x,z,m=0)=>Math.abs(x-b.cx)<b.demi-m&&Math.abs(z-b.cz)<b.demi-m;
  const en=(x,z)=>L.find(b=>b.pret&&dedans(b,x,z,.01))||null;
  // fenêtres : une travée de 3 m, un étage de 2,8 m
  const fen=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,128,128);g.fillStyle='#8d9a96';g.fillRect(0,124,128,4);g.fillStyle='#fbfbf6';g.fillRect(38,34,52,62);g.fillStyle='#33464f';g.fillRect(43,39,42,52);g.fillStyle='#8fb0bd';g.fillRect(45,41,17,22);g.fillStyle='#fbfbf6';g.fillRect(62,39,4,52);g.fillStyle='#4f8a78';g.fillRect(22,34,14,62);g.fillRect(92,34,14,62);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;return t})();
  const tole=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');for(let x=0;x<64;x++){const v=Math.round(228+26*Math.sin(x/64*Math.PI*2*8));g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,0,1,64)}g.fillStyle='rgba(60,50,45,.22)';g.fillRect(0,61,64,3);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;return t})();
  const lam=(o,cle)=>air(new T.MeshLambertMaterial(o),cle);
  // sols péi (KwFX Sols) : le même grain photographié qu'à Saint-Denis, la nature du sol devinée d'après la photo (niveau C)
  const solBourg=t=>{const m=new T.MeshLambertMaterial({map:t});if(!SOLP)return air(m,'bg-sol');m.userData.u=SOLP.uniforms;
    return air(m,'bg-sol-p',{},{tete:SOLP.glsl,couleur:'{diffuseColor.rgb=kwSolDeplie(diffuseColor.rgb,map,vMapUv,vPw);float ctS=length(pow(textureLod(map,vMapUv,1.).rgb,vec3(.4545))-pow(textureLod(map,vMapUv,3.).rgb,vec3(.4545)));diffuseColor.rgb=kwSol(diffuseColor.rgb,vPw,distance(cameraPosition,vPw),ctS);}'})};
  const mMur=lam({map:fen,vertexColors:true,side:T.DoubleSide},'bg-mur'),mToit=lam({map:tole,vertexColors:true,side:T.DoubleSide},'bg-toit'),
    mRue=lam({color:0x55585c,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4},'bg-rue');
  

  async function construire(b){
    const d=base+'bourgs/'+b.id+'/',[J,R]=await Promise.all([fetch(d+'bourg.json').then(r=>r.json()),octets(d+'relief.png')]);
    const {X0,Z0}=b,C=2*b.demi,n=J.n,brut=new Float32Array(n*n);for(let i=0;i<n*n;i++)brut[i]=(R.p[i*4]*256+R.p[i*4+1])*.05/1000;
    const laser=(x,z)=>{const u=clamp((x-X0)/C*n-.5,0,n-1.001),v=clamp((z-Z0)/C*n-.5,0,n-1.001),i=u|0,j=v|0,a=u-i,c=v-j,k=j*n+i;return(brut[k]*(1-a)+brut[k+1]*a)*(1-c)+(brut[k+n]*(1-a)+brut[k+n+1]*a)*c};
    // grille du sol (6 m), raccordée au relief de l'île sur les bords
    const G=400,N=G+1,H=new Float32Array(N*N),pas=C/G;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+i*pas,z=Z0+j*pas,bord=Math.min(i,G-i,j,G-j)*pas,w=doux((bord-.1)/.2);H[j*N+i]=ile.hMesh(x,z)*(1-w)+laser(x,z)*w+.0004}
    const sol=(x,z)=>{const u=clamp((x-X0)/pas,0,G-.001),v=clamp((z-Z0)/pas,0,G-.001),i=u|0,j=v|0,a=u-i,c=v-j,k=j*N+i;return a+c<=1?H[k]+a*(H[k+1]-H[k])+c*(H[k+N]-H[k]):H[k+N+1]+(1-a)*(H[k+N]-H[k+N+1])+(1-c)*(H[k+1]-H[k+N+1])};
    // l'île passe dessous
    {const {pos,NX,NY,WK,HK}=ile,cx=WK/(NX-1),cz=HK/(NY-1);
      for(let j=Math.ceil((Z0+.2+HK/2)/cz);j*cz-HK/2<Z0+C-.2;j++)for(let i=Math.ceil((X0+.2+WK/2)/cx);i*cx-WK/2<X0+C-.2;i++){const x=i*cx-WK/2,z=j*cz-HK/2;let m=9;for(let q=-1;q<=1;q+=.25)for(let r=-1;r<=1;r+=.25)m=Math.min(m,sol(x+q*cx,z+r*cz));pos.setY(j*NX+i,m-.012)}
      pos.needsUpdate=true}
    const groupe=new T.Group();sc.add(groupe);
    // sol en photo
    const ND=J.dalles,pt=G/ND;
    await Promise.all(Array.from({length:ND*ND},(_,k)=>new Promise((ok,non)=>{const a=k%ND,c=k/ND|0;charge.load(d+`sol_${a}_${c}.webp`,t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;t.flipY=false;
      const M=pt+1,P=new Float32Array(M*M*3),Uv=new Float32Array(M*M*2),I=[];for(let j=0;j<M;j++)for(let i=0;i<M;i++){const q=j*M+i,gi=a*pt+i,gj=c*pt+j;P.set([X0+gi*pas,H[gj*N+gi],Z0+gj*pas],q*3);Uv.set([i/pt,j/pt],q*2)}
      for(let j=0;j<pt;j++)for(let i=0;i<pt;i++){const q=j*M+i;I.push(q,q+M,q+1,q+1,q+M,q+M+1)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(Uv,2));g.setIndex(I);g.computeVertexNormals();
      const m=new T.Mesh(g,solBourg(t));m.receiveShadow=true;groupe.add(m);ok()},undefined,non)})));
    // bâtiments, et la carte des toits pour les collisions (mailles de 2 m)
    const NT=Math.round(C*500),toits=new Float32Array(NT*NT),cel=C/NT,paq=new Map(),cx=J.centre[0],cz=J.centre[1],coul=new T.Color();
    const lot=(x,z)=>{const k=((x-X0)/C*6|0)+((z-Z0)/C*6|0)*6;let o=paq.get(k);if(!o)paq.set(k,o={m:{P:[],C:[],U:[]},t:{P:[],C:[],U:[]}});return o};
    const tri=(o,c,a,b2,d2,ua=[.02,.02],ub=[.02,.02],ud=[.02,.02])=>{o.P.push(...a,...b2,...d2);for(let i=0;i<3;i++)o.C.push(c.r,c.g,c.b);o.U.push(...ua,...ub,...ud)};
    J.bat.forEach((bt,q)=>{const p=[];for(let i=0;i<bt.p.length;i+=2)p.push([cx+bt.p[i]/1000,cz+bt.p[i+1]/1000]);
      let lo=9,moy=0,x=0,z=0;for(const [a,c] of p){const h=sol(a,c);lo=Math.min(lo,h);moy+=h;x+=a;z+=c}moy/=p.length;x/=p.length;z/=p.length;
      const haut=moy+bt.h/1000,bas=lo-.0006,o=lot(x,z),mur=coul.setHex(bt.e?0xf2ecdc:MURS[(hash(q,7)*MURS.length)|0]).clone(),
        toit=new T.Color().setRGB(bt.c[0]/255,bt.c[1]/255,bt.c[2]/255,T.SRGBColorSpace).multiplyScalar(.74);
      const forme=bt.r?[0,1,2,3].map(i=>[cx+bt.r[i*2]/1000,cz+bt.r[i*2+1]/1000]):p;
      let long=0;for(let i=0;i<forme.length;i++){const a=forme[i],c=forme[(i+1)%forme.length],l=Math.hypot(c[0]-a[0],c[1]-a[1])*1000,u0=long/3,u1=(long+=l)/3,v1=(haut-bas)*1000/2.8,A=[a[0],bas,a[1]],B=[c[0],bas,c[1]],Ch=[c[0],haut,c[1]],D=[a[0],haut,a[1]];
        tri(o.m,mur,A,B,Ch,[u0,0],[u1,0],[u1,v1]);tri(o.m,mur,A,Ch,D,[u0,0],[u1,v1],[u0,v1])}
      let faite=haut;
      if(bt.r){ // deux pans, faîtage dans la longueur
        let f=forme;if(Math.hypot(f[1][0]-f[0][0],f[1][1]-f[0][1])<Math.hypot(f[2][0]-f[1][0],f[2][1]-f[1][1]))f=[f[1],f[2],f[3],f[0]];
        const [a,c,e,g]=f,court=Math.hypot(e[0]-c[0],e[1]-c[1]);faite=haut+Math.min(court*(bt.e?.6:.32),.005);
        const m1=[(a[0]+g[0])/2,faite,(a[1]+g[1])/2],m2=[(c[0]+e[0])/2,faite,(c[1]+e[1])/2],X=(a[0]+e[0])/2,Z=(a[1]+e[1])/2,k=1+.0007/Math.max(.004,court),s=v=>[X+(v[0]-X)*k,haut-.0001,Z+(v[1]-Z)*k],
          [A,C2,E2,G2]=[a,c,e,g].map(s),M1=[X+(m1[0]-X)*k,faite+.00012,Z+(m1[2]-Z)*k],M2=[X+(m2[0]-X)*k,faite+.00012,Z+(m2[2]-Z)*k];
        const U1=Math.hypot(c[0]-a[0],c[1]-a[1])*1000/1.4,u0=[0,0],u1=[U1,0],h0=[0,1.6],h1=[U1,1.6];tri(o.t,toit,A,C2,M2,u0,u1,h1);tri(o.t,toit,A,M2,M1,u0,h1,h0);tri(o.t,toit,E2,G2,M1,u1,u0,h0);tri(o.t,toit,E2,M1,M2,u1,h0,h1);
        tri(o.m,mur,[g[0],haut,g[1]],[a[0],haut,a[1]],m1);tri(o.m,mur,[c[0],haut,c[1]],[e[0],haut,e[1]],m2)}
      else for(const t of T.ShapeUtils.triangulateShape(p.map(v=>new T.Vector2(v[0]-x,v[1]-z)),[]))tri(o.t,toit,...t.map(i=>[p[i][0],haut+.0001,p[i][1]]),...t.map(i=>[(p[i][0]-x)*700,(p[i][1]-z)*700]));
      let ax=9,bx=-9,az=9,bz=-9;for(const [a,c] of p){ax=Math.min(ax,a);bx=Math.max(bx,a);az=Math.min(az,c);bz=Math.max(bz,c)}
      for(let j=Math.max(0,(az-Z0)/cel|0);j<=Math.min(NT-1,(bz-Z0)/cel|0);j++)for(let i=Math.max(0,(ax-X0)/cel|0);i<=Math.min(NT-1,(bx-X0)/cel|0);i++){const px=X0+(i+.5)*cel,pz=Z0+(j+.5)*cel;let in_=false;for(let u=0,w=p.length-1;u<p.length;w=u++)if((p[u][1]>pz)!==(p[w][1]>pz)&&px<(p[w][0]-p[u][0])*(pz-p[u][1])/(p[w][1]-p[u][1])+p[u][0])in_=!in_;if(in_)toits[j*NT+i]=Math.max(toits[j*NT+i],faite)}});
    for(const o of paq.values())for(const [s,mat] of [[o.m,mMur],[o.t,mToit]]){if(!s.P.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(s.P,3));g.setAttribute('color',new T.Float32BufferAttribute(s.C,3));g.setAttribute('uv',new T.Float32BufferAttribute(s.U,2));g.computeVertexNormals();const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;groupe.add(m)}
    // rues : ruban posé sur le sol ; noms rangés par mailles de 100 m
    const RP=[],noms=new Map();
    for(const r of J.rues){const p=[];for(let i=0;i<r.p.length;i+=2)p.push([cx+r.p[i]/1000,cz+r.p[i+1]/1000]);
      for(let s=0;s+1<p.length;s++){const [a,c]=p[s],[e,f]=p[s+1],l=Math.hypot(e-a,f-c),m=Math.max(1,Math.ceil(l/.004)),nx=-(f-c)/(l||1)*r.w/2000,nz=(e-a)/(l||1)*r.w/2000;
        for(let k=0;k<m;k++){const x0=a+(e-a)*k/m,z0=c+(f-c)*k/m,x1=a+(e-a)*(k+1)/m,z1=c+(f-c)*(k+1)/m;if(!dedans(b,x0,z0,.02)||!dedans(b,x1,z1,.02))continue;
          if(!r.t){const v=[[x0+nx,z0+nz],[x0-nx,z0-nz],[x1+nx,z1+nz],[x1-nx,z1-nz]].map(([u,w])=>[u,sol(u,w)+.00018,w]);RP.push(...v[0],...v[1],...v[2],...v[2],...v[1],...v[3])}
          if(r.n){const key=Math.round(x0*10)+','+Math.round(z0*10);(noms.get(key)||noms.set(key,[]).get(key)).push([x0,z0,r.n])}}}}
    {const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(RP,3));const nn=new Float32Array(RP.length);for(let i=1;i<nn.length;i+=3)nn[i]=1;g.setAttribute('normal',new T.BufferAttribute(nn,3));const m=new T.Mesh(g,mRue);m.receiveShadow=true;groupe.add(m)}
    // arbres et plantes basses : la flore du labo
    const FL=await creerFlore({sc:groupe,base,semis:d,petit,tablette,air,paquet:ville.outils.paquet,U,sol,X0,Z0,LX:C/8,LZ:C/8,DX:8,DZ:8,aniso});
    for(let k=0;k<64;k++){FL.loin(k);FL.jardin(k)}
    // les cimes, rangées par cases de 10 m : l'hélicoptère ne passe pas dedans et ne se pose pas dessous
    const AG=new Map();FL.cimes((x,z,h,r)=>{const R=Math.max(1.2,r)/1000;for(let i=Math.floor((x-R)*100);i<=Math.floor((x+R)*100);i++)for(let j=Math.floor((z-R)*100);j<=Math.floor((z+R)*100);j++){const k=i+','+j;let L=AG.get(k);if(!L)AG.set(k,L=[]);L.push(x,z,h,R)}});
    const cime=(x,z)=>{const L=AG.get(Math.floor(x*100)+','+Math.floor(z*100));let m=0;if(L)for(let k=0;k<L.length;k+=4)if(L[k+2]>m&&Math.hypot(x-L[k],z-L[k+1])<L[k+3])m=L[k+2];return m};
    const toit=(x,z)=>{const i=(x-X0)/cel|0,j=(z-Z0)/cel|0;return i<0||j<0||i>=NT||j>=NT?0:toits[j*NT+i]};
    const rue=(x,z,max)=>{let m=max,n2='';for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const [a,c,nm] of noms.get((Math.round(x*10)+i)+','+(Math.round(z*10)+j))||[]){const q=Math.hypot(a-x,c-z);if(q<m){m=q;n2=nm}}return n2};
    Object.assign(b,{sol,toit,cime,rue,FL,groupe,compte:{bat:J.bat.length,rues:J.rues.length},pret:true});return b}

  const preparer=id=>{const b=L.find(v=>v.id===id);return b.attente||(b.attente=construire(b).catch(e=>{console.warn('bourg',id,e);b.attente=null}))};
  // la ville du jeu répond aussi pour les bourgs
  const A={...ville};
  ville.dans=(x,z)=>A.dans(x,z)||!!en(x,z);
  ville.sol=(x,z)=>{const b=en(x,z);return b?b.sol(x,z):A.sol(x,z)};
  ville.toitEn=(x,z)=>{const b=en(x,z);return b?b.toit(x,z):A.toitEn(x,z)};
  ville.cimeArbre=(x,z)=>{const b=en(x,z);return b?b.cime(x,z):0};
  ville.bute=(x,z)=>{const b=en(x,z);return b?b.toit(x,z)>0:A.bute(x,z)};
  ville.rue=(x,z,m)=>{const b=en(x,z);return b?b.rue(x,z,m):A.rue(x,z,m)};
  ville.terreA=(x,z)=>en(x,z)?255:A.terreA(x,z);
  ville.circuler=(dt,x,z,h)=>{if(!en(x,z))A.circuler(dt,x,z,h)};
  ville.arbresProches=(x,z,h)=>{if(!en(x,z))A.arbresProches(x,z,h)};
  function maj(E,t){for(const b of L){const d=Math.hypot(E.x-b.cx,E.z-b.cz);if(!b.attente&&d<7)preparer(b.id);
      if(!b.pret)continue;b.groupe.visible=d<14;if(dedans(b,E.x,E.z)){U.uJ.value.set(E.x,E.y,E.z);U.uT.value=t;b.FL.proches(E.x,E.z,Math.max(0,E.y-b.sol(E.x,E.z)))}}}
  return{L,en,preparer,maj};
}
