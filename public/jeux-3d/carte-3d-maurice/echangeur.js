// L'échangeur de Saint-Jean (Quatre Bornes) : l'autoroute monte sur un talus et passe au-dessus du rond-point par deux ponts.
// Relevé (OpenStreetMap) : l'axe des deux chaussées, l'anneau (centre et rayon), la place des ponts. Vu sur des photos à 360° libres, regardées et non copiées
// (groupegds, Panoramax, CC BY-SA 4.0) : les deux passages sous l'autoroute, leurs murs de béton cannelé, les murs de blocs en escalier, le talus en herbe.
// Estimé : les hauteurs (tablier à 5,6 m, passage de 4,5 m), les longueurs des pentes, la forme des garde-corps.
import * as T from 'three';
const AXE=[[-6.83749,5.80575],[-6.84383,5.81511],[-6.84985,5.82352],[-6.85591,5.8319],[-6.86215,5.84029],[-6.86859,5.84861],[-6.87502,5.85693],[-6.88137,5.86509],[-6.88807,5.87321],[-6.8953,5.88204],[-6.90175,5.88996],[-6.90825,5.89819],[-6.91488,5.90712],[-6.92165,5.9169],[-6.92737,5.92597],[-6.93277,5.93503],[-6.93834,5.94504],[-6.94277,5.95411],[-6.94694,5.96359],[-6.95124,5.97442],[-6.95515,5.98506],[-6.95867,5.99578],[-6.96165,6.00572],[-6.96439,6.01694],[-6.9666,6.02756],[-6.9686,6.03917],[-6.97012,6.04987],[-6.97126,6.06039],[-6.97186,6.07099],[-6.97221,6.08133],[-6.97237,6.09147],[-6.972,6.10266],[-6.97124,6.11285],[-6.96993,6.12512],[-6.96836,6.13545],[-6.96625,6.14671],[-6.96392,6.15681],[-6.96145,6.1669],[-6.95853,6.17693],[-6.95535,6.18687],[-6.95133,6.19785],[-6.94728,6.20752],[-6.94289,6.21679],[-6.93845,6.22595],[-6.93398,6.23505],[-6.92889,6.245],[-6.92364,6.25485]];
export const CENTRE=[-6.9613,6.0172],RAYON=.0566;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const DEMI=12.5,PASSE=6.5,HAUT=5.6,PLAT=75,BOUT=235,EP=1.1; // mètres
const S=[0];for(let i=1;i<AXE.length;i++)S.push(S[i-1]+Math.hypot(AXE[i][0]-AXE[i-1][0],AXE[i][1]-AXE[i-1][1]));
const S0=(()=>{let m=1e9,s=0;AXE.forEach((p,i)=>{const d=Math.hypot(p[0]-CENTRE[0],p[1]-CENTRE[1]);if(d<m){m=d;s=S[i]}});return s})();
// hauteur de la chaussée (m) à l'abscisse s (m, comptée depuis le rond-point)
export const hauteurS=s=>{const a=Math.abs(s);if(a<=PLAT)return HAUT;if(a>=BOUT)return 0;const t=(BOUT-a)/(BOUT-PLAT);return HAUT*t*t*(3-2*t)};
const loin=(x,z)=>Math.abs(x-CENTRE[0])>.3||Math.abs(z-CENTRE[1])>.3;
// s (m), q (m, de côté) du point le plus proche de l'axe
export function repere(x,z){let m=1e9,s=0,q=0;for(let i=1;i<AXE.length;i++){const[ax,az]=AXE[i-1],dx=AXE[i][0]-ax,dz=AXE[i][1]-az,l=dx*dx+dz*dz,t=clamp(((x-ax)*dx+(z-az)*dz)/l,0,1),D=Math.hypot(ax+dx*t-x,az+dz*t-z);if(D<m){m=D;s=(S[i-1]+Math.sqrt(l)*t-S0)*1000;q=((x-ax)*-dz+(z-az)*dx)/Math.sqrt(l)*1000}}return{s,q:Math.sign(q)*m*1000}}
const passage=(x,z,marge=0)=>Math.abs(Math.hypot(x-CENTRE[0],z-CENTRE[1])-RAYON)*1000<PASSE+marge;
// point du repère (s, q) en mètres -> monde (km)
function point(s,q){const a=S0+s/1000;let i=1;while(i<AXE.length-1&&S[i]<a)i++;const[ax,az]=AXE[i-1],dx=AXE[i][0]-ax,dz=AXE[i][1]-az,l=Math.hypot(dx,dz),f=(a-S[i-1])/l;return[ax+dx*f-dz/l*q/1000,az+dz*f+dx/l*q/1000]}
// sous le talus : ni arbre, ni maison, ni marcheur (les deux passages restent libres)
export function emprise(x,z){if(loin(x,z))return false;const{s,q}=repere(x,z),h=hauteurS(s);return h>.3&&Math.abs(q)<DEMI+h*1.5+1.5&&!passage(x,z)}
export function arrete(x,z){if(loin(x,z))return false;const{s,q}=repere(x,z),h=hauteurS(s);return h>1&&Math.abs(q)<DEMI+(h-.6)*1.5&&!passage(x,z,-.4)}
// une chaussée de l'autoroute : on la pose à sa hauteur (Y absolu, que suivent le ruban et les voitures)
export function route(r,sol){if(r.im>3||r.t>4)return false;let dedans=0;for(let i=0;i<r.X.length;i++){if(loin(r.X[i],r.Z[i]))continue;const{s,q}=repere(r.X[i],r.Z[i]);if(Math.abs(s)>BOUT-1)continue;if(Math.abs(Math.abs(q)-6.8)>4.5)return false;dedans++}
  if(!dedans){// un long segment droit peut traverser sans sommet dans la zone
    let n=0;for(let i=1;i<r.X.length;i++){const x=(r.X[i]+r.X[i-1])/2,z=(r.Z[i]+r.Z[i-1])/2;if(loin(x,z))continue;const{s,q}=repere(x,z);if(Math.abs(s)<BOUT&&Math.abs(Math.abs(q)-6.8)<4.5)n++}if(!n)return false}
  const X=[],Z=[],Y=[],Sn=[0];for(let i=0;i<r.X.length;i++){const k=i?Math.max(1,Math.ceil((r.S[i]-r.S[i-1])/.008)):1;for(let j=1;j<=k;j++){const f=i?j/k:0,x=i?r.X[i-1]+(r.X[i]-r.X[i-1])*f:r.X[0],z=i?r.Z[i-1]+(r.Z[i]-r.Z[i-1])*f:r.Z[0],h=loin(x,z)?0:hauteurS(repere(x,z).s);if(X.length)Sn.push(Sn[Sn.length-1]+Math.max(1e-7,Math.hypot(x-X[X.length-1],z-Z[Z.length-1])));X.push(x);Z.push(z);Y.push(h>.05?sol(x,z)+h/1000:0)}}
  r.X=X;r.Z=Z;r.Y=Y;r.S=Sn;r.L=Sn[Sn.length-1];r.f&=~4;r.haut=true;return true}
// ---------- le dessin : talus, ponts, murs
export function creerEchangeur({sc,sol,air}){
  const[cx,cz]=CENTRE,G=new T.Group();G.name='echangeur';
  const P=[],C=[],I=[];let n=0;const col=new T.Color();
  const v=(x,y,z,c)=>{col.set(c);P.push(x-cx,y,z-cz);C.push(col.r,col.g,col.b);return n++};
  const quad=(a,b,c,d,co)=>{const k=[a,b,c,d].map(p=>v(p[0],p[1],p[2],co));I.push(k[0],k[1],k[2],k[0],k[2],k[3])};
  const pt=(s,q,h)=>{const[x,z]=point(s,q);return[x,sol(x,z)+h/1000,z]};
  const herbe=(a,b)=>{const u=hash(a,b);return u<.33?'#4f652c':u<.66?'#53692e':'#586e31'};
  for(let s=-BOUT;s<BOUT-.01;s+=2){const s1=Math.min(BOUT,s+2),h=hauteurS(s),h1=hauteurS(s1);if(h<.01&&h1<.01)continue;
    // le dessus, sous les deux chaussées : terre-plein et accotements
    for(const[a,b,co]of[[-DEMI,-10.6,'#8f8d86'],[-10.6,-3,'#55565a'],[-3,3,'#78866a'],[3,10.6,'#55565a'],[10.6,DEMI,'#8f8d86']])quad(pt(s,a,h),pt(s,b,h),pt(s1,b,h1),pt(s1,a,h1),co);
    for(const m of[-1,1]){const[x,z]=point((s+s1)/2,m*DEMI),sous=passage(x,z,.3);
      if(sous){quad(pt(s,m*DEMI,h-EP),pt(s1,m*DEMI,h1-EP),pt(s1,m*DEMI,h1+.02),pt(s,m*DEMI,h+.02),'#a9a69c');continue}
      // le talus en herbe
      for(let k=0;k<3;k++){const f=k/3,g=(k+1)/3,a=pt(s,m*(DEMI+h*1.5*f),h*(1-f)),b=pt(s,m*(DEMI+h*1.5*g),h*(1-g)-(k===2?.05:0)),c=pt(s1,m*(DEMI+h1*1.5*g),h1*(1-g)-(k===2?.05:0)),d=pt(s1,m*(DEMI+h1*1.5*f),h1*(1-f));
        const[mx,mz]=point((s+s1)/2,m*(DEMI+h*1.5*(f+g)/2));if(!passage(mx,mz,.2))quad(a,b,c,d,herbe(s+k,m))}}
    const[x,z]=point((s+s1)/2,0);
    if(passage(x,z,1.5)||passage(...point((s+s1)/2,9),1.5)||passage(...point((s+s1)/2,-9),1.5))for(const[a,b]of[[-DEMI,-6],[-6,0],[0,6],[6,DEMI]]){const[u,w]=point((s+s1)/2,(a+b)/2);if(passage(u,w,.5))quad(pt(s,a,h-EP),pt(s1,a,h1-EP),pt(s1,b,h1-EP),pt(s,b,h-EP),'#6f6d67')}}
  // les murs cannelés des deux passages, sur les deux bords de l'anneau, puis les murs de blocs en escalier à leurs bouts
  const blocs=[];
  for(const dr of[-PASSE,PASSE]){const R=RAYON+dr/1000,N=Math.round(2*Math.PI*R*1000/.3);let av=null;
    for(let i=0;i<=N;i++){const t=i/N*2*Math.PI,rr=R+(i%2?0:Math.sign(dr)*-.00014),x=cx+Math.cos(t)*rr,z=cz+Math.sin(t)*rr,{s,q}=repere(x,z),h=hauteurS(s),dans=h>1&&Math.abs(q)<=DEMI;
      if(dans){const y=sol(x,z),p={x,y0:y-.0003,y1:y+(h-EP*.3)/1000,z};if(av)quad([av.x,av.y0,av.z],[p.x,p.y0,p.z],[p.x,p.y1,p.z],[av.x,av.y1,av.z],i%2?'#b3ada0':'#948f84');av=p}else av=null;
      if(i%4===0&&h>1&&Math.abs(q)>DEMI&&Math.abs(q)<DEMI+h*1.5-.4){const haut=h-(Math.abs(q)-DEMI)/1.5,y=sol(x,z);for(let k=0;k*.4<haut-.2;k++){const recul=Math.sign(dr)*(k*.09+(k%2)*.05)/1000,u=cx+Math.cos(t)*(R+recul),w=cz+Math.sin(t)*(R+recul);blocs.push([u,y+(k*.4+.2)/1000,w,-t,hash(i,k)])}}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
  // chaque face garde sa propre normale : les cannelures et les arêtes se voient
  const plat=g.toNonIndexed();plat.computeVertexNormals();g.dispose();
  const M=air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'ech'),a=new T.Mesh(plat,M);a.position.set(cx,0,cz);a.receiveShadow=true;a.castShadow=true;G.add(a);
  const boite=(liste,dim,couleur,teinte)=>{if(!liste.length)return;const m=new T.InstancedMesh(new T.BoxGeometry(dim[0]/1000,dim[1]/1000,dim[2]/1000),air(new T.MeshLambertMaterial({color:couleur}),'echb'+couleur),liste.length),o=new T.Object3D(),c=new T.Color();
    liste.forEach((p,i)=>{o.position.set(p[0]-cx,p[1],p[2]-cz);o.rotation.set(0,p[3],0);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(teinte)m.setColorAt(i,c.setScalar(.82+p[4]*.3))});m.position.set(cx,0,cz);m.castShadow=true;m.receiveShadow=true;m.computeBoundingSphere();G.add(m)};
  boite(blocs,[.7,.36,1.05],0x9a9284,true);
  // garde-corps le long des deux bords, là où le talus est haut
  const po=[],li=[];for(let s=-BOUT;s<BOUT;s+=2){const h=hauteurS(s+1);if(h<1)continue;for(const m of[-1,1]){const a=pt(s,m*(DEMI-.25),hauteurS(s)),b=pt(s+2,m*(DEMI-.25),hauteurS(s+2)),an=Math.atan2(b[0]-a[0],b[2]-a[2]);po.push([a[0],a[1]+.00055,a[2],an]);for(const y of[.0011,.0007])li.push([(a[0]+b[0])/2,(a[1]+b[1])/2+y,(a[2]+b[2])/2,an])}}
  boite(po,[.09,1.1,.09],0x8d9094);boite(li,[.06,.09,2.04],0xa7abb0);
  sc.add(G);
  return{G,emprise,arrete,route:r=>route(r,sol),montrer:v=>{G.visible=v},infos:{blocs:blocs.length,sommets:n}}}
