// Saint-Denis d'aujourd'hui, bâtie sur les données ouvertes de l'IGN (BD TOPO, LiDAR HD, BD ORTHO, Licence Ouverte Etalab 2.0).
// 1 unité = 1 km, comme l'île du labo. Tout se construit par dalles de 809 m autour du joueur.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {creerFlore} from './flore.js';
import {creerBords} from './clotures.js';
import {creerCirculation} from './circulation.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const CM5=5e-5, clamp=(v,a,b)=>v<a?a:v>b?b:v, ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export async function octets(url){ // données rangées dans un PNG sans perte
  const b=await (await fetch(url)).blob();let im;try{im=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}catch(e){im=await createImageBitmap(b)}
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const p=g.getImageData(0,0,im.width,im.height).data,n=im.width*im.height;return{p,l:im.width,h:im.height,n};
}
export async function paquet(url){const{p,n}=await octets(url),o=new Uint8Array(n*3);for(let i=0,j=0;i<n;i++){const k=i*4;o[j++]=p[k];o[j++]=p[k+1];o[j++]=p[k+2]}const L=new DataView(o.buffer).getUint32(0,true);return new DataView(o.buffer,4,L)}
const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
// ---------- palettes de façades : repères inventés, les données ne disent pas la couleur des murs
const MURS=['#f4f1e8','#f7ecd2','#f3dfae','#e9d3b4','#dfe7ea','#cfe0e6','#f2d6c6','#e8c9a0','#ece7dc','#d9d7d0','#f6e6a8','#cfdcc4'].map(c=>{const k=new T.Color(c).convertLinearToSRGB();const q=new T.Color(c);return[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]});

export async function creerVille({ren,sc,ile,petit,tablette,base,progres=()=>{}}){
  const K=ile.K, V=await (await fetch(base+'ville.json')).json(), C=V.cadre, {X0,Z0,X1,Z1,NI,NJ}=C;
  progres(.35,'Relief de la ville');
  const VX=NI*16+1,VZ=NJ*16+1,FH=new Float32Array(VX*VZ),MER=new Uint8Array(VX*VZ);
  {const r=await octets(base+'relief.png');for(let i=0;i<r.n;i++){FH[i]=(r.p[i*4]*256+r.p[i*4+1])*2e-5;MER[i]=r.p[i*4+2]}}
  const PX=(X1-X0)/(VX-1),PZ=(Z1-Z0)/(VZ-1);
  function solNu(x,z){const a=clamp((x-X0)/PX,0,VX-1.001),b=clamp((z-Z0)/PZ,0,VZ-1.001),i=a|0,j=b|0,u=a-i,v=b-j,k=j*VX+i,ha=FH[k],hd=FH[k+1],hb=FH[k+VX],hc=FH[k+VX+1];return u+v<=1?ha+u*(hd-ha)+v*(hb-ha):hc+(1-u)*(hb-hc)+(1-v)*(hd-hc)}
  // terrasse de la cathédrale : le relief a un point tous les 6 m, trop peu pour un mur et des marches. Mesures du laser (IGN), repère du modèle Blender (x vers le sud, y vers le chevet, mètres)
  const TERR=(()=>{const mx=-7.90497,mz=-27.62993,r=-1.3405,c=Math.cos(r),s=Math.sin(r),y=.022964,XN=-20.5,XS=18.5,YO=-34.6,YE=28.8;
    const loc=(x,z)=>{const a=(x-mx)*1000,b=(z-mz)*1000;return[a*c-b*s,-(a*s+b*c)]},monde=(u,v)=>[mx+(u*c-v*s)/1000,mz+(-u*s-v*c)/1000];
    const marche=(d,p,h)=>Math.ceil(Math.max(0,d)/p-1e-6)*h;
    function haut(u,v){ // hauteur en mètres au-dessus du parvis, ou null hors de la terrasse
      if(Math.abs(u)<7&&v<-32&&v>-34.8)return -marche(-32-v,.35,.157);
      if(u<XN||u>XS+.9||v<YO||v>YE&&!(u>-6.1&&u<7&&v<30.1))return null;
      if(u>XS)return v>-9.4&&v<-1.3?-marche(u-XS+.2,.3,.14):null;
      if(Math.abs(u)<7&&v<-32)return null;
      let h=0;if(v>-32&&v<-23.8)h=Math.max(0,.42-marche(Math.max(Math.abs(u)-7.25,-28.22-v),.34,.14));
      const e=Math.abs(u)-12.45;if(e>0&&e<2.5){const k=Math.max(e-.9,Math.abs(v+4.5)-2.1);if(k<.8)h=Math.max(h,.8-marche(k,.16,.16))}
      return h}
    // sous la terrasse, le relief redescend au niveau de la rue la plus proche : rien ne dépasse du mur
    const nv=[],N0=FH.slice(),brut=(x,z)=>{const i=clamp(Math.round((x-X0)/PX),0,VX-1),j=clamp(Math.round((z-Z0)/PZ),0,VZ-1);return N0[j*VX+i]};
    const ci=Math.round((mx-X0)/PX),cj=Math.round((mz-Z0)/PZ);
    for(let j=cj-9;j<=cj+9;j++)for(let i=ci-9;i<=ci+9;i++){const [u,v]=loc(X0+i*PX,Z0+j*PZ);if(u<XN-4.5||u>XS+.4||v<YO+.2||v>YE+5)continue;const dehors=u<XN||v>YE+1.3;
      const d=[[u-XN,XN-7.5,v],[XS-u,XS+5,v],[v-YO,u,YO-4],[YE-v,u,YE+7]].sort((a,b)=>a[0]-b[0])[0],p=monde(d[1],d[2]);nv.push([j*VX+i,dehors?Math.min(N0[j*VX+i],brut(...p)+.00012):Math.min(y-.0006,brut(...p)-.0001)])}
    for(const [k,h] of nv)FH[k]=h;
    return{y,haut,loc,mx,mz}})();
  // marches et perrons des monuments du lot 7, mêmes cotes que monuments2.py : [x, z, orientation, altitude, rayon, hauteur en mètres au point (u,v) du modèle ou null]
  const gradin=(d,p,h)=>Math.ceil(Math.max(0,d)/p-1e-6)*h;
  const PERRON=[[-8.46887,-27.33228,1.9205,.02619,.03,(u,v)=>{if(v>-19||v<-25.2)return null;const d=Math.max(-22.4-v,(Math.abs(u)-9.6)*.9);return d>2.52?null:.42-gradin(d,.36,.17)}],
    [-7.60895,-26.48203,-2.8246,.03948,.014,(u,v)=>Math.abs(u)<6.8&&v>-10.45&&v<-6?(v<-9.75?-.02:.18):null],
    [-7.9613,-27.4415,1.883,.03154,.024,(u,v)=>{if(Math.abs(u)<9.4&&v<-19.6&&v>-20.6)return -.85;return Math.abs(u)<8.1&&v<=-20.6&&v>-22.2?-1-gradin(-20.77-v,.32,.17):null}],
    [-8.18012,-27.80316,-2.8506,.011805,.034,(u,v)=>{for(const [c,y,l,n,h] of [[0,1.7,2.6,6,.10],[-19.6,-5.6,1.5,7,-.02],[19.6,-5.6,1.5,7,-.02]])if(Math.abs(u-c)<l&&v<y&&v>y-n*.36)return h-gradin(y-.34-v,.36,.19);
      const a=u+.35,b=v+18.4;if(Math.abs(a)<2.2&&b<-9.9&&b>-12.6)return -1.1-gradin(-10.2-b,.36,.16);return (a/12.1)**2+(b/10)**2<1?(Math.hypot(a,b)<3.75?-.8:-1.08):null}],
    [-6.95043,-27.24693,-.5074,.01035,.01,(u,v)=>u>-6.95&&u<3.65&&v>-4.95&&v<-2?Math.max(.21+(v+2.4)*.06,Math.abs(u)<1.55&&v>-3.2?.33:-9):null]].map(q=>[...q,Math.cos(q[2]),Math.sin(q[2])]);
  // front de mer du Barachois : le muret et la terre rouge derrière lui, une hauteur mesurée tous les 50 cm (outils/papang-aujourdhui/barachois.py)
  const FM=await (await fetch(base+'barachois.json')).json(),FI=await octets(base+'barachois.png'),FHA=FI.n/FM.l,FX1=FM.x+(FM.l-1)*FM.pas,FZ1=FM.z+(FHA-1)*FM.pas;
  function solFM(x,z){if(x<FM.x||z<FM.z||x>=FX1||z>=FZ1)return -1;const a=(x-FM.x)/FM.pas,b=(z-FM.z)/FM.pas,i=a|0,j=b|0,u=a-i,v=b-j;let s=0,t=0;for(const [k,w] of [[j*FM.l+i,(1-u)*(1-v)],[j*FM.l+i+1,u*(1-v)],[(j+1)*FM.l+i,(1-u)*v],[(j+1)*FM.l+i+1,u*v]]){const q=FI.p[k*4];if(q){s+=q*w;t+=w}}return t>.4?.0045+s/t*1e-5:-1}
  function buteFM(x,z){if(x<FM.x-.002||z<FM.z-.002||x>FX1||z>FZ1)return false;const M=FM.mur;for(let k=1;k<M.length;k++){const [a,b]=M[k-1],u=M[k][0]-a,v=M[k][1]-b,n=u*u+v*v,t=((x-a)*u+(z-b)*v)/n;if(t<-.02||t>1.02)continue;const d=((z-b)*u-(x-a)*v)/Math.sqrt(n);if(d<.00036&&d>-.0010)return true}
    for(const [a,b,r,l,p] of FM.obst){const u=x-a,v=z-b,c=Math.cos(r),s=Math.sin(r),q=u*s+v*c,w=u*c-v*s;if(Math.abs(w)<p*.001+.0003&&q<(l+.35)*.001&&q>-(l+.2)*.001)return true}return false}
  function sol(x,z){let h=Math.max(solNu(x,z),solFM(x,z));for(const [mx,mz,,y,R,f,c,s] of PERRON){const a=x-mx,b=z-mz;if(a>R||a<-R||b>R||b<-R)continue;const t=f((a*c-b*s)*1000,-(a*s+b*c)*1000);if(t!==null)h=Math.max(h,y+t/1000)}
    if(Math.abs(x-TERR.mx)>.045||Math.abs(z-TERR.mz)>.045)return h;const [u,v]=TERR.loc(x,z),t=TERR.haut(u,v);return t===null?h:TERR.y+t/1000}
  const terreA=(x,z)=>MER[clamp(Math.round((z-Z0)/PZ),0,VZ-1)*VX+clamp(Math.round((x-X0)/PX),0,VX-1)];
  ile.creuser((i,j)=>{let m=0;for(let b=-8;b<=8;b+=8)for(let a=-8;a<=8;a+=8)if(MER[clamp(j*16+b,0,VZ-1)*VX+clamp(i*16+a,0,VX-1)]<250)m=1;return m});
  const DX=14,DZ=10,LX=(X1-X0)/DX,LZ=(Z1-Z0)/DZ;
  // ---------- lumière et air communs
  const U={uNuit:{value:0},uT:{value:0},uJ:{value:new T.Vector3()},kSol:K.uniforms.kSol,kLum:K.uniforms.kLum,kAmb:K.uniforms.kAmb,kHor:K.uniforms.kHor,kZen:K.uniforms.kZen,kAir:K.uniforms.kAir};
  const BRUME='uniform vec3 kLum,kAmb,kHor;uniform float kAir;vec3 brume(vec3 c,vec3 P,float d){float dy=P.y-cameraPosition.y,b=.55,I=abs(dy)<.02?exp(-b*max(0.,P.y)):(exp(-b*max(0.,cameraPosition.y))-exp(-b*max(0.,P.y)))/(b*dy);float f=1.-exp(-.052*kAir*max(0.,d-.6)*max(0.,I));return mix(c,mix(vec3(.105,.215,.43)*(kLum+kAmb)*.72,kHor,smoothstep(.25,.95,f)),f);}\n';
  function air(m,cle,vs={},fs={}){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,m.userData.u||{});
      s.vertexShader='varying vec3 vPw;\n'+(vs.tete||'')+s.vertexShader.replace('#include <project_vertex>','vec4 kwP=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nkwP=instanceMatrix*kwP;\n#endif\nvPw=(modelMatrix*kwP).xyz;\n'+(vs.corps||'')+'\n#include <project_vertex>');
      s.fragmentShader='varying vec3 vPw;uniform float uNuit,uT;uniform vec3 uJ;\n'+BRUME+(fs.tete||'')+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(fs.couleur||'')).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(fs.emis||'')).replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=brume(gl_FragColor.rgb,vPw,distance(cameraPosition,vPw));\n'+(fs.fin||''))};
    m.customProgramCacheKey=()=>'kwville-'+cle;return m}
  const aniso=Math.min(8,ren.capabilities.getMaxAnisotropy());
  const charge=new T.TextureLoader(),tx=(u,ok)=>{const t=charge.load(u,ok);t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;t.flipY=false;return t};
  // ---------- sol : photo aérienne posée sur le relief fin
  progres(.42,'Photo de la ville');
  const ensemble=await new Promise(r=>{const t=charge.load(base+'ensemble.webp',()=>r(t));t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;t.flipY=false});
  const bru=(()=>{const n=256,d=new Uint8Array(n*n*4),oct=g=>{const q=Float32Array.from({length:g*g},Math.random);return(x,y)=>{const a=x/n*g,b=y/n*g,i=a|0,j=b|0,u=a-i,v=b-j,s=t=>t*t*(3-2*t),U=s(u),V=s(v),p=(k,l)=>q[(l%g)*g+k%g];return(p(i,j)*(1-U)+p(i+1,j)*U)*(1-V)+(p(i,j+1)*(1-U)+p(i+1,j+1)*U)*V}},o=[8,16,32,64,128].map(oct);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=(y*n+x)*4,a=o.map(f=>f(x,y));d[k]=clamp(((a[1]*.3+a[2]*.3+a[3]*.25+a[4]*.15)-.5)*2.1+.5,0,1)*255;d[k+1]=clamp(((a[0]*.5+a[1]*.3+a[2]*.2)-.5)*2+.5,0,1)*255;d[k+2]=clamp((a[3]*.4+a[4]*.6-.5)*1.9+.5,0,1)*255;d[k+3]=255}const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
  const SOLF={tete:'varying float vA;uniform sampler2D uBr;uniform float uFin;\n',couleur:`
    float dS=distance(cameraPosition,vPw);vec3 kk=diffuseColor.rgb;
    float ng=texture2D(uBr,vPw.xz*2900.).b,nh=texture2D(uBr,vPw.zx*900.).r;float n1=texture2D(uBr,vPw.xz*230.).b,n2=texture2D(uBr,vPw.zx*61.).r,n3=texture2D(uBr,vPw.xz*17.).g,lu=dot(kk,vec3(.3,.55,.15));
    float vert=smoothstep(-.012,.018,kk.g-max(kk.r,kk.b)+.004)*(1.-smoothstep(.30,.42,lu));
    vec3 herbe=mix(vec3(.050,.075,.022),vec3(.17,.18,.075),smoothstep(.25,.75,n1*.5+n2*.5))*(.65+.7*n3)*(.75+1.3*lu/.3);
    vec3 dur=mix(vec3(clamp(lu,.09,.42)),clamp(kk,vec3(.05),vec3(.5)),.18)*vec3(1.04,1.,.93)*(.52+.55*n1+.42*n2);
    float fi_=1.-smoothstep(.006,.035,dS);herbe*=mix(1.,.55+.95*mix(ng,nh,.45),fi_);dur*=mix(1.,.80+.40*mix(ng,nh,.5),fi_);vec3 pres=mix(dur,herbe,vert);float p1=1.-smoothstep(.045,.20,dS),p2=1.-smoothstep(.15,.7,dS);kk*=mix(1.,.72+.56*(n2*.6+n1*.4),p2);
    diffuseColor.rgb=mix(kk,pres,p1*.86)*.66;diffuseColor.a*=vA;`};
  const mSol=(map,tr)=>{const m=new T.MeshLambertMaterial({map,transparent:tr});m.userData.u={uBr:{value:bru},uFin:{value:1}};return air(m,'sol'+(tr?'t':''),{tete:'attribute float aA;varying float vA;\n',corps:'vA=aA;'},SOLF)};
  const IDX={};
  function geoSol(i,j,pas){const n=128/pas,W=n+1,N=W*W+4*W,P=new Float32Array(N*3),Q=new Float32Array(N*3),A=new Float32Array(N),UV=new Float32Array(N*2);let ymin=9,ymax=-9;
    const o=(k,a,b,bas)=>{const gi=i*128+a*pas,gj=j*128+b*pas,g=gj*VX+gi,h=FH[g];P[k*3]=a*pas*PX;P[k*3+1]=h-(bas?.02:0);P[k*3+2]=b*pas*PZ;const l=FH[g-(gi>0?1:0)],r=FH[g+(gi<VX-1?1:0)],u=FH[g-(gj>0?VX:0)],d=FH[g+(gj<VZ-1?VX:0)];let nx=(l-r)/(2*PX),nz=(u-d)/(2*PZ);const L=Math.hypot(nx,1,nz);Q[k*3]=nx/L;Q[k*3+1]=1/L;Q[k*3+2]=nz/L;A[k]=MER[g]/255;UV[k*2]=a/n;UV[k*2+1]=b/n;ymin=Math.min(ymin,h);ymax=Math.max(ymax,h)};
    for(let b=0;b<W;b++)for(let a=0;a<W;a++)o(b*W+a,a,b);
    let k=W*W;for(let a=0;a<W;a++)o(k++,a,0,1);for(let a=0;a<W;a++)o(k++,a,n,1);for(let a=0;a<W;a++)o(k++,0,a,1);for(let a=0;a<W;a++)o(k++,n,a,1);
    if(!IDX[pas]){const I=[];for(let b=0;b<n;b++)for(let a=0;a<n;a++){const p=b*W+a;I.push(p,p+W,p+1,p+W,p+W+1,p+1)}const s=W*W;for(let a=0;a<n;a++){I.push(a,a+1,s+a,s+a,a+1,s+a+1);const f=n*W+a,F=s+W+a;I.push(f,F,f+1,F,F+1,f+1);const g=a*W,G=s+2*W+a;I.push(g,G,g+W,G,G+1,g+W);const h=a*W+n,H=s+3*W+a;I.push(h,h+W,H,H,h+W,H+1)}IDX[pas]=new T.BufferAttribute(new Uint32Array(I),1)}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(Q,3));G.setAttribute('aA',new T.BufferAttribute(A,1));G.setAttribute('uv',new T.BufferAttribute(UV,2));G.setIndex(IDX[pas]);
    G.boundingSphere=new T.Sphere(new T.Vector3(LX/2,(ymin+ymax)/2,LZ/2),Math.hypot(LX/2,LZ/2,(ymax-ymin)/2+.02));return G}
  // ---------- façades
  const mBat=air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'bat',{tete:'attribute vec2 aF;attribute vec4 aB;varying vec2 vF;flat varying vec4 vB;\n',corps:'vF=aF*.01;vB=aB;'},{
    tete:`varying vec2 vF;flat varying vec4 vB;vec3 kwEm=vec3(0.);
    float h1(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*7.13);}
    float bd(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}\n`,
    couleur:`
    {vec2 m=vF;float st=vB.x,sd=vB.y/255.;vec2 fw=max(fwidth(m),vec2(1e-3));float px=max(fw.x,fw.y),det=1.-smoothstep(.35,1.6,px);m.y-=10.;diffuseColor.rgb=pow(diffuseColor.rgb,vec3(2.2));vec3 mur=diffuseColor.rgb;
    if(st<4.5){float H=max(2.,vB.w*.25),cont=step(127.5,vB.z),nf=max(1.,mod(vB.z,128.)),fh=H/nf,row=floor(clamp(m.y/fh,0.,nf-.01)),fy=m.y-row*fh;
      float bw=st<.5?2.7+sd*1.1:st<1.5?2.8+sd*1.2:st<2.5?3.4+sd:st<3.5?5.5+sd*2.:2.9+sd*.8,co=floor(m.x/bw),fx=(fract(m.x/bw)-.5)*bw,r=h1(vec2(co+sd*97.,row+sd*31.)),r2=h1(vec2(co*1.7+3.+sd*53.,row*2.3+7.));
      float s=fh/3.;vec3 c=mur;float verre=0.,cad=0.,vol=0.,haut=2.2*s,rid=0.;float w=px*.6+.01;vec3 cvol=sd<.25?vec3(.10,.22,.16):sd<.5?vec3(.13,.20,.32):sd<.75?vec3(.22,.12,.07):vec3(.75,.74,.70);
      if(st<.5){float porte=row<.5&&r<.24?1.:0.,y0=porte>.5?.05:.95*s,y1=2.12*s,hw=porte>.5?.46:.52;verre=step(.13,r2+porte)*bd(fx,-hw,hw,w)*bd(fy,y0,y1,w);cad=step(.13,r2+porte)*bd(fx,-hw-.10,hw+.10,w)*bd(fy,y0-.08,y1+.10,w);vol=step(.13,r2)*(1.-porte)*step(.35,sd)*(bd(abs(fx),hw+.08,hw*2.-.02,w)*bd(fy,y0,y1,w));if(porte>.5&&r2>.4)verre*=.25;}
      else if(st<1.5){float bal=cont>.5?step(.5,row):step(.42,sd)*step(.5,mod(co+floor(sd*3.),3.));float hw=bal>.5?bw*.46:.62,y0=bal>.5?.12:.95*s,y1=2.25*s;verre=bd(fx,-hw,hw,w)*bd(fy,y0,y1,w);cad=bd(fx,-hw-.08,hw+.08,w)*bd(fy,y0-.08,y1+.08,w);
        c=mix(c,c*.93,step(.5,mod(row,2.)));if(bal>.5&&cont<.5){float gc=bd(fx,-bw*.47,bw*.47,w)*bd(fy,.1,1.08,w);verre*=1.-gc*(.72+.2*sin(m.x*52.)*det);cad*=1.;c=mix(c,mur*.55,bd(fx,-bw*.47,bw*.47,w)*bd(fy,1.08,2.6*s,w)*.75);}
        c=mix(c,min(vec3(1.),mur*1.12),bd(fy,-.1,.17,w));}
      else if(st<2.5){if(row<.5){float hw=bw*.43;rid=step(r2,.58)*bd(fx,-hw,hw,w)*bd(fy,.0,2.6*s,w);verre=step(.10,r)*bd(fx,-hw,hw,w)*bd(fy,.25,2.55*s,w)*(1.-rid);cad=bd(fx,-hw-.07,hw+.07,w)*bd(fy,.0,2.68*s,w);haut=2.55*s;float en=bd(fy,2.66*s,3.12*s,w)*step(h1(vec2(floor(co/4.)+sd*13.,sd*7.)),.5);float r2e=h1(vec2(floor(co/4.)*3.+sd*71.,sd*19.));vec3 ce=r2e<.2?vec3(.55,.07,.06):r2e<.4?vec3(.06,.17,.36):r2e<.52?vec3(.58,.40,.08):r2e<.64?vec3(.08,.26,.17):vec3(.66);c=mix(c,ce,en*.9);}
        else{verre=bd(fx,-.62,.62,w)*bd(fy,.95*s,2.2*s,w);cad=bd(fx,-.72,.72,w)*bd(fy,.86*s,2.3*s,w);vol=step(.5,sd)*bd(abs(fx),.72,1.3,w)*bd(fy,.95*s,2.2*s,w);}}
      else if(st<3.5){c*=1.-.10*det*step(.5,fract(m.x*2.2));if(row<.5&&r<.3){float g=bd(fx,-1.7,1.7,w)*bd(fy,.0,min(3.6,fh*.8),w);c=mix(c,vec3(.30,.33,.36)*(.85+.15*step(.5,fract(fy*3.))),g);}else verre=step(.6,r)*bd(fx,-1.4,1.4,w)*bd(fy,fh*.6,fh*.78,w);}
      else{verre=bd(fx,-.5,.5,w)*bd(fy,.75*s,2.55*s,w);cad=bd(fx,-.68,.68,w)*bd(fy,.62*s,2.75*s,w);c=mix(c,min(vec3(1.),mur*1.15),bd(fy,fh-.22,fh,w));}
      c=mix(c,vec3(.80,.79,.76),cad*.8);{float cr2=h1(vec2(co*3.1+sd*17.,sd*5.));vec3 cri=cr2<.5?vec3(.42,.43,.44):cr2<.75?vec3(.62,.62,.60):cr2<.88?vec3(.10,.19,.30):vec3(.30,.08,.06);float la=abs(fract(fy*11.)-.5)*2.;cri*=mix(.92,.70+.36*la,1.-smoothstep(.03,.07,px))*(.9+.14*h1(floor(m*vec2(1.1,2.3))));c=mix(c,cri,rid);}c=mix(c,cvol,vol*.9);float cr=det*(1.-smoothstep(.02,.05,abs(fx)))*.5;vec3 g=mix(vec3(.030,.045,.060),kHor*.30,.25+.55*r2*smoothstep(.0,1.,fy/fh));g=mix(g,vec3(.34,.32,.28)*(.75+.35*sin(fx*34.)*det),step(.62,h1(vec2(co+sd*7.,row*5.+sd*3.)))*step(row+.5,99.)*step(st,1.5)*step(.0,abs(fx)-.12)*.85);g=mix(g,vec3(.5),cr);g*=mix(1.,mix(.30,1.,smoothstep(.0,.42,haut-fy)),det);c=mix(c,g,verre);c*=1.-.16*det*bd(fy,haut+.02,haut+.16,w)*step(.01,cad+verre);
      float al=step(st<.5?.42:st<2.5&&row<.5&&st>1.5?.25:.58,r);kwEm=mix(vec3(1.,.62,.26),vec3(.85,.92,1.),step(.78,r2))*verre*al*uNuit*1.5;
      c*=mix(.62,1.,smoothstep(-.4,1.3,m.y))*mix(.80,1.,smoothstep(0.,.45,H-m.y+.02));c*=.97+.05*h1(floor(m*vec2(.7,.35))+sd*9.);
      vec3 moy=mix(mur,vec3(.18,.2,.23),st>2.5&&st<3.5?.08:.26)*.95;diffuseColor.rgb=mix(moy,c,1.-smoothstep(.9,2.6,px));}
    else if(st<5.5){float o=.5+.5*sin(m.x*41.);float d2=1.-smoothstep(.03,.09,fw.x);float sal=h1(floor(m*vec2(1.3,.35))+sd*40.);diffuseColor.rgb*=mix(1.,.74+.30*o,d2)*(.93+.12*sal*det)*(1.-.18*bd(fract(m.y/2.6),.0,.025,.01)*d2);}
    else if(st<6.5){diffuseColor.rgb*=.94+.10*h1(floor(m*.9)+sd*17.)*det;}
    else if(st<7.5){float f=abs(fract(m.x/.24)-.5)*2.;float b=m.y-.05-.13*sqrt(max(0.,1.-f*f));if(b<0.)discard;if(length(vec2((fract(m.x/.24)-.5)*.24,m.y-.17))<.034)discard;}
    else if(st>9.5&&st<10.5){float b=abs(fract(m.x/.11)-.5);if(px<.05&&b>.13&&abs(m.y-.95)>.05&&abs(m.y-.06)>.04)discard;diffuseColor.rgb*=.9;}
    else if(st<8.5){vec2 q=abs(fract(m/vec2(1.,.55))-.5);diffuseColor.rgb*=1.+2.2*max(smoothstep(.44,.48,q.x),smoothstep(.43,.48,q.y))*det;}
    }`,emis:'totalEmissiveRadiance+=kwEm;'});
  // ---------- lecture des bâtiments
  progres(.5,'Bâtiments');
  const DB=await paquet(base+'bati.png'),BAT=[];
  {let p=0;for(let j=0;j<DZ;j++)for(let i=0;i<DX;i++){const n=DB.getUint32(p,true);p+=4;const L=[];for(let k=0;k<n;k++){const f=DB.getUint8(p),b={rk:f&3,leg:!!(f&32),us:DB.getUint8(p+1),h:DB.getUint16(p+2,true)/20,y:DB.getUint16(p+4,true)/20,re:DB.getUint8(p+6)/20,an:DB.getUint8(p+7)/255*Math.PI,c:[DB.getUint8(p+8),DB.getUint8(p+9),DB.getUint8(p+10)],fl:DB.getUint8(p+11),mi:DB.getUint8(p+12),a:[]};p+=13;const nr=(f>>2)&7;
      for(let r=0;r<nr;r++){const m=DB.getUint8(p++),q=new Float32Array(m*2);for(let t=0;t<m*2;t++){q[t]=DB.getInt16(p,true)*.05;p+=2}b.a.push(q)}
      const e=b.a[0];let S=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let t=0,m=e.length/2;t<m;t++){const u=(t+1)%m;S+=e[t*2]*e[u*2+1]-e[u*2]*e[t*2+1];x0=Math.min(x0,e[t*2]);x1=Math.max(x1,e[t*2]);z0=Math.min(z0,e[t*2+1]);z1=Math.max(z1,e[t*2+1])}b.S=S/2;b.bb=[x0,z0,x1,z1];L.push(b)}BAT.push(L)}}
  // emprises des monuments modelés à la main : obstacles
  const MONU=[{n:'hotel-de-ville',x:-7.9613,z:-27.4415,r:1.883,y:.03154,h:12.6,l:38,p:38,pol:[[12.4,-18.6,-18.6,18.6,18.6],[12.4,-9.2,-19.95,9.2,-18.6],[12.4,18.6,-9.2,19.95,9.2],[20,-2.1,-19.4,2.1,-15.2]]},{n:'colonne-victoire',x:-7.93485,z:-27.47987,r:3.454,h:15,l:6.4,p:6.4},{n:'cathedrale',x:-7.90497,z:-27.62993,r:-1.3405,h:17,l:25,p:55,pol:[[17,-12.45,-23.8,12.45,14.8],[6.9,-12.45,14.8,12.45,24],[6.8,-6.05,24,6.95,30],[3.2,-17.6,17.2,-13,22.8],...[-5.85,-1.95,1.95,5.85].map(x=>[8.9,x-.42,-27.5,x+.42,-26.7]),...[-5.85,5.85].map(x=>[8.9,x-.42,-24.95,x+.42,-24.1]),[2.1,-20.7,-34.6,-20.3,28.8],[2.1,-20.5,28.6,-6.1,29],[2.1,7,28.6,18.5,29],[2.1,18.3,-1.2,18.7,28.8]]},{n:'fontaine-cathedrale',x:-7.9558,z:-27.6176,r:-1.3405,h:2.6,l:7.2,p:7.2},
    {n:'delivrance',x:-8.46887,z:-27.33228,r:1.9205,y:.02619,l:20,p:46,ign:1,pol:[[14.3,-4.6,-18,4.6,26],[22,-4.9,-19.5,4.9,-16.5],[26,-.7,-19.4,.7,-18],[15.5,-10,-19.8,-8,-17.8],[15.5,8,-19.8,10,-17.8]]},
    {n:'museum',x:-7.60895,z:-26.48203,r:-2.8246,y:.03948,l:48,p:24,ign:1,vide:[-7,-10.5,7,-6.6],pol:[...[-5.67,-1.89,1.89,5.67].map(x=>[8,x-.5,-9.8,x+.5,-8.8]),[10,-6.4,-6.6,6.4,-5.9]]},
    {n:'prefecture',x:-8.18012,z:-27.80316,r:-2.8506,y:.011805,l:80,p:54,ign:1,pol:[[12,-4.3,1.7,4.3,5.3],[5.6,-31.5,-26.5,-21.6,-12],[5.2,22.7,-26.6,48,-18]]},
    {n:'temple-kalikambal',loin:'temple-kalikambal-loin',x:-6.95043,z:-27.24693,r:-.5074,y:.01035,l:20,p:60,ign:1,zone:[-11,6,6,50],pol:[[8,-10.5,25.2,-6.9,28.9],[5.2,-17.3,43,-14.9,45.6],[5.2,-6,43.6,-3.6,46.2],[11,-3.6,-2.55,3.6,2.5],[5.8,-6.75,-2,-6.1,-1.4],[5.8,-4.2,-2,-3.55,-1.4],[2.6,-6.2,-1.75,-4,-1.55]]},
    {n:'grand-marche',loin:'grand-marche-loin',x:-8.00596,z:-27.22196,r:-2.8274,y:.0360,l:70,p:44,ign:1,zone:[-32,-3,41,42.6],vide:[-32,-3,33,42.6],pol:[[5.8,5.5,.1,33,41.5],[5.8,-31.6,.1,-5.5,41.5],[2.4,1.75,2.4,3.3,38.4],[2.4,-3.3,2.4,-1.75,38.4],[2.8,5.4,-2,33,-1.5],[2.8,-31.6,-2,-5.4,-1.5],[2.8,2.8,-1.9,5.6,-.2],[2.8,-5.6,-1.9,-2.8,-.2]]},
    {n:'maison-carrere',loin:'maison-carrere-loin',x:-7.8681,z:-27.20597,r:1.8818,y:.0353,l:13,p:20,ign:1,zone:[-7.2,-.6,7.2,20.6],pol:[[10.7,-6.8,3.8,6.8,20],[4,-6.5,0,6.5,3.9],[1.2,-12.6,-15.95,-1.6,-15.45],[1.2,1.6,-15.95,7.8,-15.45],[2.8,-1.6,-16,-.9,-15.4],[2.8,.9,-16,1.6,-15.4]]},
    {n:'villa-deramond',loin:'villa-deramond-loin',x:-7.84047,z:-27.30952,r:-1.2639,y:.0331,l:27,p:48,ign:1,zone:[-13.4,-.6,13.4,18.8],pol:[[8.2,-13.1,3.2,13.1,4.9],[8.2,-13.1,0,-6.95,4.9],[8.2,6.95,0,13.1,4.9],[10.5,-7.6,4.9,7.8,18.7],[1.1,-1.75,-16.05,1.75,-12.55],[.7,-10.9,-14.4,-8.5,-12],[.7,8.7,-14.3,11.1,-11.9],[3.2,-12.6,-29.1,-1.65,-28.5],[3.2,1.65,-29.1,10.4,-28.5]]},
    {n:'front-de-mer',x:-8.13218,z:-27.98339,r:0,y:.005,l:1,p:1,pol:[]},   // le Barachois : muret, terre rouge et herbe
    {n:'batterie',loin:'batterie-loin',x:-8.13218,z:-27.98339,r:0,y:.005,l:1,p:1,pol:[[2.9,2.4,26.9,3.7,28.1],[1.4,.0,25.4,2.1,26.8]]},   // neuf canons, pierre dressée, bancs
    {n:'socle-garros',loin:'socle-garros-loin',x:-8.08595,z:-28.03117,r:-2.214,y:.0055,l:2,p:2,pol:[[4.6,-.78,-.78,.78,.78]]},
    {n:'bassin-square',x:-8.11676,z:-27.85042,r:0,y:.00729,l:9,p:9,pol:[[.4,-4.6,-2,4.6,2],[.4,-2,-4.6,2,4.6],[.4,-3.5,-3.5,3.5,3.5]]},
    {n:'minaret',x:-7.51650,z:-27.38915,r:.263,h:31,l:4,p:4}];
  for(const m of MONU){const i=Math.floor((m.x-X0)/LX),j=Math.floor((m.z-Z0)/LZ),c=Math.cos(m.r),s=Math.sin(m.r),ox=(m.x-X0-i*LX)*1000,oz=(m.z-Z0-j*LZ)*1000,q=new Float32Array(8);[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b],k)=>{const u=a*m.l/2,v=b*m.p/2;q[k*2]=ox+u*c+v*s;q[k*2+1]=oz-u*s+v*c});let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<4;k++){x0=Math.min(x0,q[k*2]);x1=Math.max(x1,q[k*2]);z0=Math.min(z0,q[k*2+1]);z1=Math.max(z1,q[k*2+1])}
    if(!m.y)m.y=m.pol?TERR.y:sol(m.x,m.z);
    if(m.ign)BAT.forEach((L,k)=>{const px=X0+(k%DX)*LX,pz=Z0+Math.floor(k/DX)*LZ;if(Math.hypot(px+LX/2-m.x,pz+LZ/2-m.z)>LX+LZ)return;L.forEach(b=>{if(b.cache)return;const a=(px+(b.bb[0]+b.bb[2])/2000-m.x)*1000,d=(pz+(b.bb[1]+b.bb[3])/2000-m.z)*1000,u=a*c-d*s,v=-(a*s+d*c);if(m.zone?u>m.zone[0]&&v>m.zone[1]&&u<m.zone[2]&&v<m.zone[3]:Math.abs(u)<m.l/2&&Math.abs(v)<m.p/2){b.cache=true;const w=m.vide;if(w&&u>w[0]&&u<w[2]&&v>w[1]&&v<w[3])b.a=[new Float32Array(0)]}})}); // le contour IGN reste l'obstacle, le modèle Blender le remplace à l'image
    if(!m.pol)BAT[j*DX+i].push({cache:true,h:m.h,y:m.y*1000,re:0,a:[q],bb:[x0,z0,x1,z1]});
    else for(const [h,xa,ya,xb,yb] of m.pol){const e=[];for(const [u,v] of [[xa,-ya],[xb,-ya],[xb,-yb],[xa,-yb]])e.push(ox+u*c+v*s,oz-u*s+v*c);const X=[e[0],e[2],e[4],e[6]],Z=[e[1],e[3],e[5],e[7]];BAT[j*DX+i].push({cache:true,h,y:m.y*1000,re:0,a:[Float32Array.from(e)],bb:[Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z)]})}}
  {const q=BAT[31]&&BAT[31][1500];if(q&&Math.abs(q.h-10.8)<.3&&q.us===6)q.cache=true} // mosquée Noor-e-Islam : modelée dans Blender avec son minaret, le contour IGN reste l'obstacle
  // sur la terrasse, le petit local de l'IGN est déjà dans le modèle Blender
  BAT.forEach((L,k)=>L.forEach(b=>{if(b.cache)return;const [u,v]=TERR.loc(X0+(k%DX)*LX+(b.bb[0]+b.bb[2])/2000,Z0+Math.floor(k/DX)*LZ+(b.bb[1]+b.bb[3])/2000);if(u>-20.5&&u<18.5&&v>-34&&v<30)b.cache=true}));
  // grille de collision (30 m)
  const GR=BAT.map(L=>{const g=new Map();L.forEach((b,k)=>{for(let u=Math.floor(b.bb[0]/30);u<=Math.floor(b.bb[2]/30);u++)for(let v=Math.floor(b.bb[1]/30);v<=Math.floor(b.bb[3]/30);v++){const c=u*1000+v;let q=g.get(c);if(!q)g.set(c,q=[]);q.push(k)}});return g});
  const dedans=(q,x,z)=>{let r=false;for(let i=0,n=q.length/2,j=n-1;i<n;j=i++){const zi=q[i*2+1],zj=q[j*2+1];if((zi>z)!==(zj>z)&&x<(q[j*2]-q[i*2])*(z-zi)/(zj-zi)+q[i*2])r=!r}return r};
  function toitEn(x,z){ // altitude (km) du toit au-dessus du point, ou -1
    const i=Math.floor((x-X0)/LX),j=Math.floor((z-Z0)/LZ);let m=-1;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=DX||jj>=DZ)continue;const px=(x-X0-ii*LX)*1000,pz=(z-Z0-jj*LZ)*1000;if((a||b)&&(px<-90||pz<-90||px>LX*1000+90||pz>LZ*1000+90))continue;const q=GR[jj*DX+ii].get(Math.floor(px/30)*1000+Math.floor(pz/30));if(q)for(const k of q){const B=BAT[jj*DX+ii][k];if(dedans(B.a[0],px,pz))m=Math.max(m,(B.y+B.h+B.re)/1000)}}return m}
  // ---------- construction d'une dalle de bâtiments
  function geoBat(k,det){const L=BAT[k],P=[],N=[],Co=[],F=[],B=[],I=[];let n=0;
    const v=(x,y,z,nx,ny,nz,c,u,w,b)=>{P.push(Math.round(x*20),Math.round(y*20),Math.round(z*20),0);N.push(nx*127,ny*127,nz*127,0);Co.push(c[0],c[1],c[2],255);F.push(clamp(Math.round(u*100),0,65535),clamp(Math.round(w*100),0,65535));B.push(b[0],b[1],b[2],b[3]);return n++};
    const quad=(a,b,c,d,nx,ny,nz,co,uv,s)=>{const q=[a,b,c,d].map((p,i)=>v(p[0],p[1],p[2],nx,ny,nz,co,uv[i][0],uv[i][1],s));I.push(q[0],q[1],q[2],q[0],q[2],q[3])};
    const nor=(a,b,c)=>{const x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),l=Math.hypot(x,y,z)||1;return y<0?[-x/l,-y/l,-z/l]:[x/l,y/l,z/l]};
    const pan=(pts,co,s,ax)=>{const m=nor(pts[0],pts[1],pts[2]),q=pts.map(p=>{const l=(p[0]-pts[0][0])*ax[0]+(p[2]-pts[0][2])*ax[1]+60,t=(p[0]-pts[0][0])*-ax[1]+(p[2]-pts[0][2])*ax[0]+60;return v(p[0],p[1],p[2],m[0],m[1],m[2],co,l,t,s)});for(let i=1;i<q.length-1;i++)I.push(q[0],q[i],q[i+1])};
    L.forEach((b,ib)=>{if(b.cache)return;const e=b.a[0],m=e.length/2,aire=Math.abs(b.S),se=Math.floor(hash(ib+k*7.3,b.bb[0])*255),r1=hash(ib*1.3+5,k),y0=b.y,H=b.h;
      if(b.us===8){} // réservoir : même tracé, murs clairs
      const f0=H<4.2?1:Math.max(1,Math.round(H/3.15)),fl=b.fl&&H/b.fl<4.4&&H/b.fl>2.3?b.fl:f0;
      let st=b.us===4||(b.us===7)?3:b.us===6||b.us===5?4:b.us===1?(aire>1500&&H<13?3:2):fl>=3||aire>420?1:0;if(b.us===8)st=9;
      const wx=X0+(k%DX)*LX,wz=Z0+(k/DX|0)*LZ,centre=Math.hypot(wx+b.bb[0]*.001+7.93,wz+b.bb[1]*.001+27.05)<.72;if((st===0||st===1)&&centre&&fl>=2&&hash(ib+11,k)<.62)st=2;const balc=(st===1||st===2)&&fl>=2&&fl<14&&se%10<6;
      let mc=MURS[Math.floor(r1*MURS.length)];if(st===1)mc=MURS[[0,0,8,1,8,4,2,3][Math.floor(r1*8)]];if(st===3)mc=[[222,224,224],[205,212,216],[236,232,222],[190,200,206]][Math.floor(r1*4)];if(st===9)mc=[226,226,220];if(b.leg&&aire<60)mc=[186,190,190];
      const s=[st===9?9:st,se,Math.min(120,fl)+(balc?128:0),Math.min(255,Math.round(H*4))],sens=b.S>0?1:-1;
      let tc=b.c.slice();const lum=(tc[0]+tc[1]+tc[2])/3;if(lum<70)tc=tc.map(c=>c+28);
      const ca=Math.cos(b.an),sa=Math.sin(b.an);let l0=1e9,l1=-1e9,t0=1e9,t1=-1e9;for(let i=0;i<m;i++){const l=e[i*2]*ca+e[i*2+1]*sa,t=-e[i*2]*sa+e[i*2+1]*ca;l0=Math.min(l0,l);l1=Math.max(l1,l);t0=Math.min(t0,t);t1=Math.max(t1,t)}
      const LL=l1-l0,TT=t1-t0,rect=aire/(LL*TT)>.86,pente=b.rk>0&&b.re>.3,tm=(t0+t1)/2,pt=(l,t,y)=>[l*ca-t*sa,y,l*sa+t*ca];
      const bas=y0-1.2,par=!pente&&H>5.5?.55:0; // muret de toiture
      const ty=(x,z)=>{const t=Math.abs(-x*sa+z*ca-tm)/(TT/2);return y0+H+b.re*Math.max(0,1-t)};
      const murs=(q,sg,pig)=>{const c=q.length/2;let u=0;for(let i=0;i<c;i++){const j=(i+1)%c,ax=q[i*2],az=q[i*2+1],bx=q[j*2],bz=q[j*2+1],D=Math.hypot(bx-ax,bz-az);if(D<.05)continue;const nx=(bz-az)/D*sg,nz=-(bx-ax)/D*sg;
          const nb=Math.max(1,Math.round(D/3)),bw=D/nb*nb; // travées calées sur la longueur du mur
          const hy=y0+H+par,u0=Math.round(se)+0,u1=u0+D;
          quad([ax,bas,az],[bx,bas,bz],[bx,hy,bz],[ax,hy,az],nx,0,nz,mc,[[u0,8.8],[u1,8.8],[u1,H+par+10],[u0,H+par+10]],s);
          if(pig){const ta=-ax*sa+az*ca-tm,tb=-bx*sa+bz*ca-tm,ya=ty(ax,az),yb=ty(bx,bz);const sb=[9,se,1,40];if(ta*tb<-.01){const f=ta/(ta-tb),mx=ax+(bx-ax)*f,mz=az+(bz-az)*f,a=v(ax,hy,az,nx,0,nz,mc,0,0,sb),bb=v(bx,hy,bz,nx,0,nz,mc,D,0,sb),d=v(mx,y0+H+b.re,mz,nx,0,nz,mc,D/2,b.re,sb);I.push(a,bb,d);if(ya>hy+.05){const g=v(ax,ya,az,nx,0,nz,mc,0,0,sb);I.push(a,d,g)}if(yb>hy+.05){const g=v(bx,yb,bz,nx,0,nz,mc,0,0,sb);I.push(bb,g,d)}}else if(Math.max(ya,yb)>hy+.05)quad([ax,hy,az],[bx,hy,bz],[bx,yb,bz],[ax,ya,az],nx,0,nz,mc,[[0,0],[D,0],[D,1],[0,1]],sb)}
          u+=D}};
      if(!det){murs(e,sens,pente&&(b.rk===1||!rect));for(let r=1;r<b.a.length;r++){const q=b.a[r];let S=0;for(let i=0,c=q.length/2;i<c;i++){const j=(i+1)%c;S+=q[i*2]*q[j*2+1]-q[j*2]*q[i*2+1]}murs(q,S>0?-1:1,false)}}
      const sr=[5,se,0,0],yt=y0+H;
      if(det){const ar=[];for(let i=0;i<m;i++){const j=(i+1)%m,ax=e[i*2],az=e[i*2+1],bx=e[j*2],bz=e[j*2+1],D=Math.hypot(bx-ax,bz-az);if(D>4.2)ar.push([D,ax,az,(bx-ax)/D,(bz-az)/D,i])}ar.sort((p,q)=>q[0]-p[0]);let va=0;const fh=H/fl,z9=[9,se,0,1];
        const boite=(A,u0,u1,d0,d1,h0,h1,c,sf=z9)=>{const[,ax,az,tx,tz]=A,nx=tz*sens,nz=-tx*sens,g=(u,d,y)=>[ax+tx*u+nx*d,y,az+tz*u+nz*d],W=u1-u0,Hh=h1-h0;quad(g(u0,d1,h0),g(u1,d1,h0),g(u1,d1,h1),g(u0,d1,h1),nx,0,nz,c,[[0,10],[W,10],[W,10+Hh],[0,10+Hh]],sf);quad(g(u0,d0,h0),g(u0,d1,h0),g(u0,d1,h1),g(u0,d0,h1),-tx,0,-tz,c,[[0,10],[d1-d0,10],[d1-d0,10+Hh],[0,10+Hh]],sf);quad(g(u1,d0,h0),g(u1,d1,h0),g(u1,d1,h1),g(u1,d0,h1),tx,0,tz,c,[[0,10],[d1-d0,10],[d1-d0,10+Hh],[0,10+Hh]],sf);if(sf===z9){quad(g(u0,d0,h1),g(u1,d0,h1),g(u1,d1,h1),g(u0,d1,h1),0,1,0,c,[[0,0],[W,0],[W,1],[0,1]],sf);quad(g(u0,d0,h0),g(u1,d0,h0),g(u1,d1,h0),g(u0,d1,h0),0,-1,0,c,[[0,0],[W,0],[W,1],[0,1]],sf)}};
        for(const A of ar.slice(0,balc||st===2?4:3)){const[D,ax,az,tx,tz,i]=A,nx=tz*sens,nz=-tx*sens,mx=ax+tx*D/2,mz=az+tz*D/2;let libre=true;for(const f of[.05,.2,.5,.8,.95])for(const e of[.7,1.8,3])if(toitEn(wx+(ax+tx*D*f+nx*e)*.001,wz+(az+tz*D*f+nz*e)*.001)>0)libre=false;if(!libre)continue;
          if(balc&&D>5.5){const cr=mc.map(v=>Math.min(255,v*1.03)),plein=se%3===0,gc=plein?cr:[[70,74,78],[225,226,224],[96,60,44]][se%3];for(let f=1;f<fl;f++){const y=y0+f*fh;boite(A,.35,D-.35,0,1.15,y-.16,y,[206,204,196]);boite(A,.38,D-.38,1.06,1.12,y,y+1.0,gc,plein?z9:[10,se,0,1])}}
          if(st===2&&se%7<4&&D>5&&H>3){const co=[[176,60,48],[52,92,120],[214,206,186],[60,104,74],[196,150,70]][(se>>3)%5],g=(u,d,y)=>[ax+tx*u+nx*d,y,az+tz*u+nz*d],y=y0+Math.min(fh*.9,2.85);for(let u=.4;u+2.4<D;u+=3.9+(se%4)*.8){const w=Math.min(3.3,D-.3-u);quad(g(u,0.02,y),g(u+w,0.02,y),g(u+w,1.25,y-.42),g(u,1.25,y-.42),nx*.3,.95,nz*.3,co,[[0,0],[w,0],[w,1],[0,1]],z9);quad(g(u,1.25,y-.62),g(u+w,1.25,y-.62),g(u+w,1.25,y-.42),g(u,1.25,y-.42),nx,0,nz,co,[[0,0],[w,0],[w,1],[0,1]],z9)}}
          if(st>=0&&st<=2&&H>2.6)for(let q=0,nq=Math.min(8,Math.floor(D/6*(st?1:.5)));q<nq;q++)if(hash(q+i*7+ib,se)<.6){const u=1+hash(q*3+ib,i+5)*(D-2.4),f=Math.floor(hash(q+3,ib+i)*fl);if(balc&&f>0)continue;const y=y0+f*fh+Math.min(fh-.75,2.35);boite(A,u,u+.82,.05,.36,y,y+.56,[222,224,222])}
          if(st===0&&!va&&aire>62&&H<4.6&&D>6&&se%10<5){va=1;const w=Math.min(D-.6,9),u0=(D-w)/2,y=y0+Math.min(H-.15,2.75),g=(u,d,yy)=>[ax+tx*u+nx*d,yy,az+tz*u+nz*d];quad(g(u0-.2,.03,y),g(u0+w+.2,.03,y),g(u0+w+.2,2.3,y-.42),g(u0-.2,2.3,y-.42),nx*.18,.98,nz*.18,tc,[[0,0],[w,0],[w,2.3],[0,2.3]],sr);const np=Math.max(2,Math.round(w/2.6));for(let q=0;q<=np;q++){const u=u0+w*q/np;boite(A,u-.06,u+.06,2.08,2.2,y0-.6,y-.40,[236,234,226])}boite(A,u0,u0+w,0,2.3,y0-.8,y0+.10,[172,150,132])}}return}
      if(pente&&rect){const o=aire<260?.55:.35,py=b.re/(TT/2),ob=k=>b.mi&k?.02:o,A=l0-ob(1),Z=l1+ob(2),D=t0-ob(4),E=t1+ob(8),ye=yt-ob(4)*py,yE=yt-ob(8)*py,yr=yt+b.re; // pas de débord là où un voisin touche (b.mi, outils/papang-aujourdhui/collisions)
        if(b.rk===2){const c=Math.min(LL/2,TT/2)*1.0+o,p=[pt(A,D,ye),pt(Z,D,ye),pt(Z,E,yE),pt(A,E,yE)],r0=pt(A+c,tm,yr),r1_=pt(Z-c,tm,yr);pan([p[0],p[1],r1_,r0],tc,sr,[ca,sa]);pan([p[2],p[3],r0,r1_],tc,sr,[ca,sa]);pan([p[1],p[2],r1_],tc,sr,[-sa,ca]);pan([p[3],p[0],r0],tc,sr,[-sa,ca])}
        else{pan([pt(A,D,ye),pt(Z,D,ye),pt(Z,tm,yr),pt(A,tm,yr)],tc,sr,[ca,sa]);pan([pt(Z,E,yE),pt(A,E,yE),pt(A,tm,yr),pt(Z,tm,yr)],tc,sr,[ca,sa])}
        // lambrequins sur une partie des kaz (décor inventé)
        if(st===0&&aire<240&&se%6===0){const cl=[246,246,240],sl=[7,se,0,0],hl=.34;for(const [a,c,bi] of [[pt(A,D,0),pt(Z,D,0),4],[pt(Z,E,0),pt(A,E,0),8],[pt(Z,D,0),pt(Z,E,0),2],[pt(A,E,0),pt(A,D,0),1]].slice(0,b.rk===2?4:2)){if(b.mi&bi||b.mi&12&&bi<3)continue;const ye=yt-o*py;const d=Math.hypot(c[0]-a[0],c[2]-a[2]),nx=(c[2]-a[2])/d,nz=-(c[0]-a[0])/d;quad([a[0],ye-hl,a[2]],[c[0],ye-hl,c[2]],[c[0],ye+.02,c[2]],[a[0],ye+.02,a[2]],nx,0,nz,cl,[[0,10],[d,10],[d,hl+10],[0,hl+10]],sl)}}
        // chauffe-eau solaire, très courant sur les toits de l'île
        if((st===0||st===1)&&aire>70&&se%5<2){const l=(l0+l1)/2+(r1-.5)*LL*.4,t=t0+TT*.27,y=yt+b.re*.54+.12,g=(dl,dt)=>pt(l+dl,t+dt,y+dt*py);quad(g(-1,-.55),g(1,-.55),g(1,.55),g(-1,.55),0,1,0,[16,22,44],[[0,0],[2,0],[2,1.1],[0,1.1]],[8,se,0,0]);const h=.42,q=[g(-1,.6),g(1,.6),g(1,1.05),g(-1,1.05)],w=[230,232,232],z=[9,0,1,8],up=a=>[a[0],a[1]+h,a[2]];quad(up(q[0]),up(q[1]),up(q[2]),up(q[3]),0,1,0,w,[[0,0],[1,0],[1,1],[0,1]],z);quad(q[0],q[1],up(q[1]),up(q[0]),sa,0,-ca,w,[[0,0],[1,0],[1,1],[0,1]],z);quad(q[1],q[2],up(q[2]),up(q[1]),ca,0,sa,w,[[0,0],[1,0],[1,1],[0,1]],z);quad(q[3],q[0],up(q[0]),up(q[3]),-ca,0,-sa,w,[[0,0],[1,0],[1,1],[0,1]],z)}}
      else{const vec=q=>{const o=[];for(let i=0;i<q.length;i+=2)o.push(new T.Vector2(q[i],q[i+1]));return o};
        const couper=(q,sg)=>{const o=[],c=q.length/2;for(let i=0;i<c;i++){const j=(i+1)%c,ax=q[i*2],az=q[i*2+1],bx=q[j*2],bz=q[j*2+1],ta=(-ax*sa+az*ca-tm)*sg,tb=(-bx*sa+bz*ca-tm)*sg;if(ta>=0)o.push(new T.Vector2(ax,az));if(ta*tb<0){const f=ta/(ta-tb);o.push(new T.Vector2(ax+(bx-ax)*f,az+(bz-az)*f))}}return o};
        const poser=(ct,tr,fy,s2,co)=>{const all=ct.concat(...tr);let nn=[0,1,0];const F2=T.ShapeUtils.triangulateShape(ct,tr);if(F2.length&&pente){const f=F2[0].map(i=>[all[i].x,fy(all[i].x,all[i].y),all[i].y]);nn=nor(f[0],f[1],f[2])}const q=all.map(p=>v(p.x,fy(p.x,p.y),p.y,nn[0],nn[1],nn[2],co,p.x*ca+p.y*sa+400,-p.x*sa+p.y*ca+400,s2));for(const f of F2)I.push(q[f[0]],q[f[1]],q[f[2]])};
        try{if(pente){for(const sg of[1,-1]){const c=couper(e,sg);if(c.length>2)poser(c,[],(x,z)=>ty(x,z)+.03,sr,tc)}}
          else poser(vec(e),b.a.slice(1).map(vec),()=>yt,[aire<90||(st===3)||lum>205&&H<6?5:6,se,0,0],tc)}catch(x){}
        if(!pente&&H>8&&st===1){ // édicule et blocs de climatisation sur les immeubles
          const cx=(b.bb[0]+b.bb[2])/2,cz=(b.bb[1]+b.bb[3])/2;for(let q=0;q<Math.min(5,1+aire/160);q++){const x=cx+(hash(q+ib,3)-.5)*LL*.5,z=cz+(hash(q+ib,9)-.5)*TT*.5;if(!dedans(e,x,z)||!dedans(e,x+1,z+1))continue;const g=q===0?[1.7,1.4,2.3]:[.6,.45,.9],w=q===0?mc:[205,208,208],c4=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,d])=>[x+(a*g[0]*ca-d*g[1]*sa),z+(a*g[0]*sa+d*g[1]*ca)]),z9=[9,0,1,12];for(let i=0;i<4;i++){const A=c4[i],B2=c4[(i+1)%4],D=Math.hypot(B2[0]-A[0],B2[1]-A[1]);quad([A[0],yt,A[1]],[B2[0],yt,B2[1]],[B2[0],yt+g[2],B2[1]],[A[0],yt+g[2],A[1]],(B2[1]-A[1])/D,0,-(B2[0]-A[0])/D,w,[[0,0],[1,0],[1,1],[0,1]],z9)}quad(...c4.map(p=>[p[0],yt+g[2],p[1]]),0,1,0,w,[[0,0],[1,0],[1,1],[0,1]],z9)}}}
    });
    if(!n)return null;const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(new Int16Array(P),4));G.setAttribute('normal',new T.BufferAttribute(new Int8Array(N),4,true));G.setAttribute('color',new T.BufferAttribute(new Uint8Array(Co),4,true));G.setAttribute('aF',new T.BufferAttribute(new Uint16Array(F),2));G.setAttribute('aB',new T.BufferAttribute(new Uint8Array(B),4));G.setIndex(new T.BufferAttribute(n>65535?new Uint32Array(I):new Uint16Array(I),1));
    let y0=1e9,y1=0;for(const b of L){y0=Math.min(y0,b.y);y1=Math.max(y1,b.y+b.h+b.re)}if(!L.length){y0=0;y1=1}
    G.boundingSphere=new T.Sphere(new T.Vector3(LX*500*20,(y0+y1)/2*20,LZ*500*20),Math.hypot(LX*560,LZ*560,(y1-y0)/2)*20);G.userData={n,t:I.length/3};return G}
  // ---------- rues
  progres(.6,'Rues');
  const DR=await paquet(base+'routes.png'),RU=[];
  {let p=0;for(let j=0;j<DZ;j++)for(let i=0;i<DX;i++){const n=DR.getUint32(p,true);p+=4;const L=[],ox=X0+i*LX,oz=Z0+j*LZ;for(let k=0;k<n;k++){const r={t:DR.getUint8(p),im:DR.getUint8(p+1),pos:DR.getUint8(p+2),f:DR.getUint8(p+3),w:DR.getUint8(p+4)/10000,nom:DR.getUint16(p+5,true),X:[],Z:[],Y:[],S:[0]},m=DR.getUint8(p+7);p+=8;for(let t=0;t<m;t++){r.X.push(ox+DR.getInt32(p,true)*1e-5);r.Z.push(oz+DR.getInt32(p+4,true)*1e-5);r.Y.push(DR.getUint16(p+8,true)/20000);p+=10;if(t)r.S.push(r.S[t-1]+Math.hypot(r.X[t]-r.X[t-1],r.Z[t]-r.Z[t-1]))}adoucir(r);r.L=r.S[r.S.length-1];L.push(r)}RU.push(L)}}
  function adoucir(r){const n=r.X.length;if(n<3||r.t>4)return;const X=[r.X[0]],Z=[r.Z[0]],Y=[r.Y[0]];for(let i=1;i<n-1;i++){const la=r.S[i]-r.S[i-1],lb=r.S[i+1]-r.S[i],fa=Math.min(.42,.006/la),fb=Math.min(.42,.006/lb),p=(A,f,j)=>A[i]+(A[j]-A[i])*f,ax=p(r.X,fa,i-1),az=p(r.Z,fa,i-1),ay=p(r.Y,fa,i-1),bx=p(r.X,fb,i+1),bz=p(r.Z,fb,i+1),by=p(r.Y,fb,i+1),co=((r.X[i]-r.X[i-1])*(r.X[i+1]-r.X[i])+(r.Z[i]-r.Z[i-1])*(r.Z[i+1]-r.Z[i]))/(la*lb||1);if(co>.995){X.push(r.X[i]);Z.push(r.Z[i]);Y.push(r.Y[i]);continue}for(const t of[0,.25,.5,.75,1]){const u=(1-t)*(1-t),v=2*t*(1-t),w=t*t;X.push(u*ax+v*r.X[i]+w*bx);Z.push(u*az+v*r.Z[i]+w*bz);Y.push(u*ay+v*r.Y[i]+w*by)}}X.push(r.X[n-1]);Z.push(r.Z[n-1]);Y.push(r.Y[n-1]);r.X=X;r.Z=Z;r.Y=Y;r.S=[0];for(let i=1;i<X.length;i++)r.S.push(r.S[i-1]+Math.max(1e-7,Math.hypot(X[i]-X[i-1],Z[i]-Z[i-1])))}
  const mRue=air(new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}),'rue',{tete:'attribute vec4 aR;attribute vec3 aE;varying vec4 vR;varying vec3 vE;\n',corps:'vR=aR;vE=aE;'},{tete:'varying vec4 vR;varying vec3 vE;uniform sampler2D uBr;\n',couleur:`
    {float x=vR.x,s=vR.y,hw=vR.z,ty=floor(vR.w+.5),d=distance(cameraPosition,vPw);vec2 fw=vec2(fwidth(x),fwidth(s));float n=texture2D(uBr,vec2(x,s)*.31).r,n2=texture2D(uBr,vec2(x,s)*.045).g,n3=texture2D(uBr,vec2(s,x)*1.3).b,gr=texture2D(uBr,vec2(x,s)*4.7).b,pd=1.-smoothstep(.004,.03,max(fw.x,fw.y));vec3 c;
    if(ty<.5){float e=abs(x)-(hw-1.6),dal=floor(s*.5);c=mix(vec3(.225,.215,.198),vec3(.235,.185,.160),step(.62,fract(vE.z*.37+hw*3.17)))*(.86+.10*n+.10*n3+.22*(gr-.5)*pd)*(.95+.09*fract(sin(dal*12.9)*437.5));float j=max(smoothstep(.488,.496,abs(fract(s*.5)-.5)),0.);c*=1.-.35*j*(1.-smoothstep(.02,.12,fw.y));
      float bo=1.-smoothstep(.17,.19+fw.x,e);vec3 pi=vec3(.36,.35,.32)*(.86+.2*n3);pi*=1.-.4*smoothstep(.485,.497,abs(fract(s)-.5))*(1.-smoothstep(.02,.1,fw.y));c=mix(c,pi,bo*step(-.02,e));c*=1.-.55*(1.-smoothstep(.0,.05+fw.x,e))*step(-.3,e);c*=1.-.22*smoothstep(.17,.20,e)*(1.-smoothstep(.20,.26+fw.x,e));}
    else if(ty>4.5){c=(ty<5.5?vec3(.34,.27,.20):vec3(.30,.25,.18))*(.6+.8*n);}
    else{c=vec3(.074,.075,.080)*(.86+.10*n+.16*n2+.12*n3)*(1.+.55*(gr-.5)*pd);{float pa=smoothstep(.60,.63,texture2D(uBr,vec2(x*.10+3.1,floor(s*.16)*.137)).g)*step(.35,fract(s*.16))*step(abs(x),hw-.5);c*=1.-.12*pa;float fi=abs(texture2D(uBr,vec2(x,s)*.021+.37).r-.5);c*=1.-.20*smoothstep(.52,.70,texture2D(uBr,vec2(s,x)*.013).g)*(1.-smoothstep(.001,.003+fwidth(fi),fi))*(1.-smoothstep(.03,.12,fw.x));c*=1.+.07*(1.-smoothstep(.25,.55,abs(abs(x)-hw*.5)));c=mix(c,vec3(.115,.105,.09),(1.-smoothstep(.0,.5,hw-abs(x)))*.45*n);}float b=1.-smoothstep(.12,.5,fw.x);float w=.02+fw.x*.7;float loin=min(vE.x,vE.y);
      float ligne=0.;if(mod(vE.z,2.)>.5&&hw>2.4&&loin>8.)ligne=(1.-smoothstep(.06,.06+w,abs(x)))*step(.55,fract(s/8.));
      if(vE.z>1.5)ligne=max(ligne,1.-smoothstep(.07,.07+w,abs(abs(x)-hw+.35)));if(vE.z>1.5&&hw>4.5)ligne=max(ligne,(1.-smoothstep(.07,.07+w,abs(x)))*step(.7,fract(s/13.)));
      float pp=0.;if(ty>1.5&&loin>5.5&&loin<8.3)pp=step(.5,fract(x+.25))*step(abs(x),hw-.35);c=mix(c,vec3(.62,.62,.60),max(ligne*.85,pp*.9)*b);c*=.82+.18*smoothstep(0.,.5,hw-abs(x));}
    diffuseColor.rgb=c;diffuseColor.a=(1.-smoothstep(.62,.88,d))*(ty>4.5?1.-smoothstep(hw*.6,hw,abs(x)):1.);}`});mRue.userData.u={uBr:{value:bru}};
  const mPont=air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'pont');
  function echant(r,pas){const X=[],Z=[],S=[],Y=[];for(let i=0;i<r.X.length;i++){if(i){const l=r.S[i]-r.S[i-1],k=Math.ceil(l/pas);for(let j=1;j<k;j++){const f=j/k;X.push(r.X[i-1]+(r.X[i]-r.X[i-1])*f);Z.push(r.Z[i-1]+(r.Z[i]-r.Z[i-1])*f);Y.push(r.Y[i-1]+(r.Y[i]-r.Y[i-1])*f);S.push(r.S[i-1]+l*f)}}X.push(r.X[i]);Z.push(r.Z[i]);Y.push(r.Y[i]);S.push(r.S[i])}return{X,Z,Y,S}}
  const cote=(E,i)=>{const n=E.X.length,a=Math.max(0,i-1),b=Math.min(n-1,i+1);let tx=E.X[b]-E.X[a],tz=E.Z[b]-E.Z[a];const l=Math.hypot(tx,tz)||1;return[-tz/l,tx/l]};
  function geoRue(k){const i0=k%DX,j0=k/DX|0,ox=X0+i0*LX,oz=Z0+j0*LZ,P=[],N=[],R=[],Ee=[],I=[];let n=0;
    const rub=(r,E,hw,ty,lift,nv)=>{const c=E.X.length,t0=r.f>>3&1,t1=r.f>>4&1,div=hw>.004?4:2,m=hw*1000,sig=(r.t<=3&&r.im<=4?1:0)*((r.f&3)===0&&r.t===0?1:0)+(r.t===1||r.t===2||r.t===3?2:0);for(let q=0;q<c;q++){const o=cote(E,q);for(let a=0;a<=div;a++){const f=(a/div*2-1)*hw,x=E.X[q]+o[0]*f,z=E.Z[q]+o[1]*f;P.push(x-ox,sol(x,z)+lift,z-oz);N.push(0,1,0);R.push(f*1000,E.S[q]*1000,m,ty);Ee.push(t0?E.S[q]*1000:99,t1?(r.L-E.S[q])*1000:99,sig);n++}}
      const w=div+1,b=n-c*w;for(let q=0;q<c-1;q++)for(let a=0;a<div;a++){const p=b+q*w+a;if(ty>4&&[p,p+1,p+w,p+w+1].some(t=>solFM(P[t*3]+ox,P[t*3+2]+oz)>0))continue;I.push(p,p+1,p+w,p+1,p+w+1,p+w)}}; // au Barachois, la terre rouge remplace le chemin
    const L=RU[k].filter(r=>r.pos===0),ech=new Map();for(const r of L)ech.set(r,echant(r,.004));
    for(const r of L)if((r.t===0||r.t===4)&&(r.f&4)&&r.im<=5&&r.w>=.0035)rub(r,ech.get(r),r.w/2+.0016,0,.00010);
    for(const r of L)if(r.t>=5)rub(r,ech.get(r),r.w/2,r.t===5?5:6,.00011);
    for(const r of L)if(r.t<5)rub(r,ech.get(r),r.w/2,(r.f&4)&&r.im<=4&&r.t===0&&r.w>=.005?2:1,.00016);
    const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(new Int8Array(N.map(v=>v*127)),3,true));G.setAttribute('aR',new T.Float32BufferAttribute(R,4));G.setAttribute('aE',new T.Float32BufferAttribute(Ee,3));G.setIndex(I);G.computeBoundingSphere();return G}
  function geoPont(k){const i0=k%DX,j0=k/DX|0,ox=X0+i0*LX,oz=Z0+j0*LZ,P=[],C2=[],I=[];let n=0;const v=(x,y,z,c)=>{P.push(x-ox,y,z-oz);C2.push(c[0],c[1],c[2]);return n++},q4=(a,b,c,d)=>I.push(a,b,c,a,c,d);
    const be=[.52,.51,.48],bi=[.085,.086,.09],bl=[.66,.66,.63];
    for(const r of RU[k])if(r.pos>0&&r.t<8){const E=echant(r,.01),hw=r.w/2+(r.t>=6?.0002:.0006),c=E.X.length;let av=null,dp=0;for(let q=0;q<c;q++){const o=cote(E,q),x=E.X[q],z=E.Z[q],y=Math.max(E.Y[q],sol(x,z)+.0002)+.00012,a=(f,h,co)=>v(x+o[0]*f,y+h,z+o[1]*f,co),l=[a(-hw,0,bi),a(hw,0,bi),a(-hw,.0009,bl),a(hw,.0009,bl),a(-hw-.0002,.0009,be),a(hw+.0002,.0009,be),a(-hw-.0002,-.0011,be),a(hw+.0002,-.0011,be),a(-hw,0,be),a(hw,0,be)];
        if(av){q4(av[0],av[1],l[1],l[0]);q4(av[8],l[8],l[2],av[2]);q4(av[9],av[3],l[3],l[9]);q4(av[2],l[2],l[4],av[4]);q4(av[3],av[5],l[5],l[3]);q4(av[4],l[4],l[6],av[6]);q4(av[5],av[7],l[7],l[5]);q4(av[6],l[6],l[7],av[7])}av=l;
        dp+=q?E.S[q]-E.S[q-1]:0;const g=sol(x,z);if(dp>.028&&y-g>.0045&&q<c-1){dp=0;const t=Math.min(hw*.7,.004),d=.0007,cs=[[-t,-d],[t,-d],[t,d],[-t,d]].map(([f,e])=>[x+o[0]*f+o[1]*e,z+o[1]*f-o[0]*e]),b=cs.map(p=>v(p[0],g-.001,p[1],be)),h=cs.map(p=>v(p[0],y-.001,p[1],be));for(let i=0;i<4;i++)q4(b[i],b[(i+1)%4],h[(i+1)%4],h[i])}}}
    if(!n)return null;const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('color',new T.Float32BufferAttribute(C2,3));G.setIndex(I);G.computeVertexNormals();G.computeBoundingSphere();return G}
  // ---------- modèles Blender
  progres(.68,'Monuments');
  const MB=await paquet(base+'modeles.png'),MT=4+MB.getUint32(0,true),MD=JSON.parse(new TextDecoder().decode(new Uint8Array(MB.buffer,MB.byteOffset+4,MT-4))),gl=new GLTFLoader(),MOD={};
  for(const n in MD){const u=new Uint8Array(MB.buffer,MB.byteOffset+MT+MD[n][0],MD[n][1]).slice(),g=await gl.parseAsync(u.buffer,'');const A=[];g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(!o.isMesh)return;const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrixWorld);for(const a of Object.keys(q.attributes))if(a!=='position'&&a!=='normal')q.deleteAttribute(a);const c=o.material.color,m=q.attributes.position.count,k=new Float32Array(m*3);for(let i=0;i<m;i++){k[i*3]=c.r;k[i*3+1]=c.g;k[i*3+2]=c.b}q.setAttribute('color',new T.BufferAttribute(k,3));A.push(q)});MOD[n]=mergeGeometries(A);MOD[n].scale(.001,.001,.001)}
  const mMod=air(new T.MeshLambertMaterial({vertexColors:true}),'mod',{}, {tete:'',emis:'totalEmissiveRadiance+=diffuseColor.rgb*uNuit*.10;'});
  // terre rouge et herbe du front de mer : le même grain que le sol autour
  const mFront=air(new T.MeshLambertMaterial({vertexColors:true}),'front',{},{tete:'uniform sampler2D uBr;\n',couleur:`{vec3 k=diffuseColor.rgb;float n0=texture2D(uBr,vPw.xz*2900.).b,n1=texture2D(uBr,vPw.xz*230.).b,n2=texture2D(uBr,vPw.zx*61.).r,n3=texture2D(uBr,vPw.xz*17.).g,pr=1.-smoothstep(.01,.05,distance(cameraPosition,vPw));
    if(k.g>k.r)k=mix(vec3(.050,.075,.022),vec3(.17,.18,.075),smoothstep(.25,.75,n1*.5+n2*.5))*(.75+.8*n3)*(1.+pr*(n0-.5)*.7);
    else if(k.r>k.g*2.2)k*=vec3(.56,.70,.70)*(.72+.5*n3)*(.86+.28*n1)*(1.+pr*(n0-.5)*.55);
    else k*=.82+.36*n1;diffuseColor.rgb=k;}`,emis:'totalEmissiveRadiance+=diffuseColor.rgb*uNuit*.10;'});mFront.userData.u={uBr:{value:bru}};
  const MONUM=MONU.map(m=>{const o=new T.Mesh(MOD[m.n],m.n==='front-de-mer'?mFront:mMod);o.position.set(m.x,m.y-(m.pol?0:.0002),m.z);o.rotation.y=m.r;o.castShadow=o.receiveShadow=true;sc.add(o);if(m.loin){const q=o.clone();q.geometry=MOD[m.loin];q.visible=false;sc.add(q);o.userData.loin=q}return o});
  // ---------- flore : les plantes du labo (flore.js)
  progres(.76,'La flore du labo des plantes');
  const FL=await creerFlore({sc,base,petit,tablette,air,paquet,U,sol,X0,Z0,LX,LZ,DX,DZ,aniso});
  const M4=new T.Matrix4(),Q4=new T.Quaternion(),AY=new T.Vector3(0,1,0),v3=new T.Vector3(),s3=new T.Vector3(),kc=new T.Color();
  const BO=await creerBords({sc,base,petit,air,paquet,sol,X0,Z0,LX,LZ,DX,DZ,bru,voiture:MOD['voiture'],mMod,toitEn});
  // ---------- lampadaires
  const flaque=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,205,130,.85)');r.addColorStop(.45,'rgba(255,180,95,.32)');r.addColorStop(1,'rgba(255,170,80,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
  const mFl=new T.MeshBasicMaterial({map:flaque,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-12}),gFl=new T.PlaneGeometry(.022,.022).rotateX(-Math.PI/2);
  const mTe=new T.MeshBasicMaterial({color:0xffe2ae,transparent:true,opacity:0}),gTe=new T.BoxGeometry(.0003,.0001,.0008);
  function lampes(k){const L=[],FI=[];for(const r of RU[k]){const el=r.im>=5;let av=null;if(r.pos||r.t>2||!(r.f&4)||r.im>5||r.w<.0045)continue;const pas=r.im<=3?.030:.036;for(let s=pas*.5,q=0;s<r.L;s+=pas,q++){let i=1;while(i<r.S.length-1&&r.S[i]<s)i++;const f=(s-r.S[i-1])/Math.max(1e-7,r.S[i]-r.S[i-1]),x=r.X[i-1]+(r.X[i]-r.X[i-1])*f,z=r.Z[i-1]+(r.Z[i]-r.Z[i-1])*f,dx=r.X[i]-r.X[i-1],dz=r.Z[i]-r.Z[i-1],l=Math.hypot(dx,dz)||1,c=el?1:q%2?1:-1,nx=-dz/l*c,nz=dx/l*c,o=r.w/2+.0011,px=x+nx*o,pz=z+nz*o;if(toitEn(px,pz)>0){av=null;continue}if(el){const h=sol(px,pz);if(av)FI.push([av[0],av[1],av[2],px,h,pz]);av=[px,h,pz]}L.push([px,sol(px,pz),pz,Math.atan2(-nx,-nz),px-nx*.002,pz-nz*.002])}}
    if(!L.length)return null;const G=new T.Group(),a=new T.InstancedMesh(MOD['lampadaire'],mMod,L.length),b=new T.InstancedMesh(gFl,mFl,L.length),t=new T.InstancedMesh(gTe,mTe,L.length);a.castShadow=true;L.forEach((p,q)=>{Q4.setFromAxisAngle(AY,p[3]);M4.compose(v3.set(p[0],p[1],p[2]),Q4,s3.set(1,1,1));a.setMatrixAt(q,M4);M4.makeTranslation(p[4],p[1]+.0004,p[5]);b.setMatrixAt(q,M4);M4.compose(v3.set(p[4],p[1]+.00772,p[5]),Q4,s3.set(1,1,1));t.setMatrixAt(q,M4)});G.userData.pieds=L;a.instanceMatrix.needsUpdate=true;for(const m of[a,b,t]){m.computeBoundingSphere();G.add(m)}b.renderOrder=5;G.userData.nuit=[b,t];const fi=BO.fils(FI);if(fi)G.add(fi);return G}
  // ---------- circulation (circulation.js) : distances de sécurité, carrefours, véhicules garés évités
  const CI=creerCirculation({sc,MOD,mMod,RU,sol,petit,arret:BO.gare}),AUT=CI.AUT;
  // ---------- dalles : ce qui existe autour du joueur
  const aDalle=new Set(V.dalles),DAL=[];const RB=petit?2.0:tablette?2.7:3.4,RA=petit?1.0:tablette?1.5:2.0,RJ=petit?.18:tablette?.3:.4,RC=petit?.22:tablette?.35:.5,RG=petit?.3:.55,RD=petit?.2:.38,RR=.80,RL=petit?.4:.62,RT=petit?1.3:2.0;
  for(let j=0;j<DZ;j++)for(let i=0;i<DX;i++){const k=j*DX+i,mer=(()=>{for(let b=0;b<=128;b+=4)for(let a=0;a<=128;a+=4)if(MER[(j*128+b)*VX+i*128+a]>0)return false;return true})(),bord=(()=>{for(let b=0;b<=128;b+=2)for(let a=0;a<=128;a+=2)if(MER[(j*128+b)*VX+i*128+a]<255)return true;return false})();DAL.push({k,i,j,mer,bord,x:X0+i*LX,z:Z0+j*LZ,pas:0,sol:null})}
  const repU=(m,d)=>{m.map=ensemble.clone();m.map.repeat.set(1/DX,1/DZ);m.map.offset.set(d.i/DX,d.j/DZ);m.map.needsUpdate=true};
  progres(.84,'Ville');
  // une seule texture d'ensemble pour toutes les dalles lointaines : le décalage est dans les coordonnées
  const mE=mSol(ensemble,false),mEt=mSol(ensemble,true);
  function geoS(d,pas){const G=geoSol(d.i,d.j,pas);if(pas!==1){}return G}
  const versEns=(G,d)=>{const u=G.attributes.uv,w=new Float32Array(u.count*2);for(let q=0;q<u.count;q++){w[q*2]=(d.i+u.getX(q))/DX;w[q*2+1]=(d.j+u.getY(q))/DZ}G.userData.pr=u;G.userData.en=new T.BufferAttribute(w,2)};
  function poserSol(d,pas){const G=geoS(d,pas);versEns(G,d);if(!d.sol){d.sol=new T.Mesh(G,d.bord?mEt:mE);d.sol.position.set(d.x,0,d.z);d.sol.receiveShadow=true;d.sol.renderOrder=d.bord?-1:0;sc.add(d.sol)}else{d.sol.geometry.dispose();d.sol.geometry=G}d.pas=pas;habiller(d)}
  function habiller(d){const G=d.sol.geometry,p=d.tex&&d.tex.pret;G.setAttribute('uv',p?G.userData.pr:G.userData.en);d.sol.material=p?d.mat:(d.bord?mEt:mE)}
  for(const d of DAL)if(!d.mer)poserSol(d,4);
  const dist=(d,x,z)=>Math.hypot(clamp(x,d.x,d.x+LX)-x,clamp(z,d.z,d.z+LZ)-z);
  let enVol=0;const RX=petit?.55:1.0;
  function dalles(x,z,y,budget){ // au plus une construction lourde par image
    for(const o of MONUM){const q=o.userData.loin;if(q){const l=Math.hypot(o.position.x-x,o.position.z-z,y)>(petit?.16:.25);q.visible=l;o.visible=!l}} // modèle léger de loin
    let meilleur=null,mp=1e9;const essai=(p,f)=>{if(p<mp){mp=p;meilleur=f}};
    for(const d of DAL){const D=dist(d,x,z),h=Math.hypot(D,Math.max(0,y-.1)*.7);if(!d.mer){const pas=h<.45?1:h<1.6?2:4;if(pas!==d.pas&&(pas<d.pas||D>.6||pas===4))essai(h+(pas<d.pas?0:3),()=>poserSol(d,pas));
        if(aDalle.has(d.i+'_'+d.j)){if(h<RX&&!d.tex&&enVol<2){enVol++;const t=tx(base+'sol/'+d.i+'_'+d.j+'.webp',()=>{enVol--;if(d.tex===t){t.pret=true;d.mat=mSol(t,d.bord);habiller(d)}});d.tex=t}else if(h>RX+.5&&d.tex&&d.tex.pret){const t=d.tex,m=d.mat;d.tex=null;d.mat=null;habiller(d);t.dispose();m.dispose()}}}
      if(BAT[d.k].length){if(h<RB&&!d.bat)essai(h+.05,()=>{const m=new T.Mesh(geoBat(d.k),mBat);m.scale.setScalar(CM5);m.position.set(d.x,0,d.z);m.castShadow=m.receiveShadow=true;sc.add(m);d.bat=m;const g=geoPont(d.k);if(g){d.pont=new T.Mesh(g,mPont);d.pont.position.set(d.x,0,d.z);d.pont.castShadow=d.pont.receiveShadow=true;sc.add(d.pont)}});else if(h>RB+.8&&d.bat){sc.remove(d.bat);d.bat.geometry.dispose();d.bat=null;if(d.pont){sc.remove(d.pont);d.pont.geometry.dispose();d.pont=null}}}
      if(BAT[d.k].length){if(h<RD&&d.det===undefined)essai(h+.06,()=>{const g=geoBat(d.k,true);if(!g){d.det=null;return}const m=new T.Mesh(g,mBat);m.scale.setScalar(CM5);m.position.set(d.x,0,d.z);m.castShadow=m.receiveShadow=true;sc.add(m);d.det=m});else if(h>RD+.25&&d.det!==undefined){if(d.det){sc.remove(d.det);d.det.geometry.dispose()}d.det=undefined}}
      if(RU[d.k].length){if(h<RR&&!d.rue)essai(h+.02,()=>{const m=new T.Mesh(geoRue(d.k),mRue);m.position.set(d.x,0,d.z);m.receiveShadow=true;m.renderOrder=2;sc.add(m);d.rue=m});else if(h>RR+.5&&d.rue){sc.remove(d.rue);d.rue.geometry.dispose();d.rue=null}
        if(h<RL&&d.lam===undefined)essai(h+.3,()=>{d.lam=lampes(d.k);if(d.lam)sc.add(d.lam)});else if(h>RL+.5&&d.lam!==undefined){if(d.lam)sc.remove(d.lam);d.lam=undefined}}
      if(FL.nA(d.k)){if(h<RA&&!d.arb)essai(h+.12,()=>{d.arb=FL.loin(d.k)||1});else if(h>RA+.4&&d.arb){if(d.arb!==1)FL.ranger(d.arb);d.arb=null}if(d.arb&&d.arb!==1)d.arb.castShadow=h<.26}
      if(BO.nC(d.k)){if(h<RC&&!d.clo)essai(h+.08,()=>{const m=BO.murs(d.k);if(m)sc.add(m);d.clo=m||1});else if(h>RC+.3&&d.clo){if(d.clo!==1){sc.remove(d.clo);d.clo.geometry.dispose()}d.clo=null}if(d.clo&&d.clo!==1)d.clo.castShadow=h<.12}
      if(BO.nV(d.k)){if(h<RG&&!d.gar)essai(h+.09,()=>{d.gar=BO.autos(d.k);sc.add(d.gar)});else if(h>RG+.3&&d.gar){sc.remove(d.gar);d.gar.dispose();d.gar=null}if(d.gar){d.gar.castShadow=h<.1;}}
      if(FL.nJ(d.k)){if(h<RJ&&!d.jar)essai(h+.10,()=>{d.jar=FL.jardin(d.k)||1});else if(h>RJ+.25&&d.jar){if(d.jar!==1)FL.ranger(d.jar);d.jar=null}if(d.jar&&d.jar!==1)d.jar.castShadow=h<.1}
      const nu=U.uNuit.value>.05;if(d.lam)d.lam.userData.nuit.forEach(m=>m.visible=nu)}
    if(meilleur){meilleur();return true}return false}
  // rue la plus proche
  function rue(x,z,max=.03){let m=max,n=0;const i=Math.floor((x-X0)/LX),j=Math.floor((z-Z0)/LZ);for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=DX||jj>=DZ)continue;for(const r of RU[jj*DX+ii]){if(!r.nom)continue;for(let k=1;k<r.X.length;k++){const ax=r.X[k-1],az=r.Z[k-1],dx=r.X[k]-ax,dz=r.Z[k]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d<m){m=d;n=r.nom}}}}return n?V.noms[n]:''}
  return{interne:{FM,MONUM,RU,BAT,GR,BO,CI,FL,DAL,X0,Z0,LX,LZ,DX,DZ},V,U,sol,toitEn,bute:(x,z)=>BO.bute(x,z)||buteFM(x,z),rue,dalles,circuler:CI.circuler,voitures:AUT,garees:BO.garees,genantes:()=>CI.genantes(BO.garees,DX*DZ),arbresProches:(x,z,h)=>{FL.proches(x,z,h);BO.autosProches(x,z,DAL)},terreA,ensemble,cadre:C,MONU,dans:(x,z)=>x>X0&&x<X1&&z>Z0&&z<Z1,
    nuit(n){U.uNuit.value=n;mFl.opacity=n*.55;mTe.opacity=n},
    etat:()=>({bat:DAL.filter(d=>d.bat).length,rues:DAL.filter(d=>d.rue).length,photo:DAL.filter(d=>d.tex&&d.tex.pret).length,flore:FL.etat(),somm:DAL.reduce((a,d)=>a+(d.bat?d.bat.geometry.userData.n:0),0),autos:AUT.filter(a=>a.r).length})};
}
