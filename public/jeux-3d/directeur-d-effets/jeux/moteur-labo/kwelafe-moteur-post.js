/* KwMoteur Post : occlusion ambiante (SSAO) et lueur (bloom) maison, sans dépendance. Module ES, reçoit THREE. */
export function creerPost(THREE, R, scene, camera, opt) {
  opt = opt || {};
  const p = { ao: opt.ao == null ? .8 : opt.ao, rayon: opt.rayon || .6, lueur: opt.lueur == null ? .35 : opt.lueur, seuil: opt.seuil == null ? .9 : opt.seuil, actif: true, w: 1, h: 1 };
  const plein = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); const sc = new THREE.Scene(); sc.add(plein); const oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
  let rtS, rtAO, rtAO2, rtB1, rtB2, rtC1, rtC2;
  const cible = (w, h, extra) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), Object.assign({ type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, extra || {}));
  /* bruit 4x4 fixe */
  const bruit = (() => { const d = new Float32Array(16 * 4); for (let i = 0; i < 16; i++) { const a = (i * 2.399963) % (Math.PI * 2); d[i * 4] = Math.cos(a); d[i * 4 + 1] = Math.sin(a); d[i * 4 + 2] = 0; d[i * 4 + 3] = 1; } const t = new THREE.DataTexture(d, 4, 4, THREE.RGBAFormat, THREE.FloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const noyau = []; for (let i = 0; i < 16; i++) { const a = (i * 2.399963), z = (i + .5) / 16, r = Math.sqrt(1 - z * z); const s = .1 + .9 * Math.pow((i + 1) / 16, 2); noyau.push(new THREE.Vector3(Math.cos(a) * r * s, Math.sin(a) * r * s, z * s)); }
  const mAO = mat(`varying vec2 vUv;uniform sampler2D tD,tN;uniform mat4 proj,projInv;uniform vec2 res;uniform float rayon,near,far;uniform vec3 K[16];
    float lin(float d){return (near*far)/((far-near)*d-far);}
    vec3 vpos(vec2 uv,float d){vec4 c=vec4(uv*2.-1.,d*2.-1.,1.);vec4 v=projInv*c;return v.xyz/v.w;}
    void main(){float d=texture2D(tD,vUv).r;if(d>=.9999){gl_FragColor=vec4(1.);return;}vec3 P=vpos(vUv,d);
      vec3 dx=vpos(vUv+vec2(1./res.x,0.),texture2D(tD,vUv+vec2(1./res.x,0.)).r)-P,dy=vpos(vUv+vec2(0.,1./res.y),texture2D(tD,vUv+vec2(0.,1./res.y)).r)-P;
      vec3 dx2=P-vpos(vUv-vec2(1./res.x,0.),texture2D(tD,vUv-vec2(1./res.x,0.)).r),dy2=P-vpos(vUv-vec2(0.,1./res.y),texture2D(tD,vUv-vec2(0.,1./res.y)).r);
      if(abs(dx2.z)<abs(dx.z))dx=dx2;if(abs(dy2.z)<abs(dy.z))dy=dy2;vec3 N=normalize(cross(dx,dy));if(N.z<0.)N=-N;
      vec3 rv=vec3(texture2D(tN,gl_FragCoord.xy/4.).xy,0.);vec3 T=normalize(rv-N*dot(rv,N));if(length(rv)<.01)T=normalize(cross(N,vec3(0.,1.,.3)));vec3 B=cross(N,T);mat3 TBN=mat3(T,B,N);float occ=0.;
      for(int i=0;i<16;i++){vec3 sp=P+TBN*K[i]*rayon;vec4 o=proj*vec4(sp,1.);o.xyz/=o.w;vec2 uv=o.xy*.5+.5;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)continue;float sd=texture2D(tD,uv).r;float sz=lin(sd);float rc=smoothstep(0.,1.,rayon/max(abs(P.z-sz),1e-4));occ+=(sz>=sp.z+.025*rayon?1.:0.)*rc;}
      gl_FragColor=vec4(vec3(1.-occ/16.),1.);}`, { tD: { value: null }, tN: { value: bruit }, proj: { value: new THREE.Matrix4() }, projInv: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2() }, rayon: { value: .6 }, near: { value: .1 }, far: { value: 200 }, K: { value: noyau } });
  const mFlou = mat('varying vec2 vUv;uniform sampler2D t,tD;uniform vec2 dir;void main(){float c=texture2D(tD,vUv).r;vec4 s=vec4(0.);float w=0.;for(int i=-4;i<=4;i++){vec2 u=vUv+dir*float(i);float d=texture2D(tD,u).r;float k=exp(-float(i*i)/8.)*exp(-abs(d-c)*4000.);s+=texture2D(t,u)*k;w+=k;}gl_FragColor=s/max(w,1e-4);}', { t: { value: null }, tD: { value: null }, dir: { value: new THREE.Vector2() } });
  const mSeuil = mat('varying vec2 vUv;uniform sampler2D t;uniform float seuil;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(c.r,max(c.g,c.b));float k=smoothstep(seuil,seuil+.6,l);gl_FragColor=vec4(c*k,1.);}', { t: { value: null }, seuil: { value: .9 } });
  const mGauss = mat('varying vec2 vUv;uniform sampler2D t;uniform vec2 dir;void main(){vec3 s=texture2D(t,vUv).rgb*.227027;vec2 o1=dir*1.3846,o2=dir*3.2308;s+=(texture2D(t,vUv+o1).rgb+texture2D(t,vUv-o1).rgb)*.3162162+(texture2D(t,vUv+o2).rgb+texture2D(t,vUv-o2).rgb)*.0702703;gl_FragColor=vec4(s,1.);}', { t: { value: null }, dir: { value: new THREE.Vector2() } });
  const mFin = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: true, uniforms: { t: { value: null }, ao: { value: null }, b: { value: null }, c: { value: null }, force: { value: .8 }, lueur: { value: .35 } },
    fragmentShader: 'varying vec2 vUv;uniform sampler2D t,ao,b,c;uniform float force,lueur;void main(){vec4 s=texture2D(t,vUv);float a=mix(1.,texture2D(ao,vUv).r,force);vec3 col=s.rgb*a+(texture2D(b,vUv).rgb+texture2D(c,vUv).rgb)*lueur;gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  function passe(m, cib) { plein.material = m; R.setRenderTarget(cib); R.render(sc, oc); }
  p.taille = function (w, h) { p.w = w; p.h = h; const pr = R.getPixelRatio(), W = Math.floor(w * pr), H = Math.floor(h * pr);
    [rtS, rtAO, rtAO2, rtB1, rtB2, rtC1, rtC2].forEach(r => r && r.dispose());
    rtS = cible(W, H, { depthBuffer: true, samples: 4 }); rtS.depthTexture = new THREE.DepthTexture(W, H); rtS.depthTexture.type = THREE.UnsignedIntType;
    const hw = Math.max(1, W >> 1), hh = Math.max(1, H >> 1); rtAO = cible(hw, hh); rtAO2 = cible(hw, hh); rtB1 = cible(hw, hh); rtB2 = cible(hw, hh); rtC1 = cible(hw >> 1, hh >> 1); rtC2 = cible(hw >> 1, hh >> 1); mAO.uniforms.res.value.set(hw, hh); };
  p.rendre = function () {
    if (!p.actif || !rtS) { R.setRenderTarget(null); R.render(scene, camera); return; }
    const tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; const fond = scene.background;
    R.setRenderTarget(rtS); R.clear(); R.render(scene, camera); R.toneMapping = tm;
    const u = mAO.uniforms; u.tD.value = rtS.depthTexture; u.proj.value.copy(camera.projectionMatrix); u.projInv.value.copy(camera.projectionMatrixInverse); u.rayon.value = p.rayon; u.near.value = camera.near; u.far.value = camera.far;
    if (p.ao > 0) { passe(mAO, rtAO); const f = mFlou.uniforms; f.tD.value = rtS.depthTexture; f.t.value = rtAO.texture; f.dir.value.set(1 / rtAO.width, 0); passe(mFlou, rtAO2); f.t.value = rtAO2.texture; f.dir.value.set(0, 1 / rtAO.height); passe(mFlou, rtAO); }
    if (p.lueur > 0) { mSeuil.uniforms.t.value = rtS.texture; mSeuil.uniforms.seuil.value = p.seuil; passe(mSeuil, rtB1); const g = mGauss.uniforms;
      g.t.value = rtB1.texture; g.dir.value.set(1 / rtB1.width, 0); passe(mGauss, rtB2); g.t.value = rtB2.texture; g.dir.value.set(0, 1 / rtB1.height); passe(mGauss, rtB1);
      g.t.value = rtB1.texture; g.dir.value.set(2 / rtB1.width, 0); passe(mGauss, rtC1); g.t.value = rtC1.texture; g.dir.value.set(0, 2 / rtB1.height); passe(mGauss, rtC2); g.t.value = rtC2.texture; g.dir.value.set(3 / rtB1.width, 0); passe(mGauss, rtC1); g.t.value = rtC1.texture; g.dir.value.set(0, 3 / rtB1.height); passe(mGauss, rtC2); }
    const F = mFin.uniforms; F.t.value = rtS.texture; F.ao.value = rtAO.texture; F.b.value = rtB1.texture; F.c.value = rtC2.texture; F.force.value = p.ao > 0 ? p.ao : 0; F.lueur.value = p.lueur;
    passe(mFin, null); };
  p.liberer = () => [rtS, rtAO, rtAO2, rtB1, rtB2, rtC1, rtC2].forEach(r => r && r.dispose());
  return p;
}
