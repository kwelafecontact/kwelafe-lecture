/* Labo « Eau claire et alevins » : la page. Le calcul et le rendu sont dans kwelafe-fx-eau-vive.js. */
const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), X = window.KwFX_EAU_VIVE;
const E = { sc: null, lieu: null, pret: false, qualite: Q.get('qualite') || 'auto', images: 0, erreur: null, pause: false, fige: false, vue: null };
const SC = {
  bassin:    { lieu: 'riviere', debit: 1.83, heure: 10.5, nuages: 0.15, vue: [[0.4, -0.35, 0.5], [2.6, 1.75, 4.4]], dit: 'Un débit ordinaire. L\'eau claire se voit par ce qu\'il y a dessous.' },
  fleur:     { lieu: 'riviere', debit: 1.83, heure: 10, nuages: 0.15, vue: [[-1.6, 0.3, 0.35], [2.1, 0.375, 1.15]], fleur: true, dit: 'L\'œil est posé sur l\'eau : dessus et dessous en même temps.' },
  montee:    { lieu: 'riviere', debit: 1.83, heure: 11, nuages: 0.1, vue: [[-0.2, -0.78, 1.5], [0.75, -0.6, 1.95]], dit: 'Trois centimètres de long, plus de six mois en mer : ils cherchent le pied de la cascade.' },
  grimpe:    { lieu: 'riviere', debit: 1.83, heure: 8.25, nuages: 0.1, dalle: true, vue: [[-3.62, 0.42, 1.0], [-3.2, 0.62, 1.32]], dit: 'Ils se collent à la pierre avec leur ventouse et montent dans le film d\'eau.' },
  crue:      { lieu: 'riviere', debit: 44, heure: 15, nuages: 0.85, vue: [[-1.5, 0.6, -0.6], [6.4, 3.6, 5.4]], dit: 'L\'eau monte et brunit : on est déjà loin du bord.' },
  lagon:     { lieu: 'lagon', vent: 5, heure: 10.5, nuages: 0.15, vue: [[0.1, -0.95, -0.1], [1.75, 1.25, 1.9]], dit: 'Un mètre vingt d\'eau, et on compte les branches du corail.' },
  souslagon: { lieu: 'lagon', vent: 9, heure: 10.5, nuages: 0.1, vue: [[0.05, -0.72, -0.1], [2.15, -0.46, 1.75]], dit: 'À un mètre de fond, il reste 67 % de la lumière.' },
  corail:    { lieu: 'lagon', vent: 6, heure: 12, nuages: 0.05, vue: [[0.02, -0.62, 0], [0.72, -0.5, 0.78]], dit: 'La demoiselle ne quitte pas son corail : au moindre danger, elle rentre entre les branches.' }
};
let T3, r3, sc, cam, ctrl, R = null, A = null, der = 0, lampe = null, ciel = null, tInfos = 0, gltf = null, dep = null, Sky = null;
const lire = id => +$(id).value, vir = (x, n) => x.toFixed(n == null ? 1 : n).replace('.', ',');
function dire(t) { const b = $('bandeau'); b.textContent = t; b.classList.add('vu'); clearTimeout(dire.t); dire.t = setTimeout(() => b.classList.remove('vu'), 6000); }
function qualite() { if (E.qualite !== 'auto') return +E.qualite; const c = (window.KwFX_NETTETE ? KwFX_NETTETE.coeurs() : navigator.hardwareConcurrency || 4), p = Math.min(innerWidth, innerHeight); return c <= 2 ? 0 : (c <= 4 || p < 500 ? 1 : 2); }
const debit = () => { const q = Math.exp(lire('debit')); return Math.abs(q - 1.83) < 0.06 ? 1.83 : Math.abs(q - 44) < 1.2 ? 44 : q; };
function ecrire() { const q = debit(), h = lire('heure'); $('vDebit').textContent = vir(q, q < 10 ? 1 : 0) + ' m³/s'; $('vVent').textContent = lire('vent') + ' km/h'; $('vHeure').textContent = Math.floor(h) + ' h ' + String(Math.round((h % 1) * 60)).padStart(2, '0'); const n = lire('nuages'); $('vNuages').textContent = n < 0.12 ? 'ciel clair' : n < 0.45 ? 'quelques-uns' : n < 0.8 ? 'nuageux' : 'couvert'; $('rDebit').hidden = $('rVite').hidden = E.lieu === 'lagon'; $('rVent').hidden = E.lieu !== 'lagon'; $('rDebit').style.display = $('rVite').style.display = E.lieu === 'lagon' ? 'none' : ''; $('rVent').style.display = E.lieu !== 'lagon' ? 'none' : ''; }
/* la lumière : le soleil de l'île selon l'heure ; sous un ciel couvert, plus de rayons directs, donc plus de caustiques */
function lumiere() {
  const h = lire('heure'), n = lire('nuages'), s = window.KwFX_PLATEAU ? KwFX_PLATEAU.soleilDe(h) : { direction: [0.4, 0.7, 0.5], couleur: [1, 0.95, 0.9], intensite: 1, elevation: 50 }, direct = 1 - Math.pow(Math.max(0, (n - 0.35) / 0.65), 1.4);
  let d = s.direction, c;
  if (R) { R.regler({ heure: h, nuages: n, exposition: (E.lieu === 'lagon' ? (E.sous ? 0.42 : 0.33) : E.sous ? 0.62 : 0.46) * (1 + 0.35 * (1 - direct)) }); const L = R.soleil; L.intensity *= 0.12 + 0.88 * direct; c = [L.color.r * L.intensity, L.color.g * L.intensity, L.color.b * L.intensity]; }
  else { c = s.couleur.map(x => x * 3 * s.intensite * direct); lampe.color.setRGB(s.couleur[0], s.couleur[1], s.couleur[2]); lampe.intensity = 3 * s.intensite * direct; lampe.position.set(d[0] * 20, d[1] * 20, d[2] * 20); }
  const k = (0.35 + 0.65 * Math.max(0, d[1])) * (R ? 1.9 : 1.1), g = 1 - direct * 0.8;
  if (A) A.lumiere({ direction: d, couleur: c, ciel: [k * (0.62 + 0.5 * g), k * (0.8 + 0.36 * g), k * (1.1 + 0.1 * g)], direct });
}
function monterLieu(l) { if (A) { A.liberer(); A = null; } E.lieu = l; A = X.creer({ THREE: T3, scene: sc, camera: cam, renderer: r3, modeles: gltf, lieu: l, etats: window.KwEauEtats, qualite: qualite(), debit: debit(), vent: lire('vent') / 3.6 }); if (R) R.cadrer([0, 0, 0], l === 'lagon' ? 7 : 9); }
function regler() { ecrire(); if (A) { if (E.lieu === 'riviere') A.debit(debit()); else A.vent(lire('vent') / 3.6); A.montee($('vite').checked ? 20 : 1); } lumiere(); infos(); code(); }
function scenario(n) {
  const s = SC[n]; if (!s) return; E.sc = n; document.querySelectorAll('[data-sc]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sc === n)); $('heure').value = s.heure; $('nuages').value = s.nuages; if (s.vent != null) $('vent').value = s.vent;
  const avant = debit(); if (s.debit) $('debit').value = Math.log(s.debit); if (E.lieu !== s.lieu || !A) monterLieu(s.lieu); else if (s.debit && n !== 'crue' && Math.abs(Math.log(avant / s.debit)) > 0.05) A.debit(s.debit, true);
  E.fleur = !!s.fleur; const v = s.vue; ctrl.target.set(v[0][0], v[0][1], v[0][2]); cam.position.set(v[1][0], v[1][1], v[1][2]); const portrait = cam.aspect < 0.9; if (portrait && !s.fleur) { const d = cam.position.clone().sub(ctrl.target); cam.position.copy(ctrl.target).addScaledVector(d, 1.25); } if (s.dalle && A && A.voies[2]) { const w = A.voies[2]; let k = 0; while (k < w.length - 1 && w[k][3] < w.base + 0.42) k++; const a = w[k], b = w[Math.max(0, k - 12)], tx = a[0] - b[0], ty = a[1] - b[1], m = Math.hypot(tx, ty) || 1; ctrl.target.set(a[0], a[1], a[2] + 0.04); cam.position.set(a[0] + ty / m * 0.3, a[1] - tx / m * 0.3 - 0.03, a[2] + 0.2); } ctrl.update();
  regler(); clearTimeout(dire.t); if (s.dit) dire(s.dit);
}
function infos() {
  if (!A) { $('etat').textContent = 'Rendu coupé (?eauvive=0).'; return; } const K = A.extinction(), t = [];
  if (E.lieu === 'riviere') {
    const c = A.courant, q = c.debitActuel(), b = c.sonde(0.5, 0.2), r = c.sonde(6, -0.6), v = X.visibilite(K); t.push('Débit ' + vir(q, q < 10 ? 1 : 0) + ' m³/s' + (Math.abs(q - 1.83) < 0.1 ? ', le débit moyen de la rivière Langevin' : q > 40 ? ' : au-delà de 44, Langevin charrie ses galets' : ''));
    t.push('Bassin : ' + vir(b.h) + ' m d\'eau, ' + Math.round(b.vitesse * 100) + ' cm/s · radier : ' + vir(r.vitesse) + ' m/s'); t.push(v < 0.3 ? 'Eau trouble : on ne voit plus à ' + Math.max(1, Math.round(v * 100)) + ' cm' : 'Eau claire : on distingue une forme à ' + Math.round(v) + ' m environ');
    const m = A.bancs[0] && A.bancs[0].banc.mesure(); if (m) t.push(m.nombre + ' bichiques dans le banc · passage possible sur ' + Math.round(100 * c.passage(0.42, -3, 13)) + ' % du lit'); t.push('Grimper 1,30 m : ' + Math.round(X.dureeGrimpe('lagocephalus', 1.3) / 60) + ' min pour Sicyopterus, ' + Math.round(X.dureeGrimpe('acutipinnis', 1.3) / 60) + ' min pour Cotylopus');
  } else { t.push('Arrière-récif : environ 1,20 m d\'eau'); t.push('Lumière qui reste : ' + Math.round(100 * X.reste(0.5, K)) + ' % à 50 cm, ' + Math.round(100 * X.reste(1, K)) + ' % à 1 m'); const b = A.bancs.map(x => x.banc.nombre + ' ' + ({ demoiselle: 'demoiselles à trois bandes', capucin: 'capucins nains', bagnard: 'chirurgiens bagnards' })[x.banc.espece]); t.push(b.join(', ')); t.push('Capucins nains, dans la Réserve : pêche du 1er février au 30 avril, de 5 h à 9 h, avec une carte.'); }
  t.push('Qualité ' + ['légère', 'moyenne', 'belle'][A.qualite] + (R ? ' · chaîne de rendu' : '')); $('etat').textContent = t.join('\n');
}
function code() { $('code').textContent = ['const gltf = await new GLTFLoader().loadAsync(\'eau.glb\');', 'const A = KwFX_EAU_VIVE.creer({ THREE, scene, camera, renderer, modeles: gltf, lieu: \'' + E.lieu + '\', ' + (E.lieu === 'riviere' ? 'debit: ' + Math.round(debit() * 100) / 100 + ', etats: window.KwEauEtats' : 'vent: ' + Math.round(lire('vent') / 3.6 * 10) / 10) + ' });', 'A.lumiere({ direction, couleur, ciel, direct });', '// dans la boucle, juste avant le dessin :', 'A.maj(dt); A.preparer(); renderer.render(scene, camera);', 'A.toucher(x, z);        // des ronds dans l\'eau, et le banc s\'enfuit', E.lieu === 'riviere' ? 'A.courant.sonde(x, z);  // hauteur d\'eau, vitesse, niveau' : 'A.niveau(x, z);         // pour faire flotter un objet'].join('\n'); }
async function monter() {
  T3 = await import('three'); const { OrbitControls } = await import('three/addons/controls/OrbitControls.js'), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); try { Sky = (await import('three/addons/objects/Sky.js')).Sky; } catch (e) {}
  r3 = new T3.WebGLRenderer({ canvas: $('c3'), antialias: true, powerPreference: 'high-performance' }); r3.setPixelRatio((window.KwFX_NETTETE ? KwFX_NETTETE.finesse([1, 1.25, 1.6][qualite()]) : Math.min(devicePixelRatio || 1, [1, 1.25, 1.6][qualite()]))); if (window.KwFX_NETTETE) KwFX_NETTETE.veiller(r3, { taille });
  sc = new T3.Scene(); sc.background = new T3.Color('#9fc4e0'); cam = new T3.PerspectiveCamera(46, 1.6, 0.03, 900); ciel = new T3.HemisphereLight('#cfe2ff', '#5a5a48', 1.2); lampe = new T3.DirectionalLight('#fff0d8', 3); sc.add(ciel, lampe, lampe.target);
  if (window.KwFX_CHAINE && Sky && Q.get('chaine') !== '0') { try { R = KwFX_CHAINE.creer({ THREE: T3, renderer: r3, scene: sc, camera: cam, Sky, heure: 10.5, lumieres: [ciel, lampe], sol: false, rayon: 9, brume: [40, 700], nuages: 0.15, exposition: 0.4, adaptation: false, biaisNormal: 0.02, profil: ['bas', 'moyen', 'haut'][qualite()], image: { taa: false, reflets: false, ao: false, aoFin: false, flou: false, rayons: false } }); } catch (e) { console.warn(e); R = null; } }
  if (!R) { r3.toneMapping = T3.ACESFilmicToneMapping; r3.toneMappingExposure = 0.85; r3.shadowMap.enabled = true; lampe.castShadow = true; lampe.shadow.mapSize.set(2048, 2048); const c = lampe.shadow.camera; c.left = c.bottom = -9; c.right = c.top = 9; c.near = 1; c.far = 60; lampe.shadow.normalBias = 0.02; }
  gltf = await new GLTFLoader().loadAsync('eau.glb');
  ctrl = new OrbitControls(cam, $('scene')); ctrl.enableDamping = true; ctrl.dampingFactor = 0.08; ctrl.minDistance = 0.18; ctrl.maxDistance = 16; ctrl.zoomSpeed = 0.8; ctrl.enablePan = false; taille();
}
function taille() { if (!r3) return; const s = $('scene'), w = s.clientWidth || 640, h = s.clientHeight || 400; r3.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 56 : 46; cam.updateProjectionMatrix(); }
function dessiner(dt) {
  dt = dt || 0; ctrl.update(); if (A) { A.maj(E.fige ? 0 : dt);
    const p = cam.position, f = A.fond(p.x, p.z) + 0.07; if (p.y < f) p.y = f; if (E.lieu === 'riviere') { p.x = Math.max(-9, Math.min(13, p.x)); p.z = Math.max(-6.4, Math.min(7.5, p.z)); }
    const n = A.niveau(p.x, p.z); if (E.fleur && n != null) { const v = n - 0.008; p.y += (v - p.y) * 0.5; } A.preparer(); if (R && A.sousLeau() !== !!E.sous) { E.sous = A.sousLeau(); lumiere(); A.preparer(); } }      /* l'œil s'habitue : sous l'eau, l'image s'éclaircit */
  if (R) { R.maj(dt); R.rendre(); } else r3.render(sc, cam); E.images++;
}
function boucle(t) { requestAnimationFrame(boucle); if (E.pause) { der = 0; return; } const dt = der ? Math.min(0.05, (t - der) / 1000) : 0.016; der = t; dessiner(dt); tInfos += dt; if (tInfos > 1) { tInfos = 0; $('aide').classList.add('vu'); infos(); } }
/* toucher l'eau : des ronds, et les poissons s'enfuient */
function toucher(px, py) { if (!A) return null; const b = $('scene').getBoundingClientRect(), v = new T3.Vector3((px - b.left) / b.width * 2 - 1, 1 - (py - b.top) / b.height * 2, 0.5).unproject(cam).sub(cam.position).normalize(); let t = 0; for (let i = 0; i < 160; i++) { t += 0.05 + t * 0.03; const x = cam.position.x + v.x * t, y = cam.position.y + v.y * t, z = cam.position.z + v.z * t, n = A.niveau(x, z), f = A.fond(x, z), sous = A.sousLeau(); if (n != null && (sous ? y > n || y < f : y < n)) { return { x, z, fuite: A.toucher(x, z, 1) }; } if (t > 40) break; } return null; }
$('scene').addEventListener('pointerdown', e => { dep = [e.clientX, e.clientY, performance.now()]; }); $('scene').addEventListener('pointerup', e => { if (dep && Math.hypot(e.clientX - dep[0], e.clientY - dep[1]) < 9 && performance.now() - dep[2] < 450) toucher(e.clientX, e.clientY); dep = null; });
['debit', 'vent', 'heure', 'nuages', 'vite'].forEach(k => $(k).addEventListener('input', regler)); document.querySelectorAll('[data-sc]').forEach(b => b.addEventListener('click', () => scenario(b.dataset.sc)));
function peur() { let n = 0; if (A) { const t = ctrl.target; A.bancs.forEach(b => { const c = b.banc.mesure().centre; n += b.banc.effrayer(c[0], c[1], 1.6); }); A.toucher(t.x, t.z, 0.4); } return n; }
$('bPeur').addEventListener('click', peur);
$('bTemps').addEventListener('click', () => { E.fige = !E.fige; $('bTemps').setAttribute('aria-pressed', E.fige); $('bTemps').textContent = E.fige ? 'Relancer le temps' : 'Arrêter le temps'; });
$('bCopier').addEventListener('click', () => { const t = $('code').textContent, b = $('bCopier'), ok = () => { b.textContent = 'Code copié'; setTimeout(() => { b.textContent = 'Copier le code'; }, 1600); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, ok); else ok(); });
$('qualite').value = E.qualite; $('qualite').addEventListener('change', e => { const u = new URL(location.href); u.searchParams.set('qualite', e.target.value); if (E.sc) u.searchParams.set('sc', E.sc); location.href = u.toString(); });
new ResizeObserver(taille).observe($('scene'));
(async () => {
  try { await monter(); } catch (e) { E.erreur = String(e && e.message || e); $('etat').textContent = 'La scène 3D ne peut pas s\'ouvrir sur cet appareil (' + E.erreur + ').'; return; }
  const d = Q.get('sc') || 'bassin'; E.pause = Q.get('pause') === '1'; try { scenario(SC[d] ? d : 'bassin'); if (E.pause) dessiner(0); E.pret = true; } catch (e) { E.erreur = String(e && e.stack || e); console.error(e); return; } requestAnimationFrame(boucle);
})();
/* le Directeur d'effets et les tests pilotent le labo par ici */
window.KwEauLabo = { pret: () => E.pret, erreur: () => E.erreur, eau: () => A, scenario, regler, dessiner, toucher, peur, pause: v => { E.pause = !!v; }, figer: v => { E.fige = !!v; }, camera: () => cam, viser: (c, p) => { ctrl.target.set(...c); cam.position.set(...p); ctrl.update(); E.fleur = false; }, chaine: () => R, rendu: () => r3,
  etat: () => Object.assign({ scenario: E.sc, heure: lire('heure'), chaine: !!R, images: E.images, fige: E.fige }, A ? A.etat() : {}), scenarios: () => Object.keys(SC) };
