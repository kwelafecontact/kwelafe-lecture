// Les ponts qui passent au-dessus d'une route : la chaussée monte sur un talus, un tablier enjambe la rue du dessous, des murs tiennent ses deux bouts.
// Relevé (OpenStreetMap) : la place des ponts et des rues. Estimé : tablier à 5,6 m, rampes de 95 m, talus, murs et garde-corps.
// Les lignes viennent d'outils/carte-maurice/ponts_hauts.py, qui laisse tel quel un pont dont la rampe couperait une autre route.
import * as T from 'three';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)},EP=1.1;
export async function creerPontsHauts({url,sc,air,sol}){
  const J=await(await fetch(url)).json(),G=new T.Group();G.name='ponts-hauts';sc.add(G);
  // segments : bouts en km, hauteurs, demi-largeur et talus de chaque côté en mètres
  const GR=new Map(),C=.032,cle=(i,j)=>i*100000+j,LIGNES=J.lignes.map(([demi,pont,q,via])=>{const P=[];for(let i=0;i<q.length;i+=5)P.push({x:q[i]/10000,z:q[i+1]/10000,h:q[i+2]/100,g:q[i+3]/10,d:q[i+4]/10});return{demi:demi/10,pont:!!pont,via:!!via,P}});
  const PIL=J.piles.map(([x,z,h])=>({x:x/10000,z:z/10000,h:h/100}));
  for(const l of LIGNES)for(let i=1;i<l.P.length;i++){const a=l.P[i-1],b=l.P[i],s={a,b,l},m=.03;
    for(let u=Math.floor((Math.min(a.x,b.x)-m)/C);u<=Math.floor((Math.max(a.x,b.x)+m)/C);u++)for(let v=Math.floor((Math.min(a.z,b.z)-m)/C);v<=Math.floor((Math.max(a.z,b.z)+m)/C);v++){const k=cle(u,v);let L=GR.get(k);if(!L)GR.set(k,L=[]);L.push(s)}}
  // chaque segment proche, sans bouts arrondis : h (m), q (m, positif à droite), sens du segment
  function*proches(x,z){const L=GR.get(cle(Math.floor(x/C),Math.floor(z/C)));if(!L)return;for(const s of L){const{a,b}=s,dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;if(!l)continue;const t=((x-a.x)*dx+(z-a.z)*dz)/l;if(t<-.02||t>1.02)continue;const u=clamp(t,0,1),n=Math.sqrt(l);
    yield{s,t:u,h:a.h+(b.h-a.h)*u,q:((z-a.z)*dx-(x-a.x)*dz)/n*1000,cx:dx/n,cz:dz/n}}}
  const bord=p=>{const{a,b}=p.s,c=p.q<0?'g':'d';return a[c]+(b[c]-a[c])*p.t};
  function emprise(x,z){for(const p of proches(x,z)){const q=Math.abs(p.q),w=p.s.l.demi;if(p.s.l.pont||p.s.l.via){if(q<w+1&&(p.s.l.pont||p.h>.3))return true}else if(p.h>.3&&q<w+bord(p)+1.5)return true}return false}
  function arrete(x,z){for(const p of PIL)if(Math.abs(p.x-x)<.0009&&Math.abs(p.z-z)<.0009)return true;for(const p of proches(x,z)){if(p.s.l.pont||p.s.l.via||p.h<1)continue;if(Math.abs(p.q)<p.s.l.demi+Math.max(0,bord(p)-.9))return true}return false}
  // la hauteur de la chaussée qui passe en (x, z) dans le sens (cx, cz)
  function hauteur(x,z,cx,cz){let m=3.6,h=0;for(const p of proches(x,z)){if(Math.abs(p.cx*cx+p.cz*cz)<.8)continue;if(Math.abs(p.q)<m){m=Math.abs(p.q);h=p.h}}return h}
  function densifier(X,Z,f){const A=[],B=[],Y=[],S=[0];let un=false;for(let i=0;i<X.length;i++){const k=i?Math.max(1,Math.ceil(Math.hypot(X[i]-X[i-1],Z[i]-Z[i-1])/.008)):1,dx=X[i||1]-X[(i||1)-1],dz=Z[i||1]-Z[(i||1)-1],l=Math.hypot(dx,dz)||1;
      for(let j=1;j<=k;j++){const t=i?j/k:0,x=i?X[i-1]+(X[i]-X[i-1])*t:X[0],z=i?Z[i-1]+(Z[i]-Z[i-1])*t:Z[0],h=f(x,z,dx/l,dz/l);if(h>.05)un=true;if(A.length)S.push(S[S.length-1]+Math.max(1e-7,Math.hypot(x-A[A.length-1],z-B[B.length-1])));A.push(x);B.push(z);Y.push(h>.05?sol(x,z)+h/1000:0)}}
    return un?{X:A,Z:B,Y,S,L:S[S.length-1],haut:true}:null}
  // une rue qui monte vers un pont : sa hauteur est donnée en absolu (le ruban et les voitures la suivent)
  function route(r){if(r.t>4)return false;const n=densifier(r.X,r.Z,hauteur);if(!n)return false;Object.assign(r,n);return true}
  // la chaussée du tablier elle-même, absente des rues de la carte
  const TAB=new Map();for(const[im,w,se,q,ht]of J.tabliers){const X=[],Z=[];for(let i=0;i<q.length;i+=2){X.push(q[i]/10000);Z.push(q[i+1]/10000)}const k=Math.floor((X[0]+30)/5)+'_'+Math.floor((Z[0]+40)/5);let L=TAB.get(k);if(!L)TAB.set(k,L=[]);L.push({im,w:w/10000,se,X,Z,h:ht})}
  function injecter(c,dalle){for(const b of TAB.get(c.i+'_'+c.j)||[]){const r={t:b.im===1?1:0,im:b.im,f:b.se&3,w:b.w,nom:0,pos:0,...densifier(b.X,b.Z,()=>b.h)};const m=r.X.length>>1;dalle(Math.floor((r.X[m]+30)/.5),Math.floor((r.Z[m]+40)/.5)).ru.push(r)}}
  // ---------- le dessin, par carré de 1 km : talus, murs, dessous du tablier, garde-corps
  const CASES=new Map(),col=new T.Color(),carre=(x,z)=>{const k=Math.floor(x)+'_'+Math.floor(z);let c=CASES.get(k);if(!c)CASES.set(k,c={x:Math.floor(x),z:Math.floor(z),P:[],C:[],I:[],n:0,po:[],li:[]});return c};
  const quad=(c,a,b,d,e,co)=>{col.set(co);for(const p of[a,b,d,e]){c.P.push(p[0]-c.x,p[1],p[2]-c.z);c.C.push(col.r,col.g,col.b)}c.I.push(c.n,c.n+1,c.n+2,c.n,c.n+2,c.n+3);c.n+=4};
  const bouts=new Set();for(const l of LIGNES)if(!l.pont)for(const p of[l.P[0],l.P[l.P.length-1]])bouts.add(Math.round(p.x*1000)+'_'+Math.round(p.z*1000));
  for(const l of LIGNES){const P=l.P,w=l.demi,N=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],n=Math.hypot(b.x-a.x,b.z-a.z)||1;return[-(b.z-a.z)/n,(b.x-a.x)/n]});
    const pt=(i,q,h)=>{const x=P[i].x+N[i][0]*q/1000,z=P[i].z+N[i][1]*q/1000;return[x,sol(x,z)+h/1000,z]};
    for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],h=a.h,k=b.h;if(h<.05&&k<.05)continue;const c=carre(a.x,a.z),j=i-1;
      quad(c,pt(j,-w,h-.03),pt(j,w,h-.03),pt(i,w,k-.03),pt(i,-w,k-.03),'#8f8d86');
      for(const m of[-1,1]){
        if(l.pont||(l.via&&h>EP&&k>EP)){quad(c,pt(j,m*w,h-EP),pt(i,m*w,k-EP),pt(i,m*w,k+.02),pt(j,m*w,h+.02),'#a9a69c');continue}
        const e=Math.min(m<0?a.g:a.d,h*1.5),f=Math.min(m<0?b.g:b.d,k*1.5),ya=h>.01?h*(1-e/(h*1.5)):0,yb=k>.01?k*(1-f/(k*1.5)):0;
        if(e>.05||f>.05){const u=hash(a.x*90,a.z*90+m),herbe=u<.33?'#4a5f28':u<.66?'#4e642a':'#53692d';quad(c,pt(j,m*w,h),pt(j,m*(w+e),ya-.05),pt(i,m*(w+f),yb-.05),pt(i,m*w,k),herbe)}
        if(ya>.25||yb>.25)quad(c,pt(j,m*(w+e),-.3),pt(i,m*(w+f),-.3),pt(i,m*(w+f),yb),pt(j,m*(w+e),ya),i%2?'#b3ada0':'#a39e92')}
      if(l.pont||(l.via&&h>EP&&k>EP))quad(c,pt(j,-w,h-EP),pt(i,-w,k-EP),pt(i,w,k-EP),pt(j,w,h-EP),'#6f6d67');
      if(h>1&&k>1)for(const m of[-1,1]){const u=pt(j,m*(w-.25),h),v=pt(i,m*(w-.25),k),an=Math.atan2(v[0]-u[0],v[2]-u[2]),long=Math.hypot(v[0]-u[0],v[2]-u[2]);c.po.push([u[0],u[1]+.00055,u[2],an]);for(const y of[.0011,.0007])c.li.push([(u[0]+v[0])/2,(u[1]+v[1])/2+y,(u[2]+v[2])/2,an,long*1000])}}
    if(l.pont&&!l.via)for(const i of[0,P.length-1]){const p=P[i];if(!bouts.has(Math.round(p.x*1000)+'_'+Math.round(p.z*1000)))continue;const c=carre(p.x,p.z),h=p.h;
      // la culée sous le tablier, et les deux joues qui ferment le talus
      quad(c,pt(i,-w,-.3),pt(i,w,-.3),pt(i,w,h-EP+.05),pt(i,-w,h-EP+.05),'#b0aa9d');
      for(const m of[-1,1])quad(c,pt(i,m*w,-.3),pt(i,m*(w+h*.9),-.3),pt(i,m*(w+h*.15),h*.85),pt(i,m*w,h),'#9a9488')}}
  // les piliers des viaducs, avec leur chevêtre sous le tablier
  for(const p of PIL){const c=carre(p.x,p.z),y=sol(p.x,p.z),boite=(a,b,y0,y1,co)=>{const v=(i,k,h)=>[p.x+i*a/1000,y+h/1000,p.z+k*b/1000];
      for(const[i0,k0,i1,k1]of[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])quad(c,v(i0,k0,y0),v(i1,k1,y0),v(i1,k1,y1),v(i0,k0,y1),co)};
    boite(.6,.6,-.3,p.h-EP-.5,'#aaa59a');boite(1.3,1.3,p.h-EP-.5,p.h-EP+.02,'#b3ada0')}
  const M=air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'ech'),MP=air(new T.MeshLambertMaterial({color:0x8d9094}),'phpo'),ML=air(new T.MeshLambertMaterial({color:0xa7abb0}),'phli'),o=new T.Object3D();
  const gPo=new T.BoxGeometry(.00009,.0011,.00009),gLi=new T.BoxGeometry(.00006,.00009,.001);let sommets=0;
  for(const c of CASES.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(c.P,3));g.setAttribute('color',new T.Float32BufferAttribute(c.C,3));g.setIndex(c.I);const plat=g.toNonIndexed();plat.computeVertexNormals();plat.computeBoundingSphere();g.dispose();sommets+=c.n;
    const gr=new T.Group(),a=new T.Mesh(plat,M);a.position.set(c.x,0,c.z);a.receiveShadow=true;a.castShadow=true;gr.add(a);
    for(const[L,geo,mat,ligne]of[[c.po,gPo,MP,false],[c.li,gLi,ML,true]]){if(!L.length)continue;const m=new T.InstancedMesh(geo,mat,L.length);L.forEach((p,i)=>{o.position.set(p[0]-c.x,p[1],p[2]-c.z);o.rotation.set(0,p[3],0);o.scale.set(1,1,ligne?p[4]:1);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.position.set(c.x,0,c.z);m.computeBoundingSphere();gr.add(m)}
    gr.visible=false;G.add(gr);c.gr=gr}
  return{G,emprise,arrete,route,injecter,hauteur,LIGNES,J,PIL,montrer:(x,z,h,v)=>{for(const c of CASES.values())c.gr.visible=v&&h<6&&Math.hypot(c.x+.5-x,c.z+.5-z)<4.5},infos:{ponts:J.ponts.length,cases:CASES.size,sommets}}}
