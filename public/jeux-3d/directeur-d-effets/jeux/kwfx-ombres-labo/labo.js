import { creerKour } from './kour.js';
/* Labo « Soleil et ombres de l'île » : la page se sert de KwFX_OMBRES_ILE (calcul et relief) et de kour.js (la cour, la varangue, le manguier). */
const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), K = KwFX_OMBRES_ILE, DL = KW_LIEUX_OMBRES;
const E = { sc: null, vue: 'cirque', lieu: 'cilaos', date: '6-21', heure: 16.2, vit: 0, facade: 0, point: null, heures: false, noms: true, qualite: Q.get('qualite') || 'auto', images: 0, pause: false, erreur: null, glisse: false, pret: false };
const SC = {
  lever:    { date: '9-22',  heure: 6.52,  vue: 'mer',      lieu: 'piton-neiges', dit: 'À l\'équinoxe, le soleil se lève plein est : l\'ombre du Piton des Neiges se pose sur le rempart du Maïdo.' },
  cilaos:   { date: '6-21',  heure: 16.35, vue: 'cirque',   lieu: 'cilaos',       dit: 'En juin, le rempart du couchant cache le soleil : l\'ombre monte sur Cilaos avant le soir.' },
  zenith:   { date: '11-27', heure: 12.09, vue: 'kour',     lieu: 'saint-gilles', dit: 'Deux jours par an, le soleil passe au-dessus des têtes : à midi le bâton n\'a plus d\'ombre.' },
  varangue: { date: '12-22', heure: 10.05,  vue: 'varangue', lieu: 'saint-pierre', facade: 90, dit: 'Le soleil du matin entre sous la varangue tournée vers l\'est, avec le dessin des lambrequins.' },
  mangue:   { date: '1-15',  heure: 11.2,  vue: 'arbre',    lieu: 'saint-denis',  dit: 'Sous les feuilles, chaque petit trou dessine au sol une image ronde du soleil.' },
  derniere: { date: '6-21',  heure: 17.2,  vue: 'cirque',   lieu: 'la-nouvelle',  dit: 'Mafate est déjà dans l\'ombre : seuls les hauts des remparts gardent le soleil.' },
  heures:   { date: '6-21',  heure: 12.3,  vue: 'ile',      lieu: 'grand-bassin', heures: true, dit: 'En juin, le fond des cirques reçoit beaucoup moins de soleil que la côte.' },
  journee:  { date: '6-21',  heure: 6.6,   vue: 'cirque',   lieu: 'cilaos',       vit: 900, dit: 'Une journée de juin à Cilaos : le soleil passe au nord, l\'ombre des remparts tourne.' }
};
const JOURS = { '6-21': '21 juin', '9-22': '22 septembre', '11-27': '27 novembre', '12-22': '22 décembre', '1-15': '15 janvier', '3-20': '20 mars' };
const RELIEF = '../carte-3d-reunion/h.png', TEX = '../kwfx-meteo-labo/', TAILLE_CIRQUE = 512;
let T3, r3, sc, cam, ctrl, ctrlK = null, CIEL = null, R = null, V = null, F = null, RL = null, KO = null, der = 0, soleil = null, jour = null, tInfos = 0, sale = true, calme = 0, lampes = [];
const nb = (v, d) => v.toFixed(d || 0).replace('.', ','), milles = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ' ');
const hTexte = h => { let m = Math.round((h % 1) * 60), a = Math.floor(h); if (m === 60) { m = 0; a++; } return a + ' h ' + String(m).padStart(2, '0'); }, duree = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
const ROSE = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'], rose = d => { const n = ROSE[Math.round((((d % 360) + 360) % 360) / 45) % 8]; return (/^[eo]/.test(n) ? 'à l\'' : 'au ') + n; };
const L = id => K.lieu(DL, id || E.lieu), kour = () => E.vue === 'kour' || E.vue === 'varangue' || E.vue === 'arbre';
function dire(t) { const b = $('bandeau'); if (!t) { b.classList.remove('vu'); return; } b.textContent = t; b.classList.add('vu'); clearTimeout(dire.t); dire.t = setTimeout(() => b.classList.remove('vu'), 7500); }
function qualite() { if (E.qualite !== 'auto') return +E.qualite; const c = (window.KwFX_NETTETE ? KwFX_NETTETE.coeurs() : navigator.hardwareConcurrency || 4), p = Math.min(innerWidth, innerHeight); return c <= 2 ? 0 : (c <= 4 || p < 500 ? 1 : 2); }
function quel() { let [m, j] = E.date.split('-').map(Number); if (!m) { const d = new Date(Date.now() + 4 * 36e5); m = d.getUTCMonth() + 1; j = d.getUTCDate(); } return { annee: 2026, mois: m, jour: j }; }
/* part du soleil reçue en un lieu : sa ligne des montagnes, la même que pour le premier et le dernier rayon */
const part = (l, s) => { const c = Math.min(1, Math.max(0, (s.elevation - K.masque(l, s.azimut) + K.RAYON_SOLEIL) / (2 * K.RAYON_SOLEIL))); return c * c * (3 - 2 * c); };
const nomJour = () => JOURS[E.date] || 'aujourd\'hui';

/* ---- la lumière, la même pour le relief et pour la kour ---- */
function calculerSoleil() { const l = L(); soleil = K.soleil(Object.assign(quel(), { heure: E.heure, lat: l.lat, lon: l.lon })); return soleil; }
function borner() { if (!jour) return; const a = Math.max(5, jour.lever - 0.35), b = Math.min(19.5, jour.coucher + 0.45); $('heure').min = a.toFixed(2); $('heure').max = b.toFixed(2); }
function lumiere() {
  const s = calculerSoleil(); if (!V) return; V.soleil(s); const e = s.elevation, G = s.lumiere.sol;
  /* le photographe : quand la lumière baisse, il ouvre. Le ciel de l'image a déjà sa propre lumière, seul le relief est concerné. */
  const ouvre = Math.min(14, Math.pow(118 / Math.max(2.2, G), 0.8));
  V.regler({ gain: (R ? 3.9 : 1) * ouvre }); const d = s.direction; if (R) R.regler({ soleil: { direction: [d[0], Math.max(d[1], 0.02), d[2]] }, nuages: 0, exposition: 0.25 }); else r3.toneMappingExposure = 0.75;
}
/* ---- les points de vue du relief : [cible x, y, altitude], [œil x, y, altitude], en points de la grille de l'île et en mètres ---- */
const VUES = { ile: [[270, 258, 0], [420, 690, 30000]], ciel: [[272, 256, 0], [272.5, 270, 92000]], mer: [[196, 222, 1500], [292, 262, 5300]] };
/* d'où regarder un lieu : assez haut pour voir le fond, du côté où l'ombre se lit */
const OEIL = { cilaos: [40, 78, 4300], 'ilet-a-cordes': [60, 60, 4000], 'bras-sec': [-20, 84, 4300], marla: [40, -84, 4300], 'la-nouvelle': [62, -66, 4300], 'roche-plate': [84, -20, 4100], 'grand-place': [66, -50, 3300], aurere: [52, -62, 3300], 'hell-bourg': [54, -80, 3700], salazie: [70, -44, 3000], 'grand-ilet': [66, -56, 3600], 'grand-bassin': [-54, 58, 3400], maido: [-70, 16, 3900], bellecombe: [-60, 50, 5200], 'piton-neiges': [30, 92, 5200] };
function vue(n) {
  if (n === 'kour' || n === 'varangue' || n === 'arbre') { E.vue = n; presseVues(); basculer(true); sale = true; infos(true); return; }
  E.vue = n in VUES || n === 'cirque' ? n : 'ile'; presseVues(); if (!V) return; basculer(false); const l = L();
  if (E.vue === 'cirque') { if (!V.cirque || dehors(l)) { V.plonger(K.decouper(F, RL, l.x, l.y, TAILLE_CIRQUE)); if (E.heures) V.heures(quel()); } } else if (V.cirque) { V.plonger(null); if (E.heures) V.heures(quel()); }
  V.regler({ carte: E.heures }); let v = VUES[E.vue]; if (E.vue === 'cirque') { const o = OEIL[l.id] || [50, 62, 2600 + l.alt]; v = [[l.x, l.y, l.alt], [l.x + o[0], l.y + o[1], o[2]]]; }
  const c = V.monde(...v[0]), o = V.monde(...v[1]), k = E.vue !== 'cirque' && cam.aspect < 1.25 ? Math.pow(1.25 / cam.aspect, 0.85) : 1; o.sub(c).multiplyScalar(k).add(c); ctrl.target.copy(c); cam.position.copy(o); ctrl.update(); V.poser(); sale = true; infos(true);
}
/* on passe du relief à la kour : une seule scène vit à la fois, et la kour ne se charge que la première fois */
let attente = null;
function basculer(oui) {
  ctrl.enabled = !oui; if (!oui) { if (ctrlK) ctrlK.enabled = false; if (KO && KO.chaine()) KO.chaine().pause(true); if (R) R.pause(false); return; } if (KO) { const C = KO.chaine(); if (C) C.pause(true); if (R) R.pause(true); if (C) C.pause(false); ctrlK.enabled = true; KO.facade(E.facade); KO.jour(quel(), L()); KO.vue(E.vue); sale = true; return; }
  if (attente) return; dire('La kour se prépare…'); attente = (async () => { try { const { OrbitControls } = await import('three/addons/controls/OrbitControls.js'), k = await creerKour({ T3, r3, K, qualite: qualite(), Sky: CIEL }); ctrlK = new OrbitControls(k.camera, $('scene')); ctrlK.enableDamping = false; ctrlK.maxPolarAngle = Math.PI * 0.495; ctrlK.minDistance = 0.8; ctrlK.maxDistance = 45; ctrlK.enablePan = false; ctrlK.addEventListener('change', () => { sale = true; }); k.controles(ctrlK); KO = k; const s = $('scene'); KO.taille(s.clientWidth / Math.max(1, s.clientHeight)); if (kour()) basculer(true); else { ctrlK.enabled = false; if (KO.chaine()) KO.chaine().pause(true); if (R) R.pause(false); } if (E.sc && SC[E.sc]) dire(SC[E.sc].dit); } catch (e) { console.error(e); E.erreurKour = String(e && e.message || e); dire('La kour n\'a pas pu s\'ouvrir sur cet appareil.'); } })();
}
function dehors(l) { const c = V.cirque, a = (l.x - c.x0) * c.f / c.l, b = (l.y - c.y0) * c.f / c.h; return a < 0.3 || a > 0.7 || b < 0.3 || b > 0.7; }
function presseVues() { document.querySelectorAll('[data-vue]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vue === E.vue))); const k = kour(); $('regFacade').hidden = !k; $('bHeures').disabled = $('bNoms').disabled = k; $('aide').textContent = k ? 'Glisse pour tourner autour de la kour.' : 'Glisse pour tourner. Touche l\'île pour connaître ses heures de soleil.'; $('legende').style.display = !k && E.heures ? 'block' : 'none'; $('aide').classList.toggle('vu', E.touche || (!k && E.heures)); }
function presse() { document.querySelectorAll('[data-sc]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sc === E.sc))); }

/* ---- les commandes ---- */
function scenario(n) { const s = SC[n]; if (!s) return; E.sc = n; E.date = s.date; E.heure = s.heure; E.lieu = s.lieu; E.point = null; E.vit = s.vit || 0; if (s.facade != null) E.facade = s.facade; E.heures = !!s.heures; $('date').value = E.date; $('lieu').value = E.lieu; $('vit').value = String(E.vit); $('facade').value = String(E.facade); if (KO) KO.facade(E.facade); jourChange(true); presse(); $('bHeures').setAttribute('aria-pressed', String(E.heures)); vue(s.vue); if (E.heures && V) { V.heures(quel()); V.regler({ carte: true }); } dire(s.dit); code(); infos(true); }
function jourChange(muet) { const l = E.point || L(); jour = K.journee(quel(), l); borner(); E.heure = Math.min(+$('heure').max, Math.max(+$('heure').min, E.heure)); if (V && E.heures && !muet) V.heures(quel()); if (KO) KO.jour(quel(), L()); table(); tracer(); sale = true; }
function heure(h) { E.heure = +h; sale = true; infos(true); return outil; }
function date(d) { E.date = d; E.sc = null; presse(); $('date').value = d; jourChange(); code(); infos(true); return outil; }
function lieu(id) { E.lieu = L(id).id; E.point = null; E.sc = null; presse(); $('lieu').value = E.lieu; jourChange(); if (!kour()) { if (E.vue === 'mer') E.vue = 'cirque'; vue(E.vue); } code(); infos(true); return outil; }
function heuresDeSoleil(b) { E.heures = b == null ? !E.heures : !!b; $('bHeures').setAttribute('aria-pressed', String(E.heures)); if (V) { if (E.heures) V.heures(quel()); V.regler({ carte: E.heures }); } presseVues(); sale = true; return outil; }
function facade(a) { E.facade = ((+a % 360) + 360) % 360; $('facade').value = String(E.facade); if (KO) KO.facade(E.facade); sale = true; code(); infos(true); return outil; }

/* ---- ce qu'on lit ---- */
function infos(tout) {
  const s = calculerSoleil(), l = E.point || L(), e = s.elevation, t = []; $('vHeure').textContent = hTexte(E.heure); if (!E.glisse) $('heure').value = E.heure;
  if (e < -0.3) t.push('Le soleil est couché.'); else t.push('Soleil à ' + nb(Math.max(0, e)) + '° de haut, ' + (e > 86 ? 'presque au-dessus de la tête' : rose(s.azimut)) + '.');
  if (kour()) { const b = K.baton(1, s); if (b) t.push('Ombre du bâton de 1 m : ' + (b.longueur < 0.995 ? Math.round(b.longueur * 100) + ' cm' : b.longueur > 40 ? 'plus de 40 m' : nb(b.longueur, 1) + ' m') + (b.longueur > 0.03 ? ', vers ' + rose(b.azimut).replace(/^au |^à /, m => m === 'au ' ? 'le ' : '') : '') + '.'); const v = K.varangue(KOUR.varangue(E.facade), s); if (e > 0.5) t.push('Varangue : ' + Math.round(v.ombre * 100) + ' % du sol à l\'ombre.'); if (E.vue === 'arbre' && e > 5) t.push('Un trou à 6 m de haut fait un rond de soleil de ' + nb(K.tache(0.01, 6 / Math.sin(e * Math.PI / 180)) * 100) + ' cm.'); }
  else {
    const p = part(l, s), ou = l.nom || 'Ici'; t.unshift(ou + ', ' + milles(l.alt) + ' m : ' + (e < -0.3 ? 'la nuit tombe' : p > 0.95 ? 'au soleil' : p < 0.05 ? (e > 0.3 ? 'à l\'ombre d\'une montagne' : 'le soleil vient de passer l\'horizon') : 'le soleil touche la crête') + '.');
    if (jour && jour.premier != null) t.push('Premier rayon à ' + hTexte(jour.premier) + ', dernier à ' + hTexte(jour.dernier) + '.', duree(jour.soleil) + ' de soleil possible, sur ' + duree(jour.coucher - jour.lever) + ' de jour.');
  }
  $('etat').textContent = t.join('\n'); if (tout) tracer(); else tracer.soleil();
}
/* la ligne des montagnes et la course du soleil, vues vers le nord : l'est à droite, l'ouest à gauche */
function tracer() {
  const c = $('horizon'), w = c.clientWidth, h = c.clientHeight; if (w < 40 || !jour) return; const d = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext('2d'), l = L(), P = E.point || l, m = a => K.masque(P, a); g.setTransform(d, 0, 0, d, 0, 0);
  const X = a => { a = ((a + 180) % 360 + 360) % 360 - 180; return w / 2 + a / 125 * (w / 2); }, Y = e => h - 18 - Math.max(-2, e) / 92 * (h - 34);
  const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#24406e'); f.addColorStop(0.75, '#7a6d86'); f.addColorStop(1, '#c08a62'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  g.font = '12px system-ui, sans-serif'; g.textAlign = 'center';
  [['6-21', '#9fd0ff'], ['9-22', '#ffe2a8'], ['12-22', '#ffb27a']].forEach(([q, col]) => trait(q, col, 1.1, 0.55)); trait(E.date, '#ffffff', 2.2, 1);
  function trait(q, col, ep, al) { let [mo, jo] = q.split('-').map(Number); if (!mo) { const z = quel(); mo = z.mois; jo = z.jour; } g.strokeStyle = col; g.lineWidth = ep; g.globalAlpha = al; g.beginPath(); let av = null; for (let t = 4.8; t <= 19.6; t += 0.05) { const s = K.soleil({ annee: 2026, mois: mo, jour: jo, heure: t, lat: l.lat, lon: l.lon }); if (s.elevation < -1) { av = null; continue; } const x = X(s.azimut), y = Y(s.elevation); if (av != null && Math.abs(x - av) < w / 3) g.lineTo(x, y); else g.moveTo(x, y); av = x; } g.stroke(); g.globalAlpha = 1; }
  g.fillStyle = '#1b2a22'; g.beginPath(); g.moveTo(0, h); for (let a = -125; a <= 125; a++) g.lineTo(X(a), Y(Math.max(0, m(a)))); g.lineTo(w, h); g.closePath(); g.fill(); g.strokeStyle = 'rgba(160,210,170,.5)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = '#e9dfe0'; [[-90, 'ouest'], [0, 'nord'], [90, 'est']].forEach(([a, t]) => g.fillText(t, X(a), h - 5)); tracer.fond = g.getImageData(0, 0, c.width, c.height); tracer.X = X; tracer.Y = Y; tracer.g = g; tracer.d = d; tracer.soleil();
  $('tHorizon').textContent = E.point ? 'Le soleil vu de ce point' : 'Le soleil vu de ' + l.nom.replace(/^Le /, 'du ').replace(/^La /, 'La '); $('lecture').textContent = 'On regarde vers le nord : le soleil va de droite à gauche. Trait blanc, ' + nomJour() + ' ; bleu, juin ; jaune, équinoxe ; orange, décembre.' + ' En vert, la ligne des montagnes.';
}
tracer.soleil = () => { if (!tracer.fond || !soleil) return; const g = tracer.g, d = tracer.d; g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(tracer.fond, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); if (soleil.elevation < -1) return; const x = tracer.X(soleil.azimut), y = tracer.Y(soleil.elevation), r = g.createRadialGradient(x, y, 2, x, y, 13); r.addColorStop(0, 'rgba(255,238,190,.95)'); r.addColorStop(0.45, 'rgba(255,200,110,.55)'); r.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = r; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.fillStyle = '#fff6da'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); };
const TABLE = ['grand-bassin', 'grand-place', 'aurere', 'ilet-a-cordes', 'cilaos', 'marla', 'hell-bourg', 'salazie', 'saint-denis', 'saint-pierre'];
function table() { $('tTable').textContent = 'Heures de soleil possibles, ' + nomJour(); const c = $('lieux'); c.textContent = ''; TABLE.map(id => { const l = L(id); return [l, K.journee(quel(), l)]; }).sort((a, b) => a[1].soleil - b[1].soleil).forEach(([l, j]) => { const r = document.createElement('tr'); [l.nom, hTexte(j.premier), hTexte(j.dernier), duree(j.soleil)].forEach((t, i) => { const d = document.createElement('td'); if (i === 3) { const b = document.createElement('b'); b.textContent = t; d.appendChild(b); } else d.textContent = t; r.appendChild(d); }); c.appendChild(r); }); }
function controle() {
  const z = (m, j) => { const l = { lat: -20.8925, lon: 55.4467 }; let b = null; for (let t = 11.9; t < 12.7; t += 1 / 3600) { const s = K.soleil({ annee: 2021, mois: m, jour: j, heure: t, lat: l.lat, lon: l.lon }); if (!b || s.vraie > b[1]) b = [t, s.vraie]; } return b; }, hms = h => { const s = Math.round(h * 3600); return Math.floor(s / 3600) + ' h ' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ' min ' + String(s % 60).padStart(2, '0') + ' s'; };
  /* les règles de J.-L. Izard sont données en heure solaire : on retire l'écart entre midi au soleil et midi à la montre */
  const S = { lat: -21.1, lon: 55.5 }, dm = K.journee({ mois: 12, jour: 21 }, S).midi - 12, tient = f => { const r = []; for (let t = 5; t < 19.5; t += 1 / 60) { const s = K.soleil(Object.assign({ mois: 12, jour: 21, heure: t }, S)); if (s.elevation > 1 && f(s)) r.push(t - dm); } return r.length ? hTexte(r[0]) + ' à ' + hTexte(r[r.length - 1]) : 'jamais'; }, va = e => s => K.varangue({ largeur: 6, profondeur: 3, hauteur: 3, facade: 180, encastree: e }, s).ombre >= 0.75;
  const a = z(11, 25), sd = { lat: -20.88, lon: 55.45 }, l1 = K.journee({ mois: 6, jour: 21 }, sd), l2 = K.journee({ mois: 12, jour: 21 }, sd);
  [['Soleil au plus haut, Saint-Denis, 25 novembre 2021', '12 h 05 min 15 s', hms(a[0])], ['Sa hauteur ce jour-là', '89,91°', nb(a[1], 2) + '°'], ['Durée du jour en juin, Saint-Denis', '10 h 51', duree(l1.coucher - l1.lever)], ['Durée du jour en décembre', '13 h 24', duree(l2.coucher - l2.lever)],
    ['Mur sud, auvent à 75°, décembre : à l\'ombre', '8 h à 16 h', tient(s => K.auvent(s, 180, 75))], ['Varangue au sud entre deux murs, décembre : trois quarts d\'ombre', '8 h à 16 h', tient(va(true))], ['La même, ouverte sur les côtés', '10 h à 14 h', tient(va(false))]].forEach(x => { const r = document.createElement('tr'); x.forEach(t => { const d = document.createElement('td'); d.textContent = t; r.appendChild(d); }); $('controle').appendChild(r); });
}
function code() {
  const q = quel(), l = ['const K = KwFX_OMBRES_ILE, lieu = K.lieu(KW_LIEUX_OMBRES, \'' + E.lieu + '\');', 'const s = K.soleil({ mois: ' + q.mois + ', jour: ' + q.jour + ', heure: ' + nb(E.heure, 2).replace(',', '.') + ', lat: lieu.lat, lon: lieu.lon });'];
  if (kour()) l.push('K.baton(1, s);                    // { longueur, azimut } de l\'ombre', 'K.varangue({ largeur: 10, profondeur: 2.4, hauteur: 2.98, retombee: 0.62, facade: ' + E.facade + ' }, s);   // { ombre, entre }', '// l\'ombre à vrai bord : la lampe change de place sur le disque du soleil à chaque image', 'const P = K.poseLongue({ images: 64 });', 'lampe.position.fromArray(P.direction(s, rang)).multiplyScalar(40);');
  else l.push('K.journee({ mois: ' + q.mois + ', jour: ' + q.jour + ' }, lieu);   // { premier, dernier, soleil, lever, coucher }', 'const V = K.creer({ THREE, renderer, scene, camera, relief, sol, fin });', 'V.plonger(K.decouper(fin36m, relief, lieu.x, lieu.y, 512));   // le lieu de près', '// dans la boucle du jeu :', 'V.soleil(s); V.maj(dt); V.preparer(camera); // puis le rendu de la scène', 'V.part(lieu.x, lieu.y);           // 0 : ombre, 1 : plein soleil');
  $('code').textContent = l.join('\n');
}

/* ---- la scène ---- */
const image = (f, srgb) => new Promise(ok => new T3.TextureLoader().load(f, t => { t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = T3.SRGBColorSpace; t.needsUpdate = true; ok(t); }, undefined, () => ok(null)));
/* l'altitude est écrite dans les couleurs de l'image : il faut la lire sans qu'aucun réglage de couleur ne la touche */
async function lireRelief() { const rep = await fetch(RELIEF); if (!rep.ok) throw new Error('relief introuvable'); const b = await createImageBitmap(await rep.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); return K.reliefFin(g.getImageData(0, 0, b.width, b.height).data, b.width, b.height); }
async function monter() {
  T3 = await import('three'); const { OrbitControls } = await import('three/addons/controls/OrbitControls.js'); let Sky = null; try { Sky = (await import('three/addons/objects/Sky.js')).Sky; } catch (e) {} CIEL = Sky;
  F = await lireRelief(); RL = K.reduire(F, 4);
  r3 = new T3.WebGLRenderer({ canvas: $('c3'), antialias: true, powerPreference: 'high-performance' }); r3.setPixelRatio((window.KwFX_NETTETE ? KwFX_NETTETE.finesse(qualite() >= 2 ? 2 : 1.5) : Math.min(devicePixelRatio || 1, qualite() >= 2 ? 2 : 1.5))); if (window.KwFX_NETTETE) KwFX_NETTETE.veiller(r3, { taille });
  sc = new T3.Scene(); sc.background = new T3.Color('#8fb8dc'); cam = new T3.PerspectiveCamera(34, 1.6, 0.5, 14000); lampes = [new T3.HemisphereLight('#bcd6ff', '#3a2e26', 0.01), new T3.DirectionalLight('#fff0d8', 0.01)]; sc.add(...lampes);
  const [s1, f1] = await Promise.all([image(TEX + 'sol-ile.jpg', true), image(TEX + 'fin-ile.jpg', false)]);
  if (window.KwFX_CHAINE && Sky && Q.get('chaine') !== '0') { try { R = KwFX_CHAINE.creer({ THREE: T3, renderer: r3, scene: sc, camera: cam, Sky, heure: 9, lumieres: lampes, sol: false, ombres: false, brume: [300, 1500], nuages: 0, exposition: 0.3, adaptation: false, profil: qualite() >= 2 ? 'haut' : 'moyen', image: { taa: false, reflets: false, ao: false, aoFin: false, flou: false } }); } catch (e) { console.warn('[labo ombres] chaîne de rendu indisponible', e); R = null; } }
  if (!R) { r3.toneMapping = T3.ACESFilmicToneMapping; sc.fog = new T3.Fog(sc.background.getHex(), 300, 1500); }
  V = K.creer({ THREE: T3, renderer: r3, scene: sc, camera: cam, relief: RL, sol: s1, fin: f1, qualite: qualite() });
  ctrl = new OrbitControls(cam, $('scene')); ctrl.enableDamping = true; ctrl.dampingFactor = 0.08; ctrl.maxPolarAngle = Math.PI * 0.54; ctrl.minDistance = 4; ctrl.maxDistance = 900; ctrl.addEventListener('change', () => { sale = true; });
  taille();
}
function taille() { if (!r3) return; const s = $('scene'), w = s.clientWidth || 640, h = s.clientHeight || 400; r3.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (KO) KO.taille(w / h); sale = true; }

/* toucher l'île (sans glisser) : ses heures de soleil à cet endroit, comptées sur le relief */
let appui = null;
$('scene').addEventListener('pointerdown', e => { appui = { x: e.clientX, y: e.clientY, t: performance.now() }; });
$('scene').addEventListener('pointerup', e => {
  if (!appui || !V || kour()) return; const d = Math.hypot(e.clientX - appui.x, e.clientY - appui.y), dt = performance.now() - appui.t; appui = null; if (d > 7 || dt > 450) return;
  const r = $('scene').getBoundingClientRect(), ray = new T3.Raycaster(); ray.setFromCamera(new T3.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)), cam); const p = V.pointer(ray.ray.origin, ray.ray.direction); if (p) toucher(p.x, p.y);
});
/* un lieu nommé tout près : c'est lui. Sinon on cherche la ligne des montagnes de ce point dans le relief. */
function toucher(x, y) {
  let n = null, d = 9; DL.lieux.forEach(l => { const q = Math.hypot(l.x - x, l.y - y); if (q < d) { d = q; n = l; } }); E.touche = true; $('aide').classList.add('vu');
  if (n) { E.lieu = n.id; E.point = null; $('lieu').value = n.id; } else { E.point = K.horizon(F, (x + 0.5) * 4 - 0.5, (y + 0.5) * 4 - 0.5, { centre: DL.centre }); E.point.x = x; E.point.y = y; E.point.nom = E.point.mer ? 'En mer' : 'Ici'; } jourChange(true); infos(true); dire($('etat').textContent.split('\n')[0] + (jour && jour.premier != null ? ' ' + duree(jour.soleil) + ' de soleil possible.' : '')); return jour;
}

/* ---- les noms des lieux : un point clair au soleil, bleu à l'ombre ---- */
function noms() {
  const c = $('noms'), s = $('scene'), w = s.clientWidth, h = s.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); if (kour()) return heuresAuSol(g, w, h); if (!V || !(E.noms || E.point)) return;
  const pris = [], P = (E.noms ? DL.lieux.slice().sort((a, b) => (b.id === E.lieu) - (a.id === E.lieu)) : []).concat(E.point ? [E.point] : []); g.font = '600 13px system-ui, sans-serif'; g.textBaseline = 'middle'; if (E.point) P.unshift(P.pop());
  P.forEach(l => { const v = V.monde(l.x, l.y, V.sol(l.x, l.y) + 25), choisi = E.point ? l === E.point : l.id === E.lieu; if (!V.visible(v, cam)) return; const q = v.clone().project(cam); if (q.z > 1) return; const x = (q.x * 0.5 + 0.5) * w, y = (0.5 - q.y * 0.5) * h; if (x < 8 || y < 60 || x > w - 8 || y > h - 60) return;
    const p = soleil.elevation < -0.3 ? 0 : part(l.horizon ? l : L(l.id), soleil), t = l.nom, L2 = g.measureText(t).width; let bx = x + 9, by = y - 9; if (bx + L2 + 12 > w - 6) bx = x - 9 - L2 - 12; const b = [bx - 4, by - 13, L2 + 16, 26]; if (pris.some(o => o[0] < b[0] + b[2] && b[0] < o[0] + o[2] && o[1] < b[1] + b[3] && b[1] < o[1] + o[3])) return; pris.push(b, [x - 7, y - 7, 14, 14]);
    g.fillStyle = 'rgba(18,12,18,.66)'; g.beginPath(); g.roundRect(bx, by - 11, L2 + 12, 22, 7); g.fill(); g.fillStyle = choisi ? '#ffd9a0' : '#f6eee8'; g.fillText(t, bx + 6, by + 0.5);
    g.beginPath(); g.arc(x, y, choisi ? 6 : 4.5, 0, 7); g.fillStyle = p > 0.5 ? '#ffd36b' : '#5f7fd0'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(20,12,16,.9)'; g.stroke(); });
}
/* près de chaque galet, l'heure où le bout de l'ombre y passe */
function heuresAuSol(g, w, h) { if (!KO) return; const pris = []; g.font = '600 13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; KO.etiquettes().forEach(e => { const q = e.p.project(KO.camera); if (q.z > 1) return; const x = (q.x * 0.5 + 0.5) * w, y = (0.5 - q.y * 0.5) * h + 17, l = g.measureText(e.texte).width + 10, b = [x - l / 2 - 2, y - 11, l + 4, 22]; if (x < l || x > w - l || y < 60 || y > h - 60 || pris.some(o => o[0] < b[0] + b[2] && b[0] < o[0] + o[2] && o[1] < b[1] + b[3] && b[1] < o[1] + o[3])) return; pris.push(b); g.fillStyle = 'rgba(18,12,18,.62)'; g.beginPath(); g.roundRect(x - l / 2, y - 10, l, 20, 6); g.fill(); g.fillStyle = '#ffe9c8'; g.fillText(e.texte, x, y + 0.5); }); g.textAlign = 'start'; }
function dessiner(dt) {
  dt = dt || 0; E.images++; if (kour()) { if (KO) { KO.dessiner(dt, calculerSoleil(), calme); noms(); } return; } ctrl.update();
  { const p = cam.position, k = RL.pas * V.echelle, z = V.monde(p.x / k + (RL.l - 1) / 2, p.z / k + (RL.h - 1) / 2).y, a = V.place(p), m = V.sol(Math.min(RL.l - 2, Math.max(0, a.x)), Math.min(RL.h - 2, Math.max(0, a.y))) * V.echelle + z + 0.4; if (p.y < m) p.y = m; }   /* l'œil ne passe jamais sous le sol */
  lumiere(); V.maj(dt); V.preparer(cam); if (R) { R.maj(dt); R.rendre(); } else r3.render(sc, cam); noms();
}
/* le temps avance ; la nuit est passée d'un coup */
function avancer(dt) { if (!E.vit || E.glisse) return; E.heure += dt * E.vit / 3600; if (jour && E.heure > jour.coucher + 0.4) E.heure = jour.lever - 0.2; sale = true; }
function boucle(t) {
  requestAnimationFrame(boucle); if (E.pause || !E.pret) { der = 0; return; } const dt = der ? Math.min(0.08, (t - der) / 1000) : 0.016; der = t; avancer(dt); if (sale) { calme = 0; sale = false; } else calme++;
  /* rien ne bouge : quelques images encore pour poser la brume et la pénombre, puis on ne redessine plus */
  if (calme < (kour() ? 96 : 40)) dessiner(dt); tInfos += dt; if (tInfos > 0.3) { tInfos = 0; if (E.vit) infos(); }
}
function etat() { return { scenario: E.sc, vue: E.vue, lieu: E.lieu, date: E.date, heure: E.heure, facade: E.facade, heures: E.heures, images: E.images, calme, soleil, jour, rendu: V ? V.etat() : null, kour: KO ? KO.etat() : null, chaine: !!R, texte: $('etat').textContent, erreur: E.erreur, erreurKour: E.erreurKour || null }; }

const KOUR = { varangue: f => ({ largeur: 10, profondeur: 2.4, hauteur: 2.98, retombee: 0.62, facade: f, encastree: false }) };
DL.lieux.forEach(l => { const o = document.createElement('option'); o.value = l.id; o.textContent = l.nom + ', ' + milles(l.alt) + ' m'; $('lieu').appendChild(o); });
$('scenarios').addEventListener('click', e => { const b = e.target.closest('button'); if (b) scenario(b.dataset.sc); }); $('vues').addEventListener('click', e => { const b = e.target.closest('[data-vue]'); if (b) vue(b.dataset.vue); });
$('heure').addEventListener('input', () => { E.glisse = true; E.heure = +$('heure').value; sale = true; infos(); }); $('heure').addEventListener('change', () => { E.glisse = false; infos(); code(); });
$('date').addEventListener('change', () => date($('date').value)); $('lieu').addEventListener('change', () => lieu($('lieu').value)); $('vit').addEventListener('change', () => { E.vit = +$('vit').value; }); $('facade').addEventListener('change', () => facade($('facade').value));
$('bHeures').addEventListener('click', () => heuresDeSoleil()); $('bNoms').addEventListener('click', () => { E.noms = !E.noms; $('bNoms').setAttribute('aria-pressed', String(E.noms)); sale = true; });
$('bCopier').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('code').textContent); dire('Code copié.'); } catch (e) { dire('Copie refusée ici : sélectionne le code en bas du panneau.'); } });
$('qualite').value = E.qualite; $('qualite').addEventListener('change', () => { const u = new URL(location.href); u.searchParams.set('qualite', $('qualite').value); location.href = u.href; }); addEventListener('resize', () => { taille(); tracer(); });
const outil = window.KwOmbresIleLabo = { scenario, vue, heure, date, lieu, facade, heures: heuresDeSoleil, toucher, dessiner, etat, infos, pret: () => E.pret, rendeur: () => r3, rendu: () => V, kour: () => KO, attendre: () => attente, poseLongue(n) { sale = false; calme = 0; dessiner(0.016); for (let i = 0; i < (n || 64); i++) { calme = i + 2; dessiner(0.0001); } return KO ? KO.etat() : null; }, chaine: () => R, camera: () => cam, controles: () => ctrl, vitesse(v) { E.vit = +v; $('vit').value = String(v); return outil; }, pause(b) { E.pause = !!b; return outil; } };
controle(); $('lieu').value = E.lieu; jourChange(true);
monter().then(() => { scenario(Q.get('scenario') || 'cilaos'); if (Q.get('lieu')) lieu(Q.get('lieu')); if (Q.get('vue')) vue(Q.get('vue')); if (Q.get('heure')) heure(+Q.get('heure')); if (Q.get('pause') === '1') E.pause = true; E.pret = true; dessiner(0.016); requestAnimationFrame(boucle); }).catch(e => { E.erreur = String(e && e.message || e); console.error(e); $('etat').textContent = 'La 3D n\'a pas pu démarrer ici : ' + E.erreur; });
