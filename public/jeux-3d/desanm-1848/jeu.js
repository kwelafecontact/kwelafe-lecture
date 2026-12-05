// 20 désanm 1848 : porte la nouvelle de la liberté, attrape les lettres, apprends le créole.
import { brancherLetchis } from '../commun/letchis-jeu.js';
import { MOTS, CHAPITRES, NB_CHAP, NB_NIVEAUX, niveauInfo, graphemes, rng, LETTRES_LEURRES } from './donnees.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const PARAMS = new URLSearchParams(location.search), TEST = PARAMS.has('test');
const PETIT = Math.min(innerWidth, innerHeight) < 500 || /iPhone/.test(navigator.userAgent);
const JEU_ID = 'desanm-1848';
const melange = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// ---------------------------------------------------------------- sauvegarde
const SAVE_KEY = 'd48_save_v1';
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
function bip(f, d = 0.12, type = 'sine', v = 0.12, f2) {
  if (!actx || !save.son) return; try {
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) {}
}
const sBon = n => { bip(520 + n * 70, 0.14, 'triangle', 0.14); bip(780 + n * 90, 0.18, 'sine', 0.08); };
const sMauvais = () => bip(180, 0.25, 'sawtooth', 0.1, 90);
const sMot = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => bip(f, 0.2, 'triangle', 0.13), i * 90));
const vibrer = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

// ---------------------------------------------------------------- écrans
const ECRANS = ['menu', 'carte', 'intro', 'ecranPaires', 'ecranQuiz', 'fin', 'pause', 'panCarnet'];
let etat = 'menu', ecranAvant = 'menu';
function montrer(id) {
  ECRANS.forEach(e => { const el = $(e); el.classList.toggle('on', e === id); el.classList.toggle('cache', e !== id && e === 'fin'); });
  if (id === 'fin') $('fin').classList.remove('cache');
  document.body.classList.toggle('enjeu', id === null || id === 'jeu'); document.body.classList.toggle('horsmenu', id !== 'menu' && id !== 'carte');
}
const cacherTout = () => { ECRANS.forEach(e => $(e).classList.remove('on')); document.body.classList.add('enjeu', 'horsmenu'); };
const motsAppris = () => new Set(save.mots).size, TOTAL_MOTS = Object.keys(MOTS).length;

// ---------------------------------------------------------------- canvas
const cv = $('cv'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, U = 1;
function resize() {
  DPR = Math.min(devicePixelRatio || 1, PETIT ? 2 : 2.5); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px'; U = Math.min(W, H * 1.15) / 420;
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();

// ---------------------------------------------------------------- état du niveau
let mode = 'trankil', info = niveauInfo(1), nivEnCours = 1;
let motsNiv = [], motIdx = 0, lettres = [], posLettre = 0, items = [], xp = 0, xcible = 0, coeurs = 3, erreurs = 0, combo = 0, meilleurCombo = 0, scoreNiv = 0, letchisNiv = 0, mal = 0, tShake = 0, t = 0, vitesse = 0.5, tSpawn = 0;
let rngNiv = rng(1), tourne = false, pauseJeu = false, pluie = [], etoilesCiel = [], oiseau = { x: 0.2, t: 0 };

const lt = brancherLetchis({ jeu: JEU_ID, THREE: null, camera: null, taille: () => ({ W: innerWidth, H: innerHeight }), boiteFin: $('fin'), avant: $('finBtns'),
  tic: n => bip(600 + n * 40, 0.05, 'triangle', 0.08), etoiles: (x, y) => joueFx('etoiles', { x, y }), son: () => bip(880, 0.15, 'triangle', 0.1) });

// ---------------------------------------------------------------- navigation
function menu() { etat = 'menu'; tourne = false; majMenu(); montrer('menu'); }
function majMenu() { $('recordMenu').textContent = `Niveau ${Math.min(100, save.niveau[mode])} sur 100 · ${motsAppris()} mots créoles appris sur ${TOTAL_MOTS}`; }
let chapOuvert = -1;
function ouvrirCarte() {
  etat = 'carte'; chapOuvert = -1; $('carteInfo').textContent = `Mode : ${mode === 'trankil' ? 'Mi vé zoué trankil' : 'Mi rode problèm'}. Termine un niveau pour ouvrir le suivant.`;
  const L = $('carteListe'); L.classList.remove('cache'); $('nivListe').classList.add('cache'); L.innerHTML = '';
  CHAPITRES.forEach((c, i) => {
    const debut = i * 10 + 1, ouvert = debut <= save.niveau[mode], faits = clamp(save.niveau[mode] - debut, 0, 10);
    const b = document.createElement('button'); b.className = 'chap zone-interactive' + (ouvert ? '' : ' ferme') + (faits >= 10 ? ' fait' : '');
    b.innerHTML = `<b>${i + 1}. ${c.titre}</b><span>${c.date}</span><span>${faits}/10 niveaux</span>`;
    b.onclick = () => { if (ouvert) ouvrirChapitre(i); }; L.appendChild(b);
  });
  montrer('carte');
}
function ouvrirChapitre(i) {
  chapOuvert = i; $('carteListe').classList.add('cache'); const L = $('nivListe'); L.classList.remove('cache'); L.innerHTML = '';
  $('carteInfo').textContent = `${i + 1}. ${CHAPITRES[i].titre} · ${CHAPITRES[i].date}`;
  for (let k = 1; k <= 10; k++) {
    const n = i * 10 + k, ouvert = n <= save.niveau[mode], et = save.etoiles[mode + n] || 0;
    const b = document.createElement('button'); b.className = 'nivBtn zone-interactive' + (ouvert ? '' : ' ferme') + (k === 10 ? ' finale' : '');
    b.innerHTML = `${n}<small>${et ? '★'.repeat(et) : (ouvert ? '·' : '🔒')}</small>`; b.onclick = () => { if (ouvert) demarrer(mode, n); }; L.appendChild(b);
  }
}
function demarrer(m, n) {
  mode = m; try { lt.mode(m); } catch (e) {} majMenu(); nivEnCours = clamp(n, 1, NB_NIVEAUX); info = niveauInfo(nivEnCours); tourne = false; etat = 'intro';
  const types = { run: 'Glisse ton doigt à gauche et à droite pour attraper les lettres, dans l\'ordre.', paires: 'Glisse chaque mot créole sur sa signification.', quizmots: 'Choisis le bon sens de chaque mot créole.', quizhist: 'Trois questions pour retenir l\'histoire.' };
  $('introT').textContent = `Niveau ${nivEnCours} · ${info.nom}`; $('introC').textContent = `${info.ch.titre} (${info.ch.date})`; $('introX').textContent = types[info.type] + (info.type === 'run' ? '  Mots : ' + info.mots.map(id => MOTS[id][0]).join(', ') : '');
  montrer('intro');
  if (TEST && PARAMS.has('auto')) setTimeout(() => $('introGo').click(), 50);
}
$('jouerZen').onclick = () => { audio(); mode = 'trankil'; demarrer('trankil', Math.min(100, save.niveau.trankil)); };
$('jouer').onclick = () => { audio(); mode = 'probleme'; demarrer('probleme', Math.min(100, save.niveau.probleme)); };
$('ouvrirCarte').onclick = () => { audio(); ouvrirCarte(); };
$('carteRetour').onclick = () => { if (chapOuvert >= 0) ouvrirCarte(); else menu(); };
$('introRetour').onclick = () => ouvrirCarte();
$('pairesQuitter').onclick = () => ouvrirCarte(); $('quizQuitter').onclick = () => ouvrirCarte();
$('carteFin').onclick = () => ouvrirCarte(); $('menuFin').onclick = () => menu(); $('pauseMenu').onclick = () => { pauseJeu = false; ouvrirCarte(); };
$('introGo').onclick = () => { audio(); lancer(); };
$('rejouer').onclick = () => demarrer(mode, nivEnCours);
$('suite').onclick = () => { if (nivEnCours < NB_NIVEAUX) demarrer(mode, nivEnCours + 1); else menu(); };
$('btnPause').onclick = () => { if (!tourne) return; pauseJeu = true; montrer('pause'); document.body.classList.remove('enjeu'); $('btnSon').style.display = 'flex'; };
$('reprendre').onclick = () => { pauseJeu = false; cacherTout(); };
$('btnSon').onclick = () => { save.son = !save.son; sauver(); majSon(); };
const majSon = () => { $('btnSon').textContent = save.son ? '🔊' : '🔇'; $('btnSon').setAttribute('aria-pressed', String(!save.son)); };
$('retour').onclick = () => { try { history.length > 1 ? history.back() : (location.href = '../../'); } catch (e) { location.href = '../../'; } };
$('ouvrirCarnet').onclick = () => { ecranAvant = etat; ouvrirCarnet(); };
$('fermerCarnet').onclick = () => menu();
function ouvrirCarnet() {
  $('carnetInfo').textContent = `${motsAppris()} mots appris sur ${TOTAL_MOTS}`; const L = $('carnetListe'); L.innerHTML = ''; const vus = new Set(save.mots);
  CHAPITRES.forEach(c => { const h = document.createElement('h3'); h.textContent = c.titre; L.appendChild(h); c.mots.forEach(id => { const s = document.createElement('span'); const ok = vus.has(id); s.className = 'mot' + (ok ? '' : ' vide'); s.innerHTML = ok ? `<b>${MOTS[id][0]}</b> = ${MOTS[id][1]}` : '???'; L.appendChild(s); }); });
  montrer('panCarnet');
}

// ---------------------------------------------------------------- niveaux « course aux lettres »
function lancer() {
  mal = 0; coeurs = 3; erreurs = 0; combo = 0; meilleurCombo = 0; scoreNiv = 0; letchisNiv = 0; items = []; xp = 0; xcible = 0; t = 0; tSpawn = 0.6; rngNiv = rng(nivEnCours * 977);
  if (info.type === 'run') { motsNiv = info.mots.slice(); motIdx = 0; chargerMot(); etat = 'jeu'; tourne = true; pauseJeu = false; cacherTout(); majHud(); initAmbiance();
    $('nivT').textContent = `Niveau ${nivEnCours}`; $('chapT').textContent = info.ch.titre; vitesse = 0.36 + 0.3 * info.d + (mode === 'probleme' ? 0.08 : 0);
    bandeau(info.finale ? 'Le grand relais !' : info.ch.decor, 1400); }
  else if (info.type === 'paires') lancerPaires(); else lancerQuiz();
}
function chargerMot() { lettres = graphemes(MOTS[motsNiv[motIdx]][0]); posLettre = 0; majSlots(); $('sens').textContent = '« ' + MOTS[motsNiv[motIdx]][1] + ' » en créole'; }
function majSlots() {
  const s = $('slots'); s.innerHTML = ''; lettres.forEach((l, i) => { const d = document.createElement('div'); d.className = 'slot' + (i < posLettre ? ' ok' : ''); d.textContent = i < posLettre ? l : (mode === 'trankil' && i === posLettre ? l : ''); if (mode === 'trankil' && i === posLettre) d.style.opacity = '.55'; s.appendChild(d); });
}
function majHud() { $('coeurs').textContent = mode === 'probleme' ? '❤️'.repeat(Math.max(0, coeurs)) + '🖤'.repeat(3 - Math.max(0, coeurs)) : ''; $('combo').textContent = combo >= 3 ? 'x' + combo : ''; }
function bandeau(txt, ms = 1200) { const b = $('bandeau'); b.textContent = txt; b.classList.add('on'); clearTimeout(bandeau.t); bandeau.t = setTimeout(() => b.classList.remove('on'), ms); }

const route = () => ({ cx: W / 2, hor: H * 0.34, bas: H * 0.84, demi: Math.min(W * 0.44, H * 0.5) });
function ecranDe(x, z) { const r = route(), s = 0.3 + 0.7 * z; return { x: r.cx + x * r.demi * s, y: r.hor + (r.bas - r.hor) * z, s }; }

function creerItem(type, ch) {
  const lane = Math.floor(rngNiv() * 5) / 2 - 1; // -1, -0.5, 0, 0.5, 1
  items.push({ type, ch, x: clamp(lane + (rnd(-0.12, 0.12)), -0.92, 0.92), z: 0, vu: false, tourne: rnd(0, 6) });
}
function spawn() {
  const besoin = lettres[posLettre]; if (!besoin) return;
  const dejaBon = items.some(i => i.type === 'lettre' && i.ch === besoin && i.z < 0.85);
  const pBon = mode === 'trankil' ? 0.5 : 0.34 - 0.08 * info.d;
  if (!dejaBon || Math.random() < pBon * 0.5) creerItem('lettre', besoin);
  else { const r = Math.random(); if (r < 0.1) creerItem('letchi'); else if (mode === 'probleme' && r < 0.4 + 0.2 * info.d) creerItem('caillou'); else if (mode === 'probleme' || r < 0.55) { let c; do { c = pick(Math.random() < 0.5 ? lettres : LETTRES_LEURRES); } while (c === besoin); creerItem('lettre', c); } }
}
function ramasser(it) {
  const p = ecranDe(it.x, it.z);
  if (it.type === 'lettre') {
    if (it.ch === lettres[posLettre]) {
      posLettre++; combo++; meilleurCombo = Math.max(meilleurCombo, combo); scoreNiv += 10 + Math.min(combo, 10) * 2; sBon(posLettre); majSlots(); majHud();
      evt('bonne', { x: p.x, y: p.y, points: 10 }); joueFx(pick(['etoiles', 'eclat', 'etincelles']), { x: p.x, y: p.y, intensite: 0.5 });
      if (combo >= 3) evt('combo', { n: combo, x: p.x, y: p.y });
      if (posLettre >= lettres.length) motFini();
    } else { faute(p); }
  } else if (it.type === 'caillou') { faute(p, true); }
  else if (it.type === 'letchi') { letchisNiv++; scoreNiv += 25; sBon(6); evt('pepite', { x: p.x, y: p.y, points: 25 }); joueFx('confettis', { x: p.x, y: p.y, intensite: 0.5 }); }
}
function faute(p, caillou) {
  combo = 0; erreurs++; tShake = 0.35; sMauvais(); vibrer(40); majHud(); evt('erreur', {}); joueFx('impact', { x: p.x, y: p.y, intensite: 0.4 });
  if (mode === 'probleme') { coeurs--; majHud(); if (coeurs <= 0) finNiveau(false); }
}
function motFini() {
  const id = motsNiv[motIdx]; if (!save.mots.includes(id)) { save.mots.push(id); sauver(); }
  sMot(); bandeau(MOTS[id][0] + ' = ' + MOTS[id][1], 1500); joueFx('confettis', { x: W / 2, y: H * 0.4, intensite: 0.7 }); evt('niveau', { points: 50 }); scoreNiv += 50;
  motIdx++; items = items.filter(i => i.type !== 'lettre');
  if (motIdx >= motsNiv.length) { tourne = false; setTimeout(() => finNiveau(true), 1300); } else setTimeout(chargerMot, 900);
}

// ---------------------------------------------------------------- niveaux « relie les mots »
function lancerPaires() {
  cacherTout(); document.body.classList.remove('enjeu'); etat = 'paires'; erreurs = 0; scoreNiv = 0; letchisNiv = 0; combo = 0; meilleurCombo = 0;
  const ids = info.mots, Z = $('zonePaires'); Z.innerHTML = ''; let reste = ids.length;
  const gauche = document.createElement('div'), droite = document.createElement('div'); gauche.className = droite.className = 'colP';
  melange(ids).forEach(id => { const d = document.createElement('div'); d.className = 'cp kr zone-interactive'; d.textContent = MOTS[id][0]; d.dataset.id = id; gauche.appendChild(d); });
  melange(ids).forEach(id => { const d = document.createElement('div'); d.className = 'cp fr'; d.textContent = MOTS[id][1]; d.dataset.id = id; droite.appendChild(d); });
  Z.appendChild(gauche); Z.appendChild(droite);
  gauche.querySelectorAll('.kr').forEach(el => {
    let dx = 0, dy = 0, sx = 0, sy = 0, actif = false;
    el.addEventListener('pointerdown', e => { audio(); actif = true; sx = e.clientX; sy = e.clientY; el.setPointerCapture(e.pointerId); el.classList.add('tire'); e.preventDefault(); });
    el.addEventListener('pointermove', e => { if (!actif) return; dx = e.clientX - sx; dy = e.clientY - sy; el.style.transform = `translate(${dx}px,${dy}px) scale(1.08)`; });
    const fin = e => {
      if (!actif) return; actif = false; el.classList.remove('tire'); el.style.transform = '';
      const cible = [...droite.children].find(c => { const r = c.getBoundingClientRect(); return e.clientX > r.left - 12 && e.clientX < r.right + 12 && e.clientY > r.top - 12 && e.clientY < r.bottom + 12 && !c.classList.contains('bon'); });
      if (!cible) return;
      if (cible.dataset.id === el.dataset.id) {
        cible.classList.add('bon'); cible.innerHTML = `<span><b style="color:#ffd24a">${MOTS[el.dataset.id][0]}</b> = ${MOTS[el.dataset.id][1]}</span>`; el.classList.add('pose'); sBon(3); scoreNiv += 20; evt('bonne', { x: e.clientX, y: e.clientY, points: 20 }); joueFx('etoiles', { x: e.clientX, y: e.clientY, intensite: 0.6 });
        if (!save.mots.includes(el.dataset.id)) { save.mots.push(el.dataset.id); sauver(); } reste--; if (reste === 0) setTimeout(() => finNiveau(true), 900);
      } else { erreurs++; sMauvais(); el.classList.add('rate'); setTimeout(() => el.classList.remove('rate'), 320); evt('erreur', {}); }
    };
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
  });
  montrer('ecranPaires'); document.body.classList.remove('enjeu');
}

// ---------------------------------------------------------------- niveaux « questions »
let qs = [], qi = 0;
function lancerQuiz() {
  erreurs = 0; scoreNiv = 0; letchisNiv = 0; combo = 0; meilleurCombo = 0; etat = 'quiz'; qi = 0;
  if (info.type === 'quizmots') {
    const tous = Object.keys(MOTS); qs = info.mots.map(id => { const fr = MOTS[id][1]; const faux = melange(tous.filter(o => MOTS[o][1] !== fr)).slice(0, 3).map(o => MOTS[o][1]); return { q: `Que veut dire « ${MOTS[id][0]} » ?`, c: melange([fr, ...faux]), bon: fr, mot: id }; });
    $('quizT').textContent = 'Que veut dire ?';
  } else { qs = info.ch.quiz.map(o => { const bon = o.c[o.b]; return { q: o.q, c: melange(o.c), bon }; }); $('quizT').textContent = 'Questions d\'histoire'; }
  montrerQuestion(); montrer('ecranQuiz'); document.body.classList.remove('enjeu');
}
function montrerQuestion() {
  const q = qs[qi]; $('quizQ').textContent = q.q; $('quizInfo').textContent = `Question ${qi + 1} sur ${qs.length}`; const C = $('quizC'); C.innerHTML = '';
  q.c.forEach(txt => {
    const b = document.createElement('button'); b.className = 'rep zone-interactive'; b.textContent = txt;
    b.onclick = () => {
      audio(); if (b.disabled) return;
      if (txt === q.bon) { C.querySelectorAll('button').forEach(x => x.disabled = true); b.classList.add('bon'); sBon(4); scoreNiv += 20; evt('bonne', { x: innerWidth / 2, y: b.getBoundingClientRect().top, points: 20 }); if (q.mot && !save.mots.includes(q.mot)) { save.mots.push(q.mot); sauver(); }
        setTimeout(() => { qi++; if (qi >= qs.length) finNiveau(true); else montrerQuestion(); }, 850); }
      else { erreurs++; sMauvais(); b.classList.add('mauvais'); b.disabled = true; evt('erreur', {}); if (mode === 'probleme') { C.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.textContent === q.bon) x.classList.add('bon'); }); setTimeout(() => { qi++; if (qi >= qs.length) finNiveau(true); else montrerQuestion(); }, 1300); } }
    };
    C.appendChild(b);
  });
}

// ---------------------------------------------------------------- fin de niveau
function finNiveau(gagne) {
  tourne = false; etat = 'fin'; document.body.classList.remove('enjeu'); $('bandeau').classList.remove('on');
  const et = erreurs === 0 ? 3 : erreurs <= 2 ? 2 : 1;
  const cm = $('carteMot'), cf = $('carteFait');
  if (!gagne) {
    $('titreFin').textContent = 'Presque !'; $('etoilesFin').textContent = ''; cm.innerHTML = '<div class="fr">Courage, la nouvelle doit arriver. Essaie encore !</div>'; cf.style.display = 'none'; $('suite').classList.add('cache'); $('rejouer').textContent = 'Réessayer'; sMauvais();
  } else {
    $('titreFin').textContent = pick(['Bravo !', 'Mersi, mon zami !', 'Bien joué !']); $('etoilesFin').textContent = '★'.repeat(et) + '☆'.repeat(3 - et);
    const ids = info.type === 'run' || info.type === 'paires' || info.type === 'quizmots' ? info.mots : info.ch.mots.slice(0, 0);
    cm.innerHTML = ids.length ? ids.map(id => `<div style="margin-top:6px"><span class="kr" style="font-size:${ids.length > 2 ? 30 : 44}px">${MOTS[id][0]}</span><div class="fr" style="font-size:${ids.length > 2 ? 15 : 18}px">${MOTS[id][1]}</div></div>`).join('') : `<div class="fr">Bien retenu !</div>`;
    if (info.type === 'quizhist' || info.finale) { cf.style.display = ''; cf.innerHTML = `<div class="savoir"><b>${info.ch.fait.t}</b><br>${info.ch.fait.x}</div>`; } else cf.style.display = 'none';
    $('suite').classList.remove('cache'); $('suite').textContent = nivEnCours >= NB_NIVEAUX ? 'Terminé !' : 'Niveau suivant'; $('rejouer').textContent = 'Rejouer';
    const cle = mode + nivEnCours; save.etoiles[cle] = Math.max(save.etoiles[cle] || 0, et); save.niveau[mode] = Math.max(save.niveau[mode], Math.min(100, nivEnCours + 1)); sauver(); sMot(); evt('niveau', { points: 100 });
    setTimeout(() => joueFx('confettis', { x: W / 2, y: H * 0.3, intensite: 0.8 }), 200);
  }
  montrer('fin'); majMenu();
  try { if (lt.actif && lt.actif()) lt.envoyerPartie({ score: Math.round(scoreNiv), coupes: letchisNiv, precieux: 0, multi: Math.max(1, meilleurCombo) }); } catch (e) {}
}

// ---------------------------------------------------------------- entrée tactile : glisser
let drag = null;
cv.addEventListener('pointerdown', e => { if (!tourne || pauseJeu) return; audio(); drag = { id: e.pointerId, x: e.clientX }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
cv.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; const r = route(); xcible = clamp(xcible + (e.clientX - drag.x) / (r.demi * 0.85), -1, 1); drag.x = e.clientX; });
const fini = e => { if (drag && drag.id === e.pointerId) drag = null; }; cv.addEventListener('pointerup', fini); cv.addEventListener('pointercancel', fini);
addEventListener('keydown', e => { if (!tourne) return; if (e.key === 'ArrowLeft') xcible = clamp(xcible - 0.25, -1, 1); if (e.key === 'ArrowRight') xcible = clamp(xcible + 0.25, -1, 1); });

// ---------------------------------------------------------------- décor
function initAmbiance() {
  const a = info.ch.ambiance; pluie = []; etoilesCiel = [];
  if (a === 'pluie') for (let i = 0; i < 90; i++) pluie.push({ x: Math.random(), y: Math.random(), v: rnd(0.9, 1.6) });
  if (a === 'nuit') for (let i = 0; i < 70; i++) etoilesCiel.push({ x: Math.random(), y: Math.random() * 0.34, r: rnd(0.6, 1.8), p: Math.random() * 6 });
}
let chapDecor = 0;
function dessinerCiel(c) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.45); g.addColorStop(0, c.ciel[0]); g.addColorStop(0.6, c.ciel[1]); g.addColorStop(1, c.ciel[2]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const a = c.ambiance;
  if (a === 'nuit') etoilesCiel.forEach(s => { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + s.p); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r * U, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
  const sx = W * (a === 'aube' ? 0.72 : a === 'soir' ? 0.22 : a === 'nuit' ? 0.8 : 0.78), sy = H * (a === 'aube' ? 0.3 : a === 'soir' ? 0.28 : a === 'nuit' ? 0.12 : 0.1), sr = 38 * U;
  const gs = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr * 2.6); gs.addColorStop(0, a === 'nuit' ? 'rgba(255,255,230,.95)' : 'rgba(255,240,170,.95)'); gs.addColorStop(0.35, a === 'nuit' ? 'rgba(230,240,255,.35)' : 'rgba(255,200,100,.35)'); gs.addColorStop(1, 'rgba(255,200,100,0)');
  ctx.fillStyle = gs; ctx.beginPath(); ctx.arc(sx, sy, sr * 2.6, 0, 7); ctx.fill(); ctx.fillStyle = a === 'nuit' ? '#f4f0dc' : '#fff4c0'; ctx.beginPath(); ctx.arc(sx, sy, sr * 0.62, 0, 7); ctx.fill();
  // nuages
  ctx.fillStyle = a === 'nuit' ? 'rgba(120,130,190,.35)' : a === 'pluie' ? 'rgba(90,100,110,.75)' : 'rgba(255,255,255,.55)';
  for (let i = 0; i < 4; i++) { const cx = ((i * 0.31 + t * 0.006 * (1 + i * 0.2)) % 1.3 - 0.15) * W, cy = H * (0.07 + i * 0.05); [[0, 0, 26], [22, -6, 20], [-22, 4, 18], [42, 6, 16]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(cx + dx * U, cy + dy * U, r * U, 0, 7); ctx.fill(); }); }
  // Piton des Neiges et collines
  const hor = route().hor;
  ctx.fillStyle = a === 'nuit' ? '#1a2250' : a === 'soir' ? '#5a3a78' : a === 'pluie' ? '#5a6a70' : '#5a7ab0'; ctx.beginPath(); ctx.moveTo(0, hor);
  [[0, 0.86], [0.12, 0.7], [0.22, 0.52], [0.3, 0.6], [0.4, 0.34], [0.5, 0.5], [0.58, 0.28], [0.66, 0.46], [0.78, 0.6], [0.9, 0.7], [1, 0.8]].forEach(([x, y]) => ctx.lineTo(x * W, hor - (1 - y) * H * 0.3)); ctx.lineTo(W, hor); ctx.closePath(); ctx.fill();
  ctx.fillStyle = a === 'nuit' ? '#12331f' : a === 'soir' ? '#3a5a3a' : '#3f9a4a'; ctx.beginPath(); ctx.moveTo(0, hor + 2); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, hor - 14 * U - 10 * U * Math.sin(x * 0.012 + 1)); ctx.lineTo(W, hor + 2); ctx.closePath(); ctx.fill();
}
function dessinerRoute(c) {
  const r = route(), a = c.ambiance; const vert = a === 'nuit' ? ['#0e2a1a', '#123a24'] : a === 'soir' ? ['#2e5a32', '#3c6e3a'] : a === 'pluie' ? ['#3a6a4a', '#4a7a52'] : ['#3a9a40', '#58b848'];
  ctx.fillStyle = vert[0]; ctx.fillRect(0, r.hor, W, H - r.hor);
  // bandes de canne qui défilent
  for (let i = 0; i < 14; i++) { const z0 = ((i / 14 + t * vitesse * 0.35) % 1), z1 = z0 + 0.04, p0 = Math.pow(z0, 1.9), p1 = Math.pow(z1, 1.9); const y0 = r.hor + (r.bas + 70 * U - r.hor) * p0, y1 = r.hor + (r.bas + 70 * U - r.hor) * Math.min(1, p1);
    ctx.fillStyle = i % 2 ? vert[1] : vert[0]; ctx.fillRect(0, y0, W, Math.max(1, y1 - y0)); }
  // chemin de terre
  const top = 0.3 * r.demi, bot = 1.12 * r.demi; ctx.fillStyle = a === 'nuit' ? '#3a2a22' : a === 'pluie' ? '#7a5a40' : '#c89a64'; ctx.beginPath(); ctx.moveTo(r.cx - top, r.hor); ctx.lineTo(r.cx + top, r.hor); ctx.lineTo(r.cx + bot * 1.12, H); ctx.lineTo(r.cx - bot * 1.12, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; for (let i = 0; i < 8; i++) { const z = Math.pow(((i / 8 + t * vitesse * 0.5) % 1), 1.6), y = r.hor + (H - r.hor) * z; ctx.beginPath(); ctx.moveTo(r.cx - (top + (bot * 1.12 - top) * z), y); ctx.lineTo(r.cx + (top + (bot * 1.12 - top) * z), y); ctx.stroke(); }
  // tiges de canne et fleurs sur les côtés
  for (let i = 0; i < 12; i++) { const z = Math.pow(((i / 12 + t * vitesse * 0.5) % 1), 1.7), y = r.hor + (H - r.hor) * z, s = 0.25 + 0.9 * z, ex = (top + (bot * 1.12 - top) * z);
    [-1, 1].forEach(sg => { const x = r.cx + sg * (ex + 16 * U * s); ctx.strokeStyle = a === 'nuit' ? '#1f5a30' : '#9ad05a'; ctx.lineWidth = 3 * s * U; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x + k * 7 * s * U, y); ctx.lineTo(x + k * 12 * s * U + sg * 6 * s * U, y - 46 * s * U); ctx.stroke(); } if (i % 3 === 0) { ctx.fillStyle = '#e8283a'; ctx.beginPath(); ctx.arc(x + sg * 24 * s * U, y - 4 * s * U, 5 * s * U, 0, 7); ctx.fill(); } }); }
}
function dessinerLettre(it) {
  const p = ecranDe(it.x, it.z), R = 30 * U * p.s; if (R < 2) return; const ok = it.ch === lettres[posLettre];
  ctx.save(); ctx.translate(p.x, p.y - R * 0.7 + Math.sin(t * 4 + it.tourne) * 3 * U * p.s);
  if (mode === 'trankil' && ok) { ctx.fillStyle = 'rgba(255,240,150,.4)'; ctx.beginPath(); ctx.arc(0, 0, R * 1.45 + Math.sin(t * 7) * 3, 0, 7); ctx.fill(); }
  const g = ctx.createRadialGradient(-R * 0.3, -R * 0.35, 2, 0, 0, R); g.addColorStop(0, '#fff6c0'); g.addColorStop(0.5, '#ffb23a'); g.addColorStop(1, '#d8602a'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.lineWidth = 3 * p.s; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.fillStyle = '#4a1a08'; ctx.font = `${Math.round(R * 1.25)}px Bangers, system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.ch, 0, R * 0.06); ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, R * 0.8, R * 0.22, 0, 0, 7); ctx.fill();
}
function dessinerCaillou(it) { const p = ecranDe(it.x, it.z), R = 26 * U * p.s; ctx.fillStyle = '#6a6a72'; ctx.beginPath(); ctx.moveTo(p.x - R, p.y); ctx.lineTo(p.x - R * 0.7, p.y - R * 0.8); ctx.lineTo(p.x, p.y - R * 1.15); ctx.lineTo(p.x + R * 0.8, p.y - R * 0.6); ctx.lineTo(p.x + R, p.y); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.moveTo(p.x - R * 0.6, p.y - R * 0.7); ctx.lineTo(p.x, p.y - R * 1.1); ctx.lineTo(p.x - R * 0.1, p.y - R * 0.5); ctx.fill(); }
function dessinerLetchi(it) {
  const p = ecranDe(it.x, it.z), R = 17 * U * p.s; ctx.save(); ctx.translate(p.x, p.y - R * 1.6 + Math.sin(t * 5 + it.tourne) * 3 * U * p.s);
  ctx.fillStyle = '#2f9a3a'; ctx.beginPath(); ctx.ellipse(R * 0.3, -R * 1.2, R * 0.7, R * 0.28, -0.6, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(-R * 0.3, -R * 0.3, 1, 0, 0, R); g.addColorStop(0, '#ff6a6a'); g.addColorStop(1, '#b0101e'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(120,0,10,.35)'; for (let i = 0; i < 9; i++) { const a = i * 2.4, d = R * (0.25 + (i % 3) * 0.22); ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, R * 0.1, 0, 7); ctx.fill(); }
  ctx.restore();
}
function dessinerHeros() {
  const p = ecranDe(xp, 0.93), s = p.s, b = Math.sin(t * 12) * 3 * U * s; ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 2, 22 * U * s, 6 * U * s, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#6a3a22'; ctx.lineWidth = 7 * U * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-6 * U * s, -22 * U * s); ctx.lineTo(-8 * U * s + b, 0); ctx.moveTo(6 * U * s, -22 * U * s); ctx.lineTo(8 * U * s - b, 0); ctx.stroke();
  ctx.fillStyle = '#e8283a'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-13 * U * s, -52 * U * s, 26 * U * s, 34 * U * s, 8 * U * s) : ctx.rect(-13 * U * s, -52 * U * s, 26 * U * s, 34 * U * s); ctx.fill();
  ctx.strokeStyle = '#8a4a2a'; ctx.lineWidth = 6 * U * s; ctx.beginPath(); ctx.moveTo(-13 * U * s, -44 * U * s); ctx.lineTo(-20 * U * s, -30 * U * s - b); ctx.moveTo(13 * U * s, -44 * U * s); ctx.lineTo(20 * U * s, -66 * U * s); ctx.stroke();
  ctx.fillStyle = '#fff6e0'; ctx.fillRect(14 * U * s, -86 * U * s, 11 * U * s, 22 * U * s); ctx.fillStyle = '#e8283a'; ctx.fillRect(14 * U * s, -78 * U * s, 11 * U * s, 3 * U * s);
  ctx.fillStyle = '#8a4a2a'; ctx.beginPath(); ctx.arc(0, -64 * U * s, 12 * U * s, 0, 7); ctx.fill(); ctx.fillStyle = '#1a1208'; ctx.beginPath(); ctx.arc(0, -70 * U * s, 12.5 * U * s, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-4 * U * s, -64 * U * s, 2 * U * s, 0, 7); ctx.arc(4 * U * s, -64 * U * s, 2 * U * s, 0, 7); ctx.fill(); ctx.restore();
}
function dessinerOiseau(c) { // paille-en-queue
  const a = c.ambiance, x = ((oiseau.x + t * 0.03) % 1.4 - 0.2) * W, y = H * 0.2 + Math.sin(t * 0.8) * 10 * U, ail = Math.sin(t * 6) * 8 * U;
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = a === 'nuit' ? '#cfd6ff' : '#fff'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 3 * U; ctx.beginPath(); ctx.moveTo(-14 * U, ail); ctx.quadraticCurveTo(-4 * U, -6 * U, 0, 0); ctx.quadraticCurveTo(4 * U, -6 * U, 14 * U, ail); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, 7 * U, 3 * U, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#e8283a'; ctx.beginPath(); ctx.moveTo(-6 * U, 0); ctx.lineTo(-30 * U, 6 * U); ctx.stroke(); ctx.restore();
}

// ---------------------------------------------------------------- boucle
let dernier = performance.now();
function boucle(now) {
  requestAnimationFrame(boucle); let dt = Math.min(0.05, (now - dernier) / 1000); dernier = now; if (pauseJeu) dt = 0;
  t += dt; const c = (tourne || ['intro', 'fin'].includes(etat)) ? info.ch : CHAPITRES[9];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.save();
  if (tShake > 0) { tShake -= dt; ctx.translate(rnd(-4, 4) * U, rnd(-3, 3) * U); }
  dessinerCiel(c); dessinerOiseau(c); dessinerRoute(c);
  if (tourne) {
    xp += (xcible - xp) * Math.min(1, dt * 14);
    tSpawn -= dt; const ecart = mode === 'trankil' ? 1.05 - 0.25 * info.d : 0.9 - 0.3 * info.d; if (tSpawn <= 0) { spawn(); tSpawn = ecart * rnd(0.7, 1.15); }
    items.forEach(it => { it.z += dt * vitesse * (0.55 + it.z * 0.9); });
    for (const it of items) if (!it.vu && it.z > 0.86 && it.z < 1.02 && Math.abs(it.x - xp) < (it.type === 'letchi' ? 0.3 : 0.24)) { it.vu = true; ramasser(it); }
    items = items.filter(i => i.z < 1.05 && !i.vu);
    items.slice().sort((a, b) => a.z - b.z).forEach(it => it.type === 'lettre' ? dessinerLettre(it) : it.type === 'caillou' ? dessinerCaillou(it) : dessinerLetchi(it));
    dessinerHeros();
  }
  // pluie et ambiance
  if (c.ambiance === 'pluie') { ctx.strokeStyle = 'rgba(210,230,255,.55)'; ctx.lineWidth = 1.5; pluie.forEach(g => { g.y += dt * g.v * 1.3; if (g.y > 1) { g.y = 0; g.x = Math.random(); } ctx.beginPath(); ctx.moveTo(g.x * W, g.y * H); ctx.lineTo(g.x * W - 5, g.y * H + 18 * U); ctx.stroke(); }); }
  ctx.restore();
}
requestAnimationFrame(boucle);

// ---------------------------------------------------------------- iakwfx : le jeu déclare ses niveaux et ses expériences réels
window.__niveaux = NB_NIVEAUX; window.__experiences = 4;
const FICHE = { theme: 'reunion', public: 'tous', niveauxCrees: NB_NIVEAUX, experiencesCreees: 4, integreKwFX: true, voix: false, boutonSilence: true, pression: false, serieVisible: true, ambianceCoherente: true, creoleVerifie: true, signature: '20 désanm 1848 : attrape les lettres, relie les mots, réponds aux questions, et apprends le créole en suivant l\'histoire de l\'abolition.', niveaux: NB_NIVEAUX };
try { if (fx && fx.iakwfx) fx.iakwfx({ jeu: JEU_ID, renderer: null, def: FICHE }); } catch (e) {}
{ let essais = 0; const ti = setInterval(() => { essais++; try { if (window.kwoeuvre && window.kwoeuvre.fiche) { window.kwoeuvre.fiche(FICHE); clearInterval(ti); } } catch (e) {} if (essais > 60) clearInterval(ti); }, 500); }

// ---------------------------------------------------------------- départ
window.__d48 = { demarrer, ouvrirCarte, ouvrirCarnet, menu, ouvrirChapitre, save: () => save, etat: () => etat, lancer, finNiveau };
majSon(); menu();
setTimeout(() => { $('charge').classList.add('vide'); window.PRET = true; const n = parseInt(PARAMS.get('niv') || '0', 10); if (n) demarrer(PARAMS.get('mode') === 'probleme' ? 'probleme' : 'trankil', n); }, 500);
