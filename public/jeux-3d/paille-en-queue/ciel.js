import * as T from './lib/kwworld-marcheur/three-kw.js';
// Dôme de ciel de « Paille-en-queue » : dégradé, soleil, nuages qui dérivent. Les couleurs viennent de VOL.ciel (cœur KwFX).
export function creerCiel({scene,small}){
 const U={uZen:{value:new T.Color()},uHor:{value:new T.Color()},uSun:{value:new T.Color()},uDir:{value:new T.Vector3(0,1,0)},uT:{value:0},uDore:{value:0},uCov:{value:.3},uP:{value:new URLSearchParams(location.search).get('peint')==='1'?1:0}};
 const mat=new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,depthTest:false,fog:false,
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vP;uniform vec3 uZen,uHor,uSun,uDir;uniform float uT,uDore,uCov,uP;
  float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<${small?3:5};i++){s+=a*no(p);p=p*2.03+vec2(11.3,7.1);a*=.5;}return s;}
  void main(){vec3 d=normalize(vP);float h=d.y;
   vec3 col=mix(uHor,uZen,pow(clamp(h,0.,1.),.5));
   float sd=max(dot(d,normalize(uDir)),0.);
   col+=uSun*(pow(sd,8.)*.22+pow(sd,60.)*.5*(.6+uDore));
   col=mix(col,uSun,smoothstep(.9995,.9999,sd));
   // nuages : plan projeté sur le ciel, dérive lente, effacés près de l'horizon
   vec2 uv=d.xz/(max(h,0.)+.18)*1.6+vec2(uT*.012,uT*.005);
   float n=fbm(uv)*.8+fbm(uv*2.7+uT*.01)*.2;
   float c=smoothstep(.62-uCov*.26,.86-uCov*.2,n)*smoothstep(.0,.16,h);
   vec3 cc=mix(vec3(.88,.91,.96),vec3(1.),smoothstep(.3,.9,n));
   cc=mix(cc,uSun*1.1,uDore*.45*(.4+sd))+uSun*pow(sd,12.)*.35;
   if(uP>.5){
    // style peint (?peint=1) : gros cumulus aux bords nets, dessus éclairé, ventre bleuté, ombrage en 3 paliers
    float e0=.60-uCov*.24;
    c=smoothstep(e0,e0+.05,n)*smoothstep(.0,.16,h);
    vec2 sv=normalize(uDir.xz+vec2(1e-4))*.09;
    float nl=fbm(uv+sv)*.8+fbm((uv+sv)*2.7+uT*.01)*.2;
    float lit=clamp((n-nl)*6.+.5,0.,1.);
    lit=floor(lit*3.+.5)/3.;
    cc=mix(vec3(.58,.69,.90),vec3(1.,.99,.95),lit);
    cc=mix(cc,uSun*1.1,uDore*.4*(.4+sd));
    col=mix(col,cc,c*.97);
   } else
   col=mix(col,cc,c*.85);
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`});
 const m=new T.Mesh(new T.SphereGeometry(9,small?20:36,small?12:20),mat);m.renderOrder=-100;m.frustumCulled=false;scene.add(m);
 const tc=new T.Color();
 return {cov(v){U.uCov.value=v;},maj(c,cam,t){m.position.copy(cam.position);U.uZen.value.setHex(c.zenith);U.uHor.value.setHex(c.brume);U.uSun.value.setHex(c.soleil);
   U.uDir.value.set(c.pos[0],c.pos[1],c.pos[2]);U.uT.value=t;U.uDore.value=c.dore;}};
}
