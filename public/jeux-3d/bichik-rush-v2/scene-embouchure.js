/* Bisik rush : l'embouchure en 3D (28 décembre 2026) · Kwélafé Production · kwelafeproduction.com
 * Le jeu garde ses coordonnées (x en travers de la rivière, y vers l'amont) ; ici z est la hauteur, l'eau est à z = 0.
 * Un seul dessin par image : le décor et les poissons d'abord, puis l'image est copiée et l'eau la regarde à travers (vraie déviation du fond).
 * Modèles : outils/bisik-blender (Blender). Horizon : vrai relief de l'île, une vue par embouchure. Soleil : KwFX_OMBRES (heure et date de La Réunion). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloner } from 'three/addons/utils/SkeletonUtils.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), borne = (x, a, b) => Math.max(a, Math.min(b, x)), pas = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mel = (a, b, k) => a + (b - a) * k;
const LX = 20, LY = 30, X0 = -10, Y0 = -14, LN = 128, LM = 192;             // le relevé du lit
export const AZIMUTS = [181.2, 248.4, 239.4, 236.0, 224.0, 357.7, 18.2, 133.8]; // vers l'amont, dans l'ordre des embouchures du jeu
function alea(g) { let s = g >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* une tuile de bruit sans couture : r, g = pente ; b = bruit doux ; a = mailles de lumière (caustiques) */
function tuile(N = 256) {
  const R = alea(7), h = new Float32Array(N * N), f = new Float32Array(N * N), O = [];
  for (let i = 0; i < 46; i++) { const k = 2 + Math.floor(R() * 15), a = R() * 6.283, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k); if (kx || ky) O.push([kx, ky, R() * 6.283, 1 / Math.pow(Math.hypot(kx, ky), 1.05)]); }
  const C = new Float32Array(N), S = new Float32Array(N); for (let i = 0; i < N; i++) { C[i] = Math.cos(i / N * 6.28318); S[i] = Math.sin(i / N * 6.28318); }
  for (const [kx, ky, p, w] of O) { const cp = Math.cos(p), sp = Math.sin(p); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = (((kx * x + ky * y) % N) + N) % N; h[y * N + x] += w * (S[q] * cp + C[q] * sp); } }
  const val = (g, n) => { const r = alea(g), T = new Float32Array(n * n).map(() => r()); return (x, y) => { const u = x * n / N, v = y * n / N, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), q = (X, Y) => T[((Y % n) + n) % n * n + ((X % n) + n) % n]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; }; };
  const b1 = val(3, 8), b2 = val(4, 16), b3 = val(5, 32), b4 = val(6, 64);
  const r = alea(11), pts = Array.from({ length: 42 }, () => [r() * N, r() * N]), D = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, gx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], gy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; let d1 = 1e9, d2 = 1e9;
    const wx = x + h[i] * 5, wy = y + h[(i * 7 + 131) % (N * N)] * 0 + h[((y + 90) % N) * N + x] * 5;
    for (const [px, py] of pts) { let dx = Math.abs(wx - px) % N, dy = Math.abs(wy - py) % N; if (dx > N / 2) dx = N - dx; if (dy > N / 2) dy = N - dy; const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const c = Math.exp(-(Math.sqrt(d2) - Math.sqrt(d1)) / 3.4), k = i * 4; D[k] = borne(128 + gx * 190, 0, 255); D[k + 1] = borne(128 + gy * 190, 0, 255); D[k + 2] = 255 * (b1(x, y) * .42 + b2(x, y) * .28 + b3(x, y) * .18 + b4(x, y) * .12); D[k + 3] = 255 * c;
  }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export async function creerEmbouchure({ renderer, scene, camera, base = './modeles/', qualite = 2 }) {
  const Q = qualite, U = { uT: { value: 0 }, uVent: { value: .35 }, uSoleil: { value: V3(.3, -.4, .8) }, uSolCol: { value: new THREE.Color(1, .9, .75) }, uHaut: { value: new THREE.Color() }, uBas: { value: new THREE.Color() }, uBrume: { value: new THREE.Color() }, uTuile: { value: tuile() }, uNiv: { value: 0 }, uTrouble: { value: 0 }, uPluie: { value: 0 }, uNuage: { value: .35 }, uLum: { value: 1 }, uEclair: { value: 0 } };
  // un hébergeur qui ne sert pas les .glb ni les .bin (l'artefact) les donne en texte, sous le même nom suivi de .json
  const lire = async u => { let r = null; try { r = await fetch(base + u); } catch (e) {} if (r && r.ok && !/html/.test(r.headers.get('content-type') || '')) return r.arrayBuffer(); r = await fetch(base + u + '.json'); if (!r.ok) throw new Error(u); const t = atob((await r.json()).b64), d = new Uint8Array(t.length); for (let i = 0; i < d.length; i++) d[i] = t.charCodeAt(i); return d.buffer; };
  const modele = async u => L.parseAsync(await lire(u), base);
  const L = new GLTFLoader(), [G, litB, horB] = await Promise.all([modele('embouchure.glb'), lire('lit.bin'), lire('horizons.bin')]);
  const atlas = await new THREE.TextureLoader().loadAsync(base + 'plantes-feuilles.webp'); atlas.flipY = false; atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4;
  const lit = new Int16Array(litB), hor = new Int16Array(horB), M = {}, FLIP = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  // chaque modèle devient une liste { g, m } avec z vers le haut
  G.scene.updateMatrixWorld(true);
  G.scene.traverse(o => { if (!o.isMesh) return; let n = o; while (n.parent && n.parent !== G.scene) n = n.parent; const g = o.geometry.clone(); g.applyMatrix4(FLIP.clone().multiply(o.matrixWorld)); (M[n.name.replace(/\./g, '')] || (M[n.name.replace(/\./g, '')] = [])).push({ g, m: o.material }); });
  /* ---------- le sol relevé : hauteur, bord de l'eau ---------- */
  function sol(x, y) { const u = borne((x - X0) / LX, 0, .9999) * (LN - 1), v = borne((y - Y0) / LY, 0, .9999) * (LM - 1), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (I, J) => lit[J * LN + I] / 4000; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }
  const milieu = y => -6.5 * pas(7, 25, y) + 9 * pas(24, 46, y);
  function rive(y) { const c = milieu(y), s = y < -5.5 ? -5.5 : y > 10 ? 10 : y; let a = c, b = c; while (a > c - 6 && sol(a - .05, s) < -.16) a -= .05; while (b < c + 6 && sol(b + .05, s) < -.16) b += .05; return [a, b]; }

  /* ---------- lumière ---------- */
  const soleil = new THREE.DirectionalLight(0xffffff, 3); soleil.castShadow = Q > 0 || true; soleil.shadow.mapSize.setScalar(Q > 1 ? 2048 : 1024); Object.assign(soleil.shadow.camera, { left: -11, right: 11, top: 14, bottom: -11, near: 1, far: 90 }); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .035; soleil.shadow.radius = 2.4; scene.add(soleil, soleil.target);
  const voute = new THREE.HemisphereLight(0xffffff, 0x3a4030, 1); voute.position.set(0, 0, 1); scene.add(voute);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;

  /* ---------- le ciel ---------- */
  const CIEL = `vec3 ciel(vec3 d){ float h=max(d.z,0.0); float l=.5+.5*dot(normalize(d.xy+1e-4),normalize(uSoleil.xy+1e-4)); vec3 c=mix(mix(uBas*vec3(.62,.92,1.30),uBas*vec3(1.12,1.0,.84),l*l),uHaut,pow(h,.56)); float s=max(dot(d,uSoleil),0.0); c*=1.04; c+=uSolCol*(pow(s,900.0)*6.0+pow(s,48.0)*.40+pow(s,5.0)*.30)*(1.0-uNuage*.8); return c; }`;
  const matCiel = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uSoleil,uSolCol,uHaut,uBas; uniform float uT,uNuage,uLum,uEclair; uniform sampler2D uTuile; varying vec3 vD; ${CIEL}
    float nu(vec2 p){ return texture2D(uTuile,p).b*.55+texture2D(uTuile,p*2.3+.3).b*.3+texture2D(uTuile,p*5.1+.7).b*.15; }
    void main(){ vec3 d=normalize(vD); vec3 c=ciel(d); float z=max(d.z,.012); vec2 p=d.xy/(z+.16)*.055+vec2(uT*.0012,0.0); float n=nu(p), n2=nu(p+uSoleil.xy*.012);
      float k=smoothstep(.60-uNuage*.38,.76-uNuage*.30,n)*smoothstep(.0,.10,d.z); vec3 nb=mix(uHaut*.45+uBas*.42,uSolCol*.95+uBas*.25,clamp((n-n2)*5.0+.55,0.0,1.0)); nb=mix(nb,uBas*.62,smoothstep(.6,1.0,uNuage)*.85);
      c=mix(c,nb,k*.92); c+=uEclair*vec3(.55,.62,.8); gl_FragColor=vec4(c*uLum,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 20), matCiel); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);

  /* ---------- le vrai horizon : 121 directions, 26 distances ---------- */
  const NA = 121, ND = 26, RD = i => 95 + 520 * i / (ND - 1), KM = i => .7 * Math.pow(30 / .7, i / (ND - 1)); let relief = null;
  const matRelief = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'attribute vec2 aVrai; varying vec2 vV; varying vec3 vN,vP; void main(){ vV=aVrai; vN=normal; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uSoleil,uSolCol,uHaut,uBas,uBrume; uniform float uLum,uNuage,uEclair; uniform sampler2D uTuile; varying vec2 vV; varying vec3 vN,vP;
    void main(){ float g=texture2D(uTuile,vP.xz*.013+vP.y*.004).b, g2=texture2D(uTuile,vec2(vP.x+vP.y*.3,vP.z*1.8)*.085).b*.6+texture2D(uTuile,vec2(vP.x-vP.y*.2,vP.z*1.6)*.22).b*.4; vec3 n=normalize(vN+vec3(g-.5,0.0,g2-.5)*.55); float s=max(dot(n,uSoleil),0.0);
      vec3 v=mix(vec3(.060,.112,.030),vec3(.026,.062,.022),smoothstep(80.0,900.0,vV.x)); v=mix(v,vec3(.10,.10,.062),smoothstep(1500.0,2500.0,vV.x)); v*=.30+1.45*g2; float raide=1.0-smoothstep(.30,.62,n.z); v=mix(v,vec3(.085,.080,.070),raide*.45);
      vec3 c=v*(uSolCol*s*3.1*(1.0-uNuage*.75)+uHaut*.95+uBas*.35); float b=1.0-exp(-vV.y/24.0*(.75+uNuage*1.5)); c=mix(c,uBrume,b); c=mix(c,uBrume*.96,smoothstep(700.0,1700.0,vV.x)*uNuage*.8); gl_FragColor=vec4((c+uEclair*.10)*uLum,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  function horizon(r) {
    if (relief) { scene.remove(relief); relief.geometry.dispose(); }
    const P = new Float32Array(NA * ND * 3), N = new Float32Array(NA * ND * 3), A = new Float32Array(NA * ND * 2), I = [], al = (a, d) => hor[(r * ND + d) * NA + a];
    for (let d = 0; d < ND; d++) for (let a = 0; a < NA; a++) { const k = d * NA + a, t = (-75 + 150 * a / (NA - 1)) * Math.PI / 180, h = al(a, d), D = d ? RD(d) : 60, m = KM(d) * 1000; P[k * 3] = Math.sin(t) * D; P[k * 3 + 1] = Math.cos(t) * D; P[k * 3 + 2] = d ? h / m * D * 1.55 : -5; /* le premier rang passe sous le bord du terrain (69 m) : aucun trou au bout de la vallée */  A[k * 2] = h; A[k * 2 + 1] = m / 1000;
      const a1 = Math.min(NA - 1, a + 1), a0 = Math.max(0, a - 1), d1 = Math.min(ND - 1, d + 1), d0 = Math.max(0, d - 1), st = (al(a1, d) - al(a0, d)) / (m * (a1 - a0) * 1.25 * Math.PI / 180), sr = (al(a, d1) - al(a, d0)) / ((KM(d1) - KM(d0)) * 1000), v = V3(-st * Math.cos(t) - sr * Math.sin(t), st * Math.sin(t) - sr * Math.cos(t), .55).normalize(); N[k * 3] = v.x; N[k * 3 + 1] = v.y; N[k * 3 + 2] = v.z;
      if (d < ND - 1 && a < NA - 1) I.push(k, k + 1, k + NA, k + 1, k + NA + 1, k + NA); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aVrai', new THREE.BufferAttribute(A, 2)); g.setIndex(I);
    matRelief.side = THREE.DoubleSide; relief = new THREE.Mesh(g, matRelief); relief.frustumCulled = false; relief.renderOrder = -9; scene.add(relief);
  }

  /* ---------- matières qui connaissent l'eau : mouillé, noyé, filets de lumière ---------- */
  const TETE = `uniform float uT,uNiv,uTrouble,uNuage,uLum,uEclair; uniform sampler2D uTuile; uniform vec3 uBrume; varying vec3 vMonde;`;
  function voirMonde(s, corps) {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde;\nuniform float uT,uVent;').replace('#include <project_vertex>', `vec4 mM=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nmM=instanceMatrix*mM;\n#endif\nmM=modelMatrix*mM; ${corps || ''} vMonde=mM.xyz; vec4 mvPosition=viewMatrix*mM; gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + TETE);
  }
  const BRUME = `{ float dB=length(vMonde-cameraPosition); gl_FragColor.rgb=mix(gl_FragColor.rgb,uBrume*uLum,1.0-exp(-max(dB-18.0,0.0)*(.0052+uNuage*.007))); gl_FragColor.rgb+=uEclair*vec3(.05,.06,.08); }\n#include <tonemapping_fragment>`;
  const NOYE = `float nz=uNiv-vMonde.z; float humide=smoothstep(-.10,.02,nz); diffuseColor.rgb*=mix(1.0,.46,humide);`;
  const FILETS = `if(nz>0.0){ vec2 q=vMonde.xy*.42; float c1=texture2D(uTuile,q+vec2(uT*.035,-uT*.05)).a, c2=texture2D(uTuile,q*1.13+vec2(-uT*.03,-uT*.042)).a; outgoingLight*=1.0+(min(c1,c2)*3.4-.35)*smoothstep(0.0,.22,nz)*(1.0-uNuage)*(1.0-uTrouble); }`;
  function habiller(m, { couleur, vent = 0, eau = true, filets = false, roche = false, rug, flotte = false } = {}) {
    const n = m.clone(); if (flotte && n.name.startsWith('film')) { n.transparent = false; n.opacity = 1; n.depthWrite = true; } /* le sac : un film presque opaque, dessiné avant l'eau */ if (rug !== undefined) n.roughness = rug; if (couleur) n.color.set(couleur);
    n.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      voirMonde(s, vent ? `{ float hV=max(transformed.z,0.0)*${vent.toFixed(3)}; float ph=mM.x*.55+mM.y*.35; float w=sin(uT*1.7+ph)*.6+sin(uT*3.9+ph*2.3)*.28+.55; mM.xy+=vec2(.8,.45)*w*uVent*hV; }` : '');
      s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (roche ? `{ vec3 pR=vMonde*1.0; float a=texture2D(uTuile,pR.xy*.55+pR.z*.31).b, b=texture2D(uTuile,pR.yz*2.1+pR.x*.7).b, c=texture2D(uTuile,pR.xz*6.3+pR.y).b; diffuseColor.rgb=mix(vec3(.115,.117,.120),vec3(.330,.312,.285),smoothstep(.28,.74,a*.55+b*.45)); diffuseColor.rgb*=.72+.6*c; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.15,.055),smoothstep(.62,.78,b)*smoothstep(.15,.6,vMonde.z)*.6); }` : '') + (eau ? (flotte ? NOYE.replace('.46', '.80') + (n.transparent ? ' diffuseColor.a*=mix(1.0,.30,smoothstep(0.0,.05,nz));' : '') : NOYE) : 'float nz=-1.0; float humide=0.0;'))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.34,humide*step(nz,.03));').replace('#include <opaque_fragment>', (filets ? FILETS : '') + '\n#include <opaque_fragment>').replace('#include <tonemapping_fragment>', BRUME); };
    n.customProgramCacheKey = () => ['bisik', vent, eau, filets, roche, flotte, n.transparent].join('|'); return n;
  }

  /* ---------- le sol : galets, puis herbe quand on monte ---------- */
  const mS = M.sol[0].m.clone(); mS.map.wrapS = mS.map.wrapT = THREE.RepeatWrapping; mS.map.anisotropy = 8; mS.roughness = .95;
  mS.onBeforeCompile = s => { Object.assign(s.uniforms, U); voirMonde(s);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec4 t1=texture2D(map,vMapUv), t2=texture2D(map,vMapUv.yx*.63+.37); float q=texture2D(uTuile,vMonde.xy*.05).b, q2=texture2D(uTuile,vMonde.xy*.31).b, q3=texture2D(uTuile,vMonde.xy*1.3).b; vec3 ga=mix(t1.rgb,t2.rgb,smoothstep(.42,.58,q))*1.35;
      float he=smoothstep(.50,.98,vMonde.z+(q2-.5)*.55+(q-.5)*.5); vec3 ve=mix(vec3(.050,.105,.018),vec3(.170,.215,.045),q2*.6+q3*.45); ve=mix(ve,vec3(.040,.078,.022),smoothstep(3.0,11.0,vMonde.z)); vec3 sa=vec3(.085,.080,.076)*(.7+.6*q3); ga=mix(ga,sa,smoothstep(.50,.72,q2)*.75); diffuseColor.rgb*=mix(ga,ve,he);`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + NOYE).replace('#include <normal_fragment_maps>', 'vec3 n0=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,n0+vec3(q3-.5,q2-.5,0.0)*.5,he*.92));').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.38,humide*step(nz,.03));').replace('#include <opaque_fragment>', FILETS + '\n#include <opaque_fragment>').replace('#include <tonemapping_fragment>', BRUME); };
  const terre = new THREE.Mesh(M.sol[0].g, mS); terre.receiveShadow = true; terre.frustumCulled = false; scene.add(terre);
  const plaine = new THREE.Mesh(new THREE.RingGeometry(44, 100, 48, 1, 0, Math.PI), habiller(new THREE.MeshStandardMaterial({ roughness: 1 }), { couleur: 0x44592a, eau: false })); plaine.position.set(0, 0, -1.1); scene.add(plaine);

  for (const n of ['vacoa', 'cocotier']) M[n].forEach(q => { q.m = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide, roughness: .78 }); });
  M.vouve.forEach(q => { q.m = q.m.clone(); q.m.color.multiplyScalar(1.75); });
  /* ---------- semer en instances ---------- */
  const T4 = new THREE.Matrix4(), TQ = new THREE.Quaternion(), TP = V3(0, 0, 0), TS = V3(1, 1, 1), TE = new THREE.Euler();
  const pose = (x, y, z, s, a = 0, bx = 0, by = 0, sz) => { TE.set(bx, by, a); TQ.setFromEuler(TE); TP.set(x, y, z); TS.set(s, s, sz || s); return T4.compose(TP, TQ, TS).clone(); };
  function semer(n, L4, opt = {}) { if (!L4.length || !M[n]) return []; return M[n].map(({ g, m }) => { const o = new THREE.InstancedMesh(g, habiller(m, opt), L4.length); L4.forEach((q, i) => o.setMatrixAt(i, q)); if (opt.teintes) L4.forEach((q, i) => o.setColorAt(i, opt.teintes(i))); o.castShadow = opt.ombre !== false; o.receiveShadow = true; o.computeBoundingSphere(); scene.add(o); return o; }); }
  const R = alea(1789), ent = (a, b) => a + R() * (b - a), bordD = (x, y) => { const [a, b] = rive(borne(y, -5, 10)); return x < milieu(y) ? a - x : x - b; };
  { // les galets : sur les berges, au bord et au fond ; aucun ne dépasse dans la zone de pêche
    const lots = Array.from({ length: 6 }, () => []), NG = [620, 1150, 1900][Q];
    for (let i = 0; i < NG; i++) { const y = ent(-8.2, 15.5), c = milieu(y), x = c + ent(-7.4, 7.4), z = sol(x, y); if (z > .85 + R() * .4) continue; let s = .05 + .30 * Math.pow(R(), 2.6); const d = bordD(x, y); if (d < .15) { s = Math.min(s * (1 + .3 * R()), (-z - .10) * 1.1); if (s < .05) continue; } else s *= 1.15; lots[Math.floor(R() * 6)].push(pose(x, y, z + s * .22, s, R() * 6.28, ent(-.3, .3), ent(-.3, .3))); }
    lots.forEach((l, i) => semer('galet' + i + '_loin', l, { roche: true, filets: true, ombre: Q > 0 }));
    const B = Array.from({ length: 4 }, () => []); // les gros blocs des berges
    for (let i = 0; i < 54; i++) { const y = ent(-7.6, 24), k = R() < .5 ? -1 : 1, hw = y > 10 ? 2.6 : 3.7, x = milieu(y) + k * (hw + ent(.1, 1.7)), s = ent(.24, .62) * (y > 9 ? 1.5 : 1), z = sol(x, Math.min(y, 15.9)); if (y < 8 && s > .4 && x * k < 4) continue; B[i % 4].push(pose(x, y, (y > 15.8 ? .1 : z) - s * .12, s, R() * 6.28, 0, 0, s * ent(.7, 1))); }
    for (let i = 0; i < 12; i++) { const y = ent(10.5, 34), x = milieu(y) + ent(-1.5, 1.5); B[i % 4].push(pose(x, y, -.25, ent(.4, .8), R() * 6.28)); }
    B.forEach((l, i) => semer('bloc' + i + '_loin', l, { roche: true, filets: true }));
  }
  { // la végétation : hautes herbes, songes au bord de l'eau, fougères, vacoas et cocotiers près de la mer, arbres sur les pentes
    const P = {}, met = (n, m) => (P[n] || (P[n] = [])).push(m), kq = [.45, .75, 1][Q], cote = () => R() < .5 ? -1 : 1, lieu = (y, d) => { const k = cote(), h = y > 10 ? 2.7 : 3.7; return milieu(y) + k * (h + d); }, haut = (x, y) => y < 15.9 && Math.abs(x) < 9.9 ? sol(x, y) : null;
    const libre = (x, y, d = 2.5) => Math.hypot(x + 8.1, y - 6.4) < d;   // la place de la kaz du pêcheur
    const ray = new THREE.Raycaster(), hs = (x, y) => { const h = haut(x, y); if (h !== null) return h; ray.set(V3(x, y, 80), V3(0, 0, -1)); const t = ray.intersectObject(terre)[0]; return t ? t.point.z : null; };
    for (let i = 0; i < 520 * kq; i++) { const y = ent(-5.5, 16) , x = lieu(y, 1.25 + 4.6 * Math.pow(R(), 1.3)), z = haut(x, y); if (z === null || z < .5 || libre(x, y)) continue; met('haute' + i % 3, pose(x, y, z - .03, ent(.5, 1.05), R() * 6.28)); }
    for (let i = 0; i < 560 * kq; i++) { const y = ent(-6.5, 15), x = lieu(y, .55 + 2.4 * R()), z = haut(x, y); if (z === null || z < .22 || libre(x, y)) continue; met(['basse0', 'basse1', 'seche'][i % 3], pose(x, y, z - .02, ent(.6, 1.2), R() * 6.28)); }
    for (let i = 0; i < 46 * kq; i++) { const y = ent(1.5, 15), x = lieu(y, .35 + 1.0 * R()), z = haut(x, y); if (z === null || z < .06) continue; const n = i % 2, m = pose(x, y, z - .04, ent(.7, 1.25), R() * 6.28); met('songe' + n, m); met('songe' + n + '_tige', m); }
    for (let i = 0; i < 120 * kq; i++) { const y = ent(0, 15.8), x = lieu(y, 1.4 + 3 * R()), z = haut(x, y); if (z === null || z < .6) continue; met('fougere1', pose(x, y, z + .16, ent(.8, 1.7), R() * 6.28)); }
    for (const [x, y, s, a] of [[-7.4, .4, .85, .4], [-9.3, 2.6, 1, 2.1], [7.7, 1.2, .9, 3.6], [9.2, 5.2, 1.1, 5.2], [-9.4, 9.5, 1.15, 1.1], [7.2, 11.5, 1.1, 4.1]]) { const z = hs(x, y); if (z !== null) met('vacoa', pose(x, y, z - .08, s, a)); }
    for (const [x, y, s, a] of [[-11.6, 9.2, 1.0, .9], [10.8, 7.6, 1.1, 2.9], [11.8, 13, 1.1, 4.4], [-15.5, 13.5, 1.15, 5.5]]) { const z = hs(x, y); if (z !== null) met('cocotier', pose(x, y, z - .1, s, a)); }
    for (let i = 0; i < [40, 66, 110][Q]; i++) { const y = 8 + 56 * Math.pow(R(), .9), x = lieu(y, (y < 14 ? 6.2 : 5.5) + 20 * Math.pow(R(), .8)), z = hs(x, y); if (z === null || z < .8 || libre(x, y, 3.6)) continue; const n = i % 3, m = pose(x, y, z - ent(.7, 1.5), ent(.34, .74), R() * 6.28); met('tronc' + n, m); met('feuillage' + n, m); }
    const vert = i => new THREE.Color().setHSL(.21 + .06 * Math.sin(i * 12.9), .30, .5 + .16 * Math.sin(i * 7.7)).multiplyScalar(1.9);
    for (const n in P) semer(n, P[n], { vent: /haute|basse|seche/.test(n) ? .30 : /feuillage/.test(n) ? .022 : /vacoa|cocotier/.test(n) ? .03 : /songe|fougere/.test(n) ? .10 : 0, eau: false, ombre: /feuillage|vacoa|cocotier|haute/.test(n), teintes: /haute|basse|feuillage/.test(n) ? vert : null });
  }

  /* ---------- l'eau : ronds calculés, courant, écume ---------- */
  const RN = [96, 128, 160][Q], RM = Math.round(RN * 1.5), opt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false };
  let r0 = new THREE.WebGLRenderTarget(RN, RM, opt), r1 = new THREE.WebGLRenderTarget(RN, RM, opt); const GO = Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 0, 0)), file = [];
  const plein = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sceneR = new THREE.Scene(), matR = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, px: { value: new THREE.Vector2(1 / RN, 1 / RM) }, g: { value: GO }, n: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
    fragmentShader: `uniform sampler2D t; uniform vec2 px; uniform vec4 g[16]; uniform int n; varying vec2 u; void main(){ vec4 c=texture2D(t,u); float s=texture2D(t,u+vec2(px.x,0.0)).r+texture2D(t,u-vec2(px.x,0.0)).r+texture2D(t,u+vec2(0.0,px.y)).r+texture2D(t,u-vec2(0.0,px.y)).r; float h=(c.r+(s*.25-c.r)*.92)*2.0-c.g; h=mix(h,(s*.5-c.g),.0); h*=.978; vec2 p=vec2(${X0}.0,${Y0}.0)+u*vec2(${LX}.0,${LY}.0); for(int i=0;i<16;i++){ if(i>=n) break; float d=distance(p,g[i].xy)/g[i].z; h-=g[i].w*exp(-d*d*2.5); } gl_FragColor=vec4(clamp(h,-1.0,1.0),c.r,0.0,1.0); }` });
  sceneR.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matR));
  const goutte = (x, y, r, f) => { if (file.length < 160) file.push([x, y, Math.max(r, LX / RN * 1.3), f]); };
  const FN = 48, FM = 72, flux = new Float32Array(FN * FM * 4), tFlux = new THREE.DataTexture(flux, FN, FM, THREE.RGBAFormat, THREE.FloatType); let cible = 1; const uCour = { value: 1 };
  { const ok = renderer.extensions.has('OES_texture_float_linear'); if (ok) tFlux.magFilter = tFlux.minFilter = THREE.LinearFilter; }
  function obstacles(O) { // écoulement autour de chaque pierre (cylindre), sillage d'écume en aval ; l'aval est vers -y
    for (let j = 0; j < FM; j++) for (let i = 0; i < FN; i++) { const x = X0 + LX * (i + .5) / FN, y = Y0 + LY * (j + .5) / FM, pr = -sol(x, y); let vx = -(milieu(y + .4) - milieu(y)) / .4, vy = -1, e = 0; const s = pas(0, .5, pr) * (y < -6 ? .35 : 1); vx *= s; vy *= s;
      for (const o of O) { const dx = x - o.x, dy = y - o.y, d2 = dx * dx + dy * dy + 1e-3, r2 = o.r * o.r; if (d2 < r2 * 9) { const k = r2 / Math.max(d2, r2); vx += -s * 2 * k * (dx * dy) / d2 * -1 * .9; vy += s * k * ((dy * dy - dx * dx) / d2) * .9; } if (dy < o.r * .4 && dy > -2.3) { const l = o.r * (1.05 - dy * .22), t = 1 - pas(l * .35, l, Math.abs(dx)); e = Math.max(e, t * (1 - pas(0, 2.3, -dy)) * .85); } if (dy >= 0 && d2 < r2 * 2.4) e = Math.max(e, .55); }
      if (y > 9) e = Math.max(e, .35 * pas(9, 13, y)); const k = (j * FN + i) * 4; flux[k] = vx; flux[k + 1] = vy; flux[k + 2] = e; flux[k + 3] = 1; }
    tFlux.needsUpdate = true;
  }
  const tLit = (() => { const d = new Uint16Array(LN * LM); for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(lit[i] / 4000); const t = new THREE.DataTexture(d, LN, LM, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  let tFond = null; const uFond = { value: null }, uRes = { value: new THREE.Vector2(1, 1) };
  const matEau = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { ...U, tFond: uFond, uRes, tLit: { value: tLit }, tOnde: { value: null }, tFlux: { value: tFlux }, uCour },
    vertexShader: `uniform float uT,uNiv; varying vec3 vP; void main(){ vP=position; float k=smoothstep(-6.0,-12.0,position.y); vP.z=uNiv+k*(.16*sin(position.y*.9+uT*.95+sin(position.x*.35)*.7)+.07*sin(position.y*1.9+position.x*.6+uT*1.6)); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: `uniform vec3 uSoleil,uSolCol,uHaut,uBas,uBrume; uniform float uT,uNiv,uTrouble,uPluie,uNuage,uLum,uEclair,uCour; uniform sampler2D uTuile,tFond,tLit,tOnde,tFlux; uniform vec2 uRes; varying vec3 vP; ${CIEL}
    vec3 lin(vec3 c){ return pow(c,vec3(2.2)); } vec3 aces(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.0,1.0); }
    void main(){ vec2 g=(vP.xy-vec2(${X0}.0,${Y0}.0))/vec2(${LX}.0,${LY}.0); bool dedans=g.y<.985; float prof=dedans?uNiv-texture2D(tLit,g).r:.42; if(vP.y<-9.0) prof=max(prof,.9); if(prof<.004) discard;
      vec4 fl=dedans?texture2D(tFlux,g):vec4(0.0,-1.0,.34,1.0); float mer=smoothstep(-5.6,-8.8,vP.y); vec2 v=fl.xy*uCour*mix(.62,.12,mer);
      float a=fract(uT*.55), b=fract(uT*.55+.5), m=abs(1.0-2.0*a); vec2 p=vP.xy*.30; vec4 A=texture2D(uTuile,p-v*(a-.5)*.55), B=texture2D(uTuile,p+.37-v*(b-.5)*.55); vec4 C=texture2D(uTuile,vP.xy*.83-v*(a-.5)*1.5), D=texture2D(uTuile,vP.xy*.83+.61-v*(b-.5)*1.5);
      vec2 s=(mix(A.rg,B.rg,m)-.5)*1.15+(mix(C.rg,D.rg,m)-.5)*.70; float viv=mix(.42,1.0,clamp(length(v)*1.5,0.0,1.0)); s*=viv*(1.0+uNuage*.25);
      vec2 e=vec2(1.0/${RN}.0,1.0/${RM}.0); float o0=texture2D(tOnde,g).r; vec2 gr=vec2(texture2D(tOnde,g+vec2(e.x,0.0)).r-texture2D(tOnde,g-vec2(e.x,0.0)).r,texture2D(tOnde,g+vec2(0.0,e.y)).r-texture2D(tOnde,g-vec2(0.0,e.y)).r)*1.9; if(dedans) s+=gr;
      vec3 V=normalize(cameraPosition-vP), N=normalize(vec3(-s*.62,1.0)); float dist=length(cameraPosition-vP), F=.02+.98*pow(1.0-max(dot(N,V),0.0),5.0);
      vec2 uv=gl_FragCoord.xy/uRes, dv=((mix(A.rg,B.rg,m)-.5)*.15+(mix(C.rg,D.rg,m)-.5)*.02+gr*.16)*clamp(prof*2.2,0.0,1.0)*vec2(uRes.y/uRes.x,1.0)*(1.0/dist); vec3 fond=lin(texture2D(tFond,uv+dv).rgb); float ch=prof/max(.30,V.z);
      vec3 clair=vec3(.030,.235,.225), vase=vec3(.20,.125,.060); vec3 dif=mix(clair,vase,uTrouble)*uLum*(.55+.45*(1.0-uNuage)); fond=fond*exp(-ch*mix(vec3(.62,.12,.15),vec3(3.2,4.2,5.4),uTrouble)); vec3 c=mix(fond,dif,1.0-exp(-ch*mix(.26,3.6,uTrouble)-mer*prof*1.1));
      vec3 r=reflect(-V,N); r.z=abs(r.z); vec3 rc=ciel(r); float rel=smoothstep(.34,.06,r.z+(texture2D(uTuile,r.xy*.7).b-.5)*.12)*step(0.0,r.y); rc=mix(rc,vec3(.045,.085,.035)*(uSolCol*.8+uHaut)*(1.0-uNuage*.4),rel*.80); rc=aces(rc*uLum*.95); c=mix(c,rc,clamp(F*1.25+.03,0.0,.92));
      vec3 H=normalize(uSoleil+V); c+=uSolCol*pow(max(dot(normalize(vec3(-s*.95,1.0)),H),0.0),420.0)*1.35*(1.0-uNuage)*uLum;
      float br=mix(C.b,D.b,m), br2=mix(A.b,B.b,m); float bordE=(1.0-smoothstep(.0,.13,prof))*.72*(.6+.4*sin(uT*.8+vP.x*2.0+br2*6.0)); float pe=fl.z*mix(.7,1.15,clamp(uCour,0.0,1.6)); float ec=max(max(pe,bordE),smoothstep(.10,.34,abs(o0))*.55);
      float vg=0.0; { float y=vP.y+br2*1.6+sin(vP.x*.28)*.9; for(int i=0;i<3;i++){ float f=fract(uT*.075+float(i)*.333), yy=mix(-14.5,-5.4,f); float d=y-yy; vg=max(vg,(smoothstep(-1.5-f*1.6,0.0,d)*(1.0-smoothstep(0.0,.22,d)))*smoothstep(0.0,.2,f)*(1.0-smoothstep(.72,1.0,f))); } } ec=max(ec,vg*(.42+.55*smoothstep(.35,.65,br2)));
      float mou=smoothstep(1.02-ec*.86,1.22-ec*.70,br*.62+br2*.55); vec3 ecu=mix(vec3(.82,.87,.88),vec3(.50,.40,.28),uTrouble*.75)*(.40+.60*(1.0-uNuage*.6))*mix(vec3(1.0),uSolCol,.35)*uLum; c=mix(c,ecu,mou*.88);
      if(uPluie>.01){ vec2 q=vP.xy*2.6; float t=uT*1.6; for(int k=0;k<2;k++){ vec2 i=floor(q), f=fract(q)-.5; float h=fract(sin(dot(i,vec2(12.98,78.23))+float(k)*7.1)*43758.5), w=fract(t+h); vec2 of=(vec2(fract(h*17.0),fract(h*31.0))-.5)*.5; float d=length(f-of); c+=vec3(.13,.16,.18)*uLum*smoothstep(.05,.0,abs(d-w*.42))*(1.0-w)*step(h,uPluie*.8); q=q*1.37+3.1; } }
      c=mix(c,aces(uBrume*uLum),1.0-exp(-max(dist-18.0,0.0)*(.0052+uNuage*.007))); c+=uEclair*vec3(.16,.19,.25)*(.4+F); float al=smoothstep(.004,.05,prof); gl_FragColor=vec4(pow(clamp(c,0.0,1.0),vec3(1.0/2.2)),al); }` });
  const gE = new THREE.PlaneGeometry(84, 92, 42, Q ? 92 : 60); gE.translate(0, 28, 0); { const p = gE.attributes.position; for (let i = 0; i < p.count; i++) { const y = Math.min(p.getY(i), 68), k = pas(9, 14, y); p.setY(i, y); p.setX(i, mel(p.getX(i), milieu(y) + borne(p.getX(i), -3.4, 3.4), k)); } } const eau = new THREE.Mesh(gE, matEau); eau.renderOrder = 5; eau.frustumCulled = false; scene.add(eau);
  const tailleB = new THREE.Vector2();
  eau.onBeforeRender = () => { if (tFond && renderer.getRenderTarget() === null) renderer.copyFramebufferToTexture(tFond); };
  function taille() { renderer.getDrawingBufferSize(tailleB); if (tFond && tFond.image.width === tailleB.x && tFond.image.height === tailleB.y) return; if (tFond) tFond.dispose(); tFond = new THREE.FramebufferTexture(tailleB.x, tailleB.y); tFond.magFilter = tFond.minFilter = THREE.LinearFilter; uFond.value = tFond; uRes.value.copy(tailleB); }

  /* ---------- la pluie : des traits qui tombent, calculés par la carte graphique ---------- */
  const NP = [500, 900, 1500][Q], gP = new THREE.BufferGeometry(); { const p = new Float32Array(NP * 6), k = new Float32Array(NP * 2), r = alea(5); for (let i = 0; i < NP; i++) { const x = -12 + 24 * r(), y = -12 + 26 * r(), s = r(); p.set([x, y, s, x, y, s], i * 6); k[i * 2] = 0; k[i * 2 + 1] = 1; } gP.setAttribute('position', new THREE.BufferAttribute(p, 3)); gP.setAttribute('aB', new THREE.BufferAttribute(k, 1)); }
  const pluie = new THREE.LineSegments(gP, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'uniform float uT,uVent,uPluie; attribute float aB; varying float vA; void main(){ float z=fract(position.z-uT*1.15)*13.0; vec3 q=vec3(position.xy,z+aB*.62); q.xy+=vec2(.8,.45)*uVent*.35*(z+aB*.62-6.0); vA=step(position.z,uPluie)*(.12+.20*aB); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.0); }', fragmentShader: 'varying float vA; void main(){ if(vA<.01) discard; gl_FragColor=vec4(.80,.86,.92,vA); }' })); pluie.frustumCulled = false; pluie.renderOrder = 20; pluie.visible = false; scene.add(pluie);

  /* ---------- heure, temps qu'il fait ---------- */
  const E = { azimut: AZIMUTS[0], heure: 6.6, orage: 0, orageV: 0, trouble: 0, troubleV: 0, niv: 0, nivV: 0, pluie: 0, pluieV: 0, vent: .35, ventV: .35, eclair: 0, ombreT: 0, cle: '' }, cA = new THREE.Color(), cB = new THREE.Color();
  const jour = (() => { const d = new Date(), z = new Date(d.getFullYear(), 0, 0); return Math.round((d - z) / 864e5); })();
  function lumiere() {
    const s = window.KwFX_OMBRES ? KwFX_OMBRES.soleil({ heure: E.heure, jour }) : { azimut: 1.85, elevation: .5 }, el = Math.max(.27, s.elevation), az = s.azimut - E.azimut * Math.PI / 180, bas = 1 - pas(.12, .75, s.elevation), o = E.orage, nuit = 1 - pas(-.05, .16, s.elevation);
    U.uSoleil.value.set(Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el)); soleil.position.copy(U.uSoleil.value).multiplyScalar(40).add(V3(0, 1, 0)); soleil.target.position.set(0, 1, 0); soleil.target.updateMatrixWorld();
    U.uSolCol.value.setRGB(1, mel(.93, .72, bas), mel(.80, .42, bas)).multiplyScalar(mel(1.15, 1.02, bas)); soleil.color.copy(U.uSolCol.value); soleil.intensity = 6.0 * (1 - .88 * o);
    U.uHaut.value.setRGB(mel(.06, .07, bas), mel(.25, .27, bas), mel(.80, .78, bas)).lerp(cA.setRGB(.20, .23, .27), o * .92); U.uBas.value.setRGB(mel(.62, 1.28, bas), mel(.86, .84, bas), mel(1.04, .58, bas)).lerp(cA.setRGB(.40, .44, .48), o * .94);
    U.uBrume.value.copy(U.uBas.value).multiply(cB.setRGB(.74, .90, 1.16)).lerp(U.uHaut.value, .22).multiplyScalar(.84); U.uNuage.value = mel(.30, .97, o); U.uLum.value = mel(1, .52, o) * mel(1, .62, nuit); voute.color.copy(U.uHaut.value).lerp(U.uBas.value, .45); voute.groundColor.setRGB(.16, .17, .10); voute.intensity = mel(2.0, 1.75, o) * mel(1, .75, nuit);
    renderer.shadowMap.needsUpdate = true;
  }
  /* ---------- la caméra : posée derrière la mer, elle regarde l'amont ---------- */
  const cam = { k: 0, kV: 0, jeu: { p: V3(0, 0, 0), c: V3(0, 0, 0), f: 45 }, vue: { p: V3(0, 0, 0), c: V3(0, 0, 0), f: 45 }, t: 0, sec: 0 }, vP = V3(0, 0, 0), vC = V3(0, 0, 0);
  function cadrer(W, H) {
    const r = W / H, port = r < 1, J = cam.jeu, V = cam.vue;
    if (port) { const k = pas(.45, .78, r); J.f = mel(58, 50, k); const l = mel(4.15, 4.9, k), th = Math.atan(Math.tan(J.f * Math.PI / 360) * r), D = l / Math.tan(th), a = .62; J.c.set(0, -.2, 0); J.p.set(0, J.c.y - Math.cos(a) * D, Math.sin(a) * D); V.f = 60; V.p.set(1.4, -9.6, 2.5); V.c.set(-1.4, 9, 4.0); }
    else { const k = pas(1.3, 2.1, r); J.f = mel(45, 41, k); const a = mel(.56, .54, k); J.c.set(0, 1.35, 0); const D = mel(14.6, 14.4, k); J.p.set(0, J.c.y - Math.cos(a) * D, Math.sin(a) * D); V.f = 42; V.p.set(2.2, -10.2, 2.3); V.c.set(-2.2, 9, 3.2); }
    camera.near = .4; camera.far = 1700; camera.aspect = r; bouger(0);
  }
  function bouger(dt) { cam.t += dt; cam.kV += (cam.k - cam.kV) * Math.min(1, dt * 1.5); const k = pas(0, 1, cam.kV), J = cam.jeu, V = cam.vue; vP.lerpVectors(V.p, J.p, k); vC.lerpVectors(V.c, J.c, k); const b = 1 - k; vP.x += Math.sin(cam.t * .16) * (.55 * b + .05); vP.z += Math.sin(cam.t * .23) * (.12 * b + .02); cam.sec = Math.max(0, cam.sec - dt * 1.6); if (cam.sec > 0) { vP.x += Math.sin(cam.t * 61) * .06 * cam.sec; vP.z += Math.sin(cam.t * 53) * .05 * cam.sec; }
    vP.z = Math.max(vP.z, 1.1); camera.up.set(0, 0, 1); camera.position.copy(vP); camera.fov = mel(V.f, J.f, k); camera.lookAt(vC); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }

  /* ---------- les objets du jeu ---------- */
  const partages = {}; function objet(n, o = {}) { const g = new THREE.Group(), c = n + JSON.stringify(o); (partages[c] || (partages[c] = M[n].map(q => ({ g: q.g, m: habiller(q.m, o) })))).forEach(q => { const m = new THREE.Mesh(q.g, q.m); m.castShadow = m.receiveShadow = true; if (q.m.transparent) m.renderOrder = 6; /* après l'eau, sinon la surface l'efface */ g.add(m); }); return g; }
  function vouve(s = 1) { const g = new THREE.Group(), i = objet('vouve', { filets: true }); i.rotation.z = Math.PI / 2; i.scale.setScalar(s); g.add(i); return g; } // la bouche vers la mer (-y), la queue vers l'amont
  function tas(w, graine, n = 9) { const r = alea(graine), g = new THREE.Group(); for (let i = 0; i < n; i++) { const s = w * (.26 + .16 * r()) * (i < 4 ? 1.1 : .8), a = i * 2.39996, d = w * .40 * Math.sqrt(i / n), q = objet('galet' + Math.floor(r() * 2), { roche: true, filets: true }); q.scale.set(s, s, s * (1.05 + .3 * r())); q.position.set(Math.cos(a) * d * .9, Math.sin(a) * d * 1.25, (i < 5 ? -.16 : .10) * w + (r() - .4) * .08 * w); q.rotation.set((r() - .5) * .6, (r() - .5) * .6, r() * 6.28); g.add(q); } return g; }
  /* les bancs : le vrai alevin du labo, la queue bat ; la tête est vers +y */
  function alevins(max, or) {
    const s = M.bichique_loin[0], g = s.g.clone(); g.rotateZ(Math.PI / 2); g.scale(.54, .52, .48); const ph = new THREE.InstancedBufferAttribute(new Float32Array(max), 1), vi = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); ph.setUsage(THREE.DynamicDrawUsage); vi.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aPhase', ph); g.setAttribute('aVit', vi);
    const m = s.m.clone(); m.side = THREE.DoubleSide; m.roughness = .32; if (or) m.color.setRGB(2.4, 1.5, .42); else m.color.setRGB(1.9, 1.95, 1.8); m.emissive.setRGB(...(or ? [.42, .23, .02] : [.15, .17, .155]));
    m.onBeforeCompile = c => { Object.assign(c.uniforms, U); c.vertexShader = c.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPhase,aVit; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float t=clamp(.42-position.y*1.9,0.0,1.3); transformed.x+=sin(uT*(9.0+aVit*15.0)+aPhase-t*2.4)*.036*pow(t,1.6)*(.45+aVit); }'); }; m.customProgramCacheKey = () => 'bisik-alevin';
    const o = new THREE.InstancedMesh(g, m, max); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.count = 0; o.castShadow = false; scene.add(o); return { m: o, ph: ph.array, vit: vi.array, a: [ph, vi] };
  }
  let kaz = null, kazN = -1; async function maison(n) { if (n === kazN) return; kazN = n; if (kaz) { scene.remove(kaz); kaz = null; } if (!n) return; try { const g = await modele('kaz-' + n + '.glb'); if (n !== kazN) return; const o = new THREE.Group(); o.add(g.scene); g.scene.rotation.x = Math.PI / 2; g.scene.traverse(q => { if (q.isMesh) { q.castShadow = q.receiveShadow = true; const h = m => habiller(m, { eau: false }); q.material = Array.isArray(q.material) ? q.material.map(h) : h(q.material); } }); const e = [.50, .46, .40][n - 1]; o.scale.setScalar(e); o.rotation.z = .95; o.position.set(-8.3, 6.5, sol(-8.3, 6.5) - .06); scene.add(o); kaz = o; renderer.shadowMap.needsUpdate = true; } catch (x) { kazN = -1; } }
  const oiseaux = {}; async function oiseau(n) { if (!oiseaux[n]) oiseaux[n] = modele(n + '.glb'); const g = await oiseaux[n], c = cloner(g.scene), o = new THREE.Group(); c.rotation.x = Math.PI / 2; c.traverse(q => { if (q.isMesh) { q.castShadow = false; q.frustumCulled = false; } }); o.add(c); const mx = new THREE.AnimationMixer(c), A = {}; g.animations.forEach(a => A[a.name] = mx.clipAction(a)); let cour = null; return { objet: o, mixer: mx, jouer(k, f = .22, v = 1) { const a = A[k]; if (!a || cour === a) return; a.reset(); a.timeScale = v; a.fadeIn(f).play(); if (cour) cour.fadeOut(f); cour = a; }, maj(dt) { mx.update(dt); } }; }

  horizon(0); obstacles([]); lumiere(); taille();
  let accu = 0;
  const S = {
    sol, rive, milieu, maison, objet, vouve, tas, alevins, oiseau, obstacles, cadrer, taille, modeles: M, etat: E, cam, soleil, uniforms: U, terre, habiller,
    embouchure(i) { E.azimut = AZIMUTS[i] || AZIMUTS[0]; horizon(i); lumiere(); },
    heure(h) { if (Math.abs(h - E.heure) > .03) { E.heure = h; lumiere(); } },
    temps({ orage, trouble, niveau, pluie, vent, courant }) { if (orage !== undefined) E.orageV = orage; if (trouble !== undefined) E.troubleV = trouble; if (niveau !== undefined) E.nivV = niveau; if (pluie !== undefined) E.pluieV = pluie; if (vent !== undefined) E.ventV = vent; if (courant !== undefined) cible = courant; },
    eclair(f = 1) { E.eclair = Math.max(E.eclair, f); }, secouer(f = 1) { cam.sec = Math.max(cam.sec, f); },
    vers(k) { cam.k = k; }, ombres() { renderer.shadowMap.needsUpdate = true; },
    onde(x, y, f = .5, r = .22) { goutte(x, y, r, borne(f, -1, 1.4) * .16); },
    /* après un changement de cadre ou de densité */
    maj(dt) {
      U.uT.value += dt; const l = (a, b, v) => a + (b - a) * Math.min(1, dt * v), o = E.orage; E.orage = l(E.orage, E.orageV, .55); E.trouble = l(E.trouble, E.troubleV, .7); E.niv = l(E.niv, E.nivV, .8); E.pluie = l(E.pluie, E.pluieV, .8); E.vent = l(E.vent, E.ventV, .7); uCour.value = l(uCour.value, cible, 1.2); E.eclair = Math.max(0, E.eclair - dt * 3.4);
      U.uTrouble.value = E.trouble; U.uNiv.value = E.niv; U.uPluie.value = E.pluie; U.uVent.value = E.vent; U.uEclair.value = E.eclair * (.6 + .4 * Math.sin(U.uT.value * 70)); pluie.visible = E.pluie > .02; if (Math.abs(E.orage - o) > .0008) lumiere();
      E.ombreT -= dt; if (E.ombreT <= 0) { E.ombreT = Q > 1 ? .10 : .3; renderer.shadowMap.needsUpdate = true; } bouger(dt);
      if (E.pluie > .05) for (let i = 0; i < 2; i++) if (Math.random() < E.pluie) goutte(-4 + 8 * Math.random(), -6 + 14 * Math.random(), .16, .05);
      accu = Math.min(accu + dt, .05); let t = 0; const c = renderer.getRenderTarget(); while (accu >= 1 / 60 && t++ < 2) { accu -= 1 / 60; const n = Math.min(16, file.length); for (let i = 0; i < n; i++) GO[i].set(...file[i]); file.splice(0, n); matR.uniforms.n.value = n; matR.uniforms.t.value = r0.texture; renderer.setRenderTarget(r1); renderer.render(sceneR, plein); [r0, r1] = [r1, r0]; } renderer.setRenderTarget(c); matEau.uniforms.tOnde.value = r0.texture;
    },
    triangles: () => renderer.info.render.triangles, appels: () => renderer.info.render.calls
  };
  return S;
}
