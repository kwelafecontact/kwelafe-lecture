// La flore du labo des plantes, plantée dans la ville : quarante plantes de KwFX_PLANTES et KwFX_FLEURS, cuites par outils/papang-aujourdhui/flore/.
// De près, la plante en feuilles ; plus loin, ses photos prises sous huit côtés et deux hauteurs. La place des arbres est relevée, l'espèce est supposée.
import * as T from 'three';
import{tout}from'./tranches.js';
const IMAGES=new Map(),clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
export async function creerFlore({cannes=null,gabarit=null,vrai=null,cache=null,chaussee=null,sc,base,semis=base,petit,tablette,air,paquet,U,sol,X0,Z0,LX,LZ,DX,DZ,aniso}){
  let [J,G,DA,DJ]=await Promise.all([fetch(base+'flore.json').then(r=>r.json()),paquet(base+'flore.png'),paquet(semis+'arbres.png'),paquet(semis+'jardins.png')]);
  const ID=Object.keys(J.plantes),PL=ID.map(i=>({id:i,...J.plantes[i]})),NE=PL.length,[LW,LH]=J.loin;
  const PIED=PL.map(p=>p.id==='manguier'?.41:0);   // le manguier cuit commence 39 cm au-dessus de son pied : on le redescend
  const image=(u,k)=>IMAGES.get(u)||IMAGES.set(u,lire_(u,k)).get(u),lire_=async(u,k)=>{const b=await(await fetch(u)).blob();let im;try{const o={premultiplyAlpha:'none',colorSpaceConversion:'none'};im=await createImageBitmap(b,k<1?{...o,resizeWidth:Math.round(LW*k),resizeHeight:Math.round(LH*k),resizeQuality:'medium'}:o)}catch(e){im=await createImageBitmap(b)}const t=new T.Texture(im);t.flipY=false;t.premultiplyAlpha=false;t.colorSpace=T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=Math.min(4,aniso);t.needsUpdate=true;return t};
  const [tF,tL]=await Promise.all([image(base+'flore-feuilles.webp',1),image(base+'flore-loin.webp',petit||tablette?.6:1)]);
  const uR={value:petit?.028:.034},VENT='float vk=uT*1.25+kb.x*620.+kb.z*480.;float vr=sin(vk)+.45*sin(vk*2.3+1.7);';
  // ---------- de près : les vraies feuilles
  const FE={tete:'varying vec4 vC;varying float vDj;uniform float uR;\n',couleur:`
    {float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(vDj>uR-.0011*n||distance(cameraPosition,vPw)<.0014+.0012*n)discard;
    vec2 q=fwidth(vMapUv)*2048.;float a=sampledDiffuseColor.a*(1.+.28*max(0.,log2(max(q.x,q.y))));diffuseColor.a=clamp(a,0.,1.);diffuseColor.rgb=diffuse*sampledDiffuseColor.rgb*sampledDiffuseColor.rgb*1.6*vC.rgb*vC.rgb;
    #ifdef USE_INSTANCING_COLOR
    diffuseColor.rgb*=vColor.rgb;
    #endif
    }`,emis:'normal=normalize(vNormal);totalEmissiveRadiance+=diffuseColor.rgb*kLum*vC.a*(.07+.16*max(0.,-dot(normal,(viewMatrix*vec4(kSol,0.)).xyz)));'};
  // un grand arbre (plus d'une fois et demie le modèle) agrandit aussi ses feuilles tombées, qui flottaient au-dessus de la rue en contrebas : on ne les dessine pas
  const mPres=air(new T.MeshLambertMaterial({map:tF,alphaTest:.42,side:T.DoubleSide,alphaToCoverage:true}),'flo',{tete:'attribute vec4 aC;varying vec4 vC;varying float vDj;uniform float uT;uniform vec3 uJ;\n',corps:'vC=aC;{vec3 kb=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vDj=distance(kb.xz,uJ.xz);'+VENT+'float hh=position.y;if(length(instanceMatrix[1].xyz)>.0635&&position.y<.0147&&length(position.xz)>.0245)transformed=vec3(0.);transformed.x+=vr*hh*.012+aC.a*sin(uT*3.1+position.x*240.+position.z*190.)*.0006;transformed.z+=cos(vk*.83)*hh*.010;}'},FE);mPres.userData.u={uR};
  const OCT=(o,n,C,s)=>new C(G.buffer,G.byteOffset+o,n);
  function geo([o,n,oi,ni]){const P=new Int16Array(n*3),N=new Int8Array(n*3),Q=new Uint16Array(n*2),C=new Uint8Array(n*4);for(let i=0,p=o;i<n;i++,p+=20){for(let k=0;k<3;k++){P[i*3+k]=G.getInt16(p+k*2,true);N[i*3+k]=G.getInt8(p+16+k)}Q[i*2]=G.getUint16(p+8,true);Q[i*2+1]=G.getUint16(p+10,true);for(let k=0;k<4;k++)C[i*4+k]=G.getUint8(p+12+k)}const I=new Uint16Array(ni);for(let i=0;i<ni;i++)I[i]=G.getUint16(oi+i*2,true);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3,true));g.setAttribute('normal',new T.BufferAttribute(N,3,true));g.setAttribute('uv',new T.BufferAttribute(Q,2,true));g.setAttribute('aC',new T.BufferAttribute(C,4,true));g.setIndex(new T.BufferAttribute(I,1));return g}
  const KM=40*32767/32000,NA=petit?22:44,NB=petit?110:260;
  const mk=(p,n,ni)=>{const m=new T.InstancedMesh(geo(p[n]),mPres,ni);m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));sc.add(m);return m};
  for(const p of PL){p.ma=mk(p,'a',NA);p.mb=mk(p,'b',NB)}
  // ---------- de loin : deux triangles par plante
  const S1=PL.map(p=>new T.Vector4(p.xy[0]/LW,p.xy[1]/LH,p.c/LW,p.c/LH)),S2=PL.map(p=>new T.Vector4(p.s,p.h,p.r,0));
  const TETE=`attribute vec4 iP;attribute vec4 iQ;attribute vec4 iT;varying vec2 vB;varying float vFa;varying vec4 vTe;varying vec3 vNo,vBx,vBy,vBz;varying vec2 vXY;varying float vDj;uniform vec4 uS1[${NE}],uS2[${NE}];uniform float uR;uniform vec3 kSolV;\n`;
  const CORPS=ombre=>`{int e=int(iQ.x+.5);vec4 A=uS1[e],B=uS2[e];vec3 kb=(modelMatrix*vec4(iP.xyz,1.)).xyz;vDj=distance(kb.xz,uJ.xz);float ky=iP.w*.001,kx=iQ.z*.001;vec3 ce=iP.xyz+vec3(0.,B.y*.5*ky,0.);
    vec3 d=${ombre?'kSolV':'cameraPosition-(modelMatrix*vec4(ce,1.)).xyz'};float lh=max(1e-6,length(d.xz));float pi=atan(d.y,lh);float ro=step(.475+(iQ.w-.5)*.16,pi),el=mix(.10,.85,ro);vec3 dh=vec3(d.x/lh,0.,d.z/lh);
    float az=(atan(dh.x,dh.z)-iQ.y)/6.2831853*8.;az=mod(az+16.,8.);float a0=floor(az),fa=smoothstep(.28,.72,az-a0),a1=mod(a0+1.,8.);
    vec3 ri=vec3(dh.z,0.,-dh.x);vec3 up=vec3(0.,cos(el)*ky,0.)-dh*sin(el)*kx;float vis=${ombre?'step(uR-.004,vDj)':'step(uR-.007,vDj)'};${VENT}
    transformed=ce+(ri*position.x*kx+up*position.y)*B.x*vis+vec3(vr,0.,cos(vk*.83))*.010*(position.y+.5)*B.y*ky;
    vec2 q=vec2(position.x+.5,ro+.5-position.y);vMapUv=A.xy+vec2(a0+q.x,q.y)*A.zw;vB=A.xy+vec2(a1+q.x,q.y)*A.zw;vFa=fa;vTe=iT;vXY=vec2(position.x*B.x/B.z,(position.y+.0)*B.x/B.y*1.5);vBx=ri;vBy=normalize(vec3(0.,cos(el),0.)-dh*sin(el));vBz=normalize(dh*cos(el)+vec3(0.,sin(el),0.));vPw=(modelMatrix*vec4(transformed,1.)).xyz;}`;
  const uni={uS1:{value:S1},uS2:{value:S2},uR,kSolV:U.kSol};
  const mLoin=air(new T.MeshLambertMaterial({map:tL,alphaTest:.40,side:T.DoubleSide,alphaToCoverage:true}),'flol',{tete:'uniform float uT;uniform vec3 uJ;\n'+TETE,corps:CORPS(false)},{tete:'varying vec2 vB;varying float vFa;varying vec4 vTe;varying vec3 vBx,vBy,vBz;varying vec2 vXY;varying float vDj;uniform float uR;\n',couleur:`
    {float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(vDj<uR-.0011*n||distance(cameraPosition,vPw)<.0014+.0012*n)discard;
    vec4 b=texture2D(map,vB);float a=mix(sampledDiffuseColor.a,b.a,vFa);vec3 c=mix(sampledDiffuseColor.rgb*sampledDiffuseColor.a,b.rgb*b.a,vFa)/max(a,.02);vec2 q=fwidth(vMapUv)*vec2(${LW*(petit?.75:1)}.,${LH*(petit?.75:1)}.);float lo=max(0.,log2(max(q.x,q.y)));diffuseColor.a=clamp((a-.06)*(1.+.30*lo),0.,1.);diffuseColor.rgb=c*c*vTe.rgb;}`,
    emis:'{vec2 p=clamp(vXY,-1.,1.);normal=normalize((viewMatrix*vec4(vBx*p.x*.9+vBy*(p.y*.75+.12)+vBz*sqrt(max(.05,1.-dot(p,p)*.8))*.62+vec3(0.,.22,0.),0.)).xyz);totalEmissiveRadiance+=diffuseColor.rgb*kLum*.10;}'});mLoin.userData.u=uni;
  {const f=mLoin.onBeforeCompile;mLoin.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>','worldPosition.xyz+=kSolV*uS2[int(iQ.x+.5)].z*iQ.z*.0014;\n#include <shadowmap_vertex>')}}
  const mOmb=new T.MeshDepthMaterial({map:tL,alphaTest:.40,side:T.DoubleSide});mOmb.onBeforeCompile=s=>{Object.assign(s.uniforms,U,uni);s.vertexShader='uniform float uT;uniform vec3 uJ;varying vec3 vPw;\n'+TETE+s.vertexShader.replace('#include <project_vertex>',CORPS(true)+'\n#include <project_vertex>')};mOmb.customProgramCacheKey=()=>'kwville-flo-ombre';
  const QU=new T.PlaneGeometry(1,1);
  // ---------- lecture
  const AR=[],JA=[];{let p=0;for(let k=0;k<DX*DZ;k++){const n=DA.getUint32(p,true);p+=4;AR.push([p,n]);p+=n*10}p=0;for(let k=0;k<DX*DZ;k++){const n=DJ.getUint32(p,true);p+=4;JA.push([p,n]);p+=n*6}}
  if(cache||chaussee)for(const[D,T0,pas]of[[DA,AR,10],[DJ,JA,6]]){const o8=new Uint8Array(D.buffer,D.byteOffset,D.byteLength);T0.forEach((t,k)=>{const[p0,n]=t,i=k%DX,j=k/DX|0;let m=0;for(let q=0;q<n;q++){const p=p0+q*pas;const x=X0+(i+D.getUint16(p,true)/65535)*LX,z=Z0+(j+D.getUint16(p+2,true)/65535)*LZ;if(cache&&cache(x,z)||chaussee&&chaussee(x,z,.3))continue;if(m!==q)o8.copyWithin(p0+m*pas,p,p+pas);m++}t[1]=m})}
  const ix=n=>ID.indexOf(n),PALM=new Set(['cocotier','palmiste-rouge','latanier-rouge','fanjan','vacoa','bananier'].map(ix)),TJ={bananier:[.7,.35],'canne-a-sucre':[.55,.25],'latanier-rouge':[.5,.4],'frangipanier-blanc':[.45,.35],'frangipanier-rose':[.5,.4],'frangipanier-rouge':[.5,.4],bougainvillier:[.42,.5],'bougainvillier-orange':[.42,.5],'bougainvillier-blanc':[.42,.5],'fuchsia-bolivie':[.4,.35],montbretia:[1,.6],fanjan:[.5,.5],'rose-de-porcelaine':[.45,.3],'patate-durand':[.9,1.1]};
  const o={};
  // jardins relevés un par un sur les photos de rue : vrai={espece(x,z) -> identifiant ou rien, nu(x,z) -> vrai si rien n'y pousse que de relevé, plus:[[x,z,hauteur m,rayon m,identifiant]]}
  if(vrai){AR.forEach(([p0,n],k)=>{for(let q=0;q<n;q++){const p=p0+q*10,e=ID.indexOf(vrai.espece(X0+(k%DX+DA.getUint16(p,true)/65535)*LX,Z0+((k/DX|0)+DA.getUint16(p+2,true)/65535)*LZ));if(e>=0)DA.setUint8(p+9,e)}});
    {const o8=new Uint8Array(DJ.buffer,DJ.byteOffset,DJ.byteLength);JA.forEach((t,k)=>{const[p0,n]=t;let m=0;for(let q=0;q<n;q++){const p=p0+q*6;if(vrai.nu(X0+(k%DX+DJ.getUint16(p,true)/65535)*LX,Z0+((k/DX|0)+DJ.getUint16(p+2,true)/65535)*LZ))continue;if(m!==q)o8.copyWithin(p0+m*6,p,p+6);m++}t[1]=m})}
    if(vrai.ote){const o8=new Uint8Array(DA.buffer,DA.byteOffset,DA.byteLength);AR.forEach((t,k)=>{const[p0,n]=t;let m=0;for(let q=0;q<n;q++){const p=p0+q*10;if(vrai.ote(X0+(k%DX+DA.getUint16(p,true)/65535)*LX,Z0+((k/DX|0)+DA.getUint16(p+2,true)/65535)*LZ))continue;if(m!==q)o8.copyWithin(p0+m*10,p,p+10);m++}t[1]=m})} // arbres remplacés par le relevé de la rue
    const parK=new Map();for(const v of vrai.plus){const k=Math.floor((v[1]-Z0)/LZ)*DX+Math.floor((v[0]-X0)/LX);parK.set(k,[...(parK.get(k)||[]),v])}
    const lu=AR.reduce((a,t)=>a+t[1],0)+vrai.plus.length,B=new Uint8Array(lu*10),D2=new DataView(B.buffer),o8=new Uint8Array(DA.buffer,DA.byteOffset,DA.byteLength);let m=0;
    AR.forEach((t,k)=>{const d=m;B.set(o8.subarray(t[0],t[0]+t[1]*10),m*10);m+=t[1];for(const[x,z,h,r,id]of parK.get(k)||[]){const p=m++*10;D2.setUint16(p,((x-X0)/LX-k%DX)*65535,true);D2.setUint16(p+2,((z-Z0)/LZ-(k/DX|0))*65535,true);B.set([h*6,r*20,80,92,70,ID.indexOf(id)],p+4)}AR[k]=[d*10,m-d]});DA=D2}
  // les champs de canne (cannes={l,h,p,pas}, une case de 4 m, 0 = pas de canne, sinon 1 + sens des rangs en degrés ; parcelles déclarées, RPG de l'IGN) : les touffes sont posées en rangs, au chargement
  if(cannes){const {l,h,p:cp}=cannes,eC=ID.indexOf('canne-a-sucre'),rg=petit||tablette?3.6:2.8,su=petit||tablette?2.9:2.1,LXm=LX*DX*1000,LZm=LZ*DZ*1000,cx=LXm/l,cz=LZm/h,val=(x,z)=>{const i=x/cx|0,j=z/cz|0;return i<0||j<0||i>=l||j>=h?0:cp[(j*l+i)*4]};
    const par=Array.from({length:DX*DZ},()=>[]),sens=new Map();for(let q=0;q<l*h;q++){const v=cp[q*4];if(v){const b=sens.get(v)||sens.set(v,[1e9,1e9,-1e9,-1e9]).get(v),i=q%l,j=q/l|0;b[0]=Math.min(b[0],i);b[1]=Math.min(b[1],j);b[2]=Math.max(b[2],i);b[3]=Math.max(b[3],j)}}
    for(let q=0;q<l*h;q++){const v=cp[q*4];if(!v)continue;const a=(v-1)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x0=(q%l)*cx,z0=(q/l|0)*cz; // les points d'un réseau tourné qui tombent dans la case
      let u0=1e9,u1=-1e9,w0=1e9,w1=-1e9;for(const[x,z]of[[x0,z0],[x0+cx,z0],[x0,z0+cz],[x0+cx,z0+cz]]){const u=x*c+z*s,w=-x*s+z*c;u0=Math.min(u0,u);u1=Math.max(u1,u);w0=Math.min(w0,w);w1=Math.max(w1,w)}
      for(let m=Math.ceil(w0/rg);m*rg<w1;m++)for(let n=Math.ceil(u0/su);n*su<u1;n++){const jx=(hash(m,n)-.5)*.5,x=(n*su+jx)*c-m*rg*s,z=(n*su+jx)*s+m*rg*c;if(x<x0||x>=x0+cx||z<z0||z>=z0+cz)continue;const i=Math.min(DX-1,x/(LX*1000)|0),j=Math.min(DZ-1,z/(LZ*1000)|0);par[j*DX+i].push((x/(LX*1000)-i)*65535,(z/(LZ*1000)-j)*65535,80+hash(n,m+7)*175)}}
    const o8=new Uint8Array(DJ.buffer,DJ.byteOffset,DJ.byteLength),nt=JA.reduce((a,t)=>a+t[1],0)+par.reduce((a,t)=>a+t.length/3,0),B=new Uint8Array(nt*6),V=new DataView(B.buffer);let m=0;
    JA.forEach((t,k)=>{const d=m,L=par[k];B.set(o8.subarray(t[0],t[0]+t[1]*6),m*6);m+=t[1];for(let q=0;q<L.length;q+=3){const p=m++*6;V.setUint16(p,L[q],true);V.setUint16(p+2,L[q+1],true);B[p+4]=eC;B[p+5]=L[q+2]}JA[k]=[d*6,m-d];par[k]=null});DJ=V}
  function arbre(k,q){const p=AR[k][0]+q*10,i=k%DX,j=k/DX|0;o.x=X0+(i+DA.getUint16(p,true)/65535)*LX;o.z=Z0+(j+DA.getUint16(p+2,true)/65535)*LZ;const e=o.e=DA.getUint8(p+9),P=PL[e];let h=DA.getUint8(p+4)/6;if(gabarit&&h>3){const m=gabarit(o.x,o.z,sol(o.x,o.z));if(m!==null)h=Math.min(h,Math.max(1.5,m))}const r=DA.getUint8(p+5)/20,lu=(DA.getUint8(p+6)+DA.getUint8(p+7)+DA.getUint8(p+8))/3;o.ky=h/P.h;o.kx=PALM.has(e)?Math.min(o.ky,1.45):clamp(r*1.25/P.r,o.ky*.72,o.ky*1.3);o.t=clamp(lu/88,.82,1.22);return o}
  function plante(k,q){const p=JA[k][0]+q*6,i=k%DX,j=k/DX|0,t=DJ.getUint8(p+5)/255;o.x=X0+(i+DJ.getUint16(p,true)/65535)*LX;o.z=Z0+(j+DJ.getUint16(p+2,true)/65535)*LZ;const e=o.e=DJ.getUint8(p+4),[a,b]=TJ[ID[e]]||[.75,.5];o.ky=o.kx=a+b*t;o.t=.88+.24*hash(q,k);return o}
  const teinte=(a,g)=>{const j=hash(a.x*913,a.z*417);g[0]=a.t*(.90+.22*j);g[1]=a.t*(.97+.06*j);g[2]=a.t*(1.04-.16*j);return g},rot=a=>hash(a.x*991,a.z*577)*6.2832;
  const DEN=petit?.6:1;
  function* lot(k,n,lire,tard=()=>false){if(!n)return null;const P=[],Q=[],C=[],i=k%DX,j=k/DX|0,ox=X0+i*LX,oz=Z0+j*LZ,g=[0,0,0];let y0=9,y1=-9;for(let q=0;q<n;q++){if(q&&!(q&31)&&tard())yield;if(DEN<1&&hash(q,k)>DEN)continue;const a=lire(k,q),y=sol(a.x,a.z);y0=Math.min(y0,y);y1=Math.max(y1,y+a.ky*.01);P.push(a.x-ox,y-.0001-PIED[a.e]*a.ky*.001,a.z-oz,a.ky);Q.push(a.e,rot(a),a.kx,hash(q,3));teinte(a,g);C.push(g[0],g[1],g[2],1)}
    const G=new T.InstancedBufferGeometry();G.index=QU.index;G.setAttribute('position',QU.attributes.position);G.setAttribute('normal',QU.attributes.normal);G.setAttribute('uv',QU.attributes.uv);G.setAttribute('iP',new T.InstancedBufferAttribute(new Float32Array(P),4));G.setAttribute('iQ',new T.InstancedBufferAttribute(new Float32Array(Q),4));G.setAttribute('iT',new T.InstancedBufferAttribute(new Float32Array(C),4));G.instanceCount=P.length/4;G.boundingSphere=new T.Sphere(new T.Vector3(LX/2,(y0+y1)/2,LZ/2),Math.hypot(LX/2,LZ/2,(y1-y0)/2)+.03);
    const m=new T.Mesh(G,mLoin);m.customDepthMaterial=mOmb;m.position.set(ox,0,oz);m.receiveShadow=true;sc.add(m);return m}
  const loinG=(k,tard)=>lot(k,AR[k][1],arbre,tard),jardinG=(k,tard)=>lot(k,JA[k][1],plante,tard),loin=k=>tout(loinG(k)),jardin=k=>tout(jardinG(k)),ranger=m=>{if(m){sc.remove(m);const g=m.geometry;for(const n of['position','normal','uv'])g.deleteAttribute(n);g.index=null;g.dispose()}};
  // ---------- ce qui est près du joueur
  let jx=1e9,jz=1e9,jb=null;const M=new T.Matrix4(),Q4=new T.Quaternion(),AY=new T.Vector3(0,1,0),v3=new T.Vector3(),s3=new T.Vector3(),kc=new T.Color(),RM=uR.value,RAa=petit?.011:.019;
  function proches(x,z,haut){const bas=haut<RM*1.4;if(bas===jb&&(!bas||Math.hypot(x-jx,z-jz)<.0035))return;jb=bas;jx=x;jz=z;if(!bas){uR.value=0;for(const p of PL)p.ma.visible=p.mb.visible=false;return}
    const L=[],R=RM+.004,i=Math.floor((x-X0)/LX),j=Math.floor((z-Z0)/LZ);
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=DX||jj>=DZ)continue;const ox=X0+ii*LX,oz=Z0+jj*LZ;if(Math.hypot(clamp(x,ox,ox+LX)-x,clamp(z,oz,oz+LZ)-z)>R)continue;const k=jj*DX+ii,ux=(x-ox)/LX*65535,uz=(z-oz)/LZ*65535,dr=R/LX*65535,dz=R/LZ*65535;
      for(const[D,T0,pas,lire]of[[DA,AR,10,arbre],[DJ,JA,6,plante]]){const[p0,n]=T0[k];for(let q=0;q<n;q++){const p=p0+q*pas;if(Math.abs(D.getUint16(p,true)-ux)>dr||Math.abs(D.getUint16(p+2,true)-uz)>dz)continue;if(DEN<1&&hash(q,k)>DEN)continue;const t=lire(k,q),d=Math.hypot(t.x-x,t.z-z);if(d<R)L.push({...t,d})}}}
    L.sort((a,b)=>a.d-b.d);for(const p of PL)p.na=p.nb=0;let lim=RM;const g=[0,0,0];
    for(const a of L){const p=PL[a.e];let m,n;if(a.d<RAa*(.5+.5*Math.min(2.2,a.ky*p.h/4))&&p.na<NA){m=p.ma;n=p.na++}else if(p.nb<NB){m=p.mb;n=p.nb++}else{lim=Math.min(lim,a.d);break}
      Q4.setFromAxisAngle(AY,rot(a));const s=KM*.001;M.compose(v3.set(a.x,sol(a.x,a.z)-.0001-PIED[a.e]*a.ky*.001,a.z),Q4,s3.set(a.kx*s,a.ky*s,a.kx*s));m.setMatrixAt(n,M);teinte(a,g);m.setColorAt(n,kc.setRGB(g[0],g[1],g[2]))}
    uR.value=lim;for(const p of PL)for(const[m,n]of[[p.ma,p.na],[p.mb,p.nb]]){m.count=n;m.visible=n>0;if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}}
  return{arbre,haut:o=>o.ky*PL[o.e].h,loin,jardin,loinG,jardinG,ranger,proches,ID,nA:k=>AR[k][1],nJ:k=>JA[k][1],etat:()=>({pres:PL.reduce((a,p)=>a+(p.na||0),0),moyen:PL.reduce((a,p)=>a+(p.nb||0),0)})};
}
