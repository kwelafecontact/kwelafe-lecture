// Le trésor de La Buse : le jeu (détecteur chaud/froid, creusage, marée, crabes, boss, parchemin).
import * as THREE from 'three';
import { creerLetchiPrecieux, environnementBijoutier, briserLetchi, cadencePrecieux } from '../commun/letchi-precieux.js';
import { brancherLetchis } from '../commun/letchis-jeu.js';
import { rng, FAITS, CHAPITRES, BUTIN, PAGES_BUTIN, PARCHEMINS, FAVEURS, OUTILS, TWIST_NOM, TWIST_AIDE, TWIST_ICONE, BOSS, QUIZ, paramsNiveau, compterExperiences } from './donnees.js';
import { creerRelief, creerSol, creerVegetation, creerParticules, texDoux, texTrou, texAnneau, creerHeros, creerCrabe, creerFantome, creerPerroquet, creerObjet, creerMarque, ENFANTS } from './monde.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const PARAMS = new URLSearchParams(location.search), TEST = PARAMS.has('test');
const PETIT = Math.min(innerWidth, innerHeight) < 500 || /iPhone/.test(navigator.userAgent);
const JEU_ID = 'tresor-de-la-buse';

// ================================================================ sauvegarde
const SAVE_KEY = 'tb_save_v1';
let save = { niveau: { trankil: 1, probleme: 1 }, etoiles: {}, doublons: 0, outils: { pelle: 0, boussole: 0, bottes: 0, lanterne: 0 }, faits: [], butin: [], parchemins: [], quiz: [], enfant: 'maeva', son: 70, coffres: 0 };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) save = { ...save, ...s, niveau: { ...save.niveau, ...(s.niveau || {}) }, outils: { ...save.outils, ...(s.outils || {}) } }; } catch (e) {}
const sauver = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

// ================================================================ rendu
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: !PETIT, alpha: false, preserveDrawingBuffer: TEST });
renderer.setPixelRatio(window.KwPremium ? KwPremium.dpr(Math.min(devicePixelRatio, PETIT ? 1.75 : 2)) : Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, 1, 0.5, 400);
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x8a7a5a, 1.1); scene.add(hemi);
const soleil = new THREE.DirectionalLight(0xfff0d0, 2.2); soleil.position.set(-6, 10, 5); scene.add(soleil);
const lanterne = new THREE.PointLight(0xffb060, 0, 9, 1.6); scene.add(lanterne);
scene.fog = new THREE.FogExp2(0xcfe6ee, 0.0062);
const envBij = environnementBijoutier(THREE, renderer);
const fx = window.KwFX ? KwFX.init({ theme: 'reunion', public: 'enfant', manga: 1, mode: 'probleme', support: 'web', jeu: JEU_ID, complement: true, secousses: false, bonusRares: false, collection: false, sons: false, messages: false, echelleMessages: 0.7, dprMax: window.KwPremium ? KwPremium.dpr(PETIT ? 1.5 : 2) : 2, reduireAnimations: window.KwPremium ? !KwPremium.animations() : false }) : null;
if (fx && fx.calque) fx.calque.style.zIndex = '11';
const joueFx = (n, d) => { try { if (fx) fx.joue(n, d); } catch (e) {} };
const evt = (t, d) => { try { if (fx && fx.evenement) fx.evenement(t, d || {}); } catch (e) {} };

// fond de ciel dégradé (fixe à l'écran) + soleil + grande montagne au loin
const cvCiel = document.createElement('canvas'); cvCiel.width = 4; cvCiel.height = 256; const xCiel = cvCiel.getContext('2d');
const texCiel = new THREE.CanvasTexture(cvCiel); texCiel.colorSpace = THREE.SRGBColorSpace; scene.background = texCiel;
const montagne = (() => { const g = new THREE.ConeGeometry(70, 46, 24, 1, true), p = g.attributes.position, r = rng(5); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 22) p.setY(i, y + (r() - 0.5) * 3); } g.scale(1.6, 1, 0.6); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#4c7f7a', fog: true })); m.position.set(-60, 11, -170); scene.add(m); const m2 = new THREE.Mesh(new THREE.ConeGeometry(50, 26, 20, 1, true).scale(1.8, 1, 0.5), new THREE.MeshBasicMaterial({ color: '#5d8f86', fog: true })); m2.position.set(40, 4, -150); scene.add(m2); return [m, m2]; })();
const texGlow = texDoux('255,240,190');
const solSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false })); solSprite.scale.set(46, 46, 1); solSprite.position.set(30, 38, -120); solSprite.renderOrder = -1; scene.add(solSprite);

// ================================================================ heure du jour
const C3 = h => new THREE.Color(h);
const PAL = [
  [6, { top: '#27406e', hor: '#f2b384', fog: '#e8b898', sun: '#ffb070', amb: '#8a7a9a', k: 1.4 }],
  [9, { top: '#2a7ad0', hor: '#d3eef0', fog: '#cfe6ee', sun: '#fff2d6', amb: '#a8bccf', k: 2.4 }],
  [12.5, { top: '#1f6fd0', hor: '#c4e8f6', fog: '#d6eef2', sun: '#fffbea', amb: '#b3c8d8', k: 2.6 }],
  [16.5, { top: '#2468c8', hor: '#cfe8ef', fog: '#d8e8e6', sun: '#ffe9c0', amb: '#b0bfc6', k: 2.3 }],
  [18, { top: '#2f5fb8', hor: '#ffc27a', fog: '#f0c8a0', sun: '#ffa85a', amb: '#a08a8a', k: 1.9 }],
  [19.5, { top: '#2a2f6e', hor: '#e0705a', fog: '#c0786a', sun: '#ff8a50', amb: '#7a6a8a', k: 1.1 }],
  [21.5, { top: '#060d28', hor: '#14295c', fog: '#0e1a3c', sun: '#5a78c0', amb: '#26386a', k: 0.35 }],
];
function palette(h) {
  let i = 0; while (i < PAL.length - 1 && PAL[i + 1][0] <= h) i++; const a = PAL[i], b = PAL[Math.min(PAL.length - 1, i + 1)], t = a === b ? 0 : clamp((h - a[0]) / (b[0] - a[0]), 0, 1), o = {};
  for (const k of ['top', 'hor', 'fog', 'sun', 'amb']) o[k] = C3(a[1][k]).lerp(C3(b[1][k]), t); o.k = lerp(a[1].k, b[1].k, t); o.nuit = clamp((h - 19.5) / 2, 0, 1); return o;
}

// ================================================================ son
let actx = null, master = null, volume = save.son / 100, coupe = false, ambS = null, ambG = null; const tampons = {};
const URL_SONS = { bonne: '../commun/kwfx-sons/bonne.mp3', bonus: '../commun/kwfx-sons/bonus.mp3', niveau: '../commun/kwfx-sons/niveau.mp3', victoire: '../commun/kwfx-sons/victoire.mp3', defaite: '../commun/kwfx-sons/defaite.mp3', clic: '../commun/kwfx-sons/clic.mp3', eclat: '../commun/kwfx-sons/eclat.mp3', erreur: '../commun/kwfx-sons/erreur.mp3', pepite: '../commun/kwfx-sons/pepite.mp3', pieces: '../commun/kwfx-sons/pei/pieces.mp3', lagon: '../commun/kwfx-sons/pei/lagon.mp3', oiseau: '../commun/kwfx-sons/oiseau.mp3', objectif: '../commun/kwfx-sons/objectif.mp3', vent: '../commun/kwfx-sons/vent.mp3', absorbe: './sons/absorbe.mp3', aspire: './sons/aspire.mp3', diamant: './sons/diamant.mp3', explosion: './sons/explosion.mp3', plouf: './sons/plouf.mp3', pluie: './sons/pluie.mp3', tink: './sons/tink.mp3', tonnerre: './sons/tonnerre2.mp3', ventfort: './sons/ventfort.mp3' };
function audio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = actx.createGain(); master.gain.value = coupe ? 0 : volume; master.connect(actx.destination);
  for (const [k, u] of Object.entries(URL_SONS)) fetch(u).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => actx.decodeAudioData(b)).then(d => { tampons[k] = d; if (k === 'lagon') ambiance(); }).catch(() => {});
}
function sfx(nom, vol = 1, rate = 1) { if (!actx || coupe || !tampons[nom]) return null; const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = tampons[nom]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(master); s.start(); return s; }
function ambiance() { if (!actx || !tampons.lagon || ambS) return; ambS = actx.createBufferSource(); ambG = actx.createGain(); ambS.buffer = tampons.lagon; ambS.loop = true; ambG.gain.value = 0.3; ambS.connect(ambG); ambG.connect(master); ambS.start(); }
function bip(freq, dur = 0.12, vol = 0.12, type = 'sine') { if (!actx || coupe) return; const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime; o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02); }
const vibrer = ms => { try { KwPremium.vibrer(ms); } catch (e) {} };

// ================================================================ état
let etat = 'menu', mode = 'probleme', niveau = 1, L = null, relief = null, sol = null, vege = null, parts = null, obstacles = [];
let tJeu = 0, coeurs = 3, doublonsNiv = 0, scoreNiv = 0, trouvesNiv = 0, degatsNiv = 0, trousNiv = 0, precieuxNiv = 0, aCle = false, bossProchain = 1, nbMessagesVide = 0, fini = false;
let faveurs = new Set(), bouclier = false, lumiere = 0;
let coquilles = [], cibles = [], trous = [], objets = [], crabes = [], fantome = null, perroquet = null, boss = null, marques = [], coffreOuvert = null, brisures = [], precieuxEnVol = [];
const joueur = { x: 0, z: 0, y: 0, vx: 0, vz: 0, dir: 0, marche: 0, creuse: 0, immobile: 0, hero: null, ombre: null };
const lt = brancherLetchis({ jeu: JEU_ID, THREE, camera, taille: () => ({ W: innerWidth, H: innerHeight }), boiteFin: document.querySelector('#fin'), avant: document.querySelector('#fin .modes'),
  tic: (n, total) => sfx('tink', 0.3, 0.9 + 0.9 * n / (total || 1)), etoiles: (x, y) => joueFx('etoiles', { x, y }), son: n => sfx(n, n === 'absorbe' ? 1 : 0.85, 1) });
const outil = id => save.outils[id] || 0;
const modeFacile = () => mode === 'trankil';

// ================================================================ interface : petits utilitaires
function bandeau(txt, d = 2) { const e = $('bandeau'); e.textContent = txt; e.classList.add('on'); clearTimeout(bandeau.t); bandeau.t = setTimeout(() => e.classList.remove('on'), d * 1000); }
function carte(titre, txt, d = 6) { const e = $('carte'); $('carteT').textContent = titre; $('carteX').textContent = txt; e.classList.add('on'); clearTimeout(carte.t); carte.t = setTimeout(() => e.classList.remove('on'), d * 1000); }
function popup(txt, x, y, coul = '#ffe9a0', ms = 1100) { const e = document.createElement('div'); e.className = 'popup'; e.textContent = txt; e.style.cssText = `left:${x}px;top:${y}px;color:${coul};transition:transform ${ms}ms ease-out,opacity ${ms}ms ease-in`; document.body.appendChild(e); requestAnimationFrame(() => { e.style.transform = 'translate(-50%,-190%)'; e.style.opacity = '0'; }); setTimeout(() => e.remove(), ms + 60); }
const ecran = v => { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; };
const terrain = (x, z) => relief ? relief.H(x, z) : 0;
const niveauMer = () => sol ? sol.U.uTide.value : 0;
function ouvrir(id) { $(id).classList.add('on'); } function fermer(id) { $(id).classList.remove('on'); }
function toutFermer() { document.querySelectorAll('.panneau.on').forEach(p => p.classList.remove('on')); }

// ================================================================ niveau : construction
function nettoyerNiveau() {
  for (const t of [...trous, ...objets, ...crabes, ...marques]) { if (t.mesh) scene.remove(t.mesh); }
  for (const c of cibles) { if (c.mesh) scene.remove(c.mesh); }
  for (const q of coquilles) scene.remove(q.mesh); coquilles = [];
  trous = []; objets = []; crabes = []; marques = []; cibles = []; brisures = []; precieuxEnVol.forEach(q => { scene.remove(q.lp.objet); q.lp.liberer && q.lp.liberer(); }); precieuxEnVol = [];
  if (fantome) { scene.remove(fantome.mesh); fantome = null; } if (perroquet) { scene.remove(perroquet.mesh); perroquet = null; } if (boss) { scene.remove(boss.mesh); boss = null; }
  if (coffreOuvert) { scene.remove(coffreOuvert); coffreOuvert = null; }
  if (sol) sol.liberer(); if (vege) vege.liberer(); if (parts) parts.liberer(); sol = vege = parts = null; obstacles = [];
}
function construireNiveau(n) {
  nettoyerNiveau(); L = paramsNiveau(n, mode); niveau = n; relief = creerRelief(L); obstacles = [];
  sol = creerSol(L, relief, scene); vege = creerVegetation(L, relief, scene, obstacles); parts = creerParticules(scene, PETIT ? 500 : 800);
  const enf = ENFANTS.find(e => e.id === save.enfant) || ENFANTS[0];
  if (joueur.hero) scene.remove(joueur.hero); joueur.hero = creerHeros(enf); joueur.hero.scale.setScalar(1.35); scene.add(joueur.hero);
  if (!joueur.ombre) { joueur.ombre = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texDoux('0,0,0'), transparent: true, opacity: 0.55, depthWrite: false })); joueur.ombre.renderOrder = 1; }
  scene.add(joueur.ombre);
  if (!joueur.anneau) { joueur.anneau = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texAnneau(), transparent: true, depthWrite: false, depthTest: false })); joueur.anneau.renderOrder = 4; } scene.add(joueur.anneau);
  joueur.x = 0; joueur.z = relief.zs(0) + 6.5; joueur.vx = joueur.vz = 0; joueur.immobile = 0; joueur.creuse = 0;
  tJeu = 0; coeurs = L.coeurs; doublonsNiv = 0; scoreNiv = 0; trouvesNiv = 0; degatsNiv = 0; trousNiv = 0; precieuxNiv = 0; aCle = false; bossProchain = 1; fini = false; nbMessagesVide = 0; bouclier = false; lumiere = 0;
  placerCibles();
  const pal = palette(L.heure); appliquerPalette(pal, true);
}
function placerCibles() {
  const r = rng(L.graine + 99), { H, zs, hw } = relief, deb = { x: joueur.x, z: joueur.z };
  const libre = (x, z, d = 1.8) => { for (const o of obstacles) if (Math.hypot(o.x - x, o.z - z) < o.r + 0.9) return false; for (const c of cibles) if (Math.hypot(c.x - x, c.z - z) < d) return false; return Math.hypot(x - deb.x, z - deb.z) > 3 && Math.abs(x) < hw - 1.6; };
  const chercher = (hmin, hmax, dmin = 0, dmax = 99, essais = 400) => { for (let i = 0; i < essais; i++) { const x = (r() * 2 - 1) * (hw - 2), z = zs(x) + (r() * 12.5 - 1.8), h = H(x, z); if (h < hmin || h > hmax) continue; const d = Math.hypot(x - deb.x, z - deb.z); if (d < dmin || d > dmax) continue; if (!libre(x, z)) continue; return { x, z, h }; } return null; };
  const ajouter = (type, o, extra = {}) => { if (o) cibles.push({ type, x: o.x, z: o.z, fait: false, ...extra }); return o; };
  const maree = L.twists.includes('maree') || L.twists.includes('rapide');
  if (L.boite) {
    for (let k = 1; k <= 3; k++) { const o = chercher(0.28, 1.1, 4, 14 + L.n / 20); if (o) { const m = creerMarque(k); m.position.set(o.x, o.h + 0.03, o.z); scene.add(m); const c = { type: 'marque', num: k, x: o.x, z: o.z, fait: false, mesh: m }; cibles.push(c); marques.push(c); } }
  } else {
    const tidal = maree && r() < 0.4; const o = chercher(tidal ? 0.02 : 0.3, tidal ? 0.3 : 1.15, 5, 8 + L.n / 9 + 4); ajouter('coffre', o || chercher(0.25, 1.2, 4, 40), { reel: true, k: 1.6 });
    if (L.double) ajouter('coffre', chercher(0.3, 1.1, 5, 30), { reel: false, k: 1.0 });
    if (L.mirage) for (let k = 0; k < 2; k++) ajouter('coffre', chercher(0.3, 1.1, 5, 30), { reel: false, k: 1.0 });
    if (L.cle) ajouter('cle', chercher(0.3, 1.1, 3, 24), { k: 1.2 });
  }
  for (let k = 0; k < L.pieces; k++) ajouter(r() < 0.7 ? 'or' : 'argent', chercher(0.05, 1.3), { k: 0.9 });
  for (let k = 0; k < L.bijoux; k++) ajouter('gemme', chercher(0.2, 1.3), { k: 1.1, couleur: pick(['#4ac8ff', '#ff4a6a', '#5aff9a', '#d27aff']) });
  if (L.n >= 7) for (let k = 0; k < L.ferraille; k++) ajouter('ferraille', chercher(0.05, 1.3), { k: 0.8 });
  for (let k = 0; k < L.boulets; k++) ajouter('boulet', chercher(0.3, 1.3), { k: 0.8 });
  if (!L.boite && L.n % 4 === 3) ajouter('parchemin', chercher(0.3, 1.2, 3, 28), { k: 1.1 });
  if (L.precieux) ajouter('precieux', chercher(0.3, 1.2, 4, 28), { k: 1.2 });
  placerCoquilles();
  L.compteBijoux = cibles.filter(c => c.type === 'gemme' || c.type === 'or' || c.type === 'argent').length;
  if (L.perroquet) { const m = creerPerroquet(); m.scale.setScalar(1.3); scene.add(m); perroquet = { mesh: m, a: 0 }; }
  const nCr = L.crabes; for (let k = 0; k < nCr; k++) nouveauCrabe();
  if (L.boite && (L.boite.id === 'crabe' || L.boite.id === 'final')) { const m = creerCrabe(2.6, true); m.position.set(0, 0, relief.zs(0) + 12); scene.add(m); boss = { mesh: m, x: 0, z: relief.zs(0) + 12, type: 'crabe', cd: 0 }; }
  if (L.boite && L.boite.id === 'fantome') nouveauFantome();
}
function placerCoquilles() {
  const r = rng(L.graine + 7), { H, zs, hw } = relief, n = 28 + Math.floor(L.n / 8);
  for (let k = 0, essais = 0; k < n && essais < 300; essais++) {
    const x = (r() * 2 - 1) * (hw - 2), z = zs(x) + r() * 11 - 1, h = H(x, z); if (h < 0.1 || h > 1.3) continue; if (obstacles.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 0.6)) continue; if (Math.hypot(x - joueur.x, z - joueur.z) < 2) continue;
    const perle = r() < 0.12, g = new THREE.Group(), type = perle ? 'perle' : (r() < 0.5 ? 'etoile' : 'coquille');
    if (type === 'etoile') { for (let a = 0; a < 5; a++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 5), new THREE.MeshStandardMaterial({ color: '#f58a3a', roughness: 0.7 })); b.rotation.z = Math.PI / 2; b.position.set(Math.cos(a * 1.2566) * 0.15, 0, Math.sin(a * 1.2566) * 0.15); b.rotation.y = -a * 1.2566; g.add(b); } }
    else if (type === 'coquille') { const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 8), new THREE.MeshStandardMaterial({ color: '#f6c6d0', roughness: 0.4 })); c.rotation.z = Math.PI / 2; c.position.y = 0.12; g.add(c); const o = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: '#fbe3e8', roughness: 0.4 })); o.position.set(-0.14, 0.12, 0); g.add(o); }
    else { const p = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshStandardMaterial({ color: '#fff7ee', roughness: 0.15, metalness: 0.3, emissive: '#aab0ff', emissiveIntensity: 0.6 })); p.position.y = 0.16; g.add(p); }
    const lueur = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: perle ? '#a8b0ff' : '#ffe9a0', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7 })); lueur.scale.set(1.3, 1.3, 1); lueur.position.y = 0.3; g.add(lueur);
    g.position.set(x, h + 0.02, z); g.rotation.y = r() * 6.28; scene.add(g); coquilles.push({ mesh: g, x, z, h, type, lueur, t: r() * 6 }); k++;
  }
}
let serieCoq = 0, dernierCoq = 0, distPiste = 7, nbPiste = 0;
function majCoquilles(dt) {
  for (let i = coquilles.length - 1; i >= 0; i--) {
    const q = coquilles[i]; q.t += dt; q.lueur.material.opacity = 0.45 + 0.3 * Math.sin(q.t * 3); q.mesh.position.y = q.h + 0.02 + Math.abs(Math.sin(q.t * 2)) * 0.05; q.mesh.rotation.y += dt * 0.6;
    if (Math.hypot(q.x - joueur.x, q.z - joueur.z) < 1.15 + (faveurs.has('aimant') ? 1.2 : 0)) {
      const v = q.type === 'perle' ? 5 : 1, p = ecranDe(q.x, 0.8, q.z); doublonsNiv += v; scoreNiv += v * 10; scene.remove(q.mesh); coquilles.splice(i, 1);
      popup(q.type === 'perle' ? 'Perle ! +5' : '+1', p.x, p.y, q.type === 'perle' ? '#d0d8ff' : '#ffe9c0', 900); sfx(q.type === 'perle' ? 'eclat' : 'tink', 0.4, q.type === 'perle' ? 1 : 1.9 + Math.random() * 0.4);
      { const nt = performance.now(); serieCoq = nt - dernierCoq < 4000 ? serieCoq + 1 : 1; dernierCoq = nt; if (serieCoq >= 3) { evt('combo', { n: serieCoq, x: p.x, y: p.y }); if (serieCoq % 3 === 0) popup('Série x' + serieCoq, p.x, p.y - 26, '#ffe23a', 1000); } }
      evt(q.type === 'perle' ? 'bonne' : 'pepite', { x: p.x, y: p.y, points: v * 10 }); joueFx(q.type === 'perle' ? 'confettis' : 'bullesEau', { x: p.x, y: p.y, intensite: 0.5 });
      parts.gerbe(q.x, q.h + 0.4, q.z, 8, { c: q.type === 'perle' ? ['#cfd6ff', '#fff'] : ['#ffe9a0', '#fff'], v: 1.3, haut: 2.2, vie: 0.5, g: 3 }); majHud();
    }
  }
}
function nouveauCrabe() { const m = creerCrabe(1); const x = rnd(-relief.hw + 2, relief.hw - 2), z = relief.zs(x) + rnd(0.5, 3); scene.add(m); crabes.push({ mesh: m, x, z, cible: null, porte: null, etat: 'rode', t: rnd(0, 3), dx: 0, dz: 0, vit: 1.6 + L.n / 80 }); }
function nouveauFantome() { if (modeFacile()) return; const m = creerFantome(); m.scale.setScalar(1.2); scene.add(m); const a = rnd(0, 6.28); fantome = { mesh: m, x: joueur.x + Math.cos(a) * 8, z: joueur.z + Math.sin(a) * 8, t: 0, repos: 0 }; }

function appliquerPalette(p, force) {
  hemi.color.copy(p.top).lerp(C3('#ffffff'), 0.4); hemi.groundColor.copy(p.fog).multiplyScalar(0.55); hemi.intensity = 0.55 + 0.6 * (1 - p.nuit);
  soleil.color.copy(p.sun); soleil.intensity = p.k * (1 - 0.35 * (L && L.pluie ? 1 : 0));
  scene.fog.color.copy(p.fog); const br = L && L.brume ? 0.04 : L && L.pluie ? 0.014 : 0.0062; scene.fog.density = br;
  cvCiel.height = 256; const g = xCiel.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#' + p.top.getHexString()); g.addColorStop(0.55, '#' + p.hor.getHexString()); g.addColorStop(1, '#' + p.fog.getHexString()); xCiel.fillStyle = g; xCiel.fillRect(0, 0, 4, 256); texCiel.needsUpdate = true;
  solSprite.material.opacity = 1 - p.nuit; solSprite.material.color.copy(p.sun); montagne.forEach(m => m.material.color.copy(C3('#4c7f7a')).lerp(p.fog, 0.35 + 0.5 * p.nuit).multiplyScalar(1 - 0.5 * p.nuit));
  if (sol) { const U = sol.U; U.uFogCol.value.copy(p.fog); U.uFogDen.value = scene.fog.density; U.uSunCol.value.copy(p.sun).multiplyScalar(p.k * 0.42); U.uAmb.value.copy(p.amb).multiplyScalar(0.62 + 0.2 * (1 - p.nuit)); U.uSunDir.value.copy(soleil.position).normalize(); U.uNuit.value = p.nuit; U.uCiel.value.copy(p.hor); U.uPluie.value = L && L.pluie ? 1 : 0; }
  if (L) L._pal = p;
}

// ================================================================ entrée : glisser pour avancer
const entree = { actif: false, id: null, x0: 0, y0: 0, dx: 0, dy: 0, clavier: { x: 0, y: 0 } };
const cv = $('gl'), joyBase = $('joyBase'), joyBouton = $('joyBouton');
function pDown(e) { if (etat !== 'jeu') return; audio(); joueFx(pick(['etoiles', 'etincelles', 'eclat', 'anneau', 'poussiereOr', 'bulles']), { x: e.clientX, y: e.clientY, petit: true, intensite: 0.45 }); entree.actif = true; entree.id = e.pointerId; entree.x0 = e.clientX; entree.y0 = e.clientY; entree.dx = entree.dy = 0; joyBase.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; joyBouton.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; try { cv.setPointerCapture(e.pointerId); } catch (x) {} }
function pMove(e) { if (!entree.actif || e.pointerId !== entree.id) return; let dx = e.clientX - entree.x0, dy = e.clientY - entree.y0; const m = Math.hypot(dx, dy), R = 56; if (m > R) { dx = dx / m * R; dy = dy / m * R; } entree.dx = dx / R; entree.dy = dy / R; joyBouton.style.left = (entree.x0 + dx) + 'px'; joyBouton.style.top = (entree.y0 + dy) + 'px'; }
function pUp(e) { if (e.pointerId !== entree.id) return; entree.actif = false; entree.dx = entree.dy = 0; joyBase.style.display = 'none'; joyBouton.style.display = 'none'; }
cv.addEventListener('pointerdown', pDown); cv.addEventListener('pointermove', pMove); cv.addEventListener('pointerup', pUp); cv.addEventListener('pointercancel', pUp);
const TOUCHES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1], q: [-1, 0], z: [0, -1] }, pressees = new Set();
addEventListener('keydown', e => { if (TOUCHES[e.key]) { pressees.add(e.key); e.preventDefault(); } }); addEventListener('keyup', e => pressees.delete(e.key));
function vecteurEntree() { let x = entree.dx, y = entree.dy; for (const k of pressees) { x += TOUCHES[k][0]; y += TOUCHES[k][1]; } const m = Math.hypot(x, y); return m > 1 ? [x / m, y / m] : [x, y]; }

// ================================================================ détecteur chaud / froid
let signal = { s: 0, type: null, cible: null }, pulsePhase = 0;
function porteeBase() { let p = L.portee + outil('boussole') * 1.2 + (faveurs.has('coquille') ? 3.5 : 0); if (L.pluie) p *= 0.85; if (L.brume) p *= 0.9; return p; }
function calculerSignal() {
  const por = porteeBase(); let meil = { s: 0, type: null, cible: null };
  for (const c of cibles) { if (c.fait) continue; if (L.boite && c.type === 'marque' && c.num !== bossProchain) continue; const d = Math.hypot(c.x - joueur.x, c.z - joueur.z); const s = clamp(1 - d / (por * (c.k || 1)), 0, 1); if (s > meil.s) meil = { s, type: c.type, cible: c, d }; }
  if (L.pluie && meil.s > 0) meil.s = clamp(meil.s + (Math.sin(tJeu * 7.3) * 0.06), 0, 1);
  signal = meil;
}
const COUL_FROID = C3('#4aa8ff'), COUL_TIEDE = C3('#ffe25a'), COUL_CHAUD = C3('#ff3a1e'), COUL_FER = C3('#9a8268'), COUL_BOUL = C3('#a0463a');
let palierCible = null, palierMax = 0, palierT = 0;
function majSignal(dt) {
  calculerSignal(); const s = signal.s, c = new THREE.Color();
  if (s < 0.5) c.copy(COUL_FROID).lerp(COUL_TIEDE, s / 0.5); else c.copy(COUL_TIEDE).lerp(COUL_CHAUD, (s - 0.5) / 0.5);
  if (signal.type === 'ferraille') c.copy(COUL_FER); else if (signal.type === 'boulet' && L.twists.includes('boulets')) c.copy(COUL_BOUL);
  const f = 0.9 + 5.2 * s; if (s > 0.01) { const avant = pulsePhase; pulsePhase += dt * f; if (Math.floor(pulsePhase) > Math.floor(avant)) bip(260 + 720 * s, 0.1, 0.05 + 0.07 * s, signal.type === 'ferraille' ? 'square' : 'sine'); } else pulsePhase += dt * 0.5;
  const ph = pulsePhase % 1; joueur.anneau.visible = true; joueur.anneau.material.color.copy(c); joueur.anneau.material.opacity = (0.25 + 0.7 * s) * (1 - ph * 0.7);
  const rayon = (0.5 + 1.9 * ph) * (0.8 + 0.5 * s); joueur.anneau.scale.set(rayon * 2, 1, rayon * 2); joueur.anneau.position.set(joueur.x, joueur.y + 0.08, joueur.z);
  { const pal = s < 0.35 ? 0 : s < 0.65 ? 1 : s < 0.88 ? 2 : 3, nt = performance.now(); if (signal.cible !== palierCible) { palierCible = signal.cible; palierMax = pal; } else if (pal > palierMax && nt - palierT > 1200 && signal.type !== 'ferraille') { palierMax = pal; palierT = nt; const pe = ecran(new THREE.Vector3(joueur.x, joueur.y + 1.6, joueur.z)); evt('bonne', { x: pe.x, y: pe.y }); popup(pal === 3 ? 'Brûlant !' : pal === 2 ? 'Plus chaud !' : 'Ça chauffe !', pe.x, pe.y - 20, pal === 3 ? '#ff7a4a' : '#ffd070', 1000); joueFx(pal === 3 ? 'feu' : 'etincellesChaudes', { x: pe.x, y: pe.y, intensite: 0.5 }); } else if (pal < palierMax - 1) palierMax = pal; }
  const el = $('thermoBar'); el.style.width = Math.round(s * 100) + '%'; el.style.background = '#' + c.getHexString();
  const lbl = $('thermoTxt'); lbl.textContent = s < 0.05 ? '❄️ Froid' : s < 0.35 ? '🌊 Frais' : s < 0.65 ? '☀️ Tiède' : s < 0.88 ? '🔥 Chaud' : '🌋 Brûlant !';
  joueur.hero.userData.coquille.material.emissiveIntensity = 0.4 + 2.6 * s;
}

// ================================================================ creuser
function dureeCreuser() { return 1.05 * Math.pow(0.9, outil('pelle')) * (faveurs.has('pelle') ? 0.55 : 1) * (modeFacile() ? 0.9 : 1); }
const jaugeEl = $('jauge');
function majCreuser(dt, bouge) {
  const dejaTrou = trous.some(t => Math.hypot(t.x - joueur.x, t.z - joueur.z) < 0.85);
  const eau = niveauMer() - terrain(joueur.x, joueur.z) > 0.12;
  if (bouge || fini || eau) { joueur.immobile = 0; joueur.creuse = Math.max(0, joueur.creuse - dt * 3); } else joueur.immobile += dt;
  const peut = !bouge && !fini && !dejaTrou && !eau && joueur.immobile > 0.28 && etat === 'jeu';
  if (peut) { joueur.creuse += dt / dureeCreuser(); if (Math.random() < dt * 14) parts.emettre({ x: joueur.x + rnd(-0.3, 0.3), y: joueur.y + 0.1, z: joueur.z + rnd(-0.3, 0.3), vx: rnd(-1, 1), vy: rnd(1.5, 3), vz: rnd(-1, 1), vie: 0.5, s0: 0.14, s1: 0.04, c: L.chap.sable[1] }); if (Math.random() < dt * 4) sfx('tink', 0.12, rnd(0.55, 0.75)); }
  else if (!bouge) joueur.creuse = Math.max(0, joueur.creuse - dt * 2);
  if (joueur.creuse >= 1) { joueur.creuse = 0; creuserIci(); }
  const p = ecran(new THREE.Vector3(joueur.x, joueur.y + 2.3, joueur.z)); const v = peut || joueur.creuse > 0.02;
  jaugeEl.style.display = v ? 'block' : 'none'; jaugeEl.style.left = p.x + 'px'; jaugeEl.style.top = p.y + 'px'; jaugeEl.style.setProperty('--p', joueur.creuse.toFixed(3));
  const brasAng = peut ? Math.sin(tJeu * 12) * 0.5 : 0; joueur.hero.userData.pelle.rotation.x = 0.25 + brasAng; joueur.hero.userData.brasD.rotation.x = brasAng * 0.6;
}
function ajouterTrou(x, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: trouTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.position.set(x, terrain(x, z) + 0.04, z); m.renderOrder = 1; scene.add(m); const t = { x, z, mesh: m }; trous.push(t); if (trous.length > 70) { const o = trous.shift(); scene.remove(o.mesh); } return t;
}
let _trouTex = null; const trouTex = () => _trouTex || (_trouTex = texTrou());
function creuserIci() {
  joueFx('secousse', { force: 0.12 }); trousNiv++; ajouterTrou(joueur.x, joueur.z); sfx('plouf', 0.18, 1.8); vibrer(15);
  parts.gerbe(joueur.x, joueur.y + 0.2, joueur.z, 22, { v: 2.4, haut: 3.6, vie: 0.9, c: [L.chap.sable[0], L.chap.sable[1]], s0: 0.18 });
  let cible = null, dmin = 1.15; for (const c of cibles) { if (c.fait) continue; const d = Math.hypot(c.x - joueur.x, c.z - joueur.z); if (d < dmin) { dmin = d; cible = c; } }
  if (L.boite && cible && cible.type === 'marque' && cible.num !== bossProchain) { popup('Pas dans cet ordre !', ecran(new THREE.Vector3(joueur.x, 2, joueur.z)).x, ecran(new THREE.Vector3(joueur.x, 2, joueur.z)).y, '#ffb0a0'); bandeau(`Creuse d'abord la marque ${bossProchain}`, 1.8); sfx('erreur', 0.5, 1); cible = null; }
  if (!cible) { const pe = ecran(new THREE.Vector3(joueur.x, 1, joueur.z)); if (Math.random() < 0.45) { doublonsNiv += 1; scoreNiv += 10; popup(pick(['Un coquillage enterré ! +1', 'Un galet nacré ! +1', 'Un bout de corail ! +1']), pe.x, pe.y - 10, '#ffe9c0', 1000); sfx('tink', 0.4, 1.6); evt('pepite', { x: pe.x, y: pe.y, points: 10 }); joueFx('bullesEau', { x: pe.x, y: pe.y, intensite: 0.5 }); majHud(); } else evt('rate', { x: pe.x, y: pe.y }); if (nbMessagesVide < 2) { bandeau('Rien ici. Écoute ton détecteur : plus chaud, plus près !', 2.4); nbMessagesVide++; } return; }
  trouver(cible);
}
function ecranDe(x, y, z) { return ecran(new THREE.Vector3(x, y, z)); }
function trouver(c) {
  c.fait = true; const p = ecranDe(c.x, 1.4, c.z); evt('trouve', { x: p.x, y: p.y, points: 10 });
  if (c.type === 'or' || c.type === 'argent') { const v = c.type === 'or' ? 3 : 1; lancerObjet(c.type, c.x, c.z, v); decouverteButin(pick(c.type === 'or' ? ['doublon', 'moidore', 'pagode'] : ['piastre', 'roupie']), p); sfx('pepite', 0.8, rnd(0.9, 1.2)); joueFx('etincellesChaudes', { x: p.x, y: p.y }); }
  else if (c.type === 'gemme') { lancerObjet('gemme', c.x, c.z, 12, c.couleur); decouverteButin(pick(['diamant', 'perle', 'rubis', 'emeraude', 'saphir']), p); sfx('diamant', 0.7, 1.4); joueFx('etoiles', p); }
  else if (c.type === 'ferraille') { lancerObjet('ferraille', c.x, c.z, 0); popup(pick(['Un vieux clou…', 'Un bouchon rouillé !', 'De la ferraille !']), p.x, p.y, '#cbb99a'); sfx('erreur', 0.35, 1.3); joueFx('impact', { x: p.x, y: p.y, force: 0.3 }); decouverteButin(pick(['pipe', 'gobelet', 'des', 'cloche']), p, true); }
  else if (c.type === 'boulet') { effetBoulet(c, p); }
  else if (c.type === 'cle') { aCle = true; lancerObjet('cle', c.x, c.z, 0); popup('Clé de fer !', p.x, p.y, '#ffe9a0'); sfx('bonus', 0.8, 1); majHud(); decouverteButin('cle', p); if (coffreOuvert && coffreOuvert.userData.verrou) deverrouiller(); }
  else if (c.type === 'parchemin') { lancerObjet('parchemin', c.x, c.z, 0); sfx('objectif', 0.8, 1); decouverteButin('parchemin', p); setTimeout(() => ouvrirParchemin(), 600); }
  else if (c.type === 'precieux') { sortirLetchi(c); }
  else if (c.type === 'coffre') { ouvrirCoffre(c); }
  else if (c.type === 'marque') { marqueFaite(c); }
  majHud();
}
function lancerObjet(type, x, z, valeur, couleur) {
  const m = creerObjet(type, couleur); m.scale.setScalar(type === 'cle' ? 1.5 : 1.3); const a = rnd(0, 6.28), v = rnd(1.2, 2.4); m.position.set(x, terrain(x, z) + 0.2, z); scene.add(m);
  objets.push({ type, mesh: m, x, z, y: terrain(x, z) + 0.3, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(4.5, 6.5), etat: 'air', valeur, couleur, t: 0, noyee: 0 });
}
function effetBoulet(c, p) {
  lancerObjet('boulet', c.x, c.z, 0); sfx('explosion', 0.6, 1.1); parts.gerbe(c.x, 0.5, c.z, 26, { c: ['#ff8a2a', '#ffd24a', '#7a7a7a'], v: 3.6, haut: 5, vie: 0.7 });
  if (modeFacile()) { popup('Boum ! Un vieux boulet', p.x, p.y, '#ffb06a'); return; }
  blesser('Boulet rouillé !');
}
function blesser(txt) {
  if (bouclier) { bouclier = false; faveurs.delete('bouclier'); bandeau('Ton gilet t\'a protégé !', 1.6); majHud(); return; }
  evt('erreur', {}); if (modeFacile()) return; coeurs--; degatsNiv++; vibrer(60); joueFx('flash', { intensite: 0.4 }); const f = $('flash'); f.style.opacity = '1'; setTimeout(() => f.style.opacity = '0', 160); bandeau(txt, 1.8); sfx('erreur', 0.6, 0.7); majHud();
  if (coeurs <= 0) setTimeout(() => finDeNiveau(false), 700);
}
function decouverteButin(id, p, junk) {
  const b = BUTIN.find(x => x.id === id); if (!b) return; const nouveau = !save.butin.includes(id);
  if (nouveau) { save.butin.push(id); sauver(); carte(`${b.e} ${b.n}`, b.x, 5.5); popup('Nouveau dans l\'album !', p.x, p.y - 28, '#ffd0e0', 1500); sfx('objectif', 0.5, 1.2); }
}

// ================================================================ coffre, marques, clé, letchi
function ouvrirCoffre(c) {
  const p = ecranDe(c.x, 1.2, c.z);
  if (L.boite) return;
  if (!c.reel) { popup('Un mirage : coffre vide !', p.x, p.y, '#ffb0a0'); sfx('erreur', 0.5, 0.9); bandeau('Ce coffre était vide. Cherche le vrai : il brille plus fort !', 2.6); return; }
  const m = creerObjet('coffre'); const cz = c.z - 1.3; m.position.set(c.x, terrain(c.x, cz) - 0.35, cz); m.scale.setScalar(1.8); scene.add(m); coffreOuvert = m; m.userData.cible = c; m.userData.t = 0;
  if (L.cle && !aCle) { m.userData.verrou = true; popup('Verrouillé !', p.x, p.y, '#ffe9a0'); bandeau('Le coffre est verrouillé : trouve la clé de fer.', 3); sfx('erreur', 0.5, 1); return; }
  m.userData.ouvre = true; sfx('victoire', 0.6, 1); vibrer(40);
}
function deverrouiller() { if (!coffreOuvert) return; coffreOuvert.userData.verrou = false; coffreOuvert.userData.ouvre = true; popup('Clic ! Déverrouillé', window.innerWidth / 2, innerHeight * 0.4, '#ffe9a0'); sfx('victoire', 0.6, 1); }
function marqueFaite(c) {
  bossProchain++; evt('niveau', { points: 50 }); const m = c.mesh; if (m) m.children[0].material.opacity = 0.35; parts.gerbe(c.x, 0.6, c.z, 30, { c: ['#ffd24a', '#ff8a4a'], v: 3, haut: 5 }); sfx('bonus', 0.8, 1 + bossProchain * 0.15); sfx('pepite', 0.6, 1);
  popup(`Marque ${c.num} ✓`, ecranDe(c.x, 1.6, c.z).x, ecranDe(c.x, 1.6, c.z).y, '#ffe9a0');
  if (bossProchain > 3) { const m2 = creerObjet('coffre'); m2.position.set(joueur.x, terrain(joueur.x, joueur.z - 1.3) - 0.35, joueur.z - 1.3); m2.scale.setScalar(1.8); scene.add(m2); coffreOuvert = m2; m2.userData = { couvercle: m2.userData.couvercle, lumiere: m2.userData.lumiere, ouvre: true, t: 0, cible: c }; sfx('victoire', 0.7, 1); }
}
function sortirLetchi(c) {
  if (!cadencePrecieux.demander()) return;
  const lp = creerLetchiPrecieux(THREE, { qualite: PETIT ? 1 : 2, envMap: envBij, tourne: 1.4, tailleEclats: 0.8 }); lp.objet.scale.setScalar(0.5); lp.objet.position.set(c.x, terrain(c.x, c.z), c.z); scene.add(lp.objet);
  precieuxEnVol.push({ lp, t: 0, x: c.x, z: c.z }); sfx('diamant', 0.9, 1); bandeau('Un letchi précieux ! Le vrai, le rouge !', 2.2); popup('Letchi précieux !', ecranDe(c.x, 1.5, c.z).x, ecranDe(c.x, 1.5, c.z).y, '#ffb0cc', 1500);
}
function majPrecieux(dt) {
  for (let i = precieuxEnVol.length - 1; i >= 0; i--) {
    const q = precieuxEnVol[i]; q.t += dt; q.lp.maj(dt); const k = Math.min(1, q.t / 1.2), o = q.lp.objet; o.position.set(q.x, terrain(q.x, q.z) + 0.2 + 1.9 * (1 - Math.pow(1 - k, 3)) + Math.sin(q.t * 3) * 0.05, q.z); o.scale.setScalar(0.5 + 0.2 * k); o.rotation.y += dt * 2.4;
    if (q.t > 1.7) { const pos = o.position.clone(); precieuxEnVol.splice(i, 1); scene.remove(o); q.lp.liberer(); precieuxNiv++; joueur.precieuxTot = (joueur.precieuxTot || 0) + 1;
      const cib = () => { const r = (document.querySelector('#ltPastille img') || document.getElementById('ltPastille') || document.body).getBoundingClientRect(); const ndc = new THREE.Vector3(((r.left + r.width / 2) / innerWidth) * 2 - 1, -((r.top + r.height / 2) / innerHeight) * 2 + 1, 0.5).unproject(camera); const dir = ndc.sub(camera.position).normalize(); return camera.position.clone().add(dir.multiplyScalar(9)); };
      brisures.push(briserLetchi(THREE, scene, pos, { envMap: envBij, echelle: 0.5, qualite: PETIT ? 1 : 2, direction: new THREE.Vector3(rnd(-1, 1), 1, 0).normalize(), ...lt.retourVersCompteur(pos.z), cible: cib })); scoreNiv += 150; }
  }
  for (let i = brisures.length - 1; i >= 0; i--) if (!brisures[i].maj(dt)) brisures.splice(i, 1);
}

// ================================================================ objets au sol, crabes, fantôme, boss
function majObjets(dt) {
  const aim = 1.2 + (faveurs.has('aimant') ? 2.6 : 0) + (faveurs.has('perroquet') ? 0 : 0);
  for (let i = objets.length - 1; i >= 0; i--) {
    const o = objets[i], m = o.mesh;
    if (o.etat === 'air') { o.vy -= 14 * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; const h = terrain(o.x, o.z) + 0.25; if (o.y < h) { o.y = h; o.etat = 'sol'; o.vx = o.vz = 0; sfx('tink', 0.12, 1.6 + Math.random()); } }
    else if (o.etat === 'sol') { o.t += dt; o.y = terrain(o.x, o.z) + 0.25 + Math.sin(o.t * 4) * 0.04; const d = Math.hypot(o.x - joueur.x, o.z - joueur.z); const gratuit = o.type === 'ferraille' || o.type === 'boulet';
      if (!gratuit && d < aim + 0.4) { o.etat = 'aspire'; }
      else if (gratuit && o.t > 2.2) { m.scale.multiplyScalar(1 - dt * 3); if (m.scale.x < 0.1) { scene.remove(m); objets.splice(i, 1); continue; } }
      if (niveauMer() - terrain(o.x, o.z) > 0.2) { o.noyee += dt; if (o.noyee > 6) { scene.remove(m); objets.splice(i, 1); popup('La mer l\'a emporté…', ecranDe(o.x, 0.8, o.z).x, ecranDe(o.x, 0.8, o.z).y, '#a0d0ff'); continue; } } else o.noyee = 0; }
    else if (o.etat === 'aspire') { const dx = joueur.x - o.x, dz = joueur.z - o.z, d = Math.hypot(dx, dz) || 1; const v = 9 + (3.5 - Math.min(d, 3.5)) * 3; o.x += dx / d * v * dt; o.z += dz / d * v * dt; o.y += (joueur.y + 0.9 - o.y) * Math.min(1, dt * 8); if (d < 0.45) { ramasser(o); scene.remove(m); objets.splice(i, 1); continue; } }
    else if (o.etat === 'porte') { /* porté par un crabe */ continue; }
    m.position.set(o.x, o.y, o.z); if (o.type === 'or' || o.type === 'argent') m.rotation.y += dt * 4; else m.rotation.y += dt * 2;
  }
}
function ramasser(o) {
  const p = ecranDe(o.x, 1.2, o.z); if (o.valeur > 0) { evt('pepite', { x: p.x, y: p.y, points: o.valeur * 10 }); doublonsNiv += o.valeur; scoreNiv += o.valeur * 10; trouvesNiv++; popup('+' + o.valeur, p.x, p.y, o.type === 'gemme' ? '#a0e8ff' : '#ffe27a'); sfx(o.type === 'gemme' ? 'eclat' : 'pieces', 0.45, rnd(0.95, 1.15)); parts.gerbe(joueur.x, joueur.y + 1.2, joueur.z, 8, { c: o.type === 'gemme' ? ['#aef', '#fff'] : ['#ffd24a', '#fff'], v: 1.4, haut: 2.4, vie: 0.5, g: 3 }); vibrer(8); }
  else if (o.type === 'cle' || o.type === 'parchemin') sfx('eclat', 0.4, 1.2);
  majHud();
}
function majCrabes(dt) {
  for (const c of crabes) {
    const m = c.mesh; c.t += dt; let cx = 0, cz = 0, vit = c.vit;
    if (c.etat === 'rode') { if (!c.cible || c.cible.etat !== 'sol') { c.cible = objets.filter(o => o.etat === 'sol' && o.valeur > 0).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0] || null; }
      if (c.cible) { const dx = c.cible.x - c.x, dz = c.cible.z - c.z, d = Math.hypot(dx, dz); if (d < 0.5) { c.porte = c.cible; c.porte.etat = 'porte'; c.etat = 'fuit'; c.cible = null; popup('Un crabe a pris une pièce !', ecranDe(c.x, 1, c.z).x, ecranDe(c.x, 1, c.z).y, '#ffb0a0'); sfx('erreur', 0.4, 1.4); } else { cx = dx / d; cz = dz / d; } }
      else { if (c.t % 3 < 0.02) { c.dx = rnd(-1, 1); c.dz = rnd(-0.6, 0.6); } cx = c.dx * 0.5; cz = c.dz * 0.5; vit *= 0.5; } }
    else if (c.etat === 'fuit') { cz = -1; cx = Math.sin(c.t * 5) * 0.4; vit *= 1.15; if (niveauMer() - terrain(c.x, c.z) > 0.25 || c.z < relief.zs(c.x) - 3) { if (c.porte) { scene.remove(c.porte.mesh); objets.splice(objets.indexOf(c.porte), 1); } c.porte = null; c.etat = 'rode'; c.x = rnd(-relief.hw + 2, relief.hw - 2); c.z = relief.zs(c.x) + rnd(1, 4); } }
    const dj = Math.hypot(joueur.x - c.x, joueur.z - c.z);
    if (c.etat === 'fuit' && dj < 1.1 && c.porte) { c.porte.etat = 'air'; c.porte.vx = rnd(-1, 1); c.porte.vz = rnd(0.5, 1.5); c.porte.vy = 5; c.porte.x = c.x; c.porte.z = c.z; c.porte.y = 0.6; c.porte = null; c.etat = 'rode'; c.cible = null; c.t = 0; joueFx('halo', { x: ecranDe(c.x, 1, c.z).x, y: ecranDe(c.x, 1, c.z).y }); popup('Rattrapé !', ecranDe(c.x, 1, c.z).x, ecranDe(c.x, 1, c.z).y, '#a0ffb0'); sfx('bonus', 0.4, 1.4); c.dx = (c.x - joueur.x) * 2; c.dz = (c.z - joueur.z) * 2; }
    if (dj < 3 && c.etat === 'rode' && !c.cible) { cx += (c.x - joueur.x) / (dj + 0.1) * 1.2; cz += (c.z - joueur.z) / (dj + 0.1) * 1.2; vit *= 1.3; }
    const nx = c.x + cx * vit * dt, nz = c.z + cz * vit * dt; if (Math.abs(nx) < relief.hw - 1) c.x = nx; c.z = clamp(nz, relief.zs(c.x) - 3.5, relief.hh - 1);
    const y = Math.max(terrain(c.x, c.z), niveauMer() - 0.15); m.position.set(c.x, y, c.z); if (cx || cz) m.rotation.y = Math.atan2(cx, cz); m.position.y += Math.abs(Math.sin(c.t * 14)) * 0.05 * (cx || cz ? 1 : 0);
    if (c.porte) { c.porte.x = c.x; c.porte.z = c.z; c.porte.y = y + 0.7; c.porte.mesh.position.set(c.x, y + 0.7, c.z); }
    const pg = m.getObjectByName('pinceG'), pd = m.getObjectByName('pinceD'); if (pg && pd) { const a = Math.sin(c.t * 6) * 0.3; pg.rotation.z = a; pd.rotation.z = -a; if (c.etat === 'fuit') { pg.position.y = pd.position.y = 0.55; } else pg.position.y = pd.position.y = 0.34; }
  }
  if (boss) { const b = boss, dx = joueur.x - b.x, dz = joueur.z - b.z, d = Math.hypot(dx, dz) || 1; const v = (L.n >= 50 ? 1.7 : 1.2) * (modeFacile() ? 0.7 : 1); b.x += dx / d * v * dt; b.z += dz / d * v * dt; b.cd -= dt; const y = terrain(b.x, b.z); b.mesh.position.set(b.x, y, b.z); b.mesh.rotation.y = Math.atan2(dx, dz); if (d < 2.1 && b.cd <= 0) { b.cd = 2.4; if (!modeFacile()) blesser('Aïe ! La pince du géant'); else bandeau('Le crabe géant te bouscule !', 1.4); joueur.vx -= dx / d * 6; joueur.vz -= dz / d * 6; sfx('explosion', 0.35, 1.5); } }
  if (fantome) { const f = fantome; f.t += dt; if (f.repos > 0) { f.repos -= dt; f.mesh.visible = false; if (f.repos <= 0) { const a = rnd(0, 6.28); f.x = joueur.x + Math.cos(a) * 9; f.z = joueur.z + Math.sin(a) * 9; f.mesh.visible = true; } } else { const dx = joueur.x - f.x, dz = joueur.z - f.z, d = Math.hypot(dx, dz) || 1; const lant = 4 + outil('lanterne') * 0.7 + (faveurs.has('lanterne') ? 2.5 : 0); const v = d < lant ? -1.2 : 1.7; f.x += dx / d * v * dt; f.z += dz / d * v * dt; f.mesh.position.set(f.x, terrain(f.x, f.z) + 0.2 + Math.sin(f.t * 2) * 0.25, f.z); f.mesh.rotation.y = Math.atan2(dx, dz); f.mesh.userData.mat.opacity = 0.35 + 0.2 * Math.sin(f.t * 3); if (d < 1.0) { blesser('Le fantôme du Victorieux !'); f.repos = 6; sfx('ventfort', 0.4, 1.6); } } }
  if (perroquet && !fini) { const c = cibles.find(x => x.type === 'coffre' && x.reel && !x.fait); const marque = cibles.find(x => x.type === 'marque' && x.num === bossProchain && !x.fait); const t = c || marque; perroquet.a += dt * 0.9; if (t) { const px = t.x + Math.cos(perroquet.a) * 2.8, pz = t.z + Math.sin(perroquet.a) * 2.8, m = perroquet.mesh; m.position.x += (px - m.position.x) * Math.min(1, dt * 1.6); m.position.z += (pz - m.position.z) * Math.min(1, dt * 1.6); m.position.y = terrain(t.x, t.z) + 3.4 + Math.sin(perroquet.a * 3) * 0.3; m.rotation.y = -perroquet.a; const w = Math.sin(perroquet.a * 14) * 0.6; m.getObjectByName('aileG').rotation.z = w; m.getObjectByName('aileD').rotation.z = -w; } }
}

// ================================================================ mise à jour du joueur, marée, météo
function majJoueur(dt) {
  const [ix, iy] = vecteurEntree(); const vmax = 4.3 * (1 + outil('bottes') * 0.06) * (faveurs.has('bottes') ? 1.45 : 1); const m = Math.hypot(ix, iy);
  const bouge = m > 0.12 && !fini; const eauProf = niveauMer() - terrain(joueur.x, joueur.z);
  const ralentis = eauProf > 0.12 ? 0.7 : 1;
  const tx = bouge ? ix * vmax * ralentis : 0, tz = bouge ? iy * vmax * ralentis : 0; joueur.vx += (tx - joueur.vx) * Math.min(1, dt * 12); joueur.vz += (tz - joueur.vz) * Math.min(1, dt * 12);
  let nx = joueur.x + joueur.vx * dt, nz = joueur.z + joueur.vz * dt;
  const bloque = (x, z) => { if (Math.abs(x) > relief.hw - 0.8 || z > relief.hh - 1.2 || z < relief.zs(x) - 6) return true; if (niveauMer() - terrain(x, z) > 0.5) return true; for (const o of obstacles) if (Math.hypot(o.x - x, o.z - z) < o.r + 0.4) return true; return false; };
  if (!bloque(nx, nz)) { joueur.x = nx; joueur.z = nz; } else if (!bloque(nx, joueur.z)) joueur.x = nx; else if (!bloque(joueur.x, nz)) joueur.z = nz;
  joueur.y = Math.max(terrain(joueur.x, joueur.z), niveauMer() - 0.35);
  const v = Math.hypot(joueur.vx, joueur.vz); if (v > 0.3) { joueur.dir = Math.atan2(joueur.vx, joueur.vz); joueur.marche += dt * (6 + v * 1.2); }
  const h = joueur.hero, u = h.userData; h.position.set(joueur.x, joueur.y, joueur.z); let da = joueur.dir - h.rotation.y; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; h.rotation.y += da * Math.min(1, dt * 12);
  const sw = Math.sin(joueur.marche) * (v > 0.3 ? 0.7 : 0); u.jambeG.rotation.x = sw; u.jambeD.rotation.x = -sw; u.brasG.rotation.x = -sw * 0.8; u.corps.position.y = Math.abs(Math.sin(joueur.marche)) * (v > 0.3 ? 0.08 : 0);
  joueur.ombre.position.set(joueur.x, joueur.y + 0.05, joueur.z); if (v > 1 && eauProf > 0.05 && Math.random() < dt * 20) parts.emettre({ x: joueur.x + rnd(-0.3, 0.3), y: joueur.y + 0.1, z: joueur.z + rnd(-0.3, 0.3), vx: rnd(-1, 1), vy: rnd(1.5, 3), vz: rnd(-1, 1), vie: 0.5, s0: 0.12, s1: 0.03, c: '#cfeffa' });
  if (bouge && v > 0.5) { distPiste += v * dt; if (distPiste > 9) { distPiste = 0; nbPiste++; const pp = ecranDe(joueur.x, 1.2, joueur.z); evt('trouve', { x: pp.x, y: pp.y, points: 5 }); joueFx(pick(['etincelles', 'poussiereOr', 'etoiles']), { x: pp.x, y: pp.y, intensite: 0.5 }); if (nbPiste % 3 === 0) { popup(pick(['Bonne piste !', 'Tu chauffes !', 'Continue !']), pp.x, pp.y - 20, '#ffe9a0', 900); sfx('tink', 0.35, 1.4); } } }
  majCreuser(dt, bouge); lanterne.position.set(joueur.x, joueur.y + 2.4, joueur.z);
}
let eclairT = 0, vagueT = 0;
function majMaree(dt) {
  const mr = L.maree, k = L.twists.includes('maree') || L.twists.includes('rapide') ? 1 : 0; const periode = mr.periode * (faveurs.has('maree') ? 2 : 1);
  let sl = -0.12 + (k ? mr.amp * (0.5 - 0.5 * Math.cos(tJeu / periode * 6.283 + 0)) * 1.7 : 0.03 * Math.sin(tJeu * 0.5));
  if (L.twists.includes('tempete')) { vagueT -= dt; if (vagueT < 0) { vagueT = rnd(9, 15); sol.vague = 2.2; sfx('ventfort', 0.45, 0.8); } sol.vague = Math.max(0, (sol.vague || 0) - dt); sl += 0.22 * Math.sin(Math.min(1, sol.vague / 2.2) * Math.PI); }
  if (L.boite && L.boite.id === 'tempete') sl += 0.1 * Math.sin(tJeu * 0.3) + 0.05;
  sol.U.uTide.value += (sl - sol.U.uTide.value) * Math.min(1, dt * 3); sol.U.uTime.value += dt;
  const info = $('mareeBar'); const rel = clamp((sol.U.uTide.value + 0.12) / (0.25 + L.maree.amp * 1.7), 0, 1); info.style.height = Math.round(rel * 100) + '%';
  for (const t of trous) t.mesh.material.opacity = niveauMer() - terrain(t.x, t.z) > 0.1 ? 0.15 : 1;
}
const rainCv = $('pluieCv'), rctx = rainCv.getContext('2d'); let gouttes = [];
function majMeteo(dt) {
  if (L.pluie) { if (rainCv.width !== innerWidth) { rainCv.width = innerWidth; rainCv.height = innerHeight; } rctx.clearRect(0, 0, rainCv.width, rainCv.height); rctx.strokeStyle = 'rgba(210,230,245,.55)'; rctx.lineWidth = 1.4; rctx.beginPath(); while (gouttes.length < 110) gouttes.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, v: rnd(900, 1400) }); for (const g of gouttes) { g.y += g.v * dt; g.x -= g.v * 0.18 * dt; if (g.y > innerHeight) { g.y = -20; g.x = Math.random() * innerWidth + 60; } rctx.moveTo(g.x, g.y); rctx.lineTo(g.x + 5, g.y - 18); } rctx.stroke(); }
  else if (gouttes.length) { gouttes = []; rctx.clearRect(0, 0, rainCv.width, rainCv.height); }
  if (L.twists.includes('tempete') || (L.boite && L.boite.id === 'tempete')) { eclairT -= dt; if (eclairT < 0) { eclairT = rnd(8, 14); const f = $('eclair'); f.style.opacity = '.9'; setTimeout(() => f.style.opacity = '0', 90); setTimeout(() => { f.style.opacity = '.6'; setTimeout(() => f.style.opacity = '0', 70); }, 180); setTimeout(() => sfx('tonnerre', 0.6, 1), 500); } }
  const p = L._pal; const nuit = p ? p.nuit : 0; const lant = (nuit > 0.3 || L.nuit) ? 1 : 0; const rayon = 4 + outil('lanterne') * 0.7 + (faveurs.has('lanterne') ? 2.5 : 0) + (lant ? 1 : 0);
  lumiere += ((lant ? 1 : 0) - lumiere) * Math.min(1, dt * 2); lanterne.intensity = 6 * lumiere; sol.U.uLantI.value = 1.4 * lumiere; sol.U.uLant.value.set(joueur.x, joueur.z, rayon * 1.4);
}

// ================================================================ caméra
const cam = { x: 0, z: 0, dist: 18 };
function resize() { const W = innerWidth, Hh = innerHeight; renderer.setSize(W, Hh, false); camera.aspect = W / Hh; camera.updateProjectionMatrix(); const targetW = 9, a = W / Hh, tf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); cam.dist = clamp(targetW / (2 * tf * a * 0.8), 15, 30); parts && parts.echelle(Hh * 0.6); }
function majCamera(dt) {
  cam.x += (joueur.x - cam.x) * Math.min(1, dt * 5); cam.z += (joueur.z - cam.z) * Math.min(1, dt * 5);
  const d = cam.dist, el = 0.92, tx = cam.x, tz = cam.z - d * 0.1; camera.position.set(tx, joueur.y + d * Math.sin(el), tz + d * Math.cos(el)); camera.lookAt(tx, joueur.y, tz); if (vege) vege.coupe.value = d * 0.62;
}

// ================================================================ HUD
function majHud() {
  $('coeurs').textContent = modeFacile() ? '💛 Sans souci' : '❤️'.repeat(Math.max(0, coeurs)) + '🖤'.repeat(Math.max(0, 3 - coeurs)) + (bouclier ? '🦺' : '');
  $('dbl').textContent = '🪙 ' + (save.doublons + doublonsNiv); $('nivLbl').textContent = `Niveau ${niveau}`; $('chapLbl').textContent = L ? (L.boite ? L.boite.nom : L.chap.nom) : '';
  const tw = L ? L.twists.map(t => TWIST_ICONE[t] || '').join(' ') : ''; $('twistLbl').textContent = tw;
  let obj = ''; if (L) { if (L.boite) obj = `Creuse les marques dans l'ordre : ${Math.min(3, bossProchain)}/3`; else obj = (L.cle ? (aCle ? '🗝️ Clé trouvée · ' : '🗝️ Cherche la clé · ') : '') + 'Trouve le coffre du trésor'; } $('objectif').textContent = obj; const met = !L ? '' : L.twists.includes('tempete') ? '⛈️ Tempête' : L.pluie ? '🌧️ Pluie' : L.brume ? '🌫️ Brume' : L.nuit ? '🌙 Nuit' : (L.heure >= 17 ? '🌇 Soir' : '☀️ Soleil'); $('meteoLbl').textContent = 'Météo : ' + met;
}

// ================================================================ boucle
const horloge = { t0: performance.now(), getDelta() { const n = performance.now(), d = (n - this.t0) / 1000; this.t0 = n; return d; } };
function boucle() {
  const dt = Math.min(0.05, horloge.getDelta());
  if (L && sol) {
    if (etat === 'jeu') {
      tJeu += dt; majJoueur(dt); majSignal(dt); majObjets(dt); majCoquilles(dt); majCrabes(dt); majPrecieux(dt); majCoffre(dt); majMaree(dt); majMeteo(dt); vege.temps.value += dt;
    } else if (etat === 'menu' || etat === 'panneau') { sol.U.uTime.value += dt; vege.temps.value += dt; menuAnim(dt); joueur.anneau.visible = false; jaugeEl.style.display = 'none'; }
    else if (etat === 'pause') { /* figé */ }
    parts.maj(etat === 'pause' ? 0 : dt); sol.mer.position.z = -150; majCamera(dt);
    soleil.position.set(joueur.x - 6, 10, joueur.z + 5); soleil.target.position.set(joueur.x, 0, joueur.z); soleil.target.updateMatrixWorld();
  }
  renderer.render(scene, camera); requestAnimationFrame(boucle);
}
function menuAnim(dt) { menuAnim.t = (menuAnim.t || 0) + dt; if (joueur.hero) { joueur.hero.rotation.y = Math.sin(menuAnim.t * 0.5) * 0.5; joueur.hero.userData.pelle.rotation.x = 0.25 + Math.sin(menuAnim.t * 1.4) * 0.15; } sol.U.uTide.value = -0.05 + Math.sin(menuAnim.t * 0.4) * 0.05; for (const c of crabes) c.mesh.position.y = 0; }
function majCoffre(dt) {
  if (!coffreOuvert) return; const m = coffreOuvert, u = m.userData; u.t += dt; const cib = u.cible; const haut = terrain(m.position.x, m.position.z);
  m.position.y += (haut + 0.0 - m.position.y) * Math.min(1, dt * 3);
  if (u.verrou) { m.rotation.y = Math.sin(tJeu * 6) * 0.03; if (aCle && Math.hypot(m.position.x - joueur.x, m.position.z - joueur.z) < 2.4) deverrouiller(); return; }
  if (u.ouvre) { u.couvercle.rotation.x = -Math.min(1.9, u.t * 3.5); u.lumiere.material.opacity = Math.min(0.4, u.t * 0.8) * (0.7 + 0.3 * Math.sin(u.t * 14)); u.lumiere.scale.setScalar(1 + Math.min(u.t, 1.2) * 0.8);
    if (!u.gagne && u.t > 0.35) { u.gagne = true; parts.gerbe(m.position.x, m.position.y + 0.6, m.position.z, 60, { c: ['#ffd24a', '#fff2a0', '#ff8a3a'], v: 3.4, haut: 6, vie: 1.2, g: 8, s0: 0.22 }); sfx('niveau', 0.8, 1); sfx('pieces', 0.7, 1); joueFx('confettis', { ...ecranDe(m.position.x, 1.2, m.position.z), intensite: 1 }); joueFx('etoiles', ecranDe(m.position.x, 1.2, m.position.z)); evt('niveau', { points: 100 }); vibrer(50); decouverteButin(pick(['lingot', 'collier', 'bague', 'couronne', 'coupe', 'croix', 'calice', 'encensoir', 'reliquaire', 'chapelet', 'soie', 'epices', 'porcelaine', 'ivoire', 'cafe', 'boussole', 'longue-vue', 'sextant', 'carte', 'pistolet', 'compas']), ecranDe(m.position.x, 1.5, m.position.z)); fini = true; setTimeout(() => finDeNiveau(true), 1900); } }
}
addEventListener('resize', resize);

// ================================================================ fin de niveau, étoiles, faits
function etoilesNiv() { const part = L.compteBijoux ? trouvesNiv / L.compteBijoux : 1; if (coeurs >= L.coeurs && part >= 0.7) return 3; if (part >= 0.35 || modeFacile()) return 2; return 1; }
function faitsDuChapitre(c) { return FAITS.filter(f => f.ch === c); }
function faitADebloquer() { const c = L.c, i = L.i; const liste = faitsDuChapitre(c), m = liste.length; for (let j = 0; j < m; j++) { const pos = Math.min(9, Math.floor(j * 10 / m)); if (pos === i && !save.faits.includes(liste[j].id)) return liste[j]; } if (i === 9) return liste.find(f => !save.faits.includes(f.id)) || null; return null; }
async function finDeNiveau(gagne) {
  if (etat === 'fin') return; etat = 'fin'; document.body.classList.remove('enjeu'); jaugeEl.style.display = 'none'; entree.actif = false; joyBase.style.display = joyBouton.style.display = 'none';
  const k = $('fin'); const cle = mode + ':' + niveau;
  if (!gagne) { $('titreFin').textContent = 'Le coffre t\'attend encore'; $('scoreFin').textContent = ''; $('etoilesFin').textContent = ''; $('detailFin').textContent = `Tu avais ${trouvesNiv} trouvaille${trouvesNiv > 1 ? 's' : ''}. Un souffle, et on repart !`; $('savoirFin').style.display = 'none'; $('quizFin').innerHTML = ''; $('rejouer').textContent = 'Réessayer'; $('suite').classList.add('cache'); sfx('defaite', 0.5, 1); k.classList.remove('cache'); if (lt.actif && lt.actif()) lt.envoyerPartie({ score: Math.round(scoreNiv), coupes: trouvesNiv, precieux: precieuxNiv, multi: 0 }); return; }
  const et = etoilesNiv(); let bonus = (L.boite ? 60 : 20) + niveau; if (defi && save.defi !== jourNum()) { bonus += 40 + doublonsNiv; save.defi = jourNum(); } save.doublons += doublonsNiv + bonus; save.coffres++; scoreNiv += 300 + et * 100;
  save.etoiles[cle] = Math.max(save.etoiles[cle] || 0, et); if (!defi && niveau >= save.niveau[mode]) save.niveau[mode] = Math.min(100, niveau + 1);
  const f = faitADebloquer(); if (f) save.faits.push(f.id); sauver();
  $('titreFin').textContent = L.boite ? 'Gardien vaincu !' : 'Trésor trouvé !'; $('scoreFin').textContent = Math.round(scoreNiv); $('etoilesFin').textContent = '★'.repeat(et) + '☆'.repeat(3 - et);
  $('detailFin').textContent = `${doublonsNiv + bonus} doublons gagnés · ${trouvesNiv} trouvaille${trouvesNiv > 1 ? 's' : ''}${precieuxNiv ? ' · letchi précieux !' : ''}`;
  const sv = $('savoirFin'); if (f) { sv.style.display = 'block'; sv.innerHTML = `<b>📖 ${f.t}</b><br>${f.x}`; } else { sv.style.display = 'block'; const r = faitsDuChapitre(L.c).filter(x => save.faits.includes(x.id)); const g = r.length ? pick(r) : null; sv.innerHTML = g ? `<b>📖 Tu te souviens ?</b><br>${g.t} : ${g.x}` : `<b>📖 ${L.chap.nom}</b><br>Année ${L.chap.an}.`; if (!g) sv.style.display = 'none'; }
  $('quizFin').innerHTML = ''; const qid = f && QUIZ[f.id] ? f.id : null; if (qid && !save.quiz.includes(qid)) montrerQuiz(qid);
  $('rejouer').textContent = 'Rejouer'; $('suite').classList.remove('cache'); $('suite').textContent = defi ? 'Menu' : niveau >= 100 ? 'Terminé !' : 'Niveau suivant'; k.classList.remove('cache'); sfx('victoire', 0.7, 1); evt('victoire', { points: Math.round(scoreNiv) });
  if (lt.actif && lt.actif()) lt.envoyerPartie({ score: Math.round(scoreNiv), coupes: trouvesNiv, precieux: precieuxNiv, multi: et });
}
function montrerQuiz(qid) {
  const q = QUIZ[qid], box = $('quizFin'); box.innerHTML = `<div class="plaque"><b>Petite question</b><br>${q.q}</div>`; const row = document.createElement('div'); row.className = 'modes'; const ordre = q.o.map((t, i) => ({ t, i })).sort(() => Math.random() - 0.5);
  ordre.forEach(o => { const b = document.createElement('button'); b.className = 'btn btn2 zone-interactive'; b.textContent = o.t; b.onclick = () => { row.querySelectorAll('button').forEach(x => x.disabled = true); if (o.i === q.b) { b.style.background = 'linear-gradient(#8fe06a,#3fa83a)'; save.doublons += 15; save.quiz.push(qid); sauver(); sfx('bonne', 0.7, 1); evt('bonne', { points: 15 }); box.insertAdjacentHTML('beforeend', '<div class="plaque">Bravo ! +15 doublons</div>'); } else { b.style.background = '#6a3a2a'; sfx('erreur', 0.4, 1); box.insertAdjacentHTML('beforeend', `<div class="plaque">Presque ! C'était : ${q.o[q.b]}</div>`); } majDoublonsMenu(); }; row.appendChild(b); }); box.appendChild(row); activerTouch(box);
}

// ================================================================ parchemin à déchiffrer
let parch = null;
function ouvrirParchemin() {
  const deja = save.parchemins.length, phrase = PARCHEMINS[deja % PARCHEMINS.length]; const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''); const r = rng(niveau * 31 + 5); const perm = alpha.slice(); for (let i = 25; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; } for (let i = 0; i < 26; i++) if (perm[i] === alpha[i]) { const j = (i + 1) % 26;[perm[i], perm[j]] = [perm[j], perm[i]]; }
  const chiffre = {}; alpha.forEach((a, i) => chiffre[a] = perm[i]);
  parch = { phrase, chiffre, devine: {}, sel: null, indices: 0, mode: 'code' }; etat = 'panneau'; document.body.classList.remove('enjeu'); majParchemin(); ouvrir('panParch');
}
function majParchemin() {
  const p = parch, lettres = [...new Set(p.phrase.replace(/[^A-Z]/g, '').split(''))]; const freq = {}; for (const ch of p.phrase) if (/[A-Z]/.test(ch)) freq[p.chiffre[ch]] = (freq[p.chiffre[ch]] || 0) + 1;
  const zone = $('parchTexte'); zone.innerHTML = ''; p.phrase.split(' ').forEach(mot => { const w = document.createElement('span'); w.className = 'mot'; [...mot].forEach(ch => { const c = p.chiffre[ch], s = document.createElement('button'); s.className = 'lettre zone-interactive' + (p.sel === c ? ' sel' : '') + (p.devine[c] ? ' ok' : ''); s.innerHTML = `<i>${c}</i><b>${p.devine[c] || '·'}</b>`; s.onclick = () => { p.sel = c; sfx('clic', 0.4, 1); majParchemin(); }; w.appendChild(s); }); zone.appendChild(w); });
  const clav = $('parchClav'); clav.innerHTML = ''; 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(a => { const b = document.createElement('button'); b.className = 'touche zone-interactive'; b.textContent = a; b.onclick = () => { if (!p.sel) { $('parchAide').textContent = 'Touche d\'abord une lettre du code.'; return; } p.devine[p.sel] = a; sfx('clic', 0.4, 1.2); verifierParchemin(); }; clav.appendChild(b); });
  const top = Object.entries(freq).sort((a, b) => b[1] - a[1])[0]; $('parchAide').textContent = p.indices ? `Indice : la lettre « ${top[0]} » revient ${top[1]} fois. En français, la plus fréquente est souvent E.` : 'Touche une lettre du code, puis la lettre que tu penses cachée.'; $('parchIndice').disabled = false;
  const tout = lettres.every(l => p.devine[p.chiffre[l]] === l); if (tout) return; majParchemin.dernier = lettres;
}
function verifierParchemin() { const p = parch, lettres = [...new Set(p.phrase.replace(/[^A-Z]/g, '').split(''))]; majParchemin(); if (lettres.every(l => p.devine[p.chiffre[l]] === l)) { sfx('victoire', 0.7, 1); if (!save.parchemins.includes(p.phrase)) save.parchemins.push(p.phrase); doublonsNiv += 25; save.doublons += 0; sauver(); setTimeout(() => { fermer('panParch'); etat = 'jeu'; document.body.classList.add('enjeu'); carte('📜 Déchiffré !', p.phrase.charAt(0) + p.phrase.slice(1).toLowerCase() + '. +25 doublons.', 7); majHud(); }, 900); } }
$('parchIndice').onclick = () => { const p = parch; p.indices++; const manque = [...new Set(p.phrase.replace(/[^A-Z]/g, '').split(''))].filter(l => p.devine[p.chiffre[l]] !== l); if (manque.length) { const l = manque[Math.floor(manque.length / 2)]; p.devine[p.chiffre[l]] = l; } verifierParchemin(); };
$('parchPlus').onclick = () => { fermer('panParch'); etat = 'jeu'; document.body.classList.add('enjeu'); };

// ================================================================ écrans : menu, intro de niveau, faveurs, camp, album, carnet
function activerTouch(racine) { racine.querySelectorAll('.zone-interactive').forEach(el => { if (el._t) return; el._t = 1; el.addEventListener('touchend', ev => { ev.preventDefault(); ev.stopPropagation(); if (el.click) el.click(); }, { passive: false }); }); }
function majDoublonsMenu() { $('dblMenu').textContent = '🪙 ' + save.doublons; }
function majMenu() {
  majDoublonsMenu(); const nz = save.niveau.trankil, np = save.niveau.probleme; $('jouerZen').innerHTML = `Mi vé zoué trankil<small>${nz > 1 ? 'Reprise au niveau ' + nz + ' · ' : ''}sans cœurs perdus, détecteur plus fort</small>`; $('jouer').innerHTML = `Mi rode problèm<small>${np > 1 ? 'Reprise au niveau ' + np + ' · ' : ''}boulets, fantômes et pinces</small>`;
  const nb = save.butin.length, nf = save.faits.length, et = Object.values(save.etoiles).reduce((a, b) => a + b, 0); $('recordMenu').textContent = `Record : ${et} étoiles · Album ${nb}/${BUTIN.length} · Carnet ${nf}/${FAITS.length}`; const fait = save.defi === jourNum(); $('defiJour').innerHTML = `🌅 Défi du jour<small>${fait ? 'Déjà relevé aujourd\'hui, bravo ! Rejoue pour t\'amuser' : 'Niveau ' + niveauDuJour() + ' : doublons doublés'}</small>`;
}
function menu() { etat = 'menu'; document.body.classList.remove('enjeu'); toutFermer(); $('fin').classList.add('cache'); ouvrir('menu'); majMenu(); if (L && sol) { cam.x = 0; } joueur.anneau && (joueur.anneau.visible = false); }
function jourNum() { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
function niveauDuJour() { const j = jourNum(); return 1 + ((j * 37 + 11) % 100); }
let defi = false;
function demarrerDefi() { audio(); defi = true; mode = 'probleme'; fermer('menu'); introNiveau(niveauDuJour()); }
function demarrer(m, n) { defi = false; audio(); mode = m; fermer('menu'); introNiveau(n); }
function introNiveau(n) {
  construireNiveau(n); cam.x = joueur.x; cam.z = joueur.z; etat = 'panneau'; document.body.classList.remove('enjeu'); toutFermer(); $('fin').classList.add('cache');
  const chap = L.chap; $('introChap').textContent = `${chap.nom} · ${chap.an}`; $('introNiv').textContent = L.boite ? `Niveau ${n} : ${L.boite.e} ${L.boite.nom}` : `Niveau ${n}`;
  let txt = L.boite ? L.boite.x : 'Écoute ton détecteur : plus il chauffe, plus le trésor est proche. Reste immobile pour creuser.'; if (L.intro) txt = `Nouveau : ${TWIST_NOM[L.intro]}. ${TWIST_AIDE[L.intro]}`; if (n === 1) txt = 'Glisse ton doigt pour avancer. Arrête-toi : tu creuses ! Plus le détecteur chauffe, plus le coffre est proche.';
  $('introTxt').textContent = txt; $('introTw').textContent = L.twists.length ? L.twists.map(t => TWIST_NOM[t]).join(' · ') : '';
  const bx = $('cartesFaveur'); bx.innerHTML = ''; const tirage = FAVEURS.slice().sort(() => Math.random() - 0.5).slice(0, 3); faveurs = new Set();
  tirage.forEach(f => { const b = document.createElement('button'); b.className = 'carte zone-interactive'; b.innerHTML = `<span class="ic">${f.e}</span><b>${f.n}</b><span>${f.x}</span>`; b.onclick = () => { faveurs = new Set([f.id]); if (f.id === 'bouclier') bouclier = true; sfx('clic', 0.5, 1); lancerNiveau(); }; bx.appendChild(b); });
  activerTouch(bx); ouvrir('intro'); sfx('niveau', 0.4, 1.2);
}
function lancerNiveau() {
  fermer('intro'); etat = 'jeu'; document.body.classList.add('enjeu'); majHud(); signal = { s: 0 }; $('rejouer').textContent = 'Rejouer'; horloge.getDelta();
  if (L.n === 1) bandeau('Glisse pour avancer, arrête-toi pour creuser', 3.4); else if (L.intro) bandeau(TWIST_NOM[L.intro], 2.4);
}
function camp() {
  toutFermer(); $('fin').classList.add('cache'); const bx = $('listeOutils'); bx.innerHTML = ''; $('campDbl').textContent = '🪙 ' + save.doublons;
  OUTILS.forEach(o => { const n = outil(o.id), plein = n >= o.max, cout = o.cout(n); const d = document.createElement('div'); d.className = 'outil'; d.innerHTML = `<span class="ic">${o.e}</span><div><b>${o.n}</b> <small>niveau ${n}/${o.max}</small><br><span>${o.x(n)}${plein ? '' : ' → ' + o.x(n + 1)}</span></div>`; const b = document.createElement('button'); b.className = 'btn btn2 zone-interactive'; b.textContent = plein ? 'Au maximum' : `🪙 ${cout}`; b.disabled = plein || save.doublons < cout; b.onclick = () => { if (save.doublons < cout) return; save.doublons -= cout; save.outils[o.id] = n + 1; sauver(); sfx('bonus', 0.6, 1); camp(); majMenu(); }; d.appendChild(b); bx.appendChild(d); });
  const ch = $('choixEnfant'); ch.innerHTML = ''; ENFANTS.forEach(e => { const b = document.createElement('button'); b.className = 'btn btn2 zone-interactive' + (save.enfant === e.id ? ' vert' : ''); b.textContent = e.nom; b.onclick = () => { save.enfant = e.id; sauver(); camp(); }; ch.appendChild(b); });
  activerTouch($('panCamp')); ouvrir('panCamp');
}
function album() {
  toutFermer(); const bx = $('listeAlbum'); bx.innerHTML = ''; $('albumInfo').textContent = `${save.butin.length} sur ${BUTIN.length} trésors de la Vierge du Cap retrouvés`;
  PAGES_BUTIN.forEach((nom, p) => { const sect = document.createElement('div'); sect.innerHTML = `<h3>${nom}</h3>`; const g = document.createElement('div'); g.className = 'grille'; BUTIN.filter(b => b.p === p).forEach(b => { const ok = save.butin.includes(b.id); const c = document.createElement('div'); c.className = 'piece' + (ok ? '' : ' verrou'); c.innerHTML = `<span class="ic">${ok ? b.e : '❔'}</span><b>${ok ? b.n : '???'}</b>`; if (ok) { c.onclick = () => carte(b.e + ' ' + b.n, b.x, 5); } g.appendChild(c); }); sect.appendChild(g); bx.appendChild(sect); });
  ouvrir('panAlbum');
}
function carnet() {
  toutFermer(); const bx = $('faits'); bx.innerHTML = ''; $('carnetInfo').textContent = `${save.faits.length} sur ${FAITS.length} histoires découvertes en jouant`;
  CHAPITRES.forEach((ch, c) => { const lst = faitsDuChapitre(c); if (!lst.length) return; const h = document.createElement('div'); h.className = 'chapT'; h.textContent = `${ch.nom} · ${ch.an}`; bx.appendChild(h); lst.forEach(f => { const ok = save.faits.includes(f.id); const d = document.createElement('div'); d.className = 'fait' + (ok ? '' : ' verrou'); d.innerHTML = ok ? `<b>${f.t}</b>${f.x}` : `<b>???</b>Termine un niveau de ce lieu pour le découvrir.`; bx.appendChild(d); }); });
  ouvrir('panCarnet');
}

// ================================================================ boutons
$('jouerZen').onclick = () => demarrer('trankil', Math.min(100, save.niveau.trankil)); $('jouer').onclick = () => demarrer('probleme', Math.min(100, save.niveau.probleme));
$('defiJour').onclick = () => demarrerDefi();
$('ouvrirCamp').onclick = () => { audio(); camp(); }; $('ouvrirAlbum').onclick = () => { audio(); album(); }; $('ouvrirCarnet').onclick = () => { audio(); carnet(); }; $('ouvrirSon').onclick = () => { ouvrir('panSon'); }; $('ouvrirCredits').onclick = () => ouvrir('panCredits');
for (const [id, p] of [['fermerCamp', 'panCamp'], ['fermerAlbum', 'panAlbum'], ['fermerCarnet', 'panCarnet'], ['fermerSon', 'panSon'], ['fermerCredits', 'panCredits']]) $(id).onclick = () => { fermer(p); if (etat === 'menu' || etat === 'panneau') { majMenu(); if (!document.querySelector('.panneau.on') && etat === 'menu') ouvrir('menu'); } };
$('rejouer').onclick = () => { introNiveau(niveau); }; $('suite').onclick = () => { if (defi) { defi = false; menu(); } else if (niveau < 100) introNiveau(niveau + 1); else menu(); }; $('menuFin').onclick = () => menu();
$('campFin').onclick = () => { camp(); };
$('btnPause').onclick = () => { if (etat !== 'jeu') return; etat = 'pause'; ouvrir('pause'); }; $('reprendre').onclick = () => { fermer('pause'); etat = 'jeu'; horloge.getDelta(); }; $('finirPartie').onclick = () => { fermer('pause'); menu(); };
$('btnSon').onclick = () => { coupe = !coupe; $('btnSon').textContent = coupe ? '🔇' : '🔊'; $('btnSon').setAttribute('aria-pressed', coupe); if (master) master.gain.value = coupe ? 0 : volume; };
$('rVol').value = save.son; $('rVol').oninput = e => { save.son = +e.target.value; volume = save.son / 100; if (master && !coupe) master.gain.value = volume; sauver(); };
const bImage = $('bImage'); if (window.KwPremium) { const maj = () => { const p = KwPremium.profils.find(x => x[0] === KwPremium.profil()); bImage.textContent = p ? p[1] : 'Auto'; }; maj(); bImage.onclick = () => { const i = KwPremium.profils.findIndex(x => x[0] === KwPremium.profil()); KwPremium.setProfil(KwPremium.profils[(i + 1) % KwPremium.profils.length][0]); maj(); renderer.setPixelRatio(KwPremium.dpr(Math.min(devicePixelRatio, PETIT ? 1.75 : 2))); resize(); }; }
document.querySelectorAll('.zone-interactive').forEach(el => el.addEventListener('touchend', ev => { ev.preventDefault(); ev.stopPropagation(); if (ev.currentTarget.click) ev.currentTarget.click(); }, { passive: false }));
$('retour').onclick = () => { try { history.length > 1 ? history.back() : (location.href = '../../'); } catch (e) { location.href = '../../'; } };

// ================================================================ iakwfx : le jeu déclare ses niveaux et ses expériences réels
window.__niveaux = 100; window.__experiences = compterExperiences();
const FICHE = { theme: 'reunion', public: 'tous', niveauxCrees: 100, experiencesCreees: window.__experiences, integreKwFX: true, voix: false, boutonSilence: true, pression: false, serieVisible: true, ambianceCoherente: true, creoleVerifie: true, signature: 'Chasse au trésor de La Buse : suis le chaud, creuse, échappe à la marée et apprends l\'histoire de La Réunion.', niveaux: 100 };
try { if (fx && fx.iakwfx) fx.iakwfx({ jeu: JEU_ID, renderer, def: FICHE }); } catch (e) {}
{ let essais = 0; const t = setInterval(() => { essais++; try { if (window.kwoeuvre && window.kwoeuvre.fiche) { window.kwoeuvre.fiche(FICHE); clearInterval(t); } } catch (e) {} if (essais > 60) clearInterval(t); }, 500); }

// ================================================================ départ
mode = 'probleme'; construireNiveau(1); resize(); majMenu(); activerTouch(document.body); menu();
setTimeout(() => { $('charge').classList.add('vide'); window.PRET = true; if (PARAMS.has('maitre') || PARAMS.has('oeuvre') || PARAMS.has('auto')) { demarrer('trankil', Math.min(100, save.niveau.trankil)); const b = document.querySelector('#cartesFaveur button'); if (b) b.click(); } }, 500);
requestAnimationFrame(boucle);
window.kwelafeLiberer = () => { renderer.dispose(); renderer.forceContextLoss(); if (actx) try { actx.close(); } catch (e) {} };
if (TEST) window.jeu = { get sol() { return sol; }, get scene() { return scene; }, get etat() { return etat; }, get L() { return L; }, get cibles() { return cibles; }, joueur, get coeurs() { return coeurs; }, set coeurs(v) { coeurs = v; majHud(); }, tp(x, z) { joueur.x = x; joueur.z = z; }, demarrer, introNiveau, lancerNiveau, creuser: creuserIci, trouver, finDeNiveau, save, get signal() { return signal; }, set heure(h) { L.heure = h; appliquerPalette(palette(h)); }, ouvrirParchemin, get doublons() { return doublonsNiv; }, camp, album, carnet, menu, get cam() { return cam; }, cible: () => cibles.find(c => c.type === 'coffre' && c.reel) || cibles.find(c => c.type === 'marque' && c.num === bossProchain) };
