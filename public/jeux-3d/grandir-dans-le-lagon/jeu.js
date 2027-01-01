/* « Grandir dans le lagon » : on naît petit poisson du lagon de La Réunion et l'on vit sa journée, jusqu'à devenir grand.
   Le lagon, ses poissons et leur nage : kwelafe-fx-lagon.js . Ici : les missions. */
import { VIES, MISSIONS, FINS, VISITES, PROIES, COULEURS, ZONES, LIEU, QUESTIONS, AMIS, POUVOIRS, AIDES, INVITES } from './donnees.js';
import { creerBanc } from './banc.js';
import { creerCarnet, invitesDuJour } from './carnet.js';
import { creerMer } from './maree.js';
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), X = window.KwFX_LAGON, POI = window.KwLagonPoissons, TOUS = POI.concat(window.KwLagonFormes || []);
const LABO = './voisins/lagon-labo/modeles/', ID = 'grandir-dans-le-lagon', NIV = VIES.length * MISSIONS.length, PF = window.KwFX_PERF, PL = window.KwFX_PLAISIR;
const borne = (x, a, b) => Math.max(a, Math.min(b, x)), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fiche = id => TOUS.find(p => p.id === id), adulte = v => fiche(VIES[v][0]), petit = v => fiche(VIES[v][0] + '-jeune');
const nomCourt = f => f.nom.replace(/, le jeune$/, '');
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const lireEtoiles = () => lsGet('kw:grandir:etoiles', {});

/* ---------- le Cœur : effets, sons, gardiens, letchis ---------- */
let P = null, fx = null, son = lsGet('kw:grandir:son', true), resPerf = null, SC = 1;
/* les réponses : le son vient de KwFX, l'image se fait dans l'eau (bulles en 3D, sable soulevé). Jamais d'éclat, d'anneau ni de « x5 » posé sur le poisson : il cachait ce que l'on doit regarder. */
let evT = -9; const ev = (t, x, y) => { if (!fx || !$('#screen').hidden) return; calme = 0; evT = E.t; try { if (fx.e && fx.e.serie > 8) fx.e.serie = 8; fx.evenement(t, { x: x == null ? innerWidth / 2 : x, y: y == null ? innerHeight * 0.52 : y }); } catch (e) {} };
/* une réponse faite dans l'eau (bulles, sable) compte aussi pour le Maître de jeu : on la signale au moment où elle est vraiment dessinée */
function vu(nom) { calme = 0; try { const ia = fx && fx.iakwfx && fx.iakwfx({ jeu: ID }); if (ia && ia._emettre) ia._emettre('joue', nom, null, null); } catch (e) {} }
const elanVie = () => Math.min(8, (fx && fx.e && fx.e.serie) || 0);  /* plus on enchaîne de bonnes choses, plus l'eau pétille */
/* le lagon respire : quelques bulles montent du fond quand rien ne s'est passé depuis un moment */
let calme = 0; const respirer = dt => { if (!E.eau) return; calme += dt; if (calme > 2.6) { calme = 0; const c = Math.atan2(vise.x - pos.x, vise.z - pos.z) + (Math.random() - 0.5), d = 0.7 + Math.random() * 1.2, x = pos.x + Math.sin(c) * d, z = pos.z + Math.cos(c) * d; souffler([x, L.relief.sol(x, z) + 0.04, z], 7, 0.07); } };
function initFx() {
  P = window.KwProgression ? KwProgression.creer({ jeu: ID, niveaux: NIV, saisons: VIES.length }) : null;
  try { fx = KwFX.init({ theme: 'lagon', messages: false, complement: true, bonusRares: false, collection: false, secousses: false, sons: son, public: 'enfant', mode: 'trankil', support: 'web', jeu: ID, manga: 0, conteneur: $('#fx'), sonotheque: 'kwfx-sons/biblio/', sonsPack: { bonne: 'kwfx-sons/biblio/base/bonne.mp3', clic: 'kwfx-sons/biblio/base/clic.mp3' } }); } catch (e) { console.warn('KwFX', e); }
  try { if (fx && fx.iakwfx && window.KwFX.iakwfx.maitre) fx.iakwfx({ jeu: ID }).maitre({ auto: true, journal: false }); } catch (e) {}
  /* après le Maître de jeu : il doit voir le toucher avant la réponse */
  try { if (PL && fx) PL.echoToucher(fx, { effet: 'bulles', intensite: 0.35, actif: () => true }); } catch (e) {}
  try { resPerf = PF && PF.resolution ? PF.resolution({ min: 0.6, max: 1, cibleMs: 28, appliquer: e => { const n = Math.round(e * 10) / 10; if (Math.abs(n - SC) > 0.05) { SC = n; taille(); } } }) : null; } catch (e) {}
}
let GF = false; const GA = () => window.KwFX_GARDIENS;
function gfiche() { const G = GA(); if (GF || !G) return G; GF = true; try { G.declarer({ nom: 'Grandir dans le lagon',
  richesse: 'Le lagon de l\'Ouest de La Réunion, son corail et les poissons qui y grandissent',
  menace: 'Le corail piétiné, les déchets qui partent à la mer, les poissons nourris ou dérangés',
  action: 'Ne rien casser, ramener ses déchets, repousser le sachet hors du lagon, regarder sans toucher',
  savoir: 'Ce que mange chaque poisson, comment il se protège, et la robe qu\'il prend en grandissant',
  responsabilite: 'Un jeune poisson a besoin du corail pour grandir : tu peux le protéger à chaque baignade',
  sources: ['Réserve naturelle nationale marine de La Réunion', 'Fiches KwFX Lagon (jeux/lagon-labo/references.json)'],
  piliers: { nature: 'Le corail et les jeunes poissons du lagon', patrimoine: 'Le lagon de l\'Ouest, lieu de baignade de générations de Réunionnais', richesse: 'Les espèces qui grandissent derrière la barrière', histoire: 'La Réserve marine, créée en 2007', langue: 'Lagon, barrière, platier : les mots d\'ici pour dire la mer', gardien: 'Le joueur ramène les déchets et ne casse rien' } }); } catch (e) { console.warn(e); } return G; }
const geste = (pil, lib) => { const G = gfiche(); if (G) try { G.geste(pil, lib, 1); } catch (e) {} };
function addLetchis(n) { try { localStorage.setItem('kw_letchis', String((+localStorage.getItem('kw_letchis') || 0) + n)); } catch (e) {} majLetchis(); }
function majLetchis() { try { $('#nLetchis').textContent = String(+localStorage.getItem('kw_letchis') || 0); } catch (e) {} }

/* ---------- la scène ---------- */
let BANC = null, CARNET = null, MER = null, T3, r3, sc, cam, ciel, lampe, Sky, R = null, L = null, GLTF = null, pos, vise, centre = [99, 99], prof = 99, requin = null, sachet = null, chargerBete = null;
const E = { t: 0, mer: 0, moi: -1, vie: 0, etape: 0, jeu: null, eau: false, cap: 0, pente: 0, tenu: null, vert: 0, elan: 0, souffle: 1, finies: 0, nuit: false, pause: Q.get('pause') === '1', pret: false, complet: false, erreur: null, images: 0, touches: {} };
function qualite() { const q = Q.get('qualite'); if (q != null) return +q; const c = navigator.hardwareConcurrency || 4, p = Math.min(innerWidth, innerHeight); return c <= 2 ? 0 : (c <= 4 || p < 500 ? 1 : 2); }
const mel = (a, b, k) => a + (b - a) * k;
let nf = 0, nfT = 0;  /* 0 : plein jour, 1 : nuit ; entre les deux, le soleil se couche ou se lève */
function lumiere() {
  const h = mel(10.2, 18.2, nf), d = [mel(0.45, 0.35, nf), mel(0.82, 0.86, nf), mel(0.35, -0.37, nf)]; let c;
  if (R) { R.regler({ heure: h, nuages: 0.12, soleil: { direction: d }, exposition: mel(0.5, 0.62, nf) * (1 + 0.16 * Math.max(0, -vise.y - 1.5)) }); const l = R.soleil; if (nf > 0) { l.color.setRGB(mel(l.color.r, 0.42, nf), mel(l.color.g, 0.62, nf), mel(l.color.b, 1, nf)); l.intensity = mel(l.intensity, 0.3, nf); } c = [l.color.r * l.intensity, l.color.g * l.intensity, l.color.b * l.intensity]; }
  else { lampe.intensity = mel(3, 0.5, nf); lampe.color.set('#fff0d8').lerp(new T3.Color('#6f9cff'), nf); c = [lampe.color.r * lampe.intensity, lampe.color.g * lampe.intensity, lampe.color.b * lampe.intensity]; }
  const k = mel(R ? 2.1 : 1.15, 0.22, nf);
  if (L) L.lumiere({ direction: d, couleur: c, ciel: [k * mel(0.86, 0.72, nf), k * mel(0.92, 0.87, nf), k * mel(1.0, 1.12, nf)], direct: mel(1, 0.15, nf) });
}
function nuit(v, vite) { E.nuit = v; if (L) L.heure(v ? 19.6 : 10.2); if (vite) { nf = v ? 1 : 0; lumiere(); } }
function crepuscule(dt) { const b = E.nuit ? 1 : 0; if (nf === b) return; nf = b > nf ? Math.min(b, nf + dt / 4.5) : Math.max(b, nf - dt / 4.5); nfT += dt; if (nfT > 0.3 || nf === b) { nfT = 0; lumiere(); } }
async function tampon(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' : ' + r.status); return r.arrayBuffer(); }
function taille() { if (!r3) return; const w = innerWidth, h = innerHeight, q = qualite(); r3.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.25, 1.6][q]) * SC); r3.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 68 : 56; cam.updateProjectionMatrix(); }
const LOTS = [], LOTS_VIES = () => [...new Set(VIES.map(v => fiche(v[0]).lot))];
/* l'aspect du lagon, relevé sur deux vidéos tournées à l'Hermitage (Reef Check France 2016, F. Ebi 2012) et une vue sous l'eau à L'Étang-Salé : fourrés de cornes bruns à bouts clairs, sable jonché de morceaux de corail, holothuries noires, reflets en fils, eau claire de près et bleu-vert au loin */
const aspect = q => ({ nature: { fourres: q ? 260 : 120, debris: q ? 6500 : 1800, holothuries: q ? 90 : 60, brun: 1, gravats: 0.9 }, filets: 0.8, croute: 0.6, eauDe: { absorbe: [0.42, 0.30, 0.275], couleur: [0.032, 0.19, 0.232] } });
async function monter() {
  T3 = await import('three'); try { Sky = (await import('three/addons/objects/Sky.js')).Sky; } catch (e) {} GLTF = (await import('three/addons/loaders/GLTFLoader.js')).GLTFLoader; const q = qualite();
  r3 = new T3.WebGLRenderer({ canvas: $('#c3'), antialias: true, powerPreference: 'high-performance' });
  sc = new T3.Scene(); sc.background = new T3.Color('#9fc4e0'); cam = new T3.PerspectiveCamera(58, 1.6, 0.02, 900); ciel = new T3.HemisphereLight('#cfe2ff', '#5a5a48', 1.2); lampe = new T3.DirectionalLight('#fff0d8', 3); sc.add(ciel, lampe, lampe.target); pos = new T3.Vector3(0, -1, 10); vise = new T3.Vector3(0, -1, 11);
  if (window.KwFX_CHAINE && Sky && Q.get('chaine') !== '0') { try { R = KwFX_CHAINE.creer({ THREE: T3, renderer: r3, scene: sc, camera: cam, Sky, heure: 10, lumieres: [ciel, lampe], sol: false, rayon: 5, brume: [60, 900], nuages: 0.12, exposition: 0.48, adaptation: false, biaisNormal: 0.045, profil: ['bas', 'moyen', 'haut'][q], image: { taa: false, reflets: false, ao: false, aoFin: false, flou: false, rayons: false } }); } catch (e) { console.warn('Chaîne de rendu indisponible', e); } }
  if (!R) { r3.toneMapping = T3.ACESFilmicToneMapping; } taille();
  const [coraux, fond, habitants, cote] = await Promise.all(['coraux', 'fond', 'habitants', 'cote'].map(n => tampon(LABO + n + '.glb')));
  L = X.creer({ THREE: T3, scene: sc, camera: cam, renderer: r3, fiches: TOUS, modeles: { coraux, fond, habitants, cote }, qualite: q, vent: 1.5, heure: 10.2, ...aspect(q) }); if (!L) throw new Error('rendu coupé'); const g = new Image(); g.src = LABO + 'grains.webp'; await g.decode(); L.grains(g);
  for (const l of ['formes-jeunes', 'formes-adultes', ...LOTS_VIES()]) { try { L.poissons(await tampon(LABO + 'poissons-' + l + '.glb')); LOTS.push(l); } catch (e) { E.erreur = String(e); console.error(e); } }
  /* le requin corail du Bestiaire, et le sachet (Blender : outils/grandir-lagon-blender/) */
  const charger = async (u, lg, large) => { const m = await new GLTF().parseAsync(await tampon(u), ''), o = m.scene; o.updateMatrixWorld(true); const bb = new T3.Box3(); o.traverse(x => { if (!x.isMesh) return; const n = (x.name + ' ' + (x.parent && x.parent.name)).toLowerCase(); x.visible = !/haut|loin/.test(n); if (!x.visible) return; x.frustumCulled = false; [].concat(x.material).forEach(w => { if (!w.userData.eau) { w.userData.eau = true; L.eau.baigner(w, { cle: 'g-' + u + w.name }); } }); bb.expandByObject(x); }); const sz = bb.getSize(new T3.Vector3()), k = lg / Math.max(large ? sz.x : Math.max(sz.z, sz.y), 0.001), G = new T3.Group(); o.scale.multiplyScalar(k); G.add(o); G.visible = false; G.rotation.order = 'YXZ'; sc.add(G); const mix = new T3.AnimationMixer(o); if (m.animations.length) mix.clipAction(m.animations.find(a => a.name === 'nage') || m.animations[0]).play(); const act = {}; let joue = 'nage'; return { G, mix, geste(n) { if (n === joue) return; const f = m.animations.find(a => a.name === n), d = m.animations.find(a => a.name === joue); if (!f) return; if (d) mix.clipAction(d).fadeOut(0.7); act[n] = mix.clipAction(f); act[n].reset().fadeIn(0.7).play(); joue = n; } }; };
  chargerBete = charger;
  requin = await charger('./voisins/bestiaire-reunion/modeles/requin-corail-adulte.glb', 1.2); sachet = await charger('modeles/sachet.glb', 0.32); air();
  BANC = creerBanc({ E, L, lire: lsGet, ecrire: lsSet, mpos, toit, oeil: () => pos });
  CARNET = creerCarnet({ E, L, POI, lire: lsGet, ecrire: lsSet, mpos, projeter, esc, $, bulle, oter, letchis: addLetchis, occupe: () => ditT > 0 || !!(E.jeu && E.jeu.savoir) || !$('#screen').hidden, trouve: () => { if (E.t - evT > 0.6) ev('trouve'); vu('scene-carnet'); geste('richesse', 'Une espèce du lagon reconnue'); } }); LOTS.forEach(CARNET.lotPret);
  MER = creerMer({ E, L, T3, sc, mpos, toit, autour, aLAbri, immobile, bulle, oter, souffler, semer: semerAir, ev, vu, dire, but, jauge, $, grandir: k => { CORPS.but = Math.min(1.25, CORPS.but + k); }, son: () => SON.jouer('vague', 0.5), porter: dz => { pos.z += dz; vise.z += dz; }, libre: () => ditT <= 0 && !(E.jeu && (E.jeu.savoir || E.jeu.mer)), fixe: Q.get('maree') == null ? null : +Q.get('maree'), force: Q.get('lune') == null ? null : +Q.get('lune') });
  E.pret = true;
}
async function peupler() {
  for (const k in VISITES) { const w = VISITES[k]; try { if (w.fichier) BETES[k] = await chargerBete('./voisins/bestiaire-reunion/modeles/' + w.fichier + '.glb', w.l, w.large); else { L.poissons(await tampon(LABO + 'poissons-capucins.glb')); LOTS.push('capucins'); CARNET.lotPret('capucins'); BETES[k] = groupe(w.espece); } } catch (e) { console.warn('visiteur absent : ' + k, e); } }
  /* sur les appareils modestes, on garde moins de poissons : c'est plus fluide. Partout, une ou deux familles de plus viennent à tour de rôle, selon le jour */
  const fixes = qualite() < 2 ? [] : ['demoiselles-2', 'papillons', 'labres-1', 'labres-2', 'chirurgiens', 'perroquets', 'balistes', 'nuit', 'fond'].filter(l => !LOTS.includes(l)), inv = invitesDuJour([...LOTS, 'capucins', ...fixes], qualite() < 2 ? 2 : 1, Q.get('jour') == null ? null : +Q.get('jour'));
  for (const l of [...fixes, ...inv]) { try { L.poissons(await tampon(LABO + 'poissons-' + l + '.glb')); LOTS.push(l); CARNET.lotPret(l); } catch (e) { console.warn('lot absent', l); } await new Promise(r => setTimeout(r, 120)); }
  CARNET.invites = inv.filter(l => LOTS.includes(l)).map(l => INVITES[l]).join(', '); E.complet = true; }

/* ---------- le son du récif ---------- */
const SON = { c: null, b: {}, recif: null,
  lancer() { if (!son) return; if (SON.c) { SON.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { SON.c = new C(); } catch (e) { return; } SON.c.resume(); ['recif', 'nage', 'vague'].forEach(async n => { try { SON.b[n] = await SON.c.decodeAudioData(await tampon(n === 'vague' ? 'sons/vague.mp3' : './voisins/lagon-mayotte/sons/' + n + '.mp3')); if (n === 'recif') { const s = SON.c.createBufferSource(), g = SON.c.createGain(); s.buffer = SON.b[n]; s.loop = true; s.loopStart = 0.5; s.loopEnd = s.buffer.duration - 0.5; g.gain.value = 0.3; s.connect(g); g.connect(SON.c.destination); s.start(); SON.fond = g; } } catch (e) { console.warn('son absent : ' + n, e); } }); },
  /* le récif se tait quand un chasseur approche */
  taire(v) { if (SON.fond && SON.tu !== v) { SON.tu = v; try { SON.fond.gain.setTargetAtTime(v ? 0.05 : 0.3, SON.c.currentTime, 0.7); } catch (e) {} } },
  nage() { SON.jouer('nage', 0.25); },
  jouer(n, v) { if (!son || !SON.c || !SON.b[n]) return; const s = SON.c.createBufferSource(), g = SON.c.createGain(); s.buffer = SON.b[n]; g.gain.value = v; s.connect(g); g.connect(SON.c.destination); s.start(); },
  regler(v) { son = v; if (fx) fx.opt.sons = v; lsSet('kw:grandir:son', v); if (v) SON.lancer(); else if (SON.c) SON.c.suspend(); } };
document.addEventListener('visibilitychange', () => { if (SON.c && son) document.hidden ? SON.c.suspend() : SON.c.resume(); });

/* ---------- le poisson ---------- */
const mpos = () => L.position(E.moi);
function placer(x, z, haut) { const V = L.vie, i = E.moi, l = V.longueur[i]; let m = null, mn = -99; const O = V.obstacles(); for (let k = 0; k < 30; k++) { const a = k * 2.39996, d = 0.06 * k, px = borne(x + Math.sin(a) * d, -18, 18), pz = borne(z + Math.cos(a) * d, -15, 27), y = Math.min(E.mer - 0.14, toit(px, pz) + 0.14 + (haut || 0) + l), n = Math.min(O ? O.pres(px, y, pz, 0.5) : 0.3, 0.25) - k * 0.002; if (n > mn) { mn = n; m = [px, y, pz]; } } V.x[i] = m[0]; V.y[i] = m[1]; V.z[i] = m[2]; }
function toit(x, z) { let h = L.relief.sol(x, z); L.decor.proches(x, z, 0.6).forEach(c => { if (Math.hypot(c.x - x, c.z - z) < c.r + 0.1) h = Math.max(h, c.y + c.h); }); return h; }
/* il grandit pour de vrai : un peu à chaque moment vécu, un peu à chaque bouchée */
const CORPS = { i: -1, L: 0, k: 1, but: 1 };
function rendreTaille() { if (CORPS.i >= 0) L.vie.longueur[CORPS.i] = CORPS.L; CORPS.i = -1; }
function pousser(dt) { if (CORPS.i < 0 || CORPS.i !== E.moi) return; CORPS.k += (CORPS.but - CORPS.k) * Math.min(1, dt * 1.6); L.vie.longueur[CORPS.i] = CORPS.L * CORPS.k; }
const immobile = () => !E.tenu && !E.vert && !(E.elan > 0) && !Object.values(E.touches).some(Boolean);
function etre(id, x, z, k) { rendreTaille(); L.vie.piloter(-1); const i = L.individu(id, [x, -0.6, z]); if (i < 0) return false; E.moi = i; Object.assign(CORPS, { i, L: L.vie.longueur[i], k: k || 1, but: k || 1 }); pousser(0); placer(x, z); E.cap = L.vie.cap[i]; E.pente = 0; L.vie.piloter(i, { cap: E.cap, pente: 0, allure: 0.15 }); poserCamera(true); L.trier(true); return true; }
/* la manette dit comment nager : de côté on tourne, en haut on avance (plus on pousse, plus on va vite), en bas on freine, tout en bas on fait demi-tour ; les boutons ▲ ▼ disent la hauteur */
const courbe = (x, mort) => Math.sign(x) * Math.pow(borne((Math.abs(x) - mort) / (1 - mort), 0, 1), 1.35);
let demi = null, demiFait = false, biais = 0.72;
function conduire(dt) {
  const V = L.vie, i = E.moi, m = mpos(), l = V.longueur[i], K = E.touches; let sx = 0, sy = 0, actif = false, allure = 0.12;
  if (E.tenu) { sx = E.tenu.x; sy = E.tenu.y; actif = true; }
  if (K.g || K.d || K.h || K.b) { sx = (K.d ? 0.85 : 0) - (K.g ? 0.85 : 0); sy = (K.b ? 1 : 0) - (K.h ? 1 : 0); actif = true; }
  const v = borne((E.vert || (E.tenu && E.tenu.v) || 0) + (K.m ? 1 : 0) - (K.p ? 1 : 0), -1, 1); if (v) actif = true;
  if (E.elan > 0) { E.elan -= dt; actif = true; }
  if (actif) {
    const c = V.cap[i], tourne = courbe(sx, 0.1), avance = courbe(-sy, 0.12);
    if (sy > 0.8 && Math.abs(sx) < 0.35) { if (!demiFait) { demi = c + Math.PI; demiFait = true; } } else demiFait = false;
    if (Math.abs(sx) > 0.35 || avance > 0) demi = null;
    if (demi != null) { const e = Math.atan2(Math.sin(demi - c), Math.cos(demi - c)); if (Math.abs(e) < 0.15) demi = null; E.cap = c + borne(e, -0.8, 0.8); allure = 0.3; }
    else { E.cap = c - tourne * 0.66; allure = Math.max(avance, Math.abs(tourne) * 0.3, v ? 0.35 : 0); }
    if (E.elan > 0) allure = 1;
    let pente = v * 0.9;
    /* sans ▲ ▼, près du but, le poisson se met de lui-même à la bonne hauteur */
    const b = !v && allure > 0.05 && E.jeu ? E.jeu.cible : null; if (b) { const d = distH(m, b); if (d < 2.2) pente = borne(Math.atan2(b[1] - m[1], Math.max(d, 0.35)), -0.7, 0.7); }
    E.pente += (pente - E.pente) * Math.min(1, dt * 6); E.aide = null;
  }
  else {
    demi = null; demiFait = false;
    /* lâché tout près du but, le poisson s'y glisse tout seul : un enfant n'a pas à viser au centimètre */
    const b = E.jeu && E.jeu.aimant ? E.jeu.aimant() : null; E.cap = V.cap[i];
    if (b) { const dx = b[0] - m[0], dz = b[2] - m[2], d = Math.hypot(dx, dz); if (d < 0.9 && d > 0.12) { const u = Math.atan2(dx, dz), e = Math.atan2(Math.sin(u - V.cap[i]), Math.cos(u - V.cap[i])); E.cap = V.cap[i] + borne(e, -0.8, 0.8); allure = 0.2 + 0.35 * Math.min(1, d); E.pente += (borne(Math.atan2(b[1] - m[1], Math.max(d, 0.4)), -0.7, 0.7) - E.pente) * Math.min(1, dt * 3); } else { E.pente *= Math.exp(-dt * 2); allure = 0.02; } }
    else { E.pente *= Math.exp(-dt * 3); allure = 0.02; }
    if (m[1] < toit(m[0], m[2]) + 0.04 + l * 0.3) E.pente = Math.max(E.pente, 0.25);
  }
  /* on reste dans le lagon ; vers le large, c'est la marée qui décide (MER.zMax) : la barrière et ses espèces ne s'atteignent qu'avec assez d'eau */
  if (Math.abs(m[0]) > 19 || m[2] < -16 || m[2] > MER.zMax) { if (m[2] > MER.zMax) MER.arret(); const u = Math.atan2(-m[0], 6 - m[2]); E.cap = V.cap[i] + borne(Math.atan2(Math.sin(u - V.cap[i]), Math.cos(u - V.cap[i])), -0.8, 0.8); }
  V.piloter(i, { cap: E.cap, pente: E.pente, allure, elan: E.elan > 0 });
}
/* pendant une rencontre, l'œil recule et regarde aussi l'animal : on voit les deux nager ensemble */
let duo = 0;
function poserCamera(net, dt) {
  const vb = VIS.b && VIS.b.vrai, dv = vb ? distH(mpos(), vb) : 9, veut = vb && E.eau && VIS.b.phase !== 'vient' && dv < 2.6 ? borne((2.6 - dv) / 0.8, 0, 1) * (VIS.b.phase === 'part' && E.jeu ? 0 : 1) : 0; duo = net ? 0 : duo + (veut - duo) * (1 - Math.exp(-(dt || 0) * 1.7));
  const V = L.vie, i = E.moi, m = mpos(), l = V.longueur[i], c = V.cap[i], pe = V.tangage[i]; let r = Math.max(l * 3.6, 0.23) * (cam.aspect < 0.8 ? 1.3 : 1); r += (Math.max(r * 1.15, cam.aspect < 0.8 ? 0.52 : 0.4) - r) * duo; const O = V.obstacles(); biais += ((E.eau && ((E.jeu && E.jeu.savoir) || E.tenu || E.vert || Object.values(E.touches).some(Boolean)) ? 0.2 : 0.72) - biais) * (net ? 1 : 1 - Math.exp(-(dt || 0) * 2.2)); let a = c + biais; if (duo > 0.01 && vb) { const u = Math.atan2(vb[0] - m[0], vb[2] - m[2]), e = Math.atan2(Math.sin(u - a), Math.cos(u - a)); a += e * 0.6 * duo; }
  const k = net ? 1 : 1 - Math.exp(-dt * 3.2), kv = net ? 1 : 1 - Math.exp(-dt * 7);
  const p = [m[0] - Math.sin(a) * Math.cos(pe * 0.6) * r, Math.min(E.mer - 0.05, m[1] - Math.sin(pe) * r * 0.45 + r * 0.36), m[2] - Math.cos(a) * Math.cos(pe * 0.6) * r];
  if (O) { let q = 1; for (let n = 2; n <= 8; n++) { const u = n / 8, x = m[0] + (p[0] - m[0]) * u, y = m[1] + (p[1] - m[1]) * u, z = m[2] + (p[2] - m[2]) * u; if (n > 2 && (O.pres(x, y, z, 0.05) < 0.035 || y < L.relief.sol(x, z) + 0.02)) { q = Math.max(0.55, (n - 1) / 8); p[1] += r * 0.22; break; } } p[0] = m[0] + (p[0] - m[0]) * q; p[2] = m[2] + (p[2] - m[2]) * q; }
  if (!net && Math.hypot(pos.x - m[0], pos.y - m[1], pos.z - m[2]) > 4 * r) net = true; pos.x += (p[0] - pos.x) * (net ? 1 : k); pos.y += (Math.min(E.mer - 0.05, p[1]) - pos.y) * (net ? 1 : k); pos.z += (p[2] - pos.z) * (net ? 1 : k);
  const s = L.decor.fond(pos.x, pos.z, true) + 0.07; if (pos.y < s) pos.y = s; pos.y = Math.min(pos.y, E.mer - 0.04); L.oeil(pos, i);
  const av = l * 0.5 + 0.05, w = [m[0] + Math.sin(c) * av, m[1] + Math.sin(pe) * av + r * 0.04, m[2] + Math.cos(c) * av]; if (duo > 0.01 && vb) for (let n = 0; n < 3; n++) w[n] += (vb[n] - w[n]) * 0.3 * duo; vise.x += (w[0] - vise.x) * (net ? 1 : kv); vise.y += (w[1] - vise.y) * (net ? 1 : kv); vise.z += (w[2] - vise.z) * (net ? 1 : kv); cam.position.copy(pos); cam.lookAt(vise);
}

const sable = (x, y, z, f) => { L.bouffee(x, y, z, f); vu('scene-sable'); };
/* ---------- les bulles d'air, en 3D dans le lagon ---------- */
const AIR = { n: 280, i: 0, m: null };
function air() { const n = AIR.n, c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 14, 32, 32, 30); q.addColorStop(0, 'rgba(210,245,255,.05)'); q.addColorStop(0.78, 'rgba(215,247,255,.28)'); q.addColorStop(0.93, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(23, 21, 6, 3.6, -0.7, 0, 7); g.fill();
  AIR.p = new Float32Array(n * 3).fill(-50); AIR.v = new Float32Array(n); AIR.g = new T3.BufferGeometry(); AIR.g.setAttribute('position', new T3.BufferAttribute(AIR.p, 3)); AIR.m = new T3.Points(AIR.g, new T3.PointsMaterial({ map: new T3.CanvasTexture(c), size: 0.022, transparent: true, depthWrite: false, opacity: 0.85 })); AIR.m.frustumCulled = false; AIR.m.renderOrder = 5; sc.add(AIR.m); }
function souffler(p, n, r) { if (!AIR.m || !p) return; vu(n > 9 ? 'scene-gerbe' : 'scene-bulles'); if (n > 7) n += elanVie(); semerAir(p, n, r); }
function semerAir(p, n, r) { for (let k = 0; k < n; k++) { const i = AIR.i++ % AIR.n; AIR.p[i * 3] = p[0] + (Math.random() - 0.5) * r; AIR.p[i * 3 + 1] = p[1] + (Math.random() - 0.5) * r; AIR.p[i * 3 + 2] = p[2] + (Math.random() - 0.5) * r; AIR.v[i] = 0.16 + Math.random() * 0.26; } }
function majAir(dt) { if (!AIR.m) return; for (let i = 0; i < AIR.n; i++) { if (AIR.v[i] <= 0) continue; AIR.p[i * 3] += Math.sin(E.t * 6 + i * 2.4) * 0.03 * dt; AIR.p[i * 3 + 1] += AIR.v[i] * dt; if (AIR.p[i * 3 + 1] > E.mer - 0.05) { AIR.v[i] = 0; AIR.p[i * 3 + 1] = -50; } } AIR.g.attributes.position.needsUpdate = true; }

/* ---------- les repères à l'écran : bulles et flèche ---------- */
let vProj = null;
function projeter(p) { vProj = vProj || new T3.Vector3(); vProj.set(p[0], p[1], p[2]).project(cam); return { x: (vProj.x + 1) / 2 * innerWidth, y: (1 - vProj.y) / 2 * innerHeight, devant: vProj.z < 1 }; }
const bulles = [];
function bulle(p, texte, coul) { const e = document.createElement('div'); e.className = 'bulle'; e.style.setProperty('--c', coul); e.innerHTML = '<i></i><span></span>'; e.lastChild.textContent = texte; $('#bulles').append(e); const b = { p, e, ox: 0 }; bulles.push(b); return b; }
function oter(b) { b.e.remove(); const i = bulles.indexOf(b); if (i >= 0) bulles.splice(i, 1); }
function viderBulles() { bulles.slice().forEach(oter); $('#fleche').hidden = true; }
/* les bulles restent entre le bandeau et le bas, et ne se recouvrent pas */
function placerBulles(cible) {
  const sv = $('#savoir'), W = innerWidth, H = innerHeight, mini = sv.hidden ? 130 : Math.min(innerHeight * 0.5, sv.getBoundingClientRect().bottom + 30), maxi = H - 130, pris = [];
  bulles.map(b => ({ b, q: projeter(b.p) })).sort((u, v) => (v.b.p === cible) - (u.b.p === cible)).forEach(o => { const q = o.q; /* le but à l'écran, et les trois réponses, se montrent toujours : ramenés au bord de la zone libre s'il le faut */
    if (q.devant && (o.b.r != null || (o.b.p === cible && q.x > 40 && q.x < W - 40 && q.y > 0 && q.y < H))) { q.x = borne(q.x, 63, W - 63); q.y = borne(q.y, mini + 1, maxi - 1); }
    const ok = q.devant && q.x > 62 && q.x < W - 62 && q.y > mini && q.y < maxi && !pris.some(a => Math.abs(a[0] - q.x) < (o.b.r != null ? 50 : 118) && Math.abs(a[1] - q.y) < (o.b.r != null ? 50 : 84)); o.b.e.style.display = ok ? '' : 'none'; if (ok) { pris.push([q.x, q.y]); o.b.e.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px)'; } });
  const f = $('#fleche'); if (!cible || !sv.hidden) { f.hidden = true; return; } const q = projeter(cible); if (q.devant && q.x > 40 && q.x < W - 40 && q.y > 0 && q.y < H) { f.hidden = true; return; }
  let dx = q.x - W / 2, dy = q.y - H / 2; if (!q.devant) { dx = -dx; dy = Math.abs(dy) + H; } const k = Math.min((W / 2 - 46) / Math.abs(dx || 1e-3), (H / 2 - 150) / Math.abs(dy || 1e-3)); f.hidden = false; f.style.transform = 'translate(' + (W / 2 + dx * k) + 'px,' + (H / 2 + dy * k) + 'px) rotate(' + Math.atan2(dy, dx) + 'rad)';
}
let ditT = 0; function dire(t, s) { if (CARNET) CARNET.ceder(); const d = $('#dit'); d.textContent = t; d.classList.add('vu'); ditT = s || 4; }
/* chaque quart de jauge franchi répond par quelques bulles d'air : on voit que l'on avance */
let palier = 0; const but = t => { $('#tS').textContent = t; }, jauge = v => { const p = Math.floor(borne(v, 0, 1) * 4 + 1e-6); if (p > palier && p < 4 && E.moi >= 0) { souffler(mpos(), 5, 0.08); if (E.t - evT > 0.4) ev('trouve'); } palier = p; $('#jauge i').style.width = Math.round(borne(v, 0, 1) * 100) + '%'; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), distH = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/* un point autour de nous, devant de préférence, hors du corail */
function autour(d0, d1, hauteur, angle, loin) { const m = mpos(), c = L.vie.cap[E.moi]; let mieux = null, mn = -99; const O = L.vie.obstacles(); for (let k = 0; k < (loin ? 26 : 14); k++) { const a = c + (angle == null ? (Math.random() - 0.5) * 2.6 : angle) + (k > 6 ? (Math.random() - 0.5) * 5 : 0), d = d0 + Math.random() * (d1 - d0), x = borne(m[0] + Math.sin(a) * d, -17, 17), z = borne(m[2] + Math.cos(a) * d, -14, 26), y = Math.min(E.mer - 0.16, toit(x, z) + hauteur), n = Math.min(O ? O.pres(x, y, z, 0.4) : 0.2, 0.2) - (loin ? loin([x, y, z]) : 0); if (n > mn) { mn = n; mieux = [x, y, z]; } } return mieux; }
const colonies = (x, z, r) => L.decor.proches(x, z, r).filter(c => c.h > 0.14 && !/^(dalle|mort)/.test(c.type));
/* à quelle distance q passe du chemin qui va de a à b */
function surChemin(a, b, q) { const x = b[0] - a[0], z = b[2] - a[2], t = borne(((q[0] - a[0]) * x + (q[2] - a[2]) * z) / (x * x + z * z || 1), 0, 1); return Math.hypot(a[0] + x * t - q[0], a[2] + z * t - q[2]); }
/* où le poisson se cache : le creux d'une colonie de corail assez haute */
function abriProche(x, z, min) { let l = []; for (let r = 2; r <= 14 && !l.length; r += 3) l = colonies(x, z, r).filter(c => Math.hypot(c.x - x, c.z - z) > (min || 0) && Math.abs(c.x) < 17 && c.z > -14 && c.z < 26); l.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); const c = l[0]; if (!c) return null; return { c, p: [c.x, Math.min(E.mer - 0.14, c.y + c.h + 0.1), c.z] }; }
function aLAbri(m) { return colonies(m[0], m[2], 0.8).some(c => Math.hypot(c.x - m[0], c.z - m[2]) < c.r + 0.28 && m[1] < c.y + c.h + 0.32); }

/* ---------- les six missions ---------- */
function creerMission(v, k, dur) {
  const j = { k, fautes: 0, cible: null, fait: 0 }, f = petit(v), regime = [...new Set([...(f.mange || adulte(v).mange || 'p')])], nom = nomCourt(f);
  if (k === 'manger') {
    const n = 4 + Math.floor(v / 3) + (dur ? 1 : 0), taille0 = CORPS.but, autres = Object.keys(PROIES).filter(x => !regime.includes(x) && x !== 'n'); let bons = [], faux = [], att = 0;
    const poser = (bon, pres) => { const liste = bon ? regime : autres, c = liste[Math.floor(Math.random() * liste.length)], p = autour(pres ? 0.5 : 0.9, pres ? 0.7 : 2.6, c === 'p' || c === 'x' || c === 'n' ? (pres ? 0.25 : 0.45) : 0.12, pres ? 0 : null, q => {
      /* jamais deux repères l'un sur l'autre, ni un piège posé sur le chemin d'une bonne proie */
      const m = mpos(); let g = 0; for (const o of bons.concat(faux)) { const e = distH(q, o.p); if (e < 0.75) g += 0.75 - e; if (o.bon !== bon) g += Math.max(0, 0.42 - surChemin(m, bon ? q : o.p, bon ? o.p : q)); } return g; }), b = bulle(p, PROIES[c], COULEURS[c]); Object.assign(b, { bon, c, t: 0 }); (bon ? bons : faux).push(b); if (c === 'p') L.nourrir(p[0], p[1], p[2]); else sable(p[0], p[1] - 0.05, p[2], 0.5); };
    but('Mange : ' + regime.map(c => PROIES[c]).join(', ')); dire('Tu es un jeune : ' + nom + '. Va seulement vers ce que tu manges.', 6); poser(true, true); poser(true); poser(false); poser(false);
    j.aimant = () => j.cible; j.maj = dt => { att += dt; const m = mpos();
      bons.concat(faux).forEach(b => { b.t += dt; const d = dist(m, b.p); if (d < (b.bon ? 0.2 : 0.13) + L.vie.longueur[E.moi] * (b.bon ? 0.6 : 0.4) && (b.bon || b.t > 1)) { oter(b); (b.bon ? bons : faux).splice((b.bon ? bons : faux).indexOf(b), 1); if (b.bon) { j.fait++; CORPS.but = taille0 + 0.07 * j.fait / n; ev('bonne'); souffler(b.p, 9, 0.1); dire('Miam, ' + PROIES[b.c] + ' !', 2); sable(b.p[0], b.p[1], b.p[2], 0.6); if (j.fait === 1 && BANC.peut('guide')) dire(BANC.nom(0) + ' file devant : il te montre où manger.', 3); } else { j.fautes++; ev('erreur'); sable(b.p[0], b.p[1], b.p[2], 0.8); dire(b.c === 'x' || b.c === 'm' ? 'Pas pour ta petite bouche.' : 'Beurk ! Ton espèce ne mange pas ça : ' + PROIES[b.c] + '.', 3); } } else if ((b.t > 25 && b.p !== j.cible) || distH(m, b.p) > 6) { oter(b); (b.bon ? bons : faux).splice((b.bon ? bons : faux).indexOf(b), 1); } });
      if (bons.length < 2) poser(true); if (faux.length < 2 && att > 3) { att = 0; poser(false); }
      let c = null; bons.forEach(b => { if (!c || dist(m, b.p) < dist(m, c)) c = b.p; }); j.cible = c; jauge(j.fait / n); return j.fait >= n; };
  } else if (k === 'abri') {
    const n = 2 + (v > 5 ? 1 : 0), Tm = 9, V0 = dur ? 2.3 : 1.9; let phase = 'calme', t = 0, a = null, dir = null, prof_ = null, qy = -0.5, cacheT = 0, peurT = 0;
    const annonce = () => { const m = mpos(); t = 0; a = abriProche(m[0], m[2], 0.6) || abriProche(m[0], m[2], 0); if (!a) return; phase = 'alerte'; dir = null; cacheT = 0; dire('Un requin corail approche ! Glisse vers le corail et ne bouge plus.', 5); but('Cache-toi dans le corail (' + (j.fait + 1) + ' / ' + n + ')'); ev('trouve'); SON.taire(true); j.bulle = bulle(a.p, 'abri', '#8fe39a'); };
    /* il passe de côté, derrière l'abri vu de l'œil : on le voit arriver, longer le corail et repartir */
    const route = () => { let x = a.p[0] - pos.x, z = a.p[2] - pos.z; const d = Math.hypot(x, z) || 1, s = Math.random() < 0.5 ? 1 : -1; x /= d; z /= d; prof_ = [x, z]; dir = [z * s, -x * s]; qy = Math.min(E.mer - 0.3, a.p[1] + 0.15); ditT = Math.min(ditT, 0.6); };  /* le message s'efface : on regarde passer le requin */
    but('Regarde bien autour de toi…'); dire('Les chasseurs passent. Le corail est ta maison.', 4);
    j.aimant = () => phase === 'calme' || !j.cible || distH(mpos(), j.cible) > 0.5 ? null : j.cible;
    j.maj = dt => { t += dt; const m = mpos();
      if (phase === 'calme' && t > 2.2) annonce();
      else if (phase !== 'calme') { j.cible = a.p; const cache = aLAbri(m) && immobile(); if (cache && cacheT > 0.5 && !a.vu) { a.vu = true; ev('trouve'); souffler(m, 5, 0.06); } cacheT = cache ? cacheT + dt : 0;
        if (phase === 'alerte' && cacheT > 0.8 && t < Tm - 4) t = Tm - 4;  /* bien caché tôt : on n'attend pas pour rien */
        if (t > Tm - 4) { if (!dir) { route(); vu('scene-requin'); } const s = (t - Tm) * V0, qx = a.p[0] + dir[0] * s + prof_[0] * 0.95, qz = a.p[2] + dir[1] * s + prof_[1] * 0.95; qy += (Math.min(E.mer - 0.3, toit(qx, qz) + 0.3) - qy) * Math.min(1, dt * 1.8); requin.G.visible = true; requin.G.position.set(qx, qy, qz); requin.G.rotation.y = Math.atan2(dir[0], dir[1]); requin.mix.update(dt); peurT -= dt; if (peurT < 0) { peurT = 0.5; L.effrayer(qx, qy, qz, 1.4); } }
        if (phase === 'alerte') { jauge(t / Tm); but(cache ? 'Caché ! Ne bouge plus.' : 'Cache-toi dans le corail (' + (j.fait + 1) + ' / ' + n + ')'); if (t >= Tm) { phase = 'passe'; if (!j.note) { j.note = true; CARNET.bete('requin'); } if (cache) { j.fait++; ev('bonne'); souffler(m, 10, 0.12); dire('Il ne t\'a pas vu. Bravo !', 3); } else if (!j.serre && BANC.peut('masse')) { j.serre = true; j.fait++; BANC.serrer(); ev('bonne'); souffler(m, 14, 0.2); dire('Ton banc s\'est serré autour de toi : le requin n\'a pas su lequel regarder.', 4.5); } else { const parti = BANC.egarer(); j.fautes++; ev('erreur'); E.elan = 0.5; souffler(m, 16, 0.2); dire('Ouf, il t\'a frôlé ! ' + (parti ? parti + ' a filé de peur. Tu vas le retrouver.' : 'La prochaine fois, colle-toi au corail.'), 4.5); } } }
        else if (t > Tm + 3.4) { requin.G.visible = false; SON.taire(false); if (j.bulle) oter(j.bulle); j.cible = null; phase = 'calme'; t = 0; jauge(0); if (j.fait < n) but('Regarde bien autour de toi…'); return j.fait >= n; } }
      return false; };
    j.fin = () => { requin.G.visible = false; SON.taire(false); };
  } else if (k === 'station') {
    const D = L.decor.nettoyage, pst = [D.x, Math.min(E.mer - 0.15, D.y + D.h + 0.16), D.z], soigne = VIES[v][0] === 'labroides-dimidiatus';
    if (soigne) { const n = 4; const nouveau = () => { const p = autour(0.8, 2, 0.35); j.b = bulle(p, 'client', COULEURS.n); j.cible = p; }; but('C\'est toi le nettoyeur : va vers tes clients'); dire('Tu es un labre nettoyeur. Les autres poissons comptent sur toi.', 6); nouveau(); let tient = 0; j.aimant = () => j.cible; j.maj = dt => { const m = mpos(); tient = dist(m, j.cible) < 0.4 ? tient + dt : 0; jauge((j.fait + Math.min(1, tient / 1.5)) / n); if (tient >= 1.5) { tient = 0; souffler(j.cible, 8, 0.1); oter(j.b); j.fait++; ev('bonne'); dire('Client content ! Il repart sans parasites.', 2.5); if (j.fait < n) nouveau(); } return j.fait >= n; }; }
    else { j.cible = pst; j.b = bulle(pst, 'station de nettoyage', '#d9d9d9'); but('Va à la station du labre nettoyeur'); dire('Des parasites te grattent. Va voir le labre nettoyeur, puis ne bouge plus.', 6); L.inviter && L.inviter(); const n = dur ? 6 : 4.5; j.aimant = () => pst; j.maj = dt => { const m = mpos(), ici = distH(m, pst) < 0.9 && Math.abs(m[1] - pst[1]) < 0.7; if (ici && !j.la) { j.la = true; ev('trouve'); souffler(m, 6, 0.1); } if (ici && immobile()) { j.fait += dt; but('Ne bouge plus, il te nettoie…'); } else { j.fait = Math.max(0, j.fait - dt * 0.5); but(ici ? 'Lâche l\'écran et reste tranquille' : 'Va à la station du labre nettoyeur'); } jauge(j.fait / n); return j.fait >= n; }; }
  } else if (k === 'sachet') {
    const s = autour(1, 1.4, 0.3, 0), m0 = mpos(); const u = Math.atan2(s[0] - m0[0], s[2] - m0[2]), long = dur ? 5 : 3.6; let bx = borne(s[0] + Math.sin(u) * long, -16, 16), bz = borne(s[2] + Math.cos(u) * long, -13, 25); if (distH([bx, 0, bz], s) < 2) { bx = borne(s[0] - Math.sin(u) * long, -16, 16); bz = borne(s[2] - Math.cos(u) * long, -13, 25); }
    const bouee = [bx, Math.min(E.mer - 0.2, toit(bx, bz) + 0.3), bz], d0 = distH(s, bouee), p = s.slice(); let vx = 0, vz = 0;
    j.b = bulle(bouee, 'bouée du plongeur', '#ffd166'); j.bs = bulle(p, 'sachet', '#ffffff'); sachet.G.visible = true; but('Pousse le sachet jusqu\'à la bouée'); dire('Un sachet plastique ! Ne le mange pas. Pousse-le vers la bouée : le plongeur le ramassera.', 7);
    j.cible = p; j.pousser = () => [p, bouee]; j.aimant = () => null; j.maj = dt => { const m = mpos(), r = 0.3 + L.vie.longueur[E.moi] * 0.6, dx = p[0] - m[0], dz = p[2] - m[2], d = Math.hypot(dx, dz);
      if (d < r && Math.abs(p[1] - m[1]) < 0.55) { if (!j.touche) { j.touche = true; ev('trouve'); souffler(p, 6, 0.12); } const gx = bouee[0] - p[0], gz = bouee[2] - p[2], g = Math.hypot(gx, gz) || 1; const f = BANC.peut('pousse') ? 1.5 : 1; if (f > 1 && !j.aide_) { j.aide_ = true; dire('Ton banc pousse avec toi !', 3); } vx += (dx / (d || 1) * 0.5 + gx / g * 0.7) * dt * 4 * f; vz += (dz / (d || 1) * 0.5 + gz / g * 0.7) * dt * 4 * f; }
      const vm = Math.hypot(vx, vz), vx_ = BANC.peut('pousse') ? 1.1 : 0.8; if (vm > vx_) { vx *= vx_ / vm; vz *= vx_ / vm; } p[0] += vx * dt; p[2] += vz * dt; vx *= Math.exp(-dt * 1.4); vz *= Math.exp(-dt * 1.4); p[1] += (Math.min(E.mer - 0.16, toit(p[0], p[2]) + 0.24) - p[1]) * Math.min(1, dt * 1.5);
      sachet.G.position.set(p[0], p[1] + 0.02 * Math.sin(E.t * 2), p[2]); sachet.G.rotation.set(0.25 * Math.sin(E.t * 1.3), E.t * 0.3, 0.2 * Math.cos(E.t * 0.9)); j.cible = d < 0.6 ? bouee : p; const reste = distH(p, bouee); jauge(1 - reste / d0); return reste < 0.45; };
    j.fin = ok => { sachet.G.visible = false; if (ok) geste('gardien', 'Un sachet sorti du lagon'); };
  } else if (k === 'nuit') {
    nuit(true); const m0 = mpos(), a = abriProche(m0[0], m0[2], 2.5) || abriProche(m0[0], m0[2], 0) || abriProche(ZONES.j[0], ZONES.j[1], 0), rq = { t: 0, y: -0.5, p: 0 }; j.b = bulle(a.p, 'ton abri', '#9fe3ff'); j.cible = a.p; let t = 0; const n = dur ? 9 : 7;
    but('La nuit tombe : rejoins ton abri'); dire('La nuit, les chasseurs sortent. Va dormir dans ton abri.', 6); j.aimant = () => a.p;
    j.maj = dt => { t += dt; const m = mpos(), ici = aLAbri(m) && distH(m, a.p) < 1; if (ici && !j.la) { j.la = true; ev('trouve'); souffler(m, 5, 0.06); } if (ici && immobile()) { j.fait += dt; but('Chut… tu t\'endors.'); } else { but('La nuit tombe : rejoins ton abri'); j.fait = Math.max(0, j.fait - dt); }
      /* le chasseur arrive du noir et tourne autour de l'abri */
      if (j.fait > 1) { rq.t += dt; const an = 2.2 + rq.t * 0.5, r0 = 1.5 + 6 * Math.exp(-rq.t * 0.7), qx = a.p[0] + Math.sin(an) * r0, qz = a.p[2] + Math.cos(an) * r0; rq.y += (Math.min(E.mer - 0.3, toit(qx, qz) + 0.3) - rq.y) * Math.min(1, dt * 1.8); requin.G.visible = true; requin.G.rotation.y = rq.x == null ? an + Math.PI / 2 : Math.atan2(qx - rq.x, qz - rq.z); requin.G.position.set(qx, rq.y, qz); rq.x = qx; rq.z = qz; requin.mix.update(dt); SON.taire(true); } else requin.G.visible = false;
      jauge(j.fait / n); return j.fait >= n; };
    j.fin = () => { requin.G.visible = false; SON.taire(false); nuit(false); };
  } else {
    const g = adulte(v); let n = 3, pts = [];
    for (let i = 0; i < n; i++) { const p = autour(1.2 + i * 1.3, 2 + i * 1.3, 0.3, (i - 1) * 0.9); pts.push(bulle(p, 'courant de vie ' + (i + 1), '#ffd166')); }
    but('Traverse les trois courants pour grandir'); dire('Tu as bien vécu. Il est temps de devenir grand.', 5); j.cible = pts[0].p; j.aimant = () => j.cible;
    j.maj = dt => { const m = mpos(); if (pts.length && dist(m, pts[0].p) < 0.45) { sable(pts[0].p[0], pts[0].p[1], pts[0].p[2], 1); souffler(pts[0].p, 14, 0.3); oter(pts.shift()); j.fait++; ev('bonne'); } j.cible = pts.length ? pts[0].p : null; jauge(j.fait / n);
      if (j.fait < n) return false;
      const avant = j.mue || 0; j.mue = avant + dt; if (!avant) $('#voile').classList.add('vu');
      if (!j.adulte && j.mue > 0.6) { j.adulte = true; etre(g.id, m[0], m[2]); $('#voile').classList.remove('vu'); souffler(mpos(), 30, 0.5); dire('Regarde-toi ! Adulte, tu mesures environ ' + g.cm + ' cm et ta robe a changé.', 5.5); but(g.nom + ', ' + g.latin); }
      return j.mue > 6; };
    j.fin = () => $('#voile').classList.remove('vu');
  }
  return j;
}

/* ---------- les rencontres : une tortue, une raie, un banc de capucins passe entre deux missions ----------
   On nage dans le sillage : la jauge monte. Rien à perdre : si on ne suit pas, l'animal s'en va et la nage continue. Il repart pendant que la mission suivante commence. */
const BETES = {}, VIS = { b: null, sac: [], dans: lsGet('kw:grandir:visites', null) ? 2 : 0 };
function groupe(id) { const V = L.vie, g = V.groupes.filter(g => V.especes[g.e].f.id === id).sort((a, b) => (b.fin - b.debut) - (a.fin - a.debut))[0]; if (!g || g.fin - g.debut < 3) throw new Error('banc trop petit'); return { g }; }
function choisirVisite() { if (!VIS.sac.length) VIS.sac = Object.keys(VISITES).sort(() => Math.random() - 0.5); const i = VIS.sac.findIndex(k => BETES[k] && k !== VIS.dernier); if (i < 0) { VIS.sac = []; return null; } return VIS.dernier = VIS.sac.splice(i, 1)[0]; }
/* l'animal choisit sa route : il évite le corail haut et le bord du lagon, et attend un peu celui qui le suit */
function arriver(k) {
  const m = mpos(), w = VISITES[k], a = Math.atan2(vise.x - pos.x, vise.z - pos.z), s = Math.random() < 0.5 ? 1 : -1; let x = m[0], z = m[2], mx = 9;
  for (let n = 0; n < 9; n++) { const u = a + s * (1.75 + (n % 3) * 0.3), d = 2.6 + 0.35 * n, px = borne(m[0] + Math.sin(u) * d, -17.5, 17.5), pz = borne(m[2] + Math.cos(u) * d, -14.5, 26.5), h = toit(px, pz) - (Math.hypot(px - m[0], pz - m[2]) > 2.2 ? 0 : -2); if (h < mx) { mx = h; x = px; z = pz; } }
  const b = { k, w, x, z, y: borne(toit(x, z) + w.haut, -9, -0.25), cap: Math.atan2(m[0] - x, m[2] - z), but: 0, t: 0, choix: 0, v: w.v, phase: 'vient', pas: -1, suivi: 0, cote: s, roul: 0 }; b.but = b.cap;
  if (BETES[k].g) { const g = BETES[k].g, V = L.vie; for (let i = g.debut; i < g.fin; i++) { const n = i - g.debut, q = n * 2.39996, d = 0.16 * Math.sqrt(n + 0.5); V.x[i] = x + Math.sin(q) * d; V.z[i] = z + Math.cos(q) * d; V.y[i] = Math.min(E.mer - 0.16, toit(V.x[i], V.z[i]) + 0.2 + 0.03 * (n % 5)); V.cap[i] = b.cap; V.peur[i] = 0; V.cache[i] = 0; V.etat[i] = 0; } } else { const G = BETES[k].G; G.position.set(x, b.y, z); G.rotation.set(0, b.cap, 0); G.visible = true; BETES[k].geste('nage'); }
  VIS.b = b; vu('scene-visiteur'); return b;
}
function majVisiteur(dt) {
  const b = VIS.b; if (!b || !dt) return; b.t += dt; const m = mpos(), w = b.w, B = BETES[b.k], d = Math.hypot(m[0] - b.x, m[2] - b.z);
  b.choix -= dt; if (b.choix <= 0) { b.choix = 0.4; const vers = b.phase === 'vient' ? Math.atan2(m[0] + Math.sin(b.cap) * 1.6 + b.cote * Math.cos(b.cap) * 0.7 - b.x, m[2] + Math.cos(b.cap) * 1.6 - b.cote * Math.sin(b.cap) * 0.7 - b.z) : b.cap; let mieux = b.cap, mn = 99;
    for (let n = -3; n <= 3; n++) { const u = b.cap + n * 0.3; let c = Math.abs(Math.atan2(Math.sin(u - vers), Math.cos(u - vers))) * 0.22 + Math.abs(n) * 0.015; for (const q of [0.7, 1.5, 2.6]) { const x = b.x + Math.sin(u) * q, z = b.z + Math.cos(u) * q; c += Math.max(0, toit(x, z) + w.haut * 0.7 + 0.3) * 1.4 / q; if (Math.abs(x) > 16.5 || z < -13.5 || z > 25.5) c += 0.9 / q; } if (c < mn) { mn = c; mieux = u; } } b.but = mieux; }
  if (b.phase === 'vient' && (d < 1.3 || b.t > 9)) b.phase = 'passe';
  const e = Math.atan2(Math.sin(b.but - b.cap), Math.cos(b.but - b.cap)), tour = borne(e * 1.6, -0.75, 0.75); b.cap += tour * dt; b.roul += (tour * -0.45 - b.roul) * Math.min(1, dt * 2);
  const pose = b.pas === 1, vv = (b.phase === 'vient' ? w.v * 1.5 : b.phase === 'part' ? w.v * 1.25 : pose ? w.v * 0.35 : d > 1.7 ? w.v * 0.3 : w.v); b.v += (vv - b.v) * Math.min(1, dt * 1.5); b.x += Math.sin(b.cap) * b.v * dt; b.z += Math.cos(b.cap) * b.v * dt;
  if (B.g) { const g = B.g, q = 0.75; g.x = b.x; g.zz = b.z; g.hx = g.bx = b.x + Math.sin(b.cap) * q; g.hz = g.bz = b.z + Math.cos(b.cap) * q; g.but = 'route'; g.t = 0; g.alt = 0.3; let x = 0, y = 0, z = 0, n = g.fin - g.debut; for (let i = g.debut; i < g.fin; i++) { x += L.vie.x[i]; y += L.vie.y[i]; z += L.vie.z[i]; } b.vrai = [x / n, y / n, z / n]; }
  else { const h = Math.max(toit(b.x, b.z), toit(b.x + Math.sin(b.cap) * 0.6, b.z + Math.cos(b.cap) * 0.6)), y = Math.min(E.mer - 0.2, pose && w.pose === 'respire' ? -0.2 : h + (pose && w.pose === 'fouille' ? w.bas : w.haut)), dy = borne((y - b.y) * 0.9, -0.3, 0.3); b.y += dy * dt; B.G.position.set(b.x, b.y, b.z); B.G.rotation.set(-Math.atan2(dy, Math.max(b.v, 0.25)) * 0.7, b.cap, b.roul); B.mix.update(dt); b.vrai = [b.x, b.y, b.z];
    if (pose && w.pose === 'fouille') { b.sab = (b.sab || 0) - dt; if (b.sab < 0) { b.sab = 0.6; sable(b.x + Math.sin(b.cap) * 0.5, L.relief.sol(b.x, b.z) + 0.03, b.z + Math.cos(b.cap) * 0.5, 1); } }
    /* il est solide : on glisse le long, on ne le traverse pas */
    const i = E.moi, V = L.vie, r = w.rayon + V.longueur[i] * 0.4, dx = V.x[i] - b.x, dz = V.z[i] - b.z, q = Math.hypot(dx, dz) || 1e-3; if (q < r && Math.abs(V.y[i] - b.y) < 0.22) { const k = Math.min(r - q, 0.9 * dt); V.x[i] += dx / q * k; V.z[i] += dz / q * k; } }
  if (b.phase === 'part' && ((b.fin = (b.fin || 0) + dt) > 14 || (d > 7 && b.fin > 3))) renvoyer();
}
function renvoyer() { const b = VIS.b; if (!b) return; VIS.b = null; const B = BETES[b.k]; if (B.G) B.G.visible = false; else B.g.t = -1; }
function creerRencontre(k, apres) {
  const j = { rencontre: true, fautes: 0, fait: 0, cible: null }, w = VISITES[k], C = lsGet('kw:grandir:visites', {}), n = 7, b = arriver(k); let t = 0;
  $('#tT').textContent = 'Une rencontre'; but(w.but); dire(w.voir, 4.5); ev('trouve'); j.apres = apres; const p = [b.x, b.y, b.z]; j.cible = p; j.b = bulle(p, w.nom, '#ffd166');
  j.aimant = () => p; j.maj = dt => { t += dt; const m = mpos(), v = b.vrai || p, dx = m[0] - v[0], dz = m[2] - v[2], c = Math.cos(b.cap) * dx - Math.sin(b.cap) * dz; if (Math.abs(c) > 0.25) b.cote = Math.sign(c);
    /* la place du suiveur : à côté, un peu en arrière */
    const e = w.fichier ? w.rayon + 0.2 : 0.1, ar = w.fichier ? 0.5 : 0.25; p[0] = v[0] + b.cote * Math.cos(b.cap) * e - Math.sin(b.cap) * ar; p[1] = Math.min(E.mer - 0.16, Math.max(v[1], toit(v[0], v[2]) + 0.14)); p[2] = v[2] - b.cote * Math.sin(b.cap) * e - Math.cos(b.cap) * ar;
    const d = dist(m, p), avec = j.avec = d < 0.95; if (avec) { if (!b.suivi) { dire(w.avec, 3); ev('trouve'); } b.suivi += dt; j.fait += dt; if (b.phase === 'vient') b.phase = 'passe'; } j.b.e.classList.toggle('avec', avec); but(avec ? w.sillage : w.but); jauge(j.fait / n);
    if (b.pas < 1 && j.fait > n * 0.45) { b.pas = 1; b.pt = 3.2; ev('trouve'); if (w.pose) { dire(w.ditPose, 3.5); if (BETES[k].geste) BETES[k].geste(w.pose === 'fouille' ? 'fouille' : 'plane'); } } else if (b.pas === 1 && (b.pt -= dt) < 0) { b.pas = 2; if (BETES[k].geste) BETES[k].geste('nage'); }
    if (j.fait >= n) { j.gagne = true; return true; } return t > 24; };
  j.fin = () => { b.phase = 'part'; b.pas = 2; if (BETES[k].geste) BETES[k].geste('nage'); if (j.gagne) { C[k] = (C[k] || 0) + 1; lsSet('kw:grandir:visites', C); if (k !== 'banc') CARNET.bete(k); } j.dit = w.faits[((C[k] || 1) - 1) % w.faits.length]; };
  return j;
}

/* ---------- un petit à aider : perdu, caché ou pris sous un sachet ; aidé, il rejoint le banc ---------- */
function creerAide(sorte, apres) {
  const o = BANC.aide(sorte), w = AIDES[o.sorte], a = o.a, V = L.vie, j = { aide: true, k: 'aide', apres, fautes: 0, fait: 0, cible: null }, p = [0, 0, 0], n = o.sorte === 'coince' ? 1 : 2.6, q = a.q; let t = 0, c, froid = 0, joint = 0, s = null, vx = 0, vz = 0;
  const m0 = mpos(), va = () => { p[0] = V.x[a.i]; p[1] = V.y[a.i]; p[2] = V.z[a.i]; };
  if (o.sorte === 'cache') { const b = abriProche(m0[0], m0[2], 1.1) || abriProche(m0[0], m0[2], 0); c = b ? [b.p[0], b.p[1] - 0.05, b.p[2]] : autour(1.3, 1.9, 0.2, 0.3); }
  else c = autour(1.3, 2, o.sorte === 'coince' ? 0.16 : 0.3, 0.35);
  BANC.poser(a, c[0], c[1], c[2]); va(); j.cible = p; j.b = bulle(p, o.nom, '#8fe39a');
  if (o.sorte === 'coince') { s = [c[0], c[1] + 0.05, c[2]]; const u = Math.atan2(c[0] - m0[0], c[2] - m0[2]); sachet.G.visible = true; j.pousser = () => [s, [c[0] + Math.sin(u) * 1.6, c[1], c[2] + Math.cos(u) * 1.6]]; }
  $('#tT').textContent = o.retour ? 'Un petit retrouvé' : 'Quelqu\'un a besoin de toi'; but(w.but); dire(o.retour ? 'C\'est ' + o.nom + ', ton petit égaré ! Va le chercher.' : w.voir, 5); ev('trouve');
  j.aimant = () => joint ? null : p;
  const gagne = m => { joint = 0.01; j.gagne = true; const k = BANC.accueillir(a), pv = Object.values(POUVOIRS).find(x => x.n === k); if (j.b) { oter(j.b); j.b = null; } j.cible = null; ev('bonne'); souffler(p, 14, 0.12); but('Ton banc : ' + k + ' sur ' + AMIS.length); dire(o.nom + ' nage avec toi maintenant !', 2.6); j.dit = pv && !o.retour ? pv.dit : w.fait; j.plein = k === AMIS.length && !o.retour; };
  j.maj = dt => { t += dt; va(); const m = mpos(), d = dist(m, p), l = V.longueur[a.i];
    if (joint) { joint += dt; jauge(1); if (s) { s[1] = Math.min(E.mer - 0.1, s[1] + 0.3 * dt); sachet.G.position.set(s[0], s[1], s[2]); } return joint > 2.6; }
    if (o.sorte === 'perdu') { froid -= dt; if (d < 1.1 && E.elan > 0 && froid <= 0) { froid = 2.2; c = autour(0.8, 1.2, 0.3) || c; j.fait = 0; dire(w.peur, 2.6); souffler(p, 5, 0.06); }
      const pres = d < 0.55 && froid <= 0, u = E.t * 1.9; if (pres) { if (!j.la) { j.la = true; ev('trouve'); } j.fait += dt; q.x = m[0] + Math.sin(V.cap[E.moi] + 1.3) * 0.16; q.z = m[2] + Math.cos(V.cap[E.moi] + 1.3) * 0.16; q.y = m[1]; q.cap = V.cap[E.moi]; } else { q.x = c[0] + Math.sin(u) * 0.13; q.z = c[2] + Math.cos(u) * 0.13; q.y = c[1] + 0.03 * Math.sin(u * 0.7); q.cap = u + Math.PI / 2; } q.v = froid > 1 ? 0.9 : 0.4; q.fond = pres ? V.vitesse[E.moi] : 0.18; but(pres ? w.pres : w.but); }
    else if (o.sorte === 'cache') { const pres = d < 0.75, calme = pres && immobile(); if (pres && !j.la) { j.la = true; ev('trouve'); } j.fait = calme ? j.fait + dt : Math.max(0, j.fait - dt * 0.6); const k = borne(j.fait / n, 0, 1); q.x = c[0] + (m[0] - c[0]) * 0.55 * k + 0.004 * Math.sin(E.t * 21); q.z = c[2] + (m[2] - c[2]) * 0.55 * k + 0.004 * Math.cos(E.t * 19); q.y = c[1] + 0.06 * k; q.cap = Math.atan2(m[0] - p[0], m[2] - p[2]); q.v = 0.25; q.fond = 0; but(calme ? w.pres : pres ? 'Lâche l\'écran et reste tranquille' : w.but); }
    else { const dx = s[0] - m[0], dz = s[2] - m[2], e = Math.hypot(dx, dz) || 1e-3, touche = e < 0.28 + V.longueur[E.moi] * 0.6 && Math.abs(s[1] - m[1]) < 0.5; if (touche) { if (!j.la) { j.la = true; ev('trouve'); souffler(s, 6, 0.12); } vx += dx / e * dt * 1.5; vz += dz / e * dt * 1.5; } s[0] += vx * dt; s[2] += vz * dt; vx *= Math.exp(-dt * 1.8); vz *= Math.exp(-dt * 1.8); s[1] += (Math.min(E.mer - 0.16, toit(s[0], s[2]) + 0.2) - s[1]) * Math.min(1, dt * 1.5);
      sachet.G.position.set(s[0], s[1] + 0.012 * Math.sin(E.t * 2.4), s[2]); sachet.G.rotation.set(0.2 * Math.sin(E.t * 1.3), E.t * 0.25, 0.15 * Math.cos(E.t)); q.x = c[0] + 0.012 * Math.sin(E.t * 9); q.z = c[2] + 0.012 * Math.cos(E.t * 11); q.y = c[1] - 0.05; q.v = 0.3; q.fond = 0.05; q.cap = E.t * 0.8; j.fait = borne(Math.hypot(s[0] - c[0], s[2] - c[2]) / 0.5, 0, 1); but(touche ? w.pres : w.but); }
    V.accompagner(a.i, q); jauge(j.fait / n); if (j.fait >= n) { gagne(m); return false; } return t > 45; };
  j.fin = () => { if (s) sachet.G.visible = false; if (!j.gagne) BANC.liberer(a); };
  return j;
}

/* ---------- la question du lagon : posée dans l'eau, trois bulles, on nage vers la bonne ---------- */
function creerQuestion(v) {
  const g = adulte(v), regime = [...(g.mange || '')].map(c => PROIES[c]).join(', '), nq = lsGet('kw:grandir:q', 0), sv = $('#savoir'), LET = ['A', 'B', 'C'], CO = ['#ffd166', '#9fe3ff', '#ffb3a1'];
  let q; if (v % 3 === 0 && regime) q = ['Que mange l\'adulte : ' + g.nom + ' ?', regime, Object.keys(PROIES).filter(c => !(g.mange || '').includes(c)).slice(v % 4, v % 4 + 2).map(c => PROIES[c]), 'Devenu grand, il vit ' + [...g.zones].map(z => LIEU[z]).filter(Boolean).join(', ') + '.'];
  else { q = QUESTIONS[nq % QUESTIONS.length]; lsSet('kw:grandir:q', nq + 1); }  /* les questions passent à leur tour : toutes sont posées */
  const rep = [q[1], ...q[2]].map((t, i) => [t, i]).sort(() => Math.random() - 0.5), ec = cam.aspect < 0.8 ? 0.3 : 0.5; let vieux = 0;
  const place = i => { const m = mpos(), c = L.vie.cap[E.moi], O = L.vie.obstacles(); let mieux = null, mn = -9; for (let k = 0; k < 12; k++) { const a = c + 0.2 + (1 - i) * ec, d = 1.25 + k * 0.1, x = borne(m[0] + Math.sin(a) * d, -18, 18), z = borne(m[2] + Math.cos(a) * d, -15, 27), y = Math.min(E.mer - 0.16, Math.max(m[1] - 0.12, toit(x, z) + 0.16)), s = Math.min(O ? O.pres(x, y, z, 0.3) : 0.2, 0.15) - k * 0.004; if (s > mn) { mn = s; mieux = [x, y, z]; } } return mieux; };
  const j = { savoir: true, fautes: 0, cible: null, fait: 0, fini: 0, bs: [] };
  rep.forEach((r, i) => { const b = bulle(place(i), '', CO[i]); b.e.classList.add('lettre'); b.e.firstChild.textContent = LET[i]; b.e.lastChild.remove(); j.bs.push(Object.assign(b, { r: i, bon: r[1] === 0 })); });
  sv.innerHTML = '<b>' + esc(q[0]) + '</b><div>' + rep.map((r, i) => '<button type="button" data-r="' + i + '" style="--c:' + CO[i] + '"><i>' + LET[i] + '</i>' + esc(r[0]) + '</button>').join('') + '</div>'; sv.hidden = false; $('#dit').classList.remove('vu'); ditT = 0;
  but('Nage vers la bonne bulle'); j.cible = j.bs[1].p; j.aimant = () => j.cible && dist(mpos(), j.cible) < 0.55 ? j.cible : null;
  const choisir = i => { const b = j.bs.find(x => x.r === i); if (!b || j.fini) return; const l = sv.querySelector('[data-r="' + i + '"]'); j.bs.splice(j.bs.indexOf(b), 1); souffler(b.p, 14, 0.2); oter(b);
    if (b.bon) { j.fini = 0.01; ev('bonne'); addLetchis(1); geste('langue', 'Une question sur le lagon réussie'); j.bs.slice().forEach(oter); j.bs = []; j.cible = null; sv.innerHTML = '<b>Oui : ' + esc(q[1]) + '</b><p>' + esc(q[3]) + '</p>'; but('Une nouvelle vie se prépare…'); }
    else { l.disabled = true; ev('erreur'); but('Pas celle-là. Essaie une autre bulle.'); } };
  sv.onclick = e => { const b = e.target.closest('[data-r]'); if (b && E.eau) choisir(+b.dataset.r); };
  j.maj = dt => { if (j.fini) { j.fini += dt; return j.fini > 6.5; } const m = mpos(); let c = null; vieux += dt;
    /* parti trop loin, ou bulle mal placée : les réponses reviennent devant le poisson */
    if (vieux > 14 || (j.cible && distH(m, j.cible) > 4)) { vieux = 0; j.bs.forEach(b => { b.p = place(b.r); }); }
    for (const b of j.bs.slice()) { if (distH(m, b.p) < 0.26 + L.vie.longueur[E.moi] * 0.6 && Math.abs(m[1] - b.p[1]) < 0.5) { choisir(b.r); break; } if (!c || dist(m, b.p) < dist(m, c)) c = b.p; } if (!j.fini) j.cible = c; return false; };
  j.fin = () => { sv.hidden = true; sv.innerHTML = ''; }; return j;
}

/* ---------- le déroulé : une seule longue nage, les missions se suivent sans écran entre elles ---------- */
let suite = null;  /* ce qui vient après : { v, m } une mission, { q } la question, { v, m: 0, vie } une nouvelle vie */
const taillePour = m => 0.86 + 0.07 * m;
function lancer(v, m) {
  if (!E.pret) return false; SON.lancer(); fermerEcran(); finMission(false); renvoyer(); nuit(false, true); const z = ZONES[VIES[v][1]];
  if (!etre(petit(v).id, z[0] + (Math.random() - 0.5) * 3, z[1] + (Math.random() - 0.5) * 3, taillePour(m))) { titre(); return false; } BANC.entourer();
  E.eau = true; E.elan = 0; E.souffle = 1; $('#haut').hidden = false; montrerCommandes(true); $('#jauge').hidden = false; commencer(v, m); return true;
}
/* la mission commence là où l'on est, sans quitter l'eau */
function commencer(v, m) { E.vie = v; E.etape = m; lsSet('kw:grandir:ici', [v, m]); jauge(0); CORPS.but = taillePour(m); $('#tT').textContent = MISSIONS[m].nom + (innerWidth > 560 ? ' · ' + nomCourt(petit(v)) : ''); E.jeu = creerMission(v, MISSIONS[m].k, P && P.mode() === 'probleme'); }
function finMission(ok) { const j = E.jeu; suite = null; $('#voile').classList.remove('vu'); if (!j) return; E.jeu = null; if (j.fin) j.fin(ok); viderBulles(); }
function gagner() {
  const j = E.jeu, v = E.vie, m = E.etape;
  if (j.aide) { finMission(true); suite = j.apres; suite.t = j.plein ? 6 : 3.6; jauge(j.gagne ? 1 : 0); if (j.gagne) { addLetchis(j.plein ? 5 : 1); if (j.plein) { ev('bonne'); souffler(mpos(), 30, 0.5); } geste('gardien', 'Un petit poisson aidé'); dire(j.dit, j.plein ? 6 : 4.5); } else dire('Il t\'attendra. Tu le retrouveras plus loin.', 3); but('Le lagon continue…'); return; }
  if (j.rencontre) { finMission(true); suite = j.apres; suite.t = 3.4; jauge(j.gagne ? 1 : 0); if (j.gagne) { ev('bonne'); addLetchis(1); souffler(mpos(), 16, 0.25); geste('richesse', 'Un animal du lagon accompagné sans le toucher'); dire(j.dit, 4.5); } else dire('Il continue sa route. Tu le reverras.', 3); but('Le lagon continue…'); return; }
  if (j.mer) { finMission(true); suite = j.apres; suite.t = 3.6; jauge(j.gagne ? 1 : 0); if (j.prix) { ev('bonne'); addLetchis(j.prix); souffler(mpos(), 16, 0.25); geste('nature', 'La marée et la houle observées'); } dire(j.dit, 5); but('Le lagon continue…'); return; }
  E.finies = (E.finies || 0) + 1;
  if (j.savoir) { finMission(true); const w = (v + 1) % VIES.length; suite = { v: w, m: 0, vie: true, t: 1.2 }; if (BANC.partir()) { suite.t = 6.2; dire('Ton banc a grandi. Neuf petits partent vivre dans le corail, trois restent avec toi.', 5); but('Bancs élevés : ' + BANC.bancs); geste('nature', 'Un banc de chromis rendu au corail'); souffler(mpos(), 20, 0.3); } return; }
  const n = v * MISSIONS.length + m + 1, et = j.fautes === 0 ? 3 : j.fautes < 3 ? 2 : 1; finMission(true); const T = lireEtoiles(); T[n] = Math.max(T[n] || 0, et); lsSet('kw:grandir:etoiles', T);
  if (P) try { addLetchis(P.terminer(n, { etoiles: et, pct: Math.round(et / 3 * 100) }).letchis); } catch (e) { console.warn(e); } majLetchis(); geste('nature', 'Un jeune poisson a grandi sans casser le corail'); souffler(mpos(), 18, 0.25);
  if (MISSIONS[m].k === 'grandir') { lsSet('kw:grandir:ici', [(v + 1) % VIES.length, 0]); suite = { q: true, v, t: 0.5 }; }
  else { suite = { v, m: m + 1, t: 2.6 }; jauge(1); dire(FINS[MISSIONS[m].k], 2.6); but('Le lagon continue…'); lsSet('kw:grandir:ici', [v, m + 1]);
    if (BANC.temps()) suite.petit = true;
    else if ((suite.mer = MER.temps())) { /* la mer propose un festin ou des vagues */ }
    else if (VIS.dans-- <= 0) { VIS.dans = 1 + Math.floor(Math.random() * 2); suite.visite = true; } }
}
function enchainer(dt) {
  const s = suite; if (!s || E.jeu) return; s.t -= dt; if (s.vie && s.t < 1.2) $('#voile').classList.add('vu'); if (s.t > 0) return; suite = null;
  if (s.petit) { s.petit = false; jauge(0); E.jeu = creerAide(null, s); return; }
  if (s.mer) { const k = s.mer; s.mer = null; jauge(0); E.jeu = MER[k](s); return; }
  if (s.visite) { s.visite = false; const k = VIS.b ? null : choisirVisite(); if (k) { jauge(0); E.jeu = creerRencontre(k, s); return; } }
  if (s.q) { jauge(0); $('#tT').textContent = 'La question du lagon'; E.jeu = creerQuestion(s.v); return; }
  if (s.vie) { renvoyer(); const z = ZONES[VIES[s.v][1]]; etre(petit(s.v).id, z[0] + (Math.random() - 0.5) * 3, z[1] + (Math.random() - 0.5) * 3, taillePour(0)); BANC.entourer(); $('#voile').classList.remove('vu'); }
  commencer(s.v, s.m);
}

/* ---------- les écrans ---------- */
function ecran_(h, act) { if (CARNET) CARNET.vider(); const s = $('#screen'); s.innerHTML = '<div class="card" data-kw-menu>' + h + '</div>'; s.hidden = false; E.eau = false; lacher(); montrerCommandes(false); $('#haut').hidden = true; $('#jauge').hidden = true; $('#savoir').hidden = true; $('#dit').classList.remove('vu'); ditT = 0; s.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => act[b.dataset.a](b); }); try { window.KwFX_DRAPEAU && KwFX_DRAPEAU.placer(); } catch (e) {} }
function fermerEcran() { $('#screen').hidden = true; }
function prochain() { const T = lireEtoiles(); for (let n = 1; n <= NIV; n++) if (!T[n]) return n; return NIV; }
const reprendre = () => { const i = lsGet('kw:grandir:ici', null), n = prochain() - 1; return i && VIES[i[0]] && MISSIONS[i[1]] ? lancer(i[0], i[1]) : lancer(Math.floor(n / MISSIONS.length), n % MISSIONS.length); };
function titre() { finMission(false); const n = prochain();
  ecran_('<h1>Grandir dans le lagon</h1><p>Tu nais petit poisson. Mange, cache-toi, fais ta toilette et deviens grand.' + (MER && MER.grande ? ' <b>Aujourd\'hui, c\'est grande marée.</b>' : '') + '</p><button class="big" data-a="j">' + (n > 1 || lsGet('kw:grandir:ici', null) ? 'Continuer' : 'Plonger') + '</button><div class="row"><button class="alt" data-a="v">Les vies</button><button class="alt" data-a="b">Ton banc</button><button class="alt" data-a="k">Carnet</button><button class="alt" data-a="r">Réglages</button></div><p class="small">Pose ton pouce et pousse la manette pour nager. ▲ ▼ : monter et descendre.<br><a href="https://kwelafeproduction.com" target="_blank" rel="noopener">kwelafeproduction.com</a></p>', { j: reprendre, v: vies, b: banc, k: () => { finMission(false); CARNET.ecran(ecran_, titre); }, r: reglages }); }
function banc() { finMission(false); const n = BANC.n;
  ecran_('<h2>Ton banc : ' + n + ' sur ' + AMIS.length + '</h2><p>' + (n ? 'Les petits que tu as aidés nagent avec toi.' : 'Aide les petits du lagon : ils nageront avec toi.') + '</p><div class="amis">' + AMIS.map((a, i) => '<span' + (i < n ? ' class="la"' : '') + '>' + (i < n ? esc(a) : i === n && BANC.egare ? esc(a) + ', égaré' : 'à trouver') + '</span>').join('') + '</div><div class="amis pouvoirs">' + Object.values(POUVOIRS).map(q => '<span' + (n >= q.n ? ' class="la"' : '') + '><b>' + q.n + '</b> ' + esc(q.nom) + '</span>').join('') + '</div>' + (BANC.bancs ? '<p class="small">Bancs élevés puis rendus au corail : ' + BANC.bancs + '</p>' : '') + '<button class="alt" data-a="t">Retour</button>', { t: titre }); }
function vies() { finMission(false); const T = lireEtoiles(), max = prochain();
  ecran_('<h2>Les douze vies</h2><div class="vies">' + VIES.map((v, i) => { const n = i * MISSIONS.length, fait = MISSIONS.filter((_, m) => T[n + m + 1]).length; return '<button data-a="v" data-v="' + i + '"' + (n + 1 > max ? ' disabled' : '') + '>' + esc(adulte(i).nom) + '<small>' + (fait === 6 ? 'devenu grand ★' : fait + ' / 6 moments vécus') + '</small></button>'; }).join('') + '</div><p class="small">' + Object.keys(VISITES).map(k => esc(VISITES[k].nom) + ' : ' + ((lsGet('kw:grandir:visites', null) || {})[k] || 'à rencontrer')).join(' · ') + '</p><button class="alt" data-a="t">Retour</button>', { v: b => { const v = +b.dataset.v, m = MISSIONS.findIndex((_, i) => !T[v * MISSIONS.length + i + 1]); lancer(v, Math.max(0, m)); }, t: titre }); }
function reglages() { const m = P ? P.mode() : 'trankil';
  ecran_('<h2>Réglages</h2><div class="row"><button class="alt" data-a="mode">' + (m === 'probleme' ? 'Mode : Mi rode problèm' : 'Mode : Mi vé zoué trankil') + '</button><button class="alt" data-a="son">Son : ' + (son ? 'oui' : 'non') + '</button></div><button class="big" data-a="t">Retour</button>', { mode: () => { if (P) P.regler(m === 'probleme' ? 'trankil' : 'probleme'); reglages(); }, son: () => { SON.regler(!son); reglages(); }, t: titre }); }
function menu() { const v = E.vie, m = E.etape; ecran_('<h2>Pause</h2><button class="big" data-a="c">Continuer</button><div class="row"><button class="alt" data-a="rec">Recommencer</button><button class="alt" data-a="k">Carnet</button><button class="alt" data-a="v">Les vies</button><button class="alt" data-a="s">Son : ' + (son ? 'oui' : 'non') + '</button></div>', { c: () => { fermerEcran(); E.eau = true; $('#haut').hidden = false; montrerCommandes(true); $('#jauge').hidden = false; $('#savoir').hidden = !(E.jeu && E.jeu.savoir); }, rec: () => lancer(v, m), k: () => CARNET.ecran(ecran_, menu), v: vies, s: () => { SON.regler(!son); menu(); } }); }

/* ---------- les gestes ---------- */
/* la manette apparaît sous le pouce, où qu'il se pose ; un second doigt tient ▲ ▼ ou touche Élan */
const zone = $('#scene'), man = $('#manette'), pommeau = $('#manette i'); let dep = null;
const rayon = () => man.offsetWidth * 0.42;
function marges() { const s = getComputedStyle($('#repos')); return { g: parseFloat(s.left) || 16, b: parseFloat(s.bottom) || 56 }; }
function poserManette(x, y) { const d = man.offsetWidth / 2 + 8; dep.x = borne(x, d, innerWidth - d); dep.y = borne(y, d, innerHeight - d); man.style.transform = 'translate(' + (dep.x - man.offsetWidth / 2) + 'px,' + (dep.y - man.offsetHeight / 2) + 'px)'; }
function tenir(e) {
  const R = rayon(); let dx = e.clientX - dep.x, dy = e.clientY - dep.y, d = Math.hypot(dx, dy);
  if (d > R) { poserManette(dep.x + dx * (1 - R / d), dep.y + dy * (1 - R / d)); dx = e.clientX - dep.x; dy = e.clientY - dep.y; d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } }  /* la manette suit le pouce qui s'éloigne */
  pommeau.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; E.tenu = { x: borne(dx / R, -1, 1), y: borne(dy / R, -1, 1) };
}
zone.addEventListener('pointerdown', e => { if (!E.eau || dep) return; e.preventDefault(); dep = { id: e.pointerId, x: 0, y: 0 }; try { zone.setPointerCapture(e.pointerId); } catch (x) {} man.hidden = false; $('#repos').hidden = true; poserManette(e.clientX, e.clientY); tenir(e); });
zone.addEventListener('pointermove', e => { if (dep && e.pointerId === dep.id) tenir(e); });
function lacherManette(e) { if (e && dep && e.pointerId !== dep.id) return; dep = null; E.tenu = null; man.hidden = true; pommeau.style.transform = ''; $('#repos').hidden = !E.eau; }
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(t, lacherManette);
const boutons = { monter: 1, descendre: -1 }, presses = new Map();
function vertical() { let v = 0; presses.forEach(x => { v += x; }); E.vert = borne(v, -1, 1); for (const id in boutons) $('#' + id).classList.toggle('tenu', [...presses.values()].includes(boutons[id])); }
for (const id in boutons) { const b = $('#' + id);
  b.addEventListener('pointerdown', e => { if (!E.eau) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} presses.set(e.pointerId, boutons[id]); vertical(); souffler(mpos(), 3, 0.05); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, e => { if (presses.delete(e.pointerId)) vertical(); }); }
function lacher() { lacherManette(); presses.clear(); vertical(); }
function montrerCommandes(v) { for (const id of ['elan', 'monter', 'descendre', 'repos']) $('#' + id).hidden = !v; }
/* iPhone et iPad : ni page qui rebondit, ni zoom à deux doigts, ni menu d'appui long pendant la nage */
document.addEventListener('touchmove', e => { if (E.eau) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
const CLE = { ArrowLeft: 'g', KeyA: 'g', ArrowRight: 'd', KeyD: 'd', ArrowUp: 'h', KeyW: 'h', ArrowDown: 'b', KeyS: 'b', KeyE: 'm', PageUp: 'm', KeyC: 'p', PageDown: 'p' }; addEventListener('keydown', e => { if (!E.eau) return; if (CLE[e.code]) { E.touches[CLE[e.code]] = true; e.preventDefault(); } if (e.code === 'Space') { elan(); e.preventDefault(); } }); addEventListener('keyup', e => { if (CLE[e.code]) E.touches[CLE[e.code]] = false; }); addEventListener('blur', () => { E.touches = {}; lacher(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { E.touches = {}; lacher(); } });
/* l'élan demande du souffle : deux ou trois coups de queue, puis on récupère */
function elan() { if (!E.eau || E.elan > 0.3 || E.souffle < 0.34) return; E.souffle -= 0.34; E.elan = 1.1; SON.nage(); vu('scene-elan'); souffler(mpos(), 12, 0.12); }
function respiration(dt) { if (!E.eau) return; E.souffle = Math.min(1, E.souffle + dt * 0.16); const p = Math.round(E.souffle * 50) / 50; if (p !== E.sAff) { E.sAff = p; const b = $('#elan'); b.style.setProperty('--s', p * 360 + 'deg'); b.classList.toggle('vide', p < 0.34); } }
$('#elan').addEventListener('pointerdown', e => { e.preventDefault(); elan(); }); $('#bMenu').addEventListener('click', menu);
/* ---------- le letchi précieux : toutes les 3 à 5 minutes de jeu ---------- */
let precT = 0, precN = 180 + Math.random() * 120, precVie = 0;
function precLoop(dt) { const b = $('#prec'); if (!E.eau || (E.jeu && E.jeu.savoir)) { b.hidden = true; return; } /* pendant une question il attend, sinon il se pose dessus */ if (precVie > 0) { b.hidden = false; precVie -= dt; if (precVie <= 0) b.hidden = true; return; } precT += dt; if (precT >= precN) { precT = 0; precN = 180 + Math.random() * 120; precVie = 45; ev('trouve'); dire('Un letchi précieux brille à gauche. Touche-le !', 3); } }
$('#prec').addEventListener('click', () => { precVie = 0; $('#prec').hidden = true; ev('pepite', 60, 190); addLetchis(3); geste('richesse', 'Un letchi précieux ramassé'); });

/* ---------- la boucle ---------- */
function dessiner(dt, aveugle) {
  if (!L || !E.pret) return; E.t += dt; if (E.moi >= 0 && E.eau) conduire(dt); else if (E.moi >= 0) L.vie.piloter(E.moi, E.jeu || suite ? { cap: L.vie.cap[E.moi], pente: 0, allure: 0 } : { cap: L.vie.cap[E.moi] + 0.03, pente: 0, allure: 0.15 });  /* en pause, il attend sur place */
  const actif = E.eau || !$('#screen').hidden; if (actif) L.maj(dt); if (E.moi >= 0) poserCamera(false, dt || 0.0001);
  if (E.eau) { pousser(dt); respiration(dt); crepuscule(dt); if (E.jeu) { if (E.jeu.maj(dt)) gagner(); } else enchainer(dt); majVisiteur(dt); MER.maj(dt); BANC.maj(dt); CARNET.maj(dt); } majAir(dt);
  const x = vise.x, z = vise.z, y = vise.y; if (Math.hypot(centre[0] - x, centre[1] - z) > 1.2 || Math.abs(prof - y) > 0.5) { centre = [x, z]; prof = y; if (R) R.cadrer([x, y, z], 5); else lampe.target.position.set(x, y, z); lumiere(); }
  if (!aveugle) { L.preparer(); if (R) { R.maj(dt); R.rendre(); } else r3.render(sc, cam); E.images++; }
  respirer(dt); if (E.eau) placerBulles(E.jeu && !E.jeu.avec && E.jeu.cible); if (ditT > 0) { ditT -= dt; if (ditT <= 0) $('#dit').classList.remove('vu'); } precLoop(dt);
}
let der = 0; function boucle(t) { requestAnimationFrame(boucle); if (E.pause || document.hidden) { der = 0; return; } const brut = der ? t - der : 16; der = t; if (resPerf) try { resPerf.image(brut); } catch (e) {} dessiner(Math.min(0.05, brut / 1000), Q.get('aveugle') === '1'); }
addEventListener('resize', taille);
(async () => { try { initFx(); majLetchis(); await monter(); const z = ZONES.j; etre(petit(0).id, z[0], z[1]); lumiere(); titre(); if (!E.pause) requestAnimationFrame(boucle); await peupler(); } catch (e) { E.erreur = String(e && e.stack || e); console.error(e); $('#screen').innerHTML = '<div class="card"><p>La scène 3D ne peut pas s\'ouvrir sur cet appareil.</p></div>'; } window.PRET = true; })();
/* les tests passent par ici */
window.__g = { mer: () => MER, evtMer: k => { finMission(false); E.jeu = MER[k]({ v: E.vie, m: E.etape, t: 3 }); }, pas: dt => { cam.updateMatrixWorld(); dessiner(dt, true); }, E, VIS, BETES, banc: () => BANC, ecranBanc: banc, carnet: () => CARNET, ecranCarnet: () => CARNET.ecran(ecran_, titre), ficheCarnet: id => CARNET.fiche(id, ecran_, titre), invitesDuJour, dire, aide: s => { finMission(false); E.jeu = creerAide(s, { v: E.vie, m: E.etape, t: 3 }); }, rencontre: k => { finMission(false); renvoyer(); E.jeu = creerRencontre(k, { v: E.vie, m: E.etape, t: 3 }); }, lancer, titre, vies, menu, gagner, niveaux: NIV, lagon: () => L, suite: () => suite, creerQuestion: v => { finMission(false); E.vie = v; E.jeu = creerQuestion(v); }, requin: () => requin.G, nf: () => nf, erreur: () => E.erreur, moi: () => E.moi >= 0 ? mpos() : null, ecranVisible: () => !$('#screen').hidden, cible: () => E.jeu && E.jeu.cible, avancerSans: n => { for (let i = 0; i < n; i++) { cam.updateMatrixWorld(); dessiner(0.1, true); } }, avancer: (n, dt) => { for (let i = 0; i < n; i++) { cam.updateMatrixWorld(); dessiner(dt || 0.05, true); } cam.updateMatrixWorld(); dessiner(0.016); }, tenir: (x, y) => { E.tenu = x == null ? null : { x, y }; },
  /* le joueur automatique : il se dirige vers le but et lâche quand il y est */
  robot() { const j = E.jeu; if (!j || !j.cible) { E.tenu = null; return; } const m = mpos(), c = L.vie.cap[E.moi]; let t = j.cible; if (j.pousser) { const [p, b] = j.pousser(), g = Math.hypot(b[0] - p[0], b[2] - p[2]) || 1; t = distH(m, b) > distH(p, b) + 0.05 ? p : [p[0] - (b[0] - p[0]) / g * 0.35, p[1], p[2] - (b[2] - p[2]) / g * 0.35]; } const u = Math.atan2(t[0] - m[0], t[2] - m[2]), e = Math.atan2(Math.sin(u - c), Math.cos(u - c)), d = Math.hypot(t[0] - m[0], t[2] - m[2]); E.tenu = d < (j.pousser || j.savoir ? 0.05 : 0.7) ? null : { x: borne(e * -1.4, -1, 1), y: -1, v: borne((t[1] - m[1]) * 1.2, -1, 1) }; } };
