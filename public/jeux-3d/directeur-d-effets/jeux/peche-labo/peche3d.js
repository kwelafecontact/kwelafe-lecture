// « La pêche péi » : la scène en 3D. L'eau, la lumière, le sable et les poissons sont ceux du labo « La mer » (labo.js) ;
// la barque et les pêcheurs viennent du parc de véhicules ; la canne, le moulinet et l'épuisette de outils/peche-blender/.
// Les règles sont dans peche-regles.js. Outil de création : ni score, ni récompense, ni voix.
import * as Mer from '../mer-labo/labo.js';
const { THREE, GLTFLoader, scene, camera, cam, vue, VUES, FOND, SON, PLUS, GESTE, bancs, eclabousser, goutte, volants, renderer, toile, dit, entre } = Mer;
const $ = i => document.getElementById(i), K = window.KwFX_VEHICULES, KO = window.KwFX_OCCUPANTS, V3 = THREE.Vector3, borne = (x, a, b) => Math.max(a, Math.min(b, x));
const angle = d => Math.atan2(Math.sin(d), Math.cos(d)), vers = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), lisse = x => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); };
/* qui mord : longueur (m) et force (repère de jeu) */
const PRENABLES = { 'mulloidichthys-flavolineatus': .8, 'parupeneus-barberinus': .95, 'variola-louti': 1.15, 'caranx-melampygus': 1.2 };
for (const n of ['lancer', 'touche', 'ferrage', 'moulinet', 'epuisette', 'relache']) SON.noms.push('../../peche-labo/sons/' + n);      // bruitages repris du jeu « Pêche de rivière »
const bruit = n => '../../peche-labo/sons/' + n;
await Mer.pret;
dit.textContent = 'La barque arrive…';

const [parc, gens, mat, merous] = await Promise.all([
  K.charger({ THREE, GLTFLoader, base: '../vehicules-labo/modeles/', ids: ['kano'] }), KO.charger({ GLTFLoader, base: '../vehicules-labo/modeles/' }),
  Mer.charger('modeles/peche.glb'), Mer.charger('../lagon-labo/modeles/poissons-merous.glb')]);

/* ---------- le ciel dans les métaux et le vernis ---------- */
const env = (() => {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 p; void main(){ vec3 d = normalize(p); vec3 c = d.y > 0. ? mix(vec3(.85,.95,1.02), vec3(.16,.36,.72), pow(d.y,.55)) : mix(vec3(.10,.30,.36), vec3(.02,.10,.15), pow(-d.y,.4)); c += vec3(9.,8.,6.5)*pow(max(dot(d, normalize(vec3(.4,.8,-.4))),0.), 220.); gl_FragColor = vec4(c,1.); }' })));
  const auto = renderer.autoClear, g = new THREE.PMREMGenerator(renderer); renderer.autoClear = true; const t = g.fromScene(s, .02).texture; renderer.autoClear = auto; renderer.setRenderTarget(null); return t;
})();
const luire = (o, f) => o.traverse(m => { if (m.isMesh) for (const x of [].concat(m.material)) if (x.isMeshStandardMaterial) { x.envMap = env; x.envMapIntensity = f; } });
const enAir = o => o.traverse(m => { m.layers.enable(1); m.castShadow = false; });     // l'ombre de la barque passe par la silhouette vue du soleil (labo.js)

/* ---------- la barque et ses deux pêcheurs ---------- */
const P = K.creer({ THREE, scene, modeles: parc, qualite: Mer.qual, ombres: false }), O = KO.creer({ THREE, scene, gens, vehicules: P, ombres: false, max: 6 });
P.regler({ poussiere: 0, halos: false, diurnes: 0 });
const barque = P.ajouter('kano', { couleur: 'koko', niveau: 'pres', phares: 0 }); barque.cap = 0;
const pecheur = O.asseoir(barque, 1, { modele: 'homme', couleurs: { haut: '#e0a526', bas: '#26364f', peau: '#8f5a36', cheveux: '#120d0a' } });
const ami = O.asseoir(barque, 0, { modele: 'femme', couleurs: { haut: '#1f6f8b', bas: '#51617a', peau: '#6d4128', cheveux: '#120d0a' } });
pecheur.niveau = ami.niveau = 'pres';

/* ---------- le matériel ---------- */
const NOEUD = n => { const o = mat.scene.getObjectByName(n); if (!o) throw new Error('matériel absent : ' + n); return o; };
const PLI = { value: new V3() }, D0 = .5, L0 = 2.10, courbe = y => Math.pow(borne((y - D0) / (L0 - D0), 0, 1), 2.3);
const arme = new THREE.Group(), canne = NOEUD('canne'), ligne = NOEUD('ligne'), filet = NOEUD('epuisette'), rotor = NOEUD('rotor'), manivelle = NOEUD('manivelle');
for (const n of ['canne', 'moulinet', 'rotor', 'bobine', 'manivelle']) arme.add(NOEUD(n)); scene.add(arme, ligne, filet);
canne.traverse(m => { if (!m.isMesh) return; m.frustumCulled = false; m.material = m.material.clone(); m.material.onBeforeCompile = s => { s.uniforms.uPli = PLI; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uPli;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float k = clamp((position.y - .5)/1.6, 0., 1.); transformed += uPli*pow(k, 2.3); }'); }; m.material.customProgramCacheKey = () => 'canne'; });
for (const o of [ligne, filet]) o.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.material = Mer.baigner(m.material.clone(), 'peche-' + m.material.name); } });
luire(arme, 1); luire(ligne, 1); luire(filet, 1); luire(P.groupe, .8); enAir(arme); filet.traverse(m => { m.castShadow = false; }); filet.visible = false;

/* le fil : un ruban tourné vers l'œil, jamais plus fin qu'un trait à l'écran */
const NF = 40, gF = new THREE.BufferGeometry(), pF = new Float32Array(NF * 6); gF.setAttribute('position', new THREE.BufferAttribute(pF, 3).setUsage(THREE.DynamicDrawUsage)); gF.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(NF * 6).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
{ const I = []; for (let i = 0; i < NF - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); gF.setIndex(I); }
const fil = new THREE.Mesh(gF, Mer.baigner(new THREE.MeshStandardMaterial({ color: 0xdff3ee, roughness: .5, emissive: 0xbfe8e0, emissiveIntensity: .22, side: THREE.DoubleSide }), 'fil')); fil.frustumCulled = false; scene.add(fil);
/* où l'on vise */
const rond = new THREE.Mesh(new THREE.RingGeometry(.20, .26, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2c14e, side: THREE.DoubleSide })); rond.visible = false; scene.add(rond);

/* ---------- les poissons qui mordent ---------- */
const FICHES = Object.fromEntries((window.KwLagonPoissons || []).map(f => [f.id, f])), bancDe = {};
for (const b of bancs) bancDe[b.m.geometry.uuid] = b;
Mer.banc(merous, 'variola-louti', 3, .42, { espece: 'variola-louti', penser: (f, dt) => { f.but = f.but || new V3(); if (f.t < 0) { f.t = entre(4, 9); const a = entre(0, 6.28), r = entre(2.5, 6); f.but.set(Math.sin(a) * r, 0, Math.cos(a) * r); } f.but.y = FOND + Mer.S.hauteur(f.but.x, f.but.z) + .5 + .3 * f.i; const d = f.but.clone().sub(f.p), l = d.length() || 1; d.multiplyScalar(Math.min(f.peur > 0 ? 1.8 : .42, l) / l); f.v.lerp(d, 1 - Math.exp(-1.3 * dt)); } });
bancs[1].espece = 'mulloidichthys-flavolineatus'; bancs[2].espece = 'parupeneus-barberinus'; bancs[3].espece = 'caranx-melampygus';
for (const f of bancs[3].f) f.l *= .42 / .55;
const jeu = new window.KwPeche.Peche({ fond: -FOND - .3, poissons: () => { const L = []; for (const b of bancs) if (b.espece) for (const f of b.f) if (!f.tenu && !(f.repos > Mer.temps())) L.push({ x: f.p.x, y: -f.p.y, z: f.p.z, force: PRENABLES[b.espece] * borne(f.l / .34, .85, 1.1), ref: { id: b.espece, f } }); return L; } });
jeu.profondeur = 4;

/* ---------- poser la barque, les mains, la canne ---------- */
let cote = 1, aLancer = null, bas = 0, tour = 0, levee = .85, azim = 1.1, sortie = 0, vise = null, dernier = null;
const MB = new THREE.Matrix4(), MI = new THREE.Matrix4(), v1 = new V3(), v2 = new V3(), v3 = new V3(), bout = new V3(), talon = new V3(), axeB = new V3(), AX = new V3(), AY = new V3(), AZ = new V3(), mGD = new V3(), mGG = new V3(), hamecon = new V3(), rep = new THREE.Matrix4();
const PRES_L = () => v3.set(cote * 1.28, 0, -1.35);                       // où l'on amène le poisson, dans le repère de la barque
function poserBarque(dt) {
  const b = barque, H = Mer.hauteurMer, s = Math.sin(b.cap), c = Math.cos(b.cap), a = H(s * 1.9, c * 1.9), r = H(-s * 1.9, -c * 1.9), g = H(c * .5, -s * .5), d = H(-c * .5, s * .5);
  b.y = (a + r) / 2 - K.brut('kano').tirant * .9; b.pente = Math.atan2(a - r, 3.8) * .7; b.devers = Math.atan2(g - d, 1) * .5; b.sol = b.y - 9; P.matrice(b, MB); MI.copy(MB).invert();
}
/* la direction de la canne, dans le repère de la barque : azim vers le côté (x à gauche), levee vers le haut */
function poserCanne(dt) {
  const but = jeu.phase === 'pret' && !aLancer ? null : hamecon; let az = cote * .95, el = .80, tire = .02;
  if (vise) { v1.copy(vise).applyMatrix4(MI); az = Math.atan2(v1.x, v1.z + .1); el = .95; }
  if (aLancer) { v1.set(aLancer.x, 0, aLancer.z).applyMatrix4(MI); az = Math.atan2(v1.x, v1.z + .1); el = aLancer.t > .28 ? .95 + 1.15 * lisse((aLancer.t - .28) / .3) : .95; }
  else if (but) { v1.copy(but).applyMatrix4(MI); az = Math.atan2(v1.x, v1.z + .15); if (jeu.phase === 'lancer') el = 2.1 - 1.45 * lisse(jeu.age / .22); else if (jeu.phase === 'combat') { el = .82 + .22 * Math.sin(jeu.age * 1.7) * (jeu.mouline ? 1 : .4); tire = jeu.tension; } else if (jeu.phase === 'prise') { el = 1.0; tire = .12; } else { el = .62; tire = .05 + (jeu.phase === 'touche' ? .16 * (1 + Math.sin(jeu.age * 26)) : 0); } }
  az = borne(az, -2.0, 2.0); azim += borne(angle(az - azim), -3 * dt, 3 * dt) * .9; levee = vers(levee, el, jeu.phase === 'lancer' ? 22 : 7, dt);
  const ce = Math.cos(levee), se = Math.sin(levee); axeB.set(Math.sin(azim) * ce, se, Math.cos(azim) * ce);
  talon.set(-.10 * Math.cos(azim) + .16 * Math.sin(azim), .74, -.13 + .10 * Math.sin(azim) + .16 * Math.cos(azim));
  AY.copy(axeB); AZ.set(Math.sin(azim) * se, -ce, Math.cos(azim) * se); AX.crossVectors(AY, AZ).normalize();
  rep.makeBasis(AX, AY, AZ).setPosition(talon); arme.matrixAutoUpdate = false; arme.matrix.copy(MB).multiply(rep); arme.matrixWorldNeedsUpdate = true;
  /* elle plie vers le fil */
  v1.set(0, L0, 0).applyMatrix4(arme.matrix); v2.copy(but || v1).sub(v1); if (!but) v2.set(0, -1, 0); v2.normalize().transformDirection(rep.copy(arme.matrix).invert()); const f = borne(tire, 0, 1.1) * .62; v2.y = Math.min(0, v2.y) * .55 - .12; v2.multiplyScalar(f); PLI.value.lerp(v2, 1 - Math.exp(-14 * dt));
  bout.set(0, L0, 0).add(PLI.value).applyMatrix4(arme.matrix);
  /* la manivelle et le rotor : cinq tours de rotor pour un de manivelle, comme sur un vrai moulinet */
  const vit = jeu.mouline && jeu.phase === 'combat' ? 11 * (1.15 - .5 * borne(jeu.tension, 0, 1)) : 0; tour = vers(tour, vit, 9, dt); manivelle.rotation.x += tour * dt; rotor.rotation.y += tour * 5.2 * dt;
  mGD.set(0, .392, .016).applyMatrix4(rep.makeBasis(AX, AY, AZ).setPosition(talon)); v1.set(.030, -.056, 0).applyAxisAngle(v2.set(1, 0, 0), 0);
  const r = manivelle.rotation.x; mGG.set(manivelle.position.x + .042, manivelle.position.y - 0, manivelle.position.z); mGG.y += .056 * Math.sin(r) * -1 * 0; v1.set(0, 0, .056).applyAxisAngle(v2.set(1, 0, 0), r); mGG.add(v1).applyMatrix4(rep);
}
/* les mains : poignets un peu en arrière de ce qu'elles tiennent ; le buste se tourne vers la ligne */
pecheur.suivre = (J, M, p) => { const q = p.pose, a = azim; q[3] = a * .42; q[8] = a * .38; q[9] = a * .18; q[10] = .12; q[4] = -.06 + (jeu.phase === 'combat' ? -.10 * jeu.tension : 0); q[11] = mGG.x - .055 * Math.sin(a) + .02; q[12] = mGG.y - .02; q[13] = mGG.z - .055 * Math.cos(a); q[14] = mGD.x - .06 * Math.sin(a) - .02; q[15] = mGD.y - .035; q[16] = mGD.z - .06 * Math.cos(a); q[17] = .8; q[18] = -1; q[19] = -.35; q[20] = -.8; q[21] = -1; q[22] = -.35; return false; };
const FB = new V3(), FD = new V3();
ami.suivre = (J, M, p) => { if (sortie < .02) return false; const q = p.pose, k = lisse(sortie); q[3] += cote * .60 * k; q[8] += cote * .30 * k; q[4] += .20 * k; q[6] += .12 * k; q[10] = .25 * k; const m = (i, x, y, z) => { q[i] += (x - q[i]) * k; q[i + 1] += (y - q[i + 1]) * k; q[i + 2] += (z - q[i + 2]) * k; };
  v1.copy(FB).addScaledVector(FD, cote > 0 ? .42 : .08); v2.copy(FB).addScaledVector(FD, cote > 0 ? .08 : .42); m(11, v1.x, v1.y - .02, v1.z - .04); m(14, v2.x, v2.y - .02, v2.z - .04); return false; };
/* l'épuisette : tenue à deux mains depuis l'arrière, le cercle glisse sous le poisson */
function poserFilet(dt) {
  const veut = jeu.phase === 'prise' || (jeu.phase === 'combat' && jeu.reste() < 1.1 && jeu.h.y < 1.1) ? 1 : 0; sortie = vers(sortie, veut, veut ? 5 : 2.6, dt); filet.visible = sortie > .03; if (!filet.visible) return;
  /* le manche passe par-dessus le plat-bord : le talon est à hauteur d'épaule, le cercle va du ciel à l'eau */
  const e = PRES_L(); v1.set(e.x + cote * .02, jeu.phase === 'prise' ? -.08 : -.30, e.z); v2.set(cote * .95, 1.55, -.55).lerp(v1, lisse(sortie));
  FB.set(cote * .46, 1.10, -1.90); FD.copy(v2).sub(FB).normalize(); FB.copy(v2).addScaledVector(FD, -1.53);
  AY.copy(FD); AZ.set(0, -1, 0); AX.crossVectors(AY, AZ).normalize(); AZ.crossVectors(AX, AY).normalize(); filet.matrixAutoUpdate = false; filet.matrix.copy(MB).multiply(rep.makeBasis(AX, AY, AZ).setPosition(FB)); filet.matrixWorldNeedsUpdate = true;
}
function poserFil() {
  const n = NF, A = pF, f = jeu.phase, tendu = f === 'combat' ? 1 - borne(jeu.tension * 2, 0, 1) : f === 'lancer' ? .5 : f === 'prise' ? .5 : .25;
  if (f === 'pret') hamecon.copy(bout).add(v1.set(0, -.62, 0)).add(v2.set(Math.sin(Mer.temps() * 1.9) * .03, 0, Math.cos(Mer.temps() * 1.6) * .03));
  ligne.visible = f !== 'combat' && f !== 'prise'; ligne.position.copy(hamecon); if (f !== 'pret' && ligne.visible) ligne.position.y += .19; const fin = ligne.position;      // le fil s'attache au plomb ; une fois ferré, on ne montre plus que le fil et la gueule
  const D = bout.distanceTo(fin), pxm = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(300, renderer.domElement.height);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1); v1.lerpVectors(bout, fin, t); v1.y -= Math.sin(t * Math.PI) * D * .10 * tendu;
    v2.subVectors(fin, bout).normalize(); v3.subVectors(camera.position, v1); const d = v3.length(); v2.cross(v3).normalize().multiplyScalar(Math.max(.0006, d * pxm * .62));
    A.set([v1.x - v2.x, v1.y - v2.y, v1.z - v2.z, v1.x + v2.x, v1.y + v2.y, v1.z + v2.z], i * 6);
  }
  gF.attributes.position.needsUpdate = true;
}

/* ---------- le poisson au bout de la ligne : pris à la gueule ---------- */
function tenir(f, dt) {
  const c = jeu.cible; if (!c || c.ref.f !== f) { f.tenu = null; f.vers = null; f.pique = null; return; }
  const bateau = Math.atan2(PLACE.x - f.p.x, PLACE.z - f.p.z);
  if (jeu.phase === 'approche') { const dx = c.x - f.p.x, dy = -c.y - f.p.y, dz = c.z - f.p.z; f.vers = Math.hypot(jeu.h.x - f.p.x, jeu.h.z - f.p.z) > .08 ? Math.atan2(jeu.h.x - f.p.x, jeu.h.z - f.p.z) : f.vers; viser(f, dt); return; }
  f.vers = jeu.phase === 'prise' ? barque.cap : jeu.phase === 'touche' ? f.vers : bateau + (jeu.rush ? 2.3 * Math.sign(Math.sin(jeu.age * .7) || 1) : .35 * Math.sin(jeu.age * 5));
  f.pique = jeu.phase === 'combat' ? borne(jeu.rush ? .35 : -.28, -.6, .6) : jeu.phase === 'touche' ? .25 * Math.sin(jeu.age * 18) : 0; viser(f, dt);
}
function viser(f, dt) {       // le centre du corps, derrière la gueule
  const c = jeu.cible, a = f.cap == null ? 0 : f.cap, l = f.l * (jeu.phase === 'prise' ? .1 : .46), q = Math.cos(f.pique || 0); v1.set(c.x - Math.sin(a) * l * q, -c.y + Math.sin(f.pique || 0) * l, c.z - Math.cos(a) * l * q).sub(f.p).multiplyScalar(1 / Math.max(dt, .001)); const m = v1.length(); if (m > 6) v1.multiplyScalar(6 / m); f.v.copy(v1);
}
const PLACE = { x: 0, z: 0 };

/* ---------- la marche du labo ---------- */
PLUS.avancer.push(dt => {
  if (!(dt > 0)) return;
  if (aLancer) {              // la barque se tourne pour présenter son côté, puis la canne part en arrière
    const but = Math.atan2(aLancer.x, aLancer.z) - cote * 1.05, e = angle(but - barque.cap); barque.cap = angle(barque.cap + borne(e, -1.5 * dt, 1.5 * dt)); if (Math.abs(e) < .03 || aLancer.attente > 2.6) aLancer.t += dt; aLancer.attente += dt;
    if (aLancer.t > .62) { const a = aLancer; aLancer = null; jeu.lancer(a.x, a.z, { x: bout.x, y: -bout.y, z: bout.z }); SON.jouer(bruit('lancer'), .8); }
  } else barque.cap += Math.sin(Mer.temps() * .21) * .006 * dt;
  poserBarque(dt); v1.copy(PRES_L()).applyMatrix4(MB); jeu.pres.x = PLACE.x = v1.x; jeu.pres.z = PLACE.z = v1.z; jeu.courant = +($('courant').value) * 8;
  const avant = jeu.phase, ref = jeu.cible && jeu.cible.ref; jeu.pas(dt);
  if (jeu.plouf) { jeu.plouf = false; eclabousser(jeu.h.x, jeu.h.z, .16); }
  if (jeu.phase !== avant) changer(avant, ref);
  if (auto && jeu.phase === 'combat' && cam.vue === 'ligne' && jeu.reste() < 1.3 && jeu.h.y < 1.2) montrer('barque');      // il arrive : on remonte à la barque
  if (jeu.phase !== 'pret') hamecon.set(jeu.h.x, -jeu.h.y, jeu.h.z);
  if (jeu.phase === 'combat' && jeu.h.y < .5 && Math.random() < dt * (jeu.rush ? 5 : 1.5)) eclabousser(jeu.h.x, jeu.h.z, jeu.rush ? .2 : .1);
  poserFilet(dt); poserCanne(dt); if (jeu.phase === 'pret' || jeu.phase === 'lancer') poserFil(); O.maj(dt, null); SON.durer(bruit('moulinet'), tour > .6 ? .55 : 0, .7 + tour * .05);
  /* personne ne traverse la coque */
  for (const b of bancs) for (const f of b.f) if (!f.tenu && f.p.y > -.75 && Math.hypot(f.p.x, f.p.z) < 3) f.v.y -= 2.2 * dt;
  for (const f of volants) { const d = Math.hypot(f.p.x, f.p.z); if (d < 4.2) { const loin = Math.atan2(f.p.x, f.p.z); f.cap += angle(loin - f.cap) * Math.min(1, dt * (d < 3.2 ? 7 : 2.5)); } }
});
PLUS.dessiner.push(dt => { P.maj(dt, camera); O.maj(0, camera); poserFil(); enAir(P.groupe); enAir(O.groupe); afficher(); });

function changer(de, ref) {
  const f = jeu.phase, c = jeu.cible;
  if (f === 'approche') { c.ref.f.tenu = tenir; if (auto) montrer('ligne'); }
  if (f === 'touche') { SON.jouer(bruit('touche'), .7); }
  if (f === 'descente' && auto) montrer('ligne');
  if (f === 'pret') { if (ref && ref.f) laisser(ref.f, de === 'prise'); if (auto) montrer('barque'); }
}
function laisser(f, doux) { f.tenu = null; f.vers = null; f.pique = null; f.repos = Mer.temps() + 14; f.peur = 2; f.v.set(PLACE.x, 0, PLACE.z).normalize().multiplyScalar(doux ? 1 : 2.2).setY(doux ? -.7 : -.9); f.t = 3; f.etat = 0; for (let i = 0; i < 26; i++) goutte(f.p.x + entre(-.1, .1), f.p.y, f.p.z + entre(-.1, .1), 0, .3, 0, entre(.006, .02), 1.6); }

/* ---------- les vues ---------- */
let auto = true; const but = { d: 7, a: .6, b: .3 };
VUES.barque = { c: [0, .35, 0], d: 6.4, a: 2.2, b: .30, fov: 52, suivre: c => { c.but.set(barque.x, .35, barque.z); if (jeu.phase === 'combat' || jeu.phase === 'prise') { c.but.x = PLACE.x * .75; c.but.z = PLACE.z * .75; c.but.y = .1; } } };
VUES.ligne = { c: [0, -2.4, 0], d: 2.5, a: 0, b: -.04, fov: 58, suivre: c => { c.but.set(hamecon.x * .94, borne(hamecon.y + .22, FOND + .7, -.6), hamecon.z * .94); } };
function montrer(n) { if (cam.vue === n) return; vue(n); if (n === 'ligne') { cam.a = Math.atan2(jeu.vise ? jeu.vise.x : 1, jeu.vise ? jeu.vise.z : 0) + 1.35 * cote; cam.but.set(hamecon.x * .94, borne(hamecon.y, FOND + .7, -.6), hamecon.z * .94); cam.c.copy(cam.but); } else { cam.a = barque.cap + cote * 1.15; cam.zoom = (camera.aspect < 1 ? 1.45 : 1) * (jeu.phase === 'combat' || jeu.phase === 'prise' ? .62 : 1); } }
document.querySelectorAll('#vues button').forEach(b => { b.onclick = () => { auto = false; montrer(b.dataset.vue); }; });

/* ---------- le doigt : on glisse sur l'eau pour viser ---------- */
const ray = new THREE.Raycaster(), plan = new THREE.Plane(new V3(0, 1, 0), 0), nd = new THREE.Vector2(); let doigt = null;
function surEau(e) { const r = toile.getBoundingClientRect(); nd.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(nd, camera); const h = ray.ray.intersectPlane(plan, v1); if (!h || camera.position.y < 0) return null; const d = Math.hypot(h.x, h.z); if (d > 16) return null; const k = borne(d, 2.4, 7.2) / (d || 1); return new V3(h.x * k, 0, h.z * k); }
GESTE.bas = e => { if (jeu.phase !== 'pret' || aLancer || cam.vue !== 'barque') { auto = jeu.phase === 'pret' ? auto : false; return false; } const p = surEau(e); if (!p) return false; doigt = e.pointerId; viserEau(p); return true; };
GESTE.bouge = e => { if (e.pointerId !== doigt) return false; const p = surEau(e); if (p) viserEau(p); return true; };
GESTE.haut = (e, annule) => { if (e.pointerId !== doigt) return false; doigt = null; if (!annule && vise) partir(vise); vise = null; rond.visible = false; return true; };
function viserEau(p) { vise = p; rond.visible = true; rond.position.set(p.x, .05, p.z); }
function partir(p) { if (jeu.phase !== 'pret' || aLancer) return; const l = v1.copy(p).applyMatrix4(MI); cote = l.x >= 0 ? 1 : -1; dernier = p.clone(); aLancer = { x: p.x, z: p.z, t: 0, attente: 0 }; auto = true; $('fiche').hidden = true; if (cam.vue !== 'barque') montrer('barque'); jeu.dit = 'La barque se place.'; }

/* ---------- les commandes ---------- */
const bM = $('mouliner'), bA = $('agir'); const tenirM = oui => { jeu.mouline = !!oui && jeu.phase === 'combat'; bM.classList.toggle('tenu', !!oui); };
bM.addEventListener('pointerdown', e => { e.preventDefault(); bM.setPointerCapture(e.pointerId); tenirM(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) bM.addEventListener(n, () => tenirM(false)); bM.addEventListener('contextmenu', e => e.preventDefault());
function agir() {
  if (jeu.phase === 'pret') { if (!aLancer) { const a = dernier ? Math.atan2(dernier.x, dernier.z) : barque.cap + 1.05, r = dernier ? dernier.length() : 4.8; partir(new V3(Math.sin(a) * r, 0, Math.cos(a) * r)); } return; }
  const avant = jeu.phase, ref = jeu.cible && jeu.cible.ref, r = jeu.agir();
  if (r === 'ferre') SON.jouer(bruit('ferrage'), .9); if (r === 'prise') { SON.jouer(bruit('epuisette'), .8); fiche(ref); if (auto) montrer('barque'); } if (r === 'relache') SON.jouer(bruit('relache'), .8); if (jeu.phase !== avant) changer(avant, ref);
}
bA.addEventListener('pointerdown', e => { e.preventDefault(); agir(); }); bA.addEventListener('click', e => { if (e.detail === 0) agir(); });      // au doigt tout de suite, au clavier par le clic
addEventListener('keydown', e => { if (/INPUT|SUMMARY|BUTTON/.test(document.activeElement.tagName) && e.code === 'Space') return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) agir(); } if (e.code === 'KeyM') tenirM(true); }); addEventListener('keyup', e => { if (e.code === 'KeyM') tenirM(false); });
$('frein').oninput = e => { jeu.frein = +e.target.value; }; $('profondeur').oninput = e => { jeu.profondeur = +e.target.value; $('oProf').textContent = String(e.target.value).replace('.', ',') + ' m'; };
function fiche(ref) { const f = FICHES[ref.id]; $('fiche').innerHTML = '<b>' + f.nom + '</b><br><i>' + f.latin + '</i><br>Longueur montrée : ' + Math.round(ref.f.l * 100) + ' cm<br>' + f.dit; $('fiche').hidden = false; }
const TEXTE = { pret: 'Lancer', lancer: 'Lancer', descente: 'Remonter', attente: 'Remonter', approche: 'Ferrer', touche: 'Ferrer !', combat: 'Épuisette', prise: 'Relâcher' }; let ecrit = '';
function afficher() {
  const f = jeu.phase, t = TEXTE[f], libre = f === 'combat' ? jeu.prete() : f !== 'lancer' && !aLancer, vif = f === 'touche' || f === 'prise' || jeu.prete(), cle = [t, libre, vif, f, jeu.dit].join('|');
  if (cle !== ecrit) { ecrit = cle; bA.textContent = t; bA.disabled = !libre; bA.classList.toggle('vif', vif); bM.disabled = f !== 'combat'; dit.textContent = jeu.dit; if (f !== 'prise') $('fiche').hidden = true; $('jauge').classList.toggle('vive', f === 'combat'); }
  const x = f === 'combat' ? borne(jeu.tension, 0, 1.2) / 1.2 * 100 : 0; $('jauge').firstElementChild.style.left = x.toFixed(1) + '%'; $('jauge').setAttribute('aria-valuenow', Math.round(x));
}
$('houle').oninput({ target: $('houle') }); $('heure').oninput({ target: $('heure') }); jeu.dit = 'Glisse sur l’eau pour viser, puis relâche.';
poserBarque(0); vue('barque'); montrer('barque'); cam.a = barque.cap + 1.15; if (innerWidth < innerHeight) cam.zoom = 1.45;
window.KwPechePei = { pret: true, jeu, partir: (x, z) => partir(new V3(x, 0, z)), agir, mouliner: tenirM, montrer, barque, cam, bout, hamecon, pose: () => ({ talon: talon.toArray(), droite: mGD.toArray(), gauche: mGG.toArray() }), avancer: window.KwMerLabo.avancer, dessiner: window.KwMerLabo.dessiner, sortie: () => sortie };
window.KwMerLabo.dessiner();
