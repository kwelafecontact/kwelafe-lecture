/* Volkan la pété 3D, l'image « film » (29 décembre 2026). Réunit deux labos du Directeur d'effets :
   « Volcan et lave » (KwFX_LAVE : vrai relief du Piton de la Fournaise, coulée simulée qui arrive à la première tuile puis descend à la mer)
   et « Du carton au film » (les douze étapes du rendu : bruit, relief, rugosité, occlusion, ciel qui éclaire, ombres, reflet, feuilles, poussière, rayons, flou de mouvement, étalonnage par KwFX_CINEMA).
   WebGLRenderer seulement. `?film=0` rend l'ancienne image. Le jeu (règles, niveaux, sons) reste dans index.html et logique.js.
   On regarde le volcan depuis la mer, vers l'ouest, le nord à droite. Le relief est celui de l'île, exagéré 1,35 fois ; la rampe de roche sous le plateau est ajoutée pour le jeu. */
import RELIEF from './film/relief.js';
import KAZ from './film/kaz.js';
const borne = (v, a, b) => v < a ? a : v > b ? b : v, lisse = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, melange = (a, b, k) => a + (b - a) * k;
const hach = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const bruit = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return melange(melange(hach(a, b), hach(a + 1, b), u), melange(hach(a, b + 1), hach(a + 1, b + 1), u), v); };
const octets = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
const alt = d => { const v = new Int16Array(octets(d.z10)), z = new Float32Array(v.length); for (let i = 0; i < z.length; i++) z[i] = v[i] / 10; return z; };
const PENTE = .30, EXAG = 1.35, COTE = 333, COL = 140, DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/* l'heure change avec le chapitre : [heure de l'étalonnage, hauteur du soleil, côté (0 = derrière le volcan), force, couleur du soleil, ciel] */
const HEURES = {
  soir: { grade: 17.4, el: 15, az: -34, f: 3.4, c: '#ffb273', uK: .15, env: .5, hemi: 1.0, hc: '#ffe0c0', hs: '#7a5238', brume: '#b98a76', amb: [.46, .41, .42], reb: [.17, .11, .08], lueur: .85, expo: .74, etoiles: 0, nuit: .25, app: 1.5, ac: '#ffe2cc' },
  crepuscule: { grade: 18.2, el: 3, az: -20, f: 1.7, c: '#ff8a5a', uK: .17, env: .55, hemi: .85, hc: '#c9b4e0', hs: '#5a3436', brume: '#7c5a72', amb: [.36, .31, .44], reb: [.14, .09, .09], lueur: 1.15, expo: .92, etoiles: .5, nuit: .6, app: 1.7, ac: '#d9c6e6' },
  nuit: { grade: 17.4, el: 38, az: 40, f: .85, c: '#9db4ff', uK: 0, env: .34, hemi: 1.1, hc: '#7f95d8', hs: '#241c2c', brume: '#141a30', amb: [.12, .15, .27], reb: [.04, .04, .06], lueur: 1.4, expo: 1.0, etoiles: 1, nuit: 1, app: 2.3, ac: '#b4c2f2' },
  matin: { grade: 7.2, el: 20, az: 152, f: 3.0, c: '#ffe0bd', uK: .24, env: .5, hemi: .8, hc: '#d3e2ff', hs: '#6d5545', brume: '#a9b9cb', amb: [.34, .38, .46], reb: [.12, .10, .08], lueur: .6, expo: .66, etoiles: 0, nuit: 0, app: .5, ac: '#ffffff', fs: .46 } };
const ORDRE = ['soir', 'crepuscule', 'nuit', 'matin'];

const GLSL = `float kwH(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec2 kwH2(vec2 p){float n=kwH(p);return vec2(n,kwH(p+n+17.1));}
float kwB(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kwH(i),kwH(i+vec2(1.,0.)),f.x),mix(kwH(i+vec2(0.,1.)),kwH(i+vec2(1.,1.)),f.x),f.y);}
float kwF(vec2 p){return kwB(p)*.55+kwB(p*2.03+7.1)*.28+kwB(p*4.1+3.7)*.17;}
vec2 kwPlaques(vec2 p){vec2 ip=floor(p),fp=fract(p);float d1=8.,d2=8.,id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+kwH2(ip+g)-fp;float d=dot(r,r);if(d<d1){d2=d1;d1=d;id=kwH(ip+g+3.3);}else if(d<d2)d2=d;}return vec2(id,sqrt(d2)-sqrt(d1));}
vec3 kwCorpsNoir(float x){x=clamp(x,0.,1.3);return vec3(smoothstep(.1,.46,x),smoothstep(.42,1.1,x)*.62,smoothstep(.85,1.35,x)*.3)*(.16+5.2*x*x*x);}
`;
const GRAIN = `float fh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float fb(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fg(vec3 p){return fb(p*6.)*.42+fb(p*19.)*.33+fb(p*52.)*.25;}
`;

export async function creer({ THREE: T, renderer, qualite: q, test }) {
  const { Sky } = await import('three/addons/objects/Sky.js');
  const charger = (u, srgb) => new Promise(ok => new T.TextureLoader().load(u, t => { if (srgb) t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; ok(t); }, undefined, () => ok(null)));
  const [tSol, tLoin] = await Promise.all([charger('film/sol.jpg', true), charger('film/loin.jpg', true)]);
  const P = RELIEF.pres, O = RELIEF.loin, PAS = RELIEF.pas, zP = alt(P), zO = alt(O);
  const sc = new T.Scene(); sc.fog = new T.Fog('#a07868', 34, 170); const cam = new T.PerspectiveCamera(46, 1.6, .12, 900); sc.add(cam);
  const hemi = new T.HemisphereLight('#fff', '#543', 1), soleil = new T.DirectionalLight('#fff', 3); soleil.castShadow = true; const om = [1024, 2048, 3072][q]; soleil.shadow.mapSize.set(om, om); soleil.shadow.bias = -.0005; soleil.shadow.normalBias = .018; soleil.shadow.radius = 3; const appoint = new T.DirectionalLight('#fff', 1); appoint.position.set(5, 9, 12); sc.add(hemi, soleil, soleil.target, appoint);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping;
  const pente = new T.Group(), plateau = new T.Group(); pente.rotation.x = PENTE; pente.add(plateau); sc.add(pente);
  const monde = new T.Group(); sc.add(monde);
  const uT = { value: 0 }, uChaleur = { value: 1 };
  const F = { scene: sc, camera: cam, pente, plateau, soleil, tuiles: [], heure: 'soir', t: 0, images: 0 };

  /* ---- 5. le ciel, qui éclaire aussi ---- */
  const sky = new Sky(); sky.scale.setScalar(800); const uK = sky.material.uniforms.uK = { value: .15 }, uEto = sky.material.uniforms.uEto = { value: 0 }, uBru = sky.material.uniforms.uBru = { value: new T.Color() }, uBrF = sky.material.uniforms.uBrF = { value: 0 }; let env = null;
  sky.material.fragmentShader = sky.material.fragmentShader.replace('void main() {', 'uniform float uK,uEto,uBrF;uniform vec3 uBru;float eh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nvoid main() {')
    .replace('#include <tonemapping_fragment>', `vec3 dk=normalize(vWorldPosition-cameraPosition);float hk=max(dk.y,0.);vec3 nu=mix(vec3(.060,.075,.150),vec3(.006,.010,.034),smoothstep(0.,.5,hk));
      vec3 ce=floor(dk*190.);float et=step(.9966,eh(ce))*smoothstep(.02,.2,hk)*(.4+.6*eh(ce+7.))*smoothstep(.9,.2,length(fract(dk*190.)-.5)*2.);
      gl_FragColor.rgb=min(gl_FragColor.rgb*uK,vec3(5.))+nu*uEto+vec3(.95,.95,1.)*et*uEto*1.5;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,uBru+gl_FragColor.rgb*.25,uBrF*(1.-smoothstep(-.005,.16,dk.y)));\n#include <tonemapping_fragment>`); sc.add(sky);
  const PM = new T.PMREMGenerator(renderer), dirS = new T.Vector3();
  function heure(nom) {
    const h = HEURES[nom] || HEURES.soir; F.heure = nom; F.h = h; const e = h.el * Math.PI / 180, a = h.az * Math.PI / 180; dirS.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    const u = sky.material.uniforms; u.turbidity.value = nom === 'matin' ? 3 : 5; u.rayleigh.value = nom === 'crepuscule' ? 2.8 : 2.1; u.mieCoefficient.value = .004; u.mieDirectionalG.value = .82; u.sunPosition.value.copy(nom === 'nuit' ? new T.Vector3(0, -1, 0) : dirS);
    uBrF.value = 0; uK.value = nom === 'nuit' ? 0 : 1; uEto.value = nom === 'nuit' ? 3 : 0; const s = new T.Scene(), sol = new T.Mesh(new T.CircleGeometry(400, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#3a2c26' })); sol.position.y = -4; s.add(sky, sol); if (env) env.dispose(); env = PM.fromScene(s, 0, .1, 1000); sc.add(sky); sol.geometry.dispose();
    uK.value = h.uK; uEto.value = h.etoiles; uBrF.value = 1; uBru.value.set(h.brume); appoint.intensity = h.app; appoint.color.set(h.ac); sc.environment = env.texture; sc.environmentIntensity = h.env; hemi.intensity = h.hemi; hemi.color.set(h.hc); hemi.groundColor.set(h.hs); soleil.color.set(h.c); soleil.intensity = h.f; sc.fog.color.set(h.brume); renderer.toneMappingExposure = h.expo;
    mer.uniforms.uSol.value.copy(dirS); mer.uniforms.uSolC.value.set(h.c).multiplyScalar(h.f * .5); mer.uniforms.uHaut.value.setRGB(...h.amb).multiplyScalar(.75); mer.uniforms.uBas.value.set(h.brume); uChaleur.value = .75 + .25 * h.lueur;
    if (FILM) FILM.heure(h.grade).regler({ exposition: h.expo, rayons: nom === 'soir' || nom === 'crepuscule' ? .8 : 0, bloom: .30 + .16 * h.nuit });
    if (foret) foret.lumiere(new T.Color(h.hc).lerp(new T.Color(h.c), .35).multiplyScalar(.10 + .42 * (1 - h.nuit) * (nom === 'matin' ? 1.5 : 1)));
    eclairer();
  }
  function eclairer() { const h = F.h; if (!h) return; const c = new T.Color(h.c); for (const V of [F.V, F.VL]) if (V) V.soleil(dirS.toArray(), [c.r, c.g, c.b], h.f * (h.fs || .72)).ambiance(h.amb, h.reb).regler({ gain: 2.3, nuit: h.nuit, lueur: h.lueur, panache: .8, vent: [.32, 0, .05], hauteurEcran: hautEcran }); }

  /* ---- 1, 2, 3. la matière des dalles et des kaz : grain, relief et rugosité, attachés à l'objet (ils tournent avec lui) ---- */
  function matiere(m, U, sorte) {
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uChaleur });
      s.vertexShader = (sorte === 'dalle' ? 'attribute float aD;varying float vD;' : 'attribute float aS;varying float vS;') + 'varying vec3 vL;varying vec3 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;vL=position+floor(modelMatrix[3].xyz*7.)*.37;' + (sorte === 'dalle' ? 'vD=aD;' : 'vS=aS;'));
      s.fragmentShader = (sorte === 'dalle' ? 'varying float vD;uniform float uFeu,uIndice,uFroid;' : 'varying float vS;uniform vec3 uMur,uToit;uniform float uVitre,uFeu;') + 'uniform float uChaleur;varying vec3 vL;varying vec3 vG;uniform mat4 modelMatrixF;\n' + GRAIN + s.fragmentShader
        .replace('uniform mat4 modelMatrixF;', '')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat fG=fg(vL' + (sorte === 'dalle' ? '' : '*.7') + ');' + (sorte === 'dalle' ? 'diffuseColor.rgb*=.52+.96*fG;float bu=smoothstep(.62,.74,fb(vL*34.));diffuseColor.rgb*=1.-.4*bu;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.19,.22)*(.6+fG),uFroid*.5);'
          : 'if(vS>.5&&vS<1.5){float l=fract(vG.y*42.);diffuseColor.rgb*=uMur*(.80+.24*smoothstep(0.,.25,l))*(.86+.28*fG);}else diffuseColor.rgb*=.8+.4*fG;if(vS>1.5&&vS<2.5)diffuseColor.rgb=uToit*(.8+.4*fG);if(vS>1.5&&vS<2.5)diffuseColor.rgb*=.78+.22*sin(vG.x*190.)-.25*smoothstep(.55,.8,fG);'))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(fG-.5)*.5,.12,1.);' + (sorte === 'kaz' ? 'if(vS>1.5&&vS<2.5)roughnessFactor=.42+.3*fG;if(vS>2.5)roughnessFactor=.08;' : ''))
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{float pr=1.-smoothstep(9.,26.,length(vViewPosition));if(pr>0.){float h0=fG*${sorte === 'dalle' ? '.030' : '.004'}*pr${sorte === 'kaz' ? '+(vS>1.5&&vS<2.5?sin(vG.x*190.)*.0022:0.)' : ''};vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float de=dot(dx,r1);vec3 gd=sign(de)*(dFdx(h0)*r1+dFdy(h0)*r2);normal=normalize(abs(de)*normal-gd);}}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (sorte === 'dalle' ? 'totalEmissiveRadiance+=(diffuseColor.rgb+.015)*vec3(1.,.30,.055)*exp(-max(vD-.10,0.)*13.)*uFeu*7.5*uChaleur+diffuseColor.rgb*vec3(1.,.72,.2)*uIndice*3.2;' : 'if(vS>2.5)totalEmissiveRadiance+=vec3(1.,.58,.22)*uVitre;totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.3,.06)*uFeu*exp(-vG.y*5.)*1.2;')); };
    m.customProgramCacheKey = () => 'volkan-' + sorte; return m;
  }
  /* une dalle de basalte où le chenal est vraiment creusé, avec ses levées de scories */
  const N = [18, 24, 30][q], geos = {};
  const bras = (t, x, z) => { let d = 9; for (const i of t) { const [a, b] = DIRS[i], l = borne(x * a + z * b, 0, .5); d = Math.min(d, Math.hypot(x - a * l, z - b * l)); } return d; };
  function dalle(t, long) {
    const cle = t.join('') + (long || ''); if (geos[cle]) return geos[cle]; const L2 = long || 1, nz = Math.round(N * L2), Pz = [], C = [], D = [], I = [], B = .475, ligne = N + 3;
    for (let j = -1; j <= nz + 1; j++) for (let i = -1; i <= N + 1; i++) { const bord = i < 0 || j < 0 || i > N || j > nz, x = (borne(i, 0, N) / N * 2 - 1) * B, z = (borne(j, 0, nz) / nz * 2 - 1) * (L2 / 2 - (long ? 0 : .025)), zc = long ? 0 : z, d = t.length ? bras(t, x, zc) : 9, e = Math.min(B - Math.abs(x), long ? 1 : B - Math.abs(z)), n1 = bruit(x * 7 + 31, z * 7 + 17), n2 = bruit(x * 19 + 5, z * 19 + 9);
      let y = (n1 - .5) * .035 + (n2 - .5) * .016 - .035 * (1 - lisse(0, .06, e)); const lev = lisse(.125, .165, d + (n2 - .5) * .02) * (1 - lisse(.19, .28, d + (n1 - .5) * .05)); y += lev * (.028 + n2 * .03); const cr = 1 - lisse(.105, .15, d); y = melange(y, -.085 + n2 * .012, cr);
      if (bord) y = -.24; Pz.push(x, y, z); D.push(d); const roche = [.215 + n1 * .08, .178 + n1 * .064, .152 + n1 * .052], sco = [.30, .135, .085]; const k = lev * .75; C.push(...roche.map((v, c) => melange(melange(v, sco[c], k), .02, cr * .8))); }
    for (let j = 0; j < nz + 2; j++) for (let i = 0; i < N + 2; i++) { const a = j * ligne + i, b = a + 1, c = a + ligne, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(Pz, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aD', new T.Float32BufferAttribute(D, 1)); g.setIndex(I); g.computeVertexNormals(); return geos[cle] = g;
  }
  /* ---- la lave des chenaux : celle du labo, plaques de croûte emportées par le courant, fentes qui rougeoient ---- */
  const gLave = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  function lave(t, long) {
    const U = { uT, uChaleur, uO: { value: new T.Vector4(...[0, 1, 2, 3].map(i => t.includes(i) ? 1 : 0)) }, uE: { value: 0 }, uAv: { value: 0 }, uC: { value: 0 }, uF: { value: 0 }, uG: { value: new T.Vector2() }, uAmb: { value: new T.Color(.1, .1, .1) }, uL: { value: long || 0 } };
    const m = new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float uT,uAv,uC,uF,uChaleur,uE,uL;uniform vec4 uO;uniform vec2 uG;uniform vec3 uAmb;varying vec2 vP;\n${GLSL}
      void main(){float d=9.,s=0.,dm=9.;vec2 v=vec2(0.);float sw=0.;vec2 P=uL>0.?vec2(vP.x,vP.y*.98):vP;
        for(int i=0;i<4;i++){float o=i==0?uO.x:i==1?uO.y:i==2?uO.z:uO.w;if(o<.5)continue;vec2 D=i==0?vec2(0.,-1.):i==1?vec2(1.,0.):i==2?vec2(0.,1.):vec2(-1.,0.);float a=clamp(dot(P,D),0.,.5),e=length(P-D*a);float ent=abs(float(i)-uE)<.5?1.:0.;float w=exp(-e*26.);v+=D*(ent>.5?-1.:1.)*w;sw+=w;if(e<d){d=e;s=ent>.5?.5-a:.5+a;}}
        v/=max(sw,1e-4);vec2 m=vP*7.5+uG*13.7;float g=kwF(m*.9);if(d>.128+.018*(kwB(m*2.1)-.5))discard;
        float av=s+(g-.5)*.16-uAv*1.12;if(av>0.)discard;
        float al=.55+.45*(1.-smoothstep(.02,.13,d)),ph=fract(uT*.33),ph2=fract(ph+.5),k=abs(1.-2.*ph);vec2 dep=v*al*1.5;
        vec2 pl=mix(kwPlaques(m*1.25-dep*ph),kwPlaques(m*1.25-dep*ph2+3.7),k);float cou=mix(kwF(m*.8-dep*ph),kwF(m*.8-dep*ph2+2.1),k);
        float bord=smoothstep(.045,.125,d),cr=clamp(.18+bord*.75+(pl.x-.5)*.7-(1.-uC)*-.9+uF*.7-smoothstep(-.22,0.,av)*.5,0.,1.);
        float f=(1.-smoothstep(0.,.13,pl.y))*(1.-.55*uF),TT=uC*(1.-.55*uF);
        float ch=TT*mix(1.04,.16,cr)+f*TT*.62*cr;ch*=.66+.5*cou;
        vec3 roche=vec3(.022,.018,.017)*(.6+g)+vec3(.05,.06,.07)*uF*g;
        vec3 c=kwCorpsNoir(ch)*.62*uChaleur+roche*(uAmb*3.+vec3(.25))*(.4+.8*pl.x);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); return m;
  }
  /* ---- les kaz : modèles Blender du labo Kaz ---- */
  const gKaz = Object.keys(KAZ).map(n => { const k = KAZ[n], g = new T.BufferGeometry(), p = new Int16Array(octets(k.p)), c = new Uint8Array(octets(k.c)), nr = new Int8Array(octets(k.nr)), Po = new Float32Array(p.length), No = new Float32Array(k.n * 3), Co = new Float32Array(k.n * 3), S = new Float32Array(k.n), lin = new T.Color();
    for (let i = 0; i < p.length; i++) Po[i] = p[i] / 30000; for (let i = 0; i < k.n; i++) { for (let j = 0; j < 3; j++) No[i * 3 + j] = nr[i * 4 + j] / 127; lin.setRGB(c[i * 4] / 255, c[i * 4 + 1] / 255, c[i * 4 + 2] / 255, T.SRGBColorSpace); lin.toArray(Co, i * 3); S[i] = c[i * 4 + 3] / 60; }
    g.setAttribute('position', new T.BufferAttribute(Po, 3)); g.setAttribute('normal', new T.BufferAttribute(No, 3)); g.setAttribute('color', new T.BufferAttribute(Co, 3)); g.setAttribute('aS', new T.BufferAttribute(S, 1)); g.setIndex(new T.BufferAttribute(k.large ? new Uint32Array(octets(k.i)) : new Uint16Array(octets(k.i)), 1)); return g; });
  const TOITS = ['#a8281c', '#a8281c', '#2f6b4a', '#b5402a', '#3c6b86', '#8d2a20', '#b9b4aa'];
  const MURS = ['#f4e7c8', '#8fc4d8', '#f0b8a0', '#cfe0a8', '#f2d27a', '#e8e4dc'];

  /* ---- 7. la mer : houle, écume contre la falaise, reflet du ciel et de la coulée ---- */
  const mer = new T.ShaderMaterial({ uniforms: { uT, uSol: { value: new T.Vector3(0, 1, 0) }, uSolC: { value: new T.Color() }, uHaut: { value: new T.Color() }, uBas: { value: new T.Color() }, tFond: { value: null }, uCadre: { value: new T.Vector4(0, 0, 1, 1) }, uFeu: { value: new T.Vector4(0, 0, 0, 0) }, uBrume: { value: new T.Vector2(34, 170) } },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT;uniform vec3 uSol,uSolC,uHaut,uBas;uniform sampler2D tFond;uniform vec4 uCadre,uFeu;uniform vec2 uBrume;varying vec3 vW;\n${GLSL}
      float hou(vec2 p){float a=0.;a+=sin(p.y*2.1+p.x*.35-uT*1.25+kwB(p*.6)*2.5)*.42;a+=sin(p.y*3.7-p.x*1.1-uT*1.7)*.2;a+=(kwF(p*2.6+vec2(uT*.22,-uT*.3))-.5)*1.1;a+=(kwF(p*8.+vec2(-uT*.5,-uT*.4))-.5)*.42;return a;}
      void main(){vec2 p=vW.xz;float D=length(cameraPosition-vW),pr=1./(1.+D*.05);float e=.02+.0018*D;float h=hou(p);vec3 n=normalize(vec3(-(hou(p+vec2(e,0.))-h)/e*.055*pr,1.,-(hou(p+vec2(0.,e))-h)/e*.055*pr));
        vec3 v=normalize(cameraPosition-vW);float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);r.y=abs(r.y);
        vec2 u=(p-uCadre.xy)/uCadre.zw;float dans=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);float fond=mix(9.,texture2D(tFond,clamp(u,0.,1.)).r,dans);
        vec3 lum=uHaut*2.2+uSolC*max(uSol.y,.12)*.5;vec3 eau=mix(vec3(.030,.17,.17),vec3(.006,.036,.058),smoothstep(0.,.9,fond))*lum;
        vec3 ciel=mix(uBas*.85,uHaut*1.7,smoothstep(0.,.55,r.y));vec3 c=mix(eau,ciel,clamp(f,0.,.85));
        c+=uSolC*pow(max(dot(r,normalize(uSol)),0.),240.)*5.+uSolC*pow(max(dot(r,normalize(uSol)),0.),18.)*.10;
        vec2 q=p-uFeu.xy;float df=length(q*vec2(1.25,.62));c+=vec3(1.,.27,.045)*uFeu.z*exp(-df*1.15)*(.22+1.5*pow(max(0.,.5+n.z*4.+n.x*2.),2.))*1.3;
        float va=.5+.5*sin(fond*17.+uT*1.15+kwB(p*1.8)*4.),li=1.-smoothstep(.02,.42,fond);float ec=smoothstep(.50,.78,kwF(p*5.5+vec2(uT*.12,-uT*.2))*.75+li*.5*(.55+.45*va))*li;ec=max(ec,smoothstep(.10,.0,fond)*smoothstep(.42,.72,kwF(p*7.-uT*.3)+.12*va)*.8);
        ec+=smoothstep(.86,1.05,h)*.25*(1.-li)*smoothstep(.5,.7,kwF(p*7.));c=mix(c,(uHaut*2.6+uSolC*.55+vec3(.02))*(.75+.25*kwB(p*30.)),clamp(ec,0.,.92));
        c=mix(c,uBas,smoothstep(uBrume.x,uBrume.y,D));gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const eau = new T.Mesh(new T.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), mer); eau.frustumCulled = false; sc.add(eau);

  /* ---- 9. braises et cendres que le vent emporte ---- */
  const nb = [120, 220, 340][q], gb = new T.BufferGeometry(), gr = new Float32Array(nb * 4); for (let i = 0; i < nb * 4; i++) gr[i] = hach(i, 3); gb.setAttribute('position', new T.BufferAttribute(new Float32Array(nb * 3), 3)); gb.setAttribute('g', new T.BufferAttribute(gr, 4));
  const air = new T.Points(gb, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT, uH: { value: 800 }, uB: { value: new T.Vector3(8, 5, 12) }, uJ: { value: .1 } }, vertexShader: 'attribute vec4 g;uniform float uT,uH;uniform vec3 uB;varying float vC;varying float vA;void main(){float t=fract(g.w+uT*(.025+.05*g.x));vec3 p=vec3((t*2.-1.)*uB.x,(g.y*g.y)*uB.y+sin(uT*.7+g.z*40.)*.25,(g.z*2.-1.)*uB.z);p.y+=t*1.2-p.z*.18;vC=step(.45,g.x);vA=smoothstep(0.,.12,t)*smoothstep(1.,.8,t)*(.6+.4*sin(uT*(5.+9.*g.y)+g.z*60.));vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((vC>.5?.030:.05)*(.5+g.y)*uH/-m.z,1.,9.);}', fragmentShader: 'uniform float uJ;varying float vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,d)*vA;gl_FragColor=vec4(vC>.5?vec3(3.4,.85,.12)*a:vec3(.5,.42,.36)*a*uJ,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); air.frustumCulled = false; air.renderOrder = 8; sc.add(air);

  /* ---- 8. la végétation de la côte (réserve du Directeur : photos des plantes modelées) ---- */
  let foret = null; if (q > 0 && window.KwFX_RESERVE && window.KW_RESERVE !== null) { try { foret = await KwFX_RESERVE.creer({ THREE: T, base: '../commun/reserve/' }).foret(3000, { fog: true }); sc.add(foret.objet); } catch (e) { foret = null; console.warn('forêt', e && e.message || e); } }

  /* ---- 4, 10, 11, 12. KwFX Cinéma ---- */
  let FILM = null, hautEcran = 800;
  if (window.KwFX_CINEMA && q > 0) { FILM = KwFX_CINEMA.installer({ THREE: T, renderer, scene: sc, camera: cam, soleil, cielHDR: true, niveauMax: 2, heure: 17.4, exposition: .74, intensite: .92, ao: 1.05, aoFin: true, aoRayon: .16, aoLoin: 60, brume: 0, bloom: .34, seuil: 1.35, rayons: .8, reflets: .55, refletsObjets: true, refletsLoin: 60, mouvement: .75, vignette: .26, grain: .01 }); if (!FILM.actif) FILM = null; }

  /* ---- le terrain d'un niveau : le vrai relief, une rampe de roche sous le plateau, un ravin qui mène la coulée à la première tuile ---- */
  function terrain(lv) {
    for (const V of [F.V, F.VL]) if (V) V.liberer(); const l = P.l, h = P.h, W = lv.w, H = lv.h, cs = Math.cos(PENTE), sn = Math.sin(PENTE), c = (15 + H * 1.3) / (COTE - P.sommet[1]), ech = c / PAS, yb = zl => -zl * sn, ySea = yb(H / 2) - .62, zFront = (H / 2 + 1.0) * cs;
    const X = i => (i - COL) * c, Z = j => (j - COTE) * c + zFront, ci = x => x / c + COL, cj = z => (z - zFront) / c + COTE, z = new Float32Array(l * h), dx0 = lv.sx - (W - 1) / 2, ex0 = lv.ex - (W - 1) / 2;
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) {
      const x = X(i), zw = Z(j), zl = zw / cs, r = zP[j * l + i]; let y = r <= .6 ? -.12 - Math.min(1.2, Math.max(0, zw - zFront) * .25) : r * ech * EXAG; y += ySea;
      const n = bruit(x * 2.3 + 40, zw * 2.3 + 9) - .5, n2 = bruit(x * 6.1, zw * 6.1) - .5, ax = Math.max(0, Math.abs(x) - W / 2 - .35 - n * .5), cote = (H / 2 + .82 + n * .40 + n2 * .04);
      let rampe = zl < -H / 2 - .1 ? yb(-H / 2) + .03 + (-H / 2 - .1 - zl) * .17 : zl > H / 2 + .1 ? yb(H / 2) - .05 - Math.max(0, zl - H / 2 - .4) * .12 : yb(zl) - .03; rampe += (n * .16 + n2 * .07) * lisse(.0, .7, Math.max(ax, -H / 2 - zl, zl - H / 2 - .3)); rampe -= ax * .42 + ax * ax * .05;
      const larg = 1 - lisse(1.4, 4.2, ax); if (zl > cote) { const k = lisse(0, .46, zl - cote); rampe = melange(rampe, ySea - .16 - Math.min(.9, (zl - cote) * .28), Math.pow(k, .8)); y = melange(y, Math.min(y, rampe), larg); if (larg > .5 || y < ySea) y = Math.min(y, rampe); }
      else { const d = y - rampe, m = .35; y = d > m ? y : d < -m ? rampe : melange(rampe, y, (d + m) / (2 * m)) + m * .25 * (1 - (d / m) * (d / m)); }
      const dans = (1 - lisse(W / 2 + .05, W / 2 + .5, Math.abs(x))) * (1 - lisse(H / 2 + .1, H / 2 + .5, Math.abs(zl))); if (dans > 0) y = melange(y, zl > cote ? y : yb(zl) - .13, dans);
      z[j * l + i] = (y - ySea) / ech;
    }
    /* la côte réelle, adoucie : la maille du relief ne fait plus de marches au bord de l'eau */
    for (let k = 0; k < 3; k++) { const o = z.slice(); for (let j = 1; j < h - 1; j++) for (let i = 1; i < l - 1; i++) { const q0 = j * l + i; if (o[q0] > 45 || o[q0] < -60) continue; z[q0] = (o[q0] * 2 + o[q0 - 1] + o[q0 + 1] + o[q0 - l] + o[q0 + l] + (o[q0 - l - 1] + o[q0 - l + 1] + o[q0 + l - 1] + o[q0 + l + 1]) * .5) / 8; } }
    /* le ravin : de la bouche à l'entrée ; il descend toujours */
    const bz = -(H / 2 + .62) * cs, gate = [ci(dx0), cj(bz)], vj = melange(gate[1], P.sommet[1], .52), vi = borne(ci(dx0 * .5 + (dx0 > 0 ? -1 : 1) * (1.2 + W * .12)), 30, l - 30), pts = [], NPT = 260, R0 = KwFX_LAVE.relief({ l, h, pas: PAS, z });
    for (let k = 0; k <= NPT; k++) { const t = k / NPT, s = Math.sin(t * 7.2 + 1.1) * (1 - t) * Math.min(1, t * 5) * 9 + Math.sin(t * 17) * (1 - t) * 2.2; pts.push([melange(vi, gate[0], lisse(0, 1, t)) + s, melange(vj, gate[1], t)]); }
    const fin = (yb(-(H / 2 + .62)) + .015 - ySea) / ech; let av = R0.alt(...pts[0]) - .04 / ech; const hp = pts.map((p, k) => { const a = R0.alt(...p) - .13 / ech; av = Math.max(Math.min(av - .0016 / ech, a), fin + (NPT - k) * .0011 / ech); return av; });
    const creuser = (pt, ha, w0, w1) => { const D = new Map(); pt.forEach((p, k) => { for (let y = Math.floor(p[1] - w1); y <= p[1] + w1; y++) for (let x = Math.floor(p[0] - w1); x <= p[0] + w1; x++) { if (x < 1 || y < 1 || x > l - 2 || y > h - 2) continue; const d = Math.hypot(x - p[0], y - p[1]); if (d > w1) continue; const i = y * l + x, o = D.get(i); if (!o || d < o[0]) D.set(i, [d, ha[k]]); } }); D.forEach((o, i) => { const k = lisse(w0, w1, o[0]); z[i] = melange(o[1], Math.max(z[i], o[1] + .03 / ech * k), k); }); };
    creuser(pts, hp, 2.1, 5.2);
    /* la sortie : un petit chenal jusqu'au bord de la falaise */
    const sx = ci(ex0), s0 = cj((H / 2 + .62) * cs), pS = [], hS = []; for (let k = 0; k <= 60; k++) { const jz = s0 + k * .2, a = R0.alt(sx, jz); pS.push([sx + Math.sin(k * .2) * .5, jz]); hS.push(Math.min(a, hS.length ? hS[hS.length - 1] - .002 / ech : (yb(H / 2 + .62) - .06 - ySea) / ech)); } creuser(pS.filter((_, k) => hS[k] > .02 / ech), hS.filter(v => v > .02 / ech), 1.1, 3);
    const R = KwFX_LAVE.relief({ l, h, pas: PAS, z, sommet: [vi, vj, 0] }), S = KwFX_LAVE.simulation({ relief: R, fluidite: .85, epMin: .8, debit: 26 });
    /* le basalte nu d'anciennes coulées : la falaise devant le plateau, les bords du ravin */
    const fg = S.champs.fige; for (let j = 0; j < h; j++) { const zl = Z(j) / cs; if (zl < -H / 2 - 1.2 || zl > H / 2 + 3) continue; for (let i = 0; i < l; i++) { const x = X(i), n = bruit(x * 1.9 + 3, zl * 1.9 + 50) - .5, n2 = bruit(x * 7, zl * 7) - .5, k = Math.max(Math.abs(x) - W / 2 - .55, zl < 0 ? -zl - H / 2 - .5 : -9) + n * 1.1 + n2 * .3; if (k < 0) fg[j * l + i] = .15 + .5 * borne(-k * 2, 0, 1); } }
    pts.forEach((p, k) => { const w = 2.5 + 4.5 * bruit(k * .07, 3) + (bruit(k * .31, 8)) * 2; for (let y = Math.floor(p[1] - w); y <= p[1] + w; y++) for (let x = Math.floor(p[0] - w); x <= p[0] + w; x++) if (x > 1 && y > 1 && x < l - 2 && y < h - 2 && Math.hypot(x - p[0], y - p[1]) < w) fg[y * l + x] = Math.max(fg[y * l + x], .4); });
    monde.position.set(X((l - 1) / 2), ySea, Z((h - 1) / 2)); const V = KwFX_LAVE.creer({ THREE: T, scene: monde, relief: R, simulation: S, sol: tSol, qualite: Math.max(0, q), echelle: ech, mer: false }); if (!V) throw new Error('rendu de la lave coupé');
    rideau(V, l, h);
    /* l'île autour : même rendu, un point sur six, enfoncée sous la découpe fine */
    const zl2 = new Float32Array(zO.length), di = P.sud - O.sud, dj = O.est0 - P.est0; for (let j = 0; j < O.h; j++) for (let i = 0; i < O.l; i++) { const ii = di + i * O.saut, jj = dj + j * O.saut, r = zO[j * O.l + i]; let a = r <= 2 ? -60 : r * EXAG; if (ii > 7 && ii < l - 8 && jj > 7 && jj < h - 8) a -= 420; zl2[j * O.l + i] = a; }
    const RL = KwFX_LAVE.relief({ l: O.l, h: O.h, pas: PAS * O.saut, z: zl2 }), SL = KwFX_LAVE.simulation({ relief: RL }), grp = F.autour || (F.autour = new T.Group()); sc.add(grp); grp.position.set(X(di + (O.l - 1) / 2 * O.saut), ySea - .02, Z(dj + (O.h - 1) / 2 * O.saut)); const VL = KwFX_LAVE.creer({ THREE: T, scene: grp, relief: RL, simulation: SL, sol: tLoin, qualite: 1, echelle: ech, mer: false }); rideau(VL, O.l, O.h);
    Object.assign(F, { V, VL, S, SL, R, ech, c, ySea, bx0: dx0, ex0, zFront, gate, sortie: [sx, s0 + 1.5], X, Z, vent: [vi, vj], puits: null });
    eau.position.y = ySea; const f = new Float32Array(l * h); for (let i = 0; i < f.length; i++) f[i] = -z[i] * ech; if (mer.uniforms.tFond.value) mer.uniforms.tFond.value.dispose(); const tf = new T.DataTexture(Uint16Array.from(f, v => T.DataUtils.toHalfFloat(borne(v, -1, 4))), l, h, T.RedFormat, T.HalfFloatType); tf.minFilter = tf.magFilter = T.LinearFilter; tf.needsUpdate = true; mer.uniforms.tFond.value = tf; mer.uniforms.uCadre.value.set(X(-.5), Z(-.5), l * c, h * c); mer.uniforms.uFeu.value.set(ex0, zFront + .2, 0, 0);
    /* la coulée descend jusqu'à l'entrée avant que l'on commence */
    F.bouche = S.ouvrir({ x: vi, y: vj, debit: 52, fissure: { dx: .8, dy: .3, n: 3 } }); let k = 0; while (k < 2600 && !puits()) { S.pas(1); k++; } F.descente = k; F.gagne = 0;
    if (foret) planter(lv);
  }
  function rideau(V, l, h) { const p = V.sol.geometry.attributes.position, lx = (l - 1) / 2 * V.pasM || 0, a = p.array; let mx = 0, mz = 0; const nx = V.sol.geometry.parameters.widthSegments + 1; mx = a[(nx + 1) * 3 - 3 + 0] !== undefined ? Math.abs(a[(nx + 1) * 3]) : lx; mz = Math.abs(a[(nx + 1) * 3 + 2]); for (let i = 0; i < p.count; i++) { const bx = Math.abs(a[i * 3]) > mx + 1, bz = Math.abs(a[i * 3 + 2]) > mz + 1; if (bx || bz) { if (bx) a[i * 3] = Math.sign(a[i * 3]) * mx; if (bz) a[i * 3 + 2] = Math.sign(a[i * 3 + 2]) * mz; a[i * 3 + 1] = -500; } } p.needsUpdate = true; }
  /* à l'entrée, la lave passe dans la première tuile : elle quitte le terrain */
  function puits() { const C = F.S.champs, l = P.l, [x, y] = F.gate; let vu = false; for (let j = Math.round(y) - 1; j <= Math.round(y) + 5; j++) for (let i = Math.round(x) - 6; i <= Math.round(x) + 6; i++) { const k = j * l + i; if (C.ep[k] > 0) { if (j >= y) { C.ep[k] = 0; vu = true; } } } return vu; }
  function planter(lv) {
    const L = [], l = P.l, W = lv.w, H = lv.h, u = .0145 * (F.c / .08), S = F.S.champs, z = F.R.z, cs = Math.cos(PENTE), img = F.vert || (F.vert = lireSol());
    for (let k = 0; k < 16000 && L.length < 3000; k++) { const i = 6 + hach(k, 1) * (l - 12), j = 150 + Math.sqrt(hach(k, 2)) * (COTE + 8 - 150), a = F.R.alt(i, j), m = a * 1; if (m < 14 || a > 1500) continue; const x = F.X(i), zw = F.Z(j), zl = zw / cs; if (Math.abs(x) < W / 2 + .55 && zl > -H / 2 - 1.1 && zl < H / 2 + 1) continue;
      let pres = false; for (let b = -5; b <= 5 && !pres; b += 2) for (let d = -5; d <= 5; d += 2) { const q2 = Math.round(j + b) * l + Math.round(i + d); if (S.ep[q2] > 0 || S.fige[q2] > 0) { pres = true; break; } } if (pres) continue;
      if (img && hach(k, 5) > img(i, j)) continue; const p1 = F.R.alt(i + 1, j) - F.R.alt(i - 1, j), p2 = F.R.alt(i, j + 1) - F.R.alt(i, j - 1); if (Math.hypot(p1, p2) / (2 * PAS) > 1.1) continue;
      const bas = a < 260, e = bas ? ['vacoa', 'filao', 'cocotier', 'vacoa', 'filao'][k % 5] : ['tan-rouge', 'filao', 'tan-rouge'][k % 3]; L.push([x, F.ySea + a * F.ech - .015, zw, foret.noms.includes(e) ? e : foret.noms[0], .75 + .6 * hach(k, 7), k * 2.4, .7 + .5 * hach(k, 8)]); }
    F.arbres = foret.poser(L, u);
  }
  function lireSol() { try { const c = document.createElement('canvas'), im = tSol.image; c.width = P.l; c.height = P.h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, P.l, P.h); const d = g.getImageData(0, 0, P.l, P.h).data; return (x, y) => { const i = (Math.round(y) * P.l + Math.round(x)) * 4; return borne((d[i + 1] - Math.max(d[i], d[i + 2])) / 14 + .1, 0, 1); }; } catch (e) { return null; } }

  /* ---- un niveau ---- */
  function vider() { averse.visible = false; if (averse.parent) averse.removeFromParent(); while (plateau.children.length) { const o = plateau.children[0]; plateau.remove(o); o.traverse(m => { if (m.isMesh && m.material && m.material.userData.film) m.material.dispose(); }); } }
  function morceau(t, long) { const g = new T.Group(), U = { uFeu: { value: 0 }, uIndice: { value: 0 }, uFroid: { value: 0 } }, m = matiere(new T.MeshStandardMaterial({ vertexColors: true, roughness: .84, metalness: 0 }), U, 'dalle'); m.userData.film = 1; const d = new T.Mesh(dalle(t, long), m); d.castShadow = d.receiveShadow = true; g.add(d); let lv = null; if (t.length) { const ml = lave(t, long); ml.userData.film = 1; lv = new T.Mesh(gLave, ml); lv.position.y = -.032; if (long) lv.scale.z = long; g.add(lv); } return { g, dalle: d, U, L: lv && lv.material.uniforms, lave: lv }; }
  function niveau(lv, niv, L, rot, nom) {
    vider(); F.lv = lv; const W = lv.w, H = lv.h; terrain(lv); heure(nom);
    const tuiles = lv.cases.map((c, k) => { const x = k % W - (W - 1) / 2, z = Math.floor(k / W) - (H - 1) / 2, g = new T.Group(); g.position.set(x, 0, z); plateau.add(g); const pivot = new T.Group(); g.add(pivot); const M = morceau(c.t === 'V' ? [] : L.OUV[c.t]); pivot.add(M.g); M.dalle.userData.k = k; if (M.L) { M.L.uG.value.set(hach(k, 1) * 9, hach(k, 2) * 9); M.L.uAmb.value.setRGB(...F.h.amb); }
      const t = { g, base: M.dalle, k, aff: 0, av: 0, ch: 0, ang: -c.r * Math.PI / 2, cible: -c.r * Math.PI / 2, peur: 0, pivot, kaz: null, M, mat: M.L ? { userData: {} } : null }; pivot.rotation.y = t.ang; rot[k] = c.r;
      if (c.t === 'V') { const kz = new T.Group(), n = (k * 7 + niv) % gKaz.length, U = { uMur: { value: new T.Color(MURS[(k * 5 + niv) % MURS.length]) }, uToit: { value: new T.Color(TOITS[(k * 3 + niv) % TOITS.length]) }, uVitre: { value: .15 + 1.9 * F.h.nuit }, uFeu: { value: 0 } }, m = matiere(new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0 }), U, 'kaz'); m.userData.film = 1; const me = new T.Mesh(gKaz[n], m); me.scale.setScalar(.8); me.rotation.y = (hach(k, niv) - .5) * .5; me.position.y = -.005; me.castShadow = me.receiveShadow = true; kz.add(me); g.add(kz); t.kaz = kz; t.uKaz = U; }
      return t; });
    const e = morceau([0, 2], .62), s = morceau([0, 2], .62); e.g.position.set(F.bx0, 0, -H / 2 - .30); s.g.position.set(F.ex0, 0, H / 2 + .30); plateau.add(e.g, s.g); for (const m of [e, s]) { m.L.uE.value = 0; m.L.uAmb.value.setRGB(...F.h.amb); } e.L.uAv.value = 1; e.L.uC.value = 1; e.U.uFeu.value = 1; F.entree = e; F.issue = s; F.tuiles = tuiles;
    const co = soleil.shadow.camera, ra = Math.hypot(W, H) / 2 + 1.6; Object.assign(co, { left: -ra, right: ra, top: ra, bottom: -ra, near: 1, far: 60 }); co.updateProjectionMatrix(); soleil.position.copy(dirS).multiplyScalar(30); if (dirS.y < .2) soleil.position.y = 6.5; soleil.target.position.set(0, 0, 0);
    air.material.uniforms.uB.value.set(W * .9 + 5, 4 + H * .25, H * .8 + 4); air.material.uniforms.uJ.value = .10 + .5 * (1 - F.h.nuit) * .3; F.tDebut = test ? 9 : 0; F.tFin = 0; return tuiles;
  }

  /* ---- la caméra : le plateau en bas de l'image, le volcan au-dessus ; petit écran : le plateau d'abord ---- */
  const v = new T.Vector3(), pose = { p: new T.Vector3(), c: new T.Vector3(), fov: 46 }, dep = { p: new T.Vector3(), c: new T.Vector3() };
  function ajuster(w, h) {
    if (!F.lv) return; hautEcran = h * renderer.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360)); const r = w / h, W = F.lv.w, H = F.lv.h, m = new T.Matrix4().makeRotationX(PENTE), pts = [];
    for (const x of [-1, 1]) for (const z of [-1, 1]) pts.push(new T.Vector3(x * (W / 2 + .12), .05, z * (H / 2 + .1)).applyMatrix4(m)); const bas = new T.Vector3(0, 0, H / 2 + 1.25).applyMatrix4(m); bas.y = F.ySea; let px = 0;
    const essai = (el, haut, bord) => { let d = 3; for (let it = 0; it < 110; it++) { cam.position.set(0, Math.sin(el) * d, Math.cos(el) * d); let ok = true, tg = 0; const vb = Math.atan2(cam.position.y - bas.y, cam.position.z - bas.z), dem = cam.fov * Math.PI / 360; tg = vb - Math.atan(Math.tan(dem) * .955); v.set(0, cam.position.y - Math.sin(tg) * 10, cam.position.z - Math.cos(tg) * 10); cam.lookAt(v); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); for (const p of pts) { const q2 = p.clone().project(cam); if (Math.abs(q2.x) > bord || q2.y > haut || q2.z > 1) { ok = false; break; } } if (ok) { pose.p.copy(cam.position); pose.c.copy(v); const a = new T.Vector3(-.5, 0, 0).project(cam), b = new T.Vector3(.5, 0, 0).project(cam); px = Math.abs(b.x - a.x) * w / 2; return true; } d *= 1.035; } return false; };
    cam.aspect = r; cam.fov = r < 1 ? 60 : 52; cam.near = .12; essai(r < 1 ? .50 : .43, r < 1 ? .40 : .20, .95); const doigt = window.matchMedia && matchMedia('(pointer: coarse)').matches; if (px < (doigt ? 44 : 30)) essai(.72, .62, .96); if (px < (doigt ? 40 : 26)) essai(.95, .93, .97);
    F.px = px; cam.position.copy(pose.p); cam.lookAt(pose.c); cam.updateMatrixWorld(); for (const V of [F.V, F.VL]) if (V) V.regler({ hauteurEcran: hautEcran }); air.material.uniforms.uH.value = hautEcran;
    /* le départ du plan : au-dessus de la bouche, l'œil descend la coulée jusqu'au plateau */
    const b = F.V.monde(F.vent[0], F.vent[1], 0).add(monde.position); dep.c.copy(b); dep.p.set(b.x * .4, b.y + 3.2, melange(b.z, pose.p.z, .42)); if (FILM) FILM.regler({ refletsY: [F.ySea - .06, F.ySea + .06] });
  }
  const cib = new T.Vector3(), po = new T.Vector3();
  function plan(dt) {
    F.tDebut += dt; const k = lisse(0, 1, borne(F.tDebut / 2.3, 0, 1)); po.copy(dep.p).lerp(pose.p, k); cib.copy(dep.c).lerp(pose.c, lisse(0, 1, borne(F.tDebut / 2.0, 0, 1)));
    if (F.gagne) { F.tFin += dt; const g = lisse(0, 1, borne(F.tFin / 2.6, 0, 1)); po.lerp(v.set(F.ex0 * .75 + (F.ex0 > 0 ? -1.1 : 1.1), F.ySea + 2.5, F.zFront + 4.6), g * .62); cib.lerp(v.set(F.ex0, F.ySea + .5, F.zFront - .3), g * .75); }
    const res = Math.sin(F.t * .31) * .035; po.x += res * k; po.y += Math.sin(F.t * .23) * .02 * k; cam.position.copy(po); cam.lookAt(cib); cam.updateMatrixWorld();
  }
  /* l'averse sur une case : des gouttes sous le nuage, puis de la vapeur (jamais des boules) */
  const NG = 150, gp = new T.BufferGeometry(), gg = new Float32Array(NG * 8), gv = new Float32Array(NG * 6); for (let i = 0; i < NG; i++) for (let k = 0; k < 2; k++) { gg.set([hach(i, 1), hach(i, 2), hach(i, 4), k], (i * 2 + k) * 4); }
  gp.setAttribute('position', new T.BufferAttribute(gv, 3)); gp.setAttribute('g', new T.BufferAttribute(gg, 4)); const averse = new T.LineSegments(gp, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT, uC: { value: new T.Color(.5, .56, .66) } }, vertexShader: 'attribute vec4 g;uniform float uT;varying float vA;void main(){float t=fract(g.z+uT*(1.5+g.x*.7));float a=g.x*6.2832,r=sqrt(g.y)*.36;vec3 p=vec3(cos(a)*r,mix(1.02,0.,t)+g.w*.085,sin(a)*r*.8);vA=(.35+.4*g.w)*smoothstep(1.,.9,t);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform vec3 uC;varying float vA;void main(){gl_FragColor=vec4(uC,vA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); averse.frustumCulled = false; averse.visible = false;
  function pluie(k) { averse.visible = k >= 0; if (k >= 0) { averse.position.copy(F.tuiles[k].g.position); plateau.add(averse); } }
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  const tv = new T.CanvasTexture(cv), vap = Array.from({ length: 16 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: tv, transparent: true, depthWrite: false, opacity: 0 })); s.userData.a = i / 16; sc.add(s); return s; });
  function vapeur(dt) { const L = F.tuiles.filter(t => t.fr > .08 && t.M.L); vap.forEach((s, i) => { s.visible = L.length > 0; if (!L.length) return; s.userData.a += dt * .55; if (s.userData.a > 1) s.userData.a -= 1; const a = s.userData.a, t = L[i % L.length]; t.g.getWorldPosition(v); s.position.set(v.x + (hach(i, 3) - .5) * .5 + a * .22, v.y + .05 + a * .85, v.z + (hach(i, 6) - .5) * .5); s.scale.setScalar(.2 + a * .55); s.material.opacity = t.fr * Math.min(1, a * 6) * (1 - a) * .55; s.material.color.setRGB(...F.h.amb).multiplyScalar(1.5).addScalar(.12); }); }

  /* la fumée reste au volcan : au bout du chenal il n'y a que la vapeur de la mer, légère, pour laisser voir la lave tomber */
  function bouffees() { const L = monde.children.filter(o => o.isPoints); if (L[2]) L[2].visible = false; if (L[3]) L[3].visible = false; for (let i = 8; i < L.length; i++) { const u = L[i].material.uniforms; u.uForce.value *= .42; u.uLarge.value = 30; u.uHauteur.value = 330; } }

  /* la victoire : la vraie coulée part du bout du chenal et tombe dans la mer */
  function victoire() { if (F.gagne) return; F.gagne = 1; F.S.ouvrir({ x: F.sortie[0], y: F.sortie[1], debit: 60, fissure: { dx: 1, dy: 0, n: 2 } }); }

  renderer.shadowMap.autoUpdate = false;   /* les ombres ne se refont que si une tuile tourne ou si une kaz tremble */
  function maj(dt, clock, etat) {
    if (F.images % 40 === 0) renderer.shadowMap.needsUpdate = true; F.t += dt; uT.value = F.t; const { lv, froid } = etat; F.images++;
    for (const t of F.tuiles) {
      const c = lv.cases[t.k], dA = t.cible - t.ang; if (Math.abs(dA) > .002 || t.peur > .05) renderer.shadowMap.needsUpdate = true; t.ang += dA * Math.min(1, dt * 12); t.pivot.rotation.y = t.ang; t.pivot.position.y = Math.min(.16, Math.abs(Math.sin(t.ang * 2)) * .16 * Math.min(1, Math.abs(dA) * 3));
      if (t.indice > 0) t.indice -= dt; t.M.U.uIndice.value = t.indice > 0 ? .5 + .5 * Math.sin(clock * 7) : 0;
      if (t.kaz) { t.uKaz.uFeu.value = t.peur; continue; }
      const par = c.pere >= 0 ? F.tuiles[c.pere] : null, pret = c.lave > 0 && (!par || par.av > .92) && Math.abs(dA) < .35, fr = froid.some(f => f.k === t.k);
      if (pret) { if (t.ch < .05) { t.av = 0; const w = par ? (c.pere === t.k - lv.w ? 0 : c.pere === t.k + 1 ? 1 : c.pere === t.k + lv.w ? 2 : 3) : 0; t.M.L.uE.value = (w - c.r % 4 + 8) % 4; t.ch = .06; } t.av = Math.min(1, t.av + dt * 4.2); t.ch = Math.min(1, t.ch + dt * 3.5); }
      else { t.ch = Math.max(0, t.ch - dt * 1.1); if (t.ch <= 0) t.av = 0; }
      t.aff = pret ? t.av : 0; t.fr = (t.fr || 0) + ((fr ? 1 : 0) - (t.fr || 0)) * Math.min(1, dt * 3); const U = t.M.L; U.uAv.value = t.av; U.uC.value = t.ch; U.uF.value = t.fr; t.M.lave.visible = t.av > 0; t.M.U.uFeu.value = t.ch * t.av * (1 - .75 * t.fr) * (.92 + .08 * Math.sin(clock * 6 + t.k)); t.M.U.uFroid.value = t.fr;
    }
    const s = F.tuiles[(lv.h - 1) * lv.w + lv.ex], so = etat.gagne && s && s.av > .9; F.is = borne((F.is || 0) + (so ? dt * 3 : -dt * 3), 0, 1); F.issue.L.uAv.value = F.is; F.issue.L.uC.value = F.is; F.issue.U.uFeu.value = F.is; F.issue.lave.visible = F.is > 0;
    vapeur(dt); if (F.is > .85 && so) victoire(); F.entree.L.uC.value = 1;
    if (F.images % (F.gagne ? 2 : 4) === 0) { F.S.pas(F.gagne ? 7 : 3); puits(); } F.V.maj(dt); bouffees(); mer.uniforms.uFeu.value.z += ((F.gagne ? 1.5 : 0) - mer.uniforms.uFeu.value.z) * Math.min(1, dt * 1.3); plan(dt);
  }
  Object.assign(F, { niveau, pluie, ajuster, maj, heure, ORDRE, HEURES, FILM, rendre: () => { if (FILM) FILM.rendre(); else renderer.render(sc, cam); }, camera: cam, tNormal: () => { F.tDebut = 9; }, etat: () => ({ qualite: q, film: !!FILM, foret: F.arbres || 0, descente: F.descente, px: F.px, heure: F.heure, sim: F.S && F.S.etat(), triangles: renderer.info.render.triangles, dessins: renderer.info.render.calls }) });
  return F;
}
