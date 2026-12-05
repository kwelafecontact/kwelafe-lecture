// Ma kaz, ma liberté : construis ta kaz de 1849 à aujourd'hui, en glissant les pièces, et apprends le créole.
import * as THREE from 'three';
import { creerMonde, anime, ease } from '../commun/kwelafe.js';
import { brancherLetchis } from '../commun/letchis-jeu.js';
import { ERES, MOTS, TOTAL_MOTS, NB_NIVEAUX, NB_PAR_ERE, niveauInfo, creerEtapes, melanger, rng, compterExperiences } from './donnees.js';
import { construireMaison, construireDecor, construireFamille, enseignerAtelier, fabriquerObjet, fabriquerPlante } from './monde.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PARAMS = new URLSearchParams(location.search), TEST = PARAMS.has('test');
const PETIT = Math.min(innerWidth, innerHeight) < 500 || /iPhone/.test(navigator.userAgent);
const JEU_ID = 'ma-kaz-liberte';

// ---------------------------------------------------------------- sauvegarde
const SAVE_KEY = 'maka_save_v1';
let save = { niveau: { trankil: 1, probleme: 1 }, etoiles: {}, mots: [], son: true };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) save = { ...save, ...s, niveau: { ...save.niveau, ...(s.niveau || {}) } }; } catch (e) {}
const sauver = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
if (TEST && PARAMS.has('tout')) save.niveau = { trankil: 100, probleme: 100 };

// ---------------------------------------------------------------- KwFX + letchis
const fx = window.KwFX ? KwFX.init({ theme: 'reunion', public: 'enfant', manga: 1, mode: 'probleme', support: 'web', jeu: JEU_ID, complement: true, secousses: false, bonusRares: false, collection: false, sons: false, messages: false, echelleMessages: 0.7, dprMax: window.KwPremium ? KwPremium.dpr(PETIT ? 1.5 : 2) : 2, reduireAnimations: false }) : null;
if (fx && fx.calque) fx.calque.style.zIndex = '13';
const joueFx = (n, d) => { try { if (fx) fx.joue(n, d); } catch (e) {} };
const evt = (t, d) => { try { if (fx && fx.evenement) fx.evenement(t, d || {}); } catch (e) {} };

// ---------------------------------------------------------------- sons (sans voix)
let actx = null;
const audio = () => { if (actx) return; try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} };
function bip(f, d = 0.12, type = 'sine', v = 0.12, f2, delai = 0) {
  if (!actx || !save.son) return; try {
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + delai; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) {}
}
function bruit(d = 0.2, v = 0.1, f = 1200) {
  if (!actx || !save.son) return; try {
    const n = Math.floor(actx.sampleRate * d), b = actx.createBuffer(1, n, actx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = actx.createBufferSource(), flt = actx.createBiquadFilter(), g = actx.createGain(); flt.type = 'bandpass'; flt.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(flt).connect(g).connect(actx.destination); s.start();
  } catch (e) {}
}
const sPose = () => { bip(180, 0.1, 'square', 0.12, 110); bruit(0.08, 0.2, 2600); bip(520, 0.14, 'triangle', 0.1, 780, 0.08); };
const sBon = () => { bip(660, 0.14, 'triangle', 0.13); bip(990, 0.2, 'sine', 0.09, null, 0.07); };
const sMauvais = () => bip(180, 0.25, 'sawtooth', 0.1, 90);
const sFin = () => [523, 659, 784, 1046, 1318].forEach((f, i) => bip(f, 0.24, 'triangle', 0.13, null, i * 0.09));
const sTonnerre = () => { bruit(0.9, 0.3, 160); bip(60, 0.8, 'sawtooth', 0.12, 35); };
const vibrer = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

// ---------------------------------------------------------------- le monde 3D
let portrait = false;
const baseCam = new THREE.Vector3(), cible = new THREE.Vector3(0.8, 1.7, 3.2);
const monde = creerMonde({
  soleil: { elevation: 42, azimut: 215, intensite: 2.4 }, ombre: { taille: 16 }, exposition: 1.0, bloom: { force: 0.26, seuil: 0.9 },
  brouillard: { couleur: 0xcfe6f3, pres: 45, loin: 170 },
  cadrer(cam, ratio) {
    portrait = ratio < 1.05; cam.near = 0.5;
    if (portrait) { const k = clamp(0.72 / ratio, 1, 1.65); baseCam.set(4.5 * k, 8.2 * k, 16.5 * k); cible.set(1.0, 1.4, 3.6); cam.fov = 48; }
    else { const k = ratio < 1.5 ? 1.1 : 1; baseCam.set(6.8 * k, 7.5 * k, 15 * k); cible.set(1.0, 1.6, 3.3); cam.fov = 44; }
    if (TEST && PARAMS.has('cam')) { const v = PARAMS.get('cam').split(',').map(Number); baseCam.set(v[0], v[1], v[2]); cible.set(v[3], v[4], v[5]); }
    const ring = clamp(Math.min(window.innerWidth, window.innerHeight) * 0.12, 40, 66); document.documentElement.style.setProperty('--ring', ring + 'px');
    cam.updateProjectionMatrix(); cam.position.copy(baseCam); cam.lookAt(cible);
  },
});
const { scene, camera, soleil } = monde;
monde.redimensionner && monde.redimensionner();
const decor = construireDecor(monde);
const atelier = enseignerAtelier();
let maison = null, ghosts = [], famille = null, etabli = null, objetsVol = [], plantes = [];
const matGhost = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });

function reglerAmbiance(era, tempete = 0) {
  const c = new THREE.Color(era.brume).lerp(new THREE.Color(0x556070), tempete);
  scene.fog.color.copy(c); scene.fog.near = 45 - tempete * 20; scene.fog.far = 170 - tempete * 80;
  const s = era.soleil, el = THREE.MathUtils.degToRad(s.elevation), az = THREE.MathUtils.degToRad(s.azimut);
  soleil.position.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(60);
  soleil.color.set(s.couleur); soleil.intensity = s.intensite * (1 - 0.65 * tempete);
}
function construireScene(ei) {
  if (maison) { scene.remove(maison.groupe); }
  if (famille) scene.remove(famille.groupe);
  if (etabli) { scene.remove(etabli); etabli = null; }
  ghosts = []; objetsVol.forEach(o => scene.remove(o)); objetsVol = [];
  plantes.forEach(p => scene.remove(p)); plantes = []; decor.plots.forEach(p => p.plante = null);
  maison = construireMaison(ei); scene.add(maison.groupe);
  famille = construireFamille(ERES[ei].famille); scene.add(famille.groupe);
  reglerAmbiance(ERES[ei]);
  // établi de l'atelier (visible seulement quand on fabrique)
  etabli = new THREE.Group();
  const bois = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.85 });
  const tab = new THREE.Mesh(new THREE.BoxGeometry(2, 0.12, 1.1), bois); tab.position.y = 0.78; etabli.add(tab);
  for (const [x, z] of [[-0.85, -0.45], [0.85, -0.45], [-0.85, 0.45], [0.85, 0.45]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.1), bois); p.position.set(x, 0.39, z); etabli.add(p); }
  etabli.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  etabli.position.set(-5.1, 0, 0.4); etabli.visible = false; scene.add(etabli);
}
function masquerPartie(slot) {
  const p = maison.parties[slot]; if (!p) return;
  p.visible = false;
  const gh = p.clone(true); gh.visible = true; gh.traverse(o => { if (o.isMesh) { o.material = matGhost; o.castShadow = false; o.receiveShadow = false; } });
  maison.groupe.add(gh); ghosts.push({ slot, obj: gh });
}
function montrerPartie(slot, ancre) {
  const p = maison.parties[slot]; if (!p) return;
  ghosts = ghosts.filter(g => { if (g.slot === slot) { maison.groupe.remove(g.obj); return false; } return true; });
  p.visible = true; p.scale.setScalar(0.01);
  anime(0.55, k => { p.scale.setScalar(Math.max(0.01, k)); }, ease.rebond);
  const a = ancre || maison.ancres[slot]; if (a) { monde.particules.jet(a.clone(), 0xf3d9a0, { n: 26, vitesse: 3.5, haut: 1.6, gravite: 4, vie: 1, taille: 0.1, eclat: 1.2 }); monde.particules.jet(a.clone(), 0xffe27a, { n: 12, vitesse: 2.2, haut: 2.2, gravite: 1.5, vie: 1.2, taille: 0.07, eclat: 2 }); }
}

// ---------------------------------------------------------------- boucle d'ambiance
let meteo = 0, meteoCible = 0, vent = 1, eclairRestant = 0;
monde.chaque((dt, t) => {
  // caméra : léger balancement
  camera.position.set(baseCam.x + Math.sin(t * 0.18) * 0.7, baseCam.y + Math.sin(t * 0.13) * 0.18, baseCam.z + Math.cos(t * 0.15) * 0.35); camera.lookAt(cible);
  // météo
  meteo += (meteoCible - meteo) * Math.min(1, dt * 2); vent = 1 + meteo * 5;
  if (maison && Math.abs(meteo - meteoCible) > 0.002) reglerAmbiance(ERES[infoN.e], meteo);
  decor.sways.forEach((o, i) => { o.rotation.z = Math.sin(t * (1.1 + meteo * 2) + i * 1.7) * 0.012 * vent; o.rotation.x = Math.cos(t * 0.9 + i) * 0.008 * vent; });
  // oiseau paille-en-queue
  const a = t * 0.22; decor.oiseau.position.set(Math.cos(a) * 15, 11 + Math.sin(a * 2) * 1.2, Math.sin(a) * 11 - 4); decor.oiseau.rotation.y = -a + Math.PI; decor.oiseau.rotation.z = Math.sin(t * 8) * 0.06;
  decor.ailes.forEach(([w, s]) => { w.rotation.x = Math.PI / 2 + Math.sin(t * 9) * 0.7 * s * -1; });
  decor.nuages.forEach((n, i) => { n.position.x += dt * (0.5 + i * 0.1) * vent; if (n.position.x > 90) n.position.x = -90; });
  // fumée de la cuisine
  const src = maison && maison.parties.cuisine && maison.parties.cuisine.userData.fumee;
  decor.fumee.forEach(f => { f.t += dt * 0.25; if (f.t > 1) f.t = 0; f.s.visible = !!src && maison.parties.cuisine.visible; if (src) { f.s.position.set(src.x + Math.sin(f.t * 5 + vent) * 0.15 * f.t * 3 + f.t * 0.6 * vent * 0.4, src.y + f.t * 2.6, src.z); f.s.scale.setScalar(0.7 + f.t * 2.2); f.s.material.opacity = 0.42 * (1 - f.t); } });
  // pièces fantômes qui pulsent
  const pu = 0.28 + 0.2 * Math.sin(t * 4); matGhost.opacity = pu;
  // famille : petits sauts de joie
  if (famille) famille.zanfan.forEach((z, i) => { z.position.y = 0.02 + (joie > 0 ? Math.abs(Math.sin(t * 9 + i)) * 0.35 : 0); }); if (famille && joie > 0) famille.momon.position.y = 0.02 + Math.abs(Math.sin(t * 8)) * 0.25;
  if (joie > 0) joie -= dt;
  // objets iakwfx en vol
  objetsVol.forEach(o => { if (o.userData.tourne) o.rotation.y += dt * 2.4; });
  // pluie du cyclone (canvas 2D)
  dessinerPluie(dt);
  // marqueurs et jauge de temps
  placerMarqueurs(t);
  if (etat === 'jeu' && cyclone) tempsCyclone(dt);
});
let joie = 0;

// pluie 2D
const pcv = $('pluieCv'), pctx = pcv.getContext('2d'); let gouttes = [];
function dessinerPluie(dt) {
  const w = pcv.width = innerWidth, h = pcv.height = innerHeight;
  pctx.clearRect(0, 0, w, h);
  if (meteo < 0.05) { gouttes.length = 0; return; }
  const n = Math.round(160 * meteo); while (gouttes.length < n) gouttes.push({ x: Math.random() * (w + 200), y: Math.random() * h, v: 900 + Math.random() * 500 });
  gouttes.length = Math.min(gouttes.length, n); pctx.strokeStyle = 'rgba(210,225,240,' + (0.35 * meteo) + ')'; pctx.lineWidth = 1.2; pctx.beginPath();
  for (const g of gouttes) { g.y += g.v * dt; g.x -= g.v * dt * 0.4; if (g.y > h) { g.y = -20; g.x = Math.random() * (w + 200); } pctx.moveTo(g.x, g.y); pctx.lineTo(g.x + 9, g.y - 22); }
  pctx.stroke();
  if (eclairRestant > 0) { eclairRestant -= dt; $('eclair').style.opacity = eclairRestant > 0 ? 0.55 : 0; }
}

// ---------------------------------------------------------------- écrans
const ECRANS = ['menu', 'carte', 'intro', 'ecranQuiz', 'fin', 'pause', 'panCarnet', 'perdu'];
let etat = 'menu', mode = 'trankil', infoN = niveauInfo(1);
function montrer(id) {
  ECRANS.forEach(e => $(e).classList.toggle('on', e === id));
  document.body.classList.toggle('enjeu', id === null); document.body.classList.toggle('horsmenu', id !== 'menu' && id !== 'carte');
}
const cacherTout = () => { ECRANS.forEach(e => $(e).classList.remove('on')); document.body.classList.add('enjeu', 'horsmenu'); };
const motsAppris = () => new Set(save.mots).size;
const lt = brancherLetchis({ jeu: JEU_ID, THREE, camera, taille: () => ({ W: innerWidth, H: innerHeight }), boiteFin: $('fin'), avant: $('finBtns'),
  tic: n => bip(600 + n * 40, 0.05, 'triangle', 0.08), etoiles: (x, y) => joueFx('etoiles', { x, y }), son: () => bip(880, 0.15, 'triangle', 0.1) });

function menu() { etat = 'menu'; meteoCible = 0; fermerNiveau(); construireScene(0); infoN = niveauInfo(1); $('recordMenu').textContent = `Niveau ${Math.min(NB_NIVEAUX, save.niveau[mode])} sur ${NB_NIVEAUX} · ${motsAppris()} mots créoles appris sur ${TOTAL_MOTS}`; montrer('menu'); }
let eraOuverte = -1;
function ouvrirCarte() {
  etat = 'carte'; eraOuverte = -1; $('carteInfo').textContent = 'Cinq époques, vingt niveaux chacune. Termine un niveau pour ouvrir le suivant.';
  const L = $('carteListe'); L.classList.remove('cache'); $('nivListe').classList.add('cache'); L.innerHTML = '';
  ERES.forEach((e, i) => {
    const debut = i * NB_PAR_ERE + 1, ouvert = debut <= save.niveau[mode], faits = clamp(save.niveau[mode] - debut, 0, NB_PAR_ERE);
    const b = document.createElement('button'); b.className = 'chap zone-interactive' + (ouvert ? '' : ' ferme') + (faits >= NB_PAR_ERE ? ' fait' : '');
    b.innerHTML = `<b>${i + 1}. ${e.nom}</b><span>${e.dates}</span><span>${faits}/${NB_PAR_ERE} niveaux</span>`;
    b.onclick = () => { if (ouvert) ouvrirEre(i); }; L.appendChild(b);
  });
  montrer('carte');
}
function ouvrirEre(i) {
  eraOuverte = i; $('carteListe').classList.add('cache'); const L = $('nivListe'); L.classList.remove('cache'); L.innerHTML = '';
  $('carteInfo').textContent = `${i + 1}. ${ERES[i].nom} · ${ERES[i].dates}`;
  for (let k = 1; k <= NB_PAR_ERE; k++) {
    const n = i * NB_PAR_ERE + k, ouvert = n <= save.niveau[mode], et = save.etoiles[mode + n] || 0;
    const b = document.createElement('button'); b.className = 'nivBtn zone-interactive' + (ouvert ? '' : ' ferme') + (k === NB_PAR_ERE ? ' finale' : '');
    b.innerHTML = `${n}<small>${et ? '★'.repeat(et) : (ouvert ? '·' : '🔒')}</small>`; b.onclick = () => { if (ouvert) intro(n); }; L.appendChild(b);
  }
}
function intro(n) {
  etat = 'intro'; fermerNiveau(); n = clamp(n, 1, NB_NIVEAUX); infoN = niveauInfo(n); const era = infoN.era;
  construireScene(infoN.e); meteoCible = 0;
  $('introT').textContent = `Niveau ${n} · ${infoN.nom}`; $('introC').textContent = `${era.nom} (${era.dates})`;
  $('introX').textContent = infoN.consigne + (infoN.i === 1 ? ' ' + era.intro : '');
  const d = $('introDossier'); d.innerHTML = infoN.i === 1 ? '<b>Dossier iakwfx</b><br>' + era.dossier.map(x => '• ' + x).join('<br>') : ''; d.classList.toggle('cache', infoN.i !== 1);
  try { lt.mode(mode); } catch (e) {}
  montrer('intro');
  if (TEST && PARAMS.has('auto')) setTimeout(() => $('introGo').click(), 50);
}

// ---------------------------------------------------------------- un niveau : étapes, cartes, glisser-déposer
let etapes = [], iEt = 0, erreurs = 0, posees = 0, cartesEnJeu = [], cyclone = null, motsNiv = new Set(), enAttente = false, enDrag = null;
const marqueurs = [];   // { slot, el, plot }
function fermerNiveau() { cyclone = null; $('plateau').innerHTML = ''; $('marqueurs').innerHTML = ''; marqueurs.length = 0; $('invite').classList.remove('on'); $('barreTemps').classList.remove('on'); meteoCible = 0; }
function lancer() {
  audio(); etapes = creerEtapes(infoN); iEt = 0; erreurs = 0; posees = 0; motsNiv = new Set(); enAttente = false;
  construireScene(infoN.e);
  for (const e of etapes) { if ((e.kind === 'poser' || e.kind === 'fabriquer') && e.slot) masquerPartie(e.slot); }
  etat = 'jeu'; cacherTout(); majHud();
  if (infoN.type === 'cyclone') bandeau('Cyclone en route !', 1500);
  else if (infoN.type === 'inauguration') bandeau('On finit la kaz !', 1400);
  else bandeau(infoN.era.nom, 1200);
  ouvrirEtape();
}
function majHud() { $('nivT').textContent = `Niveau ${infoN.n}`; $('eraT').textContent = infoN.era.dates; }
function bandeau(txt, ms = 1200) { const b = $('bandeau'); b.textContent = txt; b.classList.add('on'); clearTimeout(bandeau.t); bandeau.t = setTimeout(() => b.classList.remove('on'), ms); }
function ouvrirEtape() {
  const e = etapes[iEt]; if (!e) return finNiveau(true);
  if (e.kind === 'quiz') return ouvrirQuiz(e);
  $('marqueurs').innerHTML = ''; marqueurs.length = 0; $('plateau').innerHTML = ''; cartesEnJeu = [];
  $('invite').classList.add('on'); $('inviteQ').textContent = e.prompt; $('inviteE').textContent = `étape ${iEt + 1}/${etapes.length}`;
  if (e.kind === 'fabriquer') { etabli.visible = true; }
  if (e.kind === 'planter') { /* marqueurs sur les carrés libres */ }
  e.cartes.forEach((c, i) => {
    const el = document.createElement('div'); el.className = 'cartej zone-interactive'; el.innerHTML = `<span class="ci">${c.ico}</span><b>${c.txt}</b>${c.sub ? `<small>${c.sub}</small>` : ''}`;
    el.dataset.i = i; el.addEventListener('pointerdown', ev => debutDrag(ev, el, c)); $('plateau').appendChild(el); cartesEnJeu.push({ c, el, fait: false });
  });
  e.cibles.forEach(s => { if (s === 'jardin') decor.plots.forEach(p => { if (!p.plante) ajouterMarqueur('jardin', p); }); else ajouterMarqueur(s); });
  if (e.kind === 'cyclone') demarrerCyclone(e);
}
function ajouterMarqueur(slot, plot) {
  const el = document.createElement('div'); el.className = 'cible' + (plot ? ' plot' : ''); el.innerHTML = '<i></i>';
  $('marqueurs').appendChild(el); marqueurs.push({ slot, el, plot, x: -999, y: -999 });
}
const v3 = new THREE.Vector3();
function placerMarqueurs(t) {
  if (!marqueurs.length) return;
  for (const m of marqueurs) {
    if (m.plot) v3.set(m.plot.x, 0.5, m.plot.z); else if (m.slot === 'etabli') v3.set(-5.1, 1.1, 0.4); else v3.copy(maison.ancres[m.slot]);
    const p = monde.versEcran(v3); m.x = p.x; m.y = p.y; m.el.style.transform = `translate(${p.x}px,${p.y}px)`;
  }
}
const rayon = () => clamp(Math.min(innerWidth, innerHeight) * 0.13, 46, 92);
function cibleSous(x, y) { let best = null, bd = rayon(); for (const m of marqueurs) { const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; best = m; } } return best; }

function debutDrag(ev, el, c) {
  if (etat !== 'jeu' || enAttente) return; const item = cartesEnJeu.find(q => q.c === c); if (!item || item.fait) return;
  ev.preventDefault(); audio();
  const fant = el.cloneNode(true); fant.classList.add('fant'); document.body.appendChild(fant); el.classList.add('leve');
  enDrag = { item, el, fant, id: ev.pointerId }; deplacerDrag(ev);
  addEventListener('pointermove', deplacerDrag, { passive: false }); addEventListener('pointerup', finDrag); addEventListener('pointercancel', finDrag);
}
function deplacerDrag(ev) {
  if (!enDrag) return; ev.preventDefault && ev.preventDefault();
  const dy = ev.pointerType === 'touch' ? -56 : -10; enDrag.fant.style.transform = `translate(${ev.clientX}px,${ev.clientY + dy}px) translate(-50%,-50%) scale(1.08)`;
  enDrag.x = ev.clientX; enDrag.y = ev.clientY + dy; const m = cibleSous(enDrag.x, enDrag.y); marqueurs.forEach(q => q.el.classList.toggle('survol', q === m));
}
function finDrag(ev) {
  if (!enDrag) return; removeEventListener('pointermove', deplacerDrag); removeEventListener('pointerup', finDrag); removeEventListener('pointercancel', finDrag);
  const d = enDrag; enDrag = null; marqueurs.forEach(q => q.el.classList.remove('survol')); d.fant.remove(); d.el.classList.remove('leve');
  const m = cibleSous(d.x ?? ev.clientX, d.y ?? ev.clientY); if (m) deposer(d.item, m);
}
function toast(txt, bon = true) { const t = $('toast'); t.textContent = txt; t.classList.toggle('mal', !bon); t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3600); }
function erreur(item, m, txt) {
  erreurs++; sMauvais(); vibrer(60); evt('erreur', { x: m.x, y: m.y }); item.el.classList.remove('rate'); void item.el.offsetWidth; item.el.classList.add('rate');
  toast(txt || 'Ce n\'est pas la bonne pièce. Essaie une autre carte.', false);
  if (cyclone) cyclone.t = Math.max(0, cyclone.t - 3);
}
function reussite(item, m) {
  posees++; item.fait = true; item.el.classList.add('pose'); sPose(); vibrer(15); evt('bonne', { x: m.x, y: m.y, combo: posees }); joueFx('etoiles', { x: m.x, y: m.y }); joie = 1.1;
}
function deposer(item, m) {
  const e = etapes[iEt], c = item.c;
  if (e.kind === 'poser') {
    if (c.dest === m.slot) { reussite(item, m); toast(c.note); montrerPartie(m.slot); terminerEtape(); } else erreur(item, m, c.note ? c.note + ' Essaie une autre carte.' : null);
  } else if (e.kind === 'mots' || e.kind === 'cyclone') {
    if (c.dest && c.dest === m.slot) {
      reussite(item, m); toast(c.mot ? `${MOTS[c.mot][0]} = ${MOTS[c.mot][1]}. ${c.note}` : c.note); if (c.mot) { motsNiv.add(c.mot); if (!save.mots.includes(c.mot)) { save.mots.push(c.mot); sauver(); } }
      m.el.classList.add('fait'); if (c.mot) m.el.innerHTML = `<i></i><em>${MOTS[c.mot][0]}</em>`;
      monde.particules.jet(maison.ancres[m.slot].clone(), 0xffd24a, { n: 18, vitesse: 3, haut: 2, gravite: 3, vie: 1, taille: 0.09, eclat: 1.6 });
      if (cartesEnJeu.filter(q => q.c.dest).every(q => q.fait)) terminerEtape();
    } else erreur(item, m, c.dest ? (e.kind === 'mots' ? 'Pas ici. Regarde bien le sens du mot et cherche une autre partie de la kaz.' : null) : c.note);
  } else if (e.kind === 'fabriquer') {
    if (c.dest === 'etabli') { reussite(item, m); monde.particules.jet(new THREE.Vector3(-5.1, 1.0, 0.4), 0xffe27a, { n: 16, vitesse: 2.6, haut: 2.4, gravite: 3, vie: 1, taille: 0.08, eclat: 2 }); if (cartesEnJeu.every(q => q.fait)) fabriquerEtPoser(e); } else erreur(item, m);
  } else if (e.kind === 'planter') {
    if (m.slot === 'jardin' && m.plot && !m.plot.plante) {
      reussite(item, m); const pl = fabriquerPlante(c.plante, 3, 3 + m.plot.i); pl.position.set(m.plot.x, 0.1, m.plot.z); pl.scale.setScalar(0.05); scene.add(pl); plantes.push(pl); m.plot.plante = pl;
      anime(1.2, k => pl.scale.setScalar(Math.max(0.05, k)), ease.rebond); monde.particules.jet(new THREE.Vector3(m.plot.x, 0.2, m.plot.z), 0x7bd45a, { n: 20, vitesse: 2.4, haut: 1.8, gravite: 2.5, vie: 1.1, taille: 0.08, eclat: 1.2 });
      toast(c.note); m.el.remove(); marqueurs.splice(marqueurs.indexOf(m), 1);
      if (cartesEnJeu.every(q => q.fait)) terminerEtape();
    } else erreur(item, m, 'Choisis un carré libre du zardin.');
  }
}
async function fabriquerEtPoser(e) {
  enAttente = true; const a = e.atelier, obj = fabriquerObjet(a.id, infoN.n); obj.position.set(-5.1, 1.0, 0.4); obj.scale.setScalar(0.01); obj.userData.tourne = true; scene.add(obj); objetsVol.push(obj);
  toast('iakwfx fabrique ' + a.nom + '…'); sFin(); joueFx('etoiles', { x: innerWidth * 0.3, y: innerHeight * 0.4 });
  await anime(0.9, k => { obj.scale.setScalar(Math.max(0.01, 1.6 * k)); obj.position.y = 1.0 + k * 1.3; }, ease.rebond);
  await anime(0.5, () => {});
  const dest = maison.ancres[e.slot].clone(), dep = obj.position.clone();
  await anime(0.8, k => { obj.position.lerpVectors(dep, dest, k); obj.position.y += Math.sin(k * Math.PI) * 1.4; obj.scale.setScalar(1.6 * (1 - k * 0.6)); }, ease.douce);
  scene.remove(obj); objetsVol = objetsVol.filter(o => o !== obj); etabli.visible = false;
  montrerPartie(e.slot); toast(a.note); enAttente = false; terminerEtape();
}
function terminerEtape() {
  enAttente = true; const e = etapes[iEt];
  setTimeout(() => { enAttente = false; if (etat !== 'jeu') return; iEt++; $('marqueurs').innerHTML = ''; marqueurs.length = 0; if (e.kind === 'cyclone') finirCyclone(); ouvrirEtape(); }, TEST ? 120 : e.kind === 'poser' ? 1500 : 1900);
}

// ---------------------------------------------------------------- cyclone
function demarrerCyclone(e) {
  meteoCible = 1; sTonnerre(); eclairRestant = 0.25;
  cyclone = { t: mode === 'probleme' ? e.temps : 9999, max: mode === 'probleme' ? e.temps : 9999, eclair: 3 };
  if (mode === 'probleme') $('barreTemps').classList.add('on'); toast('Un cyclone approche ! Les bons gestes protègent la kaz.');
}
function tempsCyclone(dt) {
  if (enAttente) return; cyclone.t -= dt; cyclone.eclair -= dt; if (cyclone.eclair <= 0) { cyclone.eclair = 3 + Math.random() * 3; eclairRestant = 0.25; sTonnerre(); }
  if (mode === 'probleme') { $('tempsBar').style.width = Math.max(0, cyclone.t / cyclone.max * 100) + '%'; if (cyclone.t <= 0) { cyclone = null; $('barreTemps').classList.remove('on'); meteoCible = 0; etat = 'perdu'; $('perduTxt').textContent = 'Le temps est écoulé : le vent a abîmé la kaz. Réessaie, tu vas y arriver.'; montrer('perdu'); document.body.classList.remove('enjeu'); } }
}
function finirCyclone() { cyclone = null; $('barreTemps').classList.remove('on'); meteoCible = 0; bandeau('La kaz a tenu bon !', 1600); sFin(); }

// ---------------------------------------------------------------- questions d'histoire
function ouvrirQuiz(e) {
  $('invite').classList.remove('on'); $('plateau').innerHTML = ''; $('marqueurs').innerHTML = ''; marqueurs.length = 0;
  const r = rng(infoN.n * 31 + iEt), ordre = melanger(e.reponses.map((t, i) => ({ t, ok: i === e.bonne })), r);
  $('quizT').textContent = 'Dossier d\'histoire'; $('quizQ').textContent = e.prompt; $('quizInfo').textContent = ''; const C = $('quizC'); C.innerHTML = ''; let repondu = false;
  ordre.forEach(o => { const b = document.createElement('button'); b.className = 'rep zone-interactive'; b.textContent = o.t;
    b.onclick = () => { if (repondu && !o.ok) return; if (repondu) return; if (o.ok) { repondu = true; b.classList.add('bon'); sBon(); evt('bonne', { x: innerWidth / 2, y: innerHeight / 2 }); $('quizInfo').textContent = e.savoir; setTimeout(() => { iEt++; cacherTout(); ouvrirEtape(); }, TEST ? 120 : 2400); } else { b.classList.add('mauvais'); b.disabled = true; erreurs++; sMauvais(); $('quizInfo').textContent = 'Presque. Essaie encore.'; } };
    C.appendChild(b); });
  montrer('ecranQuiz'); document.body.classList.remove('enjeu');
}

// ---------------------------------------------------------------- fin de niveau
function finNiveau(gagne) {
  etat = 'fin'; cyclone = null; $('invite').classList.remove('on'); $('plateau').innerHTML = ''; $('marqueurs').innerHTML = ''; marqueurs.length = 0; meteoCible = 0; $('barreTemps').classList.remove('on');
  const etoiles = erreurs === 0 ? 3 : erreurs <= 2 ? 2 : 1, cle = mode + infoN.n; save.etoiles[cle] = Math.max(save.etoiles[cle] || 0, etoiles);
  save.niveau[mode] = Math.max(save.niveau[mode], Math.min(NB_NIVEAUX + 1, infoN.n + 1)); sauver();
  $('titreFin').textContent = infoN.finale ? 'Kaz inaugurée !' : 'Bravo !'; $('etoilesFin').textContent = '★'.repeat(etoiles) + '☆'.repeat(3 - etoiles);
  const era = infoN.era; let h = `<div class="fr">${infoN.finale ? 'La fèt peut commencer !' : infoN.nom}</div>`;
  const mots = [...motsNiv]; if (mots.length) h += `<div class="kr">${MOTS[mots[0]][0]}</div><div class="fr">${mots.map(m => MOTS[m][0] + ' = ' + MOTS[m][1]).join(' · ')}</div>`;
  const dernier = etapes.length ? etapes[etapes.length - 1].savoir : '';
  h += `<div class="savoir"><b>À retenir</b> ${dernier || era.dossier[(infoN.i - 1) % era.dossier.length]}</div>`; $('carteMot').innerHTML = h;
  $('suite').classList.toggle('cache', infoN.n >= NB_NIVEAUX);
  joie = 3; monde.particules.confettis(new THREE.Vector3(0, 4, 2), infoN.finale ? 160 : 60); sFin(); evt('niveau', { etoiles });
  try { if (lt.actif && lt.actif()) lt.envoyerPartie({ score: etoiles * 300 + posees * 40, coupes: posees, precieux: etoiles === 3 ? 1 : 0, multi: Math.max(1, posees) }); } catch (e) {}
  setTimeout(() => { if (etat === 'fin') { montrer('fin'); document.body.classList.remove('enjeu'); } }, 1300);
  if (infoN.finale && infoN.e === ERES.length - 1) setTimeout(() => toast('Tu as traversé deux siècles de kaz. Bravo !'), 1500);
}

// ---------------------------------------------------------------- carnet et boutons
function ouvrirCarnet() {
  $('carnetInfo').textContent = `${motsAppris()} mots appris sur ${TOTAL_MOTS}`; const L = $('carnetListe'); L.innerHTML = ''; const vus = new Set(save.mots);
  ERES.forEach(e => { const h = document.createElement('h3'); h.textContent = `${e.nom} (${e.dates})`; L.appendChild(h); e.mots.forEach(id => { const s = document.createElement('span'); const ok = vus.has(id); s.className = 'mot' + (ok ? '' : ' vide'); s.innerHTML = ok ? `<b>${MOTS[id][0]}</b> ${MOTS[id][1]}` : '???'; L.appendChild(s); }); });
  montrer('panCarnet');
}
const lancerMode = m => { audio(); mode = m; try { lt.mode(m); } catch (e) {} intro(Math.min(NB_NIVEAUX, save.niveau[m])); };
$('jouerZen').onclick = () => lancerMode('trankil'); $('jouer').onclick = () => lancerMode('probleme');
$('ouvrirCarte').onclick = () => { audio(); ouvrirCarte(); }; $('ouvrirCarnet').onclick = () => { audio(); ouvrirCarnet(); }; $('fermerCarnet').onclick = () => menu();
$('carteRetour').onclick = () => { if (eraOuverte >= 0) ouvrirCarte(); else menu(); };
$('introRetour').onclick = () => ouvrirCarte(); $('introGo').onclick = () => lancer();
$('quizQuitter').onclick = () => { fermerNiveau(); ouvrirCarte(); };
$('carteFin').onclick = () => ouvrirCarte(); $('menuFin').onclick = () => menu(); $('pauseMenu').onclick = () => { fermerNiveau(); ouvrirCarte(); };
$('rejouer').onclick = () => intro(infoN.n); $('suite').onclick = () => { if (infoN.n < NB_NIVEAUX) intro(infoN.n + 1); else menu(); };
$('perduRejouer').onclick = () => intro(infoN.n); $('perduCarte').onclick = () => { fermerNiveau(); ouvrirCarte(); };
$('btnPause').onclick = () => { if (etat !== 'jeu') return; etat = 'pause'; montrer('pause'); document.body.classList.remove('enjeu'); };
$('reprendre').onclick = () => { etat = 'jeu'; cacherTout(); };
$('btnSon').onclick = () => { save.son = !save.son; sauver(); majSon(); }; const majSon = () => { $('btnSon').textContent = save.son ? '🔊' : '🔇'; $('btnSon').setAttribute('aria-pressed', String(!save.son)); }; majSon();
$('retour').onclick = () => { try { history.length > 1 ? history.back() : (location.href = '../../'); } catch (e) { location.href = '../../'; } };
document.querySelectorAll('.zone-interactive').forEach(el => el.addEventListener('touchend', ev => { if (el.classList.contains('cartej')) return; ev.preventDefault(); ev.stopPropagation(); if (el.click) el.click(); }, { passive: false }));
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------------------------------------------------------------- fiche iakwfx
window.__niveaux = NB_NIVEAUX; window.__experiences = compterExperiences();
const FICHE = { theme: 'reunion', public: 'tous', niveauxCrees: NB_NIVEAUX, experiencesCreees: window.__experiences, integreKwFX: true, voix: false, boutonSilence: true, pression: false, serieVisible: true, ambianceCoherente: true, creoleVerifie: true, signature: 'Ma kaz, ma liberté : construis ta kaz de 1849 à aujourd\'hui, apprends le créole et l\'histoire de La Réunion.', niveaux: NB_NIVEAUX };
try { if (fx && fx.iakwfx) fx.iakwfx({ jeu: JEU_ID, renderer: monde.renderer, def: FICHE }); } catch (e) {}
{ let essais = 0; const t = setInterval(() => { essais++; try { if (window.kwoeuvre && window.kwoeuvre.fiche) { window.kwoeuvre.fiche(FICHE); clearInterval(t); } } catch (e) {} if (essais > 60) clearInterval(t); }, 500); }

// ---------------------------------------------------------------- aide aux tests (captures d'écran)
if (TEST) {
  window.__maka = {
    info: () => ({ etat, iEt, nb: etapes.length, erreurs, type: infoN.type }),
    resoudre: () => { const e = etapes[iEt]; if (!e || etat !== 'jeu') return false;
      if (e.kind === 'quiz') { document.querySelectorAll('#quizC .rep')[0] && [...document.querySelectorAll('#quizC .rep')].find(b => b.textContent === e.reponses[e.bonne]).click(); return true; }
      for (const q of cartesEnJeu) { if (q.fait || !q.c.dest) continue; const m = e.kind === 'planter' ? marqueurs.find(x => x.plot && !x.plot.plante) : marqueurs.find(x => x.slot === q.c.dest || (e.kind === 'fabriquer' && x.slot === 'etabli')); if (m) { deposer(q, m); if (e.kind === 'mots' || e.kind === 'cyclone' || e.kind === 'planter' || e.kind === 'fabriquer') continue; return true; } }
      return true; },
    monde,
  };
}

// ---------------------------------------------------------------- démarrage
construireScene(0); reglerAmbiance(ERES[0]); majSon();
$('charge').classList.add('vide');
if (TEST && PARAMS.has('niv')) { audio(); mode = PARAMS.get('mode') === 'probleme' ? 'probleme' : 'trankil'; intro(+PARAMS.get('niv')); } else menu();
