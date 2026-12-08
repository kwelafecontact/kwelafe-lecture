// Bassins de La Réunion (8 déc. 2026) : vasques d'eau turquoise animée (reflets sur le fond, écume au bord) entourées de rochers de basalte.
// Les positions viennent de KwFX_HYDRO.BASSINS (lieux réels) ; ici, seulement le dessin. ?bassins=0 pour revenir à l'ancienne vasque plate.
import * as T from './lib/kwworld-marcheur/three-kw.js';

export function creerBassins({scene,solKm,lieux,small}){
  const VS='varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const FS=['precision mediump float;varying vec2 vP;uniform float uT,uNuit,uPh,uSel;',
   'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
   'void main(){float r=length(vP),a=atan(vP.y,vP.x);',
   ' float R=.80+.06*sin(a*3.+uPh)+.04*sin(a*5.-uPh*1.7)+.025*sin(a*9.+uPh*2.3);',
   ' float d=clamp(1.-r/R,0.,1.);',
   ' vec3 bord=vec3(.42,.90,.84),prof=vec3(.01,.28,.42);',
   ' vec3 c=mix(bord,prof,smoothstep(.0,.62,d));',
   ' vec2 q=vP*7.;float k=sin(q.x+uT*1.1+sin(q.y*1.3+uT*.7))+sin(q.y*1.7-uT*.9+sin(q.x*1.1))+sin((q.x+q.y)*.9+uT*.6);',
   ' float cau=pow(max(0.,k*.33+.5),5.)*(.35+.65*smoothstep(.0,.5,d));',
   ' c+=vec3(.55,.95,.9)*cau*.55;',
   ' float vag=smoothstep(.04,.0,abs(r-R*.95-.01*sin(uT*1.4+a*6.)))*.4;',
   ' float mouss=smoothstep(.1,.0,d);',
   ' c=mix(c,vec3(.94,1.,.98),clamp(vag+mouss*.16,0.,1.));',
   ' float sp=step(.985,h(floor(vP*34.)+floor(uT*2.)))*smoothstep(.1,.4,d)*.8;c+=vec3(sp);',
   ' c*=1.-.62*uNuit;c=mix(c,c*vec3(1.25,1.2,.9),uSel);',
   ' float al=smoothstep(R,R-.05,r)*.94;if(al<.01)discard;gl_FragColor=vec4(c,al);}'].join('\n');
  const mats=[],groupe=new T.Group();groupe.name='bassins';scene.add(groupe);
  const sorties=[];
  const rochers=[];
  lieux.forEach((b,bi)=>{
    const r=b.r,N=small?10:16,ys=[solKm(b.x,b.z)];
    for(let k=0;k<8;k++){const a=k/8*Math.PI*2;ys.push(solKm(b.x+Math.cos(a)*r*.8,b.z+Math.sin(a)*r*.8));}
    ys.sort((p,q)=>p-q);const y=Math.max(0,ys[Math.floor(ys.length*.5)])+.0007;
    const m=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,uniforms:{uT:{value:0},uNuit:{value:0},uPh:{value:bi*1.7},uSel:{value:0}},polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
    const g=new T.CircleGeometry(1,40),me=new T.Mesh(g,m);me.rotation.x=-Math.PI/2;me.position.set(b.x,y,b.z);me.renderOrder=3;me.name='bassin-'+b.id;
    me.scale.setScalar(r/.8);   // le bord de l'eau est à 0,8 du disque : il tombe pile au rayon de la vasque
    groupe.add(me);mats.push(m);sorties.push({id:b.id,x:b.x,z:b.z,y,r});
    // rochers de basalte sur le bord (graine fixe : toujours les mêmes)
    let s=(bi+1)*2654435761>>>0;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
    for(let k=0;k<N;k++){const a=k/N*Math.PI*2+rnd()*.35,rr=r*(.98+rnd()*.28),x=b.x+Math.cos(a)*rr,z=b.z+Math.sin(a)*rr,gy=solKm(x,z);
      if(gy<=0&&y<=.001&&rnd()<.5)continue;const sz=r*(.07+rnd()*.1);rochers.push([x,Math.max(gy,y-.0006)+sz*.25,z,sz,rnd()*6.28,.7+rnd()*.5,.78+rnd()*.5]);}
  });
  if(rochers.length){
    const geo=new T.IcosahedronGeometry(1,0),mat=new T.MeshLambertMaterial({color:0xffffff});
    const im=new T.InstancedMesh(geo,mat,rochers.length),M=new T.Matrix4(),Q=new T.Quaternion(),S=new T.Vector3(),P=new T.Vector3(),C=new T.Color();
    rochers.forEach((o,i)=>{Q.setFromEuler(new T.Euler(o[4]*.4,o[4],o[4]*.3));S.set(o[3]*o[5],o[3]*.7,o[3]*o[6]);P.set(o[0],o[1],o[2]);M.compose(P,Q,S);im.setMatrixAt(i,M);const v=.13+.12*((i*37)%11)/11;C.setRGB(v,v*.97,v*.95);im.setColorAt(i,C);});
    im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.frustumCulled=false;im.name='bassins-rochers';groupe.add(im);
  }
  return {liste:sorties,
    maj(t,nuit){for(const m of mats){m.uniforms.uT.value=t;m.uniforms.uNuit.value=nuit||0;}},
    nombre:()=>mats.length};
}
