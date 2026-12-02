// =====================================================================
// PLAS PÉI : le monde 3D (terrain, mer, caméra inclinée, repères)
// 1 unité du monde = 1 km. La carte vient du relief de Letchi Express.
// =====================================================================
import { THREE, creerMonde, qualite } from '../commun/kwelafe.js';
import { KM, W, H, ll2xz } from './donnees.js';
import { COMMUNES } from './limites.js';

export const EX = 1.35;                            // exagération du relief
export const PITCH = 60 * Math.PI / 180;           // carte inclinée de 30° : vue à 60° au-dessus de l'horizon

export const monde = creerMonde({
  fov: 36, ciel: false, fond: 0x0a2a5a, exposition: 1.0,
  soleil: { elevation: 42, azimut: 225, intensite: 2.3 }, intensiteEnv: 0.75,
  bloom: { force: 0.2, seuil: 0.92 },
});
export const { scene, camera, renderer } = monde;
monde.soleil.castShadow = false;
camera.near = 4; camera.far = 6000; camera.updateProjectionMatrix();
export const canvas = renderer.domElement;
canvas.setAttribute('aria-label', 'Carte de La Réunion');
scene.fog = new THREE.Fog(0xa9d6ee, 120, 400);

// ---------- relief ----------
const hm = new Float32Array(W * H);
function hPx(px, py) {
  px = Math.max(0, Math.min(W - 1.001, px)); py = Math.max(0, Math.min(H - 1.001, py));
  const x = px | 0, y = py | 0, fx = px - x, fy = py - y, i = y * W + x;
  return (hm[i] * (1 - fx) + hm[i + 1] * fx) * (1 - fy) + (hm[i + W] * (1 - fx) + hm[i + W + 1] * fx) * fy;
}
export const hauteurM = (x, z) => hPx(x / KM + W / 2, z / KM + H / 2);
export const surf = (x, z) => { const m = hauteurM(x, z); return m > 0 ? m * EX / 1000 : 0; };

export const chargerImage = url => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error(url)); i.src = url; });
export const chargerTexture = url => new Promise((ok, ko) => new THREE.TextureLoader().load(url, ok, undefined, ko));

export const temps = { value: 0 };
let terrain = null, mer = null;

export function construireTerrain(imgRelief, texCouleur) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(imgRelief, 0, 0);
  const d = cx.getImageData(0, 0, W, H).data;
  for (let i = 0; i < W * H; i++) hm[i] = ((d[i * 4] * 256 + d[i * 4 + 1]) / 10) - 4400;
  const stride = [4, 3, 2][qualite];
  const SX = Math.floor((W - 1) / stride), SY = Math.floor((H - 1) / stride), nv = (SX + 1) * (SY + 1);
  const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  for (let iy = 0; iy <= SY; iy++) for (let ix = 0; ix <= SX; ix++) {
    const k = iy * (SX + 1) + ix, px = ix * (W - 1) / SX, py = iy * (H - 1) / SY, m = hPx(px, py);
    pos[k * 3] = (px - W / 2) * KM; pos[k * 3 + 1] = m > 0 ? m * EX / 1000 : m * 0.15 / 1000; pos[k * 3 + 2] = (py - H / 2) * KM;
    uv[k * 2] = px / (W - 1); uv[k * 2 + 1] = 1 - py / (H - 1);
  }
  const idx = new Uint32Array(SX * SY * 6); let t = 0;
  for (let y = 0; y < SY; y++) for (let x = 0; x < SX; x++) {
    const a = y * (SX + 1) + x, b = a + 1, c = a + SX + 1, e = c + 1;
    idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = e;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  texCouleur.colorSpace = THREE.SRGBColorSpace;
  texCouleur.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const mat = new THREE.MeshStandardMaterial({ map: texCouleur, roughness: 0.93, metalness: 0 });
  // ombres de nuages qui glissent sur l'île (calculées dans la carte graphique)
  mat.onBeforeCompile = sh => {
    sh.uniforms.uT = temps;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; uniform float uT;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float nuage = vn(vWp.xz * 0.045 + vec2(uT * 0.012, uT * 0.006)) * 0.65 + vn(vWp.xz * 0.11 - vec2(uT * 0.02, 0.)) * 0.35;
      diffuseColor.rgb *= 1.0 - 0.26 * smoothstep(0.52, 0.8, nuage);`);
  };
  mat.customProgramCacheKey = () => 'plas-terrain';
  terrain = new THREE.Mesh(geo, mat);
  terrain.frustumCulled = false;
  scene.add(terrain);
}

export function construireMer(texMasque) {
  texMasque.wrapS = texMasque.wrapT = THREE.ClampToEdgeWrapping;
  texMasque.minFilter = texMasque.magFilter = THREE.LinearFilter;
  texMasque.colorSpace = THREE.NoColorSpace;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uT: temps, uMask: { value: texMasque }, uSize: { value: new THREE.Vector2(W * KM, H * KM) },
      uSun: { value: new THREE.Vector3(-0.45, 0.8, -0.4).normalize() },
      uDeep: { value: new THREE.Color('#06285e') }, uShallow: { value: new THREE.Color('#1cb5bd') }, uSky: { value: new THREE.Color('#9fd3f0') },
      uFogC: { value: new THREE.Color('#a9d6ee') }, uFogN: { value: 120 }, uFogF: { value: 420 },
    },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uFogN, uFogF; uniform vec3 uSun, uDeep, uShallow, uSky, uFogC; uniform sampler2D uMask; uniform vec2 uSize; varying vec3 vW;
      void main(){
        vec2 uv = vec2(vW.x / uSize.x + .5, vW.z / uSize.y + .5);
        vec4 m = texture2D(uMask, uv); float dep = m.r, foam = m.g;
        if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) { dep = 1.; foam = 0.; }
        vec2 p = vW.xz, g = vec2(0.);
        g += vec2(.8, .6) * cos(dot(vec2(.8, .6), p) * 5.1 + uT * 1.3) * .07;
        g += vec2(-.5, .86) * cos(dot(vec2(-.5, .86), p) * 8.3 - uT * 1.7) * .05;
        g += vec2(.2, -.98) * cos(dot(vec2(.2, -.98), p) * 13.7 + uT * 2.3) * .035;
        g += vec2(-.9, -.4) * cos(dot(vec2(-.9, -.4), p) * 21. - uT * 2.9) * .02;
        float dd = length(vW - cameraPosition); g *= exp(-dd * .045);
        vec3 n = normalize(vec3(-g.x, 1., -g.y)); vec3 V = normalize(cameraPosition - vW);
        float fr = pow(1. - max(dot(n, V), 0.), 3.) * .32 + .04;
        vec3 base = mix(uShallow, uDeep, pow(dep, .42));
        vec3 Hh = normalize(normalize(uSun) + V); float sp = pow(max(dot(n, Hh), 0.), 220.) * 0.7 * exp(-dd * .02);
        vec3 col = mix(base, uSky, fr) + vec3(1., .93, .78) * sp;
        float fo = foam * exp(-dd * .02) * smoothstep(.3, .95, sin(p.x * 10. + uT * 2.1) * sin(p.y * 9. - uT * 1.6) * .5 + .5 + foam * .5);
        col = mix(col, vec3(.95, 1., 1.), fo * .4);
        float a = mix(.45, .97, pow(dep, .5)); a = max(a, fo * .55);
        float f = smoothstep(uFogN, uFogF, dd); col = mix(col, uFogC, f);
        gl_FragColor = vec4(col, a);
      }`,
  });
  mer = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), mat);
  mer.rotation.x = -Math.PI / 2; mer.position.y = 0.004; mer.renderOrder = 2; mer.frustumCulled = false;
  scene.add(mer);
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshBasicMaterial({ color: 0x06214a, fog: false }));
  fond.rotation.x = -Math.PI / 2; fond.position.y = -0.6; scene.add(fond);
}

// ---------- la caméra : un peu de biais, avec zoom et déplacement doux ----------
export const cam = { x: 0, z: 0.8, d: 150, gx: 0, gz: 0.8, gd: 120, pitch: 1.15, gpitch: PITCH, dFit: 120, dMin: 13 };
export function calculerCadrage() {
  const ratio = innerWidth / innerHeight, t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dLargeur = 74 / (2 * t * ratio), dHauteur = 66 * Math.sin(PITCH) / (2 * t);
  cam.dFit = Math.max(dLargeur, dHauteur) * 1.02;
  scene.fog.near = cam.dFit * 1.0; scene.fog.far = cam.dFit * 3.2;
  if (mer) { mer.material.uniforms.uFogN.value = cam.dFit * 1.0; mer.material.uniforms.uFogF.value = cam.dFit * 3.2; }
}
function bornes() {
  const k = Math.min(1, Math.max(0, 1 - (cam.gd - cam.dMin) / (cam.dFit * 1.05 - cam.dMin)));  // 1 = très zoomé
  return { x: 8 + 34 * k, z: 6 + 32 * k };
}
export function allerVers(x, z, d, pitch, decale = false) {
  cam.gd = Math.max(cam.dMin, Math.min(cam.dFit * 1.08, d ?? cam.gd));
  if (decale) z += cam.gd * 0.09;          // le point d'intérêt monte dans la zone libre, entre le haut et le panneau du bas
  const b = bornes();
  cam.gx = Math.max(-b.x, Math.min(b.x, x)); cam.gz = Math.max(0.8 - b.z, Math.min(0.8 + b.z, z));
  if (pitch !== undefined) cam.gpitch = pitch;
}
export const vueIle = () => allerVers(0, 0.8, cam.dFit * 1.02, PITCH);
export function majCamera(dt) {
  const k = 1 - Math.exp(-dt * 7);
  cam.x += (cam.gx - cam.x) * k; cam.z += (cam.gz - cam.z) * k;
  cam.d = Math.exp(Math.log(cam.d) + (Math.log(cam.gd) - Math.log(cam.d)) * k);
  cam.pitch += (cam.gpitch - cam.pitch) * k;
  const sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
  camera.position.set(cam.x, cam.d * sp, cam.z + cam.d * cp);
  camera.lookAt(cam.x, 0, cam.z);
}

// ---------- pointer le sol sous le doigt : on suit le rayon jusqu'au relief ----------
const rayon = new THREE.Raycaster(), ndc = new THREE.Vector2();
export function pointerSol(cx, cy, decalageY = 0) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - decalageY - r.top) / r.height) * 2 + 1);
  rayon.setFromCamera(ndc, camera);
  const o = rayon.ray.origin, d = rayon.ray.direction;
  if (d.y > -1e-4) return null;
  const t0 = (4.6 - o.y) / d.y, t1 = (-o.y) / d.y, N = 90;
  let prev = t0;
  for (let i = 1; i <= N; i++) {
    const t = t0 + (t1 - t0) * i / N;
    if (o.y + d.y * t <= surf(o.x + d.x * t, o.z + d.z * t)) {
      let a = prev, b = t;
      for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (o.y + d.y * m <= surf(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; }
      return { x: o.x + d.x * b, z: o.z + d.z * b };
    }
    prev = t;
  }
  return { x: o.x + d.x * t1, z: o.z + d.z * t1 };
}
export const versEcran = (x, z, h = 0) => monde.versEcran(new THREE.Vector3(x, surf(x, z) + h, z));
/** Distance au sol entre deux points, en km. */
export const distanceKm = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- les repères ----------
const matBrille = (couleur, intensite = 0.7) => new THREE.MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: intensite, roughness: 0.4, metalness: 0.1 });
const toujoursVisible = (g, ordre = 9) => g.traverse(o => { if (o.material) { o.material.depthTest = false; o.renderOrder = ordre; } });

/** Le repère du joueur : une goutte avec un cœur blanc. */
export function creerRepere(couleur) {
  const g = new THREE.Group();
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), matBrille(couleur, 0.6)); tete.position.y = 1.2;
  const pointe = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.95, 20), matBrille(couleur, 0.6)); pointe.rotation.x = Math.PI; pointe.position.y = 0.47;
  const coeur = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); coeur.position.set(0, 1.2, 0.2);
  const anneau = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.52, 32), new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.75 }));
  anneau.rotation.x = -Math.PI / 2; anneau.position.y = 0.04;
  g.add(pointe, tete, coeur, anneau); toujoursVisible(g);
  return g;
}
/** Le drapeau du vrai lieu : un mât clair et un fanion de la couleur du résultat. */
export function creerDrapeau(couleur, echelle = 1) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xf7f0e2, roughness: 0.5 });
  const mat_fanion = new THREE.MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: 0.55, side: THREE.DoubleSide, roughness: 0.5 });
  const mat_ = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), mat); mat_.position.y = 1.1;
  const forme = new THREE.Shape(); forme.moveTo(0, 0); forme.lineTo(1.15, 0.28); forme.lineTo(0, 0.56); forme.lineTo(0, 0);
  const fanion = new THREE.Mesh(new THREE.ShapeGeometry(forme), mat_fanion); fanion.position.set(0.04, 1.58, 0);
  const pied = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat); pied.position.y = 0.02;
  g.add(mat_, fanion, pied); g.scale.setScalar(echelle);
  g.userData.fanion = fanion;
  toujoursVisible(g, 8);
  return g;
}
/** Un disque et son contour posés sur le relief (zone de réussite, zone d'indice). */
export function creerZone(couleur, opacite = 0.2) {
  const g = new THREE.Group();
  const disque = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: opacite, depthTest: false, blending: THREE.AdditiveBlending, depthWrite: false }));
  const bord = new THREE.Mesh(new THREE.RingGeometry(0.955, 1, 64), new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.9, depthTest: false, blending: THREE.AdditiveBlending, depthWrite: false }));
  disque.rotation.x = bord.rotation.x = -Math.PI / 2; disque.renderOrder = 6; bord.renderOrder = 7;
  g.add(disque, bord); g.userData = { disque, bord };
  return g;
}
/** Une ligne en ruban qui suit le relief, de a à b (largeur en km). */
export function creerLigne(a, b, couleur, largeur = 0.25, pas = 26) {
  const pts = []; for (let i = 0; i <= pas; i++) { const t = i / pas, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; pts.push(new THREE.Vector3(x, surf(x, z) + 0.2 + Math.sin(t * Math.PI) * 0.35, z)); }
  const pos = [], idx = [], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * largeur / 2, nz = dx / l * largeur / 2;
  pts.forEach((p, i) => { pos.push(p.x + nx, p.y, p.z + nz, p.x - nx, p.y, p.z - nz); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.95, depthTest: false, side: THREE.DoubleSide }));
  m.renderOrder = 7; m.frustumCulled = false;
  m.userData.total = idx.length; geo.setDrawRange(0, idx.length);
  return m;
}
/** Fait « se dessiner » une ligne de creerLigne : p va de 0 à 1. */
export function tracerLigne(ligne, p) { const n = ligne.userData.total || 0; ligne.geometry.setDrawRange(0, Math.max(0, Math.floor(n * p / 6) * 6)); }
export const poserSurSol = (obj, x, z, h = 0) => obj.position.set(x, surf(x, z) + h, z);


// ---------- altitude, nettoyage, onde de choc ----------
/** Altitude du relief en mètres (0 sur la mer). */
export const altitudeM = (x, z) => Math.max(0, Math.round(hauteurM(x, z)));
/** Libère la mémoire graphique d'un objet retiré de la scène. */
export function disposer(obj) {
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
  });
}
/** Un anneau lumineux posé sur le sol qui grandit et s'efface (onde de choc). */
export function lancerOnde(x, z, couleur, rayonFinal = 4, duree = 0.9, h = 0.2) {
  const anneau = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  anneau.rotation.x = -Math.PI / 2; anneau.renderOrder = 8; poserSurSol(anneau, x, z, h); anneau.scale.setScalar(0.01); scene.add(anneau);
  ondes.push({ anneau, t: 0, duree, rayonFinal });
}
const ondes = [];
function majOndes(dt) {
  for (let i = ondes.length - 1; i >= 0; i--) {
    const o = ondes[i]; o.t += dt; const k = Math.min(1, o.t / o.duree), e = 1 - Math.pow(1 - k, 3);
    o.anneau.scale.setScalar(Math.max(0.01, o.rayonFinal * e)); o.anneau.material.opacity = 0.9 * (1 - k);
    if (k >= 1) { scene.remove(o.anneau); disposer(o.anneau); ondes.splice(i, 1); }
  }
}

// ---------- la vie de la carte : volcan qui respire, bateaux, paille-en-queue ----------
const vie = { volcan: null, bateaux: [], oiseau: null, fumee: 0 };
/** Lueur pulsante au sommet du Piton de la Fournaise (x, z en km). */
export function creerVolcan(x, z) {
  const g = new THREE.Group();
  const halo = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.rotation.x = -Math.PI / 2;
  const coeur = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  coeur.rotation.x = -Math.PI / 2; coeur.position.y = 0.02;
  g.add(halo, coeur); poserSurSol(g, x, z, 0.3); g.renderOrder = 4; scene.add(g);
  vie.volcan = { g, halo, coeur, x, z };
}
/** Quelques bateaux à voile qui dérivent lentement au large. */
export function creerBateaux(n = 4) {
  const rnd = (() => { let a = 12345; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; })();
  let essais = 0;
  while (vie.bateaux.length < n && essais++ < 400) {
    const ang = rnd() * Math.PI * 2, r = 36 + rnd() * 30, x = Math.cos(ang) * r * 1.2, z = Math.sin(ang) * r * 0.9;
    if (hauteurM(x, z) > -60) continue;                 // seulement en eau assez profonde
    const g = new THREE.Group();
    const coque = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.3), new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.6 }));
    const voile = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.0, 3), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, side: THREE.DoubleSide }));
    voile.position.set(0.05, 0.62, 0); voile.scale.z = 0.12;
    g.add(coque, voile); g.position.set(x, 0.1, z); g.rotation.y = rnd() * Math.PI * 2; g.scale.setScalar(1.6);
    scene.add(g); vie.bateaux.push({ g, v: 0.05 + rnd() * 0.05, t: rnd() * 10 });
  }
}
/** Un paille-en-queue (la mascotte) qui survole l'île en larges cercles. */
export function creerOiseau() {
  const g = new THREE.Group();
  const blanc = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide });
  const rouge = new THREE.MeshStandardMaterial({ color: 0xe8402a, roughness: 0.5 });
  const corps = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), blanc); corps.scale.set(2.2, 0.8, 0.8);
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), blanc); tete.position.set(0.5, 0.04, 0);
  const bec = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 6), rouge); bec.rotation.z = -Math.PI / 2; bec.position.set(0.66, 0.03, 0);
  const queue = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 5), rouge); queue.rotation.z = Math.PI / 2; queue.position.set(-0.95, 0, 0);
  const aileG = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.9), blanc), aileD = aileG.clone();
  aileG.position.set(0, 0.02, 0.45); aileD.position.set(0, 0.02, -0.45); aileG.rotation.x = aileD.rotation.x = -Math.PI / 2;
  g.add(corps, tete, bec, queue, aileG, aileD); g.scale.setScalar(1.3); scene.add(g);
  vie.oiseau = { g, aileG, aileD, t: Math.random() * 20 };
}
export function majVie(dt, fumee) {
  const t = temps.value;
  if (vie.volcan) { const k = 0.5 + 0.5 * Math.sin(t * 1.6); vie.volcan.halo.material.opacity = 0.3 + 0.25 * k; vie.volcan.halo.scale.setScalar(0.9 + 0.25 * k); vie.volcan.coeur.material.opacity = 0.55 + 0.3 * Math.sin(t * 3.1); }
  for (const b of vie.bateaux) { b.t += dt; b.g.position.x += Math.cos(b.g.rotation.y) * b.v * dt; b.g.position.z -= Math.sin(b.g.rotation.y) * b.v * dt; b.g.position.y = 0.1 + Math.sin(b.t * 1.4) * 0.03; b.g.rotation.z = Math.sin(b.t * 1.1) * 0.05; }
  if (vie.oiseau) {
    const o = vie.oiseau; o.t += dt * 0.08; const R = 34, x = Math.cos(o.t) * R * 1.15, z = 1 + Math.sin(o.t * 1.3) * R * 0.7;
    const nx = Math.cos(o.t + 0.01) * R * 1.15, nz = 1 + Math.sin((o.t + 0.01) * 1.3) * R * 0.7;
    o.g.position.set(x, 9 + Math.sin(o.t * 5) * 0.8, z); o.g.rotation.y = -Math.atan2(nz - z, nx - x);
    const f = Math.sin(t * 4.5) * 0.35; o.aileG.rotation.x = -Math.PI / 2 + f; o.aileD.rotation.x = -Math.PI / 2 - f;
  }
  majOndes(dt);
  if (fumee && vie.volcan) { vie.fumee -= dt; if (vie.fumee <= 0) { vie.fumee = 0.9 + Math.random() * 0.8; fumee(vie.volcan.x, vie.volcan.z); } }
}


// ---------- les limites des communes (aide visuelle pendant la pose du repère) ----------
const COUL_LIMITE = new THREE.Color('#ffffff'), COUL_ACTIVE = new THREE.Color('#ffd54a');
const largeurLimite = { value: 0.3 };
const anneauxXZ = COMMUNES.map(c => ({ nom: c.nom, anneaux: c.anneaux.map(r => r.map(([la, lo]) => ll2xz(la, lo))) }));
/** Nom de la commune qui contient le point (x, z), ou null en mer. */
export function communeSous(x, z) {
  for (const c of anneauxXZ) for (const r of c.anneaux) {
    let dedans = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      if ((r[i].z > z) !== (r[j].z > z) && x < (r[j].x - r[i].x) * (z - r[i].z) / (r[j].z - r[i].z) + r[i].x) dedans = !dedans;
    }
    if (dedans) return c.nom;
  }
  return null;
}
function rubanLimite(anneau) {
  const pts = [];                                   // on coupe les longs côtés pour que le ruban suive le relief
  for (let i = 0; i < anneau.length; i++) {
    const a = anneau[i], b = anneau[(i + 1) % anneau.length], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5));
    for (let k = 0; k < n; k++) pts.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n });
  }
  const n = pts.length, pos = [], nrm = [], side = [], idx = [];
  pts.forEach((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, y = surf(p.x, p.z) + 0.25;
    for (const s of [-1, 1]) { pos.push(p.x, y, p.z); nrm.push(-dz / l, dx / l); side.push(s); }
    const k = i * 2, k2 = ((i + 1) % n) * 2; idx.push(k, k + 1, k2, k + 1, k2 + 1, k2);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('nrm', new THREE.Float32BufferAttribute(nrm, 2)); geo.setAttribute('side', new THREE.Float32BufferAttribute(side, 1)); geo.setIndex(idx);
  return geo;
}
function matLimite(facteur) {
  return new THREE.ShaderMaterial({
    uniforms: { w: largeurLimite, f: { value: facteur }, couleur: { value: COUL_LIMITE.clone() }, opacite: { value: 0.3 } },
    vertexShader: 'uniform float w; uniform float f; attribute vec2 nrm; attribute float side; void main(){ vec3 p = position; p.xz += nrm * side * w * f * 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 couleur; uniform float opacite; void main(){ gl_FragColor = vec4(couleur, opacite); }',
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}
/** Les 24 contours posés sur le relief : fins et pâles partout, éclatants autour de la commune où se trouve le repère. */
export function creerLimites() {
  const g = new THREE.Group(); g.visible = false; g.renderOrder = 5;
  const parNom = {};
  for (const c of anneauxXZ) {
    const o = parNom[c.nom] = { halo: [], coeur: [] };
    for (const r of c.anneaux) {
      const geo = rubanLimite(r);
      const halo = new THREE.Mesh(geo, matLimite(5)), coeur = new THREE.Mesh(geo, matLimite(1));
      halo.renderOrder = 5; coeur.renderOrder = 6; halo.frustumCulled = coeur.frustumCulled = false;
      g.add(halo, coeur); o.halo.push(halo); o.coeur.push(coeur);
    }
  }
  let active = null;
  g.userData.choisir = nom => { active = nom; };
  g.userData.maj = (distance, t) => {
    largeurLimite.value = Math.max(0.1, distance * 0.0032);
    for (const nom in parNom) {
      const on = nom === active, p = 0.8 + 0.2 * Math.sin(t * 4);
      for (const m of parNom[nom].halo) { m.material.uniforms.couleur.value.copy(on ? COUL_ACTIVE : COUL_LIMITE); m.material.uniforms.opacite.value = on ? 0.2 * p : 0.035; }
      for (const m of parNom[nom].coeur) { m.material.uniforms.couleur.value.copy(on ? COUL_ACTIVE : COUL_LIMITE); m.material.uniforms.opacite.value = on ? 0.95 : 0.3; m.material.uniforms.f.value = on ? 1.8 : 1; }
    }
  };
  return g;
}
