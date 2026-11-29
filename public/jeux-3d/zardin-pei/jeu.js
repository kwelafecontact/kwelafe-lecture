// =====================================================================
// Zardin Péi · Kwélafé Production · l'interface du jeu
// Écrans, parcelles, actions, mini-jeux (pollinisation, œilletonnage,
// ateliers, cueillette), semaine animée avec la météo KwFX, bilan,
// letchis précieux. Le moteur (moteur.js) décide de tout ce qui pousse.
// =====================================================================
import * as THREE from 'three';
import { creerLetchiPrecieux, environnementBijoutier, briserLetchi } from '../commun/letchi-precieux.js';
import { brancherLetchis } from '../commun/letchis-jeu.js';
import { TERROIRS, ORDRE_TERROIRS, CULTURES, ORDRE_CULTURES, ATELIERS, FICHES, MOIS, JOURS, saisonDe } from './donnees.js';
import * as M from './moteur.js';
import * as D from './dessin.js';

const $ = id => document.getElementById(id);
const PARAMS = new URLSearchParams(location.search), TEST = PARAMS.has('test');
const PETIT = Math.min(innerWidth, innerHeight) < 500 || /iPhone/.test(navigator.userAgent);
const rnd = (a, b) => a + Math.random() * (b - a);
const CLE = mode => 'zardinpei_v1_' + mode;
const REGLAGES = 'zardinpei_reglages';

let e = null;                 // état du moteur
let tid = 'kaz';              // terroir affiché
let sel = -1;                 // case choisie
let phase = 'menu';           // menu | jeu | semaine | mini | bilan
let reglages = { son: true };
try { Object.assign(reglages, JSON.parse(localStorage.getItem(REGLAGES) || '{}')); } catch (x) {}

// ------------------------------------------------------------- sons
let ac = null; const tampons = {}, enCharge = {};
const FICHIERS = { arrosoir: 'arrosoir', cueille: 'cueille-1', cueille2: 'cueille', tink: 'tink', diamant: 'diamant', aspire: 'aspire', absorbe: 'absorbe', mariage: 'mariage-1', mariage2: 'mariage-2',
  ouvre: 'ouvre', parfait: 'parfait', fane: 'fane', niveau: 'niveau', van: 'van', bertel: 'bertel', merle: 'merle', tonnerre: 'tonnerre', vent: 'vent', oiseau: 'oiseau', eau: 'eau' };
function audio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (x) { return; }
  for (const k of ['arrosoir', 'cueille', 'tink', 'parfait', 'ouvre', 'mariage']) charger(k);
}
function charger(k) {
  if (!ac || tampons[k] || enCharge[k]) return; enCharge[k] = true;
  fetch('./sons/' + FICHIERS[k] + '.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(t => { tampons[k] = t; }).catch(() => {});
}
function jouer(k, vol = 0.7, vitesse = 1) {
  if (!reglages.son || !ac) return false; const t = tampons[k]; if (!t) { charger(k); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = t; s.playbackRate.value = vitesse; g.gain.value = vol; s.connect(g).connect(ac.destination); s.start(); return true;
}

// ------------------------------------------------------------- KwFX
const scene = $('scene');
const fx = window.KwFX ? KwFX.init({
  theme: 'flore', public: 'enfant', manga: 1, mode: 'trankil', support: 'web', jeu: 'zardin-pei', conteneur: scene,
  sons: reglages.son, sonsPack: '../commun/kwfx-sons/', sonsEvenements: ['victoire', 'debut', 'presque', 'pepite'],
  messages: true, messagesTypes: ['serie', 'record', 'encourage'], echelleMessages: 0.5, hautMessages: '28%',
  dprMax: PETIT ? 1.5 : 2, secousses: false, vibrations: false,
}) : null;
let ciel = null;
try { if (fx && fx.cielVivant) ciel = fx.cielVivant({ heure: 9.5, vitesse: 0, nuages: 0.35, lune: 'auto' }); } catch (x) { ciel = null; }

// ------------------------------------------------------------- canvas et disposition
const toile = $('toile'), ctx = toile.getContext('2d');
let W = 0, H = 0, DPR = 1, sol = 0, horizon = 0, cases = [];
const decorCache = document.createElement('canvas'); let decorCle = '';
const plantesCache = new Map();
function redimensionner() {
  W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, PETIT ? 1.75 : 2);
  toile.width = Math.round(W * DPR); toile.height = Math.round(H * DPR);
  decorCache.width = toile.width; decorCache.height = toile.height; decorCle = '';
  plantesCache.clear();
  horizon = H * (W > H ? 0.37 : 0.4); sol = H * (W > H ? 0.43 : 0.47);
  const barreH = W > H ? (H < 500 ? 80 : 175) : 150;
  const haut = sol + H * 0.04, bas = H - barreH - 6, dispo = bas - haut;
  const wBase = Math.min(W * (W > H ? 0.16 : 0.28), dispo * (W > H ? 0.6 : 0.62));
  cases = [];
  const xs = W > H ? [0.32, 0.5, 0.68] : [0.2, 0.5, 0.8], xsAv = W > H ? [0.28, 0.5, 0.72] : [0.18, 0.5, 0.82];
  const yAr = W > H ? 0.42 : 0.46, yAv = W > H ? 0.9 : 0.98;
  for (let i = 0; i < 3; i++) cases.push({ x: W * xs[i], y: haut + dispo * yAr, w: wBase * 0.82, seed: 11 + i * 7 });
  for (let i = 0; i < 3; i++) cases.push({ x: W * xsAv[i], y: haut + dispo * yAv, w: wBase, seed: 41 + i * 5 });
  placerCases();
  if (fx && fx.redimensionner) try { fx.redimensionner(); } catch (x) {}
  if (trois) trois.taille();
}
addEventListener('resize', () => { redimensionner(); });

// ------------------------------------------------------------- lumière du jour
let heure = 9.5, meteoVue = null, ventVue = 0.2;
function lumiere() {
  let l = 1;
  if (heure < 5.5 || heure > 19) l = 0.38; else if (heure < 7) l = 0.38 + (heure - 5.5) / 1.5 * 0.62; else if (heure > 17.5) l = 1 - (heure - 17.5) / 1.5 * 0.62;
  const k = { avalasse: 0.78, orage: 0.7, cyclone: 0.62, nuages: 0.9, brume: 0.86 }[meteoVue] || 1;
  return Math.max(0.3, l * k);
}

// ------------------------------------------------------------- rendu
let t0 = performance.now(), temps = 0;
function cleplante(L, w, lum) {
  const p = L.p, fr = (p.fruits || []).map(f => Math.min(30, Math.floor(f.j / 3))).join('.');
  return [L.c.id, L.stade, Math.round((p.prog || 0) * 30), fr, L.fleurs, p.tuteur ? 1 : 0, p.glu ? 1 : 0, Math.round(p.sante * 5), p.regime == null ? '-' : Math.floor(p.regime / 3), p.cycle, Math.round((p.charge || 0) * 5), p.floraison == null ? 0 : 1, p.motte ? 1 : 0, Math.round(w), Math.round(lum * 20)].join('|');
}
function planteImage(L, c, lum) {
  const cle = cleplante(L, c.w, lum) + '|' + c.seed; let im = plantesCache.get(cle);
  if (im) return im;
  const pw = c.w * 1.3, cw = pw * 1.9, ch = pw * 2.4; im = document.createElement('canvas'); im.width = Math.ceil(cw * DPR); im.height = Math.ceil(ch * DPR);
  const g = im.getContext('2d'); g.scale(DPR, DPR);
  D.plante(g, L, cw / 2, ch * 0.88, pw, { lum, t: 0, vent: 0, fixe: true, visuels: true }, c.seed);
  im.ax = cw / 2; im.ay = ch * 0.88; im.cw = cw; im.ch = ch;
  if (plantesCache.size > 160) plantesCache.clear();
  plantesCache.set(cle, im); return im;
}
function dessiner() {
  const maintenant = performance.now(), dt = Math.min(0.05, (maintenant - t0) / 1000); t0 = maintenant; temps += dt;
  requestAnimationFrame(dessiner);
  if (!e || phase === 'menu' && !e) return;
  const T = TERROIRS[tid], lum = lumiere(), saison = saisonDe(M.moisDeSemaine(e));
  // décor mis en cache : redessiné seulement quand la lumière change vraiment
  const cle = [tid, saison, Math.round(lum * 25), W, H].join('|');
  if (cle !== decorCle) {
    const g = decorCache.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
    D.decor(g, W, H, { terroir: T, saison, lum, t: 0, vent: 0, secheresse: 0 });
    g.save(); g.beginPath(); g.rect(0, horizon - H * 0.12, W, H); g.clip(); D.grainPapier(g, W, H); g.restore();
    decorCle = cle;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, toile.width, toile.height); ctx.drawImage(decorCache, 0, 0);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const Tz = e.terroirs[tid];
  for (let i = 0; i < 6; i++) {
    const c = cases[i], cs = Tz.cases[i];
    D.parcelle(ctx, cs, null, c, { lum, t: temps, vent: ventVue, paille: Tz.paille > 0, selection: sel === i && phase === 'jeu' });
    const L = M.lirePlante(e, tid, i);
    if (L) {
      const im = planteImage(L, c, lum), h = c.w * 0.34, sway = Math.sin(temps * 1.6 + c.seed) * (0.015 + ventVue * 0.05) * (L.c.type === 'arbre' ? 0.5 : 1);
      ctx.save(); ctx.translate(c.x, c.y - h * 0.42); ctx.rotate(sway); ctx.drawImage(im, -im.ax, -im.ay, im.cw, im.ch); ctx.restore();
    }
    if (Tz.piques > 0 && i === 4) { // fruits piqués tombés au sol
      for (let k = 0; k < Math.min(6, Tz.piques); k++) { ctx.fillStyle = 'rgba(120,80,30,.85)'; ctx.beginPath(); ctx.ellipse(c.x - c.w * 0.3 + k * c.w * 0.12, c.y - 2, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.arc(c.x - c.w * 0.3 + k * c.w * 0.12 + 1, c.y - 3, 1.2, 0, 7); ctx.fill(); }
    }
  }
  if (trois) trois.boucle(dt);
}

// ------------------------------------------------------------- cases (boutons au-dessus du dessin)
const casesEl = $('cases'); const boutonsCases = [];
for (let i = 0; i < 6; i++) {
  const b = document.createElement('button'); b.className = 'case'; b.setAttribute('aria-label', 'Case ' + (i + 1));
  b.innerHTML = '<div class="badges"></div><div class="jauge"><i></i><b></b></div><span class="vide-plus">＋</span>';
  b.onclick = () => { audio(); if (phase !== 'jeu') return; choisirCase(i); };
  casesEl.appendChild(b); boutonsCases.push(b);
}
function placerCases() {
  cases.forEach((c, i) => { const b = boutonsCases[i]; const hh = c.w * 0.34; b.style.left = c.x + 'px'; b.style.top = (c.y - hh * 0.9) + 'px'; b.style.width = c.w * 1.05 + 'px'; b.style.height = c.w * 1.0 + 'px'; });
}
function majCases() {
  if (!e) return; const Tz = e.terroirs[tid];
  boutonsCases.forEach((b, i) => {
    const cs = Tz.cases[i], L = M.lirePlante(e, tid, i), badges = [];
    b.querySelector('.vide-plus').style.display = L ? 'none' : '';
    const j = b.querySelector('.jauge');
    if (L && L.stade !== 'mort') {
      if (L.peutRecolter) badges.push(['🧺', 'pret']);
      if (L.fleurs > 0) badges.push(['🌼' + L.fleurs, 'fleur']);
      if (L.besoins.includes('soif')) badges.push(['💧', 'alerte']);
      if (L.besoins.includes('noye')) badges.push(['🌊', 'alerte']);
      if (L.besoins.includes('tuteur')) badges.push(['🪵', '']);
      if (L.besoins.includes('repiquer')) badges.push(['🌱', '']);
      if (L.gestes.some(g => ['tif', 'oeilleton', 'ombrage', 'glu'].includes(g)) && badges.length < 2) badges.push(['✋', '']);
      j.style.display = ''; j.querySelector('i').style.left = L.c.eau[0] * 100 + '%'; j.querySelector('i').style.width = (L.c.eau[1] - L.c.eau[0]) * 100 + '%'; j.querySelector('b').style.width = cs.eau * 100 + '%';
      b.setAttribute('aria-label', `${L.c.nom}, ${nomStade(L)}` + (L.peutRecolter ? ', prêt à récolter' : ''));
    } else if (L) { badges.push(['🥀', 'alerte']); j.style.display = 'none'; b.setAttribute('aria-label', `${L.c.nom} mort`); }
    else { j.style.display = 'none'; b.setAttribute('aria-label', `Case ${i + 1} libre : planter`); }
    b.querySelector('.badges').innerHTML = badges.slice(0, 3).map(([t, c]) => `<span class="badge ${c}">${t}</span>`).join('');
  });
}
function nomStade(L) {
  return { terre: 'tout juste planté', jeune: 'jeune plant', adulte: 'plant adulte', fleur: 'en fleur', fruitVert: 'fruits verts', mur: 'prêt à récolter', tropMur: 'un peu trop mûr', mort: 'mort' }[L.stade] || L.stade;
}

// ------------------------------------------------------------- HUD et barre d'actions
function majHud() {
  if (!e) return;
  const T = TERROIRS[tid], m = M.moisDeSemaine(e), s = saisonDe(m), sem = e.semaine % 4;
  $('lieu').innerHTML = `<b>${T.nom}</b><span>Semaine ${e.semaine + 1} · ${['début', 'mi', 'mi', 'fin'][sem]}-${MOIS[m]} · <i>${s === 'pluies' ? 'saison des pluies' : 'saison sèche'}</i></span>`.replace('mi-', 'mi-').replace('début-', 'début ').replace('fin-', 'fin ');
  const max = M.coupsMax(e); let h = ''; for (let k = 0; k < max; k++) h += `<span class="main${k < e.coups ? '' : ' vide'}">✋</span>`;
  $('coups').innerHTML = h + `<span style="margin-left:4px">${e.coups}</span>`; $('coups').setAttribute('aria-label', `${e.coups} coups de main sur ${max} cette semaine`);
  const prev = e.meteo.prevision[tid][0]; $('btnMeteo').textContent = M.CIEL[prev].icone;
  const neuves = e.nouveautes.length; $('btnCarnet').innerHTML = '📒' + (neuves ? `<span class="nb">${neuves}</span>` : '');
  const kazAlerte = e.ateliers.some(a => { const et = ATELIERS[a.id].etapes[a.etape]; return et && !['soleil', 'attendre'].includes(et.type); }) || (e.commande && peutLivrer());
  $('btnKaz').innerHTML = '🏠' + (kazAlerte ? '<span class="nb">!</span>' : '');
  // bandeau cyclone
  const b = $('bandeau');
  if (phase === 'jeu' && e.cyclone && e.cyclone.semaine === e.semaine + 1) { b.className = 'pre'; b.textContent = e.cyclone.auLarge ? `Pré-alerte : le cyclone ${e.cyclone.nom} passera au large la semaine prochaine.` : `Pré-alerte cyclonique : ${e.cyclone.nom} approche. Prépare tes parcelles avec 🌀.`; }
  else if (phase === 'jeu' && e.meteo.cyclone && !e.meteo.cyclone.auLarge) { b.className = 'orange'; b.textContent = `Alerte orange : ${e.meteo.cyclone.nom} sera là dans les 24 heures. Dernière chance pour préparer 🌀.`; }
  else if (phase === 'jeu') b.className = 'cache';
}
function peutLivrer() { const c = e.commande; if (!c) return false; const r = c.demande in e.produits ? e.produits : e.recoltes; return (r[c.demande] || 0) >= c.n; }
function majActions() {
  if (!e) return; const T = e.terroirs[tid], A = [];
  const cycloneProche = (e.cyclone && e.cyclone.semaine === e.semaine + 1 && !e.cyclone.auLarge) || (e.meteo.cyclone && !e.meteo.cyclone.auLarge);
  if (cycloneProche) A.push({ id: 'cyclone', em: '🌀', txt: T.prepare ? 'Prête' : 'Préparer', cout: 1, off: T.prepare, alerte: !T.prepare });
  A.push({ id: 'arroser', em: '💧', txt: 'Arroser', cout: 1 });
  if (T.piques) A.push({ id: 'ramasser', em: '🧺', txt: `Piqués (${T.piques})`, cout: 1, alerte: true });
  A.push({ id: 'pailler', em: '🌾', txt: T.paille > 0 ? `Paillé ${T.paille} s.` : 'Pailler', cout: 1, off: T.paille > 2 });
  A.push({ id: 'fumer', em: '🍂', txt: T.fumure > 0 ? `Compost ${T.fumure} s.` : 'Compost', cout: 1, off: T.fumure > 1 });
  A.push({ id: 'pieges', em: '🪤', txt: T.pieges > 0 ? `Pièges ${T.pieges} s.` : 'Pièges', cout: 1, off: T.pieges > 2 });
  if (M.sortieGoyaviersPossible(e)) A.push({ id: 'goyaviers', em: '🫐', txt: 'Goyaviers', alerte: true });
  A.push({ id: 'carte', em: '🗺️', txt: 'Terroirs' });
  $('actions').innerHTML = A.map(a => `<button class="act${a.alerte ? ' alerte' : ''}" data-a="${a.id}" ${a.off ? 'disabled' : ''} aria-label="${a.txt}">${a.em}<small>${a.txt}</small>${a.cout ? `<span class="cout">${a.cout}✋</span>` : ''}</button>`).join('');
  for (const b of $('actions').querySelectorAll('.act')) b.onclick = () => { audio(); actionParcelle(b.dataset.a); };
}
function majTout() { majHud(); majCases(); majActions(); }

// ------------------------------------------------------------- messages
let toastT = 0;
function toast(msg, ms = 2600) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function ecranCase(i) { const c = cases[i]; return { x: c.x, y: c.y - c.w * 0.6 }; }
function resultat(r, i = null) {
  if (!r) return;
  toast(r.msg, r.ok ? 2800 : 3200);
  if (r.ok) { const p = i != null ? ecranCase(i) : { x: W / 2, y: H * 0.55 }; if (fx) fx.joue('etincelles', { x: p.x, y: p.y, intensite: 0.4 }); animerCoup(); }
  else if (fx && i != null) { const p = ecranCase(i); fx.evenement('presque', { x: p.x, y: p.y }); }
  majTout(); sauver();
}
function animerCoup() { const mains = $('coups').querySelectorAll('.main'); const m = mains[e.coups]; if (m) { m.classList.add('part'); } }

// ------------------------------------------------------------- actions de parcelle
function actionParcelle(id) {
  if (phase !== 'jeu') return;
  const p = { x: W / 2, y: (cases[1].y + cases[4].y) / 2 };
  switch (id) {
    case 'arroser': { const r = M.arroser(e, tid); if (r.ok) { jouer('arrosoir', 0.6); if (fx) for (const c of cases) fx.joue('pluie', { x: c.x, y: c.y - c.w * 0.5, intensite: 0.35 }); } resultat(r); break; }
    case 'pailler': resultat(M.pailler(e, tid)); if (e.terroirs[tid].paille === 6) jouer('bertel', 0.5); break;
    case 'fumer': { const r = M.fumer(e, tid); if (r.ok && fx) fx.joue('feuilles', { x: p.x, y: p.y, intensite: 0.5 }); resultat(r); break; }
    case 'ramasser': { const r = M.ramasser(e, tid); if (r.ok) { jouer('cueille2', 0.6); if (!e.fiches.includes('r:augmentorium')) {} } resultat(r); break; }
    case 'pieges': resultat(M.pieges(e, tid)); break;
    case 'cyclone': { const r = M.preparerCyclone(e, tid); if (r.ok) jouer('bertel', 0.6, 0.8); resultat(r); break; }
    case 'goyaviers': miniGoyaviers(); break;
    case 'carte': ouvrirCarte(); break;
  }
}

// ------------------------------------------------------------- panneaux
const panneau = $('panneau'), voile = $('voilePanneau');
function ouvrirPanneau(html, apres) {
  panneau.innerHTML = '<button class="fermer" aria-label="Fermer">✕</button>' + html; panneau.classList.remove('cache'); voile.classList.remove('cache');
  panneau.querySelector('.fermer').onclick = fermerPanneau; panneau.scrollTop = 0; if (apres) apres(panneau);
}
function fermerPanneau() { panneau.classList.add('cache'); voile.classList.add('cache'); sel = -1; }
voile.onclick = fermerPanneau;

const NOM_GESTE = { tuteur: 'Planter un tuteur', repiquer: 'Repiquer la motte', tif: 'Déclencher la floraison', pincer: 'Pincer des brèdes', oeilleton: 'Choisir le rejet successeur', ombrage: 'Couper l\'ombrage', glu: 'Poser un anneau de glu', polliniser: 'Polliniser les fleurs' };
const AIDE_GESTE = {
  tif: 'On déclenche la floraison de l\'ananas quand le plant est assez fort. Trop tôt, le fruit reste petit.',
  ombrage: 'En saison sèche, couper l\'ombrage stresse la liane : elle fleurit quelques semaines plus tard.',
  oeilleton: 'Garder un seul rejet bien placé : la bananeraie reste en ordre et le prochain régime vient plus vite.',
  glu: 'Un anneau collant au pied du tuteur empêche les fourmis de monter.',
};
function choisirCase(i) {
  sel = i; const L = M.lirePlante(e, tid, i);
  if (!L) return ouvrirSachet(i);
  const { c, p } = L, cs = e.terroirs[tid].cases[i];
  if (L.stade === 'mort') return ouvrirPanneau(`<h2>${c.nom}</h2><p>La plante n'a pas tenu. Arrache-la pour libérer la case.</p><button class="btn" id="arr">Arracher</button>`, P => { P.querySelector('#arr').onclick = () => { resultat(M.arracher(e, tid, i)); fermerPanneau(); }; });
  const q = M.qualiteTerroir(c, tid), terr = q === 1 ? 'terroir idéal ★' : q === 0.75 ? 'terroir convenable' : 'terroir difficile';
  let conseil = '';
  if (L.besoins.includes('soif')) conseil = 'La terre est trop sèche pour lui : arrose la parcelle.';
  else if (L.besoins.includes('noye')) conseil = c.sensibleExces ? 'Trop d\'eau : ses racines risquent de pourrir. N\'arrose plus, paille ou attends le soleil.' : 'La terre est gorgée d\'eau, il pousse moins vite.';
  else if (L.besoins.includes('tuteur')) conseil = 'Cette liane a besoin d\'un support pour grimper.';
  else if (L.besoins.includes('repiquer')) conseil = 'La motte est prête : repique-la au champ.';
  else if (L.attente) conseil = L.attente;
  else if (L.peutRecolter) conseil = c.signe;
  else if (L.fleurs) conseil = c.id === 'vanille' ? 'Chaque fleur ne s\'ouvre qu\'une matinée : pollinise-les cette semaine.' : 'Ces fleurs ne durent pas : pollinise-les cette semaine.';
  else if (c.type === 'arbre' && p.prog >= 1) conseil = c.id === 'letchi' ? (p.inductionEnCours ? `L'hiver prépare la floraison : ${Math.round(p.induction)} nuits fraîches comptées. N'arrose pas trop.` : 'Il fleurira après un hiver frais et sec. Récolte de mi-novembre à fin décembre.') : (p.inductionEnCours ? `La saison sèche prépare la floraison : ${Math.round(p.induction)} jours secs comptés.` : 'Il fleurira après la saison sèche ; récolte en saison chaude.');
  else if (c.type === 'liane' && p.prog >= 1 && !p.fruits.length) conseil = c.id === 'vanille' ? 'Liane adulte. Elle fleurit de septembre à décembre, ou quelques semaines après qu\'on lui coupe l\'ombrage en saison sèche.' : 'Elle fleurit en saison chaude, de décembre à mai.';
  else conseil = c.signe;
  const eauPct = Math.round(cs.eau * 100);
  const gestes = L.gestes.map(g => `<button class="btn${g === 'polliniser' ? ' or' : ''}" data-g="${g}">${NOM_GESTE[g]}${g === 'polliniser' ? ` (${L.fleurs})` : ''} <span class="cout">1✋</span></button>`).join('');
  const aide = L.gestes.filter(g => AIDE_GESTE[g]).map(g => `<p class="sous">${AIDE_GESTE[g]}</p>`).join('');
  ouvrirPanneau(`
    <h2>${c.nom} <span class="sous">· ${nomStade(L)}</span></h2>
    <div class="sous">${terr}${p.petit ? ' · floraison lancée trop tôt' : ''}${c.type === 'continue' || c.type === 'liane' ? ` · ${L.mur} mûr${L.mur > 1 ? 's' : ''}, ${L.vert} en cours` : ''}</div>
    <div class="barreInfo">💧 Eau <div class="piste"><i style="left:${c.eau[0] * 100}%;width:${(c.eau[1] - c.eau[0]) * 100}%"></i><b style="width:${eauPct}%;background:#4aa8e0"></b></div></div>
    <div class="barreInfo">💚 Santé <div class="piste"><b style="width:${Math.round(p.sante * 100)}%;background:${p.sante > 0.6 ? '#5fb84a' : p.sante > 0.35 ? '#e8b030' : '#d8502a'}"></b></div></div>
    <div class="barreInfo">🌱 Pousse <div class="piste"><b style="width:${Math.round(Math.min(1, p.prog) * 100)}%;background:#8ac850"></b></div></div>
    <div class="conseil">${conseil}</div>
    ${L.peutRecolter ? '<button class="btn vert" id="recolter">🧺 Récolter <span class="cout">gratuit</span></button>' : ''}
    ${gestes}${aide}
    <div><button class="btn discret" id="fiche">📒 Fiche ${c.nom}</button><button class="btn discret" id="arr">Arracher</button></div>`, P => {
    const r = P.querySelector('#recolter'); if (r) r.onclick = () => { fermerPanneau(); recolter(i); };
    for (const b of P.querySelectorAll('[data-g]')) b.onclick = () => faireGeste(i, b.dataset.g);
    P.querySelector('#fiche').onclick = () => ouvrirCarnet('c:' + c.id);
    P.querySelector('#arr').onclick = () => ouvrirPanneau(`<h2>Arracher ${c.nom} ?</h2><p>La plante sera perdue et la case libérée.</p><button class="btn" id="oui">Oui, arracher</button><button class="btn discret" id="non">Non</button>`, Q => { Q.querySelector('#oui').onclick = () => { resultat(M.arracher(e, tid, i)); fermerPanneau(); }; Q.querySelector('#non').onclick = () => choisirCase(i); });
  });
}
function faireGeste(i, g) {
  if (!M.peutDepenser(e)) { toast('Plus de coups de main cette semaine : passe à la semaine suivante.'); return; }
  fermerPanneau();
  if (g === 'polliniser') { const L = M.lirePlante(e, tid, i); return L.c.id === 'vanille' ? miniVanille(i, L.fleurs) : miniPitaya(i, L.fleurs); }
  if (g === 'oeilleton') return miniOeilleton(i);
  const r = M.geste(e, tid, i, g);
  if (r.ok) { if (g === 'pincer') { jouer('cueille', 0.6); recolteFx(i, 1, 'breds'); } else jouer('tink', 0.5); }
  resultat(r, i);
}

// ------------------------------------------------------------- sachet de plantation
const VIGNETTES = {};
function vignette(cid) {
  if (VIGNETTES[cid]) return VIGNETTES[cid];
  const c = CULTURES[cid], s = 96, cv = document.createElement('canvas'); cv.width = cv.height = s * 2; const g = cv.getContext('2d'); g.scale(2, 2);
  const p = { id: cid, prog: 1, sante: 1, age: 20, jm: 1, fruits: [{ j: 9 }, { j: 8 }, { j: 10 }, { j: 9 }], fleurs: 0, tuteur: true, motte: false, floraison: 1, regime: c.murir ? c.murir * 7 : null, cycle: 'mur', charge: 0.8, petit: false };
  const L = { c, p, stade: c.type === 'arbre' || c.type === 'unique' || c.type === 'bananier' ? 'mur' : 'mur', mur: 3, vert: 1, fleurs: 0, besoins: [], gestes: [] };
  const tall = ['arbre', 'bananier'].includes(c.type) || ['chouchou', 'vanille', 'pitaya'].includes(cid);
  D.plante(g, L, s / 2, s * 0.92, tall ? s * 0.5 : s * 0.78, { lum: 1, t: 0, vent: 0, fixe: true }, 3);
  return VIGNETTES[cid] = cv.toDataURL();
}
function ouvrirSachet(i) {
  const tk = M.trankil(e), m = M.moisDeSemaine(e);
  const cartes = ORDRE_CULTURES.map(cid => {
    const c = CULTURES[cid], q = M.qualiteTerroir(c, tid), st = e.stock[cid] || 0, dispo = tk || st > 0;
    const tag = q === 1 ? '<span class="tag ideal">★ terroir idéal</span>' : q === 0.75 ? '<span class="tag ok">convient</span>' : '<span class="tag mal">pousse mal ici</span>';
    const saison = c.moisIdeaux && !c.moisIdeaux.includes(m) ? '<span class="tag ok">hors saison</span>' : '';
    return { q, html: `<button class="carte" data-c="${cid}" ${dispo ? '' : 'disabled'}><img src="${vignette(cid)}" alt="" width="64" height="64"><br>${c.nom}${tag}${saison}${tk ? '' : `<span class="stock">${st}</span>`}</button>` };
  }).sort((a, b) => b.q - a.q).map(x => x.html).join('');
  ouvrirPanneau(`<h2>Que planter ici ?</h2><div class="sous">${TERROIRS[tid].nom} · ${MOIS[m]}${tk ? '' : ' · le chiffre indique ton matériel de plantation'}</div><div class="grille">${cartes}</div>${tk ? '' : '<p class="sous">Plus de matériel ? Les récoltes en redonnent : rejets, graines, morceaux de rhizome…</p>'}`, P => {
    for (const b of P.querySelectorAll('[data-c]')) b.onclick = () => choisirMateriel(i, b.dataset.c);
  });
}
// petit quiz : avec quoi plante-t-on cette culture ? (une seule fois par culture)
function choisirMateriel(i, cid) {
  const c = CULTURES[cid];
  if (e.vus['mat:' + cid]) return planterVraiment(i, cid);
  const autres = ORDRE_CULTURES.filter(x => x !== cid && CULTURES[x].materielTexte !== c.materielTexte).sort(() => Math.random() - 0.5).slice(0, 2).map(x => CULTURES[x].materielTexte);
  const options = [c.materielTexte, ...autres].sort(() => Math.random() - 0.5);
  ouvrirPanneau(`<h2>Pour planter : ${c.nom}</h2><p>On met en terre…</p>${options.map((o, k) => `<button class="btn" style="display:flex;width:100%;text-align:left" data-o="${k}">${o}</button>`).join('')}`, P => {
    for (const b of P.querySelectorAll('[data-o]')) b.onclick = () => {
      if (options[+b.dataset.o] === c.materielTexte) { e.vus['mat:' + cid] = 1; jouer('parfait', 0.4); planterVraiment(i, cid); }
      else { b.disabled = true; b.textContent = 'Pas tout à fait… essaie encore.'; jouer('fane', 0.3); }
    };
  });
}
function planterVraiment(i, cid) {
  const r = M.planter(e, tid, i, cid); fermerPanneau();
  if (r.ok) { jouer('bertel', 0.35, 1.3); if (fx) { const p = ecranCase(i); fx.joue('poussiere', { x: p.x, y: p.y + cases[i].w * 0.4, intensite: 0.4 }); } }
  resultat(r, i);
}

// ------------------------------------------------------------- récolte
let precieuxSemaine = 0;
function recolter(i) {
  const r = M.recolter(e, tid, i);
  if (!r.ok) return resultat(r, i);
  jouer(r.etoiles === 3 ? 'parfait' : 'cueille', 0.7);
  recolteFx(i, r.etoiles, r.produit);
  toast(`${r.msg}${r.raisons.length ? ' · ' + r.raisons.join(', ') : ''}`, 3400);
  if (r.etoiles === 3 && precieuxSemaine < 5 && Math.random() < 0.45) setTimeout(() => lancerPrecieux(i), 600);
  majTout(); sauver();
}
function recolteFx(i, etoiles, produit) {
  if (!fx) return; const p = ecranCase(i);
  const coul = { piment: '#e0301e', chouchou: '#b8d66a', ananas: '#e8b030', mangue: '#f0a020', letchi: '#d8283a', banane: '#f0d040', pitaya: '#e8306a', songe: '#8a6a8a', breds: '#5a9a3e' }[produit] || '#f2b632';
  fx.evenement(etoiles >= 2 ? 'bonne' : 'presque', { x: p.x, y: p.y, points: etoiles * 10, couleur: coul });
  if (etoiles === 3) { fx.joue('onomatopee', { x: p.x, y: p.y - 30, texte: 'POKk !' }); fx.joue('etoiles', { x: p.x, y: p.y }); fx.joue('feuilles', { x: p.x, y: p.y, intensite: 0.5 }); }
}

// ------------------------------------------------------------- bulletin météo
function ouvrirMeteo() {
  const m = e.meteo, prev = m.prevision[tid], T = TERROIRS[tid];
  const jours = prev.map((s, k) => `<div><span>${M.CIEL[s].icone}</span>${JOURS[k]}<br><small>${M.CIEL[s].nom}</small></div>`).join('');
  const autres = ORDRE_TERROIRS.filter(x => x !== tid && e.terroirs[x].ouvert).map(x => `<div class="ligne"><span>${TERROIRS[x].nom}</span><span>${m.prevision[x].map(s => M.CIEL[s].icone).join(' ')}</span></div>`).join('');
  let alerte = '';
  if (e.cyclone && e.cyclone.semaine === e.semaine + 1) alerte = `<div class="conseil">🌀 <b>Pré-alerte cyclonique.</b> ${e.cyclone.auLarge ? `${e.cyclone.nom} devrait passer au large.` : `${e.cyclone.nom} approche : alerte orange puis rouge la semaine prochaine. Utilise 🌀 Préparer sur chaque parcelle.`}</div>`;
  else if (m.cyclone && !m.cyclone.auLarge) alerte = `<div class="conseil">🌀 <b>Alerte orange</b> : danger dans les 24 heures. Prépare tes parcelles.</div>`;
  const saison = m.saison === 'pluies' ? 'Saison des pluies : chaleur, avalasses et risque de cyclones.' : 'Saison sèche et fraîche : peu de pluie sauf à l\'Est, nuits fraîches.';
  ouvrirPanneau(`<h2>Bulletin météo</h2><div class="sous">${T.nom} · ${MOIS[m.mois]} · prévision juste environ 8 fois sur 10</div><div class="prevision">${jours}</div>${alerte}<p>${saison}</p><p class="sous">${T.texte}</p>${autres ? '<h3>Les autres terroirs</h3>' + autres : ''}`);
}

// ------------------------------------------------------------- carnet
function ouvrirCarnet(ouvrir) {
  const groupes = {};
  for (const f of FICHES) (groupes[f.groupe] = groupes[f.groupe] || []).push(f);
  const nb = FICHES.filter(f => e.fiches.includes(f.id)).length;
  let h = `<h2>Carnet de terrain</h2><div class="sous">${nb} fiches sur ${FICHES.length}</div>`;
  for (const [g, fs] of Object.entries(groupes)) {
    h += `<h3>${g}</h3>`;
    for (const f of fs) {
      const ok = e.fiches.includes(f.id), neuf = e.nouveautes.includes(f.id);
      h += ok ? `<div class="fiche" id="f-${f.id.replace(':', '-')}"><b>${f.culture ? `<img src="${vignette(f.culture)}" alt="" width="40" height="40" style="vertical-align:middle">` : ''}${f.titre}${neuf ? '<span class="neuf">nouveau</span>' : ''}</b>${f.texte}</div>` : `<div class="fiche verrou"><b>???</b>À découvrir en jouant.</div>`;
    }
  }
  h += '<p class="src">Sources : CIRAD, DAAF et Chambre d\'agriculture de La Réunion, Météo-France, préfecture de La Réunion.</p>';
  ouvrirPanneau(h, P => { if (ouvrir) { const el = P.querySelector('#f-' + ouvrir.replace(':', '-')); if (el) setTimeout(() => el.scrollIntoView({ block: 'center' }), 50); } });
  e.nouveautes = []; majHud(); sauver();
}

// ------------------------------------------------------------- la kaz : ateliers, commande, réserves
function ouvrirKaz() {
  let h = '<h2>La kaz</h2>';
  if (e.commande) { const c = e.commande, ok = peutLivrer(); h += `<h3>Commande du voisinage</h3><div class="fiche"><b>${c.nom}</b>voudrait ${c.n} ${M.libelle(c.demande, c.n)} ${c.texte}.<br><button class="btn ${ok ? 'vert' : ''}" id="livrer" ${ok ? '' : 'disabled'}>Livrer</button><span class="sous"> Récompense : un coup de main en plus</span></div>`; }
  h += '<h3>Ateliers</h3>';
  if (!e.ateliers.length) h += '<p class="sous">Récolte de la vanille, du safran péi ou des lentilles pour les préparer ici.</p>';
  for (const a of e.ateliers) {
    const def = ATELIERS[a.id], et = def.etapes[a.etape];
    const etapes = def.etapes.map((x, k) => `${k < a.etape ? '✅' : k === a.etape ? '👉' : '▫️'} ${x.nom}`).join(' · ');
    const action = et && !['soleil', 'attendre'].includes(et.type) ? `<button class="btn or" data-at="${a.id}">${et.nom}</button>` : `<span class="sous">${et.type === 'soleil' ? `Séchage : ${a.jours}/${et.jours} jours de beau temps` : `Affinage : ${a.semaines}/${et.semaines} semaines`}</span>`;
    h += `<div class="fiche"><b>${def.nom}</b><div class="sous">${etapes}</div>${action}</div>`;
  }
  const lignes = (o) => Object.entries(o).filter(([, n]) => n > 0).map(([k, n]) => `<div class="ligne"><span>${M.libelle(k, n)}</span><b>${n}</b></div>`).join('');
  const rec = lignes(e.recoltes), pro = lignes(e.produits);
  h += `<h3>Réserve</h3>${rec || '<p class="sous">Rien encore : à toi de cueillir !</p>'}${pro ? '<h3>Produits préparés</h3>' + pro : ''}`;
  if (!M.trankil(e)) { const st = Object.entries(e.stock).filter(([, n]) => n > 0).map(([k, n]) => `<div class="ligne"><span>${CULTURES[k].nom} : ${CULTURES[k].materielTexte}</span><b>${n}</b></div>`).join(''); h += `<h3>Matériel de plantation</h3>${st || '<p class="sous">Plus de matériel : récolte pour en obtenir.</p>'}`; }
  h += `<h3>Outils</h3><p>${['🧺 bertel', '🪣 arrosoir', e.outils.tuyau ? '🚿 tuyau' : '', e.outils.goutte ? '💧 goutte-à-goutte' : ''].filter(Boolean).join(' · ')}</p>`;
  h += `<p class="sous">Score total : ${e.scoreTotal} · ${e.etoilesTotal} ★ · ${e.recoltesTotal} récoltes</p>`;
  ouvrirPanneau(h, P => {
    const l = P.querySelector('#livrer'); if (l) l.onclick = () => { const r = M.livrerCommande(e); if (r.ok) { jouer('parfait', 0.6); if (fx) fx.evenement('bonne', { x: W / 2, y: H / 2, points: 20 }); } resultat(r); fermerPanneau(); };
    for (const b of P.querySelectorAll('[data-at]')) b.onclick = () => { fermerPanneau(); miniAtelier(b.dataset.at); };
  });
}

// ------------------------------------------------------------- carte des terroirs
function ouvrirCarte() {
  const pos = { kaz: [30, 20], ouest: [17, 50], est: [84, 46], salazie: [60, 28], cilaos: [40, 56], sud: [60, 78] };
  const pins = ORDRE_TERROIRS.map(x => {
    const T = TERROIRS[x], o = e.terroirs[x].ouvert, [px, py] = pos[x], seuil = Math.ceil(T.deblocage * (M.trankil(e) ? 0.7 : 1));
    return `<button class="carte" data-t="${x}" ${o ? '' : 'disabled'} style="position:absolute;left:${px}%;top:${py}%;transform:translate(-50%,-50%);padding:5px 8px;font-size:12px;min-width:84px;${x === tid ? 'outline:3px solid #f2b632' : ''}">${o ? '📍' : '🔒'} ${T.nom.replace('Le zardin de la kaz', 'La kaz').replace('Côte sous le vent', 'Sous le vent').replace('Côte au vent', 'Au vent').replace('Cirque de ', '')}${o ? '' : `<span class="tag">encore ${Math.max(0, seuil - e.recoltesTotal)} récoltes</span>`}</button>`;
  }).join('');
  const ile = `<svg viewBox="0 0 100 80" style="position:absolute;inset:0;width:100%;height:100%"><path d="M30 10 C45 2 70 4 82 16 C94 28 98 46 90 60 C82 74 60 80 42 76 C24 72 8 62 5 46 C2 30 15 18 30 10Z" fill="#9cc878" stroke="#5a8a4a" stroke-width="1.2"/><path d="M48 30 C52 24 60 26 62 32 C64 40 56 44 52 42 C46 40 45 34 48 30Z" fill="#6a9a5a" opacity=".6"/><circle cx="80" cy="64" r="4" fill="#a86a4a" opacity=".55"/><text x="84" y="73" font-size="3" text-anchor="middle" fill="#5a3a2a">volcan</text></svg>`;
  ouvrirPanneau(`<h2>Les terroirs de l'île</h2><div class="sous">Chaque terroir a son microclimat. Les nouveaux s'ouvrent au fil des récoltes (${e.recoltesTotal} faites).</div><div style="position:relative;width:100%;aspect-ratio:100/80;margin-top:8px">${ile}${pins}</div>`, P => {
    for (const b of P.querySelectorAll('[data-t]')) b.onclick = () => { allerA(b.dataset.t); fermerPanneau(); };
  });
}
function allerA(x) { tid = x; sel = -1; decorCle = ''; majTout(); toast(`${TERROIRS[x].nom} · ${TERROIRS[x].lieu}`); if (!e.vus['t:' + x]) { e.vus['t:' + x] = 1; setTimeout(() => { if (tid === x && phase === 'jeu') toast(TERROIRS[x].texte, 4200); }, 1400); } sauver(); }
$('lieu').onclick = () => { audio(); if (phase === 'jeu') ouvrirCarte(); };
$('btnMeteo').onclick = () => { audio(); if (phase === 'jeu') ouvrirMeteo(); };
$('btnCarnet').onclick = () => { audio(); if (phase === 'jeu') ouvrirCarnet(); };
$('btnKaz').onclick = () => { audio(); if (phase === 'jeu') ouvrirKaz(); };
$('btnMenu').onclick = () => { audio(); if (phase === 'jeu') { sauver(); montrerMenu(); } };

// ------------------------------------------------------------- mini-jeux
const mini = $('mini'), mc = $('miniToile'), mx = mc.getContext('2d');
let miniBoucle = null;
function ouvrirMini(titre, texte, boutons = []) {
  phase = 'mini'; mini.classList.remove('cache'); $('miniHaut').querySelector('b').textContent = titre; $('miniHaut').querySelector('span').textContent = texte;
  const bas = $('miniBas'); bas.innerHTML = ''; for (const [t, f, cl] of boutons) { const b = document.createElement('button'); b.className = cl || 'btn or'; b.innerHTML = t; b.onclick = f; bas.appendChild(b); }
  mc.width = innerWidth * DPR; mc.height = innerHeight * DPR; mx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
function fermerMini() { mini.classList.add('cache'); phase = 'jeu'; miniBoucle = null; mc.onpointerdown = mc.onpointermove = mc.onpointerup = null; majTout(); }
function boucleMini(f) { miniBoucle = f; const tick = () => { if (miniBoucle !== f) return; mx.clearRect(0, 0, innerWidth, innerHeight); f(performance.now() / 1000); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
const pt = ev => ({ x: ev.clientX, y: ev.clientY });

function dispositionFleurs(n) {
  const V = innerWidth, Hh = innerHeight, cols = n <= 2 ? n : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), s = Math.min(V / (cols + 0.6), (Hh * 0.6) / (rows + 0.2)) * 0.42;
  const out = []; for (let k = 0; k < n; k++) { const c = k % cols, r = Math.floor(k / cols); out.push({ x: V / 2 + (c - (cols - 1) / 2) * s * 2.3, y: Hh * 0.52 + (r - (rows - 1) / 2) * s * 2.4, s, etat: 0, rate: false }); }
  return out;
}
// Vanille : soulever la languette (glisser vers le haut), puis presser (toucher)
function miniVanille(i, n) {
  const fl = dispositionFleurs(Math.min(6, n)); let depart = null, cible = null, fini = false;
  const terminer = () => { if (fini) return; fini = true; const ok = fl.filter(f => f.etat === 2).length; fermerMini(); const r = M.geste(e, tid, i, 'polliniser', ok); if (ok) { jouer('parfait', 0.5); if (fx) fx.evenement('bonne', { ...ecranCase(i), points: ok * 5, couleur: '#e8e8a0' }); } resultat(r, i); };
  ouvrirMini('Marier les fleurs de vanille', 'Glisse vers le haut sur la fleur pour soulever la languette, puis touche le cœur pour presser, comme Edmond Albius en 1841.', [['J\'ai fini', terminer]]);
  mc.onpointerdown = ev => { audio(); const p = pt(ev); cible = fl.find(f => Math.hypot(p.x - f.x, p.y - f.y) < f.s * 1.1 && f.etat < 2 && !f.rate); depart = p; };
  mc.onpointerup = ev => {
    if (!cible) return; const p = pt(ev), dy = p.y - depart.y, dx = p.x - depart.x;
    if (cible.etat === 0 && dy < -cible.s * 0.3 && Math.abs(dx) < cible.s) { cible.etat = 1; jouer('ouvre', 0.5); }
    else if (cible.etat === 1 && Math.hypot(dx, dy) < 18) { cible.etat = 2; jouer(Math.random() < 0.5 ? 'mariage' : 'mariage2', 0.6); if (fx) { fx.joue('etoiles', { x: cible.x, y: cible.y }); fx.joue('petales', { x: cible.x, y: cible.y, intensite: 0.4 }); } }
    else if (cible.etat === 0 && Math.hypot(dx, dy) < 18) { if (M.trankil(e)) toast('Soulève d\'abord la languette : glisse vers le haut.'); else { cible.rate = true; jouer('fane', 0.4); toast('Pressée trop tôt : sans soulever la languette, la fleur ne peut pas être fécondée.'); } }
    cible = null; if (fl.every(f => f.etat === 2 || f.rate)) setTimeout(terminer, 700);
  };
  boucleMini(t => { mx.fillStyle = '#2f5a2a'; mx.fillRect(0, 0, innerWidth, innerHeight); for (const f of fl) { D.grandeFleurVanille(mx, f.x, f.y, f.s, f.rate ? 0 : f.etat, t); if (f.rate) { mx.fillStyle = 'rgba(80,50,20,.5)'; mx.beginPath(); mx.arc(f.x, f.y, f.s, 0, 7); mx.fill(); } if (f.etat === 0 && !f.rate && M.trankil(e)) { mx.strokeStyle = 'rgba(255,255,255,.7)'; mx.lineWidth = 3; const yy = f.y - f.s * 0.2 - ((t * 40) % 30); mx.beginPath(); mx.moveTo(f.x + f.s * 0.5, yy + 20); mx.lineTo(f.x + f.s * 0.5, yy); mx.lineTo(f.x + f.s * 0.42, yy + 8); mx.moveTo(f.x + f.s * 0.5, yy); mx.lineTo(f.x + f.s * 0.58, yy + 8); mx.stroke(); } } });
}
// Pitaya : porter le pollen des étamines jusqu'au cœur d'un seul geste
function miniPitaya(i, n) {
  const fl = dispositionFleurs(Math.min(4, n)); let trace = [], cible = null, fini = false;
  const terminer = () => { if (fini) return; fini = true; const ok = fl.filter(f => f.etat === 2).length; fermerMini(); const r = M.geste(e, tid, i, 'polliniser', ok); if (ok) jouer('parfait', 0.5); resultat(r, i); };
  ouvrirMini('Polliniser la pitaya', 'Pars des étamines jaunes et glisse jusqu\'au cœur vert de la fleur, sans lever le doigt.', [['J\'ai fini', terminer]]);
  mc.onpointerdown = ev => { audio(); const p = pt(ev); cible = fl.find(f => { const d = Math.hypot(p.x - f.x, p.y - f.y); return f.etat < 2 && d > f.s * 0.13 && d < f.s * 0.55; }); trace = [p]; };
  mc.onpointermove = ev => { if (cible) trace.push(pt(ev)); };
  mc.onpointerup = ev => { if (!cible) return; const p = pt(ev); if (Math.hypot(p.x - cible.x, p.y - cible.y) < cible.s * 0.14) { cible.etat = 2; jouer('mariage', 0.6); if (fx) fx.joue('poussiereOr', { x: cible.x, y: cible.y, intensite: 0.5 }); } else toast('Termine le geste sur le cœur vert de la fleur.'); cible = null; trace = []; if (fl.every(f => f.etat === 2)) setTimeout(terminer, 700); };
  boucleMini(t => { mx.fillStyle = '#1a2440'; mx.fillRect(0, 0, innerWidth, innerHeight); for (const f of fl) D.grandeFleurPitaya(mx, f.x, f.y, f.s, f.etat === 2, t); if (trace.length > 1) { mx.strokeStyle = 'rgba(255,220,80,.85)'; mx.lineWidth = 6; mx.lineCap = 'round'; mx.beginPath(); mx.moveTo(trace[0].x, trace[0].y); for (const q of trace) mx.lineTo(q.x, q.y); mx.stroke(); } });
}
// Bananier : choisir le bon rejet successeur
function miniOeilleton(i) {
  const choix = [
    { ok: true, txt: 'Rejet « baïonnette » : feuilles étroites, bien ancré, dans l\'alignement.' },
    { ok: false, txt: 'Gros rejet aux feuilles larges, collé contre le pied : il donnera peu.' },
    { ok: false, txt: 'Rejet sorti trop profond, qui pousse vers le bananier voisin.' },
  ].sort(() => Math.random() - 0.5);
  const fin = c => { fermerMini(); const r = M.geste(e, tid, i, 'oeilleton', c.ok); if (c.ok) jouer('parfait', 0.5); else jouer('fane', 0.4); resultat(r, i); };
  ouvrirMini('Choisir le rejet successeur', 'Autour du bananier poussent plusieurs rejets. On n\'en garde qu\'un seul : lequel ?', choix.map((c, k) => [`${'ABC'[k]}. ${c.txt}`, () => fin(c), 'choix']));
  boucleMini(t => {
    mx.fillStyle = '#5a7a3a'; mx.fillRect(0, 0, innerWidth, innerHeight);
    const cx = innerWidth / 2, cy = innerHeight * 0.48, w = Math.min(innerWidth, innerHeight) * 0.5;
    D.plante(mx, { c: CULTURES.banane, p: { prog: 0.7, sante: 1, fruits: [], regime: null }, stade: 'adulte', besoins: [], gestes: [], fleurs: 0 }, cx, cy, w, { lum: 1, t, vent: 0.2 }, 5);
    const poses = [[-0.45, 0.02, 0.5, 'A'], [0.32, 0.03, 0.75, 'B'], [0.62, 0.0, 0.35, 'C']];
    mx.font = '800 20px "Baloo 2"'; mx.textAlign = 'center';
    poses.forEach(([dx, dy, k, l]) => { const x = cx + dx * w, y = cy + dy * w; for (let f = 0; f < 3; f++) { mx.strokeStyle = '#4a8a3a'; mx.lineWidth = 5 * k + 2; mx.beginPath(); mx.moveTo(x, y); mx.quadraticCurveTo(x + (f - 1) * 14 * k, y - 40 * k, x + (f - 1) * 26 * k, y - 70 * k); mx.stroke(); } mx.fillStyle = '#fff'; mx.fillText(l, x, y + 26); });
  });
}
// Ateliers de la kaz
function miniAtelier(id) {
  const a = e.ateliers.find(x => x.id === id); if (!a) return; const def = ATELIERS[id], et = def.etapes[a.etape];
  const reussir = () => { fermerMini(); const r = M.etapeAtelier(e, id); jouer(r.fini ? 'parfait' : 'tink', 0.6); if (fx) { fx.evenement('bonne', { x: W / 2, y: H / 2, points: 15, couleur: '#c8a050' }); if (r.fini) fx.joue('poussiereOr', { x: W / 2, y: H / 2 }); } resultat(r); if (r.fini) setTimeout(() => toast(def.fait, 4500), 1800); };
  const cx = innerWidth / 2, cy = innerHeight * 0.52;
  if (et.type === 'tenir') {
    let temp = 0.3, dedans = 0, appui = false, fait = false;
    ouvrirMini(et.nom, et.texte, []);
    const b = document.createElement('button'); b.className = 'btn or'; b.textContent = '🔥 Maintenir le feu'; $('miniBas').appendChild(b);
    b.onpointerdown = () => { audio(); appui = true; }; b.onpointerup = b.onpointerleave = () => { appui = false; };
    let tp = performance.now() / 1000;
    boucleMini(t => {
      const dt = Math.min(0.05, t - tp); tp = t; temp = Math.max(0, Math.min(1, temp + (appui ? 0.28 : -0.2) * dt)); const ok = temp >= et.cible[0] && temp <= et.cible[1]; if (ok) dedans += dt;
      mx.fillStyle = '#3a2a1a'; mx.fillRect(0, 0, innerWidth, innerHeight);
      const hT = innerHeight * 0.45, x = cx + 90, y0 = cy + hT / 2; mx.fillStyle = '#eee'; mx.fillRect(x - 12, y0 - hT, 24, hT); mx.fillStyle = 'rgba(95,184,74,.5)'; mx.fillRect(x - 12, y0 - hT * et.cible[1], 24, hT * (et.cible[1] - et.cible[0]));
      mx.fillStyle = ok ? '#5fb84a' : '#d8402a'; mx.fillRect(x - 6, y0 - hT * temp, 12, hT * temp); mx.beginPath(); mx.arc(x, y0 + 14, 18, 0, 7); mx.fill();
      mx.fillStyle = '#fff'; mx.font = '800 18px "Baloo 2"'; mx.textAlign = 'center'; mx.fillText(`${Math.round(20 + temp * 80)} °C`, x, y0 - hT - 12);
      lavisMarmite(cx - 40, cy, temp, t); mx.fillStyle = '#ffe27a'; mx.fillText(`${Math.min(et.duree, dedans).toFixed(1)} / ${et.duree} s`, cx - 40, cy + 120);
      if (dedans >= et.duree && !fait) { fait = true; setTimeout(reussir, 300); }
    });
  } else {
    let n = 0, fait = false; const objectif = et.n, parts = [];
    ouvrirMini(et.nom, et.texte, [['Plus tard', fermerMini, 'btn']]);
    let dep = null;
    mc.onpointerdown = ev => { audio(); dep = pt(ev); if (et.type === 'taper') coup(dep); };
    mc.onpointermove = ev => { if (!dep) return; const p = pt(ev); if (et.type === 'frotter' && Math.abs(p.x - dep.x) > 50) { dep = p; coup(p); } };
    mc.onpointerup = ev => { if (dep && et.type === 'vanner' && dep.y - pt(ev).y > 40) coup(pt(ev)); dep = null; };
    function coup(p) {
      if (fait) return; n++;
      jouer(et.type === 'vanner' ? 'van' : et.type === 'frotter' ? 'eau' : 'bertel', 0.5, 0.9 + Math.random() * 0.3);
      for (let k = 0; k < 10; k++) parts.push({ x: p.x, y: p.y, vx: rnd(-120, 120), vy: rnd(-260, -60), v: 1, c: et.type === 'vanner' ? (k % 3 ? '#c8a060' : '#e8d8a0') : '#a87a40' });
      if (fx && et.type === 'taper' && n % 3 === 0) fx.joue('onomatopee', { x: p.x, y: p.y - 40, texte: 'POKk !' });
      if (n >= objectif) { fait = true; setTimeout(reussir, 400); }
    }
    let tp = performance.now() / 1000;
    boucleMini(t => {
      const dt = Math.min(0.05, t - tp); tp = t; mx.fillStyle = '#5a3a22'; mx.fillRect(0, 0, innerWidth, innerHeight);
      dessinAtelier(id, et.type, cx, cy, n / objectif, t);
      for (const q of parts) { q.vy += 500 * dt; q.x += q.vx * dt + (et.type === 'vanner' ? 160 * dt : 0); q.y += q.vy * dt; q.v -= dt; mx.fillStyle = q.c; mx.globalAlpha = Math.max(0, q.v); mx.fillRect(q.x, q.y, 4, 3); }
      mx.globalAlpha = 1; for (let k = parts.length - 1; k >= 0; k--) if (parts[k].v <= 0) parts.splice(k, 1);
      mx.fillStyle = '#ffe27a'; mx.font = '800 22px "Baloo 2"'; mx.textAlign = 'center'; mx.fillText(`${Math.min(n, objectif)} / ${objectif}`, cx, innerHeight * 0.8);
    });
  }
}
function lavisMarmite(x, y, temp, t) {
  mx.fillStyle = '#3a3a3a'; mx.beginPath(); mx.ellipse(x, y + 40, 80, 18, 0, 0, 7); mx.fill(); mx.fillRect(x - 80, y - 20, 160, 60);
  mx.fillStyle = `rgba(120,170,220,${0.6})`; mx.beginPath(); mx.ellipse(x, y - 20, 78, 16, 0, 0, 7); mx.fill();
  if (temp > 0.4) for (let k = 0; k < 6; k++) { mx.strokeStyle = `rgba(255,255,255,${(temp - 0.4) * 0.8})`; mx.lineWidth = 3; mx.beginPath(); const xx = x - 50 + k * 20; mx.moveTo(xx, y - 30); mx.quadraticCurveTo(xx + Math.sin(t * 3 + k) * 10, y - 60, xx, y - 90 - (t * 30 + k * 13) % 30); mx.stroke(); }
  mx.fillStyle = '#ff8a2a'; for (let k = 0; k < 5; k++) { mx.beginPath(); mx.ellipse(x - 40 + k * 20, y + 64, 8, 14 + Math.sin(t * 9 + k) * 4 * temp, 0, 0, 7); mx.fill(); }
}
function dessinAtelier(id, type, cx, cy, k, t) {
  if (type === 'vanner') { mx.save(); mx.translate(cx, cy + Math.sin(t * 6) * 4); D.lavis(mx, g => g.ellipse(0, 0, 140, 46, 0, 0, 7), '#d8b060', { alpha: 0.9 }); mx.strokeStyle = 'rgba(120,80,30,.5)'; for (let r = 20; r < 140; r += 16) { mx.beginPath(); mx.ellipse(0, 0, r, r * 0.33, 0, 0, 7); mx.stroke(); } mx.fillStyle = '#8a6a3a'; for (let g = 0; g < 40; g++) { mx.beginPath(); mx.ellipse(Math.sin(g * 7) * 70, Math.cos(g * 5) * 18, 4, 3, 0, 0, 7); mx.fill(); } mx.restore(); return; }
  if (id === 'safran' && type === 'frotter') { for (let g = 0; g < 5; g++) { D.lavis(mx, q => q.ellipse(cx - 80 + g * 40, cy, 22, 11, 0.3, 0, 7), D.melange('#7a5a3a', '#f0a010', k), { alpha: 0.95 }); } return; }
  if (type === 'taper' && id === 'vanille') { D.lavis(mx, g => g.rect(cx - 130, cy - 50, 260, 100), D.melange('#7a3a2a', '#4a2a1a', k), { alpha: 0.95 }); mx.strokeStyle = 'rgba(255,220,180,.35)'; for (let r = 0; r < 6; r++) { mx.beginPath(); mx.moveTo(cx - 130, cy - 40 + r * 16); mx.lineTo(cx + 130, cy - 40 + r * 16); mx.stroke(); } return; }
  if (type === 'taper' && id === 'safran') { D.lavis(mx, g => { g.moveTo(cx - 70, cy - 30); g.lineTo(cx + 70, cy - 30); g.lineTo(cx + 50, cy + 50); g.lineTo(cx - 50, cy + 50); g.closePath(); }, '#8a6a4a', { alpha: 0.95 }); mx.fillStyle = D.melange('#c88a2a', '#f0a010', k); mx.beginPath(); mx.ellipse(cx, cy - 26, 60, 10, 0, 0, 7); mx.fill(); return; }
  if (type === 'taper') { for (let g = 0; g < 9; g++) { mx.strokeStyle = '#c8b070'; mx.lineWidth = 3; mx.beginPath(); mx.moveTo(cx - 100 + g * 25, cy + 40); mx.lineTo(cx - 90 + g * 25, cy - 40); mx.stroke(); } mx.fillStyle = '#a88a50'; for (let g = 0; g < 30 * (1 - k); g++) { mx.beginPath(); mx.ellipse(cx - 100 + (g * 37) % 200, cy - 30 + (g * 13) % 60, 4, 2.5, 0.4, 0, 7); mx.fill(); } }
}
// Sortie : cueillir les goyaviers dans les Hauts (avril à juin)
function miniGoyaviers() {
  const fruits = []; const V = innerWidth, Hh = innerHeight, rr = D.hasard(Date.now() % 1000);
  for (let k = 0; k < 26; k++) { const type = k < 17 ? 'mur' : k < 22 ? 'vert' : 'pique'; fruits.push({ x: V * (0.12 + rr() * 0.76), y: Hh * (0.26 + rr() * 0.5), type, pris: false }); }
  let n = 0, piques = 0; const fin = () => { fermerMini(); resultat(M.finSortieGoyaviers(e, n)); if (piques) { e.terroirs[tid].augmento += piques; toast(`${n} goyaviers cueillis, et ${piques} fruits piqués emportés pour l'augmentorium.`, 3600); } };
  ouvrirMini('Cueillette de goyaviers', 'Plaine des Palmistes, d\'avril à juin. Cueille les goyaviers bien rouges. Le goyavier est une plante envahissante : on le cueille, on ne le plante pas.', [['Rentrer à la kaz', fin]]);
  mc.onpointerdown = ev => { audio(); const p = pt(ev); const f = fruits.find(f => !f.pris && Math.hypot(p.x - f.x, p.y - f.y) < 26); if (!f) return;
    if (f.type === 'mur') { f.pris = true; n++; jouer(n % 2 ? 'cueille' : 'cueille2', 0.5, 1 + Math.random() * 0.2); if (fx) fx.joue('etincelles', { x: f.x, y: f.y, intensite: 0.3 }); if (n === 17) setTimeout(fin, 600); }
    else if (f.type === 'vert') toast('Encore vert : laisse-le mûrir.');
    else { f.pris = true; piques++; toast('Fruit piqué par une mouche : direction l\'augmentorium.'); } };
  boucleMini(t => {
    mx.fillStyle = '#5a8a4a'; mx.fillRect(0, 0, V, Hh);
    for (let k = 0; k < 14; k++) D.lavis(mx, g => g.arc(V * (0.1 + (k % 5) * 0.2), Hh * (0.28 + Math.floor(k / 5) * 0.2), Math.min(V, Hh) * 0.16, 0, 7), '#3f7a32', { alpha: 0.4, passes: 1, r: D.hasard(k) });
    for (const f of fruits) if (!f.pris) { mx.fillStyle = f.type === 'mur' ? '#c8283a' : f.type === 'vert' ? '#8ab040' : '#8a5a3a'; mx.beginPath(); mx.arc(f.x, f.y, 11, 0, 7); mx.fill(); mx.fillStyle = 'rgba(255,255,255,.4)'; mx.beginPath(); mx.arc(f.x - 3, f.y - 4, 3, 0, 7); mx.fill(); if (f.type === 'pique') { mx.fillStyle = '#2a1a0a'; mx.beginPath(); mx.arc(f.x + 3, f.y, 2, 0, 7); mx.fill(); } }
    mx.fillStyle = '#fff'; mx.font = '800 22px "Baloo 2"'; mx.textAlign = 'center'; mx.fillText(`🧺 ${n}`, V / 2, Hh * 0.84);
  });
}

// ------------------------------------------------------------- la semaine qui passe
let accelere = false;
const attendre = ms => new Promise(r => setTimeout(r, accelere ? 0 : ms));
async function passerSemaine() {
  if (phase !== 'jeu') return;
  fermerPanneau(); phase = 'semaine'; accelere = false;
  $('barre').classList.add('cache'); $('cases').classList.add('cache'); $('passer').classList.remove('cache');
  const evtsVus = [], info = $('jourInfo'); info.classList.remove('cache');
  if (fx) fx.evenement('debut');
  for (let d = 0; d < 7; d++) {
    const j = e.meteo.jours[tid][d], C = M.CIEL[j.etat];
    info.querySelector('.icone').textContent = C.icone; info.querySelector('.txt').textContent = `${JOURS[d]} · ${C.nom}${j.frais ? ' · nuit fraîche' : ''}`;
    // bandeau d'alerte cyclonique
    const b = $('bandeau');
    if (j.phase && j.phase !== 'au-large') { b.className = j.phase === 'sauvegarde' ? 'sauvegarde' : j.phase; b.textContent = { orange: `Alerte orange : ${e.meteo.cyclone.nom} arrive dans les 24 heures.`, rouge: `Alerte rouge : ${e.meteo.cyclone.nom} frappe l'île. Tout le monde est confiné.`, violette: 'Alerte violette : les vents les plus forts. Confinement total.', sauvegarde: 'Phase de sauvegarde : on sort prudemment, on ramasse, on relève.' }[j.phase]; }
    else if (j.phase === 'au-large') { b.className = 'info'; b.textContent = `Le cyclone ${e.meteo.cyclone.nom} passe au large : grosses pluies, mais pas de dégâts.`; }
    else b.className = 'cache';
    meteoVue = j.etat; ventVue = { alize: 0.5, orage: 0.7, cyclone: 1.4, avalasse: 0.4 }[j.etat] || 0.15;
    if (fx && !accelere) {
      const nom = { avalasse: 'pluie', orage: 'orage', cyclone: 'cyclone', alize: 'alize', brume: 'brouillard' }[j.etat] || null;
      try { fx.meteo(nom, { force: j.etat === 'avalasse' ? 1 : 0.8 }); } catch (x) {}
      if (j.etat === 'orage' || j.etat === 'cyclone') jouer('tonnerre', 0.4); else if (j.etat === 'alize') jouer('vent', 0.3); else if (d === 0 || d === 4) jouer(Math.random() < 0.5 ? 'merle' : 'oiseau', 0.25);
    }
    if (ciel && !accelere) { try { ciel.nuages({ soleil: 0.25, alize: 0.45, nuages: 0.75, brume: 0.85, avalasse: 0.95, orage: 1, cyclone: 1 }[j.etat] || 0.4); } catch (x) {} }
    // la journée : le soleil traverse le ciel
    const duree = 1000, debut = performance.now();
    if (!accelere) { while (performance.now() - debut < duree && !accelere) { heure = 6 + (performance.now() - debut) / duree * 13; if (ciel) try { ciel.heure(heure); } catch (x) {} await attendre(40); } }
    const evts = M.jour(e, d);
    for (const x of evts) { evtsVus.push(x); if (!accelere && (x.tid === tid || x.type === 'cyclone')) { toast(x.msg, 2400); if (x.type === 'mur' && fx) { const p = ecranCase(x.i ?? 1); fx.joue('etoiles', { x: p.x, y: p.y, intensite: 0.5 }); } } }
    majCases();
    // la nuit
    if (!accelere) { heure = j.frais ? 22 : 20; if (ciel) try { ciel.heure(heure); } catch (x) {} await attendre(j.frais ? 650 : 380); }
  }
  heure = 9.5; meteoVue = null; ventVue = 0.2; if (ciel) try { ciel.heure(9.5); ciel.nuages(0.35); } catch (x) {}
  if (fx) try { fx.meteo(null); } catch (x) {}
  $('bandeau').className = 'cache'; info.classList.add('cache'); $('passer').classList.add('cache');
  const bilan = M.finSemaine(e); bilan.evts = [...evtsVus, ...bilan.evts];
  sauver(); montrerBilan(bilan);
}
$('suivant').onclick = () => { audio(); passerSemaine(); };
$('passer').onclick = () => { accelere = true; };

// ------------------------------------------------------------- bilan
function montrerBilan(b) {
  phase = 'bilan';
  const evts = b.evts.filter(x => x.msg && ['terroir', 'guepes', 'atelier', 'cyclone', 'mort', 'perdu', 'fleur', 'fourmis', 'fane'].includes(x.type));
  const uniques = [...new Map(evts.map(x => [x.msg, x])).values()].slice(0, 7);
  const neuves = e.nouveautes.map(id => FICHES.find(f => f.id === id)).filter(Boolean);
  const m = M.moisDeSemaine(e);
  $('bilanContenu').innerHTML = `<h2 style="margin:0">Semaine ${b.semaine + 1} terminée</h2>
    <div class="sous">Place à ${['début', 'mi', 'mi', 'fin'][e.semaine % 4]} ${MOIS[m]}</div>
    <div class="score">${b.score} pts</div>
    <div class="stat"><span>🧺 Récoltes</span><span>${b.recoltes}</span></div>
    <div class="stat"><span>★ Étoiles</span><span>${b.etoiles}</span></div>
    ${b.fleurs ? `<div class="stat"><span>🌼 Fleurs pollinisées</span><span>${b.fleurs}</span></div>` : ''}
    ${b.produits ? `<div class="stat"><span>🏠 Produits préparés</span><span>${b.produits}</span></div>` : ''}
    ${b.commande ? '<div class="stat"><span>🤝 Commande livrée</span><span>+1 ✋</span></div>' : ''}
    ${uniques.length ? '<ul>' + uniques.map(x => `<li>${x.msg}</li>`).join('') + '</ul>' : '<p class="sous">Une semaine tranquille au zardin.</p>'}
    ${neuves.length ? `<p class="sous">📒 Nouvelles fiches : ${neuves.map(f => f.titre).join(', ')}</p>` : ''}
    ${e.cyclone && e.cyclone.semaine === e.semaine ? `<div class="conseil">🌀 Pré-alerte : ${e.cyclone.nom} ${e.cyclone.auLarge ? 'passera au large' : 'arrive la semaine prochaine. Prépare tes parcelles !'}</div>` : ''}`;
  const acts = $('bilanActions'); acts.innerHTML = '<button class="btn vert" id="continuer">Semaine suivante ▶</button>';
  $('bilan').classList.remove('cache');
  if (fx) try { fx.finPartie(b.score); } catch (x) {}
  if (b.etoiles >= 6 && fx) fx.evenement('victoire', { x: W / 2, y: H * 0.35 });
  if (lt && b.score > 0) lt.envoyerPartie({ score: b.score, coupes: b.recoltes, precieux: precieuxSemaine, multi: Math.min(30, b.etoiles) }).catch(() => {});
  $('continuer').onclick = () => { audio(); $('bilan').classList.add('cache'); if (lt) lt.cacherGains(); precieuxSemaine = 0; nettoyerPrecieux(); M.debutSemaine(e); phase = 'jeu'; $('barre').classList.remove('cache'); $('cases').classList.remove('cache'); majTout(); sauver(); };
}

// ------------------------------------------------------------- letchis précieux (3D, module commun)
let trois = null, lt = null;
function initTrois() {
  const renderer = new THREE.WebGLRenderer({ canvas: $('gl3d'), antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
  renderer.setPixelRatio(Math.min(devicePixelRatio, PETIT ? 1.5 : 2)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene3 = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100); camera.position.set(0, 0, 14);
  scene3.add(new THREE.HemisphereLight(0xffffff, 0x6a4a2a, 1.4)); const sun = new THREE.DirectionalLight(0xfff0d0, 2.2); sun.position.set(-4, 6, 8); scene3.add(sun);
  const env = environnementBijoutier(THREE, renderer);
  const precieux = [], brisures = [];
  const T = {
    renderer, scene: scene3, camera, env, precieux, brisures,
    taille() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); },
    versMonde(x, y, z = 0) { const v = new THREE.Vector3(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize(); return camera.position.clone().addScaledVector(v, (z - camera.position.z) / v.z); },
    versEcran(v) { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; },
    boucle(dt) {
      if (!precieux.length && !brisures.length) { if (T.vu) { renderer.clear(); T.vu = false; } return; }
      T.vu = true;
      for (const l of precieux) { l.t += dt; l.lp.maj(dt); l.lp.objet.position.y = l.y0 + Math.sin(l.t * 1.6) * 0.18; const s = T.versEcran(l.lp.objet.position); l.bouton.style.left = s.x + 'px'; l.bouton.style.top = s.y + 'px'; }
      for (let k = brisures.length - 1; k >= 0; k--) if (!brisures[k].maj(dt)) brisures.splice(k, 1);
      renderer.render(scene3, camera);
    },
  };
  T.taille(); return T;
}
function lancerPrecieux(i) {
  if (!trois) return; const c = cases[i], pos = trois.versMonde(c.x, c.y - c.w * 1.1, 1.5);
  const lp = creerLetchiPrecieux(THREE, { qualite: PETIT ? 1 : 2, envMap: trois.env, tourne: 1.1, tailleEclats: 0.9 });
  lp.objet.scale.setScalar(0.55); lp.objet.position.copy(pos); trois.scene.add(lp.objet);
  const bouton = document.createElement('button'); bouton.className = 'precieux'; bouton.setAttribute('aria-label', 'Letchi précieux : touche-le');
  const l = { lp, t: 0, y0: pos.y, bouton }; trois.precieux.push(l); document.body.appendChild(bouton);
  bouton.onclick = () => briserPrecieux(l);
  jouer('tink', 0.5, 1.4); toast('Un letchi précieux ! Touche-le.');
}
function briserPrecieux(l) {
  const k = trois.precieux.indexOf(l); if (k < 0) return; trois.precieux.splice(k, 1); l.bouton.remove();
  const pos = l.lp.objet.position.clone(); l.lp.liberer(); precieuxSemaine++;
  if (!jouer('diamant', 1, 1)) jouer('parfait', 0.8);
  trois.brisures.push(briserLetchi(THREE, trois.scene, pos, { envMap: trois.env, echelle: 0.7, qualite: PETIT ? 1 : 2, direction: new THREE.Vector3(0, 1, 0), ...(lt ? lt.retourVersCompteur(pos.z) : {}) }));
}
function nettoyerPrecieux() { if (!trois) return; for (const l of trois.precieux) { l.lp.liberer(); l.bouton.remove(); } trois.precieux.length = 0; }

// ------------------------------------------------------------- menu, sauvegarde, démarrage
function sauver() { if (!e) return; try { localStorage.setItem(CLE(e.mode), M.serialiser(e)); } catch (x) {} }
function lireSauvegarde(mode) { try { return M.charger(localStorage.getItem(CLE(mode))); } catch (x) { return null; } }
function montrerMenu() {
  phase = 'menu'; fermerPanneau(); $('menu').classList.remove('cache'); $('hud').classList.add('cache'); $('barre').classList.add('cache'); $('cases').classList.add('cache');
  const zone = $('modes'); zone.innerHTML = '';
  for (const [mode, nom, txt] of [['trankil', 'Mi vé zoué trankil', 'Pas de plante qui meurt, un ciel plus doux, des conseils partout. 8 coups de main par semaine.'], ['probleme', 'Mi rode problèm', 'Les vraies contraintes : trop d\'eau, cyclones, mouches, matériel à gagner. 6 coups de main par semaine.']]) {
    const s = lireSauvegarde(mode);
    if (s) { const b = document.createElement('button'); b.className = 'mode continuer'; b.innerHTML = `<b>Continuer · ${nom}</b><span>Semaine ${s.semaine + 1} · ${s.recoltesTotal} récoltes · ${s.etoilesTotal} ★</span>`; b.onclick = () => { audio(); demarrer(s); }; zone.appendChild(b); }
    const b = document.createElement('button'); b.className = 'mode'; b.innerHTML = `<b>${s ? 'Nouvelle partie · ' : ''}${nom}</b><span>${txt}</span>`;
    b.onclick = () => { audio(); if (s && !confirmerNouvelle(b)) return; demarrer(M.nouvellePartie(mode)); }; zone.appendChild(b);
  }
}
function confirmerNouvelle(b) { if (b.dataset.sur) return true; b.dataset.sur = '1'; b.querySelector('span').textContent = 'Ta partie en cours sera remplacée. Touche encore pour confirmer.'; return false; }
function demarrer(etat) {
  e = etat; tid = ORDRE_TERROIRS.find(x => x === e.dernierTerroir && e.terroirs[x].ouvert) || 'kaz'; sel = -1; precieuxSemaine = 0;
  if (!e.semaineStats) M.debutSemaine(e);
  try { if (lt) lt.mode(e.mode === 'trankil' ? 'trankil' : 'probleme'); } catch (x) {}
  // cadeau de retour : un nouveau jour, la famille vient donner un coup de main (le zardin a continué sans toi)
  const aujourdhui = new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 10);
  const retour = e.dernierJour && e.dernierJour !== aujourdhui && e.semaine > 0;
  e.dernierJour = aujourdhui;
  if (retour) { e.coups += 2; setTimeout(() => { try { toast('Bon retour ! La famille est passée au zardin : +2 coups de main ✋ cette semaine'); } catch (x) {} if (fx) try { fx.joue('etoiles', { x: innerWidth / 2, y: innerHeight * 0.3 }); } catch (x) {} }, 900); }
  if (fx) try { fx.regler({ mode: e.mode === 'trankil' ? 'trankil' : 'probleme' }); fx.reinitialiser(); } catch (x) {}
  $('menu').classList.add('cache'); $('hud').classList.remove('cache'); $('barre').classList.remove('cache'); $('cases').classList.remove('cache');
  phase = 'jeu'; decorCle = ''; majTout(); sauver();
  if (e.semaine === 0 && !e.vus.intro) { e.vus.intro = 1; setTimeout(() => ouvrirPanneau(`<h2>Bienvenue au zardin !</h2><p>Chaque semaine, tu as des <b>coups de main ✋</b> : planter, arroser, pailler, poser un tuteur, polliniser… Récolter est gratuit.</p><p>Quand tu as fini, touche <b>Semaine suivante</b> : la météo de La Réunion fait pousser (ou non) tes plantes.</p><div class="conseil">Commence par planter un <b>songe</b>, un <b>piment</b> et un <b>chouchou</b> : touche une case avec ＋.</div><p class="sous">C'est ${saisonDe(M.moisDeSemaine(e)) === 'pluies' ? 'la saison des pluies : bon moment pour planter le songe.' : 'la saison sèche : pense à arroser.'}</p><button class="btn vert" id="go">C'est parti</button>`, P => { P.querySelector('#go').onclick = fermerPanneau; }), 500); }
}
$('btnSon').onclick = () => { reglages.son = !reglages.son; $('btnSon').textContent = reglages.son ? '🔊 Son activé' : '🔇 Son coupé'; try { localStorage.setItem(REGLAGES, JSON.stringify(reglages)); } catch (x) {} if (fx) try { fx.regler({ sons: reglages.son }); } catch (x) {} };
$('btnSon').textContent = reglages.son ? '🔊 Son activé' : '🔇 Son coupé';
addEventListener('pagehide', sauver);
document.addEventListener('visibilitychange', () => { if (document.hidden) sauver(); });

// démarrage
try { trois = initTrois(); } catch (x) { trois = null; }
try { if (trois) lt = brancherLetchis({ jeu: 'zardin-pei', THREE, camera: trois.camera, taille: () => ({ W: innerWidth, H: innerHeight }), boiteFin: document.querySelector('#bilan .voile'), avant: $('bilanActions'),
  tic: (n, total) => jouer('tink', 0.32, 0.9 + 0.9 * n / (total || 1)), son: n => { charger(n); jouer(n, n === 'absorbe' ? 1 : 0.85, 1); }, etoiles: (x, y) => { if (fx) fx.joue('etoiles', { x, y }); } }); } catch (x) { lt = null; }
fetch('./visuels/liste.json').then(r => r.ok ? r.json() : []).then(l => { D.visuelsDisponibles(l); plantesCache.clear(); }).catch(() => {});
redimensionner();
e = M.nouvellePartie('trankil'); // décor du menu
montrerMenu();
requestAnimationFrame(dessiner);
$('charge').remove(); window.PRET = true;
const _demarrer = demarrer; // garder le dernier terroir visité
setInterval(() => { if (e && phase === 'jeu') e.dernierTerroir = tid; }, 2000);

if (TEST) window.zp = {
  get e() { return e; }, get phase() { return phase; }, M, demarrer: mode => demarrer(M.nouvellePartie(mode || 'trankil')), choisirCase, passerSemaine, allerA, recolter,
  accelerer: () => { accelere = true; }, ouvrirKaz, ouvrirCarnet, ouvrirMeteo, ouvrirCarte, miniVanille, miniPitaya, miniOeilleton, miniAtelier, miniGoyaviers, lancerPrecieux, briserPrecieux: () => trois && trois.precieux[0] && briserPrecieux(trois.precieux[0]),
  fermerPanneau, fermerMini, majTout, get trois() { return trois; },
};
