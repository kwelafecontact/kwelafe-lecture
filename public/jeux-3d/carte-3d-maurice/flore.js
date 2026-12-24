// Copie de jeux/papang-aujourdhui/flore.js pour l'île Maurice : les plantes arrivent par listes {x, z, e, kx, ky, t} au lieu d'un fichier par ville.
// La flore du labo des plantes, plantée dans la ville : quarante plantes de KwFX_PLANTES et KwFX_FLEURS, cuites par outils/papang-aujourdhui/flore/.
// De près, la plante en feuilles ; plus loin, ses photos prises sous huit côtés et deux hauteurs. La place des arbres est relevée, l'espèce est supposée.
import * as T from 'three';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
export async function creerFlore({sc,petit,tablette,air,paquet,U,sol,aniso}){
  const [J,G]=await Promise.all([fetch('flore/flore.json').then(r=>r.json()),paquet('flore/flore.png')]);
  const ID=Object.keys(J.plantes),PL=ID.map(i=>({id:i,...J.plantes[i]})),NE=PL.length,[LW,LH]=J.loin;
  const image=async(u,k)=>{const b=await(await fetch(u)).blob();let im;try{const o={premultiplyAlpha:'none',colorSpaceConversion:'none'};im=await createImageBitmap(b,k<1?{...o,resizeWidth:Math.round(LW*k),resizeHeight:Math.round(LH*k),resizeQuality:'medium'}:o)}catch(e){im=await createImageBitmap(b)}const t=new T.Texture(im);t.flipY=false;t.premultiplyAlpha=false;t.colorSpace=T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=Math.min(4,aniso);t.needsUpdate=true;return t};
  const [tF,tL]=await Promise.all([image('flore/flore-feuilles.webp',1),image('flore/flore-loin.webp',petit?.75:1)]);
  const uR={value:petit?.028:.034},VENT='float vk=uT*1.25+kb.x*620.+kb.z*480.;float vr=sin(vk)+.45*sin(vk*2.3+1.7);';
  // ---------- de près : les vraies feuilles
  const FE={tete:'varying vec4 vC;varying float vDj;uniform float uR;uniform vec3 kSol;\n',couleur:`
    {float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(vDj>uR-.0011*n||distance(cameraPosition,vPw)<.0014+.0012*n)discard;
    vec2 q=fwidth(vMapUv)*2048.;float a=sampledDiffuseColor.a*(1.+.28*max(0.,log2(max(q.x,q.y))));diffuseColor.a=clamp(a,0.,1.);diffuseColor.rgb=diffuse*sampledDiffuseColor.rgb*sampledDiffuseColor.rgb*1.6*vC.rgb*vC.rgb;
    #ifdef USE_INSTANCING_COLOR
    diffuseColor.rgb*=vColor.rgb;
    #endif
    }`,emis:'normal=normalize(vNormal);totalEmissiveRadiance+=diffuseColor.rgb*kLum*vC.a*(.07+.16*max(0.,-dot(normal,(viewMatrix*vec4(kSol,0.)).xyz)));'};
  const mPres=air(new T.MeshLambertMaterial({map:tF,alphaTest:.42,side:T.DoubleSide,alphaToCoverage:true}),'flo',{tete:'attribute vec4 aC;varying vec4 vC;varying float vDj;uniform float uT;uniform vec3 uJ;\n',corps:'vC=aC;{vec3 kb=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vDj=distance(kb.xz,uJ.xz);'+VENT+'float hh=position.y;transformed.x+=vr*hh*.012+aC.a*sin(uT*3.1+position.x*240.+position.z*190.)*.0006;transformed.z+=cos(vk*.83)*hh*.010;}'},FE);mPres.userData.u={uR};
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
  const mLoin=air(new T.MeshLambertMaterial({map:tL,alphaTest:.40,side:T.DoubleSide,alphaToCoverage:true}),'flol',{tete:'uniform float uT;uniform vec3 uJ;\n'+TETE,corps:CORPS(false)},{tete:'varying vec2 vB;varying float vFa;varying vec4 vTe;varying vec3 vBx,vBy,vBz;varying vec2 vXY;varying float vDj;uniform float uR;uniform vec3 kSol;\n',couleur:`
    {float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(vDj<uR-.0011*n||distance(cameraPosition,vPw)<.0014+.0012*n)discard;
    vec4 b=texture2D(map,vB);float a=mix(sampledDiffuseColor.a,b.a,vFa);vec3 c=mix(sampledDiffuseColor.rgb*sampledDiffuseColor.a,b.rgb*b.a,vFa)/max(a,.02);vec2 q=fwidth(vMapUv)*vec2(${LW*(petit?.75:1)}.,${LH*(petit?.75:1)}.);float lo=max(0.,log2(max(q.x,q.y)));diffuseColor.a=clamp((a-.06)*(1.+.30*lo),0.,1.);diffuseColor.rgb=c*c*vTe.rgb;}`,
    emis:'{vec2 p=clamp(vXY,-1.,1.);normal=normalize((viewMatrix*vec4(vBx*p.x*.9+vBy*(p.y*.75+.12)+vBz*sqrt(max(.05,1.-dot(p,p)*.8))*.62+vec3(0.,.22,0.),0.)).xyz);totalEmissiveRadiance+=diffuseColor.rgb*kLum*.10;}'});mLoin.userData.u=uni;
  {const f=mLoin.onBeforeCompile;mLoin.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>','#ifdef USE_SHADOWMAP\nworldPosition.xyz+=kSolV*uS2[int(iQ.x+.5)].z*iQ.z*.0014;\n#endif\n#include <shadowmap_vertex>')}}
  const mOmb=new T.MeshDepthMaterial({map:tL,alphaTest:.40,side:T.DoubleSide});mOmb.onBeforeCompile=s=>{Object.assign(s.uniforms,U,uni);s.vertexShader='uniform float uT;uniform vec3 uJ;varying vec3 vPw;\n'+TETE+s.vertexShader.replace('#include <project_vertex>',CORPS(true)+'\n#include <project_vertex>')};mOmb.customProgramCacheKey=()=>'kwville-flo-ombre';
  const QU=new T.PlaneGeometry(1,1);
  const PALM=new Set(['cocotier','palmiste-rouge','latanier-rouge','fanjan','vacoa','bananier'].map(n=>ID.indexOf(n)));
  const teinte=(a,g)=>{const j=hash(a.x*913,a.z*417);g[0]=a.t*(.90+.22*j);g[1]=a.t*(.97+.06*j);g[2]=a.t*(1.04-.16*j);return g},rot=a=>hash(a.x*991,a.z*577)*6.2832;
  const DEN=petit?.6:1;
  function lot(L,ox,oz,cote){if(!L.length)return null;const P=[],Q=[],C=[],g=[0,0,0];let y0=9,y1=-9;L.forEach((a,q)=>{if(DEN<1&&hash(a.x*77,a.z*91)>DEN)return;const y=sol(a.x,a.z);y0=Math.min(y0,y);y1=Math.max(y1,y+a.ky*.01);P.push(a.x-ox,y-.0001,a.z-oz,a.ky);Q.push(a.e,rot(a),a.kx,hash(q,3));teinte(a,g);C.push(g[0],g[1],g[2],1)});if(!P.length)return null;
    const G=new T.InstancedBufferGeometry();G.index=QU.index;G.setAttribute('position',QU.attributes.position);G.setAttribute('normal',QU.attributes.normal);G.setAttribute('uv',QU.attributes.uv);G.setAttribute('iP',new T.InstancedBufferAttribute(new Float32Array(P),4));G.setAttribute('iQ',new T.InstancedBufferAttribute(new Float32Array(Q),4));G.setAttribute('iT',new T.InstancedBufferAttribute(new Float32Array(C),4));G.instanceCount=P.length/4;G.boundingSphere=new T.Sphere(new T.Vector3(cote/2,(y0+y1)/2,cote/2),Math.hypot(cote/2,cote/2,(y1-y0)/2)+.03);
    const m=new T.Mesh(G,mLoin);m.customDepthMaterial=mOmb;m.position.set(ox,0,oz);m.receiveShadow=true;sc.add(m);return m}
  const ranger=m=>{if(m&&m!==1){sc.remove(m);const g=m.geometry;for(const n of['position','normal','uv'])g.deleteAttribute(n);g.index=null;g.dispose()}};
  // ---------- ce qui est près du joueur
  let jx=1e9,jz=1e9,jb=null;const M=new T.Matrix4(),Q4=new T.Quaternion(),AY=new T.Vector3(0,1,0),v3=new T.Vector3(),s3=new T.Vector3(),kc=new T.Color(),RM=uR.value,RAa=petit?.011:.019;
  let sig=-1;
  function proches(x,z,haut,listes,cle){const bas=haut<RM*1.4&&listes.length>0;if(bas===jb&&(!bas||cle===sig&&Math.hypot(x-jx,z-jz)<.0035))return;jb=bas;jx=x;jz=z;sig=cle;if(!bas){uR.value=0;for(const p of PL)p.ma.visible=p.mb.visible=false;return}
    const L=[],R=RM+.004;for(const T0 of listes)for(const t of T0){if(Math.abs(t.x-x)>R||Math.abs(t.z-z)>R||DEN<1&&hash(t.x*77,t.z*91)>DEN)continue;const d=Math.hypot(t.x-x,t.z-z);if(d<R)L.push({...t,d})}
    L.sort((a,b)=>a.d-b.d);for(const p of PL)p.na=p.nb=0;let lim=RM;const g=[0,0,0];
    for(const a of L){const p=PL[a.e];let m,n;if(a.d<RAa*(.5+.5*Math.min(2.2,a.ky*p.h/4))&&p.na<NA){m=p.ma;n=p.na++}else if(p.nb<NB){m=p.mb;n=p.nb++}else{lim=Math.min(lim,a.d);break}
      Q4.setFromAxisAngle(AY,rot(a));const s=KM*.001;M.compose(v3.set(a.x,sol(a.x,a.z)-.0001,a.z),Q4,s3.set(a.kx*s,a.ky*s,a.kx*s));m.setMatrixAt(n,M);teinte(a,g);m.setColorAt(n,kc.setRGB(g[0],g[1],g[2]))}
    uR.value=lim;for(const p of PL)for(const[m,n]of[[p.ma,p.na],[p.mb,p.nb]]){m.count=n;m.visible=n>0;if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}}
  return{lot,ranger,proches,ID,PL,E:n=>Math.max(0,ID.indexOf(n)),palm:e=>PALM.has(e),etat:()=>({pres:PL.reduce((a,p)=>a+(p.na||0),0),moyen:PL.reduce((a,p)=>a+(p.nb||0),0)})};
}
