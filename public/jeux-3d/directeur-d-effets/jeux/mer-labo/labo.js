// Labo « La mer » : surface, fond, sable, rayons, poissons et paille-en-queue. Outil de création, pas un jeu.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const q = new URLSearchParams(location.search), ICI = new URL('./', import.meta.url).href;      // le labo de pêche ouvre ce script depuis son propre dossier
const qual = q.has('qualite') ? +q.get('qualite') : ((window.KwFX_NETTETE ? KwFX_NETTETE.coeurs() : navigator.hardwareConcurrency || 4) > 4 ? 2 : 1);
const FOND = -6, TUILE = 12, M = window.KwFX_FONDMARIN;
let graine = 7; const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const entre = (a, b) => a + (b - a) * hasard();

const toile = document.getElementById('toile'), dit = document.getElementById('dit');
const renderer = new THREE.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('pause') });
renderer.setPixelRatio(1); renderer.autoClear = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.08, 200);

/* ---------- vagues, soleil, lumière dans l'eau ---------- */
let houleForte = .8, vagues = M.vagues({ houle: 0.8 }), T = 0, courant = 0.05, heure = 11;
const U = {
  uT: { value: 0 }, tVague: { value: null }, tCaus: { value: null },
  uSoleil: { value: new THREE.Vector3() }, uSoleilEau: { value: new THREE.Vector3() }, uSoleilCol: { value: new THREE.Color() },
  tOmbre: { value: null }, uMO: { value: new THREE.Matrix4() },
  uW: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uPh: { value: new Float32Array(12) }
};
function reglerVagues(h) { houleForte = h; vagues = M.vagues({ houle: h }); vagues.trains.forEach((t, i) => { U.uW.value[i].set(t.kx, t.kz, t.a, t.w); U.uPh.value[i] = t.p; }); }
function reglerHeure(h) {
  heure = h; const a = Math.PI * (h - 6) / 12, el = Math.sin(a) * 1.25 + .05;
  const s = U.uSoleil.value.set(Math.cos(a) * .9, Math.sin(el), -.55 * Math.cos(el) - .15).normalize();
  const hz = Math.hypot(s.x, s.z) / 1.333; U.uSoleilEau.value.set(s.x / 1.333, Math.sqrt(1 - hz * hz), s.z / 1.333).normalize();
  const bas = 1 - Math.min(1, s.y / .7); U.uSoleilCol.value.setRGB(1, .97 - .28 * bas, .92 - .5 * bas).multiplyScalar(1 - .35 * bas);
}
reglerVagues(.8); reglerHeure(heure);

const SIG = 'const vec3 SIG = vec3(.23, .052, .036);';
const COMMUN = `
uniform sampler2D tVague, tCaus; uniform vec3 uSoleil, uSoleilEau, uSoleilCol; uniform float uT; uniform sampler2D tOmbre; uniform mat4 uMO; ${SIG}
/* l'ombre de ce qui vole : sa silhouette vue depuis le soleil (rtOmbre) ; Q est le point de la surface traversé */
float kwOmbre(vec3 Q){ vec2 uv = (uMO*vec4(Q, 1.)).xy*.5 + .5; if (uv.x < .003 || uv.y < .003 || uv.x > .997 || uv.y > .997) return 0.;
  float a = 0.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) a += textureLod(tOmbre, uv + vec2(float(i), float(j))*.001, 0.).a; return smoothstep(0., .55, a/9.); }
float kwH(vec2 p){ return texture2D(tVague, p/12.).r; }
vec3 kwLum(vec3 P){ if (P.y > 0.02) return vec3(1.);
  float prof = -P.y; vec2 S = P.xz + uSoleilEau.xz/uSoleilEau.y*prof;
  float c = texture2D(tCaus, S/12.).r, c2 = texture2D(tCaus, S/12.*.53 + vec2(.31,.77)).r;
  c = mix(c, c*c2, .35);
  vec3 Q = vec3(P.x + uSoleilEau.x/uSoleilEau.y*prof, 0., P.z + uSoleilEau.z/uSoleilEau.y*prof);      // là où le rayon est entré dans l'eau
  return mix(vec3(1.), vec3(pow(max(c,0.), 1.35)*1.05), smoothstep(.05, 1.6, prof)*.9) * exp(-SIG*prof/uSoleilEau.y*.75) * (1. - .85*kwOmbre(Q)); }
`;
function baigner(mat, cle, sommet) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 kwP;\n' + (sommet ? sommet.decl : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (sommet ? sommet.code : ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          w = instanceMatrix*w;
        #endif
        kwP = (modelMatrix*w).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 kwP;\n' + COMMUN)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 L = kwLum(kwP); reflectedLight.directDiffuse *= L; reflectedLight.directSpecular *= L;
          if (kwP.y < 0.) { vec3 a = exp(-SIG*(-kwP.y)*.8); reflectedLight.indirectDiffuse *= a; reflectedLight.indirectSpecular *= a; } }`);
  };
  mat.customProgramCacheKey = () => cle;
  return mat;
}

const soleil = new THREE.DirectionalLight(0xffffff, 3.1), ambiance = new THREE.HemisphereLight(0x9fd4ff, 0x9a8a6a, 1.15);
scene.add(soleil, soleil.target, ambiance);
renderer.shadowMap.enabled = qual > 0; renderer.shadowMap.type = THREE.PCFShadowMap;
soleil.castShadow = qual > 0; soleil.shadow.mapSize.set(qual > 1 ? 2048 : 1024, qual > 1 ? 2048 : 1024);
Object.assign(soleil.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .02;

/* ---------- le sable ---------- */
const S = M.sable({ n: qual ? 193 : 129, taille: 24, grains: qual ? 12000 : 6000, hasard });
const gSol = new THREE.PlaneGeometry(24, 24, S.n - 1, S.n - 1); gSol.rotateX(-Math.PI / 2);
const cSol = new Float32Array(S.n * S.n * 3); gSol.setAttribute('color', new THREE.BufferAttribute(cSol, 3));
const depart = S.H.slice();
function poserSol() {
  const p = gSol.attributes.position, H = S.H;
  for (let i = 0; i < H.length; i++) {
    p.array[i * 3 + 1] = H[i];
    const neuf = Math.max(-1, Math.min(1, (H[i] - depart[i]) * 25));   // sable remué : plus clair s'il vient d'être déposé, plus sombre s'il est creusé
    const creux = Math.max(0, Math.min(1, .5 - H[i] * 6));              // débris sombres dans le creux des rides
    const k = 1 + .10 * neuf - .16 * creux;
    cSol[i * 3] = .66 * k; cSol[i * 3 + 1] = .55 * k; cSol[i * 3 + 2] = (.38 + .02 * neuf) * k;
  }
  p.needsUpdate = true; gSol.attributes.color.needsUpdate = true; gSol.computeVertexNormals();
}
function textureGrain() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const r = hasard(), v = r < .025 ? 95 + 40 * hasard() : r > .965 ? 255 : 190 + 55 * hasard(); d.data[i * 4] = v; d.data[i * 4 + 1] = v * (.98 + .03 * hasard()); d.data[i * 4 + 2] = v * .96; d.data[i * 4 + 3] = 255; }
  x.putImageData(d, 0, 0);
  for (let i = 0; i < 240; i++) { x.fillStyle = hasard() < .6 ? 'rgba(255,250,235,.95)' : 'rgba(80,62,48,.8)'; x.beginPath(); x.ellipse(hasard() * n, hasard() * n, 1 + 4 * hasard() * hasard(), 1 + 2 * hasard(), hasard() * 3, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const matSol = baigner(new THREE.MeshStandardMaterial({ vertexColors: true, map: textureGrain(), roughness: .95 }), 'sol');
matSol.bumpMap = matSol.map; matSol.bumpScale = 1.2;
const sol = new THREE.Mesh(gSol, matSol); sol.position.y = FOND; sol.receiveShadow = true; scene.add(sol); poserSol();
const gLoin = new THREE.RingGeometry(11.8, 90, 96, 8); gLoin.rotateX(-Math.PI / 2);
{ const n = gLoin.attributes.position.count, c = new Float32Array(n * 3), uv = gLoin.attributes.uv; for (let i = 0; i < n; i++) { c.set([.62, .52, .36], i * 3); uv.setXY(i, gLoin.attributes.position.getX(i) / 24, gLoin.attributes.position.getZ(i) / 24); } gLoin.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
const loin = new THREE.Mesh(gLoin, matSol); loin.position.y = FOND - .15; scene.add(loin);

/* quelques roches de basalte */
const matRoche = baigner(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), 'roche');
for (let k = 0; k < 16; k++) {
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, c = new Float32Array(p.count * 3), v = new THREE.Vector3(), ph = hasard() * 9;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const b = 1 + .22 * Math.sin(v.x * 3.1 + ph) * Math.sin(v.y * 2.7 + ph) * Math.sin(v.z * 3.7) + .08 * Math.sin(v.x * 11 + v.z * 9) * Math.sin(v.y * 10 + ph);
    v.multiplyScalar(b); p.setXYZ(i, v.x, v.y, v.z);
    const algue = Math.max(0, v.y) * (.5 + .5 * Math.sin(v.x * 7 + v.z * 5 + ph));
    c.set([.035 + .05 * algue, .030 + .075 * algue, .032 + .03 * algue], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, matRoche), a = hasard() * 6.28, r = k < 5 ? entre(3.5, 5) : entre(5, 11), e = k < 5 ? entre(.35, .85) : entre(.2, .6);
  const x = Math.cos(a) * r, z = Math.sin(a) * r; m.position.set(x, FOND + S.hauteur(x, z) + e * .15, z); m.scale.set(e * entre(1, 1.6), e * .65, e); m.rotation.y = hasard() * 6; m.castShadow = m.receiveShadow = true; scene.add(m);
}

/* ---------- le son : rien ne se charge ni ne joue avant le bouton ; sous l'eau, tout est étouffé ---------- */
const SON = (() => {
  let C = null, filtre, sortie, gMer, gSous, actif = false; const B = {}, compte = {}, noms = ['mer', 'sous', 'plongeon', 'poisson', 'sable'], tours = {};
  async function lire(n) { try { const a = await (await fetch(ICI + 'sons/' + n + '.mp3')).arrayBuffer(); B[n] = await C.decodeAudioData(a); } catch (e) { console.warn('son absent : ' + n); } }
  function boucle(n) {          // une ambiance sans couture ; le volume suit la profondeur
    const g = C.createGain(); g.gain.value = 0; g.connect(sortie); if (!B[n]) return g;
    const s = C.createBufferSource(); s.buffer = B[n]; s.loop = true; s.loopStart = .05; s.loopEnd = B[n].duration - .05; s.connect(g); s.start(0, .05); return g;
  }
  async function allumer() {
    actif = true;
    if (!C) {
      C = new (window.AudioContext || window.webkitAudioContext)();
      sortie = C.createGain(); sortie.gain.value = .85; sortie.connect(C.destination);
      filtre = C.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 18000; filtre.connect(sortie);      // les bruits, étouffés sous l'eau
      C.resume();                                      // dans le geste, pour l'iPad
      await Promise.all(noms.map(lire));
      gMer = boucle('mer'); gSous = boucle('sous');
    }
    await C.resume();
  }
  function eteindre() { actif = false; C && C.suspend(); }
  function jouer(n, force, hauteur) {
    compte[n] = (compte[n] || 0) + 1; if (!actif || !B[n] || C.state !== 'running') return;
    const s = C.createBufferSource(), g = C.createGain(); s.buffer = B[n]; s.playbackRate.value = hauteur || 1; g.gain.value = Math.min(1, force); s.connect(g); g.connect(filtre); s.start();
  }
  /* un bruit qui dure (le moulinet) : on l'ouvre et on le ferme en douceur */
  function durer(n, force, vitesse) {
    if (!actif || !B[n] || !C) return; let d = tours[n];
    if (!d) { if (!force) return; const s = C.createBufferSource(), g = C.createGain(); s.buffer = B[n]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(filtre); s.start(); d = tours[n] = { s, g }; }
    d.g.gain.setTargetAtTime(force, C.currentTime, .05); d.s.playbackRate.setTargetAtTime(vitesse || 1, C.currentTime, .08);
  }
  let sous = 0;
  /* appelé à chaque image dessinée : la profondeur de l'œil, la houle, la pause */
  function suivre(oeil, houle, arret) {
    if (!actif || !C) return;
    if (arret) { if (C.state === 'running') C.suspend(); return; } if (C.state === 'suspended') C.resume();
    sous = Math.max(0, Math.min(1, (.05 - oeil) / .35)); const t = C.currentTime;
    filtre.frequency.setTargetAtTime(18000 * Math.pow(1100 / 18000, sous), t, .08);
    if (gMer) { gMer.gain.setTargetAtTime((.45 + .3 * houle) * (1 - sous), t, .15); gSous.gain.setTargetAtTime(.8 * sous, t, .15); }
  }
  return { allumer, eteindre, jouer, durer, noms, suivre, etat: () => ({ actif, contexte: C && C.state, sons: Object.keys(B), coupe: filtre ? Math.round(filtre.frequency.value) : 0, sous: +sous.toFixed(2), mer: gMer ? +gMer.gain.value.toFixed(2) : 0, fond: gSous ? +gSous.gain.value.toFixed(2) : 0, joues: compte }) };
})();

/* ---------- grains en suspension, éclaboussures, bulles, neige marine ---------- */
function points(n, frag, sommet, opts) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), t = new Float32Array(n * 2);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aT', new THREE.BufferAttribute(t, 2).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial(Object.assign({
    uniforms: Object.assign({ uPx: { value: 600 } }, U),
    vertexShader: `uniform float uPx; attribute vec2 aT; varying vec3 kwP; varying float vA; ${COMMUN} void main(){ kwP = position; vA = aT.y; ${sommet || ''} vec4 m = viewMatrix*vec4(position,1.); gl_Position = projectionMatrix*m; gl_PointSize = clamp(aT.x*uPx/max(-m.z,.15), 1., 90.); if (aT.y <= 0.) gl_Position = vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec3 kwP; varying float vA; ${COMMUN} void main(){ vec2 c = gl_PointCoord*2.-1.; float r = dot(c,c); if (r > 1.) discard; ${frag} }`
  }, opts || {}));
  const o = new THREE.Points(g, m); o.frustumCulled = false; scene.add(o); return { o, pos, t, g, m, n };
}
const grains = points(S.max, `vec3 col = vec3(.52,.40,.24)*(.45 + .8*min(kwLum(kwP), vec3(1.2))); gl_FragColor = vec4(col, 1.);`);
const nuage = points(S.max >> 2, `gl_FragColor = vec4(vec3(.50,.40,.26)*(.55 + .6*min(kwLum(kwP), vec3(1.2))), vA*(1.-r));`, '', { transparent: true, depthWrite: false });
function poserGrains() {
  for (let i = 0; i < S.max; i++) {
    const v = S.Q[i] > 0; grains.pos[i * 3] = S.G[i * 3]; grains.pos[i * 3 + 1] = S.G[i * 3 + 1] + FOND; grains.pos[i * 3 + 2] = S.G[i * 3 + 2];
    grains.t[i * 2] = .006 + .009 * ((i * 37) % 11) / 11; grains.t[i * 2 + 1] = v ? 1 : 0;
    if (!(i & 3)) { const j = i >> 2; nuage.pos.set(grains.pos.subarray(i * 3, i * 3 + 3), j * 3); nuage.t[j * 2] = Math.min(.5, .09 + .13 * S.A[i]); nuage.t[j * 2 + 1] = v ? .32 * Math.min(1, S.A[i] * 8) * Math.exp(-S.A[i] * .16) : 0; }
  }
  for (const p of [grains, nuage]) { p.g.attributes.position.needsUpdate = true; p.g.attributes.aT.needsUpdate = true; }
}
const NE = 2400, eau = points(NE, `float a = vA; if (kwP.y < 0.) { float bord = smoothstep(.35,.95,r); gl_FragColor = vec4(mix(vec3(.25,.55,.65), vec3(1.6,1.9,2.), bord)*(.35+.65*kwLum(kwP)), a*(.25+.75*bord)); } else gl_FragColor = vec4(vec3(1.5,1.6,1.7)*uSoleilCol, a*(1.-r*.6));`, '', { transparent: true, depthWrite: false });
const ev = new Float32Array(NE * 3), evie = new Float32Array(NE); let et = 0;
function goutte(x, y, z, vx, vy, vz, taille, vie) { const i = et; et = (et + 1) % NE; eau.pos.set([x, y, z], i * 3); ev.set([vx, vy, vz], i * 3); eau.t[i * 2] = taille; evie[i] = vie; }
function eclabousser(x, z, f) {
  if (f >= .4) SON.jouer('plongeon', .3 + .65 * f, f < .9 ? 1.25 : 1); else SON.jouer('poisson', .25 + 1.6 * f, .9 + .2 * hasard());
  for (let k = 0; k < 260 * f; k++) { const a = hasard() * 6.28, r = hasard() * .5 * f; goutte(x + Math.cos(a) * r * .4, .03, z + Math.sin(a) * r * .4, Math.cos(a) * r * 3.2, entre(1, 4.2) * f, Math.sin(a) * r * 3.2, entre(.012, .04), entre(.5, 1.2)); }
  for (let k = 0; k < 340 * f; k++) goutte(x + entre(-.2, .2) * f, -entre(0, 1.1) * f, z + entre(-.2, .2) * f, entre(-.3, .3), entre(-.2, .5), entre(-.3, .3), entre(.006, .028) * (hasard() < .08 ? 2 : 1), entre(1, 3.2));
}
function majEau(dt) {
  for (let i = 0; i < NE; i++) {
    if (evie[i] <= 0) { eau.t[i * 2 + 1] = 0; continue; }
    const k = i * 3, p = eau.pos, sous = p[k + 1] < 0; evie[i] -= dt;
    if (sous) { const d = Math.exp(-3 * dt); ev[k] *= d; ev[k + 2] *= d; ev[k + 1] = .28 + (ev[k + 1] - .28) * d; p[k] += Math.sin(T * 9 + i) * .002; } else ev[k + 1] -= 9.81 * dt;
    p[k] += ev[k] * dt; p[k + 1] += ev[k + 1] * dt; p[k + 2] += ev[k + 2] * dt;
    if (sous && p[k + 1] >= 0) evie[i] = 0; if (!sous && p[k + 1] < 0 && ev[k + 1] < 0) evie[i] = 0;
    eau.t[i * 2 + 1] = evie[i] > 0 ? Math.min(.9, evie[i] * 1.4) : 0;
  }
  eau.g.attributes.position.needsUpdate = true; eau.g.attributes.aT.needsUpdate = true;
}
const neige = points(qual ? 1800 : 700, `gl_FragColor = vec4(vec3(.55,.7,.75)*(.25+1.6*kwLum(kwP)), .5*(1.-r));`, '', { transparent: true, depthWrite: false });
for (let i = 0; i < neige.n; i++) { neige.pos.set([entre(-9, 9), entre(FOND + .2, -.3), entre(-9, 9)], i * 3); neige.t[i * 2] = entre(.003, .009); neige.t[i * 2 + 1] = 1; }
function majNeige(dt) { const p = neige.pos; for (let i = 0; i < neige.n; i++) { const k = i * 3; p[k] += (courant + .012 * Math.sin(T * .7 + i)) * dt; p[k + 1] += .012 * Math.sin(T * .5 + i * 1.7) * dt; if (p[k] > 9) p[k] -= 18; } neige.g.attributes.position.needsUpdate = true; }

/* ---------- les poissons ---------- */
const loader = new GLTFLoader();
/* là où les .glb ne sont pas servis (artefact), le modèle existe aussi en texte : <fichier>.glb.json */
const enTexte = async u => { const j = await (await fetch(u + '.json')).json(), b = atob(j.glb), t = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) t[i] = b.charCodeAt(i); return new Promise((ok, ko) => loader.parse(t.buffer, '', ok, ko)); };
const charger = u => new Promise((ok, ko) => loader.load(u, ok, undefined, () => enTexte(u).then(ok, ko)));
const NAGE = { decl: 'attribute vec3 aSw; ', code: '{ float s = .5 - position.z; transformed.x += aSw.y*(.02 + .10*s*s)*sin(aSw.x - 5.2*s) + aSw.z*.35*(s-.45)*(s-.45); }' };
function enFlottants(g) { for (const n of Object.keys(g.attributes)) { const a = g.attributes[n]; if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) continue; const r = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) r[i * a.itemSize + k] = a.getComponent(i, k); g.setAttribute(n, new THREE.BufferAttribute(r, a.itemSize)); } return g; }
const bancs = [];
function banc(gltf, nom, nb, longueur, extra) {
  const o = gltf.scene.getObjectByName(nom); if (!o) throw new Error('poisson absent : ' + nom); o.updateWorldMatrix(true, false);
  let src = o; while (!src.isMesh) src = src.children[0];
  const g = enFlottants(src.geometry.clone()); g.applyMatrix4(src.matrixWorld); g.computeBoundingBox();
  const L = g.boundingBox.max.z - g.boundingBox.min.z;
  const sw = new THREE.InstancedBufferAttribute(new Float32Array(nb * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aSw', sw);
  const mat = baigner(new THREE.MeshStandardMaterial({ map: src.material.map, roughness: .36, metalness: .12, alphaTest: .42, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: src.material.map, emissiveIntensity: .1 }), 'poisson', NAGE);
  const m = new THREE.InstancedMesh(g, mat, nb); m.frustumCulled = false; m.castShadow = true; scene.add(m);
  const f = Array.from({ length: nb }, (_, i) => ({ p: new THREE.Vector3(entre(-3, 3), entre(-4.5, -2), entre(-3, 3)), v: new THREE.Vector3(entre(-.3, .3), 0, entre(-.3, .3)), l: longueur * entre(.85, 1.15), ph: hasard() * 6, peur: 0, vu: true, i, t: entre(0, 8), etat: 0, frais: 0, decal: new THREE.Vector3(entre(-1, 1), entre(-.5, .5), entre(-1, 1)) }));
  const b = Object.assign({ m, sw, f, L }, extra); bancs.push(b); return b;
}
const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), ss = new THREE.Vector3(), v1 = new THREE.Vector3(), menace = [];
function mener(f, but, vmax, agilite, dt) { v1.copy(but).sub(f.p); const d = v1.length(); if (d > 1e-4) v1.multiplyScalar(Math.min(vmax, d * 1.4) / d); f.v.lerp(v1, 1 - Math.exp(-agilite * dt)); }
function majPoissons(dt) {
  for (const b of bancs) {
    for (const f of b.f) {
      f.t -= dt; f.peur = Math.max(0, f.peur - dt);
      if (f.tenu) f.tenu(f, dt); else b.penser(f, dt);          // au bout d'une ligne (peche3d.js), le poisson suit l'hameçon
      if (!f.tenu) for (const d of menace) { const dx = f.p.x - d.p.x, dy = f.p.y - d.p.y, dz = f.p.z - d.p.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < d.r * d.r) { const k = (1 - Math.sqrt(d2) / d.r) * d.f * dt / (Math.sqrt(d2) + .05); f.v.x += dx * k; f.v.y += dy * k * .5; f.v.z += dz * k; f.peur = 1; } }
      const solY = FOND + S.hauteur(f.p.x, f.p.z);
      f.p.addScaledVector(f.v, dt);
      if (f.p.y < solY + f.l * .14) { f.p.y = solY + f.l * .14; f.v.y = Math.max(0, f.v.y); }
      if (f.p.y > -.2) { f.p.y = -.2; f.v.y = Math.min(0, f.v.y); }
      const vit = f.v.length(), haut = f.p.y - solY;
      /* le sable réagit : tout ce qui passe vite au ras du fond le soulève */
      f.frais -= dt;
      if (haut < .12 + f.l * .7 && vit > .35 && f.frais <= 0 && Math.abs(f.p.x) < 11.5 && Math.abs(f.p.z) < 11.5) { S.soulever(f.p.x, f.p.z, Math.min(1, (vit - .3) * f.l * 2.2 + .05), f.v.x, f.v.z); f.frais = .16; }
      const cap = f.vers != null ? f.vers : Math.atan2(f.v.x, f.v.z), tang = f.pique != null ? f.pique : -Math.asin(Math.max(-.7, Math.min(.7, f.v.y / (vit + .01))));
      let dc = f.cap == null ? 0 : cap - f.cap; dc = Math.atan2(Math.sin(dc), Math.cos(dc)); f.cap = f.cap == null ? cap : f.cap + dc * (1 - Math.exp(-8 * dt));
      f.ph += dt * (3 + 9 * vit / f.l * .35);
      ee.set(tang, f.cap, 0, 'YXZ'); qq.setFromEuler(ee); ss.setScalar(f.vu ? f.l / b.L : 0); mm.compose(f.p, qq, ss); b.m.setMatrixAt(f.i, mm);
      b.sw.array.set([f.ph, .5 + Math.min(1.1, vit / f.l * .12), Math.max(-.5, Math.min(.5, dc * 1.5))], f.i * 3);
    }
    b.m.instanceMatrix.needsUpdate = true; b.sw.needsUpdate = true;
  }
}
const meneur = new THREE.Vector3(), but = new THREE.Vector3();
function penserPretre(f) {
  meneur.set(Math.sin(T * .13) * 2.2, -2.7 + Math.sin(T * .09) * .7, Math.cos(T * .17) * 1.8 + .4);
  but.copy(meneur).addScaledVector(f.decal, .85); but.x += .25 * Math.sin(T * 1.3 + f.ph * .2); but.y += .15 * Math.sin(T * 1.1 + f.i);
  mener(f, but, f.peur > 0 ? 2.6 : .8, f.peur > 0 ? .6 : 2, 1 / 60);
  if (!f.vu && f.t < 0) { f.vu = true; f.p.set(-9, -2.5, entre(-3, 3)); }
}
function penserCapucin(f, dt) {
  if (f.t < 0) { if (f.etat === 1) { f.etat = 0; f.t = entre(3, 7); f.decal.set(entre(-2, 2), 0, entre(-2, 2)); } else { f.etat = 1; f.t = entre(2.5, 5); } }
  const solY = FOND + S.hauteur(f.p.x, f.p.z);
  if (f.etat === 1) {            // il fouille le sable avec ses barbillons
    f.v.x *= Math.exp(-3 * dt); f.v.z *= Math.exp(-3 * dt); f.v.y = (solY + f.l * .2 - f.p.y) * 2; f.pique = .42 + .08 * Math.sin(T * 9 + f.i);
    if (f.p.y - solY < f.l * .45 && hasard() < dt * 5) { const c = f.cap || 0; S.soulever(f.p.x + Math.sin(c) * f.l * .45, f.p.z + Math.cos(c) * f.l * .45, .12 + .15 * hasard(), Math.sin(c) * -.3, Math.cos(c) * -.3); }
  } else { f.pique = null; but.set(f.decal.x, 0, f.decal.z); but.y = FOND + S.hauteur(f.decal.x, f.decal.z) + .28; mener(f, but, f.peur > 0 ? 1.8 : .55, 1.6, dt); }
}
function penserCarangue(f, dt) {
  if (f.t < 0) { f.etat = f.etat ? 0 : 1; f.t = f.etat ? entre(4, 6) : entre(5, 11); }
  const a = T * .22 + f.i * 2.1;
  if (f.etat === 1) { but.set(Math.sin(a * 2.2) * 3.2, FOND + .18 + .25 * f.i, Math.cos(a * 1.7) * 2.8); mener(f, but, 2.3, 1.3, dt); }   // chasse au ras du fond
  else { but.set(Math.cos(a) * 4.6, -3.4 + Math.sin(a * .7) * 1.1, Math.sin(a) * 4.2); mener(f, but, 1.1, 1.1, dt); }
}

/* ---------- les poissons volants ---------- */
const volants = []; let volantSrc = null;
function preparerVolants(gltf) {
  const src = gltf.scene;
  src.traverse(o => { if (!o.isMesh) return; const m = o.material, aile = /aile/.test(m.name); o.material = baigner(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: aile ? .45 : .28, metalness: aile ? .05 : .3, side: THREE.DoubleSide, transparent: aile, opacity: aile ? .7 : 1 }), aile ? 'aile' : 'volant'); o.castShadow = !aile; });
  volantSrc = src;
  for (let i = 0; i < 7; i++) {
    const o = src.clone(true), l = entre(.24, .3); o.scale.setScalar(l); scene.add(o);
    volants.push({ o, l, aD: o.getObjectByName('aile_D'), aG: o.getObjectByName('aile_G'), p: new THREE.Vector3(entre(-4, 4), -entre(.25, .7), entre(-4, 4)), cap: hasard() * 6.28, vy: 0, etat: 0, t: entre(2, 14), ouv: 0, vu: true });
  }
}
function majVolants(dt) {
  for (const f of volants) {
    f.t -= dt;
    if (!f.vu) { if (f.t < 0) { f.vu = true; f.etat = 0; f.p.set(entre(-8, -6), -.5, entre(-4, 4)); f.t = entre(6, 14); } f.o.visible = f.vu; continue; }
    let v = .75, pique = 0;
    if (f.etat === 0) {
      f.p.y += (-(.3 + .25 * Math.sin(T * .4 + f.cap * 3)) - f.p.y) * dt; f.cap += Math.sin(T * .3 + f.l * 90) * .4 * dt;
      if (Math.hypot(f.p.x, f.p.z) > 6) { let d = Math.atan2(-f.p.x, -f.p.z) - f.cap; f.cap += Math.atan2(Math.sin(d), Math.cos(d)) * dt; }
      if (f.t < 0) { f.etat = 1; f.t = 9; f.vy = 2.3; }
      f.ouv = Math.max(0, f.ouv - dt * 4);
    } else if (f.etat === 1) { v = 3.4; f.p.y += f.vy * dt; pique = -.45; if (f.p.y > .02) { eclabousser(f.p.x, f.p.z, .14); f.etat = 2; f.vy = 1.5; f.t = entre(1.6, 2.8); } }
    else if (f.etat === 2) {      // il plane, ailes ouvertes, et bat la queue dans l'eau pour repartir
      v = 4; f.ouv = Math.min(1, f.ouv + dt * 5); f.vy -= (1.6 - 1.0 * f.ouv) * dt * 2; f.p.y += f.vy * dt; pique = -f.vy * .12;
      if (f.p.y < .05 && f.vy < 0) { if (f.t > 0) { f.vy = 1.0; goutte(f.p.x, .02, f.p.z, 0, .8, 0, .03, .4); } else { eclabousser(f.p.x, f.p.z, .2); f.etat = 0; f.t = entre(6, 16); } }
    }
    f.p.x += Math.sin(f.cap) * v * dt; f.p.z += Math.cos(f.cap) * v * dt;
    if (Math.abs(f.p.x) > 10 || Math.abs(f.p.z) > 10) f.cap += Math.PI * dt * 2;
    f.o.visible = true; f.o.position.copy(f.p); f.o.rotation.set(pique, f.cap + (f.etat === 1 ? 0 : .05 * Math.sin(T * 14 + f.l * 50)), 0, 'YXZ');
    const pli = (1 - f.ouv) * 1.05; if (f.aD) f.aD.rotation.set(0, -pli, -.12 * f.ouv); if (f.aG) f.aG.rotation.set(0, pli, .12 * f.ouv);
  }
}

/* ---------- le paille-en-queue ---------- */
let oiseau = null;
function preparerOiseau(gltf) {
  const o = gltf.scene, groupe = new THREE.Group(); o.updateWorldMatrix(true, true);
  const bte = new THREE.Box3().setFromObject(o), taille = bte.getSize(new THREE.Vector3());
  o.traverse(x => { if (!x.isMesh) return; x.frustumCulled = false; x.castShadow = true; const m = x.material; baigner(m, 'oiseau-' + m.name); if (m.name === 'plumes') { m.alphaTest = .5; m.transparent = false; } if (m.map && m.name !== 'oeil') { m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = .28; } });
  o.scale.setScalar(.95 / Math.max(taille.x, .01)); groupe.add(o); scene.add(groupe);
  const mixer = new THREE.AnimationMixer(o), A = {}; for (const c of gltf.animations) A[c.name] = mixer.clipAction(c);
  oiseau = { g: groupe, mixer, A, act: null, p: new THREE.Vector3(5, 7, -4), v: new THREE.Vector3(), cap: 0, etat: 'loin', t: 0, attente: 14, cible: null, pris: false, tang: 0, tete: o.getObjectByName('tete'), prise: null };
  if (volantSrc) { const f = volantSrc.clone(true); f.scale.setScalar(.17); f.visible = false; scene.add(f); oiseau.prise = f; }
  jouer('plane');
}
function jouer(nom, fondu) { const a = oiseau.A[nom]; if (!a || oiseau.act === a) return; a.reset().setEffectiveWeight(1).play(); if (oiseau.act) oiseau.act.crossFadeTo(a, fondu == null ? .25 : fondu, false); oiseau.act = a; }
function etat(e) { oiseau.etat = e; oiseau.t = 0; const d = { loin: 'Le paille-en-queue patrouille au-dessus de la mer.', stationne: 'Il a repéré un poisson : il reste sur place en battant des ailes.', pique: 'Il plie les ailes et pique.', sous: 'Sous l’eau : la plongée est courte et peu profonde.', flotte: 'Il remonte et flotte un instant.', envol: 'Il redécolle.' }; if (d[e]) dit.textContent = d[e]; }
function chasser() { if (oiseau && oiseau.etat === 'loin') oiseau.attente = 0; }
function majOiseau(dt) {
  const o = oiseau; if (!o) return; o.t += dt; const p = o.p;
  let vit = null, haut = 0;
  if (o.etat === 'loin') {
    o.attente -= dt; const a = T * .23;
    vit = v1.set(Math.cos(a) * 6.5 - p.x, 6.2 + Math.sin(a * 1.7) - p.y, Math.sin(a) * 5.5 - p.z); vit.clampLength(0, 3.4); o.v.lerp(vit, 1 - Math.exp(-1.2 * dt)); p.addScaledVector(o.v, dt);
    jouer(Math.sin(T * .8) > .35 ? 'battement' : 'plane', .5);
    if (o.attente <= 0) { const cand = volants.filter(f => f.vu && f.etat === 0 && Math.hypot(f.p.x, f.p.z) < 6); o.cible = cand.length ? cand[0] : null; o.point = o.cible ? o.cible.p.clone() : new THREE.Vector3(entre(-2, 2), -.5, entre(-2, 2)); if (o.cible) o.cible.t = Math.max(o.cible.t, 12); etat('stationne'); }
  } else if (o.etat === 'stationne') {
    if (o.cible) { o.point.x = o.cible.p.x; o.point.z = o.cible.p.z; }
    vit = v1.set(o.point.x - p.x, 4.6 - p.y, o.point.z - p.z - 1.0); vit.clampLength(0, 3); o.v.lerp(vit, 1 - Math.exp(-2.5 * dt)); p.addScaledVector(o.v, dt); p.y += Math.sin(T * 11) * .004;
    jouer('battement'); if (o.act) o.act.timeScale = 1.5;
    if (o.t > 2.6) { if (o.act) o.act.timeScale = 1; o.v.set(o.point.x - p.x, -5.5, o.point.z - p.z).normalize().multiplyScalar(3); etat('pique'); jouer('pique', .2); }
  } else if (o.etat === 'pique') {
    if (o.cible) { o.point.x = o.cible.p.x; o.point.z = o.cible.p.z; }
    const vise = v1.set(o.point.x - p.x, -.9 - p.y, o.point.z - p.z).normalize().multiplyScalar(Math.min(10, 3 + o.t * 11));
    o.v.lerp(vise, 1 - Math.exp(-5 * dt)); p.addScaledVector(o.v, dt);
    if (p.y < .05) { eclabousser(p.x, p.z, 1); o.pris = false; etat('sous'); }
  } else if (o.etat === 'sous') {
    o.v.x *= Math.exp(-4 * dt); o.v.z *= Math.exp(-4 * dt); o.v.y += (o.t < .35 ? -2 : 5.5) * dt - o.v.y * 4.5 * dt; p.addScaledVector(o.v, dt); p.y = Math.max(-1.6, p.y);
    if (hasard() < dt * 90) goutte(p.x + entre(-.15, .15), p.y + entre(-.1, .2), p.z + entre(-.15, .15), 0, .3, 0, entre(.008, .03), 1.5);
    menace.push({ p: p, r: 2.6, f: 14 });
    if (!o.pris && o.cible && p.distanceTo(o.cible.p) < .9) { o.pris = true; o.cible.vu = false; o.cible.t = 20; }
    if (p.y >= 0 && o.t > .4) { if (!o.pris && o.cible && Math.hypot(p.x - o.cible.p.x, p.z - o.cible.p.z) < 1.2) { o.pris = true; o.cible.vu = false; o.cible.t = 20; } eclabousser(p.x, p.z, .5); p.y = 0; o.v.set(0, 0, 0); etat('flotte'); dit.textContent = o.pris ? 'Il remonte avec un poisson volant et flotte un instant.' : 'Manqué. Il flotte un instant avant de repartir.'; jouer('secouer', .4); }
  } else if (o.etat === 'flotte') {
    p.y = vagues.hauteur(p.x, p.z, T) + .06; if (o.t > 2.6) { etat('envol'); o.v.set(Math.sin(o.cap) * 1.5, 1.6, Math.cos(o.cap) * 1.5); jouer('battement', .2); if (o.act) o.act.timeScale = 1.6; eclabousser(p.x, p.z, .25); }
  } else if (o.etat === 'envol') { o.v.y += .5 * dt; p.addScaledVector(o.v, dt); if (o.t > 2.8) { if (o.act) o.act.timeScale = 1; etat('loin'); o.attente = entre(16, 30); } }
  const h = Math.hypot(o.v.x, o.v.z); if (h > .15 && o.etat !== 'sous') { let d = Math.atan2(o.v.x, o.v.z) - o.cap; o.cap += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-6 * dt)); }
  haut = o.etat === 'pique' || (o.etat === 'sous' && o.v.y < 0) ? Math.atan2(-o.v.y, h) : o.etat === 'sous' ? -.5 : o.etat === 'envol' ? -.3 : 0;
  o.tang += (haut - o.tang) * (1 - Math.exp(-8 * dt));
  o.g.position.copy(p); o.g.rotation.set(o.tang, o.cap, o.etat === 'loin' ? Math.sin(T * .9) * .15 : 0, 'YXZ');
  o.mixer.update(dt);
  if (o.prise) {            // le poisson, en travers du bec
    const tient = o.pris && (o.etat === 'flotte' || o.etat === 'envol' || (o.etat === 'sous' && o.v.y > 0) || (o.etat === 'loin' && o.t < 4));
    o.prise.visible = tient;
    if (tient && o.tete) { o.g.updateMatrixWorld(true); o.tete.getWorldPosition(o.prise.position); o.prise.position.x += Math.sin(o.cap) * .085; o.prise.position.z += Math.cos(o.cap) * .085; o.prise.position.y -= .012; o.prise.rotation.set(.1, o.cap + 1.35, .15 * Math.sin(T * 18), 'YXZ'); }
  }
}

/* ---------- les passes d'image : vagues, caustiques, scène, rayons, composition ---------- */
const plein = new THREE.PlaneGeometry(2, 2), camP = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const passe = m => { const s = new THREE.Scene(), o = new THREE.Mesh(plein, m); o.frustumCulled = false; s.add(o); return s; };
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const rt = (w, h, o) => new THREE.WebGLRenderTarget(w, h, Object.assign({ type: THREE.HalfFloatType, depthBuffer: false }, o));
const rep = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter };
const rtVague = rt(256, 256, rep), rtCaus = rt(qual ? 512 : 256, qual ? 512 : 256, rep);
const sVague = passe(new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: `
  uniform vec4 uW[12]; uniform float uPh[12]; uniform float uT; varying vec2 vUv;
  void main(){ vec2 p = vUv*12.; float h = 0.; vec2 g = vec2(0.); for (int i = 0; i < 12; i++) { vec4 w = uW[i]; float a = dot(w.xy, p) - w.w*uT + uPh[i]; h += w.z*sin(a); g += w.z*cos(a)*w.xy; } gl_FragColor = vec4(h, g, 1.); }` }));
/* les caustiques : chaque maille de la surface réfracte le soleil ; plus elle se resserre au fond, plus elle éclaire */
const nc = qual ? 300 : 160, gC = new THREE.PlaneGeometry(1.4, 1.4, nc, nc), sCaus = new THREE.Scene();
const mCaus = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, depthTest: false, blending: THREE.AdditiveBlending, transparent: true,
  vertexShader: `uniform sampler2D tVague; uniform vec3 uSoleil, uSoleilEau; varying vec2 vA, vB;
    void main(){ vec2 p = (position.xy + .5)*12.; vec3 v = textureLod(tVague, p/12., 0.).rgb; vec3 n = normalize(vec3(-v.g, 1., -v.b)); vec3 r = refract(-uSoleil, n, .7502);
      float D = 5.; vec2 h = p + r.xz*((-D - v.r)/r.y); vec2 q = h - (-uSoleilEau.xz/uSoleilEau.y*D);
      vA = p; vB = q; gl_Position = vec4(q/12.*2. - 1., 0., 1.); }`,
  fragmentShader: `varying vec2 vA, vB; void main(){ vec2 a = dFdx(vA), b = dFdy(vA), c = dFdx(vB), d = dFdy(vB); float s = abs(a.x*b.y - a.y*b.x), t = abs(c.x*d.y - c.y*d.x); gl_FragColor = vec4(vec3(min(s/max(t, 1e-7), 14.)), 1.); }` });
{ const o = new THREE.Mesh(gC, mCaus); o.frustumCulled = false; sCaus.add(o); }
U.tVague.value = rtVague.texture; U.tCaus.value = rtCaus.texture;

const rtOmbre = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: true, type: THREE.UnsignedByteType }), camO = new THREE.OrthographicCamera(-14, 14, 14, -14, .1, 90);
camO.layers.set(1); soleil.layers.enable(1); ambiance.layers.enable(1);
const vide = new THREE.DataTexture(new Uint8Array(4), 1, 1); vide.needsUpdate = true;
/* ce qui est au-dessus de l'eau projette son ombre par cette passe (l'air), ce qui est dessous par la carte d'ombres (l'eau) */
function enAir(o, haut) { o.traverse(m => { if (!m.isMesh) return; if (haut) m.layers.enable(1); else m.layers.disable(1); if (m.kwOmbre === undefined) m.kwOmbre = m.castShadow; m.castShadow = m.kwOmbre && !haut; }); }
function ombresDuCiel() {
  if (oiseau) { enAir(oiseau.g, oiseau.p.y > 0); if (oiseau.prise) enAir(oiseau.prise, oiseau.prise.position.y > 0); }
  for (const f of volants) enAir(f.o, f.p.y > 0);
  camO.position.copy(U.uSoleil.value).multiplyScalar(45); camO.lookAt(0, 0, 0); camO.updateMatrixWorld();
  U.uMO.value.multiplyMatrices(camO.projectionMatrix, camO.matrixWorldInverse);
  U.tOmbre.value = vide;                                   // on ne lit pas la cible qu'on est en train d'écrire
  renderer.setRenderTarget(rtOmbre); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camO);
  U.tOmbre.value = rtOmbre.texture;
}

let rtS = null, rtR = null;
const UC = Object.assign({ tCol: { value: null }, tProf: { value: null }, tRais: { value: null }, uInv: { value: new THREE.Matrix4() }, uVP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uFond: { value: FOND } }, U);
const ENTETE = COMMUN + `
uniform sampler2D tCol, tProf, tRais; uniform mat4 uInv, uVP; uniform vec3 uCam; uniform float uFond; varying vec2 vUv;
vec3 monde(vec2 uv, float z){ vec4 p = uInv*vec4(uv*2.-1., z*2.-1., 1.); return p.xyz/p.w; }
vec3 pente(vec2 p, float loin){ vec3 a = textureLod(tVague, p/12., 0.).rgb, b = textureLod(tVague, p.yx/3.1 + .37, 0.).rgb, c = textureLod(tVague, p/41. + .11, 0.).rgb;
  float k = 1./(1. + loin*.035); return vec3(a.r, (a.gb + b.gb*.22*k + c.gb*.5)*mix(.35, 1., k)); }
/* distance à la surface le long du rayon ; sousEau dit de quel côté on part */
float surface(vec3 o, vec3 d, float t0, bool sousEau){
  float s = sousEau ? 1. : -1.; if (d.y*s <= .0004) return 1e5;
  float fin = (s*.45 - o.y)/d.y; if (fin <= t0) return t0; float deb = max(t0, (-s*.45 - o.y)/d.y); fin = min(fin, deb + 60.);
  float a = deb, t = deb;
  for (int i = 1; i <= 14; i++) { t = mix(deb, fin, float(i)/14.); vec3 p = o + d*t; if ((p.y - textureLod(tVague, p.xz/12., 0.).r)*s > 0.) break; a = t; }
  float b = t; for (int i = 0; i < 5; i++) { float m = .5*(a+b); vec3 p = o + d*m; if ((p.y - textureLod(tVague, p.xz/12., 0.).r)*s > 0.) b = m; else a = m; }
  return .5*(a+b); }
struct Rayon { vec3 o; vec3 d; float tS; float tG; bool sous; vec3 G; };
Rayon rayon(vec2 uv){ Rayon r; r.o = uCam; vec3 pres = monde(uv, 0.); r.d = normalize(pres - uCam);
  vec3 l = uCam + r.d*.34; r.sous = l.y < textureLod(tVague, l.xz/12., 0.).r;
  float z = texture2D(tProf, uv).r; r.G = monde(uv, z); r.tG = z >= .99999 ? 1e4 : length(r.G - uCam);
  r.tS = surface(uCam, r.d, abs(uCam.y) < .6 ? .34 : 0., r.sous); return r; }
`;
const sRais = passe(new THREE.ShaderMaterial({ uniforms: UC, vertexShader: VS, fragmentShader: ENTETE + `
  void main(){ Rayon r = rayon(vUv); float a, b;
    if (r.sous) { a = 0.; b = min(r.tG, r.tS); } else { if (r.tS > 9e4 || r.tG < r.tS) { gl_FragColor = vec4(0.); return; } a = r.tS; b = r.tG; }
    b = min(b, a + 26.); const int N = ${qual > 1 ? 56 : qual ? 40 : 24};
    float j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    float mu = dot(-r.d, uSoleilEau) ; mu = dot(r.d, uSoleilEau);
    float g = .62, phase = (1.-g*g)/pow(1.+g*g-2.*g*mu, 1.5);
    vec3 L = vec3(0.); float prec = a;
    for (int i = 0; i < N; i++) {
      float f = (float(i)+j)/float(N), t = a + (b-a)*f*f*.55 + (b-a)*f*.45; float dt = t - prec; prec = t;
      vec3 P = r.o + r.d*t; if (P.y > 0.) continue;
      vec2 S = P.xz - uSoleilEau.xz/uSoleilEau.y*P.y;
      float c = textureLod(tCaus, S/12., 3.2).r, c2 = textureLod(tCaus, S/12.*.31 + vec2(.13,.57) + uT*.006, 3.6).r;
      float rai = smoothstep(.92, 1.45, c) * smoothstep(.82, 1.3, c2);
      vec3 att = exp(-SIG*((-P.y)/uSoleilEau.y*.9 + (t - a)));
      L += att*(vec3(.017,.062,.092) + rai*vec3(.55,.80,.80)*phase*.56*smoothstep(.0, .9, -P.y))*uSoleilCol*dt*.34;
    }
    gl_FragColor = vec4(L, 1.); }` }));
const sFin = passe(new THREE.ShaderMaterial({ uniforms: UC, vertexShader: VS, fragmentShader: ENTETE + `
  float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec4 h = fract(sin(vec4(dot(i,vec2(127.1,311.7)), dot(i+vec2(1,0),vec2(127.1,311.7)), dot(i+vec2(0,1),vec2(127.1,311.7)), dot(i+1.,vec2(127.1,311.7))))*43758.5453); return mix(mix(h.x,h.y,f.x), mix(h.z,h.w,f.x), f.y); }
  vec3 ciel(vec3 d, float disque){ float y = max(d.y, 0.); vec3 c = mix(vec3(.62,.76,.88), vec3(.09,.27,.62), pow(y, .55))*(.35 + .75*uSoleilCol);
    vec2 q = d.xz/(y + .12)*1.6 + uT*.004; float n = bruit(q)*.55 + bruit(q*2.7)*.3 + bruit(q*7.)*.15; c = mix(c, vec3(1.05,1.04,1.02)*uSoleilCol, smoothstep(.56, .78, n)*.8*smoothstep(.02, .2, y));
    float m = max(dot(d, uSoleil), 0.); c += uSoleilCol*(pow(m, 8.)*.18 + pow(m, 160.)*.7 + disque*smoothstep(.99985, .99993, m)*26.); return c; }
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
  void main(){ Rayon r = rayon(vUv); vec3 col = texture2D(tCol, vUv).rgb, diff = texture2D(tRais, vUv).rgb;
    vec2 px = 1.5/vec2(textureSize(tRais, 0)); diff = diff*.4 + .15*(texture2D(tRais, vUv+vec2(px.x,0)).rgb + texture2D(tRais, vUv-vec2(px.x,0)).rgb + texture2D(tRais, vUv+vec2(0,px.y)).rgb + texture2D(tRais, vUv-vec2(0,px.y)).rgb);
    bool vide = r.tG > 9e3; vec3 bleu = vec3(.004,.045,.085)*uSoleilCol;
    if (r.sous) {
      if (r.tS < r.tG && r.tS < 9e4) {           // on regarde la surface par en dessous
        vec3 P = r.o + r.d*r.tS; vec3 v = pente(P.xz, r.tS); vec3 n = -normalize(vec3(-v.g, 1., -v.b));
        vec3 t = refract(r.d, n, 1.333); vec3 refl = reflect(r.d, n);
        float t2 = refl.y < -.01 ? (uFond - P.y)/refl.y : 1e4; vec3 B = P + refl*min(t2, 80.);
        vec3 sable = vec3(.30,.25,.17)*kwLum(vec3(B.x, uFond, B.z))*uSoleilCol*1.4;
        vec3 miroir = mix(bleu*1.6, sable*exp(-SIG*min(t2,80.)), 1. - smoothstep(18., 70., t2)) + bleu*(1.-exp(-min(t2,60.)*.08));
        if (dot(t,t) < .001) col = miroir;
        else { float F = .02 + .98*pow(1. - max(t.y, 0.), 5.);
          vec3 haut = !vide && r.G.y > .02 ? col : ciel(t, 1.);
          col = mix(haut*.92, miroir, clamp(F, 0., 1.)); }
      } else if (vide) col = bleu;
      float d = min(min(r.tS, r.tG), 60.); col = col*exp(-SIG*d*1.0) + diff;
      if (min(r.tS, r.tG) > 9e3) col = bleu + diff;
    } else if (r.tS < 9e4 && r.tS < r.tG) {     // on regarde l'eau par au-dessus
      vec3 P = r.o + r.d*r.tS; vec3 v = pente(P.xz, r.tS); vec3 n = normalize(vec3(-v.g, 1., -v.b));
      float F = .02 + .98*pow(1. - clamp(dot(-r.d, n), 0., 1.), 5.);
      vec3 t = refract(r.d, n, .7502); float len = min(t.y < -.05 ? (uFond - P.y)/t.y : 40., 40.);
      vec4 c = uVP*vec4(P + t*len, 1.); vec2 uv = c.w > 0. ? c.xy/c.w*.5 + .5 : vUv; vec2 hors = max(vec2(0.), abs(uv - .5) - .46); uv = mix(uv, vUv, clamp(max(hors.x, hors.y)*14., 0., 1.)); uv = clamp(uv, .002, .998);
      float zz = texture2D(tProf, uv).r;
      /* le rayon réfracté tombe sur l'oiseau (qui est en l'air) : on lit à côté, sinon sa silhouette se dessine dans l'eau */
      if (zz < .99999 && monde(uv, zz).y > .05) { vec2 pres = vUv;
        for (int i = 0; i < 4; i++) { vec2 e = i == 0 ? vec2(.09, 0.) : i == 1 ? vec2(-.09, 0.) : i == 2 ? vec2(0., -.1) : vec2(.16, -.04);
          vec2 u2 = clamp(uv + e, .002, .998); float z2 = texture2D(tProf, u2).r; if (z2 < .99999 && monde(u2, z2).y < .02) { pres = u2; break; } }
        uv = pres; zz = texture2D(tProf, uv).r; }
      vec3 dessous = texture2D(tCol, uv).rgb; if (zz >= .99999) dessous = bleu*3.;
      dessous = dessous*exp(-SIG*(len + (-monde(uv, zz).y))*.55) + texture2D(tRais, vUv).rgb*.7 + vec3(.0,.02,.028)*uSoleilCol;
      vec3 rr = reflect(r.d, n); rr.y = abs(rr.y);
      col = mix(dessous, ciel(rr, 0.), F);
      float om = kwOmbre(P); col *= mix(vec3(1.), vec3(.22, .38, .46), om);                       // l'ombre sur la peau de l'eau : sombre et plus bleue
      vec3 h = normalize(uSoleil - r.d); col += uSoleilCol*pow(max(dot(n, h), 0.), 700.)*22.*F/(1. + r.tS*.02)*(1. - om);
      col = mix(col, ciel(normalize(vec3(r.d.x, .02, r.d.z)), 0.), smoothstep(30., 120., r.tS));
    } else if (vide) col = ciel(r.d, 1.);
    /* le ménisque : la ligne d'eau sur l'objectif */
    if (abs(uCam.y) < .6) { vec3 l = uCam + r.d*.34; float e = l.y - textureLod(tVague, l.xz/12., 0.).r; col *= 1. - .55*exp(-e*e/.000006); col += vec3(.25,.45,.5)*exp(-(e+.004)*(e+.004)/.000003); }
    vec2 c = vUv - .5; col *= 1. - .35*dot(c,c);
    col = aces(col*1.08); gl_FragColor = vec4(pow(col, vec3(1./2.2)) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453)-.5)/255., 1.); }` }));

/* ---------- caméra ---------- */
const VUES = {
  sous: { c: [0, -3.1, 0], d: 6.2, a: .25, b: -.20, fov: 70 },
  fond: { c: [0, -5.65, 0], d: 2.5, a: -.5, b: .26, fov: 55 },
  fleur: { c: [0, -.02, 0], d: 5.5, a: .15, b: .004, fov: 68 },
  ciel: { c: [0, -1.5, 0], d: 11, a: .5, b: .55, fov: 55 },
  oiseau: { c: [0, 2, 0], d: 2.3, a: 1.5, b: .08, fov: 55 }
};
const cam = { c: new THREE.Vector3(0, -3.1, 0), but: new THREE.Vector3(0, -3.1, 0), d: 6.2, a: .25, b: -.2, fov: 70, vue: 'sous', zoom: 1 };
function vue(n) { const v = VUES[n]; if (!v) return; cam.vue = n; cam.but.set(...v.c); cam.c.copy(cam.but); cam.d = v.d; cam.a = v.a; cam.b = v.b; cam.fov = v.fov; cam.zoom = 1; document.querySelectorAll('#vues button').forEach(b => b.setAttribute('aria-pressed', b.dataset.vue === n)); }
function placer(dt) {
  if (cam.vue === 'oiseau' && oiseau) cam.but.copy(oiseau.p);
  if (VUES[cam.vue].suivre) VUES[cam.vue].suivre(cam);
  cam.c.lerp(cam.but, 1 - Math.exp(-(dt > 0 ? 7 * dt : 100)));
  const d = cam.d * cam.zoom; camera.position.set(cam.c.x + Math.sin(cam.a) * Math.cos(cam.b) * d, cam.c.y + Math.sin(cam.b) * d, cam.c.z + Math.cos(cam.a) * Math.cos(cam.b) * d);
  const solY = FOND + S.hauteur(camera.position.x, camera.position.z) + .25; if (camera.position.y < solY) camera.position.y = solY;
  if (cam.vue === 'fleur') camera.position.y = vagues.hauteur(camera.position.x, camera.position.z, T) * .35 + Math.sin(cam.b) * d;
  camera.lookAt(cam.c.x, cam.vue === 'fleur' ? camera.position.y - .12 : cam.c.y, cam.c.z);
  const asp = camera.aspect; camera.fov = asp < 1 ? Math.min(85, cam.fov * (1 + (1 - asp) * .45)) : cam.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
const doigts = new Map(); let bouge = 0, ecart = 0;
const GESTE = { bas: null, bouge: null, haut: null };      // une autre page (la pêche) peut prendre le doigt : rendre true
toile.addEventListener('pointerdown', e => { if (!doigts.size && GESTE.bas && GESTE.bas(e)) { toile.setPointerCapture(e.pointerId); return; } toile.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); bouge = 0; });
toile.addEventListener('pointermove', e => { if (GESTE.bouge && GESTE.bouge(e)) return;
  const p = doigts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; doigts.set(e.pointerId, [e.clientX, e.clientY]); bouge += Math.abs(dx) + Math.abs(dy);
  if (doigts.size === 2) { const [a, b] = [...doigts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecart) cam.zoom = Math.max(.4, Math.min(2.2, cam.zoom * ecart / d)); ecart = d; return; }
  cam.a -= dx * .006; if (cam.vue !== 'fleur') cam.b = Math.max(-.6, Math.min(1.2, cam.b + dy * .004)); else cam.b = Math.max(-.05, Math.min(.06, cam.b + dy * .0004)); if (enPause) rendre(0);
});
const lacher = e => { if (GESTE.haut && GESTE.haut(e)) return;
  if (doigts.size === 1 && bouge < 8) { const r = toile.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera); const h = ray.intersectObject(sol)[0]; if (h) { SON.jouer('sable', .4, 1.4); S.soulever(h.point.x, h.point.z, 1, 0, 0); menace.push({ p: h.point.clone(), r: 2, f: 9, vie: .3 }); dit.textContent = 'Le sable se soulève, dérive, puis retombe : rien ne disparaît.'; } }
  doigts.delete(e.pointerId); ecart = 0;
};
toile.addEventListener('pointerup', lacher); toile.addEventListener('pointercancel', e => { if (GESTE.haut && GESTE.haut(e, true)) return; doigts.delete(e.pointerId); ecart = 0; });
toile.addEventListener('wheel', e => { e.preventDefault(); cam.zoom = Math.max(.4, Math.min(2.2, cam.zoom * Math.exp(e.deltaY * .001))); }, { passive: false });

/* ---------- boucle ---------- */
const PLUS = { avancer: [], dessiner: [] };      // ce qu'une autre page ajoute à la scène
let verser = 0, tSol = 0, enPause = q.has('pause');
function avancer(dt) {
  T += dt; U.uT.value = T;
  for (let i = menace.length - 1; i >= 0; i--) { if (menace[i].vie != null) { menace[i].vie -= dt; if (menace[i].vie > 0) continue; } menace.splice(i, 1); }
  for (const g of PLUS.avancer) g(dt);
  majOiseau(dt); majPoissons(dt); majVolants(dt);
  if (verser > 0) { verser -= dt; S.verser(.6, 4.2, .4, .5 * dt * .14, Math.round(900 * dt)); }
  S.maj(dt, courant); majEau(dt); majNeige(dt);
  tSol += dt; if (tSol > .1 && S.change()) { poserSol(); tSol = 0; }
}
function taille() {
  const w = toile.clientWidth || 1, h = toile.clientHeight || 1, k = Math.min(qual > 1 ? 1.6 : qual ? 1.15 : .8, window.devicePixelRatio || 1, Math.sqrt(1600000 / (w * h)) * (qual > 1 ? 1.4 : 1));
  const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k));
  if (rtS && rtS.width === W && rtS.height === H) return;
  renderer.setSize(W, H, false); camera.aspect = w / h;
  rtS?.dispose(); rtR?.dispose();
  rtS = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: qual > 1 ? 4 : 0 }); rtS.depthTexture = new THREE.DepthTexture(W, H); rtS.depthTexture.type = THREE.FloatType;
  rtR = rt(W >> 1, H >> 1);
  UC.tCol.value = rtS.texture; UC.tProf.value = rtS.depthTexture; UC.tRais.value = rtR.texture;
}
function rendre(dt) {
  taille(); placer(dt); poserGrains(); for (const g of PLUS.dessiner) g(dt);
  const px = rtS.height / (2 * Math.tan(camera.fov * Math.PI / 360)); for (const p of [grains, nuage, eau, neige]) p.m.uniforms.uPx.value = px;
  soleil.color.copy(U.uSoleilCol.value); soleil.target.position.set(0, FOND, 0); soleil.position.copy(U.uSoleilEau.value).multiplyScalar(14).add(soleil.target.position);
  ambiance.intensity = .65 + .6 * Math.min(1, U.uSoleil.value.y * 1.4);
  renderer.setRenderTarget(rtVague); renderer.render(sVague, camP);
  renderer.setRenderTarget(rtCaus); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sCaus, camP);
  ombresDuCiel();
  renderer.setRenderTarget(rtS); renderer.clear(); renderer.render(scene, camera);
  UC.uCam.value.copy(camera.position); UC.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); UC.uInv.value.copy(UC.uVP.value).invert();
  renderer.setRenderTarget(rtR); renderer.render(sRais, camP);
  renderer.setRenderTarget(null); renderer.render(sFin, camP);
  SON.suivre(camera.position.y, houleForte, enPause && !q.has('pause'));
}
document.querySelectorAll('#vues button').forEach(b => b.onclick = () => { vue(b.dataset.vue); if (enPause) rendre(0); });
const commande = id => document.getElementById(id) || {};      // la page de pêche n'a pas toutes les commandes
commande('bChasse').onclick = () => { chasser(); if (cam.vue === 'fond') vue('sous'); };
commande('bSable').onclick = () => { verser = 3; SON.jouer('sable', .8); dit.textContent = 'Le sable versé descend, fait un tas, et le tas s’éboule quand il devient trop raide.'; if (cam.vue === 'ciel' || cam.vue === 'oiseau') vue('fond'); };
commande('bPause').onclick = e => { enPause = !enPause; e.target.setAttribute('aria-pressed', enPause); SON.suivre(camera.position.y, houleForte, enPause); };
commande('bSon').onclick = e => { const oui = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', oui); e.target.textContent = oui ? 'Couper le son' : 'Écouter'; if (oui) SON.allumer(); else SON.eteindre(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) SON.suivre(camera.position.y, houleForte, true); });
commande('heure').oninput = e => { reglerHeure(+e.target.value); const h = +e.target.value; document.getElementById('oHeure').textContent = Math.floor(h) + ' h' + (h % 1 > .05 ? ' ' + String(Math.round((h % 1) * 60)).padStart(2, '0') : ''); if (enPause) rendre(0); };
commande('houle').oninput = e => { reglerVagues(+e.target.value); if (enPause) rendre(0); };
commande('courant').oninput = e => { courant = +e.target.value; };

async function demarrer() {
  vue(q.get('vue') || 'sous');
  const [large, capucins, volant, pq] = await Promise.all(['../lagon-labo/modeles/poissons-large.glb', '../lagon-labo/modeles/poissons-capucins.glb', ICI + 'modeles/volant.glb', '../bestiaire-reunion/modeles/paille-en-queue-adulte.glb'].map(charger));
  banc(large, 'atherinomorus-lacunosus', qual ? 150 : 80, .17, { penser: penserPretre });
  banc(capucins, 'mulloidichthys-flavolineatus', 6, .3, { penser: penserCapucin });
  banc(capucins, 'parupeneus-barberinus', 3, .34, { penser: penserCapucin });
  banc(large, 'caranx-melampygus', 3, .55, { penser: penserCarangue });
  bancs.forEach((b, k) => b.f.forEach(f => { if (k === 1 || k === 2) { f.p.set(entre(-2.5, 2.5), FOND + .3, entre(-2.5, 2.5)); f.decal.set(entre(-1.8, 1.8), 0, entre(-1.8, 1.8)); f.etat = hasard() < .5 ? 1 : 0; f.t = entre(.5, 4); } }));
  preparerVolants(volant); preparerOiseau(pq);
  for (let i = 0; i < 90; i++) avancer(1 / 30);
  dit.textContent = 'Glisse pour tourner, touche le sable pour le soulever.';
  rendre(0);
  window.KwMerLabo.pret = true;
  let avant = performance.now();
  renderer.setAnimationLoop(t => { const dt = Math.min(.05, (t - avant) / 1000); avant = t; if (enPause || document.hidden) return; avancer(dt); rendre(dt); });
}
window.KwMerLabo = { ombre: () => { const b = new Uint8Array(1024*1024*4); renderer.readRenderTargetPixels(rtOmbre, 0, 0, 1024, 1024, b); let n = 0, x = 0, y = 0; for (let i = 0; i < 1048576; i++) if (b[i*4+3] > 100) { n++; x += i % 1024; y += i / 1024 | 0; } return { n, x: n ? x/n|0 : 0, y: n ? y/n|0 : 0 }; }, son: SON, pret: false, vue, chasser, avancer: (s, pas) => { const h = pas || 1 / 30; for (let t = 0; t < s; t += h) avancer(h); }, dessiner: () => rendre(0), verser: () => { verser = 3; }, heure: reglerHeure, houle: reglerVagues,
  etat: () => ({ oiseau: oiseau && oiseau.etat, y: oiseau && +oiseau.p.y.toFixed(2), enEau: S.enEau(), volume: S.volume() + S.enEau() }), S, bancs, volants, get o() { return oiseau; }, cam };
export const pret = demarrer().catch(e => { console.error(e); dit.textContent = 'Le labo n’a pas pu démarrer : ' + e.message; });
export { THREE, GLTFLoader, scene, camera, cam, vue, VUES, FOND, qual, S, SON, PLUS, GESTE, bancs, banc, charger, baigner, eclabousser, goutte, menace, volants, renderer, toile, dit, entre, hasard, penserCarangue };
export const hauteurMer = (x, z) => vagues.hauteur(x, z, T);
export const temps = () => T;
