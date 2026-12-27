/*!
 * KwFX Météo v1.2 « Lo tan » (15 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Un seul chef d'orchestre pour toute la météo des jeux Kwélafé. Avant ce module, chaque effet avait sa météo à lui
 * (fx.meteo, fx.paysage().meteo, fx.lagonOrage, fx.averse, fx.brouillard, fx.eauClaire, fx.champ, KwClimat) et rien ne
 * les accordait. Ici, une simulation unique fait évoluer le temps qu'il fait, et pilote tous ces effets à la fois.
 *
 *   const M = KwFX_METEO.creer({ graine: 974, heure: 9, jour: 349, altitude: 0, cote: 'ouest' });
 *   M.avancer(dt);                       // dt en secondes réelles ; par défaut 1 seconde = 1 minute de l'île
 *   const e = M.etat();                  // nuages, pluie (mm/h), vent (km/h), rafale, brume, orage, température, humidité,
 *                                        // pression, sol mouillé, flaques, arc-en-ciel, visibilité, lumière, alerte...
 *   M.forcer('avalasse', { duree: 60 }); // un type de temps choisi, 60 minutes de l'île, puis retour à l'automatique
 *   M.cyclone({ rafales: 210 });         // scénario complet : pré-alerte, orange, rouge, violette, œil, sauvegarde
 *   M.prevision(4);                      // les prochains temps : la prévision est le vrai programme, pas une invention
 *   M.sur('eclair', q => ...);           // événements : changement, eclair, tonnerre, averse, eclaircie, arcenciel, alerte
 *   const c = KwFX_METEO.calque(canvas, M, { qualite: 'auto', sol: 0.86, arcX: 0.3 });   // pluie, impacts, flaques, brume, éclairs, arc-en-ciel
 *   c.rendre(dt);                        // ou c.demarrer() pour une boucle limitée à 30 images par seconde
 *   KwFX_METEO.piloter(M, { fx, paysage, orage, averse, eauClaire, champ });  // les effets existants suivent la même météo
 *   const amb = KwFX_METEO.ambiance(M, { fichiers: 'kwfx-sons/biblio/meteo/' });  // six bruitages ElevenLabs ; sans eux, son fabriqué par le module
 *   bouton.onclick = () => amb.demarrer();  // puis amb.maj(dt) à chaque image
 *
 * Niveau de preuve : les enchaînements viennent de règles de physique simplifiées (pas de pluie sans nuage, pas d'éclair
 * sans convection, le tonnerre arrive 3 secondes par kilomètre, l'arc-en-ciel demande un soleil à moins de 42°).
 * Les seuils de pluie, les phases d'alerte cyclonique et le climat de l'île sont sourcés (voir SAVOIR.sources) ;
 * les réglages chiffrés de chaque type de temps sont des « repères » d'artiste, à faire valider avant un usage scolaire.
 * Ce n'est pas un modèle de prévision. Rien n'est mesuré sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.4', RAD = Math.PI / 180;
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function vers(v, cible, dt, tau) { return v + (cible - v) * (1 - Math.exp(-dt / tau)); }
  function alea(graine) { var s = (graine >>> 0) || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hach(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function bruit(x) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return hach(i) * (1 - f) + hach(i + 1) * f; }
  function fbm(x) { return bruit(x) * 0.55 + bruit(x * 2.1 + 17) * 0.28 + bruit(x * 4.3 + 41) * 0.17; }

  /* ============ 1. Les types de temps ============ */
  /* couv : part du ciel couverte. pluie : mm/h. vent : km/h moyen. raf : rafales (multiplie le vent). brume : 0 à 1.
   * conv : convection (éclairs). dp : écart de pression en hPa. duree : minutes de l'île [min, max]. Valeurs « repère ». */
  var TEMPS = {
    beau:      { nom: 'Beau temps', kreol: 'Bo tan', couv: 0.08, pluie: 0, vent: 12, raf: 1.25, brume: 0, conv: 0, dp: 2, duree: [90, 240] },
    alize:     { nom: 'Alizé soutenu', kreol: 'Van lalizé', couv: 0.3, pluie: 0, vent: 38, raf: 1.5, brume: 0, conv: 0, dp: 3, duree: [90, 240] },
    nuageux:   { nom: 'Ciel nuageux', kreol: 'Lo tan lé kouvèr', couv: 0.66, pluie: 0, vent: 16, raf: 1.3, brume: 0.05, conv: 0, dp: 0, duree: [60, 180] },
    brume:     { nom: 'Brouillard des Hauts', kreol: 'Brouyar', couv: 0.8, pluie: 0.2, vent: 5, raf: 1.1, brume: 0.85, conv: 0, dp: 0, duree: [45, 150] },
    farine:    { nom: 'Pluie fine', kreol: 'Farine la pli', couv: 0.86, pluie: 1.2, vent: 9, raf: 1.2, brume: 0.3, conv: 0, dp: -1, duree: [30, 120] },
    averse:    { nom: 'Averse', kreol: 'In lavèrs', couv: 0.76, pluie: 8, vent: 22, raf: 1.5, brume: 0.12, conv: 0.05, dp: -1, duree: [10, 35] },
    pluie:     { nom: 'Pluie continue', kreol: 'La pli i tonm', couv: 0.95, pluie: 6, vent: 18, raf: 1.3, brume: 0.2, conv: 0, dp: -3, duree: [60, 200] },
    avalasse:  { nom: 'Fortes pluies', kreol: 'Lavalas', couv: 1, pluie: 45, vent: 30, raf: 1.5, brume: 0.4, conv: 0.15, dp: -6, duree: [30, 120] },
    grain:     { nom: 'Grain passager', kreol: 'In grin', couv: 0.92, pluie: 25, vent: 55, raf: 1.7, brume: 0.2, conv: 0.1, dp: -2, duree: [6, 18] },
    orage:     { nom: 'Orage', kreol: 'Loraz', couv: 1, pluie: 35, vent: 40, raf: 1.8, brume: 0.25, conv: 1, dp: -5, duree: [20, 60] },
    ventFort:  { nom: 'Vent fort', kreol: 'Gro van', couv: 0.5, pluie: 0.4, vent: 75, raf: 1.5, brume: 0, conv: 0, dp: -4, duree: [60, 180] },
    cyclone:   { nom: 'Cyclone', kreol: 'Siklone', couv: 1, pluie: 80, vent: 150, raf: 1.4, brume: 0.45, conv: 0.35, dp: -45, duree: [120, 300] },
    oeil:      { nom: 'Œil du cyclone', kreol: 'Zië siklone', couv: 0.35, pluie: 0, vent: 10, raf: 1.2, brume: 0.1, conv: 0, dp: -60, duree: [20, 45] },
    eclaircie: { nom: 'Éclaircie après la pluie', kreol: 'Lo tan i lèv', couv: 0.4, pluie: 0, vent: 12, raf: 1.25, brume: 0.08, conv: 0, dp: 1, duree: [20, 60] }
  };
  Object.keys(TEMPS).forEach(function (k) { TEMPS[k].id = k; });

  /* Intensité de la pluie (source : Techniques de l'ingénieur, Mesures en météorologie) : faible sous 2,5 mm/h, forte au-dessus de 10. */
  function classePluie(mmh) { return mmh < 0.05 ? { id: 'aucune', nom: 'pas de pluie' } : mmh < 2.5 ? { id: 'faible', nom: 'pluie faible' } : mmh <= 10 ? { id: 'moderee', nom: 'pluie modérée' } : mmh < 40 ? { id: 'forte', nom: 'pluie forte' } : { id: 'diluvienne', nom: 'pluie diluvienne' }; }
  /* Échelle de Beaufort (km/h, bornes hautes de chaque force). */
  var BEAUFORT = [[1, 'calme'], [5, 'très légère brise'], [11, 'légère brise'], [19, 'petite brise'], [28, 'jolie brise'], [38, 'bonne brise'], [49, 'vent frais'], [61, 'grand frais'], [74, 'coup de vent'], [88, 'fort coup de vent'], [102, 'tempête'], [117, 'violente tempête'], [1e9, 'ouragan']];
  function beaufort(kmh) { for (var i = 0; i < BEAUFORT.length; i++) if (kmh <= BEAUFORT[i][0]) return { force: i, nom: BEAUFORT[i][1] }; return { force: 12, nom: 'ouragan' }; }

  /* Alerte cyclonique à La Réunion (source : préfecture et Météo-France, dispositif ORSEC cyclones, cinq niveaux). */
  var ALERTES = {
    jaune:      { id: 'jaune', nom: 'Pré-alerte jaune cyclonique', consigne: 'Je m\'informe et j\'anticipe.', couleur: '#f2c200' },
    orange:     { id: 'orange', nom: 'Alerte orange cyclonique', consigne: 'Je me prépare : danger dans les 24 heures. Écoles et crèches fermées.', couleur: '#f08a1c' },
    rouge:      { id: 'rouge', nom: 'Alerte rouge cyclonique', consigne: 'Je me confine : danger imminent. Circulation interdite.', couleur: '#d92b2b' },
    violette:   { id: 'violette', nom: 'Alerte violette cyclonique', consigne: 'Je reste confiné : danger exceptionnel, même les secours ne sortent plus.', couleur: '#7a3bb8' },
    sauvegarde: { id: 'sauvegarde', nom: 'Phase de sauvegarde', consigne: 'La menace s\'éloigne mais il reste des dangers : je me tiens informé des consignes.', couleur: '#2f7fb8' }
  };

  /* Températures moyennes du littoral, minimum et maximum par mois (reprises de ile/reunion-data.js, source « climat »). */
  var T_COTE = [[25, 33], [25, 33], [25, 33], [24, 32], [22, 30], [20, 29], [20, 28], [19, 28], [20, 28], [21, 29], [22, 31], [24, 32]];
  var LATITUDE = -21.1;

  function soleil(heure, jour) {
    var lat = LATITUDE * RAD, decl = -23.44 * RAD * Math.cos(2 * Math.PI * (jour + 10) / 365), H = 15 * (heure - 12) * RAD;
    var sinEl = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(H);
    return { elevation: Math.asin(borne(sinEl, -1, 1)) / RAD, matin: heure < 12 };
  }
  function moisDe(jour) { return Math.min(11, Math.floor((((jour - 1) % 365) + 365) % 365 / 30.42)); }
  function saisonDe(jour) { var m = moisDe(jour) + 1; return (m === 12 || m <= 4) ? 'ete' : 'hiver'; }

  /* ============ 2. La simulation ============ */
  function creer(o) {
    o = o || {};
    var rnd = alea(o.graine == null ? 974 : o.graine), ecoute = {}, file = [], tonnerres = [];
    var S = {
      t: 0, heure: o.heure == null ? 9 : o.heure, jour: o.jour == null ? 349 : o.jour, altitude: o.altitude || 0, cote: o.cote === 'est' ? 'est' : 'ouest',
      echelle: o.echelle == null ? 60 : o.echelle,            /* secondes de l'île par seconde réelle */
      temps: 'beau', reste: 0, manuel: false, alerte: null, phase: null,
      couv: 0.1, pluie: 0, vent: 12, rafale: 0, ventDir: 112, brume: 0, conv: 0, dp: 0,
      temperature: 26, humidite: 0.65, pression: 1015, sol: 0, flaques: 0, cumul: 0, arc: 0, eclair: 0, mer: 0.6, lumiere: 1, visibilite: 30,
      pleuvait: false, arcVu: false, eclairs: 0
    };
    function emettre(nom, q) { (ecoute[nom] || []).slice().forEach(function (f) { try { f(q, api); } catch (e) { /* un écouteur ne casse jamais la météo */ } }); }

    /* Le temps suivant, choisi selon la saison, le versant, l'altitude et l'heure : c'est une chaîne de Markov très simple. */
    function tirer(prec) {
      var ete = saisonDe(S.jour) === 'ete', est = S.cote === 'est', hauts = S.altitude >= 800, h = S.heure, aprem = h >= 11.5 && h <= 17.5, nuit = h < 6 || h > 19;
      var P = { beau: 5, alize: ete ? 1.5 : 4, nuageux: 3, averse: 1.2, farine: 0.6, pluie: 0.5, grain: 0.5, orage: 0.15, avalasse: 0.08, brume: 0.05, ventFort: 0.15, eclaircie: 0 };
      if (ete) { P.averse *= 2; P.pluie *= 2.5; P.orage *= 4; P.avalasse *= 4; P.grain *= 1.5; }
      if (est) { P.averse *= 2.2; P.pluie *= 2.2; P.farine *= 2; P.nuageux *= 1.5; P.beau *= 0.6; } else { P.beau *= 1.5; P.pluie *= 0.5; }
      if (S.altitude >= 400 && aprem) { P.nuageux *= 2.5; P.averse *= 2; P.beau *= 0.35; P.orage *= ete ? 2 : 1; }   /* les nuages montent sur les pentes l'après-midi */
      if (hauts) { P.brume = aprem ? 4 : nuit ? 0.3 : 1; P.farine *= 2; }
      if (nuit && S.cote === 'ouest') { P.beau *= 2; P.averse *= 0.4; P.orage *= 0.4; }                                 /* la nuit, le ciel se dégage sous le vent */
      if (prec && TEMPS[prec].pluie >= 5) P.eclaircie = 6;                                                               /* après la pluie, souvent une éclaircie */
      if (prec) P[prec] = (P[prec] || 0) * 0.25;
      var tot = 0, k; for (k in P) tot += P[k];
      var x = rnd() * tot; for (k in P) { x -= P[k]; if (x <= 0) return k; }
      return 'beau';
    }
    function dureeDe(id) { var d = TEMPS[id].duree; return Math.round(d[0] + rnd() * (d[1] - d[0])); }
    function remplir() { var prec = file.length ? file[file.length - 1].temps : S.temps; while (file.length < 6) { var id = tirer(prec); file.push({ temps: id, duree: dureeDe(id), auto: true }); prec = id; } }
    function suivant() {
      remplir();
      var f = file.shift(), avant = S.temps; S.manuel = !f.auto;
      S.temps = f.temps; S.reste = f.duree; S.cible = f.mods ? Object.assign({}, TEMPS[f.temps], f.mods) : TEMPS[f.temps]; S.phase = f.phase || null;
      if (f.alerte !== undefined && f.alerte !== S.alerte) { S.alerte = f.alerte; emettre('alerte', { alerte: S.alerte ? ALERTES[S.alerte] : null }); }
      if (f.temps !== avant) emettre('changement', { de: avant, vers: f.temps, nom: TEMPS[f.temps].nom, duree: f.duree });
      remplir();
    }

    function avancer(dtReel) {
      dtReel = borne(dtReel || 0, 0, 0.5); if (!dtReel) return api;
      var dt = dtReel * S.echelle, dm = dt / 60;                 /* dt : secondes de l'île ; dm : minutes de l'île */
      S.t += dtReel; S.heure += dt / 3600; while (S.heure >= 24) { S.heure -= 24; S.jour = S.jour % 365 + 1; }
      if (!S.cible) { S.cible = TEMPS[S.temps]; S.reste = S.reste || dureeDe(S.temps); remplir(); }
      S.reste -= dm; if (S.reste <= 0) suivant();
      var C = S.cible, so = soleil(S.heure, S.jour);

      /* nuages d'abord, la pluie ensuite : il ne pleut que sous un ciel assez chargé */
      S.couv = vers(S.couv, C.couv, dm, 9);
      var porte = lisse(0.55, 0.86, S.couv), cibleP = C.pluie * porte * (0.75 + 0.5 * fbm(S.t * 0.07 + 5));
      S.pluie = Math.min(vers(S.pluie, cibleP, dm, cibleP > S.pluie ? 3 : 4), 130 * porte * porte); if (S.pluie < 0.02) S.pluie = 0;
      S.conv = vers(S.conv, C.conv * porte, dm, 6);
      S.dp = vers(S.dp, C.dp, dm, 25);

      /* vent : moyenne lente, rafales rapides (en temps réel pour que l'œil les voie) */
      S.vent = vers(S.vent, C.vent, dm, 7);
      var g = fbm(S.t * 0.35) * 0.65 + fbm(S.t * 1.3 + 9) * 0.35;
      S.rafale = S.vent * (C.raf - 1) * lisse(0.45, 0.85, g) * 1.6;
      var dirCible = S.temps === 'cyclone' || S.temps === 'oeil' ? 112 + (S.t * 0.8) % 360 : 112 + (fbm(S.t * 0.02 + 3) - 0.5) * 50 + (S.heure > 10 && S.heure < 17 && S.vent < 20 ? 25 : 0);
      S.ventDir = (S.ventDir + ((((dirCible - S.ventDir) % 360) + 540) % 360 - 180) * (1 - Math.exp(-dm / 10)) + 360) % 360;

      /* température : cycle du jour (maximum vers 13 h), mois, altitude (0,6 °C par 100 m), nuages et pluie qui rafraîchissent */
      var mm = T_COTE[moisDe(S.jour)], jourK = 0.5 + 0.5 * Math.cos((S.heure - 13.5) / 24 * 2 * Math.PI);
      var Tc = mix(mm[0], mm[1], jourK * (1 - 0.45 * S.couv)) - S.altitude * 0.006 - Math.min(3, S.pluie * 0.12) - (S.cote === 'est' ? 0.5 : 0);
      S.temperature = vers(S.temperature, Tc, dm, 20);
      var Hc = borne((S.cote === 'est' ? 0.74 : 0.62) + (1 - jourK) * 0.12 + S.couv * 0.1 + lisse(0, 6, S.pluie) * 0.2 + (S.altitude >= 800 ? 0.08 : 0), 0.3, 1);
      S.humidite = vers(S.humidite, Hc, dm, 15);
      /* brouillard : celui du type de temps, plus celui qui se forme seul quand l'air est saturé et le vent faible (Hauts, petit matin) */
      var sature = lisse(0.9, 0.99, S.humidite) * lisse(22, 6, S.vent) * (S.altitude >= 600 ? 0.6 : 0.2);
      S.brume = vers(S.brume, borne(Math.max(C.brume, sature) + lisse(8, 60, S.pluie) * 0.25, 0, 1), dm, 8);
      /* pression : écart du type de temps, plus la marée barométrique des tropiques (deux bosses par jour, vers 10 h et 22 h) */
      S.pression = 1015 + S.dp + 1.2 * Math.cos((S.heure - 10) / 12 * 2 * Math.PI) - S.altitude * 0.115;

      /* lumière, sol, flaques, cumul */
      var jourLum = lisse(-6, 12, so.elevation);
      S.lumiere = borne(jourLum * (1 - 0.62 * S.couv * (0.6 + 0.4 * lisse(0, 20, S.pluie))), 0.02, 1);
      S.cumul += S.pluie * dt / 3600;
      var seche = (0.004 + 0.03 * S.lumiere * (1 - S.couv * 0.6) + S.vent * 0.0004) * (1.2 - S.humidite);
      S.sol = borne(S.sol + (lisse(0.2, 4, S.pluie) * 0.5 - seche * (1 - lisse(0, 2, S.pluie))) * dm, 0, 1);
      S.flaques = borne(S.flaques + (S.pluie > 4 ? (S.pluie - 4) * 0.004 : -(0.006 + seche * 0.5)) * dm, 0, 1);
      S.visibilite = borne(30 * Math.pow(1 - S.brume * 0.98, 3) / (1 + S.pluie * 0.12), 0.05, 30);
      S.mer = borne(0.5 + Math.pow((S.vent + S.rafale * 0.3) / 100, 1.5) * 7 + (S.temps === 'oeil' ? 4 : 0), 0.3, 12);

      /* arc-en-ciel : soleil bas (moins de 42°), de la pluie, et du soleil direct qui passe quand même */
      var direct = jourLum * (1 - lisse(0.55, 0.95, S.couv)), goutte = Math.max(lisse(0, 2, S.pluie), S.sol * 0.5 * (S.temps === 'eclaircie' ? 1 : 0));
      var arcC = so.elevation > 1 && so.elevation < 42 ? borne(direct * goutte * 2.2, 0, 1) : 0;
      S.arc = vers(S.arc, arcC, dm, 4);
      if (S.arc > 0.25 && !S.arcVu) { S.arcVu = true; emettre('arcenciel', { force: S.arc, cote: so.matin ? 'ouest' : 'est' }); } else if (S.arc < 0.08) S.arcVu = false;

      /* averse qui commence, éclaircie qui revient */
      var pleut = S.pluie > 0.5;
      if (pleut && !S.pleuvait) emettre('averse', { pluie: S.pluie, temps: S.temps }); else if (!pleut && S.pleuvait && S.pluie < 0.1) emettre('eclaircie', { cumul: S.cumul });
      if (pleut || S.pluie < 0.1) S.pleuvait = pleut;

      /* éclairs : tirage de Poisson en temps réel, tonnerre en retard de 3 s par kilomètre (son à 340 m/s) */
      S.eclair = Math.max(0, S.eclair - dtReel * 3.5);
      var taux = S.conv * (o.frequence || 0.16);
      if (taux > 0 && rnd() < taux * dtReel) {
        var km = 0.4 + rnd() * rnd() * 14, q = { distance: Math.round(km * 10) / 10, retard: km / 0.34, force: borne(1.1 - km / 16, 0.25, 1), x: rnd(), triple: rnd() < 0.3, graine: Math.floor(rnd() * 1e6) };
        S.eclair = q.force; S.eclairs++; tonnerres.push({ dans: Math.min(q.retard, o.retardMax || 8), q: q }); emettre('eclair', q);
      }
      for (var i = tonnerres.length - 1; i >= 0; i--) { tonnerres[i].dans -= dtReel; if (tonnerres[i].dans <= 0) { emettre('tonnerre', tonnerres[i].q); tonnerres.splice(i, 1); } }
      return api;
    }

    function etat() {
      var so = soleil(S.heure, S.jour), rafK = S.vent + S.rafale, cp = classePluie(S.pluie), bf = beaufort(S.vent);
      var nP = borne(Math.log(1 + S.pluie) / Math.log(51), 0, 1.4), nV = borne(rafK / 120, 0, 1.5);
      return {
        temps: S.temps, nom: (S.cible || TEMPS[S.temps]).nom, kreol: TEMPS[S.temps].kreol, phase: S.phase, reste: Math.max(0, Math.round(S.reste)), manuel: S.manuel,
        heure: S.heure, jour: S.jour, saison: saisonDe(S.jour), altitude: S.altitude, cote: S.cote,
        nuages: S.couv, pluie: S.pluie, pluieClasse: cp.id, pluieNom: cp.nom, cumul: S.cumul,
        vent: S.vent, rafale: rafK, ventDir: S.ventDir, beaufort: bf.force, ventNom: bf.nom,
        brume: S.brume, orage: S.conv, eclair: S.eclair, eclairs: S.eclairs,
        temperature: S.temperature, humidite: S.humidite, pression: S.pression, visibilite: S.visibilite, mer: S.mer,
        sol: S.sol, flaques: S.flaques, arc: S.arc, lumiere: S.lumiere, soleil: so.elevation, nuit: so.elevation < -6,
        alerte: S.alerte, alerteNom: S.alerte ? ALERTES[S.alerte].nom : null, consigne: S.alerte ? ALERTES[S.alerte].consigne : null,
        n: { pluie: nP, vent: nV, nuages: S.couv, brume: S.brume, nuit: 1 - lisse(-8, 8, so.elevation), sombre: 1 - S.lumiere }   /* valeurs 0 à 1 prêtes pour les effets */
      };
    }
    function bulletin() {
      var e = etat(), p = [e.nom + ' (' + e.kreol + ')'];
      p.push(e.pluie > 0.05 ? e.pluieNom + ', ' + (e.pluie < 10 ? e.pluie.toFixed(1) : Math.round(e.pluie)) + ' mm/h' : 'pas de pluie');
      p.push('vent ' + Math.round(e.vent) + ' km/h (' + e.ventNom + '), rafales ' + Math.round(e.rafale) + ' km/h');
      p.push(Math.round(e.temperature) + ' °C, humidité ' + Math.round(e.humidite * 100) + ' %, ' + Math.round(e.pression) + ' hPa');
      if (e.brume > 0.3) p.push('visibilité ' + (e.visibilite < 1 ? Math.round(e.visibilite * 1000) + ' m' : Math.round(e.visibilite) + ' km'));
      if (e.alerteNom) p.push(e.alerteNom);
      return p.join(' · ');
    }

    var api = {
      avancer: avancer, etat: etat, bulletin: bulletin,
      sur: function (nom, f) { (ecoute[nom] = ecoute[nom] || []).push(f); return function () { var i = ecoute[nom].indexOf(f); if (i >= 0) ecoute[nom].splice(i, 1); }; },
      /* Un temps choisi. duree en minutes de l'île (par défaut celle du type). garder: true le garde jusqu'à auto(). */
      forcer: function (id, q) { if (!TEMPS[id]) return api; q = q || {}; file = file.filter(function (f) { return !f.auto; }); file.unshift({ temps: id, duree: q.garder ? 1e9 : q.duree || dureeDe(id), mods: q.mods, alerte: q.alerte === undefined ? null : q.alerte }); S.manuel = true; suivant(); return api; },
      /* Une suite de temps : [{ temps, duree, alerte, phase, mods }]. La prévision annonce exactement ce programme. */
      programme: function (liste) { file = (liste || []).filter(function (f) { return TEMPS[f.temps]; }).map(function (f) { return { temps: f.temps, duree: f.duree || dureeDe(f.temps), alerte: f.alerte === undefined ? null : f.alerte, phase: f.phase, mods: f.mods }; }); if (file.length) { S.manuel = true; suivant(); } return api; },
      auto: function () { file = []; S.manuel = false; S.alerte && emettre('alerte', { alerte: null }); S.alerte = null; S.reste = 0; return api; },
      prevision: function (n) { remplir(); var h = S.heure + S.reste / 60; return file.slice(0, n || 4).map(function (f) { var r = { temps: f.temps, nom: TEMPS[f.temps].nom, heure: ((h % 24) + 24) % 24, duree: f.duree, alerte: f.alerte || null, phase: f.phase || null }; h += f.duree / 60; return r; }); },
      /* Le passage d'un cyclone, avec les vraies phases d'alerte de La Réunion. rafales : km/h au plus fort (violette au-dessus de 200). */
      cyclone: function (q) {
        q = q || {}; var raf = q.rafales || 180, k = q.rapide ? 0.35 : 1, P = [
          { temps: 'nuageux', duree: 60 * k, alerte: 'jaune', phase: 'Le cyclone est encore loin : on se prépare.' },
          { temps: 'ventFort', duree: 90 * k, alerte: 'orange', phase: 'Les premières bandes de pluie arrivent.' },
          { temps: 'avalasse', duree: 60 * k, alerte: 'rouge', phase: 'Confinement : le vent et la pluie forcissent.', mods: { vent: 70, raf: 1.6 } },
          { temps: 'cyclone', duree: 120 * k, alerte: raf > 200 ? 'violette' : 'rouge', phase: 'Le mur de l\'œil passe sur l\'île.', mods: { vent: raf / 1.4 } }];
        if (q.oeil !== false) P.push({ temps: 'oeil', duree: 30 * k, alerte: raf > 200 ? 'violette' : 'rouge', phase: 'L\'œil : calme trompeur, on ne sort pas.' }, { temps: 'cyclone', duree: 90 * k, alerte: raf > 200 ? 'violette' : 'rouge', phase: 'Le vent revient d\'un coup, de l\'autre côté.', mods: { vent: raf / 1.5 } });
        P.push({ temps: 'avalasse', duree: 60 * k, alerte: 'rouge', phase: 'Le cyclone s\'éloigne, les ravines débordent.' }, { temps: 'pluie', duree: 90 * k, alerte: 'sauvegarde', phase: 'Phase de sauvegarde : radiers et fils tombés, prudence.' }, { temps: 'eclaircie', duree: 60 * k, alerte: null, phase: 'L\'alerte est levée.' });
        return api.programme(P);
      },
      regler: function (q) { q = q || {}; ['heure', 'jour', 'altitude', 'echelle'].forEach(function (k) { if (q[k] != null) S[k] = +q[k]; }); if (q.cote) S.cote = q.cote === 'est' ? 'est' : 'ouest'; if (q.heure != null || q.jour != null || q.altitude != null || q.cote) { if (!S.manuel) file = []; } return api; },
      /* Saute le temps de transition : utile pour un jeu qui s'ouvre directement sous la pluie. */
      stabiliser: function (minutes) { var e = S.echelle; S.echelle = 60; var n = Math.round((minutes || 40) * 60 / 0.5 / 60); for (var i = 0; i < n; i++) avancer(0.5); S.echelle = e; return api; },
      _S: S
    };
    if (o.temps && TEMPS[o.temps]) { S.temps = o.temps; S.cible = TEMPS[o.temps]; S.reste = dureeDe(o.temps); S.couv = S.cible.couv; S.vent = S.cible.vent; S.brume = S.cible.brume; S.pluie = S.cible.pluie * lisse(0.55, 0.86, S.couv); S.conv = S.cible.conv; }
    return api;
  }

  /* ============ 3. Le calque 2D : pluie, impacts, flaques, brume, éclairs, arc-en-ciel ============ */
  var PROFILS = { bas: { gouttes: 140, impacts: 24, brume: 2, nuages: 0, debris: 0 }, moyen: { gouttes: 380, impacts: 60, brume: 3, nuages: 5, debris: 10 }, haut: { gouttes: 800, impacts: 120, brume: 4, nuages: 8, debris: 22 } };
  function profilAuto() { var n = global.navigator || {}, c = (/iPad|iPhone|iPod/.test(n.userAgent || '') || (n.platform === 'MacIntel' && n.maxTouchPoints > 1)) ? 8 : n.hardwareConcurrency || 4, m = n.deviceMemory || 4, petit = global.innerWidth && Math.min(global.innerWidth, global.innerHeight) < 500; return c <= 4 || m <= 2 ? 'bas' : (petit || c <= 6) ? 'moyen' : 'haut'; }
  function eclairTrace(x0, y0, x1, y1, r, out, prof) {
    var seg = [], n = 9, i, px = x0, py = y0;
    for (i = 1; i <= n; i++) { var t = i / n, x = mix(x0, x1, t) + (r() - 0.5) * (1 - t * 0.5) * Math.abs(y1 - y0) * 0.22, y = mix(y0, y1, t); if (i === n) { x = x1; y = y1; } seg.push([px, py, x, y]); if (prof < 2 && r() < 0.32) eclairTrace(x, y, x + (r() - 0.5) * Math.abs(y1 - y0) * 0.7, y + (y1 - y) * (0.3 + r() * 0.4), r, out, prof + 1); px = x; py = y; }
    out.push({ seg: seg, w: prof ? 1 : 2.4 });
  }
  function calque(canvas, M, o) {
    o = o || {};
    var doc = global.document, ctx = canvas.getContext('2d'), nomP = o.qualite && o.qualite !== 'auto' ? o.qualite : profilAuto(), P = PROFILS[nomP] || PROFILS.moyen;
    var K = { L: 0, H: 0, sol: o.sol == null ? 0.88 : o.sol, t: 0, acc: 0, raf: 0, vivant: false, dessins: 0, doux: o.public === 'petit' };
    var G = new Float32Array(PROFILS.haut.gouttes * 5), I = new Float32Array(PROFILS.haut.impacts * 4), nI = 0, D = [], F = [], eclairs = [], flash = 0, nuages = [], brumes = [], spN = null, spS = null, spB = null;
    var r = alea(o.graine || 97400), i;
    for (i = 0; i < G.length; i += 5) { G[i] = r(); G[i + 1] = r(); G[i + 2] = r(); G[i + 3] = 0.7 + r() * 0.6; G[i + 4] = r(); }
    function sprite(w, h, f) { var c = doc.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
    function preparer() {
      spN = sprite(256, 96, function (c, w, h) { for (var k = 0; k < 9; k++) { var rr = 18 + r() * 20, x = rr + 4 + r() * (w - 2 * rr - 8), y = Math.min(h - rr - 2, h * 0.62 - r() * 14), g = c.createRadialGradient(x, y, 2, x, y, rr); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } });
      spB = sprite(256, 64, function (c, w, h) { c.scale(1, 0.3); for (var k = 0; k < 8; k++) { var rr = 36 + r() * 54, x = rr + r() * (w - 2 * rr), y = h / 2 / 0.3 + (r() - 0.5) * 10, g = c.createRadialGradient(x, y, 2, x, y, rr); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h / 0.3); } });
      spS = sprite(256, 96, function (c, w, h) { c.drawImage(spN, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#3a4352'; c.fillRect(0, 0, w, h); });
      nuages = []; for (var k = 0; k < P.nuages; k++) nuages.push({ x: r(), y: r() * 0.2, s: 0.8 + r() * 0.9, v: 0.6 + r() * 0.8 });
      brumes = []; for (k = 0; k < P.brume; k++) brumes.push({ x: r(), y: 0.25 + r() * 0.6, s: 1.2 + r() * 1.4, v: 0.3 + r() * 0.7 });
      F = []; for (k = 0; k < 7; k++) F.push({ x: 0.08 + r() * 0.84, y: r(), l: 0.05 + r() * 0.09, ph: r() * 6 });
    }
    function taille() { var b = canvas.getBoundingClientRect(), dpr = Math.min(o.dprMax || 2, global.devicePixelRatio || 1); if (o.fixe) { K.L = canvas.width; K.H = canvas.height; K.dpr = 1; return; } var w = Math.max(1, Math.round(b.width * dpr)), h = Math.max(1, Math.round(b.height * dpr)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } K.L = w; K.H = h; K.dpr = dpr; }
    var stop1 = M.sur('eclair', function (q) { var out = [], rr = alea(q.graine), x = (0.12 + q.x * 0.76) * K.L, loin = 1 - q.force; eclairTrace(x, 0, x + (rr() - 0.5) * K.L * 0.2, K.H * mix(K.sol, 0.5, loin), rr, out, 0); eclairs.push({ tr: out, age: 0, force: q.force, triple: q.triple }); flash = Math.max(flash, q.force * (K.doux ? 0.22 : 0.7)); if (eclairs.length > 3) eclairs.shift(); });
    function visible(age, e) { return age < 0.07 || (age > 0.11 && age < 0.17) || (e.triple && age > 0.23 && age < 0.28); }

    function rendre(dt) {
      dt = borne(dt || 0.033, 0, 0.1); if (!K.L || o.suivre !== false) taille(); if (!spN) preparer();
      var e = M.etat(), L = K.L, H = K.H, u = K.dpr || 1, ySol = H * K.sol; K.t += dt; K.dessins = 0; K.e = e;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, L, H);
      var ventPx = (e.rafale / 120) * (Math.cos((e.ventDir - 90) * RAD) >= 0 ? 1 : -1), sombre = e.nuages * (0.25 + 0.45 * lisse(0, 25, e.pluie)) * (1 - e.n.nuit * 0.5);

      /* 1. voile des nuages : le décor s'assombrit et bleuit sous un ciel chargé */
      if (sombre > 0.02) { ctx.fillStyle = 'rgba(38,48,64,' + (sombre * 0.62).toFixed(3) + ')'; ctx.fillRect(0, 0, L, H); K.dessins++; }
      /* 2. arc-en-ciel, à l'opposé du soleil */
      if (e.arc > 0.03) {
        var cx = L * (o.arcX != null ? o.arcX : e.heure < 12 ? 0.7 : 0.3), cy = ySol + H * 0.12, R = Math.min(L, H) * 0.78, gr = ctx.createRadialGradient(cx, cy, R * 0.86, cx, cy, R), cols = ['148,0,211', '60,80,255', '0,190,255', '60,220,80', '255,235,40', '255,150,30', '255,40,40'];
        gr.addColorStop(0, 'rgba(148,0,211,0)'); cols.forEach(function (c, k) { gr.addColorStop(0.1 + k * 0.125, 'rgba(' + c + ',' + (e.arc * 0.42).toFixed(3) + ')'); }); gr.addColorStop(1, 'rgba(255,40,40,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 2 * Math.PI); ctx.arc(cx, cy, R * 0.86, 2 * Math.PI, Math.PI, true); ctx.fill(); K.dessins++;
      }
      /* 3. nuages bas qui défilent avec le vent */
      if (nuages.length && e.nuages > 0.12) {
        var kS = lisse(0.5, 1, e.nuages) * (0.45 + 0.55 * lisse(0, 20, e.pluie)), aN = lisse(0.1, 0.7, e.nuages) * 0.85 * (1 - e.n.nuit * 0.55);
        for (i = 0; i < nuages.length; i++) { var n = nuages[i]; if (i / nuages.length > e.nuages * 1.15) break; n.x += dt * (0.004 + e.vent * 0.0006) * n.v * (ventPx < 0 ? -1 : 1); if (n.x > 1.3) n.x = -0.3; if (n.x < -0.3) n.x = 1.3; var w = L * 0.42 * n.s; var nx = n.x * L - w / 2, ny = n.y * H - w * 0.14; ctx.globalAlpha = aN * (1 - kS); ctx.drawImage(spN, nx, ny, w, w * 0.375); if (kS > 0.02) { ctx.globalAlpha = aN * kS; ctx.drawImage(spS, nx, ny, w, w * 0.375); K.dessins++; } K.dessins++; }
        ctx.globalAlpha = 1;
      }
      /* 4. flaques au sol, avec leurs ronds */
      if (e.flaques > 0.03 && ySol < H) {
        var nF = Math.min(F.length, Math.ceil(e.flaques * 1.4 * F.length)), f, fx, fy, fl, fh, ph;   /* un tracé pour toutes les flaques, un pour tous les ronds */
        ctx.fillStyle = 'rgba(' + (e.n.nuit > 0.5 ? '70,90,120' : '176,204,226') + ',' + (0.2 + e.flaques * 0.22).toFixed(3) + ')'; ctx.beginPath();
        for (i = 0; i < nF; i++) { f = F[i]; fx = f.x * L; fy = ySol + (H - ySol) * (0.15 + f.y * 0.8); fl = f.l * L * (0.5 + e.flaques * 0.7); ctx.moveTo(fx + fl, fy); ctx.ellipse(fx, fy, fl, fl * 0.16, 0, 0, 6.3); }
        ctx.fill(); K.dessins++;
        if (e.pluie > 0.3) { ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = u; ctx.beginPath();
          for (i = 0; i < nF; i++) { f = F[i]; fx = f.x * L; fy = ySol + (H - ySol) * (0.15 + f.y * 0.8); fl = f.l * L * (0.5 + e.flaques * 0.7); fh = fl * 0.16; ph = (K.t * 1.6 + f.ph) % 1; if (ph > 0.85) continue; var ox = fx + Math.sin(f.ph * 9 + Math.floor(K.t * 1.6 + f.ph)) * fl * 0.5, rx2 = fl * 0.28 * ph + 1; ctx.moveTo(ox + rx2, fy); ctx.ellipse(ox, fy, rx2, fh * 0.5 * ph + 0.5, 0, 0, 6.3); }
          ctx.stroke(); K.dessins++; }
      }
      /* 5. pluie en trois plans : un seul tracé par plan */
      var nG = Math.min(P.gouttes, Math.round(P.gouttes * e.n.pluie / 1.05)), pente = ventPx * 0.55;
      if (nG > 0) {
        for (var plan = 0; plan < 3; plan++) {
          var prof = [0.45, 0.72, 1][plan], lon = (10 + e.n.pluie * 20) * prof * u, vit = (0.9 + e.n.pluie * 0.9) * prof;
          ctx.strokeStyle = 'rgba(' + (e.n.nuit > 0.5 ? '170,190,225' : '222,236,248') + ',' + ([0.16, 0.26, 0.4][plan] * (0.6 + e.n.pluie * 0.4)).toFixed(3) + ')'; ctx.lineWidth = [0.7, 1, 1.5][plan] * u; ctx.beginPath();
          for (i = plan * 5; i < nG * 5; i += 15) {
            G[i + 1] += dt * vit * G[i + 3]; G[i] += dt * vit * pente * G[i + 3];
            if (G[i + 1] > 1) { if (plan === 2 && nI < P.impacts && ySol < H) { var j = (nI++) * 4; I[j] = G[i]; I[j + 1] = K.sol + G[i + 4] * (1 - K.sol); I[j + 2] = 0; I[j + 3] = 0.6 + G[i + 2] * 0.8; } G[i + 1] -= 1 + G[i + 2] * 0.15; G[i] = r(); }
            if (G[i] > 1.1) G[i] -= 1.2; else if (G[i] < -0.1) G[i] += 1.2;
            var gx = G[i] * L, gy = G[i + 1] * H * (plan === 2 ? 1 : 0.98); ctx.moveTo(gx, gy); ctx.lineTo(gx - pente * lon * 1.6, gy - lon);
          }
          ctx.stroke(); K.dessins++;
        }
      }
      /* 6. impacts : petites couronnes qui s'ouvrent au sol */
      if (nI) { ctx.strokeStyle = 'rgba(235,244,252,.55)'; ctx.lineWidth = u; ctx.beginPath(); for (i = 0; i < nI; i++) { var k4 = i * 4; I[k4 + 2] += dt * 4.2; if (I[k4 + 2] >= 1) { nI--; I[k4] = I[nI * 4]; I[k4 + 1] = I[nI * 4 + 1]; I[k4 + 2] = I[nI * 4 + 2]; I[k4 + 3] = I[nI * 4 + 3]; i--; continue; } var a = I[k4 + 2], rx = (3 + 9 * a) * I[k4 + 3] * u, ix = I[k4] * L, iy = I[k4 + 1] * H; ctx.moveTo(ix + rx, iy); ctx.ellipse(ix, iy, rx, rx * 0.32, 0, 0, 6.3); if (a < 0.4) { ctx.moveTo(ix, iy); ctx.lineTo(ix, iy - (1 - a / 0.4) * 7 * u); } } ctx.stroke(); K.dessins++; }
      /* 7. feuilles et débris arrachés par le grand vent */
      if (P.debris && e.rafale > 55) { var want = Math.round(P.debris * lisse(55, 150, e.rafale)); while (D.length < want) D.push({ x: ventPx > 0 ? -0.05 : 1.05, y: r() * 0.9, v: 0.6 + r() * 0.9, ph: r() * 6, s: 2 + r() * 4 }); }
      if (D.length) { ctx.fillStyle = 'rgba(86,104,48,.85)'; for (i = D.length - 1; i >= 0; i--) { var d = D[i]; d.x += dt * d.v * (ventPx || 0.5) * 1.4; d.y += dt * (Math.sin(K.t * 5 + d.ph) * 0.12 + 0.03 + (e.rafale < 45 ? 0.5 : 0)); if (d.x < -0.1 || d.x > 1.1 || d.y > 1) { D.splice(i, 1); continue; } ctx.save(); ctx.translate(d.x * L, d.y * H); ctx.rotate(K.t * 7 * d.v + d.ph); ctx.fillRect(-d.s * u, -d.s * u * 0.4, d.s * 2 * u, d.s * 0.8 * u); ctx.restore(); K.dessins++; } }
      /* 8. brume : nappes qui glissent, plus un voile uniforme quand la visibilité tombe */
      if (e.brume > 0.03) { var cb = e.n.nuit > 0.5 ? '120,132,150' : '226,232,236'; var gb = ctx.createLinearGradient(0, 0, 0, H); gb.addColorStop(0, 'rgba(' + cb + ',' + (e.brume * 0.5).toFixed(3) + ')'); gb.addColorStop(K.sol * 0.9, 'rgba(' + cb + ',' + (e.brume * 0.62).toFixed(3) + ')'); gb.addColorStop(1, 'rgba(' + cb + ',' + (e.brume * 0.2).toFixed(3) + ')'); ctx.fillStyle = gb; ctx.fillRect(0, 0, L, H); K.dessins++; ctx.globalAlpha = Math.min(1, e.brume * 0.9); for (i = 0; i < brumes.length; i++) { var b = brumes[i]; b.x += dt * (0.006 + e.vent * 0.0004) * b.v; if (b.x > 1.4) b.x = -0.4; var bw = L * 0.7 * b.s; ctx.drawImage(spB, b.x * L - bw / 2, b.y * H - bw * 0.125, bw, bw * 0.25); K.dessins++; } ctx.globalAlpha = 1; }
      /* 9. éclairs et lueur */
      for (i = eclairs.length - 1; i >= 0; i--) { var E = eclairs[i]; E.age += dt; if (E.age > 0.32) { eclairs.splice(i, 1); continue; } if (!visible(E.age, E)) continue; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(190,215,255,.9)'; ctx.shadowBlur = 14 * u; ctx.strokeStyle = 'rgba(245,250,255,' + (0.55 + E.force * 0.45).toFixed(2) + ')'; [1, 2.4].forEach(function (ep) { ctx.lineWidth = ep * u * (0.6 + E.force * 0.7); ctx.beginPath(); E.tr.forEach(function (tr) { if (tr.w === ep) tr.seg.forEach(function (s) { ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); }); }); ctx.stroke(); K.dessins++; });   /* deux tracés par éclair : les branches, puis le canal principal */ ctx.shadowBlur = 0; }
      if (flash > 0.01) { ctx.fillStyle = 'rgba(214,228,255,' + flash.toFixed(3) + ')'; ctx.fillRect(0, 0, L, H); flash *= Math.pow(0.0015, dt); K.dessins++; }
      return e;
    }
    function boucle(ts) { if (!K.vivant) return; K.raf = global.requestAnimationFrame(boucle); var dt = K.der ? Math.min(0.1, (ts - K.der) / 1000) : 0.033; if (o.cadence !== 'libre' && K.der && ts - K.der < 31) return; K.der = ts; if (o.avancer !== false) M.avancer(dt); rendre(dt); if (o.apres) o.apres(K.e, dt); }
    var api = {
      rendre: rendre, taille: taille,
      demarrer: function () { if (!K.vivant) { K.vivant = true; K.der = 0; K.raf = global.requestAnimationFrame(boucle); } return api; },
      pause: function () { K.vivant = false; global.cancelAnimationFrame && global.cancelAnimationFrame(K.raf); return api; },
      regler: function (q) { q = q || {}; if (q.sol != null) K.sol = q.sol; if (q.qualite && PROFILS[q.qualite]) { nomP = q.qualite; P = PROFILS[nomP]; spN = null; nI = 0; D.length = 0; } if (q.public) K.doux = q.public === 'petit'; return api; },
      etat: function () { return { profil: nomP, gouttes: K.e ? Math.min(P.gouttes, Math.round(P.gouttes * K.e.n.pluie / 1.05)) : 0, impacts: nI, debris: D.length, eclairs: eclairs.length, dessins: K.dessins, largeur: K.L, hauteur: K.H }; },
      arreter: function () { api.pause(); stop1(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
    };
    return api;
  }

  /* ============ 4. Le chef d'orchestre : les effets existants suivent la même météo ============ */
  /* Le nom de météo que connaissent fx.meteo() et fx.paysage().meteo(), choisi d'après l'état mesuré, pas d'après le type demandé. */
  function nomMoteur(e) {
    if (e.temps === 'cyclone' || e.rafale > 150) return 'cyclone';
    if (e.orage > 0.45 && e.pluie > 3) return 'orage';
    if (e.pluie > 0.6) return 'pluie';
    if (e.brume > 0.6) return 'brouillard';
    if (e.brume > 0.32) return 'brume';
    if (e.vent > 60) return 'ventFort';
    if (e.nuages > 0.5) return 'nuageux';
    if (e.vent > 28) return 'alize';
    return 'soleil';
  }
  function piloter(M, cibles, q) {
    cibles = cibles || {}; q = q || {};
    var der = {}, acc = 1, stops = [], periode = q.periode || 0.25, erreurs = [];
    function essai(nom, f) { try { f(); } catch (e) { if (erreurs.indexOf(nom) < 0) erreurs.push(nom); } }
    function maj(force) {
      var e = M.etat(), nom = nomMoteur(e), sens = Math.cos((e.ventDir - 90) * RAD) >= 0 ? 1 : -1;
      if (nom !== der.nom || force) {
        der.nom = nom;
        if (cibles.fx && cibles.fx.meteo) essai('fx', function () { cibles.fx.meteo(nom === 'soleil' ? null : nom); });
        if (cibles.paysage && cibles.paysage.meteo) essai('paysage', function () { cibles.paysage.meteo(nom); });
        if (cibles.eauClaire && cibles.eauClaire._meteo) essai('eauClaire', function () { cibles.eauClaire._meteo(nom); });
      }
      if (cibles.paysage) essai('paysage', function () { if (cibles.paysage.vent) cibles.paysage.vent(sens * (8 + e.rafale * 3.2)); if (q.heure !== false && cibles.paysage.heure) cibles.paysage.heure(e.heure); if (cibles.paysage.mouiller && e.sol > 0.05) cibles.paysage.mouiller(e.sol); });
      if (cibles.orage && cibles.orage.regler) essai('orage', function () { cibles.orage.regler({ pluie: borne(e.n.pluie, 0, 1), vent: borne(e.n.vent, 0, 1), nuit: borne(Math.max(e.n.nuit, e.n.sombre * 0.85), 0, 1), eclairs: false }); });
      if (cibles.averse && cibles.averse.regler) essai('averse', function () { cibles.averse.regler({ force: borne(e.n.pluie, 0, 1.2), vent: sens * borne(e.n.vent, 0, 1), brume: e.brume }); });
      if (cibles.suivre) essai('suivre', function () { cibles.suivre(e, nom); });
      return e;
    }
    stops.push(M.sur('eclair', function (ec) {
      if (cibles.orage && cibles.orage.eclair) essai('orage', function () { cibles.orage.eclair(); });
      if (cibles.paysage && cibles.paysage.flash) essai('paysage', function () { cibles.paysage.flash(ec.force); });
      if (cibles.fx && cibles.fx.joue && q.flash !== false && !cibles.orage) essai('fx', function () { cibles.fx.joue('flash', { force: ec.force * 0.5 }); });
    }));
    stops.push(M.sur('averse', function () { if (cibles.champ && cibles.champ.pluie) essai('champ', function () { cibles.champ.pluie(); }); }));
    maj(true);
    return {
      /* À appeler à chaque image : ne pousse les réglages que quatre fois par seconde. */
      maj: function (dt) { acc += dt == null ? periode : dt; if (acc >= periode) { acc = 0; return maj(false); } return null; },
      forcer: function () { return maj(true); }, nom: function () { return der.nom; }, erreurs: function () { return erreurs.slice(); },
      arreter: function () { stops.forEach(function (s) { s(); }); stops = []; }
    };
  }

  /* ============ 5. Valeurs prêtes pour la 3D et le son ============ */
  function pour3d(e) {
    var gris = mix(1, 0.42, e.nuages * (0.5 + 0.5 * lisse(0, 20, e.pluie))), a = (e.ventDir - 90) * RAD, f = e.rafale / 3.6;
    return {
      brouillard: { densite: 0.0008 + e.brume * 0.03 + lisse(0, 60, e.pluie) * 0.012, couleur: [mix(0.62, 0.8, e.lumiere) * gris + 0.1, mix(0.68, 0.84, e.lumiere) * gris + 0.1, mix(0.76, 0.88, e.lumiere) * gris + 0.1] },
      soleil: { intensite: borne(e.lumiere * (1 - lisse(0.5, 1, e.nuages) * 0.85), 0, 1), ombres: 1 - lisse(0.45, 0.95, e.nuages) },   /* ciel couvert : ombres diffuses */
      ambiance: { intensite: 0.25 + e.lumiere * 0.5 + e.eclair * 0.8 },
      vent: { x: Math.cos(a) * f, z: Math.sin(a) * f, force: f },                                                                    /* mètres par seconde, vers où va le vent */
      sol: { mouille: e.sol, rugosite: mix(0.9, 0.35, e.sol), flaques: e.flaques },
      exposition: mix(0.85, 1.15, 1 - e.lumiere)
    };
  }
  function son(e) { return { pluie: borne(e.n.pluie * 0.9, 0, 1), pluieTole: lisse(4, 30, e.pluie), vent: lisse(18, 110, e.rafale), ventAigu: lisse(70, 160, e.rafale), tonnerre: e.orage, oiseaux: borne((1 - lisse(0, 1.5, e.pluie)) * (1 - e.n.nuit) * (1 - lisse(40, 80, e.vent)), 0, 1), grillons: e.n.nuit * (1 - lisse(0, 3, e.pluie)) }; }

  /* ============ 6. L'ambiance sonore : pluie, vent et tonnerre fabriqués par le module ============ */
  /* Deux sources, aucune voix : six bruitages enregistrés sur ElevenLabs (option fichiers), et, à défaut, du bruit filtré par Web Audio.
   * Le navigateur n'autorise le son qu'après un toucher : appeler demarrer() dans un gestionnaire de clic.
   *   const amb = KwFX_METEO.ambiance(M, { volume: 0.6 });  bouton.onclick = () => amb.demarrer();  // puis amb.maj(dt) à chaque image */
  function mixage(e, vol) {
    var s = son(e); vol = vol == null ? 1 : vol;
    return {
      pluie: s.pluie * 0.5 * vol, pluieFreq: 1800 + e.n.pluie * 5200,                 /* plus il pleut fort, plus le bruit s'ouvre vers l'aigu */
      fond: lisse(6, 60, e.pluie) * 0.38 * vol,                                        /* le grondement sourd des fortes pluies */
      vent: s.vent * 0.42 * vol, ventFreq: 220 + lisse(10, 160, e.rafale) * 620,
      siffle: s.ventAigu * 0.1 * vol, siffleFreq: 900 + lisse(60, 200, e.rafale) * 900,
      /* avec les bruitages enregistrés : deux pluies et deux vents qui se relaient en fondu selon la force */
      pluieFine: lisse(0.02, 0.3, e.n.pluie) * (1 - lisse(0.45, 0.85, e.n.pluie)) * 0.9 * vol, pluieForte: lisse(0.4, 0.9, e.n.pluie) * 0.95 * vol,
      ventAlize: lisse(14, 45, e.rafale) * (1 - lisse(75, 125, e.rafale)) * 0.8 * vol, ventCyclone: lisse(65, 130, e.rafale) * 0.95 * vol
    };
  }
  function tonnerreReglage(q) {
    var prox = borne(q.force, 0, 1);                                                   /* 1 : tout près ; 0,25 : au loin */
    return { volume: 0.25 + prox * 0.75, coupure: 160 + prox * prox * 1400, duree: 2.2 + (1 - prox) * 3.2, claque: prox > 0.75 };   /* de loin, on n'entend que les graves, et longtemps */
  }
  function ambiance(M, o) {
    o = o || {};
    var AC = global.AudioContext || global.webkitAudioContext, A = { ctx: null, actif: false, volume: o.volume == null ? 0.6 : o.volume, tonnerres: 0, refus: null, bufs: {}, manquants: [] }, N = {}, B = {}, stops = [];
    var FONDU = 1.5, FICHIERS = ['pluie-fine', 'pluie-forte', 'vent-alize', 'vent-cyclone', 'tonnerre-proche', 'tonnerre-lointain'];
    /* Bruitages enregistrés (ElevenLabs, aucune voix) : option fichiers = dossier des six mp3. Tant qu'ils ne sont pas là, ou s'ils manquent, le son fabriqué joue à leur place. */
    function charger() {
      if (!o.fichiers || !global.fetch || A.charge) return; A.charge = true;
      FICHIERS.forEach(function (nom) {
        global.fetch(o.fichiers + nom + '.mp3').then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
          .then(function (ab) { return new Promise(function (ok, ko) { A.ctx.decodeAudioData(ab, ok, ko); }); })
          .then(function (buf) { A.bufs[nom] = buf; }).catch(function () { A.manquants.push(nom); });
      });
    }
    function reel() { return { pluie: !!(A.bufs['pluie-fine'] && A.bufs['pluie-forte']), vent: !!(A.bufs['vent-alize'] && A.bufs['vent-cyclone']), tonnerre: !!(A.bufs['tonnerre-proche'] || A.bufs['tonnerre-lointain']) }; }
    /* Une boucle sans couture : chaque passage se fond dans le suivant, à puissance égale (un mp3 ne boucle jamais proprement tout seul). */
    var MONTE = new Float32Array(24), DESCEND = new Float32Array(24); for (var ci = 0; ci < 24; ci++) { MONTE[ci] = Math.sin(ci / 23 * Math.PI / 2); DESCEND[ci] = Math.cos(ci / 23 * Math.PI / 2); }
    function boucle(nom) { var L = B[nom]; if (!L) { L = B[nom] = { g: A.ctx.createGain(), prochain: 0 }; L.g.gain.value = 0; L.g.connect(A.sortie); } return L; }
    function nourrir(nom, t) {
      var buf = A.bufs[nom], L = boucle(nom); if (!buf || t < L.prochain - 0.6) return L;
      var t0 = Math.max(t + 0.02, L.prochain), premier = !L.prochain, src = A.ctx.createBufferSource(), g = A.ctx.createGain(), d = buf.duration, dec = premier ? Math.random() * (d - 2 * FONDU - 0.5) : 0, fin = t0 + d - dec;
      src.buffer = buf; g.gain.setValueAtTime(0, t0); g.gain.setValueCurveAtTime(MONTE, t0, FONDU); g.gain.setValueCurveAtTime(DESCEND, fin - FONDU, FONDU - 0.01);
      src.connect(g); g.connect(L.g); src.start(t0, dec); src.stop(fin + 0.05); L.prochain = fin - FONDU; return L;
    }
    function bruit(sec) { var n = Math.round(A.ctx.sampleRate * sec), b = A.ctx.createBuffer(1, n, A.ctx.sampleRate), d = b.getChannelData(0), l = 0; for (var i = 0; i < n; i++) { var w = Math.random() * 2 - 1; l = 0.985 * l + 0.015 * w; d[i] = w * 0.5 + l * 3; } return b; }
    function voie(type, freq, Q) { var src = A.ctx.createBufferSource(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain(); src.buffer = A.buf; src.loop = true; src.playbackRate.value = 0.8 + Math.random() * 0.4; f.type = type; f.frequency.value = freq; f.Q.value = Q || 0.7; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(A.sortie); src.start(0, Math.random() * 2); return { src: src, f: f, g: g }; }
    function monter() {
      A.ctx = new AC(); A.buf = bruit(3); A.sortie = A.ctx.createGain(); A.sortie.gain.value = 0;
      var comp = A.ctx.createDynamicsCompressor(); A.sortie.connect(comp); comp.connect(A.ctx.destination);
      A.mesure = A.ctx.createAnalyser(); A.mesure.fftSize = 1024; comp.connect(A.mesure);   /* pour etat().niveau : savoir si du son sort vraiment */
      N.pluie = voie('lowpass', 3000, 0.5); N.fond = voie('lowpass', 420, 0.6); N.vent = voie('bandpass', 400, 1.1); N.siffle = voie('bandpass', 1200, 7);
      var hp = A.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500; N.pluie.f.disconnect(); N.pluie.f.connect(hp); hp.connect(N.pluie.g);   /* la pluie n'a pas de graves : ils sont au « fond » */
    }
    function tonner(q) {
      if (!A.actif || !A.ctx) return; var R = tonnerreReglage(q), t = A.ctx.currentTime, v = R.volume * A.volume * (o.public === 'petit' ? 0.45 : 1);
      var vrai = A.bufs[q.force > 0.6 ? 'tonnerre-proche' : 'tonnerre-lointain'] || A.bufs['tonnerre-lointain'] || A.bufs['tonnerre-proche'];
      if (vrai) { var sv = A.ctx.createBufferSource(), gv = A.ctx.createGain(); sv.buffer = vrai; sv.playbackRate.value = 0.9 + Math.random() * 0.2; gv.gain.value = Math.min(1, v * 1.15); sv.connect(gv); gv.connect(A.sortie); sv.start(t); A.tonnerres++; A.tonnerresVrais = (A.tonnerresVrais || 0) + 1; return; }
      var src = A.ctx.createBufferSource(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain();
      src.buffer = A.buf; src.loop = true; src.playbackRate.value = 0.45 + Math.random() * 0.25; f.type = 'lowpass'; f.frequency.setValueAtTime(R.coupure, t); f.frequency.exponentialRampToValueAtTime(Math.max(90, R.coupure * 0.3), t + R.duree);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (R.claque ? 0.03 : 0.25));
      for (var k = 1; k <= 5; k++) g.gain.linearRampToValueAtTime(v * (1 - k / 6) * (0.55 + Math.random() * 0.6), t + R.duree * k / 6);   /* roulement : le son rebondit sur les remparts */
      g.gain.linearRampToValueAtTime(0.0001, t + R.duree);
      src.connect(f); f.connect(g); g.connect(A.sortie); src.start(t, Math.random() * 2); src.stop(t + R.duree + 0.1); A.tonnerres++;
    }
    var api = {
      /* À appeler depuis un toucher. Renvoie false si le navigateur refuse ou n'a pas Web Audio. */
      demarrer: function () {
        if (!AC) { A.refus = 'Web Audio absent'; return false; }
        try { if (!A.ctx) monter(); charger(); if (A.ctx.state === 'suspended' && A.ctx.resume) A.ctx.resume(); A.actif = true; A.sortie.gain.setTargetAtTime(1, A.ctx.currentTime, 0.4); if (!stops.length) stops.push(M.sur('tonnerre', tonner)); api.maj(1); return true; }
        catch (e) { A.refus = String(e && e.message || e); A.actif = false; return false; }
      },
      couper: function () { if (A.ctx && A.actif) A.sortie.gain.setTargetAtTime(0, A.ctx.currentTime, 0.25); A.actif = false; return api; },
      /* À chaque image : les volumes glissent vers l'état de la météo (quatre réglages par seconde suffisent). */
      maj: function (dt) {
        if (!A.actif || !A.ctx) return null; A.acc = (A.acc || 0) + (dt == null ? 1 : dt); if (A.acc < 0.25) return null; A.acc = 0;
        var m = mixage(M.etat(), A.volume), t = A.ctx.currentTime, R = reel(); A.mix = m;
        if (R.pluie) { nourrir('pluie-fine', t).g.gain.setTargetAtTime(m.pluieFine, t, 0.8); nourrir('pluie-forte', t).g.gain.setTargetAtTime(m.pluieForte, t, 0.8); m.pluie = 0; m.fond = 0; }
        if (R.vent) { nourrir('vent-alize', t).g.gain.setTargetAtTime(m.ventAlize, t, 0.5); nourrir('vent-cyclone', t).g.gain.setTargetAtTime(m.ventCyclone, t, 0.5); m.vent = 0; m.siffle = 0; }
        N.pluie.g.gain.setTargetAtTime(m.pluie, t, 0.6); N.pluie.f.frequency.setTargetAtTime(m.pluieFreq, t, 0.8); N.fond.g.gain.setTargetAtTime(m.fond, t, 0.8);
        N.vent.g.gain.setTargetAtTime(m.vent, t, 0.3); N.vent.f.frequency.setTargetAtTime(m.ventFreq, t, 0.3); N.siffle.g.gain.setTargetAtTime(m.siffle, t, 0.25); N.siffle.f.frequency.setTargetAtTime(m.siffleFreq, t, 0.25);
        return m;
      },
      volume: function (v) { A.volume = borne(v, 0, 1); return api; },
      etat: function () { var niveau = 0; if (A.mesure) { var d = new Float32Array(A.mesure.fftSize), q = 0; A.mesure.getFloatTimeDomainData(d); for (var i = 0; i < d.length; i++) q += d[i] * d[i]; niveau = Math.sqrt(q / d.length); } return { actif: A.actif, contexte: A.ctx ? A.ctx.state : 'aucun', volume: A.volume, tonnerres: A.tonnerres, tonnerresVrais: A.tonnerresVrais || 0, mixage: A.mix || null, niveau: niveau, reel: reel(), manquants: A.manquants.slice(), refus: A.refus }; },
      arreter: function () { stops.forEach(function (s) { s(); }); stops = []; A.actif = false; if (A.ctx && A.ctx.close) { try { A.ctx.close(); } catch (e) { /* déjà fermé */ } } A.ctx = null; }
    };
    return api;
  }

  function conseiller(q) {
    q = q || {}; var L = [];
    L.push('Une seule météo par jeu : KwFX_METEO.creer(), puis piloter() vers les effets déjà en place.');
    L.push(q.public === 'petit' ? 'Petits (3 à 6 ans) : public: \'petit\' adoucit la lueur des éclairs ; pas de cyclone violet, jamais de tonnerre surprise.' : 'Annonce toujours le changement avant qu\'il arrive (ciel qui se charge, vent qui lève) : la prévision donne le programme réel.');
    L.push(q.dimension === '3d' ? 'En 3D : pour3d(etat) donne brouillard, soleil, vent et sol mouillé ; branche KwFX_OMBRES avec soleil.ombres pour des ombres diffuses sous ciel couvert.' : 'En 2D : un seul calque par-dessus le décor, limité à 30 images par seconde ; profil bas sur appareil ancien.');
    if (q.gameplay) L.push('La météo doit agir sur le jeu sans punir : sol glissant, visibilité, plantes arrosées, vent qui pousse. Le joueur doit pouvoir s\'y préparer.');
    L.push('Cyclone : suivre les phases réelles (jaune, orange, rouge, violette, sauvegarde) et rappeler la consigne de chaque phase.');
    return L;
  }

  var SAVOIR = {
    sujet: 'météo dynamique : un seul système pour tous les effets', version: VERSION, date: '2026-12-15', moduleNom: 'kwelafe-fx-meteo.js',
    resume: 'Simuler une météo réunionnaise qui évolue seule (14 types de temps, saisons, versant au vent ou sous le vent, altitude, cycle du jour), avec des enchaînements justes (nuages puis pluie, éclair puis tonnerre, pluie puis flaques puis arc-en-ciel), et piloter d\'un seul endroit tous les effets météo de KwFX : fx.meteo, paysage vivant, lagon sous l\'orage, averse, eau claire, champ.',
    sources: ['Préfecture de La Réunion et Météo-France : dispositif ORSEC cyclones en cinq niveaux (pré-alerte jaune, orange, rouge, violette, phase de sauvegarde), vigilance.meteofrance.fr/fr/la-reunion', 'Techniques de l\'ingénieur, Mesures en météorologie : pluie faible sous 2,5 mm/h, forte au-dessus de 10 mm/h', 'Climat de La Réunion (ile/reunion-data.js, source « climat ») : températures du littoral, alizés d\'est-sud-est, côte au vent bien plus arrosée', 'Physique courante : son à 340 m/s (3 s par kilomètre), arc-en-ciel à 42° du point opposé au soleil, 0,6 °C perdu par 100 m', 'Réglages chiffrés des types de temps : repères d\'artiste, à faire valider'],
    types: Object.keys(TEMPS).map(function (k) { return { id: k, nom: TEMPS[k].nom, regle: TEMPS[k].kreol }; }),
    regles: [
      'Ciel de nuages (v1.4) : fabriquer les nuages une fois (bruit en nappes, bourgeons éclairés d\'en haut, base plate et grise) puis seulement les recopier et les pousser avec le vent ; aucun bruit calculé par image.',
      'C\'est la couverture, la base qui s\'assombrit et le rideau de pluie au loin qui annoncent l\'averse : un ciel uni, même gris, ne dit rien du temps.',
      'Teinter tous les nuages d\'un seul aplat posé « sur ce qui existe » (source-atop) : le soir, la nuit et l\'éclair coûtent un dessin chacun.',
      'Une seule météo par jeu : tous les effets lisent le même état, aucun ne décide seul qu\'il pleut.',
      'Pas de pluie sans nuage : le ciel se charge d\'abord, la pluie vient ensuite, et elle s\'arrête avant que le ciel se dégage.',
      'L\'éclair demande de la convection (orage, cyclone) ; le tonnerre arrive après, 3 secondes par kilomètre.',
      'Le sol garde la mémoire : il mouille vite, sèche lentement, plus vite au soleil et au vent ; les flaques ne viennent qu\'au-dessus de 4 mm/h.',
      'L\'arc-en-ciel ne sort que soleil bas (moins de 42°), avec de la pluie et du soleil direct : matin à l\'ouest, soir à l\'est.',
      'La Réunion : côte est au vent et arrosée, ouest sous le vent et sèche ; l\'après-midi les nuages montent sur les pentes, la nuit le ciel se dégage.',
      'La prévision annonce le vrai programme : ce qui est annoncé arrive.',
      'Cyclone : phases réelles dans l\'ordre, alerte décidée par le scénario (comme le préfet), consigne affichée à chaque phase.',
      'Le calque dessine chaque plan de pluie en un seul tracé et se limite à 30 images par seconde.',
      'Le son suit la même météo : pluie qui s\'ouvre vers l\'aigu quand elle forcit, vent qui monte avec les rafales, tonnerre sourd et long de loin, sec et fort de près. Six bruitages ElevenLabs (deux pluies, deux vents, deux tonnerres) fondus selon la force ; sans les fichiers, le module fabrique le son lui-même. Aucune voix.',
      'Le son ne démarre qu\'après un toucher (demarrer() dans un clic) et se coupe d\'un bouton toujours visible.'
    ],
    pieges: [
      'Le ciel de nuages est une image 2D : pas de vrai volume ni d\'ombre portée au sol. En 3D, prendre lib.nuages de KwFX_TSL ou le ciel de KwFX_PLATEAU.',
      'Une tuile de bruit étirée dans un seul sens donne des rayures : le bruit doit boucler sur la largeur de la tuile, pas être accéléré.',
      'Laisser deux météos tourner (fx.meteo d\'un côté, paysage de l\'autre) : la pluie tombe sous un ciel bleu.',
      'Changer de temps d\'un coup : forcer() garde une transition ; stabiliser() sert seulement à l\'ouverture d\'un jeu.',
      'Empiler le calque de pluie et fx.averse sur la même zone : pluie double.',
      'Arbre d\'états : KwFX_METEO.etats(M) a besoin de KwFX_UNREAL (kwelafe-fx-unreal.js v1.2 ou plus) ; appeler out.avancer(dt) à la place de M.avancer(dt), pas les deux.',
      'Lueur d\'éclair forte chez les petits : passer public: \'petit\'.',
      'Faire jouer la pluie de ambiance() et celle de fx.averse({ son: true }) ensemble : pluie double.',
      'Les réglages chiffrés sont des repères ; ce n\'est pas un modèle de prévision. Rien n\'est mesuré sur iPhone ni iPad.'
    ]
  };


  /* ============ 6. L'arbre d'états de la météo (KwFX Unreal, états) ============ */
  /* Les types de temps rangés en familles. Un jeu accroche ses réactions aux familles (« pluvieux », « cyclone »)
   * ou à un état précis, sans relire la météo à chaque image. Les alertes cycloniques ont leurs états propres. */
  var FAMILLES = {
    'ciel-clair': ['beau', 'alize', 'eclaircie'], couvert: ['nuageux', 'brume'], pluvieux: ['farine', 'pluie', 'averse', 'grain', 'avalasse'],
    orageux: ['orage'], venteux: ['ventFort'], cyclone: ['alerte-jaune', 'alerte-orange', 'alerte-rouge', 'alerte-violette', 'oeil', 'alerte-sauvegarde']
  };
  function feuilleDe(e) { if (e.temps === 'oeil') return 'oeil'; if (e.alerte) return 'alerte-' + e.alerte; return e.temps; }
  function etatsMeteo(M, o) {
    o = o || {};
    var U = o.unreal || global.KwFX_UNREAL;
    if (!U || !U.etats || !U.etats.arbre) throw new Error('KwFX_UNREAL (états) est nécessaire : charger kwelafe-fx-unreal.js avant');
    var crochets = o.crochets || {}, ctx = o.contexte || {}; ctx.meteo = M; ctx.voulu = null; ctx.courant = null;
    function noeud(nom) {
      var c = crochets[nom] || {}, n = { nom: nom };
      n.entrer = function (cx, E) { if (!FAMILLES[nom] && nom !== 'ile') cx.courant = nom; if (c.entrer) c.entrer(cx, M.etat(), E); };
      if (c.sortir) n.sortir = function (cx, E) { c.sortir(cx, M.etat(), E); };
      if (c.tick) n.tick = function (cx, dt, E) { c.tick(cx, dt, M.etat(), E); };
      return n;
    }
    var racine = noeud('ile'); racine.etats = []; racine.transitions = [];
    Object.keys(FAMILLES).forEach(function (f) {
      var fam = noeud(f); fam.initial = FAMILLES[f][0]; fam.etats = FAMILLES[f].map(function (l) { return noeud(l); });
      racine.etats.push(fam);
      FAMILLES[f].forEach(function (l) { racine.transitions.push({ quand: 'condition', vers: l, condition: function (cx) { return cx.voulu === l && cx.courant !== l; } }); });
    });
    racine.initial = 'beau';
    var E = U.etats.arbre(racine, { contexte: ctx });
    E.demarrer();
    var out = {
      arbre: E, meteo: M, contexte: ctx,
      /* Un pas : avance la météo (dt en secondes réelles), choisit l'état voulu, laisse l'arbre transiter. */
      avancer: function (dt) { M.avancer(dt); ctx.voulu = feuilleDe(M.etat()); E.tick(dt); return out; },
      feuille: function () { var a = E.actif(); return a[a.length - 1]; },
      famille: function () { var a = E.actif(); return a[1] || null; },
      dans: function (nom) { return E.dans(nom); },
      tempsDans: function (nom) { return E.tempsDans(nom); },
      noms: function () { return Object.keys(FAMILLES).reduce(function (a, f) { return a.concat([f], FAMILLES[f]); }, ['ile']); }
    };
    ctx.voulu = feuilleDe(M.etat()); E.tick(0);
    return out;
  }


  /* ============ 3 bis. Le ciel de nuages (v1.4) ============
     Un ciel sans nuages ne dit rien du temps : c'est la couverture, la base sombre et le rideau de pluie au loin qui annoncent l'averse.
     Les nuages sont fabriqués une fois (bruit en nappes, bourgeons éclairés d'en haut, base plate et grise), puis seulement recopiés et
     déplacés par le vent : aucun calcul de bruit par image.
       var C = KwFX_METEO.ciel(M, { profil: 'auto' | 'bas' | 'moyen' | 'haut', graine: 974 });
       C.peindre(ctx, x, y, largeur, hauteur, dt, { flash: 0..1 })   // par-dessus le dégradé du ciel, avant le relief ; rend l'état
       C.etat()                                                       // { nuages, nappe, sombre, rideaux, dessins, ms }
     Le dégradé du ciel, le soleil et le décor restent au jeu. Limite : 30 peintures par seconde au plus (la couche est gardée entre deux). */
  function ciel(M, o) {
    o = o || {};
    var doc = global.document; if (!doc || !M) return { peindre: function () { return null; }, etat: function () { return { actif: false }; }, liberer: function () {} };
    var graine = o.graine || 974, profil = o.profil && o.profil !== 'auto' ? o.profil : ((global.innerWidth || 1000) < 700 ? 'moyen' : 'haut');
    var NB = { bas: 9, moyen: 16, haut: 24 }[profil] || 16, TS = 128, tuile = null, sprites = null, nappe = null, couche = null, cc = null, lot = [], acc = 1, K = { dessins: 0, ms: 0, rideaux: 0, visibles: 0 }, dernier = null;
    function h2(i, j) { var n = Math.sin(i * 127.1 + j * 311.7 + graine * 0.137) * 43758.5453; return n - Math.floor(n); }
    function preparer() {
      var i, j, x, y;
      tuile = new Float32Array(TS * TS); for (j = 0; j < TS; j++) for (i = 0; i < TS; i++) tuile[j * TS + i] = h2(i, j);
      function vn(x, y) { var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = ((xi % TS) + TS) % TS, b = ((yi % TS) + TS) % TS, a1 = (a + 1) % TS, b1 = (b + 1) % TS; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); return (tuile[b * TS + a] * (1 - fx) + tuile[b * TS + a1] * fx) * (1 - fy) + (tuile[b1 * TS + a] * (1 - fx) + tuile[b1 * TS + a1] * fx) * fy; }
      function fbm(x, y) { return vn(x, y) * 0.5 + vn(x * 2.03 + 11, y * 2.03 + 7) * 0.26 + vn(x * 4.1 + 3, y * 4.1 + 29) * 0.15 + vn(x * 8.3 + 17, y * 8.3 + 5) * 0.09; }
      /* cumulus : des bourgeons posés sur une base plate, rongés par le bruit, éclairés d'en haut à gauche */
      sprites = [];
      for (var k = 0; k < 7; k++) {
        var W = 300, H = 150, cv = doc.createElement('canvas'), gr = doc.createElement('canvas'); cv.width = gr.width = W; cv.height = gr.height = H;
        var c1 = cv.getContext('2d'), c2 = gr.getContext('2d'), d1 = c1.createImageData(W, H), d2 = c2.createImageData(W, H), base = H * 0.74, nb = 4 + (k % 4), B = [];
        for (i = 0; i < nb; i++) { var t = nb === 1 ? 0.5 : i / (nb - 1), r = (0.2 + 0.16 * h2(k * 7 + i, 3)) * H * (1 - Math.abs(t - 0.5) * 0.7) * 1.55; B.push([W * (0.18 + 0.64 * t) + (h2(k, i + 9) - 0.5) * 22, base - r * (0.42 + 0.3 * h2(i, k + 5)), r]); }
        var D = new Float32Array(W * H);
        for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
          var d = 0; for (i = 0; i < nb; i++) { var dx = (x - B[i][0]) / (B[i][2] * 1.25), dy = (y - B[i][1]) / B[i][2], q = 1 - Math.sqrt(dx * dx + dy * dy); if (q > d) d = q; }
          d += (fbm(x * 0.045 + k * 13, y * 0.06 + k * 5) - 0.5) * 0.62 + (fbm(x * 0.16 + k, y * 0.2) - 0.5) * 0.16;
          D[y * W + x] = d * lisse(base + 5 + (fbm(x * 0.05, k * 3) - 0.5) * 9, base - 7, y) * lisse(0, 34, x) * lisse(W, W - 34, x) * lisse(0, 16, y);   /* jamais de bord droit : le nuage s'éteint avant le cadre */
        }
        for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
          var v = D[y * W + x], al = lisse(0.07, 0.3, v), p = (y * W + x) * 4;
          if (al <= 0) continue;
          var vl = D[Math.max(0, y - 9) * W + Math.max(0, x - 7)], lumi = borne(0.62 + (v - vl) * 2.6, 0, 1) * (1 - 0.5 * lisse(base - H * 0.34, base, y)) + 0.1 * lisse(0.3, 0.75, v);
          lumi = borne(lumi, 0, 1);
          d1.data[p] = 172 + 83 * lumi; d1.data[p + 1] = 184 + 71 * lumi; d1.data[p + 2] = 204 + 51 * lumi; d1.data[p + 3] = al * 255;      /* beau temps : sommet blanc, base bleutée */
          d2.data[p] = 62 + 96 * lumi; d2.data[p + 1] = 68 + 96 * lumi; d2.data[p + 2] = 80 + 96 * lumi; d2.data[p + 3] = al * 255;         /* temps de pluie : sommet gris, base d'ardoise */
        }
        c1.putImageData(d1, 0, 0); c2.putImageData(d2, 0, 0); sprites.push({ clair: cv, gris: gr, w: W, h: H });
      }
      /* nappe de stratus : une tuile qui se raccorde de gauche à droite */
      /* bruit qui se raccorde de gauche à droite : le treillis boucle tous les P pas */
      function vnP(x, y, P) { var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = ((xi % P) + P) % P, a1 = (a + 1) % P, b = ((yi % TS) + TS) % TS, b1 = (b + 1) % TS; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); return (tuile[b * TS + a] * (1 - fx) + tuile[b * TS + a1] * fx) * (1 - fy) + (tuile[b1 * TS + a] * (1 - fx) + tuile[b1 * TS + a1] * fx) * fy; }
      function fbmP(x, y, P) { return vnP(x, y, P) * 0.5 + vnP(x * 2, y * 2 + 31, P * 2) * 0.27 + vnP(x * 4, y * 4 + 57, P * 4) * 0.15 + vnP(x * 8, y * 8 + 83, P * 8) * 0.08; }
      var NW = 512, NH = 192, nc = doc.createElement('canvas'); nc.width = NW; nc.height = NH; var n2 = nc.getContext('2d'), nd = n2.createImageData(NW, NH);
      for (y = 0; y < NH; y++) for (x = 0; x < NW; x++) { var ux = x / NW * 7, uy = y / NH * 5.5, f = fbmP(ux, uy, 7), a2 = lisse(0.3, 0.56, f), pp = (y * NW + x) * 4, cl = lisse(0.3, 0.75, fbmP(ux + 0.35, uy - 0.5, 7)) * 0.6 + 0.4 * (1 - y / NH); nd.data[pp] = 132 + 96 * cl; nd.data[pp + 1] = 140 + 92 * cl; nd.data[pp + 2] = 154 + 84 * cl; nd.data[pp + 3] = a2 * 255 * lisse(0, 16, y) * lisse(NH, NH - 54, y); }
      n2.putImageData(nd, 0, 0); nappe = nc;
      /* le lot de nuages : trois rangs de profondeur, les lointains petits et serrés près de l'horizon */
      for (i = 0; i < NB; i++) { var rang = i % 3, s = h2(i, 41); lot.push({ sp: i % 7, x: h2(i, 17), y: [0.16, 0.42, 0.66][rang] + (h2(i, 23) - 0.5) * 0.14, ech: [1, 0.62, 0.36][rang] * (0.8 + 0.5 * h2(i, 31)), v: [1, 0.55, 0.3][rang], seuil: 0.04 + 0.8 * s, miroir: h2(i, 53) > 0.5 }); }
      lot.sort(function (a, b) { return a.ech - b.ech; });
    }
    function peindre(ctx, x0, y0, L, H, dt, q) {
      if (!ctx || L < 4 || H < 4) return null; if (!sprites) preparer();
      q = q || {}; var e = M.etat(), t0 = (global.performance && performance.now) ? performance.now() : 0;
      var cw = Math.max(64, Math.round(L / 2)), ch = Math.max(32, Math.round(H / 2));
      if (!couche) { couche = doc.createElement('canvas'); cc = couche.getContext('2d'); }
      acc += dt || 0;
      if (couche.width !== cw || couche.height !== ch || acc >= 0.033 || q.flash) {
        var pas = Math.min(acc, 0.2); acc = 0; if (couche.width !== cw || couche.height !== ch) { couche.width = cw; couche.height = ch; }
        var n = borne(e.nuages, 0, 1), sombre = borne(n * (0.3 + 0.7 * lisse(0.5, 18, e.pluie)), 0, 1), dir = Math.cos((e.ventDir - 90) * RAD) >= 0 ? 1 : -1, vit = (0.004 + e.vent / 2600) * dir, i, c;
        cc.setTransform(1, 0, 0, 1, 0, 0); cc.globalCompositeOperation = 'source-over'; cc.globalAlpha = 1; cc.clearRect(0, 0, cw, ch); K.dessins = 0; K.visibles = 0;
        /* nappe : elle arrive quand le ciel se couvre aux trois quarts et finit par tout fermer */
        var an = lisse(0.5, 0.92, n);
        if (an > 0.01) { for (var r = 0; r < 2; r++) { var nw = cw * (r ? 1.5 : 1), nh = ch * (r ? 0.62 : 0.9), ny = r ? ch * 0.34 : 0, dx = (((temps * (r ? 0.6 : 1)) % 1) + 1) % 1 * nw; cc.globalAlpha = an * (r ? 0.75 : 0.95); for (var m = -1; m < 2; m++) { cc.drawImage(nappe, m * nw + dx - nw * 0.5, ny, nw + 1, nh); K.dessins++; } } }
        for (i = 0; i < lot.length; i++) {
          c = lot[i]; c.x += vit * c.v * pas; if (c.x > 1.25) c.x -= 1.5; if (c.x < -0.25) c.x += 1.5;
          var a = lisse(0, 0.16, n * 1.18 - c.seuil); if (a <= 0.01) continue;
          var sp = sprites[c.sp], w = cw * 0.44 * c.ech, h = w * sp.h / sp.w, px = c.x * cw - w / 2, py = c.y * ch * 0.86 - h * 0.6;
          cc.save(); if (c.miroir) { cc.translate(px + w, py); cc.scale(-1, 1); } else cc.translate(px, py);
          if (sombre < 0.98) { cc.globalAlpha = a * (1 - sombre); cc.drawImage(sp.clair, 0, 0, w, h); K.dessins++; }
          if (sombre > 0.02) { cc.globalAlpha = a * (sombre < 0.98 ? sombre : 1); cc.drawImage(sp.gris, 0, 0, w, h); K.dessins++; }
          cc.restore(); K.visibles++;
        }
        temps += vit * pas * 0.55;
        /* teinte d'ensemble : le soir chauffe le bas des nuages, la nuit les éteint, l'éclair les blanchit d'un coup */
        cc.globalAlpha = 1; cc.globalCompositeOperation = 'source-atop';
        var aube = lisse(-8, 4, e.soleil) * (1 - lisse(4, 22, e.soleil)) * (1 - sombre * 0.8);
        if (aube > 0.02) { var g = cc.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, 'rgba(255,170,120,' + (aube * 0.18).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,132,72,' + (aube * 0.6).toFixed(3) + ')'); cc.fillStyle = g; cc.fillRect(0, 0, cw, ch); K.dessins++; }
        if (e.n.nuit > 0.02) { cc.fillStyle = 'rgba(10,14,30,' + (e.n.nuit * 0.78).toFixed(3) + ')'; cc.fillRect(0, 0, cw, ch); K.dessins++; }
        if (q.flash > 0.02) { cc.fillStyle = 'rgba(232,238,255,' + borne(q.flash * 0.7, 0, 0.8).toFixed(3) + ')'; cc.fillRect(0, 0, cw, ch); K.dessins++; }
        /* rideaux de pluie au loin : de la base des nuages jusqu'à l'horizon, penchés par le vent */
        cc.globalCompositeOperation = 'source-over'; K.rideaux = 0;
        var fr = lisse(1.5, 14, e.pluie) * (1 - e.n.nuit * 0.6);
        if (fr > 0.02 && profil !== 'bas') { var penche = dir * (0.03 + e.rafale / 900) * cw; for (i = 0; i < 4; i++) { var rx = (((h2(i, 77) + temps * (0.6 + i * 0.13)) % 1) + 1) % 1 * cw, rw = cw * (0.1 + 0.1 * h2(i, 81)), rt = ch * 0.5, gg = cc.createLinearGradient(0, rt, 0, ch); gg.addColorStop(0, 'rgba(86,98,116,0)'); gg.addColorStop(0.25, 'rgba(86,98,116,' + (fr * 0.34).toFixed(3) + ')'); gg.addColorStop(1, 'rgba(120,132,148,' + (fr * 0.12).toFixed(3) + ')'); cc.fillStyle = gg; cc.beginPath(); cc.moveTo(rx - rw / 2, rt); cc.lineTo(rx + rw / 2, rt); cc.lineTo(rx + rw * 0.7 + penche, ch); cc.lineTo(rx - rw * 0.7 + penche, ch); cc.closePath(); cc.fill(); K.dessins++; K.rideaux++; } }
        dernier = { nuages: n, nappe: an, sombre: sombre };
      }
      ctx.drawImage(couche, x0, y0, L, H);
      if (t0) K.ms = K.ms * 0.9 + (performance.now() - t0) * 0.1;
      return dernier;
    }
    var temps = 0;
    return { peindre: peindre, profil: profil,
      etat: function () { return { actif: true, profil: profil, pret: !!sprites, nuages: K.visibles, sur: lot.length || NB, nappe: dernier ? +dernier.nappe.toFixed(2) : 0, sombre: dernier ? +dernier.sombre.toFixed(2) : 0, rideaux: K.rideaux, dessins: K.dessins, ms: +K.ms.toFixed(2) }; },
      liberer: function () { sprites = nappe = couche = cc = null; lot = []; } };
  }

  var API = { version: VERSION, TEMPS: TEMPS, ALERTES: ALERTES, PROFILS: PROFILS, creer: creer, etats: etatsMeteo, FAMILLES: FAMILLES, calque: calque, ciel: ciel, piloter: piloter, nomMoteur: nomMoteur, pour3d: pour3d, son: son, ambiance: ambiance, mixage: mixage, tonnerreReglage: tonnerreReglage, classePluie: classePluie, beaufort: beaufort, soleil: soleil, saison: saisonDe, conseiller: conseiller,
    temps: function () { return Object.keys(TEMPS).map(function (k) { return TEMPS[k]; }); }, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_METEO = API;
  if (global.KwFX) global.KwFX.meteoDynamique = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
