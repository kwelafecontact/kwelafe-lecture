/* labo-temps.js : le temps qu'il fait et le sol du labo Plante 3D, avec la vraie pluie du labo Pluie (KwFX_PLUIE, KwFX_METEO) et KwFX_PLANTES_MILIEU.
 * Une seule météo, une seule pluie, une seule lumière pour les plantes vivantes et les plantes à fleurs. ?milieu=0 rend le labo d'avant. */
window.KwLaboTemps = (() => {
const $ = s => document.querySelector(s), borne = (x, a, b) => x < a ? a : x > b ? b : x, MI = window.KwFX_PLANTES_MILIEU, PL = window.KwFX_PLUIE;
const voulu = () => !!(MI && PL && window.KwFX_METEO) && !/[?&]milieu=0/.test(location.search);
/* sols photographiés (ambientCG, CC0) : image, mètres ; terre au pied : idem */
const SOLS = { herbe: ['gazon', 1.6, 'terre-rouge', 2], 'sable-clair': ['sable', 2, null, 2], basalte: ['rocher', 2.4, null, 2], gratons: ['gratons', 1.2, null, 1.2] };
async function creerTemps(ctx) {
  const { THREE, GLTFLoader, scene, cam, renderer, rendu, hemi } = ctx, qualite = () => { const R = rendu(), p = R ? R.profil : 'moyen'; return { bas: 0, moyen: 1, haut: 2, cine: 2 }[p] == null ? 1 : { bas: 0, moyen: 1, haut: 2, cine: 2 }[p]; };
  const E = { gris: 0, but: 0, R: 0, vent: 1, cle: '', sol: null, foret: null, q: qualite(), lent: 1, allege: 0, mt: 0, mn: 0 }, W = {}; let P = null, M = null, S = null, O = null, solDe = null, monterSechage = null;
  monterSechage = m => { m.sechage = 20; };
  const VR = window.KwFX_PLANTES_RENDU, voile = new THREE.HemisphereLight('#dfe4e6', '#59603f', 0); scene.add(voile);   /* sous un ciel couvert, la lumière vient de partout */
  function monter() { if (P) P.liberer(); if (M) M.liberer(); E.q = qualite(); P = PL.creer({ THREE, scene, camera: cam, qualite: E.q, sol: 0 }); M = MI.creer({ THREE, scene, qualite: E.q, uniformes: P && P.uniformes }); monterSechage(M); if (P) { P.abri({ centre: [0, 2, 0], rayon: 9 }); P.objet.userData.kwSansAbri = true; } }
  monter(); W.milieu = () => M; W.pluie = () => P; W.etat = () => ({ gris: E.gris, pluie: P && P.etat(), milieu: M.etat(), sol: solDe });
  W.refaire = () => { if (qualite() !== E.q) { monter(); const d = E.der; solDe = null; if (d) W.sol(d); E.cle = ''; return true; } return false; };
  /* le sol suit la plante : quel sol, quelle taille de vue, quelle terre au pied */
  W.sol = async function (d) {
    E.der = d; arbres(); const cle = [d.sol, Math.round(d.vue * 4), Math.round((d.pied || 0) * 10), !!d.nu, E.q, E.allege].join(); if (cle === solDe) return; solDe = cle;
    try { S = S || await window.KwFX_SOLS.charger({ THREE, base: '../fontaine-labo/sols/', unite: 1 }); O = O || await VR.charger({ THREE, GLTFLoader, url: 'modeles/milieu.glb' }); } catch (e) { console.warn('sol', e); } if (cle !== solDe) return; const s = SOLS[d.sol] || SOLS.herbe, herbe = d.sol === 'herbe' || !SOLS[d.sol], v = borne(d.vue, .5, 9);
    if (S) { const m = M.sol({ image: S.carreau(s[0], 1024), metres: s[1], terre: s[2] && d.pied ? S.carreau(s[2], 1024) : null, metresTerre: s[3], rayon: d.pied || 0, matiere: herbe ? 'feuille' : d.sol === 'sable-clair' ? 'terre' : 'pierre', grain: herbe ? 1 : .2, teinte: herbe ? [1.10, 1.02, .66] : d.sol === 'gratons' ? [1.5, 1.42, 1.34] : d.sol === 'basalte' ? [2.5, 2.25, 2.0] : null }); if (P) P.mouiller(m.material, { boit: herbe ? .75 : .9, lisse: herbe ? .22 : .35 }); }
    M.gazon({ organes: O, nu: !herbe, rayon: borne(v * 4.2, 2.6, 26), part: borne(.55 + v * .12, .6, 1) * [1, .6, .35][E.allege], fin: v < 2.2, taille: borne(v / 2.6, 1, 1.9), sauf: herbe ? (d.pied || 0) * .97 : 0, cailloux: d.nu ? 0 : herbe ? (d.pied ? 46 : 0) : 90, x: 0, semis: herbe ? d.pied : v * 1.4, gros: herbe ? 1 : 1.5 }); if (P && M.matierePierre) P.mouiller(M.matierePierre, { boit: .9, lisse: .5 }); M.groupe.visible = true; if (P) P.abri({ centre: [0, Math.max(1, d.haut || 2) * .5, 0], rayon: borne((d.haut || 2) * 1.6 + 1.5, 3, 15) }); };
  W.montrerSol = b => { M.montrer(b); };
  W.abri = () => { if (P) P.abri({}); };
  /* au loin : les photos des vrais arbres de l'île (réserve), pour que la plante ne soit plus seule devant l'horizon */
  W.foret = async function (res) { try { const f = await res.foret(520, { fog: true }), L = [], ids = ['tan-rouge', 'filao', 'tan-rouge', 'flamboyant', 'tan-rouge'].filter(i => f.noms.indexOf(i) >= 0), or = (i, k) => (i * k) % 1; for (let i = 0; i < 460; i++) { const r = 62 + 85 * Math.pow((i + .5) / 460, .8), a = i * 2.399963 + .13 * Math.sin(i); if (Math.sin(a * 2 + 1.1) * .5 + Math.sin(a * 5) * .3 > .52) continue; L.push([r * Math.cos(a), -.15, r * Math.sin(a), ids[(i * 5 + (i / 4 | 0)) % ids.length], .55 + .45 * or(i, .618), a * 3, -(.72 + .4 * or(i, .4142))]); } f.poser(L); f.objet.renderOrder = -1; f.objet.userData.kwSansAbri = true; scene.add(f.objet); E.foret = f; arbres(); E.cle = ''; } catch (e) { console.warn('arbres au loin', e); } };
  const arbres = () => { if (E.foret) E.foret.objet.visible = E.arbres !== false && !(E.der && /basalte|gratons/.test(E.der.sol)); };   /* pas d'arbres sur les coulées */
  W.montrerForet = b => { E.arbres = b; arbres(); };
  /* pluie de 0 à 1 (0 à 60 mm par heure), vent en m/s ; le ciel se couvre avant, se découvre après */
  function lumiere(heure) {
    const R = rendu(); if (!R || !R.soleil) return; const g = E.gris, cle = [heure.toFixed(2), Math.round(g * 14), R.profil].join(); const l = R.soleil;
    if (E.cle !== cle || R !== E.R0 || (l.userData.kwF != null && Math.abs(l.intensity - l.userData.kwF) > 1e-5)) { E.cle = cle; E.R0 = R; R.regler({ heure, nuages: .32 + .68 * g, exposition: E.expo + (.40 - E.expo) * g }); voile.intensity = 1.7 * g * (.35 + .65 * Math.max(0, KwFX_PLATEAU.soleilDe(heure).direction[1])); l.userData.kw0 = l.intensity; l.intensity = l.userData.kw0 * (1 - .97 * Math.pow(borne(g * 1.25, 0, 1), .8)); l.userData.kwF = l.intensity; scene.environmentIntensity = .2 + .26 * g; if (scene.fog) E.fogC = scene.fog.color.toArray(); }
    const d = KwFX_PLATEAU.soleilDe(heure).direction, k = (.35 + .65 * Math.max(0, d[1])) * 1.9, cs = [l.color.r * l.intensity, l.color.g * l.intensity, l.color.b * l.intensity], gr = [k * .74, k * .80, k * .86], hor = [k * .80, k * .88, k * .99].map((x, i) => x * (1 - g) + gr[i] * g), haut = [k * .24, k * .46, k * .86].map((x, i) => x * (1 - g) + gr[i] * .72 * g);
    if (P) P.lumiere({ soleil: d, couleur: cs.map(x => x / Math.PI), ciel: haut, horizon: hor, sol: [k * .10, k * .15, k * .05] }); if (E.foret) E.foret.lumiere(new THREE.Color(...hor.map((x, i) => Math.min(3, x * .42 + cs[i] * .13))));
    if (scene.fog && scene.fog.isFog) { E.fog = E.fog || [scene.fog.near, scene.fog.far]; const vis = P && g > .3 ? Math.min(P.etat().visibilite, 9000) : 9000; scene.fog.near = E.fog[0] * (1 - .8 * g); scene.fog.far = Math.min(E.fog[1], borne(vis * .4, 70, E.fog[1])); } }
  W.exposition = e => { E.expo = e; E.cle = ''; }; E.expo = .38;
  W.oublier = () => { E.fog = null; E.cle = ''; };   /* la chaîne de rendu vient d'être remontée */
  /* l'appareil peine (moins de 26 images par seconde pendant quatre secondes) : moins de gazon, jamais plus ensuite. ?allege=0 pour l'interdire */
  const veille = !/[?&]allege=0/.test(location.search); let avant = 0;
  function veiller() { const t = performance.now(), d = t - avant; avant = t; if (!veille || E.allege > 1 || document.hidden || !(d < 1500)) { return; } E.mt += d; E.mn++; if (E.mt > 4000) { if (E.mn / E.mt * 1000 < 26) { E.allege++; if (E.der) W.sol(E.der); } E.mt = E.mn = 0; } }
  W.maj = function (dt, o) {
    if (!o.but) veiller();
    const R = o.pluie <= .005 ? 0 : 60 * o.pluie; E.R = R; E.but = R > 0 ? borne(.62 + o.pluie * .5, 0, 1) : 0; const v = o.but === 'net' ? 1 : 1 - Math.exp(-dt / (E.but > E.gris ? 1.4 : 4.5)); E.gris += (E.but - E.gris) * v; if (Math.abs(E.but - E.gris) < .004) E.gris = E.but;
    const dir = o.direction == null ? 1.1 : o.direction, genre = R < 6 ? 'continue' : 'orage', vs = PL.ventSol(o.vent, 2.5), tombe = E.gris > .25 ? R : 0; M.regler({ vent: o.vent, direction: dir, pluie: tombe, genre }); E.d = o.distance || 5; if (P) { P.uniformes.uPresque.value = borne(E.d * .55, 0, .9); P.impacts = E.d > 2.6; P.regler({ intensite: tombe, vent: [Math.cos(dir) * vs, Math.sin(dir) * vs], genre, plafond: borne(E.gris * 1.2 - .25, 0, .92) }); P.ralenti = E.lent; P.maj(dt); } M.maj(dt * E.lent, cam); E.tl = (E.tl || 0) + dt; if (E.tl > .12 || E.gris !== E.but) { E.tl = 0; lumiere(o.heure); } if (P) P.temps = M.sechage; };
  W.dessiner = function () { M.dessiner(renderer, cam); if (P) P.preparer(renderer, scene, cam); };
  W.lent = x => { E.lent = x; }; W.sechage = x => { M.sechage = x; };
  return W;
}
return { creerTemps, voulu };
})();
