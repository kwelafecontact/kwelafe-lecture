/* Labo « Karo de kann ». Le calcul et le rendu du champ sont dans kwelafe-fx-kann.js, le décor dans decor.js, les modèles dans kann.glb (Blender).
   Un atelier, pas un jeu : ni score, ni voix, ni minuteur. */
import { creerDecor, KARO } from './decor.js';
const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), K = window.KwFX_KANN, ES = window.KW_KANN_ESSAIS || { essais: [] }, RAD = Math.PI / 180;
const E = { lieu: 'la-mare', variete: 'R570', debut: K.jourDe(9, 1), repousse: 1, jour: 300, essai: null, temps: false, front: 0, coupe: null, aCoupe: false, vue: 'chemin', pret: false, erreur: null, images: 0, pause: false, qualite: Q.get('qualite') || 'auto', paille: 0, oeil: 0 };
let T3, r3, sc, cam, ctrl, R = null, V = null, D = null, C = null, soleil, renvoi, der = 0, tInfos = 0, vol = null, repos = null;
const vir = (x, n) => (isFinite(x) ? x : 0).toFixed(n == null ? 1 : n).replace('.', ','), lire = id => +$(id).value;
function dire(t, ms) { const b = $('bandeau'); b.textContent = t; b.classList.add('vu'); clearTimeout(dire.t); dire.t = setTimeout(() => b.classList.remove('vu'), ms || 6500); }
function qualite() { if (E.qualite !== 'auto') return +E.qualite; const c = (window.KwFX_NETTETE ? KwFX_NETTETE.coeurs() : navigator.hardwareConcurrency || 4), p = Math.min(innerWidth, innerHeight); return c <= 2 ? 0 : (c <= 4 || p < 500 ? 1 : 2); }
const DEPARTS = [['p2', 'Plantée le 15 février', 2, 15, 0], ['p9', 'Plantée le 15 septembre', 9, 15, 0], ['c7', 'Repousse, coupée le 15 juillet', 7, 15, 1], ['c9', 'Repousse, coupée le 1er septembre', 9, 1, 1], ['c11', 'Repousse, coupée le 15 novembre', 11, 15, 1]];
/* d'où souffle le vent de la journée (degrés depuis le nord) et ce que porte le ciel : repères */
const AIR = { 'la-mare': { vent: 95, nuages: .16, heure: 8.5 }, 'saint-benoit': { vent: 120, nuages: .38, heure: 8.5 }, 'petite-ile': { vent: 100, nuages: .20, heure: 8.75 }, 'les-avirons': { vent: 235, nuages: .10, heure: 9 }, 'saint-leu': { vent: 270, nuages: .26, heure: 10 }, 'colimacons': { vent: 280, nuages: .40, heure: 10 } };
const VUES = [['chemin', 'Le bord du karo'], ['rang', 'Dans le rang'], ['tige', 'Près des tiges'], ['fosse', 'Sous la terre'], ['coupe', 'Devant la coupe'], ['ciel', 'D\'en haut']];
const decorDe = l => l === 'vue-belle' ? 'colimacons' : l, essai = () => ES.essais.find(e => e.id === E.essai) || null;

/* ---------------------------------------------------------------- le calcul */
function meteoVueBelle() { return meteoVueBelle.m || (meteoVueBelle.m = ES.vueBelle.jours.split(';').map(l => { const v = l.split(',').map(x => x / 10); return { pluie: Math.max(0, v[0]), tx: v[1], tn: v[2], rg: v[3], etp: v[4] }; })); }
function calculer() {
  const e = essai(), vb = E.lieu === 'vue-belle', o = { lieu: vb ? { nom: 'Vue-Belle, 720 m', cote: 'Ouest', alt: 720, lat: -21.069, lon: 55.294, dit: 'Un essai du Cirad dans les Hauts de l\'Ouest, avec la météo mesurée jour après jour de janvier 2009 à juillet 2010.' } : E.lieu, variete: E.variete, debut: E.debut, repousse: E.repousse, jours: vb ? 526 : 540, arrose: e ? e.arrose : $('arrose').checked ? 15 : 0, paille: $('paille').checked && E.repousse ? 1 : 0, sol: e ? 'essai' : 'ordinaire', meteo: vb ? meteoVueBelle() : null };
  C = K.culture(o); $('jour').max = C.jours.length; E.jour = Math.min(E.jour, C.jours.length); courbe();
}
const jourLa = () => C.jours[Math.max(0, Math.min(C.jours.length - 1, Math.round(E.jour) - 1))];

/* ---------------------------------------------------------------- le soleil, le vent, la lumière */
function direction(j, h) { const L = C.lieu, cap = D.air.cap * RAD, la = L.lat * RAD, de = 23.44 * RAD * Math.sin(2 * Math.PI * (j - 80) / 365), H = (h - 12.3) * 15 * RAD, e = -Math.cos(de) * Math.sin(H), n = Math.sin(de) * Math.cos(la) - Math.cos(de) * Math.sin(la) * Math.cos(H), u = Math.sin(de) * Math.sin(la) + Math.cos(de) * Math.cos(la) * Math.cos(H); return [e * Math.cos(cap) - n * Math.sin(cap), u, -(e * Math.sin(cap) + n * Math.cos(cap))]; }
function lumiere() {
  const A = AIR[decorDe(E.lieu)], d = jourLa(), h = lire('heure'); let s = direction(d.an, h); if (s[1] < .07) { const k = Math.hypot(s[0], s[2]) || 1; s = [s[0] / k * .9975, .07, s[2] / k * .9975]; }
  const bas = 1 - Math.min(1, s[1] / .45); if (repos) soleil.intensity = repos;
  if (R) { R.regler({ heure: h, nuages: A.nuages, soleil: { direction: s }, exposition: .46 * (1 + .45 * bas) * (1 + E.oeil) }); soleil = R.soleil; repos = soleil.intensity; } else { soleil.position.set(s[0] * 60, s[1] * 60, s[2] * 60); soleil.intensity = 3; }
  sc.environmentIntensity = .20; renvoi.intensity = .95 * (1 + .5 * E.oeil); const w = (A.vent + 180 - D.air.cap) * RAD, f = lire('vent'), wx = Math.sin(w), wz = -Math.cos(w), co = soleil.color, li = 3.0;
  [V, ...voisins].forEach(v => v && v.regler(null, null, { vent: [wx, wz], force: f, soleil: s, lumiere: [co.r * li, co.g * li, co.b * li] })); D.vent(wx, wz, f); E.soleil = s;
}

/* ---------------------------------------------------------------- du calcul à l'image */
function montrer() {
  const d = jourLa(), cap = C.capacite, reste = E.repousse && $('paille').checked ? Math.exp(-E.jour / 170) : 0; E.paille = reste;
  if (V) { V.regler(d, C, { paille: E.front > 0 ? 1 : reste, repousse: E.repousse && E.front <= 0 ? 1 : 0, couche: E.front > 0 }); }
  D.regler({ eau: d.eau.map(x => Math.min(1, x / cap)), front: d.levee ? d.racines / 100 : E.repousse ? .6 : .02, fond: C.sol.prof / 100, paille: reste, coupe: E.front, couvert: d.prise * .85 });
  const q = K.dateDe(d.an); $('date').innerHTML = '<b>' + q.texte + '</b><br>' + age(E.jour); ecrire();
}
const age = j => { const m = Math.round(j / 15.2) / 2; return m < 1 ? Math.round(j) + (j < 2 ? ' jour' : ' jours') : vir(m, 1).replace(',0', '') + ' mois'; };
function ecrire() { const h = lire('heure'), f = lire('vent'); $('vHeure').textContent = Math.floor(h) + ' h ' + String(Math.round((h % 1) * 60)).padStart(2, '0'); $('vJour').textContent = age(E.jour); $('vVent').textContent = f < .05 ? 'aucun' : f < .3 ? 'brise' : f < .65 ? 'alizé' : 'alizé fort'; $('jour').value = Math.round(E.jour); }

/* ---------------------------------------------------------------- ce que dit le calcul */
function infos() {
  const d = jourLa(), t = K.tige(d, C.variete), L = [], N = [], v = C.variete, i = Math.round(E.jour); let eau = 0, arr = 0; for (let k = 0; k < i; k++) { eau += C.jours[k].meteo.pluie; arr += C.jours[k].arrosage; }
  $('titre').textContent = C.lieu.nom + ' · ' + v.nom; const res = d.eau.reduce((a, b) => a + b, 0), plein = C.capacite * d.eau.length;
  L.push(['Cannes fraîches', vir(d.frais, 0) + ' t/ha'], ['Sucre dans la canne', d.frais > 8 ? vir(d.richesse) + ' %' : 'pas encore'], ['Sucre', vir(d.sucre) + ' t/ha'], ['Longueur des tiges', vir(t.longueur) + ' m'], ['Tiges debout', vir(d.tiges, 0) + ' par m²'], ['Lumière prise par les feuilles', vir(d.prise * 100, 0) + ' %'], ['Eau gardée par la terre', vir(res, 0) + ' mm sur ' + vir(plein, 0)], ['Racines', vir(d.levee ? d.racines : E.repousse ? 60 : 0, 0) + ' cm'], ['Pluie depuis le départ', vir(eau, 0) + ' mm']); if (arr > 1) L.push(['Arrosage depuis le départ', vir(arr, 0) + ' mm']);
  $('mesures').innerHTML = L.map(x => '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td></tr>').join('');
  if (E.front > 0) N.push('Le karo est coupé. La paille reste au champ : environ ' + vir(K.paille((E.coupe || d).frais), 0) + ' t sèches par hectare.');
  else if (!d.levee) N.push(E.repousse ? 'La souche dort encore : les bourgeons attendent assez de chaleur.' : 'Les boutures sont sous la terre, les bourgeons gonflent.');
  else if (d.tiges > v.tiges[1] * 1.15 && d.prise < .8) N.push('La kann talle : chaque souche sort de nouvelles tiges, plus qu\'elle n\'en gardera.');
  else if (d.prise >= .8 && d.richesse < 9) N.push('Les rangs se sont fermés' + (C.ferme > 0 ? ' au jour ' + C.ferme : '') + '. Les tiges les plus faibles meurent à l\'ombre, les autres montent.');
  else if (d.richesse >= 9) N.push('La kann mûrit : elle grandit moins et range son sucre.');
  if (d.soifPhoto < .9) N.push('Elle a soif : ses feuilles se roulent et elle prend ' + vir((1 - d.soifPhoto) * 100, 0) + ' % de croissance en moins aujourd\'hui.');
  if (v.haut && C.lieu.alt > v.haut) N.push(v.nom + ' est déconseillée à cette altitude (' + C.lieu.alt + ' m).'); if (E.variete !== 'R570' && /avirons/.test(E.lieu) && !$('arrose').checked) N.push(v.nom + ' est à éviter dans les zones sèches sans arrosage.');
  N.push(C.lieu.dit); $('notes').textContent = N.join('\n'); comparer(); legende(); code();
}
function comparer() {
  const e = essai(); if (!e) { $('compare').textContent = 'Choisis un essai : ses mesures se posent sur la courbe. Le tonnage possible n\'est pas le tonnage de tous les jours : en moyenne l\'île coupe environ 76 t par hectare, à peu près 96 t de moins que ce que le climat permettrait.'; return; }
  const m = e.mesures.filter(x => x[1] != null), der = m[m.length - 1], c = C.jours[Math.min(C.jours.length, der[0]) - 1], ec = (c.frais / der[1] - 1) * 100, L = ['Au jour ' + der[0] + ' : ' + vir(der[1], 0) + ' t/ha pesées, ' + vir(c.frais, 0) + ' t/ha calculées (' + (Math.abs(ec) < 1 ? 'à 1 % près' : (ec >= 0 ? '+' : '−') + vir(Math.abs(ec), 0) + ' %') + ').']; if (der[4]) L.push('Sucre : ' + vir(der[4]) + ' % mesurés, ' + vir(c.richesse) + ' % calculés.');
  if (e.lieu === 'vue-belle') L.push('Ici la météo est celle qui a été mesurée, et le calcul reste loin de l\'essai : ce petit karo a rendu bien plus que les champs voisins (55 à 101 t/ha dans un autre essai au même endroit). Nous ne savons pas dire pourquoi.');
  else if (/2003/.test(e.nom)) L.push('Le calcul dépasse beaucoup l\'essai. L\'archive ne dit pas ce qui a freiné la kann cette année-là.');
  else L.push(e.lieu === 'les-avirons' ? 'La météo est l\'année moyenne des Avirons, la station la plus proche avec une fiche complète.' : 'La météo est l\'année moyenne de La Mare, pas celle de l\'essai.');
  L.push('Ces essais ont servi au Cirad à régler les coefficients : ce n\'est pas un contrôle à l\'aveugle.'); $('compare').textContent = L.join('\n');
}
function legende() { const l = $('legende'); if (E.vue !== 'fosse') { l.style.display = 'none'; return; } const d = jourLa(), n = d.eau.length, f = d.eau.slice(0, 3).reduce((a, b) => a + b, 0) / 3 / C.capacite, g = d.eau.slice(-3).reduce((a, b) => a + b, 0) / 3 / C.capacite; l.style.display = 'block'; l.textContent = 'La terre foncée garde l\'eau. En haut : ' + vir(f * 100, 0) + ' % de la réserve, à ' + vir(n * .1) + ' m : ' + vir(g * 100, 0) + ' %. Racines à ' + vir(d.levee ? d.racines : 0, 0) + ' cm.'; }
function code() { $('code').textContent = ['const C = KwFX_KANN.culture({ lieu: \'' + (E.lieu === 'vue-belle' ? 'colimacons' : E.lieu) + '\', variete: \'' + E.variete + '\', debut: ' + E.debut + ', repousse: ' + E.repousse + ', arrose: ' + ($('arrose').checked ? 15 : 0) + ', paille: ' + ($('paille').checked ? 1 : 0) + ', jours: 540 });', 'const jour = C.jours[' + (Math.round(E.jour) - 1) + '];   // ' + vir(jourLa().frais, 0) + ' t/ha, ' + vir(jourLa().richesse) + ' % de sucre', '// modeles : les maillages de kann.glb, par nom', 'const V = KwFX_KANN.creer({ THREE, scene, modeles, rangs: 36, longueur: 60, qualite: 1 });', 'V.regler(jour, C, { vent: [1, 0], force: ' + lire('vent') + ' });', '// à chaque image, avant le rendu : V.maj(dt, camera);   la coupe : V.couper(0 à 1)'].join('\n'); }

/* ---------------------------------------------------------------- la courbe */
function courbe() {
  const c = $('courbe'), w = c.clientWidth || 300, h = c.clientHeight || 178, k = Math.min(2, devicePixelRatio || 1); if (!C) return; c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.scale(k, k); x.clearRect(0, 0, w, h);
  const J = C.jours, n = J.length, g = 34, b = 20, W = w - g - 8, H = h - b - 8, X = j => g + (j - 1) / (n - 1) * W, e = essai(), P = e ? e.mesures.filter(m => m[1] != null) : [], max = Math.ceil(Math.max(120, J[n - 1].frais, ...P.map(m => m[1])) * 1.06 / 50) * 50, Y = v => 8 + H - v / max * H, plein = C.capacite * J[0].eau.length;
  x.font = '12px system-ui, sans-serif'; x.fillStyle = '#c4d0b0'; x.strokeStyle = 'rgba(196,208,176,.16)'; x.lineWidth = 1; x.textAlign = 'right'; for (let v = 0; v <= max; v += max > 220 ? 100 : 50) { x.beginPath(); x.moveTo(g, Y(v)); x.lineTo(w - 8, Y(v)); x.stroke(); x.fillText(v, g - 5, Y(v) + 4); }
  x.beginPath(); x.moveTo(X(1), Y(0)); J.forEach((d, i) => { if (i % 2 === 0) x.lineTo(X(i + 1), 8 + H - d.eau.reduce((a, q) => a + q, 0) / plein * H * .42); }); x.lineTo(X(n), Y(0)); x.closePath(); x.fillStyle = 'rgba(70,150,215,.34)'; x.fill();
  x.fillStyle = 'rgba(124,198,255,.75)'; J.forEach((d, i) => { if (d.meteo.pluie > 2) x.fillRect(X(i + 1), 8, Math.max(1, W / n), Math.min(34, d.meteo.pluie * .62)); });
  x.beginPath(); J.forEach((d, i) => { if (i % 2 === 0) x[i ? 'lineTo' : 'moveTo'](X(i + 1), Y(d.frais)); }); x.strokeStyle = '#a4c23a'; x.lineWidth = 2.5; x.stroke(); x.beginPath(); J.forEach((d, i) => { if (i % 2 === 0) x[i ? 'lineTo' : 'moveTo'](X(i + 1), Y(d.sucre * 5)); }); x.strokeStyle = '#ffd98a'; x.lineWidth = 2; x.stroke();
  P.forEach(m => { x.beginPath(); x.arc(X(Math.min(n, m[0])), Y(m[1]), 4.5, 0, 7); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#1b260f'; x.lineWidth = 1.5; x.stroke(); });
  x.fillStyle = '#c4d0b0'; x.textAlign = 'center'; for (let m = 0; m * 30.4 <= n; m += 3) x.fillText(m ? m + (m === 3 ? ' mois' : '') : '0', Math.min(w - 12, X(Math.max(1, m * 30.4))), h - 5);
  courbe.X = X; courbe.im = x.getImageData(0, 0, c.width, c.height); trait();
  $('cle').innerHTML = [['#a4c23a', 'cannes, t/ha'], ['#ffd98a', 'sucre, x 5'], ['#4696d7', 'eau de la terre'], ['#7cc6ff', 'pluie du jour']].concat(P.length ? [['#fff', 'mesuré par le Cirad']] : []).map(q => '<span><i style="background:' + q[0] + '"></i>' + q[1] + '</span>').join('');
}
function trait() { const c = $('courbe'), x = c.getContext('2d'); if (!courbe.im) return; x.putImageData(courbe.im, 0, 0); x.beginPath(); x.moveTo(courbe.X(E.jour), 8); x.lineTo(courbe.X(E.jour), (c.clientHeight || 178) - 20); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.5; x.stroke(); }

/* ---------------------------------------------------------------- les gestes */
function jour(j) { E.jour = Math.max(1, Math.min(C.jours.length, j)); montrer(); trait(); }
function debout() { E.front = 0; E.coupe = null; E.aCoupe = false; if (V) V.couper(0); $('bCouper').textContent = 'Couper le karo'; }
function lancer(o) { arreter(); Object.assign(E, o || {}); debout(); calculer(); if (D && D.lieu !== decorDe(E.lieu)) { D.choisir(decorDe(E.lieu)); champ(); } montrer(); lumiere(); infos(); }
function choisirLieu(id) { if (E.essai) { E.debut = K.jourDe(9, 1); E.repousse = 1; $('debut').value = 'c9'; } E.essai = null; $('essai').value = ''; $('lieu').value = id; const L = K.lieu(id); $('arrose').checked = !!L.arrose; $('heure').value = AIR[id].heure; lancer({ lieu: id }); vue(E.vue, true); dire(L.nom + ', ' + L.alt + ' m. ' + L.dit); }
/* on quitte un essai en gardant le reste : l'essai de Vue-Belle avait sa propre météo, on revient au climat du lieu */
function sansEssai() { if (!E.essai) return; E.essai = null; $('essai').value = ''; if (E.lieu === 'vue-belle') E.lieu = 'colimacons'; }
function depart(id) { const d = DEPARTS.find(x => x[0] === id); if (!d) return; sansEssai(); lancer({ debut: K.jourDe(d[2], d[3]), repousse: d[4] }); }
function choisirEssai(id) { const e = ES.essais.find(x => x.id === id); if (!e) { E.essai = null; choisirLieu(E.lieu === 'vue-belle' ? 'colimacons' : E.lieu); return; } $('arrose').checked = !!e.arrose; $('variete').value = e.variete; $('debut').value = ''; $('lieu').value = decorDe(e.lieu); $('heure').value = AIR[decorDe(e.lieu)].heure; lancer({ essai: e.id, lieu: e.lieu, variete: e.variete, debut: e.debut, repousse: e.repousse, jour: e.mesures[e.mesures.length - 1][0] }); vue(E.vue, true); }
function arreter() { E.temps = false; $('bTemps').textContent = 'Laisser pousser'; }
function pousser() { if (E.temps) { arreter(); return; } if (E.front > 0) { repousser(); return; } if (E.jour >= C.jours.length - 1) jour(1); E.temps = true; $('bTemps').textContent = 'Arrêter'; }
function couper() {
  if (E.aCoupe) { repousser(); return; } if (E.front > 0) return; const d = jourLa(), m = K.dateDe(d.an).mois; if (d.frais < 25) { dire('Trop jeune : il n\'y a presque pas de cannes à couper.'); return; }
  arreter(); E.coupe = d; E.front = .001; montrer(); vue('coupe'); dire(m < 7 ? 'Hors campagne : à La Réunion on coupe de juillet à décembre. On regarde quand même.' : 'La coupe avance, à la main, comme sur un peu plus de la moitié des champs de canne de l\'île (52 % en 2023).');
}
function finCoupe() { const d = E.coupe, q = K.dateDe(d.an); E.aCoupe = true; $('bCouper').textContent = 'Laisser repousser'; dire('Coupé le ' + q.texte + ', à ' + age(E.jour) + ' : ' + vir(d.frais, 0) + ' t de cannes par hectare, dont ' + vir(d.sucre) + ' t de sucre.', 9000); montrer(); infos(); }
function repousser() { const d = E.coupe || jourLa(); $('paille').checked = true; E.essai = null; $('essai').value = ''; if (E.lieu === 'vue-belle') E.lieu = 'colimacons'; lancer({ debut: d.an, repousse: 1, jour: 1 }); $('debut').value = ''; dire('La souche repart toute seule. On la recoupe cinq ou six fois avant de replanter.'); vue('chemin'); E.temps = true; $('bTemps').textContent = 'Arrêter'; }
function refaire() { E.essai = null; $('essai').value = ''; $('variete').value = 'R570'; $('debut').value = 'c9'; $('paille').checked = false; $('heure').value = 8.5; $('vent').value = .35; E.variete = 'R570'; E.debut = K.jourDe(9, 1); E.repousse = 1; E.jour = 300; choisirLieu('la-mare'); vue('chemin'); }

/* ---------------------------------------------------------------- la caméra */
function place(id) {
  const y = D.y, f = KARO.fosse, H = E.front > 0 || !V ? .4 : K.tige(jourLa(), C.variete).longueur, po = cam.aspect < 1, P = { chemin: [[.55, 1.68, 7.2], [-1.0, 2.0 + .25 * H, -14]], rang: [[12.85, 1.55, -5.5], [12.85, 1.45, -14]], tige: [[1.35, 1.35, -3.0], [3.1, 1.15, -4.1]], fosse: [[f[0] + 1.7, 1.72, f[1] + 2.35], [f[0] + 1.7, -.62, f[1]]], coupe: [[9.5, 2.3, 7.5], [15.5, .9, -9]], ciel: [[-22, 25, 24], [12, 0, -24]] }[id] || null; if (!P) return null;
  return P.map((p, i) => new T3.Vector3(p[0], p[1] + y(p[0], p[2]), p[2]));
}
function vue(id, vite) { if (!D) return; const P = place(id); if (!P) return; E.vue = id; document.querySelectorAll('[data-vue]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vue === id)); cam.fov = (id === 'fosse' ? 50 : id === 'tige' ? 40 : 46) * (cam.aspect < 1 ? 1.22 : 1); cam.updateProjectionMatrix(); if (vite || E.pause) { cam.position.copy(P[0]); ctrl.target.copy(P[1]); ctrl.update(); vol = null; } else vol = { t: 0, a: cam.position.clone(), b: P[0], c: ctrl.target.clone(), d: P[1] }; legende(); }

/* ---------------------------------------------------------------- la 3D */
let modeles = null, voisins = [];
/* la lisière des karos voisins : de la vraie kann de onze mois, sur deux ou trois mètres ; derrière, la canopée du décor suffit */
function lisieres() { voisins.forEach(v => v.liberer()); voisins = []; if (!qualite()) return; const c = K.culture({ lieu: decorDe(E.lieu), variete: 'R570', debut: K.jourDe(9, 1), repousse: 1, arrose: K.lieu(decorDe(E.lieu)).arrose ? 15 : 0, jours: 330 }), d = c.jours[329]; [[-69.4, -71.2, 45, 3], [-46.6, 4.2, 1, 70], [3.1, -62.2, 36, 3]].forEach(([x, z, r, l], i) => { const v = K.creer({ THREE: T3, scene: sc, modeles, rangs: r, longueur: l, origine: [x, 0, z], pente: D.pente, qualite: 0, graine: 60 + i }); if (v) { v.regler(d, c, null); voisins.push(v); } }); }
function champ() { lisieres(); if (V) V.liberer(); V = K.creer({ THREE: T3, scene: sc, camera: cam, modeles, rangs: KARO.rangs, longueur: KARO.longueur, origine: [KARO.x0, 0, 0], pente: D.pente, qualite: qualite() }); if (V && E.front > 0) V.couper(E.front); }
async function monter() {
  T3 = await import('three'); const [{ OrbitControls }, { GLTFLoader }, S1, S2] = await Promise.all([import('three/addons/controls/OrbitControls.js'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/objects/Sky.js').catch(() => ({})), import('three/addons/lights/SunLight.js').catch(() => ({}))]), q = qualite();
  r3 = new T3.WebGLRenderer({ canvas: $('c3'), antialias: true, powerPreference: 'high-performance' }); r3.setPixelRatio((window.KwFX_NETTETE ? KwFX_NETTETE.finesse([1, 1.3, 1.75][q]) : Math.min(devicePixelRatio || 1, [1, 1.3, 1.75][q]))); if (window.KwFX_NETTETE) KwFX_NETTETE.veiller(r3, { taille });
  sc = new T3.Scene(); sc.background = new T3.Color('#9fc8ea'); sc.fog = new T3.Fog('#bcd6ea', 800, 60000); cam = new T3.PerspectiveCamera(46, 1.6, .08, 90000); const ciel = new T3.HemisphereLight('#cfe2ff', '#5a5234', 1.0); soleil = new T3.DirectionalLight('#fff0d8', 3); renvoi = new T3.HemisphereLight('#fff7ea', '#a88f5c', .9); sc.add(ciel, soleil, soleil.target, renvoi);
  if (window.KwFX_CHAINE && S1.Sky && Q.get('chaine') !== '0') { try { R = KwFX_CHAINE.creer({ THREE: T3, renderer: r3, scene: sc, camera: cam, Sky: S1.Sky, SunLight: S2.SunLight, cascades: q ? { portee: [0, 45, 70][q] } : false, heure: 8.5, lumieres: [ciel, soleil], sol: false, rayon: 14, carte: [1024, 2048, 2048][q], brume: [700, 46000], nuages: .16, exposition: .4, vouteForce: .6, adaptation: false, profil: ['bas', 'moyen', 'haut'][q], image: { taa: false, fxaa: false, bloom: .04, ao: 0 } }); soleil = R.soleil; repos = soleil.intensity; } catch (e) { console.warn('chaîne de rendu', e); R = null; } }
  if (!R) { r3.toneMapping = T3.ACESFilmicToneMapping; r3.toneMappingExposure = .8; r3.shadowMap.enabled = true; soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); const c = soleil.shadow.camera; c.left = c.bottom = -16; c.right = c.top = 16; c.near = 1; c.far = 160; soleil.shadow.normalBias = .03; }
  const g = (await new GLTFLoader().loadAsync('kann.glb')).scene; modeles = {}; g.updateMatrixWorld(); g.children.slice().forEach(o => { modeles[o.name] = o; });
  D = await creerDecor({ T3, scene: sc, modeles, qualite: q, planche: modeles.touffe_a.material.map }); D.choisir(E.lieu); champ();
  ctrl = new OrbitControls(cam, $('scene')); ctrl.enableDamping = true; ctrl.dampingFactor = .08; ctrl.maxDistance = 70; ctrl.minDistance = .5; ctrl.maxPolarAngle = Math.PI * .72; ctrl.addEventListener('start', () => { vol = null; }); taille();
}
function taille() { if (!r3) return; const s = $('scene'), w = s.clientWidth || 640, h = s.clientHeight || 400; r3.setSize(w, h, false); const av = cam.aspect; cam.aspect = w / h; cam.updateProjectionMatrix(); if (D && E.pret && (av < 1) !== (cam.aspect < 1)) vue(E.vue, true); }
function avancer(dt) {
  if (E.temps) { const a = Math.floor(E.jour); E.jour += dt * 15; if (E.jour >= C.jours.length) { E.jour = C.jours.length; arreter(); } if (Math.floor(E.jour) !== a) { montrer(); trait(); } }
  if (E.front > 0 && !E.aCoupe) { E.front = Math.min(1, E.front + dt / 11); if (V) V.couper(E.front); D.regler({ coupe: E.front }); if (E.front >= 1) finCoupe(); }
  if (vol) { vol.t = Math.min(1, vol.t + dt / 2.2); const u = vol.t * vol.t * (3 - 2 * vol.t); cam.position.lerpVectors(vol.a, vol.b, u); cam.position.y += Math.sin(Math.PI * u) * Math.min(3.2, vol.a.distanceTo(vol.b) * .12); ctrl.target.lerpVectors(vol.c, vol.d, u); if (vol.t >= 1) vol = null; }
}
/* l'œil s'habitue à l'ombre quand on entre dans les rangs */
function habituer(dt) { const p = cam.position, H = V && E.front <= 0 ? K.tige(jourLa(), C.variete).longueur + .6 : 0, x = Math.min(p.x - KARO.x0 + .9, KARO.x0 + KARO.rangs * 1.5 - p.x) / 1.4, z = (-p.z + 1) / 2.5, y = (H - (p.y - D.y(p.x, p.z))) / .8, v = 1.15 * Math.max(0, Math.min(1, x)) * Math.max(0, Math.min(1, z)) * Math.max(0, Math.min(1, y)) * jourLa().prise, n = E.oeil + (v - E.oeil) * (dt > 0 && !E.pause ? Math.min(1, dt * 2.2) : 1); if (Math.abs(n - E.oeil) > .004) { E.oeil = n; lumiere(); } }
function dessiner(dt) { dt = dt || 0; avancer(dt); habituer(dt); ctrl.update(); const s = D.y(cam.position.x, cam.position.z) + .22; if (cam.position.y < s) cam.position.y = s; D.maj(dt); if (V) V.maj(dt, cam); voisins.forEach(v => v.maj(dt, cam)); if (R) { if (R.cadrer && !R.etat().cascades) R.cadrer([ctrl.target.x, D.y(ctrl.target.x, ctrl.target.z), ctrl.target.z], 14); R.maj(dt); R.rendre(); } else r3.render(sc, cam); E.images++; }
function boucle(t) { requestAnimationFrame(boucle); if (E.pause) { der = 0; return; } const dt = der ? Math.min(.05, (t - der) / 1000) : .016; der = t; dessiner(dt); tInfos += dt; if (tInfos > .4 && E.temps) { tInfos = 0; infos(); } }

/* ---------------------------------------------------------------- les commandes */
const option = (s, v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; s.append(o); };
Object.keys(K.lieux).forEach(k => option($('lieu'), k, K.lieux[k].nom + ' (' + K.lieux[k].alt + ' m)')); Object.keys(K.varietes).forEach(k => option($('variete'), k, k)); DEPARTS.forEach(d => option($('debut'), d[0], d[1])); $('debut').value = 'c9'; option($('essai'), '', 'Aucun essai'); ES.essais.forEach(e => option($('essai'), e.id, e.nom + ' · ' + e.variete));
VUES.forEach(([id, nom]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.vue = id; b.textContent = nom; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => vue(id)); $('vues').append(b); });
$('lieu').addEventListener('change', e => choisirLieu(e.target.value)); $('variete').addEventListener('change', e => { E.variete = e.target.value; sansEssai(); lancer({ variete: e.target.value }); dire(e.target.value + ' : ' + K.varietes[e.target.value].dit); }); $('debut').addEventListener('change', e => depart(e.target.value)); $('essai').addEventListener('change', e => choisirEssai(e.target.value));
$('jour').addEventListener('input', () => { arreter(); if (E.front > 0) debout(); jour(lire('jour')); infos(); }); $('arrose').addEventListener('change', () => { sansEssai(); const j = E.jour; lancer({ jour: j }); }); $('paille').addEventListener('change', () => { const j = E.jour; lancer({ jour: j }); });
$('heure').addEventListener('input', () => { ecrire(); lumiere(); }); $('vent').addEventListener('input', () => { ecrire(); lumiere(); }); $('bTemps').addEventListener('click', pousser); $('bCouper').addEventListener('click', couper); $('bRefaire').addEventListener('click', refaire);
$('bCopier').addEventListener('click', () => { const t = $('code').textContent, b = $('bCopier'), ok = () => { b.textContent = 'Code copié'; setTimeout(() => { b.textContent = 'Copier le code'; }, 1600); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, ok); else ok(); });
$('qualite').value = E.qualite; $('qualite').addEventListener('change', e => { const u = new URL(location.href); u.searchParams.set('qualite', e.target.value); u.searchParams.set('lieu', decorDe(E.lieu)); u.searchParams.set('jour', Math.round(E.jour)); location.href = u.toString(); });
new ResizeObserver(() => { taille(); if (C) courbe(); }).observe($('app'));
(async () => {
  try { E.pause = Q.get('pause') === '1'; if (K.lieux[Q.get('lieu')]) E.lieu = Q.get('lieu'); if (K.varietes[Q.get('variete')]) E.variete = Q.get('variete'); if (Q.get('jour')) E.jour = Math.max(1, Math.min(540, +Q.get('jour') || 300)); $('heure').value = Q.get('heure') ? +Q.get('heure') : AIR[E.lieu].heure; $('lieu').value = E.lieu; $('variete').value = E.variete; $('arrose').checked = !!K.lieu(E.lieu).arrose; calculer(); await monter(); if (Q.get('essai')) choisirEssai(Q.get('essai')); else { montrer(); lumiere(); infos(); } vue(Q.get('vue') || 'chemin', true); if (E.pause) dessiner(0); E.pret = true; } catch (e) { E.erreur = String(e && e.stack || e); console.error(e); $('notes').textContent = 'La scène 3D ne peut pas s\'ouvrir sur cet appareil (' + (e && e.message || e) + ').'; return; }
  requestAnimationFrame(boucle);
})();
/* le Directeur d'effets et les tests pilotent le labo par ici */
window.KwKannLabo = { pret: () => E.pret, erreur: () => E.erreur, lieu: choisirLieu, variete: v => { $('variete').value = v; $('variete').dispatchEvent(new Event('change')); }, depart: id => { $('debut').value = id; depart(id); }, essai: id => { $('essai').value = id || ''; choisirEssai(id); }, jour: j => { arreter(); if (E.front > 0) debout(); jour(j); infos(); }, pousser, couper, repousser, refaire, vue, dessiner, avancer, lumiere, front: v => { E.front = v; E.coupe = E.coupe || jourLa(); E.aCoupe = v >= 1; if (V) V.couper(v); montrer(); }, pause: v => { E.pause = !!v; }, champ: () => V, camera: () => cam, controles: () => ctrl, chaine: () => R, rendu: () => r3, scene: () => sc, decor: () => D, culture: () => C, vues: () => VUES.map(v => v[0]),
  poser: (n, v) => { const e = $(n); if (!e) return; if (e.type === 'checkbox') { e.checked = !!v; e.dispatchEvent(new Event('change')); } else { e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input')); } },
  etat: () => { const d = jourLa(); return { actif: !!V, lieu: E.lieu, variete: E.variete, jour: Math.round(E.jour), date: K.dateDe(d.an).texte, essai: E.essai, front: E.front, coupe: E.aCoupe, repousse: E.repousse, temps: E.temps, vue: E.vue, heure: lire('heure'), vent: lire('vent'), frais: d.frais, richesse: d.richesse, sucre: d.sucre, longueur: K.tige(d, C.variete).longueur, tiges: d.tiges, reserve: d.reserve, compte: V ? V.compte : null, chaine: !!R, qualite: qualite(), images: E.images, triangles: r3 ? r3.info.render.triangles : 0 }; } };
