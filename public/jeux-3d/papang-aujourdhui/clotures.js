// Ce qui borde les rues : murs, grilles, haies et portails sur les vraies limites de parcelles (Parcellaire Express), voitures garées, poteaux et fils.
// La place des murs suit le cadastre ; leur matière, leur hauteur, les voitures et les poteaux sont supposés.
import * as T from 'three';
import{copie,sphere,grand}from'./tranches.js';
const T4=T.Matrix4;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const lin=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]};
export async function creerBords({vues={},cache=null,chaussee=null,maisons=null,sc,base,petit,air,paquet,sol,X0,Z0,LX,LZ,DX,DZ,bru,voiture,mMod,toitEn}){
  const [DC,DV]=await Promise.all([paquet(base+'clotures.png'),paquet(base+'garees.png')]),CL=[],VO=[];
  {let p=0;for(let k=0;k<DX*DZ;k++){const n=DC.getUint32(p,true);p+=4;CL.push([p,n]);p+=n*10}p=0;for(let k=0;k<DX*DZ;k++){const n=DV.getUint32(p,true);p+=4;VO.push([p,n]);p+=n*6}}
  for(const t of VO)t[1]=0; // aucune voiture garée : leur place était supposée, pas relevée (25 décembre 2026, demande de KWélafé)
  if(cache){const tasser=(D,T0,pas,garde)=>{const o8=new Uint8Array(D.buffer,D.byteOffset,D.byteLength);T0.forEach((t,k)=>{const[p0,n]=t;let m=0;for(let q=0;q<n;q++){const p=p0+q*pas;if(!garde(p,k))continue;if(m!==q)o8.copyWithin(p0+m*pas,p,p+pas);m++}t[1]=m})};
    tasser(DC,CL,10,(p,k)=>{const ox=X0+(k%DX)*LX,oz=Z0+(k/DX|0)*LZ;return!cache(ox+(DC.getInt16(p,true)+DC.getInt16(p+4,true))*2.5e-5,oz+(DC.getInt16(p+2,true)+DC.getInt16(p+6,true))*2.5e-5)});
    tasser(DV,VO,6,(p,k)=>!cache(X0+(k%DX+DV.getUint16(p,true)/65535)*LX,Z0+((k/DX|0)+DV.getUint16(p+2,true)/65535)*LZ))}
  // un mur ou une haie ne traverse pas une rue : on garde seulement les bouts qui sont hors de la chaussée
  let DM=DC;const MV=[],bilan={coupes:0,m:0}; // ce que les photos montrent à chaque limite (bords_photos.py), aligné sur les bouts de DM
  if(chaussee||maisons){const o8=new Uint8Array(DC.buffer,DC.byteOffset,DC.byteLength),R=[];let total=0;CL.forEach((t,k)=>{const[p0,n]=t,ox=X0+(k%DX)*LX,oz=Z0+(k/DX|0)*LZ,d=total;
      for(let q=0;q<n;q++){const p=p0+q*10,ax=DC.getInt16(p,true),az=DC.getInt16(p+2,true),bx=DC.getInt16(p+4,true),bz=DC.getInt16(p+6,true),L=Math.hypot(bx-ax,bz-az)*5e-5,K=Math.max(1,Math.ceil(L/.0004)),vu=vues[k+'_'+ax+'_'+az+'_'+bx+'_'+bz];if(vu&&vu.t==='rien')continue;let i0=-1,entier=true;const bouts=[],la=(f,m)=>!!chaussee&&chaussee(ox+(ax+(bx-ax)*f)*5e-5,oz+(az+(bz-az)*f)*5e-5,m);
        // une clôture qui arrive de travers s'arrête 50 cm avant la chaussée (l'arrière d'un car y passe dans un virage) ; un mur qui longe la rue reste entier
        let ras=0;for(let i=0;i<=K;i++)if(la(i/K,-.5))ras++;ras=ras>0&&ras<=3&&K>=5;
        for(let i=0;i<=K;i++){const f=i/K,dehors=!la(f,ras?-.5:.25);if(dehors){if(i0<0)i0=i}else entier=false;if(i0>=0&&(!dehors||i===K)){const i1=dehors?i:i-1;if((i1-i0)/K*L>.0006||entier)bouts.push([i0/K,i1/K]);i0=-1}}
        // règle 8 (gardes.js, 31 déc. 2026) : ni dans une maison, ni en double le long de sa façade
        if(maisons&&bouts.length){const wx=ox+ax*5e-5,wz=oz+az*5e-5,ux=(bx-ax)*5e-5,uz=(bz-az)*5e-5,M=maisons(wx,wz,wx+ux,wz+uz);if(M.length!==1||M[0][0]>0||M[0][1]<1){bilan.coupes++;const N=[];for(const[f,g]of bouts)for(const[a,b]of M){const i=Math.max(f,a),j=Math.min(g,b);if((j-i)*L>.0006)N.push([i,j])}for(const[f,g]of bouts)bilan.m+=(g-f)*L*1000;for(const[f,g]of N)bilan.m-=(g-f)*L*1000;bouts.length=0;bouts.push(...N);entier=false}}
        let grand_=0;for(const[f,g]of bouts)grand_=Math.max(grand_,g-f); // un seul portail par clôture : sur son plus long morceau
        for(const[f,g]of bouts){const r=o8.slice(p,p+10);if(bouts.length>1&&g-f<grand_)r[9]&=254;if(!entier){const D=new DataView(r.buffer);D.setInt16(0,Math.round(ax+(bx-ax)*f),true);D.setInt16(2,Math.round(az+(bz-az)*f),true);D.setInt16(4,Math.round(ax+(bx-ax)*g),true);D.setInt16(6,Math.round(az+(bz-az)*g),true)}MV.push(vu||null);R.push(r);total++}}
      CL[k]=[d*10,total-d]});const B=new Uint8Array(total*10);R.forEach((r,i)=>B.set(r,i*10));DM=new DataView(B.buffer)}
  const m=air(new T.MeshLambertMaterial({side:T.DoubleSide,alphaToCoverage:true}),'clo',{tete:'attribute vec3 aK;attribute vec3 aV;varying vec3 vK;varying vec3 vV;\n',corps:'vK=aK;vV=aV;'},{tete:'varying vec3 vK;varying vec3 vV;uniform sampler2D uBr;\n',couleur:`
    {float x=vV.x,y=vV.y,st=floor(vV.z+.5),px=max(fwidth(x),fwidth(y));float n=texture2D(uBr,vec2(x,y)*.37).r,g=texture2D(uBr,vec2(x,y)*.09).g,f=texture2D(uBr,vec2(x,y)*1.7).b,det=1.-smoothstep(.04,.22,px);vec3 c=vK;float a=1.;
    if(st<.5){c*=.80+.22*n+.14*(f-.5)*det;c*=mix(1.,mix(.55,1.,smoothstep(.0,.55,y+g*.35)),.75);c*=1.-.22*smoothstep(.55,.9,texture2D(uBr,vec2(x*.8,y*.05)).r)*smoothstep(.2,1.5,y);}
    else if(st<1.5){vec2 q=vec2(x/.46,y/.30);q.x+=.5*mod(floor(q.y),2.)+(n-.5)*.35;q.y+=(g-.5)*.5;vec2 i=floor(q),r=fract(q)-.5;float h=fract(sin(dot(i,vec2(12.9,78.2)))*43758.5),b=max(abs(r.x),abs(r.y));float jo=smoothstep(.40,.47,b);c=mix(vec3(.050,.050,.056)*(.65+1.1*h)*(.7+.7*f),vec3(.20,.19,.175),jo*det);c=mix(vec3(.085,.084,.084),c,.35+.65*det);}
    else if(st<2.5){vec2 q=vec2(x/.5,y/.2);q.x+=.5*mod(floor(q.y),2.);vec2 r=abs(fract(q)-.5);float jo=max(smoothstep(.475,.492,r.x),smoothstep(.44,.47,r.y));float h=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.5);c=vec3(.235,.23,.215)*(.82+.16*h+.25*(f-.5));c=mix(c,vec3(.33,.32,.30),jo*det*.7);c*=mix(.6,1.,smoothstep(0.,.4,y+g*.2));}
    else if(st<3.5){float w=.012+px*.5,b=1.-smoothstep(w*.7,w*1.3,abs(fract(x/.12+.5)-.5)*.12);float l=(1.-smoothstep(.018,.018+px,abs(y-.06)))+(1.-smoothstep(.018,.018+px,abs(y-vK.y*0.-.86)));a=clamp(max(mix(b,.30,smoothstep(.03,.10,px)),l),0.,1.);}
    else if(st<4.5){float o=.5+.5*sin(x*41.);c*=mix(.88,.66+.42*o,det)*(.86+.2*n);}
    else if(st<5.5){float h=texture2D(uBr,vec2(x,y)*.9).r*.55+texture2D(uBr,vec2(x,y)*3.1).b*.45;c=mix(vec3(.020,.040,.012),vec3(.105,.165,.045),smoothstep(.25,.75,h))*(.6+.5*smoothstep(0.,1.2,y));}
    else if(st<6.5){float r=abs(fract(x/.16)-.5);c*=mix(1.,.62+.42*smoothstep(.02,.10,.5-r),det);c*=.88+.14*n;}
    else if(st<7.5){a=clamp(.022/max(.022,px),.12,1.);}
    diffuseColor.rgb=c;diffuseColor.a=a;if(a<.03)discard;}`});m.userData.u={uBr:{value:bru}};
  const ENDUIT=['#e9e4d6','#efe3c4','#d9d6cc','#e6d3ae','#cfd6d6','#ead9cc','#c9c3b4','#e3e6e2'].map(lin),METAL=['#2f3c34','#23303d','#3c2a20','#d8d8d2','#4a4f52','#5a2620'].map(lin);
  function* murs(k,tard=()=>false){const[p0,n]=CL[k],i0=k%DX,j0=k/DX|0,ox=X0+i0*LX,oz=Z0+j0*LZ,P=[],N=[],K=[],V=[],I=[];let v=0;if(!n)return null;
    const pt=(x,y,z,nx,ny,nz,c,u,w,s)=>{P.push(x-ox,y,z-oz);N.push(nx,ny,nz);K.push(c[0],c[1],c[2]);V.push(u,w,s);return v++};
    // un pan vertical de A à B, du bas y0 au haut y1 au-dessus du sol (mètres), suivant la pente
    const pan=(ax,az,bx,bz,y0,y1,nx,nz,c,s,u0,D,pied=0)=>{const ha=sol(ax,az),hb=sol(bx,bz),q=[pt(ax,ha+(y0-pied)*.001,az,nx,0,nz,c,u0,y0-pied,s),pt(bx,hb+(y0-pied)*.001,bz,nx,0,nz,c,u0+D,y0-pied,s),pt(bx,hb+y1*.001,bz,nx,0,nz,c,u0+D,y1,s),pt(ax,ha+y1*.001,az,nx,0,nz,c,u0,y1,s)];I.push(q[0],q[1],q[2],q[0],q[2],q[3])};
    const mur=(ax,az,bx,bz,H,e,c,s,u0,cap)=>{const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz)||1e-9,D=l*1000,nx=dz/l,nz=-dx/l,w=e*.0005;pan(ax+nx*w,az+nz*w,bx+nx*w,bz+nz*w,0,H,nx,nz,c,s,u0,D,.35);pan(ax-nx*w,az-nz*w,bx-nx*w,bz-nz*w,0,H,-nx,-nz,c,s,u0,D,.35);
      const ha=sol(ax,az)+H*.001,hb=sol(bx,bz)+H*.001,o=w*(cap?1.35:1),q=[pt(ax+nx*o,ha,az+nz*o,0,1,0,cap||c,u0,1.5,0),pt(bx+nx*o,hb,bz+nz*o,0,1,0,cap||c,u0+D,1.5,0),pt(bx-nx*o,hb,bz-nz*o,0,1,0,cap||c,u0+D,1.6,0),pt(ax-nx*o,ha,az-nz*o,0,1,0,cap||c,u0,1.6,0)];I.push(q[0],q[1],q[2],q[0],q[2],q[3]);
      for(const[x,z,g]of[[ax,az,-1],[bx,bz,1]]){const h=sol(x,z),t=[pt(x+nx*w,h-.0003,z+nz*w,dx/l*g,0,dz/l*g,c,0,0,s===5?5:0),pt(x-nx*w,h-.0003,z-nz*w,dx/l*g,0,dz/l*g,c,e,0,s===5?5:0),pt(x-nx*w,h+H*.001,z-nz*w,dx/l*g,0,dz/l*g,c,e,H,s===5?5:0),pt(x+nx*w,h+H*.001,z+nz*w,dx/l*g,0,dz/l*g,c,0,H,s===5?5:0)];I.push(t[0],t[1],t[2],t[0],t[2],t[3])}};
    const cloture=(ax,az,bx,bz,sty,fl,u0)=>{const t=sty%100/100,c=ENDUIT[sty%8],me=METAL[(sty>>3)%6];
      if(fl&2){if(t<.22)return;if(t<.5)mur(ax,az,bx,bz,1.35+.3*hash(sty,2),.14,[.24,.235,.22],2,u0);else if(t<.78)mur(ax,az,bx,bz,1.5,.12,c,0,u0);else if(t<.9)mur(ax,az,bx,bz,1.5,.7,c,5,u0);else mur(ax,az,bx,bz,1.6,.04,[.42,.45,.46],4,u0);return}
      if(t<.32)mur(ax,az,bx,bz,1.45+.4*hash(sty,1),.17,c,0,u0,[.45,.44,.41]);
      else if(t<.50)mur(ax,az,bx,bz,.95+.3*hash(sty,1),.32,c,1,u0,[.30,.29,.27]);
      else if(t<.58)mur(ax,az,bx,bz,1.6,.17,c,2,u0);
      else if(t<.84){mur(ax,az,bx,bz,.65,.18,t<.70?c:[.1,.1,.1],t<.70?0:1,u0,[.42,.41,.38]);const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz),ha=sol(ax,az)+.00065,hb=sol(bx,bz)+.00065,H=.00095,nx=dz/l,nz=-dx/l,q=[pt(ax,ha,az,nx,0,nz,me,u0,0,3),pt(bx,hb,bz,nx,0,nz,me,u0+l*1000,0,3),pt(bx,hb+H,bz,nx,0,nz,me,u0+l*1000,.95,3),pt(ax,ha+H,az,nx,0,nz,me,u0,.95,3)];I.push(q[0],q[1],q[2],q[0],q[2],q[3])}
      else if(t<.91)mur(ax,az,bx,bz,1.75,.05,me,4,u0);
      else mur(ax,az,bx,bz,1.35,.8,c,5,u0)};
    // une limite lue sur une photo : sa vraie nature, sa hauteur et sa couleur
    const lue=(ax,az,bx,bz,vu,u0)=>{const H=vu.h,l=.3*vu.c[0]+.59*vu.c[1]+.11*vu.c[2],g=Math.max(1,Math.min(1.3,115/Math.max(50,l))),k3=new T.Color().setRGB(...vu.c.map(v=>Math.min(235,v*g)/255),T.SRGBColorSpace),c=[k3.r,k3.g,k3.b];
      if(vu.t==='pierre')mur(ax,az,bx,bz,H,.32,c,1,u0,[.30,.29,.27]);
      else if(vu.t==='haie')mur(ax,az,bx,bz,H,.7,c,5,u0);
      else if(vu.t==='tole')mur(ax,az,bx,bz,H,.05,c,4,u0);
      else if(vu.t==='grille'){const bas=Math.min(.3,H*.3);mur(ax,az,bx,bz,bas,.17,[.36,.35,.32],0,u0);const dx=bx-ax,dz=bz-az,l2=Math.hypot(dx,dz)||1e-9,ha=sol(ax,az)+bas*.001,hb=sol(bx,bz)+bas*.001,h=(H-bas)*.001,nx=dz/l2,nz=-dx/l2,q=[pt(ax,ha,az,nx,0,nz,c,u0,0,3),pt(bx,hb,bz,nx,0,nz,c,u0+l2*1000,0,3),pt(bx,hb+h,bz,nx,0,nz,c,u0+l2*1000,.95,3),pt(ax,ha+h,az,nx,0,nz,c,u0,.95,3)];I.push(q[0],q[1],q[2],q[0],q[2],q[3])}
      else mur(ax,az,bx,bz,H,.17,c,0,u0,[c[0]*.7,c[1]*.7,c[2]*.7])};
    for(let q=0;q<n;q++){if(tard())yield;const p=p0+q*10,ax=ox+DM.getInt16(p,true)*5e-5,az=oz+DM.getInt16(p+2,true)*5e-5,bx=ox+DM.getInt16(p+4,true)*5e-5,bz=oz+DM.getInt16(p+6,true)*5e-5,sty=DM.getUint8(p+8),fl=DM.getUint8(p+9),L=Math.hypot(bx-ax,bz-az),u0=(q%64)*6.4,vu=MV[p/10];if(vu){lue(ax,az,bx,bz,vu,u0);continue}
      if(fl&1&&L>.0028){const w=Math.min(.0032,L-.0007),a=(L-w)/2/L,b=1-a,X=f=>ax+(bx-ax)*f,Z=f=>az+(bz-az)*f,c=ENDUIT[sty%8],me=METAL[(sty>>3)%6];if(a*L>.0006){cloture(ax,az,X(a),Z(a),sty,0,u0);cloture(X(b),Z(b),bx,bz,sty,0,u0+4)}
        const e=.00016/L;for(const f of[a,b])mur(X(f-e),Z(f-e),X(f+e),Z(f+e),1.95,.34,c,0,0,[.48,.47,.44]);mur(X(a+e),Z(a+e),X(b-e),Z(b-e),1.65,.05,me,sty&1?6:4,0)}
      else cloture(ax,az,bx,bz,sty,fl,u0)}
    if(!v)return null;yield;const G=new T.BufferGeometry(),PF=yield*copie(Float32Array,P,tard);G.setAttribute('position',new T.BufferAttribute(PF,3));G.setAttribute('normal',new T.BufferAttribute(yield*copie(Int8Array,N,tard,a=>a*127),3,true));G.setAttribute('aK',new T.BufferAttribute(yield*copie(Uint8Array,K,tard,a=>Math.round(clamp(a,0,1)*255)),3,true));G.setAttribute('aV',new T.BufferAttribute(yield*copie(Float32Array,V,tard),3));G.setIndex(new T.BufferAttribute(yield*copie(grand(I,P.length/3),I,tard),1));G.boundingSphere=yield*sphere(T,PF,tard);const o=new T.Mesh(G,m);o.position.set(ox,0,oz);o.castShadow=o.receiveShadow=true;return o}
  const TE=[[.86,.86,.85],[.80,.80,.80],[.62,.63,.65],[.05,.05,.06],[.30,.32,.34],[.40,.03,.03],[.04,.10,.28],[.55,.52,.45],[.10,.22,.18]],M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),v3=new T.Vector3(),s3=new T.Vector3(1,1,1),kc=new T.Color();
  // voiture simple, pour celles qu'on voit de loin
  const LOINV=(()=>{const P=[],K=[],q=(a,b,c,d,k)=>{for(const p of[a,b,c,a,c,d]){P.push(...p.map(v=>v*.001));K.push(k,k,k)}},b=(x,y0,y1,z0,z1,t0,t1,xt,k,kt)=>{const A=[[-x,y0,z0],[x,y0,z0],[x,y0,z1],[-x,y0,z1]],B=[[-xt,y1,t0],[xt,y1,t0],[xt,y1,t1],[-xt,y1,t1]];q(A[1],A[0],B[0],B[1],k);q(A[3],A[2],B[2],B[3],k);q(A[0],A[3],B[3],B[0],k);q(A[2],A[1],B[1],B[2],k);q(B[3],B[2],B[1],B[0],kt)};b(.86,.22,.92,-2.05,2.05,-2.0,1.95,.84,.95,.95);b(.80,.92,1.44,-1.75,.95,-1.35,.35,.66,.03,.95);b(.84,.02,.24,-1.7,1.7,-1.7,1.7,.84,.02,.02);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.computeVertexNormals();return g})();
  const garee=(k,q)=>{const p=VO[k][0]+q*6;return{x:X0+(k%DX+DV.getUint16(p,true)/65535)*LX,z:Z0+((k/DX|0)+DV.getUint16(p+2,true)/65535)*LZ,a:DV.getUint8(p+4)/255*6.28319,c:DV.getUint8(p+5)}};
  function* autos(k,tard=()=>false){const n=VO[k][1];if(!n)return null;const o=new T.InstancedMesh(LOINV,mMod,n);for(let q=0;q<n;q++){if(tard())yield;const g=garee(k,q),sx=Math.sin(g.a)*.0014,cz=Math.cos(g.a)*.0014,a=sol(g.x+sx,g.z+cz),b=sol(g.x-sx,g.z-cz);E.set(-Math.atan2(a-b,.0028),g.a,0);M.compose(v3.set(g.x,(a+b)/2+.00002,g.z),Q.setFromEuler(E),s3);o.setMatrixAt(q,M);o.setColorAt(q,kc.setRGB(...TE[g.c%9]))}o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();o.userData.garee=1;o.userData.k=k;if(PA)vetir(o);return o}
  // le parc de vehicules.js : de loin, la voiture simple prend la taille et la couleur de celle qui sera montrée de près ; une voiture prise laisse sa place vide
  let PA=null;function vetir(o){const k=o.userData.k;for(let q=0;q<o.count;q++){const f=PA.quoi(k,q);o.getMatrixAt(q,M);if(!f)M.scale(s3.set(1e-6,1e-6,1e-6));else{M.scale(s3.set(f.w/1.72,f.h/1.44,f.l/4.1));o.setColorAt(q,kc.setRGB(...f.c))}o.setMatrixAt(q,M)}s3.set(1,1,1);o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}
  function equiper(p,DAL){for(const[o,q,m]of CH){o.setMatrixAt(q,m)}CH=[];GO.clear();mP.count=0;mP.visible=false;sc.remove(mP);PA=p;ax=az=1e9;for(const d of DAL)if(d.gar)vetir(d.gar)}
  const oublier=(k,q)=>{const g=GO.get(k);if(g)GO.delete(k);ax=az=1e9;CH=CH.filter(c=>c[3]!==k*4096+q)};
  // les plus proches reçoivent le modèle Blender
  const NP=petit?20:44,mP=new T.InstancedMesh(voiture,mMod,NP);mP.count=0;mP.visible=false;mP.frustumCulled=false;mP.castShadow=mP.receiveShadow=true;mP.setColorAt(0,kc.setRGB(1,1,1));sc.add(mP);let ax=1e9,az=1e9,CH=[];
  function autosProches(x,z,DAL){if(Math.hypot(x-ax,z-az)<.005)return;ax=x;az=z;const R=PA?PA.rayon:.055,L=[];for(const[o,q,m]of CH){o.setMatrixAt(q,m);o.instanceMatrix.needsUpdate=true}CH=[];
    for(const d of DAL){if(!d.gar||d.x-x>R||x-d.x-LX>R||d.z-z>R||z-d.z-LZ>R)continue;for(let q=0;q<d.gar.count;q++){const e=d.gar.instanceMatrix.array,u=e[q*16+12]-x,v=e[q*16+14]-z,D=u*u+v*v;if(D<R*R)L.push([D,d.gar,q])}}
    L.sort((a,b)=>a[0]-b[0]);L.length=Math.min(L.length,NP);if(PA){const T=[];for(const[,o,q]of L){const k=o.userData.k;if(!PA.quoi(k,q))continue;const m=new T4();o.getMatrixAt(q,m);CH.push([o,q,m,k*4096+q]);T.push([k,q]);M.makeScale(0,0,0);M.elements[12]=m.elements[12];M.elements[14]=m.elements[14];o.setMatrixAt(q,M);o.instanceMatrix.needsUpdate=true}PA.montrer(T);return}
    L.forEach(([,o,q],i)=>{const m=new T.Matrix4();o.getMatrixAt(q,m);mP.setMatrixAt(i,m);o.getColorAt(q,kc);mP.setColorAt(i,kc);CH.push([o,q,m]);M.makeScale(0,0,0);M.elements[12]=m.elements[12];M.elements[14]=m.elements[14];o.setMatrixAt(q,M);o.instanceMatrix.needsUpdate=true});mP.count=L.length;mP.visible=L.length>0;mP.instanceMatrix.needsUpdate=true;mP.instanceColor.needsUpdate=true}
  // ---------- obstacles pour le marcheur : murs sur rue (les portails s'ouvrent) et voitures garées
  const GO=new Map();function grille(k){let g=GO.get(k);if(g)return g;g=new Map();const ajoute=(x,z,o)=>{const c=Math.floor(x/.008)+','+Math.floor(z/.008);let q=g.get(c);if(!q)g.set(c,q=[]);if(!q.includes(o))q.push(o)};const i0=k%DX,j0=k/DX|0,ox=X0+i0*LX,oz=Z0+j0*LZ;
    for(let q=0;q<CL[k][1];q++){const p=CL[k][0]+q*10;if(DM.getUint8(p+9))continue;const o=[ox+DM.getInt16(p,true)*5e-5,oz+DM.getInt16(p+2,true)*5e-5,ox+DM.getInt16(p+4,true)*5e-5,oz+DM.getInt16(p+6,true)*5e-5,.00032];for(let f=0;f<=4;f++)for(const[a,b]of[[0,0],[.0005,.0005],[-.0005,-.0005]])ajoute(o[0]+(o[2]-o[0])*f/4+a,o[1]+(o[3]-o[1])*f/4+b,o)}
    for(let q=0;q<VO[k][1];q++){const f=PA&&PA.quoi(k,q);if(PA&&!f)continue;const c=garee(k,q),e=f?Math.max(.0004,(f.l/2-f.w/2)*.001):.0013,s=Math.sin(c.a)*e,t=Math.cos(c.a)*e,o=[c.x-s,c.z-t,c.x+s,c.z+t,f?f.w*.0005+.00022:.00105];for(let f=-1;f<=1;f++)for(const a of[-.0011,.0011])for(const b of[-.0011,.0011])ajoute(c.x+s*f+a,c.z+t*f+b,o)}
    if(GO.size>12)GO.delete(GO.keys().next().value);GO.set(k,g);return g}
  function bute(x,z){const i=Math.floor((x-X0)/LX),j=Math.floor((z-Z0)/LZ);if(i<0||j<0||i>=DX||j>=DZ)return false;const q=grille(j*DX+i).get(Math.floor(x/.008)+','+Math.floor(z/.008));if(!q)return false;for(const[a,b,c,d,r]of q){const u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1);if(Math.hypot(a+u*t-x,b+v*t-z)<r)return true}return false}
  // ---------- escalader un muret (31 déc. 2026, demande de KWélafé) : le mur plein et bas qui est devant soi ; la hauteur est celle que murs() dessine
  function hauteurAt(p,f,L){const vu=MV[p/10],sty=DM.getUint8(p+8),fl=DM.getUint8(p+9);if(vu)return vu.t==='pierre'?[vu.h,.32]:vu.t==='mur'||!['haie','tole','grille','rien'].includes(vu.t)?[vu.h,.17]:null;
    let s=fl;if(fl&1&&L>.0028){const a=(L-Math.min(.0032,L-.0007))/2/L;if(f>a-.00034/L&&f<1-a+.00034/L)return null;s=0}
    const t=sty%100/100;if(s&2)return t<.22?null:t<.5?[1.35+.3*hash(sty,2),.14]:t<.78?[1.5,.12]:null;
    return t<.32?[1.45+.4*hash(sty,1),.17]:t<.5?[.95+.3*hash(sty,1),.32]:null}
  function muretDevant(x,z,cap,portee=.001){const sx=Math.sin(cap),sz=Math.cos(cap),I=Math.floor((x-X0)/LX),J=Math.floor((z-Z0)/LZ);let M=null,d=portee;
    for(let j=Math.max(0,J-1);j<=Math.min(DZ-1,J+1);j++)for(let i=Math.max(0,I-1);i<=Math.min(DX-1,I+1);i++){const k=j*DX+i,[p0,n]=CL[k],ox=X0+i*LX,oz=Z0+j*LZ;
      for(let q=0;q<n;q++){const p=p0+q*10,ax=ox+DM.getInt16(p,true)*5e-5,az=oz+DM.getInt16(p+2,true)*5e-5;if(Math.abs(ax-x)>.2||Math.abs(az-z)>.2)continue;
        const ux=ox+DM.getInt16(p+4,true)*5e-5-ax,uz=oz+DM.getInt16(p+6,true)*5e-5-az,det=uz*sx-ux*sz;if(Math.abs(det)<1e-12)continue;
        const t=((z-az)*ux-(x-ax)*uz)/det,f=((z-az)*sx-(x-ax)*sz)/det;if(t<0||t>d||f<0||f>1)continue;const L=Math.hypot(ux,uz),h=hauteurAt(p,f,L);
        let nx=-uz/L,nz=ux/L,c=nx*sx+nz*sz;if(c<0){nx=-nx;nz=-nz;c=-c}if(c<.5)continue; // on arrive à peu près de face
        d=t;M={x:x+sx*t,z:z+sz*t,nx,nz,d:t,h:h?h[0]:9,e:(h?h[1]:.17)*.001}}}
    return M&&M.h<=1.55?M:null}
  // ---------- fils entre les poteaux
  function fils(L){if(!L.length)return null;const P=[],N=[],K=[],V=[],I=[];let v=0;const ox=L[0][0],oz=L[0][2];for(const[ax,ay,az,bx,by,bz]of L)for(const[h,e]of[[.0074,-.00035],[.0074,.00035],[.0066,0]]){const l=Math.hypot(bx-ax,bz-az)||1,nx=-(bz-az)/l,nz=(bx-ax)/l;for(let s=0;s<=6;s++){const f=s/6,y=ay+(by-ay)*f+h-.0009*4*f*(1-f),x=ax+(bx-ax)*f+nx*e-ox,z=az+(bz-az)*f+nz*e-oz;for(const g of[-.000012,.000012]){P.push(x,y+g,z);N.push(0,1,0);K.push(.02,.02,.022);V.push(0,0,7);v++}if(s)I.push(v-4,v-3,v-2,v-3,v-1,v-2)}}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('aK',new T.Float32BufferAttribute(K,3));G.setAttribute('aV',new T.Float32BufferAttribute(V,3));G.setIndex(I);G.computeBoundingSphere();const o=new T.Mesh(G,m);o.position.set(ox,0,oz);return o}
  const garees=k=>Array.from({length:VO[k][1]},(_,q)=>garee(k,q));
  function gare(x,z){const i=Math.floor((x-X0)/LX),j=Math.floor((z-Z0)/LZ);if(i<0||j<0||i>=DX||j>=DZ)return true;const k=j*DX+i;for(let q=0;q<VO[k][1];q++){const g=garee(k,q);if(Math.hypot(g.x-x,g.z-z)<.0022)return true}return false}
  const clot=k=>{const[p0,n]=CL[k],ox=X0+(k%DX)*LX,oz=Z0+(k/DX|0)*LZ,R=[];for(let q=0;q<n;q++){const p=p0+q*10,sty=DM.getUint8(p+8),fl=DM.getUint8(p+9);if(fl&2&&sty%100<22)continue;R.push([ox+DM.getInt16(p,true)*5e-5,oz+DM.getInt16(p+2,true)*5e-5,ox+DM.getInt16(p+4,true)*5e-5,oz+DM.getInt16(p+6,true)*5e-5])}return R};
  return{bilan,garee,clot,equiper,oublier,garees,gare,murs,autos,autosProches,bute,muretDevant,fils,nC:k=>CL[k][1],nV:k=>VO[k][1]};
}
