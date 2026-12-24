import { lisse } from './parcs.js';
import * as Env from './environment.js';
import * as Saison from './seasonal.js';
import * as Agri from './agriculture.js';
// =====================================================================
// Fèrm Péi · Kwélafé Production · la grande saga
// Zones, sol vivant, eau, forêt, foyers, pêche, météo et cyclone,
// objectifs et chapitres. Ce module se branche sur jeu.js par creerSaga().
// =====================================================================
import { ITEMS, CULTURES, ENCLOS, ATELIERS, ZONES, ORDRE_ZONES, zoneDe, zoneParcelle, nbParcelles, nivParcelle, OUTILS, ZERBAZ_DELAI, FANE_DELAI, HERBE_REPOUSSE,
  ESSENCES, ORDRE_ESSENCES, NB_ARBRES_FORET, SOUCHES_MAX, EAU, NB_FOYERS, FOYERS_NOMS, POISSONS, ORDRE_POISSONS, POISSON_ITEM, LIEUX_PECHE, METEOS, CYCLONE,
  saisonCyclonique, campagneSucriere, CHAPITRES, chapitreDe, FETES, feteDuJour, OBJECTIFS, itemsDispo, xpItem } from './donnees.js';

// l'eau douce : la rivière et la ravine des Hauts, tracées en courbes
const RIVIERE = lisse([[3280, 172], [3230, 330], [3330, 500], [3200, 650], [3260, 800], [3110, 985]], 14), RAVINE = lisse([[1040, 1900], [1018, 2030], [1034, 2150], [1000, 2260], [960, 2360]], 14);
function bords(P, l, b) { return P.map((p, i) => { const a = P[Math.max(0, i - 1)], z = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, nx = -(z[1] - a[1]) / L, ny = (z[0] - a[0]) / L, w = l / 2 * (.88 + .3 * b(i * 1.7 + P[0][0])); return [p[0] + nx * w, p[1] + ny * w, p[0] - nx * w, p[1] - ny * w, nx, ny]; }); }
function ruban(c, B, k) { c.beginPath(); B.forEach((q, i) => { const mx = (q[0] + q[2]) / 2, my = (q[1] + q[3]) / 2, x = mx + (q[0] - mx) * k, y = my + (q[1] - my) * k; i ? c.lineTo(x, y) : c.moveTo(x, y); }); for (let i = B.length - 1; i >= 0; i--) { const q = B[i], mx = (q[0] + q[2]) / 2, my = (q[1] + q[3]) / 2; c.lineTo(mx + (q[2] - mx) * k, my + (q[3] - my) * k); } c.closePath(); }
function coursDeau(c, P, l, b) {
  const B = bords(P, l, b); c.lineJoin = 'round'; ruban(c, B, 1.75); c.fillStyle = 'rgba(70,92,50,.35)'; c.fill(); ruban(c, B, 1.55); c.fillStyle = '#968a76'; c.fill();
  B.forEach((q, i) => { for (let k = 0; k < 12; k++) { const s = k % 2 ? 0 : 2, r = b(i * 13.1 + k * 3.7), d = (r - .25) * l * .42, x = q[s] + (s ? -1 : 1) * q[4] * d + (b(i + k * 9) - .5) * 26, y = q[s + 1] + (s ? -1 : 1) * q[5] * d + (b(i * 3 + k) - .5) * 26, g = 1.6 + b(i * 7 + k) * (l > 40 ? 6 : 3.4); c.fillStyle = 'rgba(30,28,24,.35)'; c.beginPath(); c.ellipse(x + 1, y + 1.4, g, g * .8, 0, 0, 7); c.fill(); c.fillStyle = ['#6f6a64', '#8b847a', '#a59c8e', '#5c5854'][k % 4]; c.beginPath(); c.ellipse(x, y, g, g * .78, r * 3, 0, 7); c.fill(); } });
  for (const [k, col] of [[1.04, 'rgba(214,232,226,.55)'], [1, '#7fb3a4'], [.82, '#5a9a98'], [.6, '#3f8088'], [.34, '#2f6b76']]) { ruban(c, B, k); c.fillStyle = col; c.fill(); }
  B.forEach((q, i) => { if (b(i * 9.7) > .3) return; const s = b(i * 5.1) * 2 - 1, x = (q[0] + q[2]) / 2 + (q[0] - q[2]) / 2 * s * .8, y = (q[1] + q[3]) / 2 + (q[1] - q[3]) / 2 * s * .8, g = (l > 40 ? 3.5 : 2) + b(i * 4.3) * (l > 40 ? 9 : 4); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, g * 1.25, g, 0, 3.4, 6); c.stroke(); c.fillStyle = '#5f5a55'; c.beginPath(); c.ellipse(x, y, g, g * .8, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,250,235,.28)'; c.beginPath(); c.ellipse(x - g * .25, y - g * .25, g * .45, g * .3, 0, 0, 7); c.fill(); });
}
function courant(c, P, l, t, b, s) {      // l'eau descend : de petites rides claires qui filent
  c.lineCap = 'round'; const n = P.length - 1; if (n < 2) return; for (let i = 0; i < 18; i++) { const f = ((t * (.05 + .03 * b(i)) + b(i * 3.3 + s)) % 1) * n, j = Math.min(n - 1, Math.floor(f)), g = f - j, a = P[j], z = P[j + 1], L = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, dx = (z[0] - a[0]) / L, dy = (z[1] - a[1]) / L, o = (b(i * 7.7 + s) - .5) * l * .72, x = a[0] + (z[0] - a[0]) * g - dy * o, y = a[1] + (z[1] - a[1]) * g + dx * o, w = 5 + b(i * 2.2) * 11; c.strokeStyle = `rgba(255,255,255,${.5 * Math.sin(Math.PI * f / n)})`; c.lineWidth = l > 40 ? 1.8 : 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx * w, y + dy * w); c.stroke(); }
}
// positions des nouveaux lieux (les bâtiments « généraux » sont dans BAT_PLUS)
export const BAT_PLUS = {
  puits:   { x: 1160, y: 1100, w: 80, h: 90 }, citerne: { x: 1160, y: 1250, w: 70, h: 80 },
  ravine:  { x: 960, y: 2260, w: 180, h: 70 }, riviere: { x: 3150, y: 560, w: 190, h: 70 },
  pecheriv: { x: 3110, y: 930, w: 110, h: 80 }, pechelagon: { x: 2090, y: 1500, w: 120, h: 80 },
  foretpanneau: { x: 1180, y: 2040, w: 80, h: 80 },
  foyer0: { x: 430, y: 1330, w: 110, h: 90 }, foyer1: { x: 570, y: 1330, w: 110, h: 90 }, foyer2: { x: 1480, y: 1360, w: 110, h: 90 }, foyer3: { x: 1640, y: 1360, w: 110, h: 90 },
  usine: { x: 1385, y: 1590, w: 210, h: 135 }, moulinmayi: { x: 780, y: 1360, w: 140, h: 95 }, sechoir: { x: 718, y: 1190, w: 130, h: 85 },
  torrefaction: { x: 300, y: 1590, w: 140, h: 100 }, distillerie: { x: 620, y: 1590, w: 150, h: 100 },
  scierie: { x: 1340, y: 2060, w: 160, h: 90 }, ebenisterie: { x: 1500, y: 2060, w: 150, h: 95 },
  cochons: { x: 900, y: 1560, w: 170, h: 100, zone: [820, 990, 1535, 1560] },
  zebus:   { x: 900, y: 1720, w: 200, h: 110, zone: [810, 1000, 1695, 1720] },
  brebis:  { x: 900, y: 1880, w: 180, h: 100, zone: [820, 990, 1855, 1880] },
};
export const PARC_ZONES_PLUS = [{ x0: 1580, y0: 1700 }, { x0: 200, y0: 1900 }];
export const FORET_ZONE = [1180, 2200, 1900, 2570];
const posArbre = i => ({ x: 1260 + (i % 4) * 185, y: 2290 + Math.floor(i / 4) * 125 });
export const nivBatPlus = id => (ATELIERS[id] && ATELIERS[id].niv) || (ENCLOS[id] && ENCLOS[id].niv) || (id.startsWith('foyer') ? ZONES.bas.niv : 0) ||
  (id === 'puits' ? 1 : id === 'citerne' ? EAU.points.citerne.niv : id === 'ravine' ? EAU.points.ravine.niv : id === 'riviere' || id === 'pecheriv' ? ZONES.riviere.niv : id === 'pechelagon' ? ZONES.lagon.niv : id === 'foretpanneau' ? ZONES.foret.niv : 0);

const DOMAINE = new Set(['puits', 'citerne', 'ravine', 'riviere', 'pecheriv', 'pechelagon', 'foretpanneau', 'foyer0', 'foyer1', 'foyer2', 'foyer3']);
const jourTxt = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export function creerSaga(A) {
  const g = {}, R = A.rnd, C = A.choix, B = A.borne;
  const S = () => A.S();
  const cultureOuTexte = id => (ITEMS[id] ? ITEMS[id].nom.toLowerCase() : id);
  const outil = () => OUTILS[Math.min(S().outil || 0, OUTILS.length - 1)];
  const moisReel = () => Saison.moisReunion(A.now());
  const heureReelle = () => new Date(A.now()).getHours();
  let herbes = [], pluieEau = 0;

  // ------------------------------------------------------------ état
  g.possede = id => DOMAINE.has(id);
  g.migrer = (s, absent) => {
    const n = A.now();
    s.outil = s.outil || 0; s.rep = s.rep || 0; s.decor = s.decor || []; s.herbe = s.herbe || {};
    s.eau = s.eau || { seaux: EAU.seaux[0].cap, niv: 0, puits: { n: 8, t: n }, citerne: { n: 6, t: n }, irrig: false };
    s.eau.puits = s.eau.puits || { n: 8, t: n }; s.eau.citerne = s.eau.citerne || { n: 6, t: n };
    s.stats = Object.assign({ livrees: 0, recoltes: 0, fauche: 0, eauPortee: 0, peches: 0, foyers: 0, coupes: 0, album: 0, meubles: 0 }, s.stats || {});
    s.album = s.album || {}; s.obj = s.obj || {}; s.fetesVues = s.fetesVues || {};
    if (!s.foret) { s.foret = []; for (let i = 0; i < NB_ARBRES_FORET; i++) { const e = ORDRE_ESSENCES[i % ORDRE_ESSENCES.length]; s.foret.push(i < 8 ? { e, etat: 'pousse', t0: n - ESSENCES[e].temps * 1000 * R(0.5, 1.1) } : { e: null, etat: 'souche', t0: 0 }); } }
    if (!s.foyers) s.foyers = Array.from({ length: NB_FOYERS }, (_, i) => ({ dem: null, prochain: n + 20000 + i * 25000, fait: 0 }));
    s.parcelles.forEach(p => { if (p.vide == null) p.vide = n; });
    for (const id of Object.keys(ENCLOS)) { const e = s.enclos[id] = s.enclos[id] || { etat: 'vide', t0: 0 }; if (e.bonheur == null) e.bonheur = 0.5; if (e.extra == null) e.extra = 0; if (ENCLOS[id].construction && e.bati == null) e.bati = false; }
    s.ateliers.usine = s.ateliers.usine || { file: [], pret: [] }; if (s.ateliers.usine.bag == null) s.ateliers.usine.bag = 4;
    if (!Array.isArray(s.prev) || s.saisonMois !== moisReel() || s.prev.length !== 4 || s.prev.some(p=>!p || !Object.hasOwn(METEOS,p.etat) || !Number.isFinite(p.dur) || p.dur<=0 || (s.mode==='trankil' && ['orage','canicule','secheresse'].includes(p.etat)))) { s.prev = Array.from({length:4},genMeteo); } s.saisonMois=moisReel();
    s.cycProch = (s.cycProch && s.cycProch > n) ? s.cycProch : n + R(5, 10) * 60000; s.cyc = s.cyc || null; s.apres = s.apres || null;
    s.chap = s.chap || chapitreDe(s.niv).id;
    // la progression hors ligne est plafonnée à 12 h
    const MAXH = 12 * 3600;
    if (absent > MAXH) { const dec = (absent - MAXH) * 1000; const sf = o => { if (o && o.t0) o.t0 += dec; };
      s.parcelles.forEach(sf); for (const k in s.enclos) sf(s.enclos[k]); for (const k in s.sources) sf(s.sources[k]); sf(s.bateau); s.foret.forEach(sf);
      for (const k in s.ateliers) s.ateliers[k].file.forEach(sf); }
    jourNouveau(true); A.majPuces();
  };
  g.nouvellePartie = s => { g.migrer(s, 0); };

  // ------------------------------------------------------------ zones
  g.zoneOuverte = (x, y) => S().niv >= ZONES[zoneDe(x, y)].niv;
  g.nouveautesNiveau = niv => {
    let h = '';
    for (const id of ORDRE_ZONES) if (ZONES[id].niv === niv && id !== 'bas') h += `<div class="nv"><span class="emo">${ZONES[id].emo}</span><span><b>${ZONES[id].nom}</b><br><i>Nouvelle zone : ${ZONES[id].desc}</i></span></div>`;
    for (let i = 1; i < OUTILS.length; i++) if (OUTILS[i].niv === niv) h += `<div class="nv"><span class="emo">🔪</span><span><b>${OUTILS[i].nom}</b><br><i>Nouvel outil, à acheter dans ton domaine</i></span></div>`;
    for (const id of Object.keys(EAU.points)) if (EAU.points[id].niv === niv && niv > 1) h += `<div class="nv"><span class="emo">💧</span><span><b>${EAU.points[id].nom}</b><br><i>Nouveau point d'eau</i></span></div>`;
    for (const id of ORDRE_ESSENCES) if (ESSENCES[id].niv === niv) h += `<div class="nv"><span class="emo">🌳</span><span><b>${ESSENCES[id].nom}</b><br><i>Nouvelle essence à couper et replanter</i></span></div>`;
    const ch = chapitreDe(niv); if (ch.de === niv && niv > 1) h += `<div class="nv"><span class="emo">📖</span><span><b>${ch.nom}</b><br><i>Nouveau chapitre, ${ch.an}</i></span></div>`;
    return h;
  };
  g.verifierChapitre = () => { const ch = chapitreDe(S().niv); if (ch.id !== S().chap) { S().chap = ch.id; setTimeout(() => A.toast(`${ch.nom} : ${ch.resume}`, 6500), 1200); } };

  // ------------------------------------------------------------ météo, prévisions, cyclone
  function genMeteo() {
    const etat = Saison.tirerMeteo(moisReel(), S()?.mode === 'probleme');
    return { etat, dur: Math.round(R(70, 150)) * (etat === 'secheresse' || etat === 'canicule' ? 1.6 : 1) };
  }
  g.tickMeteo = dt => {
    const s = S(), n = A.now();
    if(s.saisonMois!==moisReel()){s.saisonMois=moisReel();s.prev=Array.from({length:4},genMeteo);}
    if (s.cyc) { tickCyclone(dt); }
    else if (n >= s.meteo.fin) {
      const nxt = s.prev.shift() || genMeteo(); s.prev.push(genMeteo());
      s.meteo.fin = n + nxt.dur * 1000; A.appliquerMeteo(nxt.etat);
      const m = METEOS[nxt.etat];
      if (nxt.etat === 'pluie') A.toast('La pluie arrive : les cultures poussent plus vite, et la citerne se remplit.', 2800);
      else if (nxt.etat === 'canicule') A.toast('Canicule ! Arrose tes cultures, ou protège-les avec du paillage.', 3400);
      else if (nxt.etat === 'secheresse') A.toast('Sécheresse : le puits baisse. Garde un peu d\'eau en réserve.', 3400);
      A.majPuces(); void m;
    }
    // cyclone : apparaît dans la saison cyclonique
    if (!s.cyc && n >= s.cycProch) { if (s.mode === 'probleme' && Saison.calendrier(moisReel()).ete) lancerCyclone(); else s.cycProch = n + R(10, 18) * 60000; }
    if (s.meteo.etat === 'pluie' || s.meteo.etat === 'orage') for (const p of s.parcelles) if (p.c && A.prog(p) < 1) p.t0 -= dt * 300;
    pluieEau = (s.meteo.etat === 'pluie' || s.meteo.etat === 'orage') ? 1 : 0;
  };
  function lancerCyclone() {
    const s = S(), n = A.now();
    s.cyc = { phase: 'jaune', fin: n + CYCLONE.jaune * 1000, prot: { cultures: false, animaux: false, toits: false } };
    A.toast('Alerte cyclonique jaune : un système se forme. La ferme a de l\'avance, prépare-toi tranquillement.', 5200); A.son('vent', 0.4, 0.9); majBandeau();
  }
  function tickCyclone() {
    const s = S(), c = s.cyc, n = A.now(); if (n < c.fin) { majBandeau(); return; }
    if (c.phase === 'jaune') { c.phase = 'orange'; c.fin = n + CYCLONE.orange * 1000; A.toast('Alerte orange : le cyclone approche. Récolte ce qui est mûr, protège tes cultures et tes bêtes.', 6000); A.appliquerMeteo('vent'); A.son('vent', 0.5, 1); }
    else if (c.phase === 'orange') { c.phase = 'rouge'; c.fin = n + CYCLONE.rouge * 1000; A.toast('Alerte rouge : reste à l\'abri. Dernières protections !', 5000); A.appliquerMeteo('orage'); }
    else if (c.phase === 'rouge') { c.phase = 'passage'; c.fin = n + CYCLONE.duree * 1000; A.FX('feuilles', { x: innerWidth / 2, y: innerHeight / 3, intensite: 1 }); A.appliquerMeteo('orage'); A.son('tonnerre', 0.6, 0.8); }
    else if (c.phase === 'passage') { finCyclone(); }
    majBandeau(); A.majPuces();
  }
  function finCyclone() {
    const s = S(), c = s.cyc, n = A.now(); let abime = 0, sauve = 0;
    for (const p of s.parcelles) { if (!p.c) continue; if (c.prot.cultures || (p.paille && p.paille > n)) { sauve++; continue; } if (Math.random() < (s.mode === 'trankil' ? 0.35 : 0.6)) { p.fane = true; abime++; } }
    for (const id of Object.keys(ENCLOS)) { const e = s.enclos[id]; if (ENCLOS[id].niv > s.niv || e.bati === false) continue;
      if (!c.prot.toits && Math.random() < (s.mode === 'trankil' ? 0.25 : 0.45)) { e.casse = true; abime++; } else sauve++;
      if (!c.prot.animaux) e.bonheur = Math.max(0.1, (e.bonheur || 0.5) - 0.3); }
    s.cyc = null; s.cycProch = n + R(25, 40) * 60000; s.apres = { fin: n + 10 * 60000, bonus: 1.5 };
    A.appliquerMeteo('nuages'); s.meteo.fin = n + 60000;
    const prime = 40 + sauve * 6; A.gagnerPieces(prime); A.gagnerXP(8 + sauve);
    A.toast(abime ? `Le cyclone est passé. ${abime} élément${abime > 1 ? 's' : ''} abîmé${abime > 1 ? 's' : ''}, rien n'est perdu pour toujours : soigne, répare, relève-toi. Prime de solidarité : ${prime} pièces.` : `Le cyclone est passé sans dégât ! Prime de solidarité : ${prime} pièces.`, 7000);
    A.EV('victoire', { x: innerWidth / 2, y: innerHeight * 0.4 });
  }
  function majBandeau() {
    const s = S(), b = A.$('bandeau'); if (!s) return;
    if (s.cyc) {
      const c = s.cyc, r = Math.max(0, Math.ceil((c.fin - A.now()) / 1000)), nom = { jaune: 'Alerte jaune', orange: 'Alerte orange', rouge: 'Alerte rouge', passage: 'Le cyclone passe' }[c.phase];
      b.textContent = `${nom} · ${r} s · touche pour te protéger`; b.className = { jaune: 'jaune', orange: 'orange', rouge: 'rouge', passage: 'rouge' }[c.phase]; b.style.pointerEvents = 'auto'; b.style.cursor = 'pointer';
    } else if (!s.evt || !s.evt.actif) { b.className = 'cache'; b.style.pointerEvents = ''; }
  }
  g.bandeauClic = () => { if (S().cyc) g.ouvrirProtection(); };
  g.ouvrirProtection = () => {
    const s = S(), c = s.cyc; if (!c) { A.toast('Pas de cyclone annoncé.'); return; }
    const sw = [['cultures', 'Bâcher les cultures', 'Les plantes ne seront pas abîmées.'], ['animaux', 'Mettre les bêtes à l\'abri', 'Elles restent de bonne humeur.'], ['toits', 'Renforcer les toits', 'Coûte 40 pièces. Évite les enclos cassés.']];
    let h = `<h2>Se protéger du cyclone</h2><p class="sous">${c.phase === 'jaune' ? 'Alerte jaune : tu as du temps.' : c.phase === 'orange' ? 'Alerte orange : il est temps.' : 'Alerte rouge : vite !'} Ce qui est récolté est à l'abri. Le paillage protège aussi les parcelles.</p>`;
    for (const [k, t, d] of sw) h += `<div class="recette"><div class="sort"><span class="emo">${c.prot[k] ? '✅' : '🛡️'}</span><span>${t}<br><small>${d}</small></span></div><button class="bouton ${c.prot[k] ? '' : 'vert'} petit" data-p="${k}" ${c.prot[k] ? 'disabled' : ''}>${c.prot[k] ? 'Fait' : 'Faire'}</button></div>`;
    h += `<p class="astuce">Après le passage, la ferme reçoit une prime de solidarité, et les foyers t'accueillent avec des commandes mieux payées.</p>`;
    A.panneau(h); A.$('panneau').querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
      const k = b.dataset.p; if (k === 'toits') { if (s.coins < 40) { A.toast('Il faut 40 pièces.'); return; } s.coins -= 40; A.majHud(); } c.prot[k] = true; A.son('van', 0.5, 1.1); A.FX('etincelles', { x: innerWidth / 2, y: innerHeight / 2, intensite: 0.5 }); g.ouvrirProtection();
    });
  };
  g.ouvrirPrevisions = () => {
    const s = S(), m = METEOS[s.meteo.etat];
    let h = `<h2>La météo</h2><p class="sous">Maintenant : ${m.emo} ${m.nom}${s.cyc ? ' · cyclone en cours' : ''}</p><h3>Les prochaines heures</h3>`;
    h += `<div class="file">${s.prev.slice(0, 4).map((p, i) => `<div class="fente"><span style="font-size:30px">${METEOS[p.etat].emo}</span><small>${i === 0 ? 'ensuite' : 'puis'} ${METEOS[p.etat].nom.toLowerCase()}</small></div>`).join('')}</div>`;
    h += `<p class="astuce">${Saison.calendrier(moisReel()).ete ? 'Nous sommes dans la saison cyclonique (novembre à avril). Une alerte jaune, puis orange, puis rouge est toujours annoncée à l\'avance.' : 'Hors de la saison cyclonique : les cyclones sont rares.'}</p>`;
    h += `<p class="sous">Pluie : les cultures poussent plus vite. Canicule et sécheresse : arrose et pailler aident. Un cyclone abîme sans rien détruire pour toujours.</p>`;
    const cal=Saison.calendrier(moisReel()); h += `<div class="carte-j"><b>${Saison.MOIS[cal.mois-1]} · ${cal.nom}</b><p>${cal.conseil}${cal.transition?" Période de transition : le temps peut varier.":""}</p><p>Calendrier simplifié de La Réunion : novembre à avril, saison chaude ; mai à octobre, saison fraîche. La météo affichée est simulée.</p></div>`;
    A.panneau(h);
  };

  // ------------------------------------------------------------ eau
  const capSeaux = () => EAU.seaux[S().eau.niv].cap;
  function recharge(dt) {
    const s = S(), e = s.eau, sec = s.meteo.etat === 'secheresse' ? 0.25 : s.meteo.etat === 'canicule' ? 0.6 : 1, pl = pluieEau ? 5 : 1;
    e.puits.t = (e.puits.t || 0) + dt; if (e.puits.t >= EAU.points.puits.recharge / (sec * pl)) { e.puits.t = 0; e.puits.n = Math.min(12, e.puits.n + 1); }
    e.citerne.t = (e.citerne.t || 0) + dt; if (e.citerne.t >= (pluieEau ? 6 : 90)) { e.citerne.t = 0; e.citerne.n = Math.min(EAU.points.citerne.cuve, e.citerne.n + 1); }
  }
  function puiser(id) {
    const s = S(), e = s.eau, def = EAU.points[id], b = A.BAT[id]; if (def.niv > s.niv) { A.toast(`${def.nom} : niveau ${def.niv}`); return; }
    const besoin = capSeaux() - e.seaux; if (besoin <= 0) { A.toast('Tes seaux sont pleins.'); return; }
    let prend = besoin; if (id === 'puits') prend = Math.min(besoin, e.puits.n); if (id === 'citerne') prend = Math.min(besoin, e.citerne.n);
    if (prend <= 0) { A.toast(id === 'puits' ? 'Le puits est presque à sec. Il se remplit doucement, surtout avec la pluie.' : 'La citerne est vide. Elle se remplit sous la pluie.'); return; }
    if (id === 'puits') e.puits.n -= prend; if (id === 'citerne') e.citerne.n -= prend; e.seaux += prend;
    A.son('bertel', 0.5, 0.9); const ec = A.ecran(b.x, b.y, 40); A.FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.4 }); A.flotte(b.x, b.y, '+' + prend + ' 💧', '#bfe8ff', 90);
    A.toast(`${def.nom} : tu remplis ${prend} seau${prend > 1 ? 'x' : ''} (${e.seaux}/${capSeaux()}).${id === 'puits' ? ' Reste ' + e.puits.n + ' dans le puits.' : ''}`, 2200); A.majPuces();
  }
  g.ouvrirEau = () => {
    const s = S(), e = s.eau; let h = `<h2>L'eau de la ferme</h2><p class="sous">Tu portes ${e.seaux} sur ${capSeaux()} (${EAU.seaux[e.niv].nom.toLowerCase()}). Remplis aux points d'eau, arrose les parcelles.</p>`;
    h += `<div class="recette"><div class="sort"><span class="emo">⛲</span><span>Puits<br><small>${e.puits.n} en réserve</small></span></div><button class="bouton petit vert" data-pu="puits">Remplir</button></div>`;
    if (s.niv >= EAU.points.citerne.niv) h += `<div class="recette"><div class="sort"><span class="emo">🛢️</span><span>Citerne<br><small>${e.citerne.n} sur ${EAU.points.citerne.cuve} · se remplit sous la pluie</small></span></div><button class="bouton petit vert" data-pu="citerne">Remplir</button></div>`;
    const nxt = EAU.seaux[e.niv + 1];
    if (nxt) h += `<div class="recette"><div class="sort"><span class="emo">🪣</span><span>${nxt.nom}<br><small>${nxt.cap} seaux · niveau ${nxt.niv}</small></span></div><button class="bouton petit or" data-up="1" ${s.niv < nxt.niv ? 'disabled' : ''}>${nxt.prix} <span class="pi"></span></button></div>`;
    if (!e.irrig) h += `<div class="recette"><div class="sort"><span class="emo">🚿</span><span>Irrigation<br><small>Les cultures ne souffrent plus de la canicule ni de la sécheresse</small></span></div><button class="bouton petit or" data-irr="1" ${s.niv < 10 ? 'disabled' : ''}>280 <span class="pi"></span></button></div>`;
    A.panneau(h); const pn = A.$('panneau');
    pn.querySelectorAll('[data-pu]').forEach(b => b.onclick = () => { puiser(b.dataset.pu); g.ouvrirEau(); });
    pn.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { if (s.coins < nxt.prix) { A.toast('Pas assez de pièces.'); return; } s.coins -= nxt.prix; e.niv++; A.majHud(); A.son('niveau', 0.5, 1.2); g.ouvrirEau(); A.majPuces(); });
    pn.querySelectorAll('[data-irr]').forEach(b => b.onclick = () => { if (s.coins < 280) { A.toast('Pas assez de pièces.'); return; } s.coins -= 280; e.irrig = true; A.majHud(); A.son('niveau', 0.5, 1.2); g.ouvrirEau(); });
  };

  // ------------------------------------------------------------ sol vivant : parcelles
  const rendement = (p, i) => { const cu = CULTURES[p.c]; let n = cu.rend || 2; if (p.fum) n += 1; if (p.c === 'kann' && zoneParcelle(i) === 'littoral') n += 1; if (p.fane) n = Math.max(1, n - 1); return n + Agri.bonus(p) + Env.bonusPollinisation(S(),p,A.parcPos(i)); };
  function defricher(i, p, pos, ec, balayage) {
    const s = S(), o = outil(); p.zerbaz = false; p.vide = A.now(); s.stats.fauche++; const gain = o.foin;
    if (A.place(gain)) A.ajouter('foin', gain); A.flotte(pos.x, pos.y, '+' + gain + ' foin', '#e8f0a0', 24);
    A.son('cueille2', 0.35, 1.3 + R(0, 0.3), 500, 700); A.FX('feuilles', { x: ec.x, y: ec.y, intensite: 0.45 });
    if (o.id === 'debroussailleuse') for (const j of [i - 1, i + 1]) { const q = s.parcelles[j]; if (q && q.zerbaz && Math.floor(j / 12) === Math.floor(i / 12) && Math.floor((j % 12) / 4) === Math.floor((i % 12) / 4)) { q.zerbaz = false; q.vide = A.now(); s.stats.fauche++; } }
    if (!balayage) A.bulle(pos.x, pos.y, 'Défriché ! Tu peux semer.', 1500, 50); return 3;
  }
  g.toucherParcelle = (i, balayage) => {
    const s = S(), d = A.drag(), pos = A.parcPos(i), ec = A.ecran(pos.x, pos.y), graine = A.graine();
    if (i >= nbParcelles(s.niv)) { if (!balayage) A.toast(`Cette parcelle s'ouvre au niveau ${nivParcelle(i)}`); return 0; }
    const p = s.parcelles[i];
    if (!p.c && p.zerbaz) return defricher(i, p, pos, ec, balayage);
    if (!p.c) {
      if (!graine) return 0; const cu = CULTURES[graine];
      if (cu.niv > s.niv) { if (!balayage) A.toast(`${ITEMS[graine].nom} : niveau ${cu.niv}`); return 0; }
      if (cu.zones && !cu.zones.includes(zoneParcelle(i))) { if (!d || !d.zone) { A.toast(`${ITEMS[graine].nom} : cette plante pousse seulement dans ${cu.zones.map(z => ZONES[z].nom.toLowerCase()).join(' ou ')}.`, 2800); if (d) d.zone = true; } return 0; }
      if (s.coins < cu.graine) { if (!d || !d.argent) { A.toast('Pas assez de pièces pour cette graine.'); if (d) d.argent = true; } return 0; }
      s.coins -= cu.graine; p.c = graine; Agri.semer(p, graine); p.t0 = A.now(); p.fum = 0; p.fane = false; p.mal = 0; A.majHud(); A.majGraines();
      A.son('bertel', 0.45, 1 + R(-0.1, 0.15), 200, 320); A.ACTION('semis', ec);
      if (s.tuto === 0) A.etapeTuto(1); return 1;
    }
    if (A.prog(p) >= 1) {
      const n = rendement(p, i);
      if (!A.place(n)) { if (!d || !d.plein) { A.toast('Le grenier est plein ! Vends ou livre pour faire de la place.'); if (d) d.plein = true; } return 0; }
      const id = p.c; Env.enregistrerPollinisation(s,Env.bonusPollinisation(s,p,pos)); Agri.recolter(p, id); p.c = null; p.vide = A.now(); p.fum = 0; p.fane = false; p.mal = 0; p.paille = 0; A.ajouter(id, n); s.session.recoltes++; s.stats.recoltes++;
      A.gagnerXP(CULTURES[id].xp); A.flotte(pos.x, pos.y, '+' + n, '#fff', 30);
      A.voler(A.D.icone(id, 40), ec, A.centre(A.$('pastGrenier')), Math.min(3, n), () => A.pulse(A.$('pastGrenier')));
      A.son(d && d.recolte % 2 ? 'cueille2' : 'cueille', 0.5, 1 + Math.min(0.5, (d ? d.recolte : 0) * 0.07), 500, 800);
      A.EV('bonne', { x: ec.x, y: ec.y, points: n, couleur: CULTURES[id].couleur }); A.ACTION('recolte', { ...ec, couleur: CULTURES[id].couleur });
      if (s.tuto === 1) A.etapeTuto(2); A.majJournee(); return 2;
    }
    if (!balayage) g.ouvrirParcelle(i);
    return 0;
  };
  g.ouvrirParcelle = i => {
    const s = S(), p = s.parcelles[i]; if (!p.c) return; const cu = CULTURES[p.c], gr = A.prog(p), n = A.now();
    let h = `<h2>${ITEMS[p.c].nom}</h2><p class="sous">${gr >= 1 ? 'Mûr, prêt à récolter.' : 'Mûr dans ' + A.reste((1 - gr) * cu.temps * 1000)}${p.mal ? ' · malade' : ''}${p.fane ? ' · fané' : ''}</p>`;
    h += `<div class="jauge-gr"><i style="width:${Math.round(gr * 100)}%"></i></div><p>${cu.conseil}</p>${cu.hist ? `<p class="astuce">${cu.hist}</p>` : ''}`;
    const sol = Agri.sol(p);
    h += `<section class="agri-fiche"><h3>Suivi de la parcelle</h3><p>${Agri.stade(gr)} · ${Math.round(gr*100)} %</p><p>Fertilité ludique : ${sol.fertilite}/100</p><progress max="100" value="${sol.fertilite}" aria-label="Fertilité ludique"></progress><p>Sol : ${Agri.humidite(p,s.meteo.etat,s.eau.irrig,n)}</p><p>${sol.rotation ? 'Rotation des cultures active.' : 'Varie les cultures pour enrichir le sol.'} Bonus actuel : +${Agri.bonus(p)} produit(s).</p>${p.c==='vanilie'?`<p>La vanille est pollinisée à la main. Dans le jeu, cette action est facultative et donne un bonus.</p><button class="bouton vert" data-a="pollen" ${Agri.peutPolliniser(p,gr)?'':'disabled'}>${sol.pollen?'Pollinisation réalisée':'Polliniser à la main'}</button>`:''}</section>`;
    h += `<section class="agri-fiche"><h3>Écologie</h3><p>Bonus de pollinisation simulée : +${Env.bonusPollinisation(s,p,A.parcPos(i))} produit(s). Les jardinières proches favorisent certaines cultures.</p><button class="bouton" data-a="compost" ${Env.peutComposter(s,p)?'':'disabled'}>Composter (1 foin + 1 fumier)</button><small>+20 fertilité ludique, remplace le fumier de ce cycle.</small></section>`;
    h += `<p class="sous">Rendement attendu : ${rendement(p, i)}${p.fum ? ' (fumier)' : ''}.${cu.maladie ? ' Menace : ' + cu.maladie + '.' : ''}</p><div class="rangee">`;
    if (p.mal) h += `<button class="bouton vert" data-a="soin">Soigner · 10 <span class="pi"></span></button>`;
    h += `<button class="bouton" data-a="eau" ${s.eau.seaux < 1 ? 'disabled' : ''}>💧 Arroser (${s.eau.seaux}/${capSeaux()})</button>`;
    h += `<button class="bouton" data-a="fum" ${A.avoir('fumier') < 1 || p.fum ? 'disabled' : ''}>Fumier (${A.avoir('fumier')})</button>`;
    h += `<button class="bouton" data-a="paille" ${A.avoir('foin') < 1 || (p.paille && p.paille > n) ? 'disabled' : ''}>Pailler (foin ${A.avoir('foin')})</button></div>`;
    A.panneau(h); A.$('panneau').querySelectorAll('[data-a]').forEach(b => b.onclick = () => { agirParcelle(i, b.dataset.a); g.ouvrirParcelle(i); });
  };
  function agirParcelle(i, a) {
    const s = S(), p = s.parcelles[i], pos = A.parcPos(i), ec = A.ecran(pos.x, pos.y), cu = CULTURES[p.c];
    if (a === 'compost' && Env.composter(s,p)) { A.majHud(); A.majCommandes(); A.majGraines(); A.FX('feuilles',{...ec,intensite:0.4}); A.sauver(); }
    if (a === 'pollen' && Agri.polliniser(p,A.prog(p))) { A.FX('etincelles', { ...ec, intensite: 0.4 }); A.flotte(pos.x, pos.y, 'Pollinisé', '#c8f0a0', 40); }
    if (a === 'eau') { if (s.eau.seaux < 1) return; s.eau.seaux--; s.stats.eauPortee++; p.arrose = A.now(); if (p.fane) p.fane = false; else if (A.prog(p) < 1) p.t0 -= cu.temps * 1000 * EAU.arrosage; A.son('arrosoir', 0.5, 1); A.ACTION('eau', ec); A.flotte(pos.x, pos.y, '💧', '#bfe8ff', 40); A.majPuces(); }
    if (a === 'fum') { if (A.avoir('fumier') < 1 || p.fum) return; A.retirer('fumier', 1); p.fum = 1; Agri.nourrir(p); A.son('bertel', 0.4, 0.8); A.flotte(pos.x, pos.y, 'Engrais !', '#e8d0a0', 40); }
    if (a === 'paille') { if (A.avoir('foin') < 1 || p.paille > A.now()) return; A.retirer('foin', 1); p.paille = A.now() + 12 * 60000; A.son('van', 0.4, 1.3); A.flotte(pos.x, pos.y, 'Paillé', '#f0e090', 40); }
    if (a === 'soin') { if (!p.mal) return; if (s.coins < 10) { A.toast('Il faut 10 pièces.'); return; } s.coins -= 10; p.mal = 0; A.majHud(); A.son('parfait', 0.4, 1.2); A.flotte(pos.x, pos.y, 'Soigné', '#c8f0a0', 40); A.FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.4 }); }
  }
  // dessin du sol d'une parcelle ; renvoie true quand il n'y a rien à planter dessus
  g.sousParcelle = (i, p, pos, t) => {
    const ctx = A.ctx(), n = A.now();
    if (!p.c && p.zerbaz) { A.D.dessinerZerbaz(ctx, pos.x, pos.y, A.PARC.w, A.PARC.h, t); return true; }
    if (p.fane) A.D.dessinerFane(ctx, pos.x, pos.y, A.PARC.w, A.PARC.h);
    if (p.fum) { ctx.fillStyle = 'rgba(60,30,10,.25)'; ctx.beginPath(); ctx.ellipse(pos.x, pos.y - 2, A.PARC.w * 0.4, A.PARC.h * 0.34, 0, 0, 7); ctx.fill(); }
    if (p.paille && p.paille > n) { ctx.strokeStyle = 'rgba(232,210,110,.75)'; ctx.lineWidth = 2; for (let k = 0; k < 14; k++) { const x = pos.x + (A.bruit(i * 9 + k) - 0.5) * (A.PARC.w - 20), y = pos.y + (A.bruit(i * 5 + k + 3) - 0.5) * (A.PARC.h - 24); ctx.beginPath(); ctx.moveTo(x - 6, y + 1); ctx.lineTo(x + 6, y - 1); ctx.stroke(); } }
    return false;
  };
  g.surParcelle = (i, p, pos, t) => {
    if (!p.c) return; const ctx = A.ctx();
    if (p.mal) { ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🦠', pos.x + 40, pos.y - 28 + Math.sin(t * 4) * 2); }
    else if (p.fane && A.prog(p) >= 1) { ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💧', pos.x + 40, pos.y - 28 + Math.sin(t * 4) * 2); }
    else if (p.fane) { ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🥀', pos.x + 40, pos.y - 28); }
  };

  // ------------------------------------------------------------ herbe et foin
  function initHerbes() {
    herbes = []; let n = 0;
    for (let k = 0; k < 600 && n < 90; k++) {
      const x = 60 + A.bruit(k * 4.3 + 11) * (A.MW - 120), y = 480 + A.bruit(k * 6.1 + 5) * (A.MH - 540); if (!A.libre(x, y)) continue; const z = zoneDe(x, y);
      if (z === 'lagon') continue; if (z === 'foret' && x > FORET_ZONE[0] - 60 && x < FORET_ZONE[2] + 60 && y > FORET_ZONE[1] - 60) continue; herbes.push({ x, y, k: herbes.length }); n++;
    }
  }
  const hauteur = h => { const t = S().herbe[h.k]; if (!t) return 1; return B((A.now() - t) / (HERBE_REPOUSSE * 1000), 0, 1); };
  function couperHerbe(h) {
    const s = S(); if (hauteur(h) < 0.7) { A.bulle(h.x, h.y, 'Elle repousse…', 1200, 40); return; }
    const o = outil(), ec = A.ecran(h.x, h.y); s.herbe[h.k] = A.now(); s.stats.fauche++; A.son('cueille2', 0.3, 1.4, 500, 700); A.FX('feuilles', { x: ec.x, y: ec.y, intensite: 0.5 });
    let gain = o.foin; if (A.place(gain)) { A.ajouter('foin', gain); A.flotte(h.x, h.y, '+' + gain + ' foin', '#e8f0a0', 30); A.voler(A.D.icone('foin', 40), ec, A.centre(A.$('pastGrenier')), 1, () => A.pulse(A.$('pastGrenier'))); } else A.toast('Le grenier est plein !');
    if (o.id === 'debroussailleuse') for (const q of herbes) if (q !== h && Math.hypot(q.x - h.x, q.y - h.y) < 140 && hauteur(q) >= 0.7) { s.herbe[q.k] = A.now(); s.stats.fauche++; if (A.place(1)) A.ajouter('foin', 1); }
  }

  // ------------------------------------------------------------ forêt
  const grandeur = a => { const e = ESSENCES[a.e]; return a.etat === 'pousse' && e ? B((A.now() - a.t0) / (e.temps * 1000), 0, 1) : 0; };
  function toucherArbre(i) {
    const s = S(), a = s.foret[i]; if (s.niv < ZONES.foret.niv) { A.toast(`${ZONES.foret.nom} : niveau ${ZONES.foret.niv}`); return; }
    const pos = posArbre(i), ec = A.ecran(pos.x, pos.y, 40);
    if (a.etat === 'souche') { ouvrirReplanter(i); return; }
    const e = ESSENCES[a.e], gr = grandeur(a);
    if (gr < 1) { A.bulle(pos.x, pos.y, `<b>${e.nom}</b><br>pousse encore ${A.reste((1 - gr) * e.temps * 1000)}<br><small>${e.note}</small>`, 2800, 150); return; }
    if (s.foret.filter(x => x.etat === 'souche').length >= SOUCHES_MAX) { A.toast(`Replante d'abord : ${SOUCHES_MAX} souches, c'est le maximum. On coupe un arbre, on en replante un.`, 3200); return; }
    if (!A.place(e.qte)) { A.toast('Le grenier est plein !'); return; }
    a.etat = 'souche'; a.e = a.e; A.ajouter(e.bois, e.qte); A.gagnerXP(Math.max(2, e.qte * 2)); A.son('cueille', 0.5, 0.8, 300, 500); A.FX('feuilles', { x: ec.x, y: ec.y, intensite: 0.9 }); A.FX('poussiere', { x: ec.x, y: ec.y + 50, intensite: 0.5 });
    A.flotte(pos.x, pos.y, '+' + e.qte + ' bois', '#fff', 100); A.voler(A.D.icone(e.bois, 40), ec, A.centre(A.$('pastGrenier')), Math.min(3, e.qte), () => A.pulse(A.$('pastGrenier')));
    A.bulle(pos.x, pos.y, 'Coupé. Pense à replanter !', 1800, 90);
  }
  function ouvrirReplanter(i) {
    const s = S(); let h = `<h2>Replanter</h2><p class="sous">Une souche attend. Planter un nouvel arbre coûte quelques pièces. Les arbres lents sont les plus précieux.</p>`;
    for (const id of ORDRE_ESSENCES) { const e = ESSENCES[id], ok = s.niv >= e.niv; h += `<div class="recette"><div class="sort"><span class="emo">🌳</span><span>${e.nom}<br><small>${A.reste(e.temps * 1000)} · ${e.qte} bois · ${e.note}</small></span></div><button class="bouton petit vert" data-e="${id}" ${ok && s.coins >= e.replant ? '' : 'disabled'}>${e.replant} <span class="pi"></span></button></div>`; }
    A.panneau(h); A.$('panneau').querySelectorAll('[data-e]').forEach(b => b.onclick = () => {
      const e = ESSENCES[b.dataset.e]; if (s.coins < e.replant) return; s.coins -= e.replant; s.foret[i] = { e: b.dataset.e, etat: 'pousse', t0: A.now() }; s.stats.coupes++; A.majHud(); A.fermerPanneau();
      const pos = posArbre(i), ec = A.ecran(pos.x, pos.y); A.son('bertel', 0.5, 1); A.FX('feuilles', { x: ec.x, y: ec.y, intensite: 0.5 }); A.flotte(pos.x, pos.y, 'Replanté', '#c8f0a0', 60);
    });
  }

  // ------------------------------------------------------------ foyers (les maisons du village)
  function genDemande(i) {
    const s = S(), n = A.now(), niv = s.niv; const pool = [{ t: 'eau', n: 1 + Math.floor(R(0, 3)) }, { t: 'bois', n: 1 + Math.floor(R(0, 3)) }];
    const dispo = itemsDispo(niv).filter(id => !['fabrique'].includes(ITEMS[id].kind) || ITEMS[id].prix < 120);
    for (let k = 0; k < 3 && dispo.length; k++) { const id = C(dispo); pool.push({ t: 'item', id, n: 1 + Math.floor(R(0, 2 + niv / 8)) }); }
    const d = C(pool); let val;
    if (d.t === 'eau') val = d.n * 10; else if (d.t === 'bois') val = d.n * 14; else val = ITEMS[d.id].prix * d.n;
    const fete = (s.apres && s.apres.fin > n) ? s.apres.bonus : 1;
    return Object.assign(d, { coins: Math.round((val * 1.5 + 6) * fete), xp: Math.max(3, Math.round(val / 4)), exp: n + 8 * 60000 });
  }
  const BOIS_ORDRE = ['boisfilao', 'boiseuca', 'boiscoul', 'boistamarin'];
  const nbBois = () => BOIS_ORDRE.reduce((a, k) => a + A.avoir(k), 0);
  function retirerBois(n) { for (const k of BOIS_ORDRE) { while (n > 0 && A.avoir(k) > 0) { A.retirer(k, 1); n--; } } }
  const lignesDemande = d => d.t === 'eau' ? `💧 ${d.n} seau${d.n > 1 ? 'x' : ''} d'eau` : d.t === 'bois' ? `🪵 ${d.n} morceau${d.n > 1 ? 'x' : ''} de bois` : `${d.n} ${cultureOuTexte(d.id)}`;
  const aLaDemande = d => d.t === 'eau' ? S().eau.seaux >= d.n : d.t === 'bois' ? nbBois() >= d.n : A.avoir(d.id) >= d.n;
  function toucherFoyer(i) {
    const s = S(), f = s.foyers[i], n = A.now(); if (!f.dem) { A.bulle(A.BAT['foyer' + i].x, A.BAT['foyer' + i].y, `<b>${FOYERS_NOMS[i]}</b><br>Tout va bien ici. Reviens tout à l'heure.`, 2000, 110); return; }
    const d = f.dem, ok = aLaDemande(d);
    let h = `<h2>${FOYERS_NOMS[i]}</h2><p class="sous">« Pourrais-tu nous apporter ${lignesDemande(d)} ? Mèrsi boukou ! »</p><div class="carte-j"><b>Récompense</b> : ${d.coins} <span class="pi"></span> · ★${d.xp} · réputation +1 · un petit cadeau du foyer<br><small>Ça expire dans ${A.reste(d.exp - n)}. Sans souci, une autre demande viendra.</small></div>`;
    h += `<div class="rangee"><button class="bouton vert" id="don" ${ok ? '' : 'disabled'}>${ok ? 'Donner' : 'Il te manque quelque chose'}</button></div>`;
    A.panneau(h); const b = A.$('don'); if (b) b.onclick = () => donnerFoyer(i);
  }
  function donnerFoyer(i) {
    const s = S(), f = s.foyers[i], d = f.dem; if (!d || !aLaDemande(d)) return;
    if (d.t === 'eau') { s.eau.seaux -= d.n; A.majPuces(); } else if (d.t === 'bois') retirerBois(d.n); else A.retirer(d.id, d.n);
    const b = A.BAT['foyer' + i], ec = A.ecran(b.x, b.y, 50); A.gagnerPieces(d.coins, ec); A.gagnerXP(d.xp); s.rep++; s.stats.foyers++; f.fait++; f.dem = null; f.prochain = A.now() + R(60, 120) * 1000;
    if (Math.random() < 0.3 && A.place(1)) { A.ajouter('letchi', 1); A.flotte(b.x, b.y, '+1 letchi 🎁', '#ffd0d8', 100); }
    A.son('parfait', 0.6, 1.1, 600, 1300); A.EV('bonne', { x: ec.x, y: ec.y, points: d.coins, couleur: '#f2b632' }); A.FX('etoiles', { x: ec.x, y: ec.y, intensite: 0.7 }); A.fermerPanneau(); A.toast(C(['Mèrsi boukou !', 'Zot lé jenti !', 'Bon travay !']), 1800);
  }

  // ------------------------------------------------------------ outils et domaine
  g.ouvrirDomaine = () => {
    const s = S(), n = A.now(), ch = chapitreDe(s.niv); jourNouveau(false);
    let h = `<h2>Ton domaine</h2><div class="carte-j"><b>${ch.nom}</b> · ${ch.an}<br><small>${ch.resume}</small><br><b>But :</b> ${ch.but}<br><small>Produits recherchés ce chapitre : ${ch.favori.filter(id => ITEMS[id]).map(id => ITEMS[id].nom.toLowerCase()).join(', ')}</small></div>`;
    for (const f of feteDuJour(new Date(n))) h += `<p class="astuce">${f.emo} <b>${f.nom}</b> : ${f.msg} ${ITEMS[f.item].nom} payé ${Math.round((f.bonus - 1) * 100)} % de plus à l'étal.</p>`;
    h += `<h3>Défi du jour</h3>` + defiHtml();
    h += `<p class="sous">Série : ${s.serie ? s.serie.n : 1} jour${s.serie && s.serie.n > 1 ? 's' : ''} de suite. Réputation : ${s.rep}.</p>`;
    h += `<h3>Objectifs</h3>`; for (const type of ['court', 'moyen', 'long']) h += `<p class="sous"><b>${{ court: 'Pour 3 minutes', moyen: 'Pour une session', long: 'Pour des semaines' }[type]}</b></p>` + OBJECTIFS.filter(o => o.type === type).map(objHtml).join('');
    h += `<h3>Camion du jour</h3>` + camionHtml();
    h += `<h3>Outils</h3>` + OUTILS.map((o, k) => `<div class="recette"><div class="sort"><span class="emo">${k === 0 ? '🔪' : k === 1 ? '⚔️' : '🪚'}</span><span>${o.nom}<br><small>${o.desc} ${o.foin} foin par coup.</small></span></div>${(s.outil || 0) >= k ? '<small>' + ((s.outil || 0) === k ? 'utilisé' : 'possédé') + '</small>' : `<button class="bouton petit or" data-o="${k}" ${s.niv < o.niv || s.coins < o.prix ? 'disabled' : ''}>${s.niv < o.niv ? 'Niv ' + o.niv : o.prix + ' <span class="pi"></span>'}</button>`}</div>`).join('');
    h += `<div class="rangee"><button class="bouton" id="bAlbum">📘 Album de pêche</button><button class="bouton" id="bMeteo">${METEOS[s.meteo.etat].emo} Météo</button><button class="bouton" id="bEau">💧 Eau</button></div>`;
    A.panneau(h); const pn = A.$('panneau');
    pn.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const o = OUTILS[+b.dataset.o]; if (s.coins < o.prix) return; s.coins -= o.prix; s.outil = +b.dataset.o; A.majHud(); A.son('niveau', 0.5, 1.2); g.ouvrirDomaine(); });
    pn.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { reclamer(b.dataset.r); g.ouvrirDomaine(); });
    const c = pn.querySelector('[data-cam]'); if (c) c.onclick = () => livrerCamion();
    A.$('bAlbum').onclick = g.ouvrirAlbum; A.$('bMeteo').onclick = g.ouvrirPrevisions; A.$('bEau').onclick = g.ouvrirEau;
  };
  const valeurStat = o => o.stat === 'album' ? Object.keys(S().album).length : (S().stats[o.stat] || 0);
  function objHtml(o) {
    const s = S(), v = valeurStat(o), fait = s.obj[o.id], pret = v >= o.n && !fait;
    return `<div class="recette"><div class="sort"><span class="emo">${fait ? '✅' : pret ? '🎁' : '🎯'}</span><span>${o.txt}<br><small>${Math.min(v, o.n)} / ${o.n} · ${o.coins} pièces, ★${o.xp}${o.letchis ? ' · letchis en cadeau' : ''}</small></span></div>${fait ? '' : `<button class="bouton petit ${pret ? 'vert' : ''}" data-r="${o.id}" ${pret ? '' : 'disabled'}>Réclamer</button>`}</div>`;
  }
  function reclamer(id) {
    const s = S(), o = OBJECTIFS.find(x => x.id === id); if (!o || s.obj[id] || valeurStat(o) < o.n) return;
    s.obj[id] = true; A.gagnerPieces(o.coins); A.gagnerXP(o.xp); if (o.letchis && A.place(3)) A.ajouter('letchi', 3);
    A.son('niveau', 0.6, 1.1); A.EV('victoire', { x: innerWidth / 2, y: innerHeight * 0.4 }); A.FX('confettis', { x: innerWidth / 2, y: innerHeight * 0.3, intensite: 0.6 });
  }
  function jourNouveau(silencieux) {
    const s = S(), j = jourTxt(new Date(A.now()));
    if (!s.serie) s.serie = { dernier: j, n: 1 };
    else if (s.serie.dernier !== j) { const hier = new Date(A.now() - 86400000); s.serie.n = s.serie.dernier === jourTxt(hier) ? s.serie.n + 1 : 1; s.serie.dernier = j;
      if (!silencieux) { const prime = Math.min(10, s.serie.n) * 10; A.gagnerPieces(prime); A.toast(`Bon retour ! ${s.serie.n} jour${s.serie.n > 1 ? 's' : ''} de suite. Petite prime : ${prime} pièces.`, 3600); } }
    if (!s.defi || s.defi.jour !== j) { const choix = [{ stat: 'recoltes', n: 15, txt: 'Récolter 15 fois' }, { stat: 'livrees', n: 4, txt: 'Livrer 4 commandes' }, { stat: 'fauche', n: 10, txt: 'Faucher 10 touffes d\'herbe' }, { stat: 'foyers', n: 3, txt: 'Aider 3 foyers' }, { stat: 'peches', n: 3, txt: 'Pêcher 3 poissons' }];
      const c = C(choix); s.defi = { jour: j, stat: c.stat, n: c.n, txt: c.txt, base: s.stats[c.stat] || 0, fait: false };
      const f = feteDuJour(new Date(A.now())); for (const ft of f) if (!s.fetesVues[ft.id + j]) { s.fetesVues[ft.id + j] = 1; if (!silencieux) setTimeout(() => A.toast(`${ft.emo} ${ft.nom} : ${ft.msg}`, 6000), 2500); }
      s.camion = null; }
    if (!s.camion && s.niv >= 3) { const pool = itemsDispo(s.niv).filter(id => ITEMS[id].prix >= 10); const lignes = []; while (lignes.length < 3 && pool.length) { const id = C(pool); if (!lignes.find(l => l.id === id)) lignes.push({ id, n: 2 + Math.floor(R(0, 3)) }); } let val = 0; for (const l of lignes) val += ITEMS[l.id].prix * l.n; s.camion = { lignes, coins: Math.round(val * 1.8), xp: Math.round(val / 3) }; }
  }
  function defiHtml() {
    const s = S(), d = s.defi, v = (s.stats[d.stat] || 0) - d.base;
    if (d.fait) return `<p>✅ ${d.txt} : réussi !</p>`;
    if (v >= d.n) { d.fait = true; A.gagnerPieces(60); A.gagnerXP(10); return `<p>🎉 ${d.txt} : réussi ! +60 pièces</p>`; }
    return `<div class="recette"><div class="sort"><span class="emo">☀️</span><span>${d.txt}<br><small>${v} / ${d.n} · 60 pièces à gagner</small></span></div></div>`;
  }
  function camionHtml() {
    const s = S(), c = s.camion; if (!c) return `<p class="sous">Le camion passe à partir du niveau 3.</p>`;
    const ok = c.lignes.every(l => A.avoir(l.id) >= l.n);
    return `<div class="recette"><div class="ent">${c.lignes.map(l => `<span class="chip ${A.avoir(l.id) >= l.n ? 'ok' : ''}"><img src="${A.D.icone(l.id, 30)}" alt=""><b>${Math.min(A.avoir(l.id), l.n)}/${l.n}</b></span>`).join('')}</div><span class="fleche">→</span><button class="bouton petit ${ok ? 'vert' : ''}" data-cam="1" ${ok ? '' : 'disabled'}>${c.coins} <span class="pi"></span></button></div><p class="sous">Le camion du marché repart ce soir. Une nouvelle commande l'attend demain.</p>`;
  }
  function livrerCamion() {
    const s = S(), c = s.camion; if (!c || !c.lignes.every(l => A.avoir(l.id) >= l.n)) return;
    for (const l of c.lignes) A.retirer(l.id, l.n); A.gagnerPieces(c.coins); A.gagnerXP(c.xp); s.camion = null; s.stats.livrees++; s.session.livrees++; A.majJournee(); A.son('parfait', 0.7, 1); A.EV('victoire', { x: innerWidth / 2, y: innerHeight * 0.4 }); A.fermerPanneau(); A.toast('Le camion est parti, bravo !');
  }
  g.bonusFete = id => { let b = 1; for (const f of feteDuJour(new Date(A.now()))) if (f.item === id) b = Math.max(b, f.bonus); return b; };

  // ------------------------------------------------------------ pêche
  g.ouvrirPeche = lieu => {
    const s = S(), L = LIEUX_PECHE[lieu]; if (s.niv < L.niv) { A.toast(`${L.nom} : niveau ${L.niv}`); return; }
    let h = `<h2>Pêche : ${L.nom}</h2><p class="sous">Choisis ton appât, lance la ligne, puis tire en gardant la tension dans la zone verte. ${lieu === 'riviere' ? 'La pluie fait descendre les bichiques.' : lieu === 'lagon' ? 'Certains poissons du lagon sont venimeux : on ne les touche pas.' : 'Au large, les gros poissons demandent de la patience.'}</p>`;
    const app = { vers: ['Vers', 'Gratuit'], pain: ['Pain', 'Gratuit'], crevette: ['Crevette', '1 camaron'], leurre: ['Leurre', '3 pièces'] };
    h += `<div class="rangee">` + L.appats.map((a, k) => `<button class="bouton ${k === 0 ? 'or' : ''}" data-ap="${a}">${app[a][0]}<br><small>${app[a][1]}</small></button>`).join('') + `</div><p class="astuce">${moisReel() >= 9 || moisReel() <= 2 ? '' : 'Les bichiques sont protégés en ce moment : si tu en attrapes, on les relâche.'}</p>`;
    A.panneau(h); A.$('panneau').querySelectorAll('[data-ap]').forEach(b => b.onclick = () => lancerLigne(lieu, b.dataset.ap));
  };
  function poidsPoisson(id, lieu, appat) {
    const p = POISSONS[id], s = S(); let w = { 1: 6, 2: 3, 3: 1 }[p.rare];
    if ((appat === 'crevette' || appat === 'leurre') && p.rare >= 2) w *= 2;
    const pluie = s.meteo.etat === 'pluie' || s.meteo.etat === 'orage', nuit = heureReelle() >= 19 || heureReelle() < 5;
    if (pluie && (id === 'bichique' || id === 'anguille')) w *= 2.5; if (nuit && (id === 'langouste' || id === 'zourit' || id === 'anguille')) w *= 2; if (!nuit && (id === 'listao' || id === 'coryphene')) w *= 1.5;
    if (s.meteo.etat === 'canicule' && p.lieu === 'lagon') w *= 0.8; return w;
  }
  function choisirPoisson(lieu, appat) {
    const ids = ORDRE_POISSONS.filter(id => POISSONS[id].lieu === lieu), ws = ids.map(id => poidsPoisson(id, lieu, appat)); let r = Math.random() * ws.reduce((a, b) => a + b, 0);
    for (let k = 0; k < ids.length; k++) { r -= ws[k]; if (r <= 0) return ids[k]; } return ids[0];
  }
  function lancerLigne(lieu, appat) {
    const s = S(); if (appat === 'crevette') { if (A.avoir('kamaron') < 1) { A.toast('Il te faut un camaron pour cet appât.'); return; } A.retirer('kamaron', 1); } if (appat === 'leurre') { if (s.coins < 3) { A.toast('Il faut 3 pièces.'); return; } s.coins -= 3; A.majHud(); }
    const id = choisirPoisson(lieu, appat), p = POISSONS[id];
    A.panneau(`<h2>La ligne est lancée</h2><p class="sous" id="attend">Patience… on regarde le flotteur.</p><div style="font-size:60px;text-align:center" id="flot">🎣</div>`); A.son('van', 0.4, 1.4, 400, 600);
    const delai = R(1200, 3600); let etat = 'attend', t0 = performance.now();
    clearInterval(A.tuyaux.panneau);
    A.tuyaux.panneau = setInterval(() => {
      if (etat === 'attend' && performance.now() - t0 > delai) { etat = 'mord'; commencerTension(lieu, appat, id); }
    }, 100);
    void p;
  }
  function commencerTension(lieu, appat, id) {
    clearInterval(A.tuyaux.panneau); const p = POISSONS[id], femelle = id === 'langouste' && Math.random() < 0.3;
    A.panneau(`<h2>Ça mord !</h2><p class="sous">Maintiens le bouton pour tirer. Relâche pour détendre. Garde le trait dans la zone verte.</p>
      <div style="position:relative;height:30px;border-radius:15px;background:#e4d6b8;margin:12px 0;overflow:hidden"><div style="position:absolute;left:30%;width:42%;top:0;bottom:0;background:#a8e078"></div><div id="curs" style="position:absolute;top:0;bottom:0;width:6px;background:#c8281e;left:10%"></div></div>
      <div class="jauge-gr"><i id="prog" style="width:0%"></i></div><div class="rangee"><button class="bouton vert" id="tire" style="touch-action:none;user-select:none">Tirer</button></div>`);
    let tension = 0.25, prog = 0.12, tire = false, hors = 0, dernier = performance.now(), fin = performance.now() + 18000, dir = 1, vit = 0.25 + p.force * 0.35;
    const b = A.$('tire'); const on = e => { tire = true; e.preventDefault(); }, off = () => { tire = false; };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    A.tuyaux.panneau = setInterval(() => {
      const nw = performance.now(), dt = Math.min(0.1, (nw - dernier) / 1000); dernier = nw;
      if (Math.random() < dt * (1.5 + p.force * 2)) dir = -dir; tension += (tire ? 0.55 : -0.45) * dt + dir * vit * dt * 0.9; tension = B(tension, 0, 1);
      const dedans = tension > 0.3 && tension < 0.72; prog += (dedans ? 0.16 * (1.2 - p.force * 0.5) : -0.11) * dt; prog = B(prog, 0, 1);
      hors = tension > 0.97 || tension < 0.03 ? hors + dt : 0;
      const cu = A.$('curs'), pr = A.$('prog'); if (!cu) { clearInterval(A.tuyaux.panneau); return; } cu.style.left = `calc(${tension * 100}% - 3px)`; pr.style.width = Math.round(prog * 100) + '%';
      if (prog >= 1) { clearInterval(A.tuyaux.panneau); resultatPeche(lieu, id, femelle); }
      else if (hors > 0.9 || nw > fin) { clearInterval(A.tuyaux.panneau); A.panneau(`<h2>Il s'est échappé…</h2><p class="sous">${hors > 0.9 ? (tension > 0.5 ? 'La ligne était trop tendue.' : 'La ligne était trop lâche.') : 'Le poisson a gagné cette fois.'} Ce n'est pas grave, on réessaie quand tu veux.</p><div class="rangee"><button class="bouton vert" id="encore">Relancer</button></div>`); A.$('encore').onclick = () => g.ouvrirPeche(lieu); }
    }, 50);
  }
  function resultatPeche(lieu, id, femelle) {
    const s = S(), p = POISSONS[id], mois = moisReel(); let relache = null;
    if (p.protege) relache = 'Espèce protégée : on la relâche toujours.'; else if (p.venimeux) relache = 'Venimeux ! On ne le touche pas, on le relâche.';
    else if (femelle) relache = 'Une femelle avec des œufs : on la remet à l\'eau pour qu\'elle se reproduise.'; else if (p.mois && !p.mois.includes(mois)) relache = 'La pêche de cette espèce est fermée en ce moment : on la relâche.';
    const nouveau = !s.album[id]; s.album[id] = (s.album[id] || 0) + 1; s.stats.album = Object.keys(s.album).length;
    let h = `<h2>${p.nom}</h2><p class="sous"><i>${p.sci}</i></p>`, qte = id === 'bichique' ? p.limite : id === 'kamaronri' ? 1 + Math.floor(R(0, 2)) : 1;
    if (relache) { A.gagnerXP(3); h += `<p>🌊 ${relache}</p><p class="astuce">${p.note}</p>`; A.son('tink', 0.5, 1.2); }
    else { const item = POISSON_ITEM[id]; if (!A.place(qte)) { h += `<p>Le grenier est plein. Le poisson repart à l'eau.</p>`; } else { A.ajouter(item, qte); A.gagnerXP(Math.max(2, Math.round(ITEMS[item].prix * qte / 5))); s.stats.peches++; h += `<p>🎉 Tu gardes ${qte} × ${ITEMS[item].nom.toLowerCase()} !</p><p class="astuce">${p.note}</p>`; A.son('parfait', 0.6, 1.2); A.EV('bonne', { x: innerWidth / 2, y: innerHeight / 2, points: qte, couleur: '#7ad0e8' }); A.FX('etincelles', { x: innerWidth / 2, y: innerHeight / 2, intensite: 0.8 }); } }
    if (nouveau) h += `<p>📘 Nouvelle page dans ton album !</p>`;
    h += `<div class="rangee"><button class="bouton vert" id="encore">Pêcher encore</button><button class="bouton" id="album">Album</button></div>`; A.panneau(h); A.$('encore').onclick = () => g.ouvrirPeche(lieu); A.$('album').onclick = g.ouvrirAlbum;
  }
  g.ouvrirAlbum = () => {
    const s = S(); const nb = Object.keys(s.album).length; let h = `<h2>Album de pêche</h2><p class="sous">${nb} page${nb > 1 ? 's' : ''} sur ${ORDRE_POISSONS.length}</p>`;
    for (const lieu of ['riviere', 'lagon', 'large']) { h += `<h3>${LIEUX_PECHE[lieu].nom}</h3>`; for (const id of ORDRE_POISSONS.filter(k => POISSONS[k].lieu === lieu)) { const p = POISSONS[id], vu = s.album[id];
      h += `<div class="recette"><div class="sort"><span class="emo" style="${vu ? '' : 'filter:grayscale(1) opacity(.4)'}">${p.venimeux ? '⚠️' : p.protege ? '🛡️' : '🐟'}</span><span>${vu ? p.nom : '???'}<br><small>${vu ? 'Vu ' + vu + ' fois · ' + p.note : 'Pas encore rencontré'}</small></span></div></div>`; } }
    A.panneau(h);
  };

  // ------------------------------------------------------------ enclos : soins, construction, agrandissement
  g.enclosEtat = (id, e) => {
    const d = ENCLOS[id], s = S();
    if (d.construction && !e.bati) { ouvrirConstruction(id); return true; }
    if (e.casse) { ouvrirReparation(id); return true; }
    if (e.malade) { ouvrirSoin(id); return true; } return false;
  };
  function ouvrirConstruction(id) {
    const s = S(), d = ENCLOS[id], c = d.construction; const ok = A.avoir('planche') >= c.planches && s.coins >= c.coins;
    A.panneau(`<h2>${d.nom}</h2><p class="sous">Un enclos en bois est à construire avant d'accueillir les bêtes.</p><div class="recette"><div class="ent"><span class="chip ${A.avoir('planche') >= c.planches ? 'ok' : ''}"><img src="${A.D.icone('planche', 30)}" alt=""><b>${A.avoir('planche')}/${c.planches}</b></span><span class="chip ${s.coins >= c.coins ? 'ok' : ''}"><b>${c.coins} pièces</b></span></div><span class="fleche">→</span><button class="bouton petit vert" id="bati" ${ok ? '' : 'disabled'}>Construire</button></div><p class="astuce">Les planches se fabriquent à la scierie, dans la forêt des Hauts.</p>`);
    const b = A.$('bati'); if (b) b.onclick = () => { A.retirer('planche', c.planches); s.coins -= c.coins; s.enclos[id].bati = true; A.majHud(); A.son('niveau', 0.6, 1.1); A.fermerPanneau(); A.EV('victoire', { x: innerWidth / 2, y: innerHeight * 0.4 }); };
  }
  function ouvrirReparation(id) {
    const s = S(), d = ENCLOS[id], ok = A.avoir('planche') >= 1 || s.coins >= 50;
    A.panneau(`<h2>${d.nom} abîmé</h2><p class="sous">Le cyclone a abîmé le toit. Rien n'est perdu, on répare ensemble.</p><div class="rangee"><button class="bouton vert" id="rep1" ${A.avoir('planche') >= 1 ? '' : 'disabled'}>Réparer avec 1 planche</button><button class="bouton or" id="rep2" ${s.coins >= 50 ? '' : 'disabled'}>Réparer : 50 <span class="pi"></span></button></div>`);
    const fin = () => { s.enclos[id].casse = false; A.gagnerXP(4); A.son('niveau', 0.5, 1.1); A.fermerPanneau(); A.toast('Réparé ! Merci pour ton courage. +prime de solidarité', 2200); A.gagnerPieces(15); };
    A.$('rep1').onclick = () => { A.retirer('planche', 1); fin(); }; A.$('rep2').onclick = () => { s.coins -= 50; A.majHud(); fin(); }; void ok;
  }
  function ouvrirSoin(id) {
    const s = S(), d = ENCLOS[id];
    A.panneau(`<h2>Les ${d.bete}s ne vont pas bien</h2><p class="sous">Ils n'ont pas été soignés à temps. Un peu de foin frais et une petite visite, et ça ira mieux.</p><div class="rangee"><button class="bouton vert" id="soin" ${A.avoir('foin') >= 1 && s.coins >= 15 ? '' : 'disabled'}>Soigner : 1 foin et 15 pièces</button></div>`);
    const b = A.$('soin'); if (b) b.onclick = () => { A.retirer('foin', 1); s.coins -= 15; A.majHud(); s.enclos[id].malade = false; s.enclos[id].bonheur = 0.6; A.son('parfait', 0.5, 1.2); A.fermerPanneau(); };
  }
  g.agrandirEnclos = id => {
    const s = S(), e = s.enclos[id], d = ENCLOS[id]; if ((e.extra || 0) >= 2) { A.toast('Cet enclos est déjà au maximum.'); return; } const prix = 120 + (e.extra || 0) * 120;
    A.panneau(`<h2>Agrandir ${d.nom}</h2><p class="sous">Une bête de plus : plus de produits. Capacité actuelle : ${nbB(id)}.</p><div class="rangee"><button class="bouton or" id="agr" ${s.coins >= prix && A.avoir('planche') >= 1 ? '' : 'disabled'}>${prix} <span class="pi"></span> + 1 planche</button></div>`);
    const b = A.$('agr'); if (b) b.onclick = () => { A.retirer('planche', 1); s.coins -= prix; e.extra = (e.extra || 0) + 1; A.majHud(); A.son('niveau', 0.5, 1.2); A.fermerPanneau(); A.initBetes(); };
  };
  const nbB = id => A.nbBetes(id, S().niv) + (S().enclos[id].extra || 0);
  g.nbBetes = nbB;
  g.bonheurProduit = id => (S().enclos[id].bonheur || 0) > 0.75 ? 1 : 0;
  g.collecte = (id, n) => { const s = S(), e = s.enclos[id]; e.bonheur = Math.min(1, (e.bonheur || 0.5) + 0.1); if (Math.random() < 0.6 && A.place(1)) { A.ajouter('fumier', 1); A.flotte(A.BAT[id].x + 40, A.BAT[id].y, '+1 fumier', '#e8d0a0', 40); } void n; };

  // ------------------------------------------------------------ ateliers
  g.dureeRecette = (id, r) => { let t = r.temps; if (id === 'usine') t *= campagneSucriere(new Date(A.now())) ? 0.8 : 1.3; return t; };
  g.peutLancer = (id, r) => {
    if (id !== 'usine') return true; const a = S().ateliers.usine, need = r.bagasse || 0; if ((a.bag || 0) + 2 * (A.avoir('boisfilao') + A.avoir('boiseuca')) >= need) return true;
    A.toast('L\'usine manque d\'énergie : il faut de la bagasse (elle vient de la canne broyée) ou du bois de filao ou d\'eucalyptus.', 3600); return false;
  };
  g.lancee = (id, r) => { if (id !== 'usine') return; const a = S().ateliers.usine; let need = r.bagasse || 0; const dep = Math.min(a.bag || 0, need); a.bag = (a.bag || 0) - dep; need -= dep; while (need > 0) { const k = A.avoir('boisfilao') > 0 ? 'boisfilao' : 'boiseuca'; if (A.avoir(k) < 1) break; A.retirer(k, 1); need -= 2; } };
  g.finRecette = (id, r) => { if (id === 'usine') { const a = S().ateliers.usine; a.bag = (a.bag || 0) + (r.ent.kann || 1); } };
  g.apresCollecte = it => { if (ITEMS[it] && ITEMS[it].kind === 'meuble') S().stats.meubles++; };
  g.noteAtelier = id => {
    let h = ''; if (id === 'usine') { const a = S().ateliers.usine; h += `<p class="astuce">🔥 Bagasse en réserve : ${a.bag || 0}. La canne broyée donne la bagasse, qui chauffe l'usine. ${campagneSucriere(new Date(A.now())) ? 'La campagne sucrière bat son plein (juin à décembre) : l\'usine va plus vite.' : 'Hors campagne sucrière (juin à décembre), l\'usine tourne plus lentement.'}</p>`; }
    if (id === 'distillerie') h += `<p class="astuce">Le géranium se distille avec un alambic, au champ : il faut environ 300 kg de plante pour 1 kg d'huile essentielle.</p>`;
    if (id === 'torrefaction') h += `<p class="astuce">Le café Bourbon pointu est cueilli à la main, séché, décortiqué puis torréfié.</p>`;
    return h;
  };
  g.etapesRecette = r => r.etapes ? `<small>${r.etapes.join(' · ')}</small>` : (r.note ? `<small>${r.note}</small>` : '');

  // ------------------------------------------------------------ tick général
  let derSec = 0;
  g.tick = dt => {
    const s = S(), n = A.now(); recharge(dt);
    derSec += dt; if (derSec < 1) return; const pas = derSec; derSec = 0;
    for (let i = 0; i < s.parcelles.length; i++) {
      const p = s.parcelles[i];
      if (!p.c) { if (!p.zerbaz && i < nbParcelles(s.niv)) { const delai = ZERBAZ_DELAI * 1000 * (p.paille && p.paille > n ? 3 : 1); if (n - (p.vide || n) > delai) { p.zerbaz = true; } } continue; }
      const cu = CULTURES[p.c], gr = A.prog(p);
      if (gr < 1) {
        if (p.mal) p.t0 += pas * 1000;
        else {
          const protege = s.eau.irrig || (p.paille && p.paille > n) || (p.arrose && n - p.arrose < 120000);
          if ((s.meteo.etat === 'canicule' || s.meteo.etat === 'secheresse') && !protege && (cu.eau || 1) >= 2) p.t0 += pas * 400;
          if (s.mode !== 'trankil' && cu.mal && !p.mal && Math.random() < pas * cu.mal / cu.temps * (s.meteo.etat === 'pluie' ? 2 : 1) * (p.paille && p.paille > n ? 0.3 : 1)) { p.mal = n; A.toast(`${cu.maladie ? cu.maladie.charAt(0).toUpperCase() + cu.maladie.slice(1) : 'Une maladie'} touche une parcelle de ${ITEMS[p.c].nom.toLowerCase()}. Touche-la pour la soigner.`, 3600); }
        }
      } else if (!p.fane && n - (p.t0 + cu.temps * 1000) > FANE_DELAI * 1000) p.fane = true;
    }
    for (const id of Object.keys(ENCLOS)) { const e = s.enclos[id], d = ENCLOS[id]; if (d.niv > s.niv || e.bati === false) continue;
      if (s.mode !== 'trankil' && e.etat === 'pret' && !e.malade && n - (e.t0 + d.temps * 1000) > 8 * 60000) e.malade = true;
      if (s.mode !== 'trankil') e.bonheur = B((e.bonheur == null ? 0.5 : e.bonheur) + (e.etat === 'pret' ? -0.0006 : -0.0002) * pas, 0, 1); }
    for (let i = 0; i < NB_FOYERS; i++) { const f = s.foyers[i]; if (s.niv < ZONES.bas.niv) continue; if (f.dem && n > f.dem.exp) { f.dem = null; f.prochain = n + R(30, 60) * 1000; } if (!f.dem && n >= f.prochain) { f.dem = genDemande(i); } }
    if (s.apres && n > s.apres.fin) s.apres = null;
    A.majPuces();
  };

  // ------------------------------------------------------------ dessin
  g.init = () => { initHerbes(); };
  g.objets = (ajout, t) => {
    const s = S(), ctx = A.ctx();
    for (const h of herbes) ajout(h.x, h.y, () => A.D.dessinerHerbe(ctx, h.x, h.y, hauteur(h), t, 1.1));
    for (let i = 0; i < s.foret.length; i++) { const a = s.foret[i], pos = posArbre(i); ajout(pos.x, pos.y, () => {
      if (s.niv < ZONES.foret.niv) ctx.globalAlpha = 0.6;
      if (a.etat === 'souche') A.D.dessinerArbre(ctx, 'souche', pos.x, pos.y, 1, t);
      else { const gr = grandeur(a); if (gr < 0.3) A.D.dessinerArbre(ctx, 'pousse', pos.x, pos.y, 1.2, t); else A.D.dessinerArbre(ctx, a.e, pos.x, pos.y, 0.55 + 0.45 * gr, t); if (gr >= 1) { ctx.fillStyle = `rgba(255,230,120,${0.5 + 0.3 * Math.sin(t * 4 + i)})`; ctx.beginPath(); ctx.arc(pos.x + 30, pos.y - 90, 4 + Math.sin(t * 5 + i), 0, 7); ctx.fill(); } }
      ctx.globalAlpha = 1; }); }
    for (const [P, l] of [[RIVIERE, 62], [RAVINE, 24]]) for (let k = 0; k < 4; k++) { const n = P.length / 4, d = P.slice(Math.floor(k * n), Math.floor((k + 1) * n) + 1), m = d[d.length >> 1]; ajout(m[0], m[1], () => { ctx.save(); A.sol(); courant(ctx, d, l, t, A.bruit, k); ctx.restore(); }, -1e9); }
    for (const id of ['puits', 'citerne', 'ravine', 'riviere', 'pecheriv', 'pechelagon', 'foretpanneau']) { const b = A.BAT[id]; ajout(b.x, b.y, () => { const lock = s.niv < nivBatPlus(id); if (lock) ctx.globalAlpha = 0.55;
      A.D.dessinerPoint(ctx, id === 'pechelagon' || id === 'pecheriv' ? 'pecheur' : id, b.x, b.y, t, id === 'citerne' ? s.eau.citerne.n / EAU.points.citerne.cuve : 1); ctx.globalAlpha = 1; if (lock) A.etiquette(b.x, b.y, 'Niv ' + nivBatPlus(id), 50); }); }
    for (let i = 0; i < NB_FOYERS; i++) { const b = A.BAT['foyer' + i]; ajout(b.x, b.y, () => A.D.dessinerBatiment(ctx, 'foyer', b.x, b.y, t)); }
    s.decor.forEach((id, k) => { const x = 1330 + k * 42, y = 915; ajout(x, y, () => { const im = A.imgIcone(id); if (im.complete && im.naturalWidth) ctx.drawImage(im, x - 18, y - 42, 36, 36); }); });
  };
  g.voiles = t => {
    const s = S(), ctx = A.ctx();
    for (const id of ORDRE_ZONES) { const z = ZONES[id]; if (s.niv >= z.niv) continue; const [x0, y0, x1, y1] = z.rect; if (x1 < A.vue.x0 || x0 > A.vue.x1 || y1 < A.vue.y0 || y0 > A.vue.y1) continue;
      ctx.fillStyle = 'rgba(214,228,236,.58)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      for (let k = 0; k < 14; k++) { const cx = x0 + ((A.bruit(k * 2.3 + x0) + t * 0.004 * (1 + k % 3)) % 1) * (x1 - x0), cy = y0 + A.bruit(k * 4.1 + y0) * (y1 - y0); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(cx, cy, A.ISO ? 80 : 160, A.ISO ? 64 : 56, 0, 0, 7); ctx.fill(); }
      const lx = B((A.vue.x0 + A.vue.x1) / 2, x0 + 120, x1 - 120), ly = B((A.vue.y0 + A.vue.y1) / 2, y0 + 60, y1 - 60); A.etiquette(lx, ly, `${z.emo} ${z.nom} · niveau ${z.niv}`); }
  };
  g.overlay = () => {
    const s = S(), ctx = A.ctx(), W = A.W(), H = A.H(); ctx.setTransform(A.DPR(), 0, 0, A.DPR(), 0, 0);
    const e = s.meteo.etat; if (e === 'canicule') { ctx.fillStyle = 'rgba(255,170,40,.16)'; ctx.fillRect(0, 0, W, H); } else if (e === 'secheresse') { ctx.fillStyle = 'rgba(210,170,90,.14)'; ctx.fillRect(0, 0, W, H); }
    if (s.cyc && (s.cyc.phase === 'rouge' || s.cyc.phase === 'passage')) { ctx.fillStyle = s.cyc.phase === 'passage' ? 'rgba(30,40,70,.45)' : 'rgba(60,60,90,.28)'; ctx.fillRect(0, 0, W, H); }
    const ch = chapitreDe(s.niv); if (ch.teinte) { ctx.fillStyle = ch.teinte; ctx.fillRect(0, 0, W, H); }
  };
  g.dessinerFond = c => {
    const MW = A.MW, MH = A.MH;
    // teintes des zones
    const tint = (z, col) => { const [x0, y0, x1, y1] = ZONES[z].rect; c.fillStyle = col; for (let k = 0; k < 9; k++) { const m = 70 - k * 8; c.globalAlpha = 0.14; c.beginPath(); c.roundRect(x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m, 90 + m); c.fill(); } c.globalAlpha = 1; };
    tint('hauts', 'rgba(70,130,100,.22)'); tint('foret', 'rgba(20,90,50,.30)'); tint('littoral', 'rgba(240,215,150,.20)'); tint('riviere', 'rgba(90,160,110,.16)');
    // sous-bois de la forêt
    for (let i = 0; i < 70; i++) { const x = FORET_ZONE[0] - 80 + A.bruit(i * 3.3) * (FORET_ZONE[2] - FORET_ZONE[0] + 160), y = ZONES.foret.rect[1] + 20 + A.bruit(i * 5.1) * 560; c.fillStyle = 'rgba(20,80,40,.22)'; c.beginPath(); c.ellipse(x, y, 30 + A.bruit(i) * 40, 14 + A.bruit(i + 1) * 16, 0, 0, 7); c.fill(); }
    // routes supplémentaires
    const route = (pts, l) => { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [col, w] of [['#b88e58', l + 8], ['#d8b078', l]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } };
    route([[1240, 1360], [430, 1360]], 26); route([[1240, 1360], [1700, 1360]], 26); route([[1240, 1480], [620, 1480], [620, 1660]], 28); route([[620, 1480], [900, 1480], [900, 2200]], 28);
    route([[1240, 1590], [1360, 1640]], 22); route([[1240, 2110], [1580, 2110]], 28); route([[1240, 2110], [1240, 2200], [1500, 2200]], 24); route([[1000, 1250], [780, 1250], [780, 1400]], 24);
    // rivière : lit de galets plus large que l'eau, eau profonde au milieu
    coursDeau(c, RIVIERE, 62, A.bruit);
    c.fillStyle = '#a8743a'; c.fillRect(3190, 380, 150, 54); c.strokeStyle = '#5a3418'; c.lineWidth = 2.4; c.strokeRect(3190, 380, 150, 54); for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(3190 + i * 19, 380); c.lineTo(3190 + i * 19, 434); c.strokeStyle = 'rgba(60,30,8,.4)'; c.lineWidth = 1.4; c.stroke(); }
    // ravine dans les Hauts : un sillon sombre
    coursDeau(c, RAVINE, 24, A.bruit);
    // plage du littoral
    c.fillStyle = 'rgba(240,222,170,.4)'; c.beginPath(); c.moveTo(2110, 1450); c.lineTo(2170, 1570); c.lineTo(2290, 1680); c.lineTo(2450, 1760); c.lineTo(2500, 1900); c.lineTo(2400, 2100); c.lineTo(2300, 2300); c.lineTo(2200, 2600); c.lineTo(2090, 2600); c.lineTo(2090, 1450); c.fill(); void MW; void MH;
  };
  g.bulles = t => {
    const s = S(), ctx = A.ctx();
    for (let i = 0; i < NB_FOYERS; i++) { const f = s.foyers[i], b = A.BAT['foyer' + i]; if (!f.dem || !A.dansVue(b.x, b.y)) continue; A.bullePastille(b.x, b.y, f.dem.t === 'eau' ? 'eau' : f.dem.t === 'bois' ? 'bois' : f.dem.id, t, aLaDemande(f.dem) ? '#d8f4c0' : '#fff6c8', 112); }
    for (let i = 0; i < s.foret.length; i++) { const a = s.foret[i], pos = posArbre(i); if (a.etat === 'pousse' && grandeur(a) >= 1 && A.dansVue(pos.x, pos.y) && s.niv >= ZONES.foret.niv) A.bullePastille(pos.x, pos.y, ESSENCES[a.e].bois, t, '#fff6c8', 160); }
    if (s.eau.seaux === 0 && A.dansVue(A.BAT.puits.x, A.BAT.puits.y)) A.bullePastille(A.BAT.puits.x, A.BAT.puits.y, 'eau', t, '#ffd8d0', 110);
    void ctx;
  };
  g.cibles = () => {
    const s = S(), l = [];
    for (let i = 0; i < s.foret.length; i++) { const a = s.foret[i]; if (s.niv >= ZONES.foret.niv && a.etat === 'pousse' && grandeur(a) >= 1) { const p = posArbre(i); l.push({ x: p.x, y: p.y, type: 'bois' }); } }
    for (let i = 0; i < NB_FOYERS; i++) { const f = s.foyers[i]; if (f.dem && aLaDemande(f.dem)) { const b = A.BAT['foyer' + i]; l.push({ x: b.x, y: b.y, type: 'foyer' }); } }
    if (s.cyc) { const b = A.BAT.puits; l.push({ x: b.x, y: b.y, type: 'alerte' }); }
    return l;
  };
  g.miniVoiles = (mc, k) => { const s = S(); for (const id of ORDRE_ZONES) { const z = ZONES[id]; if (s.niv >= z.niv) continue; const [x0, y0, x1, y1] = z.rect; mc.fillStyle = 'rgba(220,232,240,.62)'; mc.fillRect(x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k); } };

  // ------------------------------------------------------------ toucher
  g.cibleSous = p => {
    const s = S();
    for (let i = 0; i < s.foret.length; i++) { const b = posArbre(i), l = A.loc(p, b.x, b.y); if (Math.abs(l.x - b.x) < 56 && l.y > b.y - 150 && l.y < b.y + 12) return { type: 'sg', k: 'arbre', i }; }
    for (const h of herbes) { const l = A.loc(p, h.x, h.y); if (Math.abs(l.x - h.x) < 34 && l.y > h.y - 40 && l.y < h.y + 12) return { type: 'sg', k: 'herbe', h }; }
    return null;
  };
  g.posArbre = i => posArbre(i); g.peutDonner = i => { const f = S().foyers[i]; return !!(f && f.dem && aLaDemande(f.dem)); }; g.donner = i => donnerFoyer(i);
  g.activer = c => { if (c.k === 'arbre') toucherArbre(c.i); else if (c.k === 'herbe') couperHerbe(c.h); };
  g.activerBat = id => {
    const s = S(); if (s.niv < nivBatPlus(id)) { A.toast(`${(ZONES[zoneDe(A.BAT[id].x, A.BAT[id].y)] || ZONES.bas).nom} : niveau ${nivBatPlus(id)}`); return; }
    if (id === 'puits' || id === 'citerne') { if (id === 'puits' && s.cyc) { g.ouvrirProtection(); return; } puiser(id); if (s.eau.seaux >= 0 && (s.niv >= 4 || id === 'puits')) { /* panneau seulement au deuxième toucher */ } }
    else if (id === 'ravine' || id === 'riviere') puiser(id);
    else if (id === 'pecheriv') g.ouvrirPeche('riviere'); else if (id === 'pechelagon') g.ouvrirPeche('lagon');
    else if (id === 'foretpanneau') A.bulle(A.BAT[id].x, A.BAT[id].y, '<b>La forêt des Hauts</b><br>Coupe un arbre mûr, puis replante.<br><small>Tamarin des Hauts, bois de couleur, filao, eucalyptus.</small>', 3200, 90);
    else if (id.startsWith('foyer')) toucherFoyer(+id.slice(5));
  };
  g.pecherAuLarge = () => g.ouvrirPeche('large');
  return g;
}
