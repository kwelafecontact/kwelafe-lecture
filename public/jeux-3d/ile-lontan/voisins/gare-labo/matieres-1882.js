/* Les matières des décors de 1880, réunies pour une seule carte (chemin.js) : la gare de bois (bois.js), la marine (marine.js) et le Barachois (barachois.js), dont elles reprennent les dessins à l'identique.
   Chaque décor garde son propre repère : uZ ramène un point de la carte dans ce repère, uO y place l'œil. */
const BRUIT = 'float h_(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y);}\n', CE = `vec3 ce_(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h_(i+g),h_(i+g+37.))*.75+.12;float d=length(g+o-f);if(d<a){b=a;a=d;k=h_(i+g+71.);}else if(d<b)b=d;}return vec3(a,b-a,k);}\n`;
const SORTE = { port: { 0: [.94, 0], 5: [.62, .35], 7: [.12, 0], 9: [.6, 0], 10: [.66, 0], 11: [.95, 0], 12: [.95, 0], 13: [.55, 0], 14: [.9, 0], 15: [.9, 0] }, marine: { 0: [.94, 0], 5: [.62, .35], 7: [.10, 0], 9: [.6, 0], 10: [.66, 0], 11: [.95, 0], 12: [.95, 0], 13: [.55, 0], 14: [.9, 0], 15: [.9, 0], 16: [.93, 0], 17: [.42, 0] }, gare: { 5: [.72, .25], 6: [.62, .15], 7: [.25, 0], 12: [.42, .85], 13: [.40, .30], 14: [.27, .95] } };
const POSE = '#include <begin_vertex>\n{vec4 q_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq_=instanceMatrix*q_;\n#endif\nw_=(uZ*modelMatrix*q_).xyz;}';
const PEINT = {
marine: `
{float bois=step(2.5,vR.z)*step(vR.z,3.5),mur=step(.5,vR.z)*step(vR.z,1.5),pi=1.-step(.5,vR.z),tu=step(15.5,vR.z)*step(vR.z,16.5),ba=step(3.5,vR.z)*step(vR.z,4.5);vec3 a=abs(o_);float u=a.x>a.z?w_.z:w_.x;vec2 k=a.y>.6?w_.xz:vec2(u,w_.y);
float g=n_(k*.9)*.6+n_(k*3.7)*.4,f=n_(k*17.),v=n_(vec2(u*34.,w_.y*1.9))*.6+n_(vec2(u*90.,w_.y*4.))*.4;
diffuseColor.rgb*=1.+pi*((f-.5)*.34+(n_(k*47.)-.5)*.26+(n_(k*.33)-.5)*.34)+bois*(v-.5)*.34+(tu+ba)*((n_(w_.xz*3.1)-.5)*.35+(n_(k*41.)-.5)*.30);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.050,.040),tu*smoothstep(.50,.80,n_(w_.xz*.8)*.55+n_(w_.xz*5.)*.45)*.62);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.31,.22),(tu*.45+ba*.35)*smoothstep(.70,.80,n_(w_.xz*7.+9.)));
if(mur>.5){float loin=1.-smoothstep(16.,60.,length(w_-cameraPosition));vec3 c=ce_(k*vec2(3.9,5.2)+.55*vec2(n_(k*2.),n_(k*2.+9.)));float pierre=smoothstep(.0,.13+.12*n_(k*6.),c.y);
float use_=smoothstep(.60,.76,n_(k*.55+3.)*.55+n_(k*2.3)*.30+.30*(1.-smoothstep(.0,1.3,w_.y))+.10*f);
diffuseColor.rgb*=1.+(g-.5)*.24+(f-.5)*.10+(n_(vec2(u*2.6,w_.y*.35))-.5)*.22;
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.235,.205,.16),vec3(.155,.148,.142)*(.55+.95*c.z),pierre)*(.72+.56*f)*(.85+.3*n_(k*29.)),use_*.9);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.165,.11),.45*(1.-smoothstep(.05,.8,w_.y+.7*(g-.5))));
hm_=(pierre*(.5+.5*sqrt(max(0.,1.-c.x)))*mix(.0012+.002*n_(k*.8),.020,use_)+.009*f+.005*n_(k*39.)+.016*n_(k*6.))*loin;mu_=1.;}
if(pi>.5){hm_=.006*f;mu_=1.-smoothstep(10.,30.,length(w_-cameraPosition));}}`,
port: `
{float bois=step(2.5,vR.z)*step(vR.z,3.5),mur=step(.5,vR.z)*step(vR.z,1.5),pi=1.-step(.5,vR.z),so=step(7.5,vR.z)*step(vR.z,8.5);vec3 a=abs(o_);float u=a.x>a.z?w_.z:w_.x;vec2 k=a.y>.6?w_.xz:vec2(u,w_.y);
float g=n_(k*.9)*.6+n_(k*3.7)*.4,f=n_(k*17.),v=n_(vec2(u*34.,w_.y*1.9))*.6+n_(vec2(u*90.,w_.y*4.))*.4;
diffuseColor.rgb*=1.+pi*((f-.5)*.34+(n_(k*47.)-.5)*.26+(n_(k*.33)-.5)*.34)+bois*(v-.5)*.34+mur*((g-.5)*.22+(n_(vec2(u*2.6,w_.y*.35))-.5)*.20*(1.-step(.6,a.y)))+so*((n_(k*.5)-.5)*.35+(f-.5)*.25+(n_(k*41.)-.5)*.25);
float pied=1.-smoothstep(.15,1.5,w_.y+.9*(g-.5));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.43,.36),pi*pied*.85);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.27,.19),mur*.34*(1.-smoothstep(3.,4.6,w_.y+.8*(g-.5))));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.09,.06),bois*.55*(1.-smoothstep(.2,.9,w_.y+.4*(g-.5))));}`,
gare: `
{float bois=step(2.5,vR.z)*step(vR.z,4.5),mur=step(.5,vR.z)*step(vR.z,1.5),fer=step(12.5,vR.z)*step(vR.z,13.5);vec3 a=abs(o_);float u=a.x>a.z?w_.z:w_.x;
float v=n_(vec2(u*46.,w_.y*1.7))*.6+n_(vec2(u*140.,w_.y*4.))*.4,g=n_(vec2(u,w_.y)*1.3)*.6+n_(vec2(u,w_.y)*5.1)*.4;
float pied=(1.-smoothstep(-.1,1.1,w_.y+.4*(g-.5)));
diffuseColor.rgb*=1.+bois*(a.y>.4?(n_(w_.xz*vec2(9.,3.))-.5)*.42+(n_(w_.xz*1.1)-.5)*.30:(v-.5)*.30+(g-.5)*.16);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.235,.165),(bois*(1.-step(.4,a.y))*.42+mur*.38)*pied);
diffuseColor.rgb*=1.+mur*((g-.5)*.16+(n_(vec2(u*3.,w_.y*.5))-.5)*.10);
{float so=step(7.5,vR.z)*step(vR.z,8.5);vec2 k=w_.xz;diffuseColor.rgb*=1.+so*((n_(k*.37)-.5)*.5+(n_(k*2.3)-.5)*.28+(n_(k*11.)-.5)*.30+(n_(k*34.)-.5)*.2);}diffuseColor.rgb*=1.+fer*((g-.5)*.5);diffuseColor.rgb+=fer*vec3(.045,.036,.026)*pied*.8;}` };
const RELIEF = '#include <normal_fragment_maps>\nif(mu_>0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float d=dot(sx,r1);vec2 q=vec2(dFdx(hm_),dFdy(hm_))*mu_;normal=normalize(abs(d)*normal-sign(d)*(q.x*r1+q.y*r2));}';
const SOL = {
port: `{float y=-w_.z,a=y<130.?mix(-76.8,-78.,(y-121.)/9.):y<141.?mix(-78.,-80.4,(y-130.)/11.):y<165.?mix(-80.4,-86.4,(y-141.)/24.):mix(-86.4,-89.2,(y-165.)/13.5);if(y>119.&&y<178.&&w_.x>a-.5&&w_.x<a+9.&&w_.y>-1.2)discard;}/* le terrain s'arrête sous la margelle du quai */
vec2 p=w_.xz;float g=n_(p*.11)*.55+n_(p*.43)*.45,f=n_(p*2.1),q=n_(p*9.),r=n_(p*31.);
vec3 te=vec3(.46,.375,.27)*(.74+.3*g+.2*(f-.5)+.18*(q-.5)+.14*(r-.5));
vec3 he=mix(vec3(.17,.175,.07),vec3(.36,.30,.15),smoothstep(.25,.8,g*.6+q*.4))*(.72+.55*r);
float haut=smoothstep(3.5,5.2,w_.y+1.6*(f-.5));float touffe=smoothstep(.60,.74,n_(p*.62)*.55+f*.3+.15*g)*step(2.2,w_.y);
float ville=smoothstep(-172.,-205.,w_.x+22.*(g-.5)+8.*(f-.5))*smoothstep(1.9,2.5,w_.y);te=mix(te,he*1.05,max(max(haut,touffe*.75),ville*smoothstep(.30,.52,g*.5+f*.5)));
vec3 gr=mix(vec3(.21,.20,.185),vec3(.36,.335,.29),q)*(.7+.6*r);float gal=smoothstep(.45,.62,n_(p*5.3)*.6+r*.4);gr=mix(gr,vec3(.30,.27,.22)*(.8+.4*f),1.-gal*.8);
te=mix(gr,te,smoothstep(.55,1.7,w_.y+.7*(f-.5)));
te*=mix(.50,1.,smoothstep(.02,.42,w_.y+.12*(f-.5)));
diffuseColor.rgb=te;`,
marine: `vec2 p=w_.xz;float g=n_(p*.11)*.55+n_(p*.43)*.45,f=n_(p*2.1),q=n_(p*9.),r=n_(p*31.),y=-w_.z;
vec3 te=vec3(.40,.315,.215)*(.74+.3*g+.2*(f-.5)+.18*(q-.5)+.16*(r-.5));vec3 he=mix(vec3(.15,.165,.06),vec3(.34,.29,.14),smoothstep(.25,.8,g*.6+q*.4))*(.72+.55*r);
float ms=-.2588*p.x+.9659*y,enc=smoothstep(.0,.4,ms)*step(-46.,p.x)*step(p.x,.1);
float cour=enc*(1.-smoothstep(5.,9.,abs(p.x+4.)))+enc*(1.-smoothstep(2.,5.,ms-1.));float av=1.-smoothstep(4.6,5.4,abs(p.x-15.2)+.7*(f-.5));
float d=dv_(p),ru=1.-smoothstep(6.2,7.,d+.8*(f-.5));ru*=min(1.,step(ms,.2)+step(0.,p.x));
float herbe=smoothstep(.44,.62,n_(p*.35)*.5+f*.3+.2*g+.0)*(1.-clamp(cour,0.,1.)*.92)*(1.-max(av,ru));herbe=max(herbe,(1.-enc)*(1.-max(av,ru))*smoothstep(.30,.5,g));te=mix(te,he,herbe*.9);
vec2 cp=p*vec2(4.2,4.6)+.55*vec2(n_(p*1.7),n_(p*1.7+20.));cp.x+=.5*mod(floor(cp.y),2.);vec2 cf=fract(cp)-.5-.22*(vec2(h_(floor(cp)+3.),h_(floor(cp)+8.))-.5);float ga=1.-smoothstep(.26+.14*h_(floor(cp)+5.),.56,length(cf*vec2(.95,1.05)));vec3 pav=mix(vec3(.185,.155,.115),vec3(.215,.21,.205)*(.65+.7*h_(floor(cp))),ga);float lo=smoothstep(20.,60.,length(w_-cameraPosition));pav=mix(pav,vec3(.195,.183,.165),lo)*(.85+.3*g);
te=mix(te,mix(pav,vec3(.36,.29,.2),smoothstep(.55,.75,f*.6+g*.4)*.55),max(av,ru));
float bl=1.-smoothstep(1.35,1.9,d+.5*(f-.5));te=mix(te,mix(vec3(.10,.095,.09),vec3(.30,.285,.26),n_(p*14.)*.5+n_(p*37.)*.5)*(.8+.4*g),bl);
float gr=1.-smoothstep(-1.4,-.5,w_.y+.7*(f-.5));te=mix(te,mix(vec3(.11,.107,.105),vec3(.30,.29,.275),n_(p*2.6)*.5+q*.5)*(.7+.6*r),gr);te*=mix(.5,1.,smoothstep(-5.6,-4.9,w_.y+.3*(f-.5)));
diffuseColor.rgb=te;`,
gare: `vec2 p=w_.xz;float g=n_(p*.09)*.55+n_(p*.37)*.45,f=n_(p*2.3),q=n_(p*11.),r=n_(p*34.);
vec3 te=vec3(.50,.385,.255)*(.66+.42*g+.22*(f-.5)+.20*(q-.5)+.16*(r-.5));
float ga=smoothstep(.60,.78,n_(p*7.3)*.55+q*.45);te=mix(te,vec3(.40,.375,.34)*(.7+.6*r),ga*.6);
float b=min(abs(p.y),abs(p.y-4.05-.022*p.x)),li=1.-smoothstep(.9,2.1,b+1.1*(f-.5));te=mix(te,vec3(.40,.35,.285)*(.62+.7*q),li*.55);
te*=1.-.30*(1.-smoothstep(.0,.75,abs(p.y)))*smoothstep(-2.,0.,p.x)*(1.-smoothstep(5.,8.,p.x));
float l=length(p-vec2(8.,-4.));vec3 he=mix(vec3(.20,.20,.075),vec3(.33,.28,.13),g+.3*(q-.5))*(.75+.5*r);te=mix(te,he,smoothstep(26.,40.,l+14.*(g-.5)+5.*(f-.5))*.92);
te=mix(te,he*.9,smoothstep(.66,.80,n_(p*.8)*.5+f*.35+.15*g)*.45*smoothstep(1.2,3.,b));
diffuseColor.rgb=te;` };
const DV = n => `uniform vec2 uV[${n}];\nfloat dv_(vec2 p){float m=1e9;for(int i=1;i<${n};i++){vec2 a=uV[i-1],b=uV[i]-a,c=p-a;m=min(m,length(c-b*clamp(dot(c,b)/dot(b,b),0.,1.)));}return m;}\n`;
/* grain : les vrais sols photographiés de KwFX Sols (CC0), posés près de l'œil sur les couleurs du décor ; les pavés et le ballast gardent leur dessin */
const GRAIN = { gare: '1.', port: 'smoothstep(.4,1.2,w_.y)', marine: '(1.-clamp(max(max(av,ru),bl),0.,1.))' };
export function creerMatieres({ THREE, zone, groupe, voie = null, grain = null }) {
  const Z = { uZ: { value: new THREE.Matrix4() }, uO: { value: new THREE.Vector3() } }, local = s => s.replaceAll('cameraPosition', 'uO');
  groupe.updateMatrixWorld(true); Z.uZ.value.copy(groupe.matrixWorld).invert();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, Z);
    s.vertexShader = 'uniform mat4 uZ;attribute vec3 aR;varying vec3 vR,w_,o_;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE + 'vR=aR;o_=normalize(inverse(transpose(mat3(uZ*modelMatrix)))*normal);');
    s.fragmentShader = 'uniform vec3 uO;varying vec3 vR,w_,o_;float hm_=0.,mu_=0.;\n' + BRUIT + CE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + local(PEINT[zone]))
      .replace('#include <normal_fragment_maps>', zone === 'marine' ? RELIEF : '#include <normal_fragment_maps>').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vR.y;');
  }; mat.customProgramCacheKey = () => 'decor-1882-' + zone;
  /* le sol du décor ; bord(x, z) dit où il se fond dans le reste de la carte (1 : plein, 0 : effacé) */
  function sol(bord) {
    const t = new THREE.MeshStandardMaterial({ roughness: 1, transparent: !!bord, polygonOffset: !!bord, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    t.onBeforeCompile = s => { Object.assign(s.uniforms, Z); if (grain) Object.assign(s.uniforms, grain.uniforms); if (voie) s.uniforms.uV = { value: voie.map(p => new THREE.Vector2(p[0], -p[1])) }; s.vertexShader = 'uniform mat4 uZ;varying vec3 w_,o_;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE + 'o_=normalize(inverse(transpose(mat3(uZ*modelMatrix)))*normal);'); s.fragmentShader = 'uniform vec3 uO;varying vec3 w_,o_;\n' + BRUIT + (grain ? grain.glsl : '') + (voie ? DV(voie.length) : '') + s.fragmentShader.replace('#include <color_fragment>', '{' + local(SOL[zone]) + (grain ? '{vec3 g_=kwSol(diffuseColor.rgb,w_,distance(w_,uO),0.);vec3 t_=diffuseColor.rgb*clamp(kwLum(g_)/max(kwLum(diffuseColor.rgb),.02),.35,2.2);diffuseColor.rgb=mix(diffuseColor.rgb,mix(t_,g_,.22),' + GRAIN[zone] + ');}' : '') + (bord ? 'diffuseColor.a*=clamp(' + bord + ',0.,1.);' : '') + '}'); }; t.customProgramCacheKey = () => 'sol-1882-' + zone + (grain ? '-grain' : ''); return t;
  }
  function habiller(o, m = mat) {
    const g = o.geometry, te = g.attributes._teinte, n = te.count, c = new Float32Array(n * 3), r = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const w = te.getW(i), k = SORTE[zone][w] || [.92, 0]; c[i * 3] = (te.getX(i) / 255) ** 2; c[i * 3 + 1] = (te.getY(i) / 255) ** 2; c[i * 3 + 2] = (te.getZ(i) / 255) ** 2; r[i * 3] = k[0]; r[i * 3 + 1] = k[1]; r[i * 3 + 2] = w; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 3)); g.deleteAttribute('_teinte'); g.deleteAttribute('_piece'); o.material = m; o.castShadow = o.receiveShadow = true; return o;
  }
  return { mat, sol, habiller, SORTE: SORTE[zone], oeil(v) { Z.uO.value.copy(v).applyMatrix4(Z.uZ.value); }, suivre(M) { Z.uZ.value.copy(M).invert(); } };
}
