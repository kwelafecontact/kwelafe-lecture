// Brume des Hauts de « Paille-en-queue » (10 déc. 2026) : nappes de brume qui s'accrochent aux ravines et aux cirques entre 700 et 2 200 m, plus épaisses côté vent (est),
// qui respirent et dérivent doucement. Chaque nappe est un petit bouquet de bouffées posées en spirale d'or ; tout est dessiné en une seule fois (instances).
// Elles s'effacent à l'approche de l'oiseau pour ne jamais l'aveugler. `?brume=0` pour couper. Mesuré dans Chromium (rendu logiciel) seulement, pas sur iPhone/iPad.
const GOLD=Math.PI*(3-Math.sqrt(5));

export function creerBrume({T,scene,W,H,KM,land,kwGeoGround,small,opts={}}){
  // opts (10 déc. 2026) : second réglage « fonds de vallée » de l'ambiance du soir ; sans opts, comportement inchangé (Hauts, 650 à 2 250 m).
  const O=Object.assign({nom:'brume',aMin:650,aMax:2250,mA:[650,1150],dA:[1900,2250],vMax:160,vent:.35,base:.14,val:.5,dy:.05,ray:0},opts);
  const RG={c:new T.Color(0xffc98a),k:0,mul:1};
  if(new RegExp('[?&]'+O.nom+'=0\\b').test(location.search))return {tick(){},nombre:()=>0,actif:false,RG};
  const RAY=O.ray||(small?4.5:6.5),CASE=.55,PAS=.12,CAP=small?420:900,PUFFS=5;
  const hash=(i,j,g)=>{let h=Math.imul(i+101,374761393)^Math.imul(j+57,668265263)^Math.imul(g+3,2246822519);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
  const lisse=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  // ---------- une bouffée : carré face à la caméra, forme et bords tirés dans le shader ----------
  const base=new T.PlaneGeometry(1,1);
  const g=new T.InstancedBufferGeometry();g.index=base.index;g.setAttribute('position',base.attributes.position);g.setAttribute('uv',base.attributes.uv);
  const aP=new Float32Array(CAP*4),aQ=new Float32Array(CAP*2);
  const attP=new T.InstancedBufferAttribute(aP,4),attQ=new T.InstancedBufferAttribute(aQ,2);attP.setUsage(T.DynamicDrawUsage);attQ.setUsage(T.DynamicDrawUsage);
  g.setAttribute('aP',attP);g.setAttribute('aQ',attQ);g.instanceCount=0;
  const mat=new T.ShaderMaterial({
    uniforms:{uT:{value:0},uCol:{value:new T.Color(0xe8f0f4)},uCam:{value:new T.Vector3()},uNear:{value:.35},uFar:{value:RAY},uMul:{value:1}},
    vertexShader:`attribute vec4 aP;attribute vec2 aQ;uniform float uT;uniform vec3 uCam;uniform float uNear,uFar,uMul;varying vec2 vUv;varying float vA;varying float vS;
    void main(){vUv=uv;vS=aQ.y;
      vec3 c=aP.xyz;c.x+=sin(uT*.045+aQ.y*6.28)*.09;c.z+=cos(uT*.037+aQ.y*4.1)*.07;
      float d=distance(uCam,c);
      float respire=.72+.28*sin(uT*.11+aQ.y*9.4);
      vA=uMul*aQ.x*respire*smoothstep(uNear,uNear*2.6,d)*(1.-smoothstep(uFar*.7,uFar,d));
      vec4 mv=viewMatrix*vec4(c,1.);mv.xy+=position.xy*aP.w;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec3 uCol;uniform float uT;varying vec2 vUv;varying float vA;varying float vS;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 p=vUv-.5;float r=length(p*vec2(1.,1.35))*2.;
      float f=n(vUv*3.2+vS*20.+uT*.012)*.6+n(vUv*7.+vS*9.-uT*.018)*.4;
      float a=smoothstep(1.,.15,r+(f-.5)*.55)*vA;if(a<.004)discard;
      gl_FragColor=vec4(uCol*(.94+.1*f),a);}`,
    transparent:true,depthWrite:false,depthTest:true});
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh);
  // ---------- où la brume s'accroche : altitude des Hauts, fonds de ravine, côté du vent ----------
  const cache=new Map();
  function nappe(i,j){const k=i+','+j;let L=cache.get(k);if(L)return L;L=[];
    const cx=(i+.15+.7*hash(i,j,1))*CASE,cz=(j+.15+.7*hash(i,j,2))*CASE,px=cx/KM+W/2,py=cz/KM+H/2;
    if(px<4||py<4||px>W-5||py>H-5){cache.set(k,L);return L;}
    const a=land(px,py);if(a<O.aMin||a>O.aMax){cache.set(k,L);return L;}
    const m=(land(px+7,py)+land(px-7,py)+land(px,py+7)+land(px,py-7))/4,val=Math.max(0,Math.min(1,(m-a)/O.vMax));   // fond de ravine ou de cirque
    const vent=lisse(380,820,px);                                                                                   // côté est, face aux alizés
    const alt=lisse(O.mA[0],O.mA[1],a)*(1-lisse(O.dA[0],O.dA[1],a));
    const p=alt*(O.base+O.val*val+O.vent*vent*(.4+.6*val));
    if(hash(i,j,3)>p){cache.set(k,L);return L;}
    const sol=Math.max(0,kwGeoGround(px,py)),dens=.5+.5*Math.min(1,p*1.5);
    for(let n=0;n<PUFFS;n++){const ang=hash(i,j,4)*6.2832+n*GOLD,rad=CASE*.42*Math.sqrt((n+.5)/PUFFS),x=cx+Math.cos(ang)*rad,z=cz+Math.sin(ang)*rad;
      const gy=Math.max(0,kwGeoGround(x/KM+W/2,z/KM+H/2));
      L.push([x,gy+O.dy+.1*hash(i,j,5+n)+.04*n,z,CASE*(.75+.45*hash(i,j,9+n)),(.28+.22*dens)*(.8+.4*hash(i,j,15+n)),hash(i,j,20+n)]);}
    cache.set(k,L);if(cache.size>5000)cache.delete(cache.keys().next().value);return L;}
  let lx=1e9,lz=1e9,total=0,t=0;
  function maj(cam,dt){
    t+=dt||.016;mat.uniforms.uT.value=t;mat.uniforms.uCam.value.copy(cam.position);
    if(scene.fog){const f=scene.fog.color;mat.uniforms.uCol.value.setRGB(Math.min(1,f.r*.55+.5*.9),Math.min(1,f.g*.55+.5*.93),Math.min(1,f.b*.55+.5*.95));if(RG.k>.001)mat.uniforms.uCol.value.lerp(RG.c,RG.k);}
    mat.uniforms.uMul.value=RG.mul;
    const cx=cam.position.x,cz=cam.position.z;if(Math.hypot(cx-lx,cz-lz)<PAS)return;lx=cx;lz=cz;
    const ci=Math.floor(cx/CASE),cj=Math.floor(cz/CASE),nc=Math.ceil(RAY/CASE);let n=0;
    const lst=[];
    for(let a=-nc;a<=nc;a++)for(let b=-nc;b<=nc;b++){if(a*a+b*b>nc*nc)continue;for(const p of nappe(ci+a,cj+b))lst.push(p);}
    lst.sort((u,v)=>Math.hypot(u[0]-cx,u[2]-cz)-Math.hypot(v[0]-cx,v[2]-cz));
    for(const p of lst){if(n>=CAP)break;aP[n*4]=p[0];aP[n*4+1]=p[1];aP[n*4+2]=p[2];aP[n*4+3]=p[3];aQ[n*2]=p[4];aQ[n*2+1]=p[5];n++;}
    g.instanceCount=n;total=n;attP.needsUpdate=true;attQ.needsUpdate=true;}
  return {tick:maj,nombre:()=>total,actif:true,mesh,RG};
}
