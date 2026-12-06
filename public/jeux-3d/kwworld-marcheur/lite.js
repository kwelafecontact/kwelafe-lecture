import * as T from './three-kw.js';
// KwWalker World (étape 1) : relief, mer et marche. Monde léger, construit sans le moteur KwWorld.
const W=1280,H=1024,KM=.0714,EX=1.35;
const q=new URLSearchParams(location.search),libre=q.has('libre'),startPlace=q.get('place')||(libre?'saint-denis':'saint-paul');
const small=Math.min(innerWidth,innerHeight)<700||/iPhone|iPad|Android/.test(navigator.userAgent);
const places={"saint-denis": [-20.8789, 55.4481], "saint-pierre": [-21.3393, 55.4781], "saint-paul": [-21.0097, 55.2708], "saint-benoit": [-21.0339, 55.7126], "le-tampon": [-21.2781, 55.5173], "saint-andre": [-20.9614, 55.65], "saint-louis": [-21.2866, 55.4119], "le-port": [-20.9372, 55.2917], "sainte-marie": [-20.8975, 55.5497], "sainte-suzanne": [-20.9092, 55.6078], "bras-panon": [-20.9986, 55.6844], "salazie": [-21.0275, 55.5378], "la-plaine-des-palmistes": [-21.1333, 55.6333], "sainte-rose": [-21.1275, 55.7944], "saint-philippe": [-21.3586, 55.7678], "saint-joseph": [-21.3786, 55.6189], "petite-ile": [-21.3547, 55.5683], "entre-deux": [-21.2436, 55.4719], "l-etang-sale": [-21.2667, 55.3333], "les-avirons": [-21.2417, 55.3342], "cilaos": [-21.1333, 55.4708], "saint-leu": [-21.1708, 55.2889], "trois-bassins": [-21.1056, 55.3039], "la-possession": [-20.9267, 55.3361]};
Object.assign(places,{'gillot':[-20.89,55.5164],'bois-rouge':[-20.934225,55.637512],'gol':[-21.286,55.394],'pierrefonds':[-21.3217,55.4256],'hell-bourg':[-21.064,55.519],'riviere-st-louis':[-21.259,55.441],'palmiste-rouge':[-21.17,55.48],'bourg-murat':[-21.203,55.574],'petite-plaine':[-21.112,55.624],'plateau-caillou':[-21.031,55.26],'colimacons':[-21.139,55.30],'stella':[-21.20,55.30],'grand-brule':[-21.238,55.797],'bois-blanc':[-21.184,55.824],'vincendo':[-21.375,55.67],'dos-dane':[-20.99,55.383],'les-makes':[-21.21,55.406],'takamaka':[-21.083,55.615],'volcan':[-21.244,55.714]});
function geo(id){const [lat,lon]=places[id],tx=(lon+180)/360*2048,ty=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2048;return [(tx-1337)*256-100,(ty-1145)*256];}
const status=document.getElementById('st');
const r=new T.WebGLRenderer({antialias:!small,powerPreference:'high-performance'});
r.setPixelRatio(Math.min(devicePixelRatio,small?1.25:1.5));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;
document.body.prepend(r.domElement);
const s=new T.Scene();s.background=new T.Color('#9fd3ea');s.fog=new T.Fog(0xa9d4ea,3.5,13.5);
const c=new T.PerspectiveCamera(55,1,.0004,14);
const hemi=new T.HemisphereLight(0xe4f4ff,0x596040,1.65);s.add(hemi);
const sun=new T.DirectionalLight(0xffeed4,2.1);sun.position.set(-45,65,-40);s.add(sun);
const l=new T.TextureLoader();
const [rel,tex,coast]=await Promise.all([l.loadAsync('rel.png'),l.loadAsync('tex.jpg'),l.loadAsync('coast.png')]);
coast.colorSpace=T.NoColorSpace;coast.minFilter=T.LinearFilter;coast.magFilter=T.LinearFilter;
tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());
const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(rel.image,0,0);
const rgba=ctx.getImageData(0,0,W,H).data,h=new Float32Array(W*H);for(let i=0;i<h.length;i++)h[i]=(rgba[4*i]*256+rgba[4*i+1])/10-4400;
rel.dispose();cv.width=cv.height=1;
function sample(x,y){x=Math.max(0,Math.min(W-1.001,x));y=Math.max(0,Math.min(H-1.001,y));const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,i=b*W+a;return(h[i]*(1-u)+h[i+1]*u)*(1-v)+(h[i+W]*(1-u)+h[i+W+1]*u)*v;}
function land(x,y){return sample(Math.max(0,Math.min(W-1.001,x)),Math.max(0,Math.min(H-1.001,y)));}
function xyz(x,y,offset=.025){return new T.Vector3((x-W/2)*KM,Math.max(0,land(x,y))*EX/1000+offset,(y-H/2)*KM);}
const mat=new T.MeshStandardMaterial({map:tex,roughness:.93,vertexColors:true});
// KwTerrain HD 2.3: material detail only; original elevation and UV mapping unchanged.
const terrainHDUniforms={kwTerrainAmount:{value:0},kwTerrainDetail:{value:0}};
mat.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,terrainHDUniforms);
 shader.vertexShader='varying vec3 kwGroundPosition;\n'+shader.vertexShader;
 shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkwGroundPosition=position;');
 shader.fragmentShader=`varying vec3 kwGroundPosition;
 uniform float kwTerrainAmount,kwTerrainDetail;
 float kwHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float kwNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kwHash(i),kwHash(i+vec2(1,0)),f.x),mix(kwHash(i+vec2(0,1)),kwHash(i+vec2(1,1)),f.x),f.y);}
 `+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(kwTerrainAmount>0.001){
 vec3 gp=kwGroundPosition;
 vec3 gn=normalize(cross(dFdx(gp),dFdy(gp)));
 float slope=1.-abs(gn.y);
 float land=smoothstep(.002,.035,gp.y);
 float rock=smoothstep(.12,.48,slope)*land;
 float nearCoast=land*(1.-smoothstep(.035,.13,gp.y))*(1.-rock);
 float green=smoothstep(-.02,.08,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
 float dark=1.-smoothstep(.055,.20,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
 float basalt=max(rock,dark*(1.-green)*smoothstep(.5,1.8,gp.y))*land;
 float sand=nearCoast*(1.-green)*smoothstep(.14,.35,diffuseColor.r);
 float fields=green*(1.-rock)*land*(1.-smoothstep(.25,.95,gp.y));
 float n=kwNoise(gp.xz*7.);float n2=kwNoise(gp.xz*31.+vec2(17.,8.));
 float fade=1.-smoothstep(22.,110.,distance(cameraPosition,gp));
 float grain=(n-.5)*.11+(n2-.5)*.10*fade*kwTerrainDetail;
 vec3 base=diffuseColor.rgb;
 vec3 stone=base*vec3(.84,.80,.77)*(1.+grain*3.);
 vec3 beach=base*vec3(1.13,1.07,.91);
 vec3 farm=base*(1.+(n-.5)*.12);
 vec3 mixed=mix(base,stone,basalt*.55);mixed=mix(mixed,beach,sand*.35);mixed=mix(mixed,farm,fields*.5);
 diffuseColor.rgb=mix(base,mixed*(1.+grain*land),kwTerrainAmount);
 }`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=clamp(roughnessFactor+(kwNoise(kwGroundPosition.xz*7.)-.5)*.12*kwTerrainAmount,.65,1.);`);
};
mat.customProgramCacheKey=()=> 'kwTerrainHD23';
terrainHDUniforms.kwTerrainAmount.value=small?.6:.9;terrainHDUniforms.kwTerrainDetail.value=small?0:.5;
// Sol de l'île : module du cœur de KwFX (commun/kwelafe-fx-sol.js), jamais copié dans le jeu.
await new Promise(ok=>{const sc=document.createElement('script');sc.src='../commun/kwelafe-fx-sol.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
const solKw=(q.get('sol')==='0'||!window.KwFX_SOL)?null:window.KwFX_SOL.appliquer(T,r,mat,{petit:small,metre:.001,exageration:EX});
let mesh;
(function build(){const stride=small?3:2,sx=Math.floor((W-1)/stride),sy=Math.floor((H-1)/stride),g=new T.PlaneGeometry((W-1)*KM,(H-1)*KM,sx,sy);g.rotateX(-Math.PI/2);const p=g.attributes.position;
for(let y=0;y<=sy;y++)for(let x=0;x<=sx;x++){const i=y*(sx+1)+x,px=x*(W-1)/sx,py=y*(H-1)/sy,m=sample(px,py);p.setXYZ(i,(px-W/2)*KM,m>0?m*EX/1000:m*.15/1000,(py-H/2)*KM);}
g.computeVertexNormals();const colors=new Float32Array(p.count*3);
for(let y=0;y<=sy;y++)for(let x=0;x<=sx;x++){const i=y*(sx+1)+x,px=x*(W-1)/sx,py=y*(H-1)/sy,m=sample(px,py);let occ=0;if(m>0){occ=Math.max(0,sample(px+6,py)-m)+Math.max(0,sample(px-6,py)-m)+Math.max(0,sample(px,py+6)-m)+Math.max(0,sample(px,py-6)-m);}colors.fill(1-Math.min(.28,occ/1800),i*3,i*3+3);}
g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeBoundingSphere();mesh=new T.Mesh(g,mat);s.add(mesh);})();
function kwGeoGround(x,y){if(!mesh)return Math.max(0,land(x,y))*EX/1000;const g=mesh.geometry,attr=g.attributes.position;const nx=g.parameters.widthSegments,ny=g.parameters.heightSegments;const px=Math.max(0,Math.min(nx-1e-6,x/(W-1)*nx)),py=Math.max(0,Math.min(ny-1e-6,y/(H-1)*ny)),ix=Math.floor(px),iy=Math.floor(py),u=px-ix,v=py-iy,i=iy*(nx+1)+ix;const a=attr.getY(i),b=attr.getY(i+nx+1),d=attr.getY(i+1),e=attr.getY(i+nx+2);return u+v<=1?a+(d-a)*u+(b-a)*v:e+(b-e)*(1-u)+(d-e)*(1-v);}
const oceanUniforms={uTime:{value:0},uCoast:{value:coast},uSize:{value:new T.Vector2((W-1)*KM,(H-1)*KM)},uDetail:{value:1},uMotion:{value:1},uSunDir:{value:new T.Vector3(-.5,.75,-.4).normalize()},uDay:{value:1},uPremium:{value:1},uRough:{value:1},uWaterHD:{value:0},uWaterFine:{value:0}};
const oceanMat=new T.ShaderMaterial({uniforms:oceanUniforms,vertexShader:`varying vec3 vWorld; void main(){vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`varying vec3 vWorld; uniform float uTime,uDetail,uMotion,uDay,uPremium,uRough,uWaterHD,uWaterFine; uniform vec3 uSunDir; uniform vec2 uSize; uniform sampler2D uCoast;
void main(){vec2 p=vWorld.xz;vec2 uv=vec2(p.x/uSize.x+.5, .5-p.y/uSize.y);vec3 data=vec3(1.,1.,0.);if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.))))data=texture2D(uCoast,uv).rgb;
float shore=data.r*4.;float depth=data.g;float t=uTime*uMotion;float fd=1.-smoothstep(.10,.85,length(cameraPosition-vWorld));float a=sin(dot(p,vec2(8.,4.))-t*1.7);float b=sin(dot(p,vec2(-3.,12.))+t*1.1);float w=a*.55+b*.30+sin(dot(p,vec2(17.,-11.))-t*2.2)*.15*uDetail*fd;
vec3 deep=vec3(.012,.105,.19);vec3 mid=vec3(.015,.29,.40);vec3 shallow=vec3(.04,.65,.58);float nearSea=(1.-smoothstep(.02,1.8,shore))*(1.-smoothstep(.05,.4,depth));vec3 col=mix(deep,mid,(1.-smoothstep(.1,1.,depth))*.8);col=mix(col,shallow,nearSea*.85);
float foam=(1.-smoothstep(.035,.22,shore))*mix(.42,smoothstep(.15,.83,sin(shore*42.-t*2.+w*.8)),fd);foam*=1.-data.b;col=mix(col,vec3(.78,.93,.91),foam*.72);
float ripple=sin(dot(p,vec2(38.,27.))-t*3.1)*cos(dot(p,vec2(-21.,43.))+t*2.7);float lace=pow(max(0.,sin(p.x*29.+sin(p.y*18.+t)*2.)*sin(p.y*24.+cos(p.x*17.-t))),5.);col+=uPremium*uDetail*nearSea*lace*fd*vec3(.07,.13,.10)*uDay;vec3 n=normalize(vec3((a*.13+ripple*.035*fd*uPremium*uDetail)*uRough,1.,b*.12*uRough));vec3 eye=normalize(cameraPosition-vWorld);vec3 light=normalize(uSunDir);float spec=pow(max(dot(n,normalize(eye+light)),0.),90.);float fres=pow(1.-max(dot(n,eye),0.),4.);
// KwAdvanced Water: bounded coastal optics, analytic wave slopes and foam.
float hd=uWaterHD;float fine=uWaterFine;float k1=dot(p,vec2(4.2,2.1))-t*1.35;float k2=dot(p,vec2(-2.8,6.0))-t*1.8;
vec2 slope=vec2(4.2,2.1)*cos(k1)*.025+vec2(-2.8,6.)*cos(k2)*.018;
vec3 wn=normalize(vec3(-slope.x*uRough,1.,-slope.y*uRough));n=normalize(mix(n,wn,hd*.75));
float wf=.02+.98*pow(1.-clamp(dot(n,eye),0.,1.),5.);fres=mix(fres,wf,hd);
float sp=pow(max(dot(n,normalize(eye+light)),0.),mix(140.,35.,clamp((uRough-1.)/.65,0.,1.)));spec=mix(spec,sp,hd);spec*=mix(.55,1.,fd);
float shoal=(1.-smoothstep(.015,.20,depth))*(1.-smoothstep(.12,1.3,shore))*(1.-data.b);
vec2 q=p*18.+vec2(sin(k1),cos(k2))*.7;float net=pow(1.-abs(sin(q.x+sin(q.y)*1.6)*sin(q.y+cos(q.x)*1.4)),9.);
vec3 bed=mix(vec3(.055,.34,.30),vec3(.39,.55,.37),.5+.5*sin(p.x*7.+sin(p.y*9.)));
col=mix(col,bed+net*.13*fine*fd,hd*shoal*(1.-wf)*.48);
float breaker=(1.-smoothstep(.04,.40,shore))*(1.-data.b)*mix(.30,smoothstep(.62,.95,sin(shore*31.-t*2.7+sin(k1)*.8)),fd);
col=mix(col,vec3(.72,.89,.87),hd*breaker*.65);col+=hd*wf*vec3(.025,.065,.09)*uDay;col*=mix(.12,1.,uDay);col+=mix(vec3(.30,.43,.65),vec3(.65,.55,.35),uDay)*spec*mix(.28,.6,uDay)+vec3(.06,.12,.17)*fres*mix(.18,1.,uDay)+w*.018*mix(.15,1.,uDay);gl_FragColor=vec4(max(col,vec3(0.)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});

oceanUniforms.uWaterHD.value=small?0:1;oceanUniforms.uDetail.value=small?.5:1;
const sea=new T.Mesh(new T.PlaneGeometry(2000,2000),oceanMat);sea.rotation.x=-Math.PI/2;sea.position.y=-.008;sea.frustumCulled=false;s.add(sea);
function kwSegDistance(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);}
function resize(){r.setSize(innerWidth,innerHeight);c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
const host={sol:solKw,T,s,c,r,el:r.domElement,KM,W,H,EX,places,geo,xyz,land,kwGeoGround,kwNearbyRoads:()=>[],kwSegDistance,kwGeoTiles:new Map(),kwGeoRecord:()=>[0,0,0,0,0],
  hemi,sun,oceanUniforms,extra:[],worldTarget:new T.Vector3(),az:0,elev:.4,dist:10,draw(){r.render(s,c);},active:false,tick:null,guard:null,camera:null};
window.__KwWalkerHost=host;
const clock=new T.Clock();
r.setAnimationLoop(()=>{const e=clock.getElapsedTime();oceanUniforms.uTime.value=e;
  if(host.active){try{host.tick&&host.tick(e);host.guard&&host.guard();host.camera&&host.camera();}catch(err){console.error(err)}}
  for(const f of host.extra){try{f(e)}catch(err){console.error(err)}}
  r.render(s,c);});
window.addEventListener('webglcontextlost',ev=>{ev.preventDefault();});
window.dispatchEvent(new Event('kwworld-host-ready'));
document.getElementById('load')?.remove();
setTimeout(()=>{try{window.KwWalker.enter({place:places[startPlace]?startPlace:'saint-paul'});}catch(err){console.error(err)}
  if(!libre)import('./survie.js').then(m=>m.startSurvie(host)).catch(err=>console.error(err));},60);
