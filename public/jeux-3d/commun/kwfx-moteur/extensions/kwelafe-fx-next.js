/*!
 * KwFX Next v6.0 « Lot Nivo » · Kwélafé Production · kwelafeproduction.com
 * Moteur d'effets vidéoludiques universel : Match-3, plateforme, pêche, découpe, cuisine, mémoire,
 * gestion, jeux éducatifs, simulation, livres interactifs, interfaces Kwélafé.
 *
 * Fonctionne seul (kwelafe-fx-next.js, ~40 Ko gzip) ou dans le moteur complet (fx.next()).
 *   const nx = KwFXNext.creer({ dans: document.querySelector('#jeu'), qualite: 'auto' });
 *   nx.effet('match4h', { x, y, couleur: '#C8283C', materiau: 'fruit' });
 *   nx.signature('KWFX_FLAMBOYANT_BURST', { x, y });
 *   nx.timeline().a(0, 'camera', { secousse: .4 }).a(60, 'son', { son: 'pop' }).jouer();
 *
 * Architecture : une seule boucle requestAnimationFrame partagée par toutes les instances,
 * réserves mémoire en tableaux typés (aucune allocation par image), profils de qualité LOW à CINEMATIC
 * ajustés selon les temps d'image réellement mesurés, timeline centralisée qui synchronise
 * animation, particules, lumière, son, vibrations, caméra, récompenses et interface.
 * Aucun élément graphique, son ou code n'est copié d'un jeu existant : tout est dessiné et synthétisé ici.
 */
(function (global) {
  'use strict';
  var VERSION = '6.0.0', NOM_VERSION = 'Lot Nivo', API_NIVEAU = 1;
  var doc = global.document;
  var TAU = Math.PI * 2;

  /* =========================================================================
   * 0. OUTILS (aucune dépendance)
   * ======================================================================= */
  function maintenant() { return global.performance && global.performance.now ? global.performance.now() : Date.now(); }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function lisse(t) { t = borne(t, 0, 1); return t * t * (3 - 2 * t); }
  function sq(x) { return x * x; }
  var alea = Math.random;
  function hasard(a, b) { return a + (b - a) * alea(); }
  function hasardInt(a, b) { return Math.floor(hasard(a, b + 1)); }
  function choisir(t) { return t[(alea() * t.length) | 0]; }
  function plage(v) { return typeof v === 'number' ? v : v ? hasard(v[0], v[1]) : 0; }
  function graineAlea(seed) { // mulberry32, pour des tests reproductibles
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function fusion(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; if (b) for (k in b) if (b[k] !== undefined) o[k] = b[k]; return o; }

  var Ease = {
    lineaire: function (t) { return t; },
    entreeQuad: function (t) { return t * t; },
    sortieQuad: function (t) { return 1 - (1 - t) * (1 - t); },
    sortieCubique: function (t) { return 1 - Math.pow(1 - t, 3); },
    sortieQuart: function (t) { return 1 - Math.pow(1 - t, 4); },
    entreeSortieCubique: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    sortieRetour: function (t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    entreeRetour: function (t) { var c1 = 1.70158; return (c1 + 1) * t * t * t - c1 * t * t; },
    sortieElastique: function (t) { return t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1; },
    sortieRebond: function (t) { var n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
    sortieExpo: function (t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  };

  /* --- couleurs : '#RRGGBB' -> [r, g, b] en 0..1 (cache, donc aucune allocation répétée) --- */
  var CACHE_COUL = Object.create(null);
  function rgb(c) {
    if (Array.isArray(c)) return c;
    var r = CACHE_COUL[c]; if (r) return r;
    var s = String(c).trim(), v;
    if (s[0] === '#') {
      if (s.length === 4) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
      v = parseInt(s.slice(1, 7), 16); r = [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255];
    } else if (/^rgb/.test(s)) { var m = s.match(/[\d.]+/g) || [0, 0, 0]; r = [m[0] / 255, m[1] / 255, m[2] / 255]; }
    else r = [1, 1, 1];
    CACHE_COUL[c] = r; return r;
  }
  function hex(r, g, b) { function h(x) { x = borne(Math.round(x * 255), 0, 255); return (x < 16 ? '0' : '') + x.toString(16); } return '#' + h(r) + h(g) + h(b); }
  function eclaircir(c, k) { var v = rgb(c); return hex(mix(v[0], 1, k), mix(v[1], 1, k), mix(v[2], 1, k)); }
  function assombrir(c, k) { var v = rgb(c); return hex(v[0] * (1 - k), v[1] * (1 - k), v[2] * (1 - k)); }

  /* --- bruit lisse 1D/2D (secousses de caméra, turbulence) --- */
  function hash2(i, j) { var h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function bruit2(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  var CURL = [0, 0];
  function curl(x, y) { var e = 0.1; CURL[0] = (bruit2(x, y + e) - bruit2(x, y - e)) / (2 * e); CURL[1] = -(bruit2(x + e, y) - bruit2(x - e, y)) / (2 * e); return CURL; }

  /* =========================================================================
   * 1. CAPACITÉS DU NAVIGATEUR (détectées une fois, jamais imposées)
   * ======================================================================= */
  var Capacites = (function () {
    var c = { webgl2: false, webgpu: false, audio: false, vibration: false, tactile: false, mouvementReduit: false, iOS: false, android: false, iframe: false, memoire: 0, coeurs: 0, dpr: 1, ecranMin: 0 };
    if (!doc) return c;
    try { var t = doc.createElement('canvas'); var g = t.getContext('webgl2'); c.webgl2 = !!g; if (g) { var e = g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } } catch (e) { c.webgl2 = false; }
    c.webgpu = !!(global.navigator && global.navigator.gpu); // signalé seulement : KwFX Next ne l'exige jamais (voir doc)
    c.audio = !!(global.AudioContext || global.webkitAudioContext);
    c.vibration = !!(global.navigator && typeof global.navigator.vibrate === 'function');
    c.tactile = ('ontouchstart' in global) || ((global.navigator && global.navigator.maxTouchPoints) || 0) > 0;
    var ua = (global.navigator && global.navigator.userAgent) || '';
    c.iOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && c.tactile);
    c.android = /Android/.test(ua);
    try { c.iframe = global.self !== global.top; } catch (e) { c.iframe = true; }
    c.memoire = (global.navigator && global.navigator.deviceMemory) || 0;
    c.coeurs = (global.navigator && global.navigator.hardwareConcurrency) || 0;
    c.dpr = global.devicePixelRatio || 1;
    c.ecranMin = Math.min(global.screen ? global.screen.width : 800, global.screen ? global.screen.height : 600);
    try { var mq = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)'); c.mouvementReduit = !!(mq && mq.matches); c._mq = mq; } catch (e) {}
    return c;
  })();

  /* =========================================================================
   * 2. HORLOGE UNIQUE : une seule boucle requestAnimationFrame pour toutes les instances
   *    - s'arrête d'elle-même quand plus rien ne bouge (coût nul au repos)
   *    - se suspend quand la page est masquée (visibilitychange, pagehide)
   *    - dt borné (aucun « saut » après un retour d'onglet)
   * ======================================================================= */
  var Horloge = (function () {
    var abonnes = [], raf = 0, der = 0, enTic = false, cachee = false, H = { images: 0, dernierDt: 16.7, frequence: 60 };
    var dtsRepos = new Float32Array(30), nRepos = 0;
    function tic(t) {
      raf = 0; if (cachee) return;
      var dtms = der ? t - der : 16.7; der = t;
      if (dtms > 250) dtms = 16.7; // retour d'onglet ou point d'arrêt : on repart proprement
      H.dernierDt = dtms; H.images++;
      if (nRepos < 30) { dtsRepos[nRepos++] = dtms; if (nRepos === 30) { var a = Array.prototype.slice.call(dtsRepos).sort(function (p, q) { return p - q; }); var med = a[15]; H.frequence = med < 7.5 ? 144 : med < 9.5 ? 120 : med < 12.5 ? 90 : 60; } }
      var encore = false, dt = Math.min(dtms, 50) / 1000;
      enTic = true; // un réveil demandé pendant l'image ne doit pas armer une deuxième chaîne : une seule requestAnimationFrame à la fois
      try { for (var i = 0; i < abonnes.length; i++) { var ab = abonnes[i]; if (ab.actif) { ab.reveil = false; var r = ab.fn(dt, t); if (r || ab.reveil) encore = true; else ab.actif = false; } } } catch (err) { encore = true; H.erreurs = (H.erreurs || 0) + 1; if (H.erreurs < 4 && global.console) console.error('KwFX Next : erreur dans une image', err); } finally { enTic = false; }
      if (encore) raf = global.requestAnimationFrame(tic); else der = 0;
    }
    H.abonner = function (fn, prio) { var ab = { fn: fn, prio: prio || 0, actif: false }; abonnes.push(ab); abonnes.sort(function (a, b) { return a.prio - b.prio; }); return ab; };
    H.desabonner = function (ab) { var i = abonnes.indexOf(ab); if (i >= 0) abonnes.splice(i, 1); };
    H.reveiller = function (ab) { if (ab) { ab.actif = true; ab.reveil = true; } if (!raf && !enTic && !cachee && global.requestAnimationFrame) raf = global.requestAnimationFrame(tic); };
    H.actives = function () { var n = 0; for (var i = 0; i < abonnes.length; i++) if (abonnes[i].actif) n++; return n; };
    H.enCours = function () { return !!raf; };
    H.cachee = function () { return cachee; };
    function visibilite() {
      var c = doc.visibilityState === 'hidden';
      if (c === cachee) return; cachee = c; der = 0;
      if (c) { if (raf) { global.cancelAnimationFrame(raf); raf = 0; } for (var i = 0; i < abonnes.length; i++) if (abonnes[i].surCache) abonnes[i].surCache(true); }
      else { for (var j = 0; j < abonnes.length; j++) { if (abonnes[j].surCache) abonnes[j].surCache(false); } if (abonnes.some(function (a) { return a.actif; })) H.reveiller(); }
    }
    if (doc) { doc.addEventListener('visibilitychange', visibilite); global.addEventListener('pagehide', function () { cachee = true; if (raf) { global.cancelAnimationFrame(raf); raf = 0; } }); global.addEventListener('pageshow', function () { cachee = doc.visibilityState === 'hidden'; der = 0; if (!cachee && abonnes.some(function (a) { return a.actif; })) H.reveiller(); }); }
    return H;
  })();

  /* =========================================================================
   * 3. PROFILS DE QUALITÉ et ADAPTATION AUTOMATIQUE
   * ======================================================================= */
  var NIVEAUX = ['LOW', 'MEDIUM', 'HIGH', 'ULTRA', 'CINEMATIC'];
  var PROFILS = {
    LOW:       { niveau: 0, particules: 500,   dprMax: 1,   emission: 0.4,  bloom: 0,   trainees: 0,  lumieres: 1, fragments: 16,  distorsion: false, aberration: false, profondeur: false, rayons: false, voix: 6,  secousse: 0.6,  cellule: 32 },
    MEDIUM:    { niveau: 1, particules: 1400,  dprMax: 1.5, emission: 0.7,  bloom: 0.5, trainees: 24, lumieres: 2, fragments: 40,  distorsion: false, aberration: false, profondeur: true,  rayons: true,  voix: 10, secousse: 0.85, cellule: 48 },
    HIGH:      { niveau: 2, particules: 3000,  dprMax: 2,   emission: 1,    bloom: 1,   trainees: 64, lumieres: 4, fragments: 80,  distorsion: true,  aberration: true,  profondeur: true,  rayons: true,  voix: 16, secousse: 1,    cellule: 64 },
    ULTRA:     { niveau: 3, particules: 6000,  dprMax: 2,   emission: 1.35, bloom: 1.2, trainees: 128, lumieres: 6, fragments: 140, distorsion: true,  aberration: true,  profondeur: true,  rayons: true,  voix: 24, secousse: 1,    cellule: 64 },
    CINEMATIC: { niveau: 4, particules: 12000, dprMax: 3,   emission: 1.8,  bloom: 1.5, trainees: 256, lumieres: 8, fragments: 220, distorsion: true,  aberration: true,  profondeur: true,  rayons: true,  voix: 32, secousse: 1,    cellule: 64 }
  };
  function niveauDepart() { // estimation prudente avant toute mesure ; la mesure corrige ensuite
    var c = Capacites;
    if (!c.webgl2) return 'LOW';
    if (c.iOS || c.android || c.ecranMin < 500) return (c.memoire && c.memoire <= 2) || (c.coeurs && c.coeurs <= 4) ? 'LOW' : 'MEDIUM';
    if ((c.coeurs && c.coeurs <= 2) || (c.memoire && c.memoire <= 2)) return 'MEDIUM';
    return 'HIGH';
  }

  /* Mesure des temps d'image : anneau de 120 valeurs, p50/p90 calculés sans tri complet (histogramme 0..66 ms) */
  function Mesure() { this.dt = new Float32Array(120); this.maj = new Float32Array(120); this.rendu = new Float32Array(120); this.i = 0; this.n = 0; this.hist = new Uint16Array(68); }
  Mesure.prototype.ajoute = function (dtms, majms, renduMs) { var i = this.i; this.dt[i] = dtms; this.maj[i] = majms; this.rendu[i] = renduMs; this.i = (i + 1) % 120; if (this.n < 120) this.n++; };
  Mesure.prototype.centile = function (tab, p) {
    var h = this.hist, k; for (k = 0; k < 68; k++) h[k] = 0; if (!this.n) return 0;
    for (k = 0; k < this.n; k++) h[Math.min(67, tab[k] | 0)]++;
    var cible = this.n * p, s = 0; for (k = 0; k < 68; k++) { s += h[k]; if (s >= cible) return k + 0.5; } return 67;
  };
  Mesure.prototype.moyenne = function (tab) { var s = 0; for (var k = 0; k < this.n; k++) s += tab[k]; return this.n ? s / this.n : 0; };
  Mesure.prototype.raz = function () { this.i = 0; this.n = 0; };

  function Qualite(nx, o) {
    this.nx = nx; this.mode = o.qualite || 'auto'; // 'auto' | un des NIVEAUX
    this.plafond = o.qualiteMax || 'ULTRA'; this.plancher = o.qualiteMin || 'LOW';
    this.cibleFps = o.fps || 60; this.nom = this.mode === 'auto' ? niveauDepart() : String(this.mode).toUpperCase();
    if (!PROFILS[this.nom]) this.nom = 'HIGH';
    this.p = PROFILS[this.nom]; this.charge = 1; // réglage fin dans le profil (0.5..1)
    this.fenetres = 0; this.bonnes = 0; this.dernierChangement = 0; this.journal = [];
  }
  Qualite.prototype.fixer = function (nom, raison) {
    nom = String(nom).toUpperCase(); if (!PROFILS[nom] || nom === this.nom) return;
    var avant = this.nom; this.nom = nom; this.p = PROFILS[nom]; this.charge = 1; this.dernierChangement = maintenant();
    this.journal.push({ t: Math.round(this.dernierChangement), de: avant, vers: nom, raison: raison || 'manuel' }); if (this.journal.length > 30) this.journal.shift();
    this.nx._surQualite();
  };
  /* appelé toutes les 60 images actives : décide de monter ou descendre d'après le 90e centile mesuré */
  Qualite.prototype.evaluer = function (mes) {
    if (this.mode !== 'auto' || mes.n < 60) return;
    var budget = 1000 / this.cibleFps, p90 = mes.centile(mes.dt, 0.9), travail = mes.moyenne(mes.maj) + mes.moyenne(mes.rendu);
    var t = maintenant(), calme = t - this.dernierChangement > 4000, i = NIVEAUX.indexOf(this.nom);
    // le temps d'image dépend aussi de l'écran (120 Hz) : on juge sur le budget de la cible, et sur notre propre travail
    if (p90 > budget * 1.3 || travail > budget * 0.55) {
      this.bonnes = 0; this.fenetres++;
      if (this.charge > 0.55) { this.charge = Math.max(0.5, this.charge - 0.15); }
      else if (this.fenetres >= 2 && i > NIVEAUX.indexOf(this.plancher) && calme) { this.fixer(NIVEAUX[i - 1], 'p90 ' + p90.toFixed(1) + ' ms > budget ' + budget.toFixed(1) + ' ms'); this.fenetres = 0; }
    } else if (p90 < budget * 1.08 && travail < budget * 0.25) {
      this.fenetres = 0; this.bonnes++;
      if (this.charge < 1) this.charge = Math.min(1, this.charge + 0.05);
      else if (this.bonnes >= 6 && i < NIVEAUX.indexOf(this.plafond) && t - this.dernierChangement > 9000) { this.fixer(NIVEAUX[i + 1], 'marge : p90 ' + p90.toFixed(1) + ' ms'); this.bonnes = 0; }
    } else { this.fenetres = 0; }
  };

  var KWN = { VERSION: VERSION, NOM_VERSION: NOM_VERSION, API_NIVEAU: API_NIVEAU, Capacites: Capacites, Horloge: Horloge, PROFILS: PROFILS, NIVEAUX: NIVEAUX, Ease: Ease,
    outils: { borne: borne, mix: mix, lisse: lisse, hasard: hasard, choisir: choisir, rgb: rgb, hex: hex, eclaircir: eclaircir, assombrir: assombrir, bruit2: bruit2, graineAlea: graineAlea } };
  KWN.fixerAlea = function (seed) { alea = seed == null ? Math.random : graineAlea(seed); };

  /* =========================================================================
   * 4. ATLAS DE SPRITES dessinés une fois (aucun fichier, aucun emoji)
   *    Sprites « teintables » en niveaux de clair, sprites « précolorés » (fleurs, pièce, papang)
   * ======================================================================= */
  var SP = {
    doux: 0, etincelle: 1, etoile: 2, anneau: 3, eclat: 4, poussiere: 5, fumee: 6, goutte: 7, bulle: 8, piece: 9,
    frangipanier: 10, flamboyant: 11, jacaranda: 12, vanille: 13, feuille: 14, copeau: 15, eclatVerre: 16, prisme: 17, scintille: 18, braise: 19,
    flamme: 20, rayon: 21, onde: 22, grain: 23, confetti: 24, pulpe: 25, arc: 26, lave: 27, ecume: 28, gemme: 29,
    papang: 30, comete: 31, rond: 32, cendre: 33, pepite: 34, graine: 35, flamboyantEtendard: 36, plaque: 37, lambeau: 38, gousse: 39
  };
  var NB_SP = 40, COLS = 8;
  var PRECOLORE = new Uint8Array(64); [SP.piece, SP.frangipanier, SP.flamboyant, SP.jacaranda, SP.vanille, SP.prisme, SP.papang, SP.pepite, SP.graine, SP.flamboyantEtendard, SP.gousse].forEach(function (i) { PRECOLORE[i] = 1; });
  var TOURNE3D = new Uint8Array(64); [SP.frangipanier, SP.flamboyant, SP.jacaranda, SP.vanille, SP.feuille, SP.confetti, SP.piece, SP.copeau, SP.eclatVerre, SP.prisme, SP.lambeau, SP.flamboyantEtendard, SP.cendre, SP.plaque].forEach(function (i) { TOURNE3D[i] = 1; });

  var ATLAS_CACHE = {};
  function atlas(C) {
    if (ATLAS_CACHE[C]) return ATLAS_CACHE[C];
    var cv = doc.createElement('canvas'); cv.width = cv.height = C * COLS;
    var g = cv.getContext('2d'), R = C / 2 - 1.5;
    for (var i = 0; i < NB_SP; i++) {
      g.save(); g.translate((i % COLS) * C + C / 2, ((i / COLS) | 0) * C + C / 2);
      g.beginPath(); g.rect(-C / 2, -C / 2, C, C); g.clip();
      try { DESSINS[i](g, R, C); } catch (e) {}
      g.restore();
    }
    ATLAS_CACHE[C] = cv; return cv;
  }
  function radial(g, r0, r1, stops) { var gr = g.createRadialGradient(0, 0, r0, 0, 0, r1); for (var i = 0; i < stops.length; i += 2) gr.addColorStop(stops[i], stops[i + 1]); return gr; }
  function rondDoux(g, R, a) { g.fillStyle = radial(g, 0, R, [0, 'rgba(255,255,255,' + a + ')', 0.35, 'rgba(255,255,255,' + a * 0.55 + ')', 1, 'rgba(255,255,255,0)']); g.fillRect(-R, -R, 2 * R, 2 * R); }
  function petale(g, l, w, pointe) { // pétale obovale : étroit à la base, large et arrondi au bout
    g.beginPath(); g.moveTo(0, 0);
    g.bezierCurveTo(w * 0.9, -l * 0.15, w * 1.1, -l * 0.75, w * (pointe || 0.25), -l);
    g.bezierCurveTo(-w * 0.2, -l * 1.05, -w * 0.95, -l * 0.7, -w * 0.55, -l * 0.25);
    g.closePath();
  }
  var DESSINS = [];
  DESSINS[SP.doux] = function (g, R) { rondDoux(g, R, 1); };
  DESSINS[SP.etincelle] = function (g, R) { g.save(); g.scale(1, 0.22); rondDoux(g, R, 1); g.restore(); g.save(); g.scale(1, 0.4); g.fillStyle = radial(g, 0, R * 0.45, [0, 'rgba(255,255,255,1)', 1, 'rgba(255,255,255,0)']); g.fillRect(-R, -R, 2 * R, 2 * R); g.restore(); };
  DESSINS[SP.etoile] = function (g, R) {
    rondDoux(g, R * 0.6, 0.6);
    g.fillStyle = '#fff'; g.beginPath();
    for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4, r = k % 2 ? R * 0.22 : R * 0.95; g.lineTo(Math.cos(a - Math.PI / 2) * r, Math.sin(a - Math.PI / 2) * r); }
    g.closePath(); g.fill();
  };
  DESSINS[SP.anneau] = function (g, R) { g.strokeStyle = '#fff'; g.lineWidth = R * 0.12; g.beginPath(); g.arc(0, 0, R * 0.82, 0, TAU); g.stroke(); g.globalAlpha = 0.35; g.lineWidth = R * 0.3; g.stroke(); };
  DESSINS[SP.eclat] = function (g, R) {
    g.beginPath(); g.moveTo(-R * 0.15, -R * 0.95); g.lineTo(R * 0.7, R * 0.2); g.lineTo(R * 0.05, R * 0.9); g.lineTo(-R * 0.65, R * 0.1); g.closePath();
    var gr = g.createLinearGradient(-R, -R, R, R); gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#d8d8d8'); gr.addColorStop(1, '#9a9a9a'); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = R * 0.06; g.stroke();
  };
  DESSINS[SP.poussiere] = function (g, R) { for (var k = 0; k < 7; k++) { g.save(); g.translate(Math.cos(k * 2.1) * R * 0.3, Math.sin(k * 1.7) * R * 0.3); rondDoux(g, R * 0.55, 0.35); g.restore(); } };
  DESSINS[SP.fumee] = function (g, R) {
    var rnd = graineAlea(7);
    for (var k = 0; k < 14; k++) { g.save(); var a = rnd() * TAU, d = rnd() * R * 0.42; g.translate(Math.cos(a) * d, Math.sin(a) * d); rondDoux(g, R * (0.35 + rnd() * 0.3), 0.22 + rnd() * 0.12); g.restore(); }
  };
  DESSINS[SP.goutte] = function (g, R) {
    g.beginPath(); g.moveTo(0, -R * 0.95); g.bezierCurveTo(R * 0.25, -R * 0.45, R * 0.62, -R * 0.05, R * 0.62, R * 0.32); g.arc(0, R * 0.32, R * 0.62, 0, Math.PI); g.bezierCurveTo(-R * 0.62, -R * 0.05, -R * 0.25, -R * 0.45, 0, -R * 0.95); g.closePath();
    var gr = g.createRadialGradient(-R * 0.2, R * 0.05, R * 0.05, 0, R * 0.3, R * 0.8); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#e6e6e6'); gr.addColorStop(1, '#a8a8a8'); g.fillStyle = gr; g.fill();
    g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-R * 0.22, R * 0.12, R * 0.1, R * 0.2, -0.4, 0, TAU); g.fill();
  };
  DESSINS[SP.bulle] = function (g, R) {
    g.fillStyle = radial(g, R * 0.5, R * 0.9, [0, 'rgba(255,255,255,0)', 0.8, 'rgba(255,255,255,.35)', 1, 'rgba(255,255,255,.9)']); g.beginPath(); g.arc(0, 0, R * 0.88, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-R * 0.35, -R * 0.38, R * 0.18, R * 0.1, -0.7, 0, TAU); g.fill();
  };
  DESSINS[SP.piece] = function (g, R) { // pièce Kwélafé : volcan gravé (dessin original)
    var r = R * 0.9, gr = g.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, '#FFF1A6'); gr.addColorStop(0.45, '#F2C14E'); gr.addColorStop(1, '#A86F12');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.strokeStyle = '#8A5A0A'; g.lineWidth = r * 0.07; g.stroke();
    g.fillStyle = '#E3A92E'; g.beginPath(); g.arc(0, 0, r * 0.74, 0, TAU); g.fill();
    g.fillStyle = '#B07A16'; g.beginPath(); g.moveTo(-r * 0.5, r * 0.32); g.lineTo(-r * 0.12, -r * 0.3); g.lineTo(r * 0.1, -r * 0.3); g.lineTo(r * 0.5, r * 0.32); g.closePath(); g.fill();
    g.fillStyle = '#FFF4C2'; g.beginPath(); g.ellipse(-r * 0.35, -r * 0.45, r * 0.22, r * 0.09, -0.6, 0, TAU); g.fill();
  };
  DESSINS[SP.frangipanier] = function (g, R) { // 5 pétales obovales qui se chevauchent en hélice, cœur jaune
    for (var k = 0; k < 5; k++) {
      g.save(); g.rotate(k * TAU / 5); g.translate(R * 0.06, 0);
      petale(g, R * 0.92, R * 0.42, 0.45);
      var gr = g.createLinearGradient(0, 0, 0, -R); gr.addColorStop(0, '#F5C531'); gr.addColorStop(0.35, '#FCEBA8'); gr.addColorStop(0.6, '#FFFDF6'); gr.addColorStop(1, '#FFFFFF');
      g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(190,160,110,.35)'; g.lineWidth = R * 0.025; g.stroke(); g.restore();
    }
    g.fillStyle = radial(g, 0, R * 0.22, [0, '#E8A410', 1, 'rgba(245,197,49,0)']); g.beginPath(); g.arc(0, 0, R * 0.22, 0, TAU); g.fill();
  };
  DESSINS[SP.flamboyant] = function (g, R) { // pétale en cuillère, rouge écarlate, bord gaufré
    g.save(); g.translate(0, R * 0.8);
    g.beginPath(); g.moveTo(-R * 0.06, 0); g.lineTo(-R * 0.08, -R * 0.55);
    for (var k = 0; k <= 10; k++) { var a = Math.PI + k / 10 * Math.PI, w = 1 + (k % 2 ? 0.06 : -0.04); g.lineTo(Math.cos(a) * R * 0.62 * w, -R * 1.05 + Math.sin(a) * R * 0.6 * w); }
    g.lineTo(R * 0.08, -R * 0.55); g.lineTo(R * 0.06, 0); g.closePath();
    var gr = g.createLinearGradient(0, 0, 0, -R * 1.6); gr.addColorStop(0, '#8E1206'); gr.addColorStop(0.35, '#D7260E'); gr.addColorStop(1, '#F2542D'); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(120,10,0,.35)'; g.lineWidth = R * 0.02; for (var v = -2; v <= 2; v++) { g.beginPath(); g.moveTo(0, -R * 0.5); g.quadraticCurveTo(v * R * 0.12, -R * 1.0, v * R * 0.25, -R * 1.45); g.stroke(); }
    g.restore();
  };
  DESSINS[SP.flamboyantEtendard] = function (g, R) { // le pétale étendard : blanc crème taché de jaune, stries rouges
    g.save(); g.translate(0, R * 0.8);
    g.beginPath(); g.moveTo(-R * 0.06, 0); g.lineTo(-R * 0.08, -R * 0.5); g.arc(0, -R * 1.02, R * 0.56, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(R * 0.06, 0); g.closePath();
    var gr = g.createLinearGradient(0, 0, 0, -R * 1.6); gr.addColorStop(0, '#E8C23A'); gr.addColorStop(0.5, '#FFF3C9'); gr.addColorStop(1, '#FFFBEA'); g.fillStyle = gr; g.fill();
    g.strokeStyle = '#C9200E'; g.lineWidth = R * 0.05; g.lineCap = 'round'; var rnd = graineAlea(3);
    for (var k = 0; k < 9; k++) { var x = (rnd() - 0.5) * R * 0.7, y = -R * (0.7 + rnd() * 0.6); g.beginPath(); g.moveTo(x * 0.6, y + R * 0.15); g.lineTo(x, y); g.stroke(); }
    g.restore();
  };
  DESSINS[SP.jacaranda] = function (g, R) { // fleur en clochette tubulaire, lavande, gorge claire, 5 lobes évasés
    g.save(); g.rotate(-0.5);
    var gr = g.createLinearGradient(0, R * 0.8, 0, -R * 0.8); gr.addColorStop(0, '#6F5FC6'); gr.addColorStop(0.6, '#9C8CE6'); gr.addColorStop(1, '#C3B6F5');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-R * 0.14, R * 0.85); g.bezierCurveTo(-R * 0.18, R * 0.2, -R * 0.42, -R * 0.2, -R * 0.62, -R * 0.55);
    for (var k = 0; k <= 5; k++) { var x = -R * 0.62 + k * R * 0.248; g.quadraticCurveTo(x - R * 0.12, -R * 0.95, x, -R * 0.62); }
    g.bezierCurveTo(R * 0.42, -R * 0.2, R * 0.18, R * 0.2, R * 0.14, R * 0.85); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(0, -R * 0.5, R * 0.32, R * 0.12, 0, 0, TAU); g.fill();
    g.fillStyle = '#4E3FA0'; g.fillRect(-R * 0.05, R * 0.75, R * 0.1, R * 0.2);
    g.restore();
  };
  DESSINS[SP.vanille] = function (g, R) { // orchidée de vanille : 3 sépales et 2 pétales étroits vert-jaune pâle, labelle en trompette à gorge jaune
    var teinte = ['#E7E9A6', '#DCE08F', '#F0F0C0'];
    for (var k = 0; k < 5; k++) {
      g.save(); g.rotate(-Math.PI / 2 + (k - 2) * 0.72 + (k > 2 ? 0.15 : 0)); g.beginPath(); g.ellipse(R * 0.48, 0, R * 0.48, R * 0.13, 0, 0, TAU);
      var gr = g.createLinearGradient(0, 0, R, 0); gr.addColorStop(0, '#C9D27A'); gr.addColorStop(1, teinte[k % 3]); g.fillStyle = gr; g.fill(); g.restore();
    }
    g.save(); g.translate(0, R * 0.12);
    g.fillStyle = '#F4F1C4'; g.beginPath(); g.moveTo(-R * 0.2, -R * 0.15); g.quadraticCurveTo(-R * 0.42, R * 0.55, 0, R * 0.62); g.quadraticCurveTo(R * 0.42, R * 0.55, R * 0.2, -R * 0.15); g.closePath(); g.fill();
    g.fillStyle = radial(g, 0, R * 0.3, [0, '#E9B820', 1, 'rgba(233,184,32,0)']); g.beginPath(); g.ellipse(0, R * 0.2, R * 0.16, R * 0.26, 0, 0, TAU); g.fill();
    g.restore();
  };
  DESSINS[SP.feuille] = function (g, R) {
    g.beginPath(); g.moveTo(0, R * 0.95); g.bezierCurveTo(R * 0.7, R * 0.3, R * 0.55, -R * 0.6, 0, -R * 0.95); g.bezierCurveTo(-R * 0.55, -R * 0.6, -R * 0.7, R * 0.3, 0, R * 0.95);
    var gr = g.createLinearGradient(-R, 0, R, 0); gr.addColorStop(0, '#bdbdbd'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#9d9d9d'); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(80,80,80,.45)'; g.lineWidth = R * 0.05; g.beginPath(); g.moveTo(0, R * 0.95); g.lineTo(0, -R * 0.8); g.stroke();
    g.lineWidth = R * 0.03; for (var k = -3; k <= 3; k++) { if (!k) continue; g.beginPath(); g.moveTo(0, k * R * 0.2); g.lineTo((k > 0 ? 1 : -1) * R * 0.38, k * R * 0.2 - R * 0.22); g.stroke(); }
  };
  DESSINS[SP.copeau] = function (g, R) { // écharde de bois, fil visible
    g.beginPath(); g.moveTo(-R * 0.12, -R * 0.95); g.lineTo(R * 0.16, -R * 0.6); g.lineTo(R * 0.1, R * 0.95); g.lineTo(-R * 0.14, R * 0.5); g.closePath();
    g.fillStyle = '#e8e8e8'; g.fill(); g.strokeStyle = 'rgba(90,90,90,.5)'; g.lineWidth = R * 0.03; for (var k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(k * R * 0.05, -R * 0.8); g.lineTo(k * R * 0.05, R * 0.8); g.stroke(); }
  };
  DESSINS[SP.eclatVerre] = function (g, R) {
    g.beginPath(); g.moveTo(-R * 0.05, -R * 0.95); g.lineTo(R * 0.55, R * 0.4); g.lineTo(-R * 0.4, R * 0.85); g.closePath();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = R * 0.08; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(-R * 0.02, -R * 0.7); g.lineTo(R * 0.12, -R * 0.2); g.lineTo(-R * 0.08, -R * 0.3); g.fill();
  };
  DESSINS[SP.prisme] = function (g, R) { // gemme taillée : facettes saturées, arêtes sombres, reflets francs (lisible même à 14 px)
    var pts = [[0, -R * 0.95], [R * 0.62, -R * 0.2], [R * 0.36, R * 0.88], [-R * 0.4, R * 0.84], [-R * 0.62, -R * 0.26]];
    var cols = ['#38B6E8', '#B45CF0', '#F5A524', '#2FCB8B', '#EE4E8B'], ombre = ['#1B7FB0', '#7A32B8', '#C07A0C', '#17935F', '#B02D63'];
    for (var k = 0; k < 5; k++) { var a = pts[k], b = pts[(k + 1) % 5]; g.beginPath(); g.moveTo(0, R * 0.02); g.lineTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.closePath(); var gr = g.createLinearGradient(a[0], a[1], b[0] * 0.3, b[1] * 0.3); gr.addColorStop(0, cols[k]); gr.addColorStop(1, ombre[k]); g.fillStyle = gr; g.fill(); }
    g.strokeStyle = 'rgba(20,10,40,.75)'; g.lineWidth = R * 0.07; g.lineJoin = 'round'; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.stroke();
    g.strokeStyle = 'rgba(20,10,40,.35)'; g.lineWidth = R * 0.04; pts.forEach(function (p) { g.beginPath(); g.moveTo(0, R * 0.02); g.lineTo(p[0], p[1]); g.stroke(); });
    g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.moveTo(-R * 0.3, -R * 0.55); g.lineTo(-R * 0.05, -R * 0.78); g.lineTo(R * 0.08, -R * 0.45); g.closePath(); g.fill();
  };
  DESSINS[SP.scintille] = function (g, R) { rondDoux(g, R * 0.35, 1); g.fillStyle = '#fff'; [0, Math.PI / 2].forEach(function (a) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-R * 0.95, 0); g.quadraticCurveTo(0, -R * 0.05, R * 0.95, 0); g.quadraticCurveTo(0, R * 0.05, -R * 0.95, 0); g.fill(); g.restore(); }); };
  DESSINS[SP.braise] = function (g, R) { g.fillStyle = radial(g, 0, R * 0.6, [0, '#fff', 0.3, 'rgba(255,255,255,.9)', 1, 'rgba(255,255,255,0)']); g.beginPath(); g.ellipse(0, 0, R * 0.35, R * 0.6, 0, 0, TAU); g.fill(); };
  DESSINS[SP.flamme] = function (g, R) {
    g.beginPath(); g.moveTo(0, -R * 0.95); g.bezierCurveTo(R * 0.25, -R * 0.4, R * 0.7, 0, R * 0.5, R * 0.55); g.arc(0, R * 0.5, R * 0.5, 0, Math.PI); g.bezierCurveTo(-R * 0.7, 0, -R * 0.2, -R * 0.4, 0, -R * 0.95);
    var gr = g.createRadialGradient(0, R * 0.45, 0, 0, R * 0.2, R); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fill();
  };
  DESSINS[SP.rayon] = function (g, R) { var gr = g.createLinearGradient(0, -R, 0, R); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(-R * 0.08, -R); g.lineTo(R * 0.08, -R); g.lineTo(R * 0.3, R); g.lineTo(-R * 0.3, R); g.fill(); };
  DESSINS[SP.onde] = function (g, R) { g.fillStyle = radial(g, R * 0.55, R * 0.95, [0, 'rgba(255,255,255,0)', 0.7, 'rgba(255,255,255,.55)', 0.85, 'rgba(255,255,255,1)', 1, 'rgba(255,255,255,0)']); g.beginPath(); g.arc(0, 0, R * 0.98, 0, TAU); g.fill(); };
  DESSINS[SP.grain] = function (g, R) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, R * 0.42, R * 0.32, 0.4, 0, TAU); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(R * 0.1, R * 0.1, R * 0.3, R * 0.2, 0.4, 0, TAU); g.fill(); };
  DESSINS[SP.confetti] = function (g, R) { g.fillStyle = '#fff'; g.fillRect(-R * 0.35, -R * 0.75, R * 0.7, R * 1.5); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, -R * 0.75, R * 0.35, R * 1.5); };
  DESSINS[SP.pulpe] = function (g, R) {
    g.beginPath(); for (var k = 0; k < 9; k++) { var a = k / 9 * TAU, r = R * (0.62 + ((k * 7) % 3) * 0.08); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
    g.fillStyle = radial(g, 0, R * 0.75, [0, '#ffffff', 0.7, '#dcdcdc', 1, '#b0b0b0']); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(-R * 0.2, -R * 0.2, R * 0.12, 0, TAU); g.fill();
  };
  DESSINS[SP.arc] = function (g, R) { rondDoux(g, R, 0.8); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, R * 0.12, 0, TAU); g.fill(); };
  DESSINS[SP.lave] = function (g, R) {
    g.fillStyle = radial(g, 0, R * 0.85, [0, '#ffffff', 0.55, '#f0f0f0', 0.8, '#777', 1, 'rgba(60,60,60,0)']); g.beginPath(); g.arc(0, 0, R * 0.85, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(40,40,40,.55)'; g.lineWidth = R * 0.08; var rnd = graineAlea(11); for (var k = 0; k < 5; k++) { g.beginPath(); var a = rnd() * TAU; g.moveTo(Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2); g.lineTo(Math.cos(a + 0.4) * R * 0.7, Math.sin(a + 0.4) * R * 0.7); g.stroke(); }
  };
  DESSINS[SP.ecume] = function (g, R) { var rnd = graineAlea(5); for (var k = 0; k < 10; k++) { g.fillStyle = 'rgba(255,255,255,' + (0.5 + rnd() * 0.5) + ')'; g.beginPath(); g.arc((rnd() - 0.5) * R * 1.2, (rnd() - 0.5) * R * 0.8, R * (0.08 + rnd() * 0.2), 0, TAU); g.fill(); } };
  DESSINS[SP.gemme] = function (g, R) { // gemme octogonale teintable : niveaux de gris contrastés (la teinte vient de la couleur de l'émetteur)
    var n = 8, rr = R * 0.86; g.beginPath(); for (var k = 0; k < n; k++) { var a = k / n * TAU + Math.PI / 8; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fillStyle = '#9a9a9a'; g.fill();
    for (var q = 0; q < n; q++) { var a1 = q / n * TAU + Math.PI / 8, a2 = (q + 1) / n * TAU + Math.PI / 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr); g.lineTo(Math.cos(a2) * rr, Math.sin(a2) * rr); g.closePath(); var l = 0.55 + 0.45 * Math.cos(a1 - 2.2); g.fillStyle = 'rgb(' + ((110 + 145 * l) | 0) + ',' + ((110 + 145 * l) | 0) + ',' + ((110 + 145 * l) | 0) + ')'; g.fill(); }
    g.beginPath(); for (var j = 0; j < n; j++) { var b2 = j / n * TAU + Math.PI / 8; g.lineTo(Math.cos(b2) * rr * 0.5, Math.sin(b2) * rr * 0.5); } g.closePath(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill();
    g.strokeStyle = 'rgba(30,30,30,.7)'; g.lineWidth = R * 0.06; g.lineJoin = 'round'; g.beginPath(); for (var m = 0; m < n; m++) { var c = m / n * TAU + Math.PI / 8; g.lineTo(Math.cos(c) * rr, Math.sin(c) * rr); } g.closePath(); g.stroke();
  };
  DESSINS[SP.papang] = function (g, R) { // papangue (busard de la Réunion) vu de dessous, ailes en planeur, barres claires
    g.save(); g.rotate(-Math.PI / 2);
    var gr = g.createLinearGradient(0, -R, 0, R); gr.addColorStop(0, '#5A3A22'); gr.addColorStop(1, '#3B2414');
    g.fillStyle = gr; g.beginPath(); g.moveTo(R * 0.55, 0);
    g.quadraticCurveTo(R * 0.2, -R * 0.15, R * 0.05, -R * 0.95); g.lineTo(-R * 0.15, -R * 0.9); g.quadraticCurveTo(-R * 0.1, -R * 0.3, -R * 0.35, -R * 0.12);
    g.lineTo(-R * 0.75, -R * 0.2); g.lineTo(-R * 0.72, R * 0.2); g.lineTo(-R * 0.35, R * 0.12);
    g.quadraticCurveTo(-R * 0.1, R * 0.3, -R * 0.15, R * 0.9); g.lineTo(R * 0.05, R * 0.95); g.quadraticCurveTo(R * 0.2, R * 0.15, R * 0.55, 0); g.fill();
    g.strokeStyle = 'rgba(230,210,180,.55)'; g.lineWidth = R * 0.04; for (var k = 1; k <= 3; k++) { g.beginPath(); g.moveTo(-R * 0.02, -k * R * 0.22); g.lineTo(-R * 0.12, -k * R * 0.22 - R * 0.05); g.stroke(); g.beginPath(); g.moveTo(-R * 0.02, k * R * 0.22); g.lineTo(-R * 0.12, k * R * 0.22 + R * 0.05); g.stroke(); }
    g.fillStyle = '#F2C14E'; g.beginPath(); g.arc(R * 0.5, 0, R * 0.05, 0, TAU); g.fill();
    g.restore();
  };
  DESSINS[SP.comete] = function (g, R) { var gr = g.createLinearGradient(-R, 0, R, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.8, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-R, 0); g.quadraticCurveTo(R * 0.4, -R * 0.3, R * 0.85, 0); g.quadraticCurveTo(R * 0.4, R * 0.3, -R, 0); g.fill(); g.translate(R * 0.6, 0); rondDoux(g, R * 0.4, 1); };
  DESSINS[SP.rond] = function (g, R) { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, R * 0.7, 0, TAU); g.fill(); };
  DESSINS[SP.cendre] = function (g, R) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-R * 0.5, -R * 0.2); g.lineTo(R * 0.1, -R * 0.55); g.lineTo(R * 0.55, R * 0.05); g.lineTo(-R * 0.1, R * 0.5); g.closePath(); g.fill(); };
  DESSINS[SP.pepite] = function (g, R) {
    g.beginPath(); var rnd = graineAlea(19); for (var k = 0; k < 10; k++) { var a = k / 10 * TAU, r = R * (0.55 + rnd() * 0.25); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8); } g.closePath();
    var gr = g.createLinearGradient(-R, -R, R, R); gr.addColorStop(0, '#FFF3B0'); gr.addColorStop(0.4, '#F5C542'); gr.addColorStop(1, '#9A6408'); g.fillStyle = gr; g.fill();
    g.fillStyle = 'rgba(255,255,240,.9)'; g.beginPath(); g.ellipse(-R * 0.2, -R * 0.2, R * 0.15, R * 0.07, -0.5, 0, TAU); g.fill();
  };
  DESSINS[SP.graine] = function (g, R) { g.fillStyle = radial(g, 0, R * 0.5, [0, '#6B3E1E', 1, '#2B160A']); g.beginPath(); g.ellipse(0, 0, R * 0.28, R * 0.45, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-R * 0.08, -R * 0.15, R * 0.06, R * 0.12, 0, 0, TAU); g.fill(); };
  DESSINS[SP.plaque] = function (g, R) { g.beginPath(); g.moveTo(-R * 0.7, -R * 0.4); g.lineTo(R * 0.5, -R * 0.6); g.lineTo(R * 0.7, R * 0.3); g.lineTo(-R * 0.4, R * 0.6); g.closePath(); var gr = g.createLinearGradient(-R, -R, R, R); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#bdbdbd'); gr.addColorStop(0.55, '#f5f5f5'); gr.addColorStop(1, '#8c8c8c'); g.fillStyle = gr; g.fill(); };
  DESSINS[SP.lambeau] = function (g, R) { g.beginPath(); g.moveTo(-R * 0.6, -R * 0.5); g.quadraticCurveTo(0, -R * 0.8, R * 0.6, -R * 0.4); g.lineTo(R * 0.4, R * 0.1); g.lineTo(R * 0.55, R * 0.55); g.quadraticCurveTo(0, R * 0.3, -R * 0.5, R * 0.6); g.closePath(); g.fillStyle = '#eee'; g.fill(); g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = R * 0.03; for (var k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-R * 0.5, k * R * 0.18); g.lineTo(R * 0.5, k * R * 0.18 - R * 0.1); g.stroke(); } };
  DESSINS[SP.gousse] = function (g, R) { // gousse de vanille noire et luisante
    g.save(); g.rotate(0.6); var gr = g.createLinearGradient(-R * 0.1, 0, R * 0.1, 0); gr.addColorStop(0, '#1E120A'); gr.addColorStop(0.5, '#4A2E1A'); gr.addColorStop(1, '#140C06'); g.fillStyle = gr;
    g.beginPath(); g.ellipse(0, 0, R * 0.12, R * 0.92, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,230,190,.35)'; g.lineWidth = R * 0.03; g.beginPath(); g.moveTo(-R * 0.03, -R * 0.8); g.lineTo(-R * 0.03, R * 0.8); g.stroke(); g.restore();
  };
  KWN.SPRITES = SP; KWN.atlas = atlas;

  /* =========================================================================
   * 5. MOTEUR DE PARTICULES « Next » : réserve SoA en tableaux typés, zéro allocation par image
   *    Paramètres : gravité, vent, friction, inertie (masse), vitesse, accélération, rotation, taille, opacité,
   *    durée de vie, couleur, émission (formes), collision simplifiée, trajectoires (balistique, orbite, spirale,
   *    chercheuse, bézier, sinus), attraction, répulsion, turbulence (curl), courbes d'évolution,
   *    traînées lumineuses, profondeur simulée, halo de bloom simulé.
   * ======================================================================= */
  var LUT = 32, TRAIL = 8;
  var TRAJ = { balistique: 0, orbite: 1, spirale: 2, chercheuse: 3, bezier: 4, sinus: 5 };
  function lut(courbe, defaut) { // [v0, v1, ...] répartis sur la vie -> table de 32 valeurs
    var t = new Float32Array(LUT); if (!courbe) { t.fill(defaut); return t; }
    if (typeof courbe === 'number') { for (var k = 0; k < LUT; k++) t[k] = mix(1, courbe, k / (LUT - 1)); return t; }
    var n = courbe.length - 1;
    for (var i = 0; i < LUT; i++) { var f = i / (LUT - 1) * n, j = Math.min(n - 1, f | 0), r = f - j; t[i] = n ? courbe[j] + (courbe[j + 1] - courbe[j]) * r : courbe[0]; }
    return t;
  }
  function lutCouleur(stops) { var t = new Float32Array(LUT * 3), n = stops.length - 1; for (var i = 0; i < LUT; i++) { var f = i / (LUT - 1) * n, j = Math.min(n - 1, f | 0), r = f - j, a = rgb(stops[j]), b = rgb(stops[Math.min(n, j + 1)]); t[i * 3] = mix(a[0], b[0], r); t[i * 3 + 1] = mix(a[1], b[1], r); t[i * 3 + 2] = mix(a[2], b[2], r); } return t; }
  var DEF_ID = 0;
  function compiler(e) {
    var d = { id: DEF_ID++, src: e };
    d.sp = typeof e.sprite === 'number' ? e.sprite : (SP[e.sprite || 'doux'] || 0);
    d.add = e.melange === 'add'; d.vie = e.vie || [0.6, 1]; d.vitesse = e.vitesse || [0, 0]; d.taille = e.taille || [4, 7];
    d.lT = lut(e.courbeTaille != null ? e.courbeTaille : e.tailleFin, 1); d.lA = lut(e.courbeAlpha || [1, 1, 1, 0], 1); d.lV = lut(e.courbeVitesse, 1);
    d.lC = e.degrade ? lutCouleur(e.degrade) : null; d.fin = e.couleurFin ? rgb(e.couleurFin) : null;
    d.grav = e.gravite || 0; d.vent = e.vent == null ? 0.3 : e.vent; d.frein = e.frein || 0; d.masse = e.masse || 1;
    d.ax = e.acceleration ? e.acceleration[0] : 0; d.ay = e.acceleration ? e.acceleration[1] : 0;
    d.turb = e.turbulence ? (typeof e.turbulence === 'number' ? { force: e.turbulence, freq: 0.012, vitesse: 0.4 } : e.turbulence) : null;
    d.attr = e.attraction || 0; d.traj = TRAJ[e.trajectoire] || 0; d.orb = e.orbite || { vitesse: 4, expansion: 0 }; d.sin = e.sinus || { ampl: 30, freq: 8 };
    d.chercheuse = e.chercheuse || { vitesse: 900, braquage: 6 };
    d.col = e.collision || null; d.trainee = !!e.trainee; d.prof = e.profondeur || null; d.lumiere = !!e.lumiere; d.scint = !!e.scintille;
    d.aligne = !!e.alignement || !!e.etirement; d.etir = e.etirement || 0; d.etirMax = e.etirementMax || 5;
    d.flip = e.retourne == null ? !!TOURNE3D[d.sp] : !!e.retourne; d.flipV = e.vitesseRetourne || 7;
    d.pre = !!PRECOLORE[d.sp] && !e.teinter;
    d.rotA = e.rotation ? [e.rotation[0] * Math.PI / 180, e.rotation[1] * Math.PI / 180] : [0, TAU];
    d.rotV = e.vitesseRotation ? [e.vitesseRotation[0] * Math.PI / 180, e.vitesseRotation[1] * Math.PI / 180] : [0, 0];
    return d;
  }

  function Particules(nx, cap, traineesMax) {
    this.nx = nx; this.cap = cap; this.n = 0; this.refusees = 0; this.emises = 0; this.horloge = 0;
    var F = function () { return new Float32Array(cap); };
    this.X = F(); this.Y = F(); this.Z = F(); this.VX = F(); this.VY = F(); this.AGE = F(); this.VIE = F(); this.T = F(); this.ROT = F(); this.VR = F();
    this.R = F(); this.G = F(); this.B = F(); this.A = F(); this.OX = F(); this.OY = F(); this.TX = F(); this.TY = F(); this.CX = F(); this.CY = F(); this.S = F(); this.ANG = F(); this.RAD = F();
    this.D = new Uint16Array(cap); this.TR = new Int16Array(cap).fill(-1);
    this.defs = [];
    this.trMax = traineesMax; this.trX = new Float32Array(Math.max(1, traineesMax) * TRAIL); this.trY = new Float32Array(Math.max(1, traineesMax) * TRAIL); this.trN = new Uint8Array(Math.max(1, traineesMax)); this.trLibres = []; for (var k = traineesMax - 1; k >= 0; k--) this.trLibres.push(k);
    // tampons de rendu : 11 flottants par instance (x, y, taille, rot, r, g, b, a, sprite, sx, sy)
    this.instCap = cap * 2 + traineesMax * 12 + 64; this.instN = new Float32Array(this.instCap * 11); this.instA = new Float32Array(this.instCap * 11); this.nN = 0; this.nA = 0;
    this.attracteurs = []; this.gravite = 1; this.ventX = 0; this.ventY = 0; this.sol = null;
  }
  Particules.prototype.def = function (e) { if (e && e.__kwn != null) return this.defs[e.__kwn] ? e.__kwn : this._ajouteDef(e); return this._ajouteDef(e); };
  Particules.prototype._ajouteDef = function (e) { if (this.defs.length > 1500) { this.defsRefusees = (this.defsRefusees || 0) + 1; return 0; } var d = compiler(e); this.defs.push(d); try { Object.defineProperty(e, '__kwn', { value: this.defs.length - 1, configurable: true }); } catch (err) {} return this.defs.length - 1; };

  /* émission d'une couche : o = { x, y, couleur, intensite, angle, cible:[x,y], vitesse:[vx,vy], echelle, silhouette } */
  var DEP = [0, 0];
  Particules.prototype.depart = function (e, o) {
    var f = o.forme || e.forme || 'point', r = (e.rayon || 0) * (o.echelle || 1), x = o.x, y = o.y;
    if (f === 'cercle') { var a = alea() * TAU, rr = r * Math.sqrt(alea()); DEP[0] = x + Math.cos(a) * rr; DEP[1] = y + Math.sin(a) * rr; }
    else if (f === 'anneau') { var b = alea() * TAU; DEP[0] = x + Math.cos(b) * r; DEP[1] = y + Math.sin(b) * r; }
    else if (f === 'ligne') { var l = (o.longueur || e.longueur || 100) / 2, an = (o.angleLigne || 0) * Math.PI / 180, u = hasard(-l, l); DEP[0] = x + Math.cos(an) * u; DEP[1] = y + Math.sin(an) * u; }
    else if (f === 'rect') { var w = o.largeur || e.largeur || 60, h = o.hauteur || e.hauteur || 60; DEP[0] = x + hasard(-w / 2, w / 2); DEP[1] = y + hasard(-h / 2, h / 2); }
    else if (f === 'silhouette' && o.silhouette && o.silhouette.points.length) { var p = o.silhouette.points, q = ((alea() * p.length / 2) | 0) * 2; this._sil = q >> 1; DEP[0] = x + p[q] * (o.silhouette.echelle || 1); DEP[1] = y + p[q + 1] * (o.silhouette.echelle || 1); }
    else if (f === 'ecranHaut') { DEP[0] = hasard(-20, this.nx.L + 20); DEP[1] = -20; }
    else if (f === 'ecran') { DEP[0] = hasard(0, this.nx.L); DEP[1] = hasard(0, this.nx.H); }
    else { DEP[0] = x; DEP[1] = y; }
    return DEP;
  };
  Particules.prototype.emettre = function (e, o, nbForce) {
    if (o.trajectoire && e.trajectoire !== o.trajectoire && !e.fixe && TRAJ[o.trajectoire] != null) { var cj = e.__tj; if (!cj) { cj = {}; try { Object.defineProperty(e, '__tj', { value: cj }); } catch (err) {} } if (!cj[o.trajectoire]) cj[o.trajectoire] = fusion(e, { trajectoire: o.trajectoire }); e = cj[o.trajectoire]; if (!o.cible && (o.trajectoire === 'bezier' || o.trajectoire === 'chercheuse')) o = fusion(o, { cible: [o.x + 140, o.y - 240] }); }
    var di = this.def(e), d = this.defs[di], q = this.nx.qualite, nb;
    if (nbForce != null) nb = nbForce;
    else { var base = plage(e.nb == null ? 10 : e.nb); nb = e.fixe ? base : Math.round(base * q.p.emission * q.charge * (o.intensite == null ? 1 : o.intensite)); if (base > 0 && nb < 1) nb = 1; }
    var pal = e.couleur, oc = o.couleur;
    for (var j = 0; j < nb; j++) {
      if (this.n >= this.cap || this.n >= q.p.particules) { this.refusees += nb - j; break; }
      var i = this.n++, p = this.depart(e, o); this.emises++;
      var ang;
      if (e.cone) ang = (e.cone[0] + (o.angle || 0) + hasard(-e.cone[1] / 2, e.cone[1] / 2)) * Math.PI / 180;
      else if (e.radial !== false && (p[0] !== o.x || p[1] !== o.y)) ang = Math.atan2(p[1] - o.y, p[0] - o.x);
      else ang = o.angle != null && e.angle == null ? o.angle * Math.PI / 180 : e.angle != null ? e.angle * Math.PI / 180 : alea() * TAU;
      var sp = plage(d.vitesse) * (o.forceVitesse || 1);
      this.X[i] = p[0]; this.Y[i] = p[1]; this.OX[i] = o.x; this.OY[i] = o.y;
      this.VX[i] = Math.cos(ang) * sp + (o.vitesse ? o.vitesse[0] * (e.herite || 0) : 0);
      this.VY[i] = Math.sin(ang) * sp + (o.vitesse ? o.vitesse[1] * (e.herite || 0) : 0);
      this.AGE[i] = -(e.delai || 0) - (e.etale ? alea() * e.etale : 0); this.VIE[i] = plage(d.vie);
      this.T[i] = plage(d.taille) * (o.echelle || 1) * (o.taille || 1);
      this.ROT[i] = hasard(d.rotA[0], d.rotA[1]); this.VR[i] = hasard(d.rotV[0], d.rotV[1]) * (alea() < 0.5 ? -1 : 1);
      this.S[i] = alea(); this.Z[i] = d.prof ? hasard(d.prof[0], d.prof[1]) : 0; this.A[i] = 1;
      var c;
      if (d.pre) c = BLANC;
      else if (pal === 'base' || (pal == null && oc)) c = rgb(oc || '#FFFFFF');
      else if (pal === 'silhouette' && o.silhouette && o.silhouette.couleurs) c = o.silhouette.couleurs[this._sil] || BLANC;
      else if (Array.isArray(pal)) c = rgb(choisir(pal));
      else if (pal) c = rgb(pal);
      else c = rgb(oc || '#FFFFFF');
      var v = e.variation ? hasard(-e.variation, e.variation) : 0;
      this.R[i] = borne(c[0] + v, 0, 1); this.G[i] = borne(c[1] + v, 0, 1); this.B[i] = borne(c[2] + v, 0, 1);
      var tg = o.cible || null;
      this.TX[i] = tg ? tg[0] : o.x; this.TY[i] = tg ? tg[1] : o.y;
      if (d.traj === 4) { var mx = (p[0] + this.TX[i]) / 2, my = (p[1] + this.TY[i]) / 2, dx = this.TX[i] - p[0], dy = this.TY[i] - p[1], cb = (e.courbure == null ? 0.5 : e.courbure) * (alea() < 0.5 ? -1 : 1) * hasard(0.5, 1); this.CX[i] = mx - dy * cb; this.CY[i] = my + dx * cb - Math.abs(dx) * 0.2; }
      if (d.traj === 1 || d.traj === 2) { this.ANG[i] = Math.atan2(p[1] - o.y, p[0] - o.x); this.RAD[i] = Math.hypot(p[0] - o.x, p[1] - o.y); }
      this.D[i] = di; this.TR[i] = -1;
      if (d.trainee && this.trLibres.length && this.nx.qualite.p.trainees) { var s = this.trLibres.pop(); this.TR[i] = s; this.trN[s] = 0; }
    }
    this.nx._reveiller();
    return nb;
  };
  var BLANC = [1, 1, 1];
  Particules.prototype.tuer = function (i) {
    if (this.TR[i] >= 0) this.trLibres.push(this.TR[i]);
    var l = --this.n; if (i === l) { this.TR[l] = -1; return; }
    var A = ['X', 'Y', 'Z', 'VX', 'VY', 'AGE', 'VIE', 'T', 'ROT', 'VR', 'R', 'G', 'B', 'A', 'OX', 'OY', 'TX', 'TY', 'CX', 'CY', 'S', 'ANG', 'RAD', 'D', 'TR'];
    for (var k = 0; k < 25; k++) { var t = this[A[k]]; t[i] = t[l]; }
    this.TR[l] = -1;
  };
  Particules.prototype.vider = function () { for (var i = 0; i < this.n; i++) if (this.TR[i] >= 0) this.trLibres.push(this.TR[i]); this.TR.fill(-1); this.n = 0; };

  Particules.prototype.simuler = function (dt) {
    if (!this.n) return;
    this.horloge += dt;
    var H = this.nx.H, L = this.nx.L, at = this.attracteurs, nat = at.length, gv = this.gravite, wx = this.ventX, wy = this.ventY, hz = this.horloge;
    var i = 0;
    while (i < this.n) {
      var age = this.AGE[i] + dt; this.AGE[i] = age;
      if (age < 0) { i++; continue; }
      var vie = this.VIE[i]; if (age >= vie) { this.tuer(i); continue; }
      var d = this.defs[this.D[i]], t = age / vie, li = (t * (LUT - 1)) | 0, x = this.X[i], y = this.Y[i], vx = this.VX[i], vy = this.VY[i];
      if (d.traj === 1 || d.traj === 2) {
        this.ANG[i] += d.orb.vitesse * dt * d.lV[li]; if (d.traj === 2) this.RAD[i] += (d.orb.expansion || 60) * dt;
        var nx2 = this.OX[i] + Math.cos(this.ANG[i]) * this.RAD[i], ny2 = this.OY[i] + Math.sin(this.ANG[i]) * this.RAD[i];
        vx = (nx2 - x) / Math.max(dt, 1e-4); vy = (ny2 - y) / Math.max(dt, 1e-4); x = nx2; y = ny2;
      } else if (d.traj === 4) {
        var k = Ease.entreeSortieCubique(t), u = 1 - k, bx = u * u * this.X[i] + 0, by = 0;
        // bézier quadratique depuis l'origine émise (stockée au premier passage dans OX/OY quand l'âge est petit)
        var px = this.OX[i], py = this.OY[i]; bx = u * u * px + 2 * u * k * this.CX[i] + k * k * this.TX[i]; by = u * u * py + 2 * u * k * this.CY[i] + k * k * this.TY[i];
        vx = (bx - x) / Math.max(dt, 1e-4); vy = (by - y) / Math.max(dt, 1e-4); x = bx; y = by;
      } else {
        var ax = d.ax + wx * d.vent, ay = d.ay + d.grav * gv + wy * d.vent;
        if (d.turb) { var cv = curl(x * d.turb.freq + hz * d.turb.vitesse, y * d.turb.freq + this.S[i] * 7); ax += cv[0] * d.turb.force; ay += cv[1] * d.turb.force; }
        if (d.attr) { var ox = this.OX[i] - x, oy = this.OY[i] - y, od = Math.sqrt(ox * ox + oy * oy) + 1; ax += ox / od * d.attr; ay += oy / od * d.attr; }
        for (var a = 0; a < nat; a++) {
          var A = at[a], dx = A.x - x, dy = A.y - y, dd = dx * dx + dy * dy, rr = A.rayon * A.rayon;
          if (dd < rr) { var di = Math.sqrt(dd) + 1, f = A.force * (1 - dd / rr); if (A.type === 'vortex') { ax += -dy / di * f; ay += dx / di * f; ax += dx / di * f * 0.25; ay += dy / di * f * 0.25; } else { ax += dx / di * f; ay += dy / di * f; } }
        }
        if (d.traj === 3) { var tx = this.TX[i] - x, ty = this.TY[i] - y, td = Math.sqrt(tx * tx + ty * ty) + 1, vm = d.chercheuse.vitesse, st = Math.min(1, d.chercheuse.braquage * dt * (0.4 + t * 1.6)); vx += (tx / td * vm - vx) * st; vy += (ty / td * vm - vy) * st; if (td < 14) { this.AGE[i] = vie; } }
        var im = 1 / d.masse; vx += ax * im * dt; vy += ay * im * dt;
        if (d.frein) { var fr = Math.exp(-d.frein * dt); vx *= fr; vy *= fr; }
        var sc = d.lV[li];
        if (d.traj === 5) { var sp2 = Math.sqrt(vx * vx + vy * vy) + 1e-3, w = Math.cos(age * d.sin.freq + this.S[i] * 6) * d.sin.ampl * d.sin.freq; x += -vy / sp2 * w * dt; y += vx / sp2 * w * dt; }
        x += vx * dt * sc; y += vy * dt * sc;
        if (d.col) {
          var c = d.col, sol = c.sol === 'bas' || c.sol == null ? (this.sol != null ? this.sol : H - 4) : c.sol === 'origine' ? this.OY[i] + (c.decalage || 40) : c.sol;
          if (y > sol && vy > 0) { if (c.mort) { this.tuer(i); continue; } y = sol; vy = -vy * (c.rebond == null ? 0.35 : c.rebond); vx *= c.friction == null ? 0.75 : c.friction; if (vy > -20) vy = 0; this.VR[i] *= 0.6; }
          if (c.murs) { if (x < 0 && vx < 0) { x = 0; vx = -vx * (c.rebond || 0.35); } else if (x > L && vx > 0) { x = L; vx = -vx * (c.rebond || 0.35); } }
        }
      }
      this.X[i] = x; this.Y[i] = y; this.VX[i] = vx; this.VY[i] = vy; this.ROT[i] += this.VR[i] * dt;
      var s = this.TR[i];
      if (s >= 0) { var b0 = s * TRAIL, nT = this.trN[s]; if (nT < TRAIL) this.trN[s] = ++nT; for (var q = nT - 1; q > 0; q--) { this.trX[b0 + q] = this.trX[b0 + q - 1]; this.trY[b0 + q] = this.trY[b0 + q - 1]; } this.trX[b0] = x; this.trY[b0] = y; }
      i++;
    }
  };

  /* préparation des instances (couleur, taille, alpha selon l'âge, halo, traînées) */
  Particules.prototype.preparer = function () {
    var IN = this.instN, IA = this.instA, nN = 0, nA = 0, cap = this.instCap, q = this.nx.qualite.p, bloom = q.bloom, prof = q.profondeur, fog = this.nx.brume;
    for (var i = 0; i < this.n; i++) {
      var age = this.AGE[i]; if (age < 0) continue;
      var d = this.defs[this.D[i]], t = age / this.VIE[i], li = (t * (LUT - 1)) | 0;
      var al = d.lA[li] * this.A[i]; if (d.scint) al *= 0.55 + 0.45 * Math.sin(age * 24 + this.S[i] * 40);
      if (al < 0.004) continue;
      var r = this.R[i], g = this.G[i], b = this.B[i];
      if (d.lC) { r = d.lC[li * 3] * (d.pre ? 1 : 1); g = d.lC[li * 3 + 1]; b = d.lC[li * 3 + 2]; }
      else if (d.fin) { r = mix(r, d.fin[0], t); g = mix(g, d.fin[1], t); b = mix(b, d.fin[2], t); }
      var taille = this.T[i] * d.lT[li], z = this.Z[i];
      if (z > 0 && prof) { taille *= 1 - 0.5 * z; al *= 1 - 0.5 * z; r = mix(r, fog[0], z * 0.45); g = mix(g, fog[1], z * 0.45); b = mix(b, fog[2], z * 0.45); }
      if (taille < 0.3) continue;
      var rot = this.ROT[i], sx = 1, sy = 1, vx = this.VX[i], vy = this.VY[i];
      if (d.aligne) { rot = Math.atan2(vy, vx); if (d.etir) sx = 1 + Math.min(d.etirMax, Math.sqrt(vx * vx + vy * vy) * d.etir); }
      if (d.flip) sy = Math.cos(age * d.flipV + this.S[i] * TAU) * 0.85 + (sy > 0 ? 0.15 : -0.15);
      var T = d.add ? IA : IN, o;
      if (d.add) { if (nA >= cap) continue; o = nA++ * 11; } else { if (nN >= cap) continue; o = nN++ * 11; }
      T[o] = this.X[i]; T[o + 1] = this.Y[i]; T[o + 2] = taille; T[o + 3] = rot; T[o + 4] = r; T[o + 5] = g; T[o + 6] = b; T[o + 7] = al; T[o + 8] = d.sp; T[o + 9] = sx; T[o + 10] = sy;
      if (d.lumiere && bloom > 0 && nA < cap) { var ob = nA++ * 11; IA[ob] = this.X[i]; IA[ob + 1] = this.Y[i]; IA[ob + 2] = taille * (2.2 + bloom); IA[ob + 3] = 0; IA[ob + 4] = r; IA[ob + 5] = g; IA[ob + 6] = b; IA[ob + 7] = al * 0.22 * bloom; IA[ob + 8] = SP.doux; IA[ob + 9] = 1; IA[ob + 10] = 1; }
      var s = this.TR[i];
      if (s >= 0) {
        var b0 = s * TRAIL, nT = this.trN[s];
        for (var k = 1; k < nT; k++) {
          for (var h = 0; h < 2; h++) {
            if (nA >= cap) break;
            var f = k - 1 + (h ? 0.5 : 0), j0 = b0 + (f | 0), j1 = Math.min(b0 + nT - 1, j0 + 1), fr = f - (f | 0), px = mix(this.trX[j0], this.trX[j1], fr), py = mix(this.trY[j0], this.trY[j1], fr), kk = 1 - f / nT, ot = nA++ * 11;
            IA[ot] = px; IA[ot + 1] = py; IA[ot + 2] = taille * (0.9 * kk + 0.25); IA[ot + 3] = 0; IA[ot + 4] = r; IA[ot + 5] = g; IA[ot + 6] = b; IA[ot + 7] = al * kk * 0.45; IA[ot + 8] = SP.doux; IA[ot + 9] = 1; IA[ot + 10] = 1;
          }
        }
      }
    }
    this.nN = nN; this.nA = nA;
  };

  /* -------- Rendu WebGL2 instancié (une texture atlas, deux passes : normale puis additive) -------- */
  var VS = '#version 300 es\nlayout(location=0) in vec2 aQ;layout(location=1) in vec4 aA;layout(location=2) in vec4 aC;layout(location=3) in vec3 aS;\n' +
    'uniform vec2 uRes;uniform float uCols;uniform vec2 uOff;out vec2 vUv;out vec4 vC;\n' +
    'void main(){vec2 p=aQ*vec2(aS.y,aS.z)*aA.z;float c=cos(aA.w),s=sin(aA.w);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+aA.xy+uOff;\n' +
    'vec2 n=p/uRes*2.0-1.0;gl_Position=vec4(n.x,-n.y,0.0,1.0);float id=floor(aS.x+0.5);vec2 cell=vec2(mod(id,uCols),floor(id/uCols));vUv=(cell+aQ+0.5)/uCols;vC=aC;}';
  var FS = '#version 300 es\nprecision mediump float;in vec2 vUv;in vec4 vC;uniform sampler2D uT;out vec4 o;\n' +
    'void main(){vec4 t=texture(uT,vUv);o=vec4(t.rgb*vC.rgb,t.a)*vC.a;}';
  function RenduGL(nx, canvas) {
    this.nx = nx; this.c = canvas; this.perdu = false; this.gl = null; this.init();
  }
  RenduGL.prototype.init = function () {
    var gl = this.c.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    this.gl = gl;
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    this.p = p; this.uRes = gl.getUniformLocation(p, 'uRes'); this.uCols = gl.getUniformLocation(p, 'uCols'); this.uOff = gl.getUniformLocation(p, 'uOff');
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    var q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, this.nx.particules.instCap * 44, gl.DYNAMIC_DRAW);
    var st = 44; gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, st, 0); gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, st, 16); gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, st, 32); gl.vertexAttribDivisor(3, 1);
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas(this.nx.qualite.p.cellule));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.cellule = this.nx.qualite.p.cellule; this.perdu = false;
  };
  RenduGL.prototype.texture = function () { var gl = this.gl; if (this.perdu || this.cellule === this.nx.qualite.p.cellule) return; this.cellule = this.nx.qualite.p.cellule; gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas(this.cellule)); };
  RenduGL.prototype.dessiner = function (P, ox, oy) {
    var gl = this.gl; if (this.perdu || gl.isContextLost()) return;
    gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!P.nN && !P.nA) return;
    gl.useProgram(this.p); gl.bindVertexArray(this.vao); gl.uniform2f(this.uRes, this.nx.L, this.nx.H); gl.uniform1f(this.uCols, COLS); gl.uniform2f(this.uOff, ox || 0, oy || 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.enable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib);
    if (P.nN) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P.instN, 0, P.nN * 11); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, P.nN); }
    if (P.nA) { gl.blendFunc(gl.ONE, gl.ONE); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P.instA, 0, P.nA * 11); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, P.nA); }
  };
  RenduGL.prototype.effacer = function () { var gl = this.gl; if (this.perdu || gl.isContextLost()) return; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
  RenduGL.prototype.liberer = function () { var gl = this.gl; if (!gl || gl.isContextLost()) return; gl.deleteBuffer(this.ib); gl.deleteTexture(this.tex); gl.deleteProgram(this.p); gl.deleteVertexArray(this.vao); };

  /* -------- Rendu Canvas 2D (repli : sans WebGL2, contexte perdu, ou rendu: 'canvas') -------- */
  function Rendu2D(nx, canvas) { this.nx = nx; this.c = canvas; this.g = canvas.getContext('2d'); this.cache = new Map(); this.gl = null; }
  Rendu2D.prototype.teinte = function (sp, r, g, b) {
    var C = this.nx.qualite.p.cellule, k = sp * 4096 + (((r * 15 + 0.5) | 0) << 8) + (((g * 15 + 0.5) | 0) << 4) + ((b * 15 + 0.5) | 0) + C * 1e6, cv = this.cache.get(k);
    if (cv) return cv;
    if (this.cache.size > 320) this.cache.clear();
    var A = atlas(C); cv = doc.createElement('canvas'); cv.width = cv.height = C; var x = cv.getContext('2d'), sx = (sp % COLS) * C, sy = ((sp / COLS) | 0) * C;
    x.drawImage(A, sx, sy, C, C, 0, 0, C, C); x.globalCompositeOperation = 'multiply'; x.fillStyle = hex(r, g, b); x.fillRect(0, 0, C, C);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(A, sx, sy, C, C, 0, 0, C, C);
    this.cache.set(k, cv); return cv;
  };
  Rendu2D.prototype.passe = function (T, n, add, ox, oy) {
    var g = this.g, dpr = this.nx.dpr, C = this.nx.qualite.p.cellule, A = atlas(C);
    g.globalCompositeOperation = add ? 'lighter' : 'source-over';
    for (var k = 0; k < n; k++) {
      var o = k * 11, sp = T[o + 8] | 0, r = T[o + 4], gg = T[o + 5], b = T[o + 6], s = T[o + 2] / C, c = Math.cos(T[o + 3]), si = Math.sin(T[o + 3]), sx = T[o + 9] * s, sy = T[o + 10] * s;
      g.globalAlpha = T[o + 7] > 1 ? 1 : T[o + 7];
      g.setTransform(c * sx * dpr, si * sx * dpr, -si * sy * dpr, c * sy * dpr, (T[o] + ox) * dpr, (T[o + 1] + oy) * dpr);
      if (PRECOLORE[sp] || (r > 0.97 && gg > 0.97 && b > 0.97)) g.drawImage(A, (sp % COLS) * C, ((sp / COLS) | 0) * C, C, C, -C / 2, -C / 2, C, C);
      else g.drawImage(this.teinte(sp, r, gg, b), -C / 2, -C / 2);
    }
  };
  Rendu2D.prototype.dessiner = function (P, ox, oy) {
    var g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, this.c.width, this.c.height);
    if (P.nN) this.passe(P.instN, P.nN, false, ox || 0, oy || 0);
    if (P.nA) this.passe(P.instA, P.nA, true, ox || 0, oy || 0);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  };
  Rendu2D.prototype.effacer = function () { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.c.width, this.c.height); };
  Rendu2D.prototype.liberer = function () { this.cache.clear(); };
  Rendu2D.prototype.texture = function () { this.cache.clear(); };

  /* =========================================================================
   * 6. SENS : audio synthétisé, vibrations et leurs replis (Safari iOS compris)
   *    Rien n'est joué avant un vrai geste de l'utilisateur (règle iOS) ; sans audio ou sans vibration,
   *    le même événement passe par un repli visuel (flash discret, petit tremblement) pour que la timeline reste la même.
   * ======================================================================= */
  function Audio(nx, o) {
    this.nx = nx; this.ctx = null; this.sortie = null; this.actif = o.son !== false; this.volume = o.volume == null ? 0.6 : o.volume; this.debloque = false; this.voix = 0; this.joues = 0; this.refuses = 0; this.bruit = null; this.derniere = {};
    var self = this;
    this._deb = function () { self.debloquer(); };
    if (doc && this.actif) { ['pointerdown', 'touchend', 'keydown', 'click'].forEach(function (e) { doc.addEventListener(e, self._deb, { passive: true, capture: true }); }); }
  }
  Audio.prototype.debloquer = function () {
    if (this.debloque && this.ctx && this.ctx.state === 'running') return;
    var AC = global.AudioContext || global.webkitAudioContext; if (!AC) return;
    try {
      if (!this.ctx) {
        this.ctx = new AC(); this.sortie = this.ctx.createGain(); this.sortie.gain.value = this.volume;
        var comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
        this.sortie.connect(comp); comp.connect(this.ctx.destination);
        var n = this.ctx.sampleRate * 1, buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.bruit = buf;
      }
      if (this.ctx.state === 'suspended') { var p = this.ctx.resume(); if (p && p.catch) p.catch(function () {}); }
      // iOS : un son muet joué dans le geste achève le déverrouillage
      var b = this.ctx.createBuffer(1, 1, 22050), s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ctx.destination); s.start(0);
      this.debloque = true;
    } catch (e) {}
  };
  Audio.prototype.pret = function () { return !!(this.actif && this.ctx && this.ctx.state === 'running'); };
  Audio.prototype.liberer = function () { var self = this; if (doc) ['pointerdown', 'touchend', 'keydown', 'click'].forEach(function (e) { doc.removeEventListener(e, self._deb, { capture: true }); }); if (this.ctx) { try { this.ctx.close(); } catch (e) {} this.ctx = null; } };
  Audio.prototype.suspendre = function (s) { if (!this.ctx) return; try { if (s) this.ctx.suspend(); else if (this.debloque) this.ctx.resume(); } catch (e) {} };
  Audio.prototype.env = function (g, t, a, d, pic) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pic, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  Audio.prototype.ton = function (t0, f0, f1, dur, type, pic, att) {
    var c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    this.env(g, t0, att || 0.004, dur, pic); o.connect(g); g.connect(this.sortie); o.start(t0); o.stop(t0 + dur + (att || 0.004) + 0.05); this.voix++; var self = this; o.onended = function () { self.voix--; };
  };
  Audio.prototype.souffle = function (t0, dur, f0, f1, q, pic, type) {
    var c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.bruit; s.loop = true; fl.type = type || 'bandpass'; fl.Q.value = q || 1;
    fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1 || f0), t0 + dur); this.env(g, t0, 0.005, dur, pic);
    s.connect(fl); fl.connect(g); g.connect(this.sortie); s.start(t0); s.stop(t0 + dur + 0.1); this.voix++; var self = this; s.onended = function () { self.voix--; };
  };
  var GAMME = [0, 2, 4, 7, 9]; // pentatonique majeure : toutes les notes se marient, donc les cascades restent musicales
  function note(base, deg) { var o = Math.floor(deg / 5), i = ((deg % 5) + 5) % 5; return base * Math.pow(2, (GAMME[i] + o * 12) / 12); }
  /* bibliothèque de timbres : chaque identité sonore est calculée (aucun fichier, aucun échantillon copié) */
  var TIMBRES = {
    pop: function (A, t, p) { A.ton(t, 520 * p.h, 190, 0.09, 'sine', 0.5); A.souffle(t, 0.04, 3000, 1500, 1.2, 0.12); },
    note: function (A, t, p) { var f = note(392, p.deg || 0); A.ton(t, f, f, 0.32, 'triangle', 0.32); A.ton(t, f * 2, f * 2, 0.2, 'sine', 0.12); },
    carillon: function (A, t, p) { var f = note(523, p.deg || 0); A.ton(t, f, f, 0.6, 'sine', 0.28); A.ton(t, f * 2.76, f * 2.76, 0.35, 'sine', 0.1); A.ton(t, f * 5.4, f * 5.4, 0.18, 'sine', 0.05); },
    bois: function (A, t, p) { A.ton(t, 210 * p.h, 130, 0.07, 'triangle', 0.55); A.souffle(t, 0.05, 1600, 900, 3, 0.2); },
    metal: function (A, t, p) { var f = 640 * p.h; A.ton(t, f, f * 0.98, 0.5, 'sine', 0.25); A.ton(t, f * 1.51, f * 1.5, 0.4, 'sine', 0.16); A.ton(t, f * 2.32, f * 2.3, 0.3, 'sine', 0.1); A.souffle(t, 0.03, 6000, 4000, 1, 0.1); },
    pierre: function (A, t, p) { A.ton(t, 120 * p.h, 62, 0.14, 'sine', 0.6); A.souffle(t, 0.09, 900, 300, 0.7, 0.35); },
    verre: function (A, t, p) { A.ton(t, 2100 * p.h, 1800, 0.18, 'sine', 0.2); A.ton(t, 3300, 3100, 0.12, 'sine', 0.12); A.souffle(t, 0.12, 7000, 3500, 0.8, 0.22, 'highpass'); },
    fruit: function (A, t, p) { A.ton(t, 300 * p.h, 90, 0.11, 'sine', 0.55); A.souffle(t, 0.1, 1400, 500, 1.5, 0.28); },
    eau: function (A, t, p) { A.ton(t, 420 * p.h, 980 * p.h, 0.12, 'sine', 0.3); A.souffle(t, 0.15, 2200, 800, 2, 0.12); },
    feu: function (A, t, p) { A.souffle(t, 0.35, 700, 220, 0.6, 0.4, 'lowpass'); A.ton(t, 90, 55, 0.3, 'sawtooth', 0.15); },
    cristal: function (A, t, p) { var f = note(880, p.deg || 0); A.ton(t, f, f, 0.8, 'sine', 0.22); A.ton(t, f * 1.5, f * 1.5, 0.6, 'sine', 0.12); A.ton(t, f * 3, f * 3, 0.4, 'sine', 0.06); },
    energie: function (A, t, p) { A.ton(t, 180, 1400 * p.h, 0.22, 'sawtooth', 0.18); A.ton(t + 0.02, 360, 2800, 0.2, 'square', 0.06); },
    tissu: function (A, t, p) { A.souffle(t, 0.18, 1200, 400, 0.5, 0.18, 'lowpass'); },
    sable: function (A, t, p) { A.souffle(t, 0.2, 3000, 1200, 0.4, 0.2, 'highpass'); },
    vegetal: function (A, t, p) { A.souffle(t, 0.12, 2400, 900, 1.2, 0.25); A.ton(t, 260 * p.h, 160, 0.06, 'triangle', 0.25); },
    boum: function (A, t, p) { A.ton(t, 140 * p.h, 38, 0.5, 'sine', 0.9); A.souffle(t, 0.35, 1500, 120, 0.5, 0.55, 'lowpass'); },
    gros: function (A, t, p) { A.ton(t, 90, 28, 0.9, 'sine', 1); A.souffle(t, 0.7, 1200, 60, 0.4, 0.7, 'lowpass'); A.ton(t + 0.05, 55, 40, 0.8, 'triangle', 0.4); },
    swoosh: function (A, t, p) { A.souffle(t, 0.25, 500 * p.h, 5000 * p.h, 1.4, 0.3); },
    swooshInv: function (A, t, p) { A.souffle(t, 0.25, 5000 * p.h, 500, 1.4, 0.3); },
    zap: function (A, t, p) { A.ton(t, 2400, 120, 0.18, 'sawtooth', 0.22); A.souffle(t, 0.15, 5000, 800, 0.8, 0.3, 'highpass'); },
    glissando: function (A, t, p) { for (var k = 0; k < 7; k++) { var f = note(523, k); A.ton(t + k * 0.055, f, f, 0.35, 'sine', 0.18); } },
    fanfare: function (A, t, p) { [0, 2, 4, 7].forEach(function (d, k) { var f = note(392, d); A.ton(t + k * 0.11, f, f, 0.5, 'triangle', 0.26); A.ton(t + k * 0.11, f * 2, f * 2, 0.4, 'sine', 0.1); }); },
    piece: function (A, t, p) { var f = 1318 * p.h; A.ton(t, f, f, 0.08, 'square', 0.1); A.ton(t + 0.06, f * 1.335, f * 1.335, 0.3, 'square', 0.1); },
    coffre: function (A, t, p) { A.ton(t, 80, 60, 0.3, 'sawtooth', 0.3); A.souffle(t, 0.25, 600, 2500, 1, 0.2); A.ton(t + 0.25, 1046, 1046, 0.5, 'sine', 0.25); },
    onde: function (A, t, p) { A.ton(t, 300, 60, 0.7, 'sine', 0.5); A.souffle(t, 0.6, 400, 80, 0.6, 0.3, 'lowpass'); },
    tonnerre: function (A, t, p) { A.souffle(t, 1.1, 400, 40, 0.4, 0.8, 'lowpass'); A.ton(t, 50, 30, 1, 'sine', 0.5); },
    pluie: function (A, t, p) { A.souffle(t, 0.4, 5000, 3500, 0.5, 0.1, 'highpass'); },
    cloche: function (A, t, p) { A.ton(t, 330, 328, 1.4, 'sine', 0.3); A.ton(t, 330 * 2.4, 330 * 2.4, 0.9, 'sine', 0.12); A.ton(t, 330 * 4.1, 330 * 4.1, 0.5, 'sine', 0.06); },
    tic: function (A, t, p) { A.ton(t, 1800 * p.h, 1400, 0.025, 'square', 0.12); },
    refus: function (A, t, p) { A.ton(t, 220, 150, 0.14, 'triangle', 0.35); A.ton(t + 0.09, 180, 120, 0.16, 'triangle', 0.3); }
  };
  Audio.prototype.joue = function (nom, o) {
    o = o || {}; if (!this.pret()) { this.refuses++; return false; }
    var f = TIMBRES[nom]; if (!f) return false;
    var maxV = this.nx.qualite.p.voix; if (this.voix > maxV * 3) { this.refuses++; return false; } // bornage : jamais d'orage de voix
    var t = this.ctx.currentTime + (o.delai || 0) / 1000 + 0.005, now = maintenant();
    if (this.derniere[nom] && now - this.derniere[nom] < 24 && !o.force) { this.refuses++; return false; } // anti-mitraillage : 2 sons identiques dans la même image = 1 seul
    this.derniere[nom] = now;
    var vol = this.sortie.gain.value; if (o.volume != null) this.sortie.gain.setTargetAtTime(this.volume * o.volume, this.ctx.currentTime, 0.001);
    f(this, t, { h: o.hauteur || 1, deg: o.degre || 0 }); this.joues++;
    if (o.volume != null) this.sortie.gain.setTargetAtTime(this.volume, this.ctx.currentTime + 0.05, 0.05);
    return true;
  };
  Audio.prototype.regler = function (v) { this.volume = borne(v, 0, 1); if (this.sortie) this.sortie.gain.value = this.volume; };

  /* ---- vibrations : Android via navigator.vibrate ; iOS Safari n'a pas cette API -> repli secousse visuelle (et micro-retour tactile via <input switch> si le navigateur le permet) ---- */
  var PATRONS = { tic: [8], leger: [14], moyen: [22], fort: [36], double: [18, 40, 18], triple: [14, 30, 14, 30, 14], gros: [60, 30, 40], recompense: [20, 40, 20, 40, 60], erreur: [30, 60, 30] };
  function Haptique(nx, o) {
    this.nx = nx; this.actif = o.vibrations !== false && !Capacites.mouvementReduit; this.mode = Capacites.vibration ? 'vibrate' : (Capacites.iOS ? 'ios' : 'aucun'); this.envoyes = 0; this.replis = 0; this.dernier = 0; this.sw = null;
  }
  Haptique.prototype.pulse = function (nom, intensite) {
    if (!this.actif) return false; var now = maintenant(); if (now - this.dernier < 30) return false; this.dernier = now;
    var p = PATRONS[nom] || PATRONS.leger;
    if (this.mode === 'vibrate') { try { if (global.navigator.vibrate(p)) { this.envoyes++; return true; } } catch (e) {} }
    else if (this.mode === 'ios' && this._ios()) { this.envoyes++; return true; }
    this.replis++; this.nx.secousse({ force: 0.12 + 0.12 * (intensite == null ? 1 : intensite), duree: 90, repli: true }); return false;
  };
  Haptique.prototype._ios = function () { // iOS 18+ : un contrôle « switch » bascule avec un retour tactile système. Silencieux ailleurs.
    try {
      if (!doc || !doc.body) return false;
      if (!this.sw) { var l = doc.createElement('label'), i = doc.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); l.setAttribute('aria-hidden', 'true'); l.style.cssText = 'position:fixed;left:-99px;top:-99px;width:1px;height:1px;opacity:0;pointer-events:none'; l.appendChild(i); doc.body.appendChild(l); this.sw = { l: l, i: i }; this.nx._ressources.push(l); }
      this.sw.l.click(); return true;
    } catch (e) { return false; }
  };

  /* =========================================================================
   * 7. TIMELINE CENTRALISÉE : un seul axe du temps pour animation, particules, lumière, son, vibration, caméra, récompense, interface
   *    tl.a(ms, canal, params) ajoute un événement ; le temps de la timeline suit l'échelle de temps du moteur (ralenti, hit stop),
   *    donc le son, les particules et la caméra restent alignés même en slow motion.
   * ======================================================================= */
  var CANAUX = ['particules', 'son', 'haptique', 'camera', 'lumiere', 'ui', 'recompense', 'fn'];
  function Timeline(nx, nom) { this.nx = nx; this.nom = nom || 'tl'; this.ev = []; this.t = 0; this.i = 0; this.fin = 0; this.vivant = false; this.surFin = null; this.trie = true; this.id = ++Timeline.seq; this.journal = null; }
  Timeline.seq = 0;
  Timeline.prototype.a = function (ms, canal, p) { this.ev.push({ t: ms, c: canal, p: p || {}, fait: false }); this.trie = false; if (ms > this.fin) this.fin = ms; return this; };
  Timeline.prototype.duree = function (ms) { if (ms > this.fin) this.fin = ms; return this; };
  Timeline.prototype.alors = function (f) { this.surFin = f; return this; };
  Timeline.prototype.jouer = function () { if (!this.trie) { this.ev.sort(function (a, b) { return a.t - b.t; }); this.trie = true; } this.t = 0; this.i = 0; this.vivant = true; this.nx._tls.push(this); this.nx._reveiller(); return this; };
  Timeline.prototype.annuler = function () { this.vivant = false; };
  Timeline.prototype.avance = function (dtms) {
    if (!this.vivant) return false;
    this.t += dtms * (this.v || 1);
    while (this.i < this.ev.length && this.ev[this.i].t <= this.t) { var e = this.ev[this.i++]; try { this.nx._canal(e, this); } catch (err) { if (this.nx.debug) console.error('KwFX timeline', err); } }
    if (this.i >= this.ev.length && this.t >= this.fin) { this.vivant = false; var f = this.surFin; if (f) try { f(); } catch (err) {} return false; }
    return true;
  };

  /* =========================================================================
   * 8. L'INSTANCE : KwFXNext
   * ======================================================================= */
  var INSTANCES = [];
  function KwFXNext(o) {
    o = o || {}; if (!doc) throw new Error('KwFX Next demande un navigateur');
    var self = this; this.opt = o; this.debug = !!o.debug; this.mort = false; this.pause = false; this._tls = []; this._ressources = []; this._ecouteurs = []; this.id = INSTANCES.length + 1;
    this.conteneur = typeof o.dans === 'string' ? doc.querySelector(o.dans) : (o.dans || doc.body);
    if (!this.conteneur) throw new Error('KwFX Next : conteneur introuvable');
    this.plein = this.conteneur === doc.body;
    this.camEl = o.camera ? (typeof o.camera === 'string' ? doc.querySelector(o.camera) : o.camera) : null;
    this.qualite = new Qualite(this, o);
    this.mouvementReduit = o.mouvementReduit === 'auto' || o.mouvementReduit == null ? Capacites.mouvementReduit : !!o.mouvementReduit;
    this.temps = 1; this._tempsCible = 1; this._gele = 0; this._ralentiFin = 0; this._ralentiRamp = 0;
    this.brume = rgb(o.brume || '#9fd0e8'); this.sons = new Audio(this, o); this.haptique = new Haptique(this, o);
    this.theme = o.theme || 'tropical'; this.L = 300; this.H = 300; this.dpr = 1;
    this.mesure = new Mesure(); this.stats = { images: 0, majMs: 0, renduMs: 0, instances: 0, pic: 0, effets: 0, evenements: 0, refus: 0 };
    this._compteur = 0; this.temps0 = maintenant();
    this.cam = { trauma: 0, tx: 0, ty: 0, rot: 0, zoom: 0, zoomV: 0, kx: 0, ky: 0, kvx: 0, kvy: 0, ox: 0, oy: 0, actif: false, t: 0 };
    this.lumieres = []; this.ondes = []; this.flashs = [];
    this._monter();
    this.ab = Horloge.abonner(function (dt, t) { return self._tic(dt, t); }, 0);
    this.ab.surCache = function (c) { self.sons.suspendre(c); };
    var mq = Capacites._mq; if (mq && mq.addEventListener && o.mouvementReduit == null) { this._mqf = function (e) { self.mouvementReduit = !!e.matches; }; mq.addEventListener('change', this._mqf); }
    INSTANCES.push(this);
  }
  KwFXNext.prototype._monter = function () {
    var self = this, o = this.opt;
    var cv = doc.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.className = 'kwfx-next-canvas';
    cv.style.cssText = 'position:' + (this.plein ? 'fixed' : 'absolute') + ';left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:' + (o.zIndex || 9990) + ';touch-action:none';
    if (!this.plein && global.getComputedStyle(this.conteneur).position === 'static') { this._posAvant = this.conteneur.style.position; this.conteneur.style.position = 'relative'; }
    this.conteneur.appendChild(cv); this.canvas = cv;
    var haut = doc.createElement('div'); haut.className = 'kwfx-next-couche'; haut.setAttribute('aria-hidden', 'true');
    haut.style.cssText = 'position:' + (this.plein ? 'fixed' : 'absolute') + ';inset:0;pointer-events:none;overflow:hidden;z-index:' + ((o.zIndex || 9990) - 1) + ';contain:strict';
    this.conteneur.appendChild(haut); this.couche = haut;
    var plaf = String(o.qualite && o.qualite !== 'auto' ? o.qualite : (o.qualiteMax || 'ULTRA')).toUpperCase(), capPlaf = (PROFILS[plaf] || PROFILS.ULTRA).particules;
    this.particules = new Particules(this, Math.min(o.particulesMax || capPlaf, PROFILS.CINEMATIC.particules), PROFILS[plaf] && PROFILS[plaf].niveau >= 3 ? 256 : 96);
    this.rendu = null; var forcer2D = o.rendu === 'canvas' || !Capacites.webgl2 || this.qualite.nom === 'LOW' && o.rendu !== 'webgl';
    if (!forcer2D) { try { this.rendu = new RenduGL(this, cv); } catch (e) { this.rendu = null; } }
    if (!this.rendu) { this.rendu = new Rendu2D(this, cv); this.modeRendu = '2d'; } else this.modeRendu = 'webgl2';
    this._lierContexte();
    this._taille(); this._ro = null;
    if (global.ResizeObserver) { this._ro = new ResizeObserver(function () { self._taille(); }); this._ro.observe(this.conteneur); }
    else { this._fnRedim = function () { self._taille(); }; global.addEventListener('resize', this._fnRedim); }
  };
  KwFXNext.prototype._lierContexte = function () {
    var self = this, cv = this.canvas;
    if (this.rendu.gl) {
      this._perdu = function (e) { e.preventDefault(); self.rendu.perdu = true; self.stats.contexteperdu = (self.stats.contexteperdu || 0) + 1; self._tempoRestor = global.setTimeout(function () { if (self.rendu && self.rendu.perdu && !self.mort) self._basculer2D('contexte WebGL non restauré'); }, 1500); };
      this._restore = function () { global.clearTimeout(self._tempoRestor); try { self.rendu.init(); self.stats.contexterestaure = (self.stats.contexterestaure || 0) + 1; self._reveiller(); } catch (err) { self._basculer2D('réinitialisation impossible'); } };
      cv.addEventListener('webglcontextlost', this._perdu, false); cv.addEventListener('webglcontextrestored', this._restore, false);
    }
  };
  KwFXNext.prototype._basculer2D = function (raison) {
    if (this.mort) return; // un canvas qui a eu un contexte WebGL ne peut plus donner de 2D : on le remplace
    var ancien = this.canvas, neuf = ancien.cloneNode(false);
    if (this._perdu) { ancien.removeEventListener('webglcontextlost', this._perdu); ancien.removeEventListener('webglcontextrestored', this._restore); }
    ancien.replaceWith(neuf); this.canvas = neuf; this.rendu = new Rendu2D(this, neuf); this.modeRendu = '2d'; this.repli = raison; this._perdu = this._restore = null; this._taille(); this._reveiller();
  };
  KwFXNext.prototype._taille = function () {
    if (this.mort) return;
    var r = this.plein ? { width: global.innerWidth, height: global.innerHeight } : this.conteneur.getBoundingClientRect();
    this.L = Math.max(1, r.width); this.H = Math.max(1, r.height);
    var dpr = Math.min(Capacites.dpr, this.qualite.p.dprMax * (this.qualite.charge < 0.7 ? 0.75 : 1)); dpr = Math.max(1, dpr); this.dpr = dpr;
    var w = Math.round(this.L * dpr), h = Math.round(this.H * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    this.particules.sol = this.H - 6;
  };
  KwFXNext.prototype._basculerGL = function () {
    if (this.mort) return; var ancien = this.canvas, neuf = ancien.cloneNode(false); ancien.replaceWith(neuf); this.canvas = neuf;
    try { this.rendu = new RenduGL(this, neuf); this.modeRendu = 'webgl2'; this._lierContexte(); } catch (e) { var neuf2 = neuf.cloneNode(false); neuf.replaceWith(neuf2); this.canvas = neuf2; this.rendu = new Rendu2D(this, neuf2); this.modeRendu = '2d'; this.repli = 'WebGL2 indisponible'; }
    this._taille(); this._reveiller();
  };
  KwFXNext.prototype._surQualite = function () {
    if (this.modeRendu === '2d' && !this.repli && this.qualite.nom !== 'LOW' && Capacites.webgl2 && this.opt.rendu !== 'canvas') this._basculerGL(); // monté de LOW à MEDIUM ou plus : le rendu instancié WebGL2 prend le relais
    this._taille(); this.rendu.texture && this.rendu.texture();
    if (this.opt.surQualite) try { this.opt.surQualite(this.qualite.nom, this.qualite.journal[this.qualite.journal.length - 1]); } catch (e) {}
  };
  KwFXNext.prototype._corpsActifs = function () { var L = this._corps; if (!L) return false; for (var i = 0; i < L.length; i++) if (L[i].actif) return true; return false; };
  KwFXNext.prototype._reveiller = function () { if (!this.mort && !this.pause) Horloge.reveiller(this.ab); };

  /* ----- boucle d'image ----- */
  KwFXNext.prototype._tic = function (dt, t) {
    if (this.mort || this.pause) return false;
    var t0 = maintenant(), P = this.particules;
    // échelle de temps : hit stop (gel), ralenti avec retour progressif
    var now = t0;
    if (this._gele > 0) { this._gele -= dt * 1000; this.temps = 0.0001; if (this._gele <= 0) this.temps = this._tempsCible; }
    else if (this._ralentiFin && now > this._ralentiFin) { this._tempsCible = 1; this._ralentiFin = 0; }
    if (this._gele <= 0) this.temps += (this._tempsCible - this.temps) * Math.min(1, dt * 14);
    var dte = dt * this.temps;
    if (this._tls.length) { for (var i = this._tls.length - 1; i >= 0; i--) if (!this._tls[i].avance(dte * 1000)) this._tls.splice(i, 1); }
    if (this._corps && this._corps.length) this._corpsAvance(dt * this.temps);
    this._camera(dt); this._lumieres(dt);
    P.gravite = this._grav == null ? 1 : this._grav; P.simuler(dte);
    var maj = maintenant() - t0, r0 = maintenant();
    P.preparer(); this.rendu.dessiner(P, this.cam.ox, this.cam.oy);
    var rend = maintenant() - r0; this.stats.images++; this.stats.majMs = this.stats.majMs * 0.9 + maj * 0.1; this.stats.renduMs = this.stats.renduMs * 0.9 + rend * 0.1; this.stats.instances = P.nN + P.nA; if (P.n > this.stats.pic) this.stats.pic = P.n;
    this.mesure.ajoute(dt * 1000, maj, rend);
    if (++this._compteur % 60 === 0) { this.qualite.evaluer(this.mesure); if (this.opt.surMesure) try { this.opt.surMesure(this.etat()); } catch (e) {} }
    var vivant = P.n > 0 || this._tls.length > 0 || this.cam.actif || this.lumieres.length > 0 || this._gele > 0 || this._tempsCible !== 1 || this.ondes.length > 0 || this.flashs.length > 0 || this._corpsActifs();
    if (!vivant) { this.rendu.effacer(); this._camRaz(); }
    return vivant;
  };

  /* ----- caméra : trauma (le tremblement croît avec le carré du trauma, façon Squirrel Eiserloh), zoom d'impact, coup directionnel ----- */
  KwFXNext.prototype._camera = function (dt) {
    var c = this.cam; if (!c.actif && c.trauma <= 0 && !c.zoom && !c.kx && !c.ky) return;
    c.t += dt; var T = c.trauma, sh = T * T * (this.mouvementReduit ? 0 : 1) * this.qualite.p.secousse, amp = 14;
    var sx = (bruit2(c.t * 22, 1.3) * 2 - 1) * amp * sh, sy = (bruit2(c.t * 22, 7.7) * 2 - 1) * amp * sh, sr = (bruit2(c.t * 22, 13.1) * 2 - 1) * 0.02 * sh;
    c.trauma = Math.max(0, T - dt * (c.declin || 1.4));
    // ressort amorti pour le zoom et le coup directionnel
    var k = 160, z = 14; c.zoomV += (-k * c.zoom - z * c.zoomV) * dt; c.zoom += c.zoomV * dt; c.kvx += (-k * c.kx - z * c.kvx) * dt; c.kx += c.kvx * dt; c.kvy += (-k * c.ky - z * c.kvy) * dt; c.ky += c.kvy * dt;
    if (c.trauma <= 0.001 && Math.abs(c.zoom) < 0.0006 && Math.abs(c.zoomV) < 0.01 && Math.abs(c.kx) + Math.abs(c.ky) < 0.05) { c.trauma = 0; c.zoom = c.zoomV = c.kx = c.ky = c.kvx = c.kvy = 0; c.actif = false; this._camRaz(); return; }
    c.ox = sx + c.kx; c.oy = sy + c.ky; c.rot = sr; c.actif = true;
    if (this.camEl) {
      var s = 1 + c.zoom; this.camEl.style.transform = 'translate3d(' + c.ox.toFixed(2) + 'px,' + c.oy.toFixed(2) + 'px,0) rotate(' + c.rot.toFixed(4) + 'rad) scale(' + s.toFixed(4) + ')';
      this.camEl.style.willChange = 'transform';
    }
  };
  KwFXNext.prototype._camRaz = function () { var c = this.cam; c.ox = c.oy = 0; c.rot = 0; c.actif = false; if (this.camEl) { this.camEl.style.transform = ''; this.camEl.style.willChange = ''; } };

  /* ----- lumières dynamiques (halos radiaux), flashs localisés, ondes de choc / distorsion : éléments DOM recyclés, dessinés par le compositeur ----- */
  KwFXNext.prototype._el = function (liste, cls, css) {
    var e = liste.libres && liste.libres.pop(); if (!e) { e = doc.createElement('div'); e.className = cls; e.style.cssText = 'position:absolute;pointer-events:none;will-change:transform,opacity;' + css; this.couche.appendChild(e); }
    return e;
  };
  KwFXNext.prototype.lumiere = function (o) { // halo de lumière dynamique : { x, y, rayon, couleur, force, duree, mode }
    var q = this.qualite.p; if (this.lumieres.length >= q.lumieres) { this.stats.refus++; return null; }
    var P = this._poolL || (this._poolL = { libres: [] }), e = this._el(P, 'kwfx-next-lum', 'left:0;top:0;border-radius:50%;mix-blend-mode:screen');
    var r = o.rayon || 160, c = rgb(o.couleur || '#FFD27A'), s = 'rgba(' + (c[0] * 255 | 0) + ',' + (c[1] * 255 | 0) + ',' + (c[2] * 255 | 0) + ',';
    e.style.width = e.style.height = (r * 2) + 'px'; e.style.background = 'radial-gradient(circle,' + s + '.9) 0%,' + s + '.35) 38%,' + s + '0) 70%)'; e.style.display = 'block';
    var L = { e: e, x: o.x, y: o.y, r: r, f: (o.force == null ? 1 : o.force) * (this.mouvementReduit ? 0.5 : 1), d: o.duree || 400, t: 0, pic: o.pic == null ? 0.15 : o.pic, pool: P, bat: o.battement || 0 };
    this.lumieres.push(L); this._reveiller(); return L;
  };
  KwFXNext.prototype._lumieres = function (dt) {
    for (var i = this.lumieres.length - 1; i >= 0; i--) {
      var L = this.lumieres[i]; L.t += dt * 1000; var k = L.t / L.d, a;
      if (k >= 1) { L.e.style.display = 'none'; L.pool.libres.push(L.e); this.lumieres.splice(i, 1); continue; }
      a = k < L.pic ? k / L.pic : 1 - (k - L.pic) / (1 - L.pic); if (L.bat) a *= 0.8 + 0.2 * Math.sin(L.t * 0.02 * L.bat);
      L.e.style.opacity = (a * L.f).toFixed(3); L.e.style.transform = 'translate3d(' + (L.x - L.r) + 'px,' + (L.y - L.r) + 'px,0) scale(' + (0.7 + 0.5 * Math.sqrt(k)).toFixed(3) + ')';
    }
    for (var j = this.ondes.length - 1; j >= 0; j--) {
      var W = this.ondes[j]; W.t += dt * 1000; var u = W.t / W.d;
      if (u >= 1) { W.e.style.display = 'none'; W.pool.libres.push(W.e); this.ondes.splice(j, 1); continue; }
      var e = Ease.sortieCubique(u), s = 0.1 + e * W.r / 100; W.e.style.opacity = ((1 - u) * (1 - u) * W.f).toFixed(3); W.e.style.transform = 'translate3d(' + (W.x - 50) + 'px,' + (W.y - 50) + 'px,0) scale(' + s.toFixed(3) + ')';
    }
    for (var m = this.flashs.length - 1; m >= 0; m--) {
      var F = this.flashs[m]; F.t += dt * 1000; var w = F.t / F.d;
      if (w >= 1) { F.e.style.display = 'none'; F.pool.libres.push(F.e); this.flashs.splice(m, 1); continue; }
      F.e.style.opacity = (F.f * (1 - w) * (1 - w)).toFixed(3);
    }
  };
  KwFXNext.prototype.ondeChoc = function (o) { // anneau de distorsion : lisere clair + liseré sombre, simulant une réfraction radiale
    if (this.ondes.length >= 6) return; var P = this._poolO || (this._poolO = { libres: [] }), e = this._el(P, 'kwfx-next-onde', 'left:0;top:0;width:100px;height:100px;border-radius:50%;transform-origin:50% 50%');
    var c = rgb(o.couleur || '#FFFFFF'), cs = 'rgba(' + (c[0] * 255 | 0) + ',' + (c[1] * 255 | 0) + ',' + (c[2] * 255 | 0) + ',';
    var ab = this.qualite.p.aberration && !this.mouvementReduit;
    e.style.border = '0'; e.style.background = 'radial-gradient(circle,transparent 56%,' + cs + '.55) 63%,rgba(20,10,30,.28) 68%,transparent 74%)';
    e.style.boxShadow = ab ? '0 0 0 0 rgba(255,60,60,0)' : 'none'; e.style.mixBlendMode = o.sombre ? 'normal' : 'screen'; e.style.display = 'block';
    this.ondes.push({ e: e, x: o.x, y: o.y, r: o.rayon || 260, d: o.duree || 520, t: 0, f: (o.force == null ? 1 : o.force) * (this.mouvementReduit ? 0.5 : 1), pool: P }); this._reveiller();
  };
  KwFXNext.prototype.flash = function (o) { // flash localisé (ou plein écran si x absent) ; plafonné pour ne jamais clignoter fort (accessibilité)
    o = o || {}; var P = this._poolF || (this._poolF = { libres: [] }), e = this._el(P, 'kwfx-next-flash', 'inset:0;');
    var c = rgb(o.couleur || '#FFFFFF'), cs = 'rgba(' + (c[0] * 255 | 0) + ',' + (c[1] * 255 | 0) + ',' + (c[2] * 255 | 0) + ',';
    e.style.background = o.x == null ? cs + '1)' : 'radial-gradient(circle at ' + o.x + 'px ' + o.y + 'px,' + cs + '.95) 0,' + cs + '.4) ' + ((o.rayon || 180) * 0.5) + 'px,' + cs + '0) ' + (o.rayon || 180) + 'px)';
    e.style.mixBlendMode = 'screen'; e.style.display = 'block'; var fmax = this.mouvementReduit ? 0.2 : (o.x == null ? 0.55 : 0.9);
    this.flashs.push({ e: e, f: Math.min(fmax, o.force == null ? 0.6 : o.force), d: o.duree || 220, t: 0, pool: P }); this._reveiller();
  };
  KwFXNext.prototype.secousse = function (o) { o = o || {}; var c = this.cam; if (this.mouvementReduit && !o.repli) return; c.trauma = Math.min(1, c.trauma + (o.force == null ? 0.4 : o.force)); c.declin = 1000 / (o.duree || 600) * 0.8; c.actif = true; this._reveiller(); };
  KwFXNext.prototype.zoomImpact = function (o) { o = o || {}; if (this.mouvementReduit) return; this.cam.zoomV += (o.force == null ? 0.05 : o.force) * 30; this.cam.actif = true; this._reveiller(); };
  KwFXNext.prototype.coup = function (angleDeg, force) { if (this.mouvementReduit) return; var a = angleDeg * Math.PI / 180, f = (force == null ? 8 : force) * 40; this.cam.kvx += Math.cos(a) * f; this.cam.kvy += Math.sin(a) * f; this.cam.actif = true; this._reveiller(); };
  KwFXNext.prototype.hitStop = function (ms) { this._gele = Math.max(this._gele, Math.min(ms || 60, 160)); this.temps = 0.0001; this._reveiller(); };
  KwFXNext.prototype.ralenti = function (facteur, ms) { this._tempsCible = borne(facteur == null ? 0.35 : facteur, 0.08, 1); this._ralentiFin = maintenant() + (ms || 500); this._reveiller(); };
  KwFXNext.prototype.aberration = function (force, ms) { if (!this.qualite.p.aberration || this.mouvementReduit || !this.camEl) return; var el = this.camEl, f = (force == null ? 1.5 : force), self = this; el.style.filter = 'drop-shadow(' + f + 'px 0 0 rgba(255,40,70,.55)) drop-shadow(' + (-f) + 'px 0 0 rgba(40,200,255,.5))'; global.setTimeout(function () { if (!self.mort) el.style.filter = ''; }, ms || 140); };
  KwFXNext.prototype.vent = function (vx, vy) { this.particules.ventX = vx || 0; this.particules.ventY = vy || 0; };
  KwFXNext.prototype.gravite = function (g) { this._grav = g; };
  KwFXNext.prototype.attracteur = function (a) { this.particules.attracteurs.push(a); this._reveiller(); return a; };
  KwFXNext.prototype.retirerAttracteur = function (a) { var i = this.particules.attracteurs.indexOf(a); if (i >= 0) this.particules.attracteurs.splice(i, 1); };
  KwFXNext.prototype.viderAttracteurs = function () { this.particules.attracteurs.length = 0; };

  /* ----- canaux de la timeline ----- */
  KwFXNext.prototype._canal = function (e, tl) {
    var p = e.p, c = e.c; this.stats.evenements++;
    if (c === 'particules') { var nbq = p.nb, qq = tl.ctx && tl.ctx.quantite; if (qq != null && qq !== 1) nbq = Math.max(1, Math.round((nbq == null ? (p.couche && p.couche.nb > 0 && !p.couche.fixe ? p.couche.nb : 1) : nbq) * qq)); this.particules.emettre(p.couche, fusion(tl.ctx || {}, p.o), nbq); }
    else if (c === 'son') this.sons.joue(p.son, p);
    else if (c === 'haptique') this.haptique.pulse(p.motif, p.intensite);
    else if (c === 'camera') { if (p.secousse) this.secousse({ force: p.secousse, duree: p.duree }); if (p.zoom) this.zoomImpact({ force: p.zoom }); if (p.coup != null) this.coup(p.coup, p.force); if (p.gel) this.hitStop(p.gel); if (p.ralenti) this.ralenti(p.ralenti, p.ms); if (p.aberration) this.aberration(p.aberration); }
    else if (c === 'lumiere') { if (p.onde) this.ondeChoc(fusion(tl.ctx || {}, p)); else if (p.flash) this.flash(fusion(tl.ctx || {}, p)); else this.lumiere(fusion(tl.ctx || {}, p)); }
    else if (c === 'ui' || c === 'recompense' || c === 'fn') { if (p.fn) p.fn(tl.ctx || {}, p); if (p.evenement && this.opt.surEvenement) this.opt.surEvenement(p.evenement, p); }
  };
  KwFXNext.prototype.timeline = function (nom) { var t = new Timeline(this, nom); t.ctx = {}; return t; };

  /* ----- cycle de vie ----- */
  KwFXNext.prototype.suspendre = function () { this.pause = true; this.sons.suspendre(true); };
  KwFXNext.prototype.reprendre = function () { this.pause = false; this.sons.suspendre(false); this._reveiller(); };
  KwFXNext.prototype.vider = function () { this.particules.vider(); this._tls.length = 0; this.cam.trauma = 0; this._camRaz(); this.lumieres.concat(this.ondes, this.flashs).forEach(function (L) { L.e.style.display = 'none'; L.pool.libres.push(L.e); }); this.lumieres.length = this.ondes.length = this.flashs.length = 0; this.rendu.effacer(); this._gele = 0; this._tempsCible = 1; this.temps = 1; };
  KwFXNext.prototype.detruire = function () {
    if (this.mort) return; this.mort = true; this._tls.length = 0; Horloge.desabonner(this.ab); global.clearTimeout(this._tempoRestor);
    if (this._ro) this._ro.disconnect(); if (this._fnRedim) global.removeEventListener('resize', this._fnRedim);
    if (this._mqf && Capacites._mq) Capacites._mq.removeEventListener('change', this._mqf);
    if (this._perdu) { this.canvas.removeEventListener('webglcontextlost', this._perdu); this.canvas.removeEventListener('webglcontextrestored', this._restore); }
    this._camRaz(); if (this.camEl) this.camEl.style.filter = '';
    try { this.rendu.liberer(); if (this.rendu.gl) { var ext = this.rendu.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } } catch (e) {}
    this.canvas.width = this.canvas.height = 1; if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
    if (this.couche.parentNode) this.couche.parentNode.removeChild(this.couche);
    this._ressources.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); }); this._ressources.length = 0;
    if (this._posAvant != null) this.conteneur.style.position = this._posAvant;
    this.sons.liberer(); var i = INSTANCES.indexOf(this); if (i >= 0) INSTANCES.splice(i, 1);
    this.particules = null; this.rendu = null;
  };
  KwFXNext.prototype.etat = function () {
    var m = this.mesure, P = this.particules, mem = 0; if (P) { for (var k in P) if (P[k] && P[k].byteLength) mem += P[k].byteLength; }
    return { version: VERSION, qualite: this.qualite.nom, auto: this.qualite.mode === 'auto', charge: +this.qualite.charge.toFixed(2), rendu: this.modeRendu, repli: this.repli || null,
      fps: m.n ? Math.round(1000 / Math.max(1, m.moyenne(m.dt))) : 0, p50: +m.centile(m.dt, 0.5).toFixed(1), p90: +m.centile(m.dt, 0.9).toFixed(1),
      majMs: +this.stats.majMs.toFixed(2), renduMs: +this.stats.renduMs.toFixed(2), particules: P ? P.n : 0, instances: this.stats.instances, pic: this.stats.pic, refusees: P ? P.refusees : 0,
      timelines: this._tls.length, memoireKo: Math.round(mem / 1024), dpr: this.dpr, evenements: this.stats.evenements, audio: this.sons.pret(), sonsJoues: this.sons.joues, vibrations: this.haptique.mode, vibrationsEnvoyees: this.haptique.envoyes,
      mouvementReduit: this.mouvementReduit, horlogeActive: Horloge.enCours(), abonnesActifs: Horloge.actives(), journalQualite: this.qualite.journal.slice(-5) };
  };
  KwFXNext.prototype.regler = function (o) { if (o.qualite) { this.qualite.mode = o.qualite === 'auto' ? 'auto' : o.qualite; if (o.qualite !== 'auto') this.qualite.fixer(o.qualite, 'réglage'); } if (o.volume != null) this.sons.regler(o.volume); if (o.son != null) this.sons.actif = !!o.son; if (o.vibrations != null) this.haptique.actif = !!o.vibrations; if (o.mouvementReduit != null) this.mouvementReduit = !!o.mouvementReduit; if (o.gravite != null) this._grav = o.gravite; if (o.fps) this.qualite.cibleFps = o.fps; return this; };

  /* =========================================================================
   * 9. MATÉRIAUX : poids, matière, vitesse, puissance, résistance, impact, rareté, récompense
   *    Un profil décide des fragments, des rebonds, des impacts, du timbre et du retour tactile.
   *    Un bois ne réagit pas comme un fruit, une pierre, une goutte, un métal.
   * ======================================================================= */
  var MATERIAUX = {
    bois:    { nom: 'Bois',    masse: 1.0, rebond: 0.30, friction: 0.55, grav: 1.0,  vit: 0.9,  frag: ['copeau', 'copeau', 'grain'], fragNb: 1.0, fragTaille: 1.0, poussiere: 'poussiere', poussiereCoul: '#B58A5A', palette: ['#C9965E', '#A87445', '#7A4E2D', '#E2BC8A'], timbre: 'bois', haptique: 'moyen', secousse: 0.30, squash: 0.10, ressort: 1.0, etincelles: false, hauteur: 1.0 },
    metal:   { nom: 'Métal',   masse: 1.8, rebond: 0.45, friction: 0.7,  grav: 1.15, vit: 1.1,  frag: ['plaque', 'eclat', 'etincelle'], fragNb: 0.8, fragTaille: 0.9, poussiere: null, palette: ['#CFD6DE', '#8E9AA8', '#E9EEF3', '#5D6876'], timbre: 'metal', haptique: 'fort', secousse: 0.34, squash: 0.03, ressort: 1.6, etincelles: true, etincelleCoul: '#FFE08A', hauteur: 1.0 },
    pierre:  { nom: 'Pierre',  masse: 2.2, rebond: 0.18, friction: 0.5,  grav: 1.25, vit: 0.8,  frag: ['cendre', 'plaque', 'grain'], fragNb: 1.2, fragTaille: 1.15, poussiere: 'poussiere', poussiereCoul: '#9B948C', palette: ['#6F6A66', '#8B857F', '#4F4B48', '#A59E96'], timbre: 'pierre', haptique: 'gros', secousse: 0.5, squash: 0.01, ressort: 2.0, etincelles: false, hauteur: 0.9 },
    verre:   { nom: 'Verre',   masse: 0.7, rebond: 0.25, friction: 0.6,  grav: 1.0,  vit: 1.25, frag: ['eclatVerre', 'eclatVerre', 'eclat'], fragNb: 1.5, fragTaille: 0.85, poussiere: null, palette: ['#D9F2FF', '#BFE6F7', '#FFFFFF', '#9FD4EC'], timbre: 'verre', haptique: 'leger', secousse: 0.2, squash: 0.0, ressort: 1.3, etincelles: true, etincelleCoul: '#FFFFFF', hauteur: 1.2 },
    fruit:   { nom: 'Fruit',   masse: 0.9, rebond: 0.12, friction: 0.35, grav: 1.0,  vit: 0.95, frag: ['pulpe', 'goutte', 'graine'], fragNb: 1.1, fragTaille: 1.0, poussiere: null, palette: ['#F2A13A', '#E5532D', '#F6D04D', '#B8D957'], timbre: 'fruit', haptique: 'moyen', secousse: 0.22, squash: 0.28, ressort: 0.8, etincelles: false, jus: true, hauteur: 0.85 },
    vegetal: { nom: 'Végétal', masse: 0.35, rebond: 0.05, friction: 0.3, grav: 0.35, vit: 0.85, frag: ['feuille', 'feuille', 'lambeau'], fragNb: 1.2, fragTaille: 1.1, poussiere: null, palette: ['#5FAE4B', '#7DC95E', '#3E8A37', '#A8D86E'], timbre: 'vegetal', haptique: 'leger', secousse: 0.12, squash: 0.15, ressort: 0.7, etincelles: false, flotte: true, hauteur: 1.1 },
    eau:     { nom: 'Eau',     masse: 0.6, rebond: 0.0,  friction: 0.2,  grav: 1.05, vit: 1.0,  frag: ['goutte', 'goutte', 'bulle'], fragNb: 1.6, fragTaille: 0.8, poussiere: null, palette: ['#7FD4F0', '#3FA9D9', '#C9F0FF', '#1E7FB8'], timbre: 'eau', haptique: 'leger', secousse: 0.12, squash: 0.2, ressort: 0.9, etincelles: false, liquide: true, hauteur: 1.1 },
    feu:     { nom: 'Feu',     masse: 0.2, rebond: 0.0,  friction: 0.1,  grav: -0.25, vit: 1.1, frag: ['braise', 'flamme', 'etincelle'], fragNb: 1.4, fragTaille: 0.9, poussiere: 'fumee', poussiereCoul: '#3A332F', palette: ['#FFF1A8', '#FFB000', '#FF5A00', '#C42B00'], timbre: 'feu', haptique: 'moyen', secousse: 0.3, squash: 0.0, ressort: 1.0, etincelles: true, etincelleCoul: '#FFC46B', lumineux: true, hauteur: 0.8 },
    cristal: { nom: 'Cristal', masse: 0.8, rebond: 0.3,  friction: 0.5,  grav: 0.9,  vit: 1.2,  frag: ['prisme', 'gemme', 'scintille'], fragNb: 1.0, fragTaille: 0.95, poussiere: null, palette: ['#B9F3FF', '#E7C6FF', '#FFE7B0', '#C8FFD9'], timbre: 'cristal', haptique: 'leger', secousse: 0.18, squash: 0.0, ressort: 1.2, etincelles: true, etincelleCoul: '#FFFFFF', lumineux: true, hauteur: 1.3 },
    energie: { nom: 'Énergie', masse: 0.1, rebond: 0.0,  friction: 0.05, grav: 0.0,  vit: 1.4,  frag: ['scintille', 'arc', 'doux'], fragNb: 1.6, fragTaille: 0.85, poussiere: null, palette: ['#8EF0FF', '#6FA8FF', '#FFFFFF', '#B58CFF'], timbre: 'energie', haptique: 'double', secousse: 0.3, squash: 0.0, ressort: 1.0, etincelles: true, etincelleCoul: '#9FE8FF', lumineux: true, hauteur: 1.2 },
    tissu:   { nom: 'Tissu',   masse: 0.3, rebond: 0.0,  friction: 0.2,  grav: 0.45, vit: 0.7,  frag: ['lambeau', 'lambeau', 'poussiere'], fragNb: 0.9, fragTaille: 1.2, poussiere: 'poussiere', poussiereCoul: '#D9C9B0', palette: ['#E94F6A', '#F2C14E', '#2A9D8F', '#F2E4C9'], timbre: 'tissu', haptique: 'leger', secousse: 0.08, squash: 0.2, ressort: 0.6, etincelles: false, flotte: true, hauteur: 0.9 },
    sable:   { nom: 'Sable',   masse: 0.5, rebond: 0.0,  friction: 0.2,  grav: 0.9,  vit: 0.8,  frag: ['grain', 'grain', 'poussiere'], fragNb: 2.2, fragTaille: 0.6, poussiere: 'poussiere', poussiereCoul: '#E3C690', palette: ['#E6C98E', '#D2AE6E', '#F2E1B8', '#B8924E'], timbre: 'sable', haptique: 'leger', secousse: 0.1, squash: 0.08, ressort: 0.5, etincelles: false, hauteur: 0.95 }
  };
  var MAT_ALIAS = { bois: 'bois', metal: 'metal', pierre: 'pierre', verre: 'verre', fruit: 'fruit', vegetal: 'vegetal', 'végétal': 'vegetal', eau: 'eau', feu: 'feu', cristal: 'cristal', energie: 'energie', 'énergie': 'energie', tissu: 'tissu', sable: 'sable' };
  function mat(n) { return MATERIAUX[MAT_ALIAS[n] || 'fruit'] || MATERIAUX.fruit; }

  /* thèmes : palettes d'ensemble (couleurs tropicales maîtrisées, jamais fluo) */
  var THEMES = {
    tropical: { couleurs: ['#E94F37', '#F6AE2D', '#2A9D8F', '#3A86FF', '#8E5BD6', '#F2EFE6'], ciel: '#9FD0E8', ombre: '#14213D' },
    lagon:    { couleurs: ['#1FA7B5', '#7FD4F0', '#F2E4C9', '#2E6FBF', '#FFD58A'], ciel: '#BFE9F2', ombre: '#0B2F4A' },
    volcan:   { couleurs: ['#E8472A', '#F2A13A', '#3A332F', '#FFD27A', '#8C2F1B'], ciel: '#3A2A28', ombre: '#1A0F0C' },
    foret:    { couleurs: ['#3E8A37', '#7DC95E', '#E9C46A', '#8B5E34', '#D9F0C0'], ciel: '#A8D8B8', ombre: '#12281A' },
    nuit:     { couleurs: ['#8EF0FF', '#B58CFF', '#FFD27A', '#6FA8FF', '#F2EFE6'], ciel: '#0B1230', ombre: '#05081A' }
  };

  /* silhouette réelle d'un objet détruit : échantillonne les pixels opaques d'une image / canvas / élément <img> / SVG (même origine) */
  function silhouette(src, o) {
    o = o || {}; var N = o.resolution || 40, cv = doc.createElement('canvas'); cv.width = cv.height = N; var g = cv.getContext('2d', { willReadFrequently: true });
    var w = src.naturalWidth || src.width || (src.getBoundingClientRect ? src.getBoundingClientRect().width : N) || N, h = src.naturalHeight || src.height || (src.getBoundingClientRect ? src.getBoundingClientRect().height : N) || N;
    var ech = Math.min(N / w, N / h), dw = w * ech, dh = h * ech;
    try { g.drawImage(src, (N - dw) / 2, (N - dh) / 2, dw, dh); var d = g.getImageData(0, 0, N, N).data; } catch (e) { return { points: [], couleurs: [], echelle: 1, erreur: String(e && e.name || e) }; }
    var pts = [], cols = [], pas = o.pas || 2, taille = o.taille || Math.max(w, h);
    for (var y = 0; y < N; y += pas) for (var x = 0; x < N; x += pas) { var i = (y * N + x) * 4; if (d[i + 3] > 80) { pts.push((x - N / 2) / N, (y - N / 2) / N); cols.push([d[i] / 255, d[i + 1] / 255, d[i + 2] / 255]); } }
    for (var k = 0; k < pts.length; k++) pts[k] *= taille;
    // couleur dominante (moyenne pondérée)
    var r = 0, gg = 0, b = 0; for (var q = 0; q < cols.length; q++) { r += cols[q][0]; gg += cols[q][1]; b += cols[q][2]; } var n = Math.max(1, cols.length);
    return { points: pts, couleurs: cols, echelle: 1, dominante: hex(r / n, gg / n, b / n), taille: taille, nb: cols.length };
  }
  KWN.MATERIAUX = MATERIAUX; KWN.THEMES = THEMES; KWN.silhouette = silhouette;

  /* =========================================================================
   * 10. COUCHES D'ÉMETTEURS RÉUTILISABLES (mémoïsées : un émetteur n'est compilé qu'une fois, donc aucune fuite de définitions)
   * ======================================================================= */
  var _memo = {};
  function M(cle, f) { return _memo[cle] || (_memo[cle] = f()); }
  var C = {};
  C.halo = function () { return M('halo', function () { return { nb: 1, fixe: true, sprite: 'doux', melange: 'add', vie: [0.22, 0.3], taille: [90, 90], courbeTaille: [0.3, 1.4], courbeAlpha: [0.95, 0.5, 0], couleur: 'base' }; }); };
  C.haloBlanc = function () { return M('haloB', function () { return { nb: 1, fixe: true, sprite: 'doux', melange: 'add', vie: [0.12, 0.16], taille: [70, 70], courbeTaille: [0.5, 1.6], courbeAlpha: [1, 0.4, 0], couleur: '#FFFFFF' }; }); };
  C.anneau = function (n) { return M('anneau' + (n || 1), function () { return { nb: 1, fixe: true, sprite: 'anneau', melange: 'add', vie: [0.4, 0.5], taille: [34 * (n || 1), 34 * (n || 1)], courbeTaille: [0.15, 1.9], courbeAlpha: [0.9, 0.5, 0], couleur: 'base', rotation: [0, 0] }; }); };
  C.etincelles = function (m) { var cle = 'et' + (m ? m.nom : ''); return M(cle, function () { return { nb: [16, 22], sprite: 'etincelle', melange: 'add', vie: [0.3, 0.7], vitesse: [260, 780], taille: [9, 15], courbeTaille: [1, 0.35], etirement: 0.012, frein: 2.2, gravite: 420, couleur: m && m.etincelleCoul ? m.etincelleCoul : 'base', lumiere: true, courbeAlpha: [1, 0.9, 0] }; }); };
  C.eclats = function () { return M('eclats', function () { return { nb: [10, 14], sprite: 'scintille', melange: 'add', vie: [0.5, 1.0], vitesse: [60, 260], taille: [8, 16], courbeTaille: [0.2, 1, 0.1], frein: 2, scintille: true, couleur: 'base', turbulence: { force: 90, freq: 0.01, vitesse: 0.5 }, courbeAlpha: [1, 1, 0] }; }); };
  C.poussiere = function (m) { var cle = 'pou' + (m ? m.nom : ''); return M(cle, function () { var cc = m && m.poussiereCoul || '#C9B79C'; return { nb: [6, 9], sprite: m && m.poussiere === 'fumee' ? 'fumee' : 'poussiere', vie: [0.6, 1.1], vitesse: [30, 140], taille: [26, 44], courbeTaille: [0.5, 1.6], courbeAlpha: [0.55, 0.4, 0], frein: 2.6, gravite: -20, couleur: cc, turbulence: { force: 50, freq: 0.012, vitesse: 0.4 } }; }); };
  C.fumee = function (cc) { return M('fumee' + cc, function () { return { nb: [5, 8], sprite: 'fumee', vie: [1.0, 1.8], vitesse: [20, 80], taille: [40, 70], courbeTaille: [0.4, 1.8], courbeAlpha: [0.0, 0.5, 0.3, 0], gravite: -55, frein: 1.2, couleur: cc, cone: [-90, 70], turbulence: { force: 60, freq: 0.01, vitesse: 0.3 } }; }); };
  C.fragments = function (m) { return M('frag' + m.nom, function () { return m.frag.map(function (sp, i) { return { nb: [Math.round(5 * m.fragNb), Math.round(8 * m.fragNb)], sprite: sp, vie: [0.9, 1.7], vitesse: [140 * m.vit, 520 * m.vit], taille: [9 * m.fragTaille, 20 * m.fragTaille], courbeTaille: [1, 1, 0.6], courbeAlpha: [1, 1, 0.8, 0], gravite: 980 * m.grav, masse: m.masse * 0.8, frein: m.flotte ? 2 : 0.4, vitesseRotation: [-420, 420], couleur: m.palette, collision: m.flotte || m.grav < 0 ? null : { sol: 'origine', decalage: 90 + i * 14, rebond: m.rebond, friction: m.friction }, retourne: true, delai: i * 0.012, turbulence: m.flotte ? { force: 90, freq: 0.01, vitesse: 0.5 } : null }; }); }); };
  C.gouttes = function (cc) { return M('gtt' + cc, function () { return { nb: [10, 16], sprite: 'goutte', vie: [0.5, 1.0], vitesse: [120, 460], taille: [6, 12], courbeTaille: [1, 0.8], gravite: 1100, etirement: 0.004, etirementMax: 2.4, couleur: cc, courbeAlpha: [0.95, 0.9, 0], cone: [-90, 150], alignement: true }; }); };
  C.pulpe = function (cc) { return M('pulpe' + cc, function () { return { nb: [6, 9], sprite: 'pulpe', vie: [0.7, 1.3], vitesse: [120, 420], taille: [10, 20], gravite: 900, couleur: cc, courbeAlpha: [1, 1, 0], vitesseRotation: [-300, 300], collision: { sol: 'origine', decalage: 80, rebond: 0.1, friction: 0.4 } }; }); };
  C.petales = function (sp, o) { o = o || {}; return M('pet' + sp + (o.lent ? 'L' : '') + (o.tourb ? 'T' : ''), function () { return { nb: [10, 16], sprite: sp, vie: o.lent ? [2.2, 3.6] : [1.0, 1.8], vitesse: o.lent ? [20, 90] : [100, 360], taille: [14, 24], courbeTaille: [0.4, 1, 1, 0.8], courbeAlpha: [0, 1, 1, 0.9, 0], gravite: o.lent ? 38 : 160, frein: o.lent ? 1.1 : 1.6, vitesseRotation: [-200, 200], vent: 1, turbulence: { force: o.lent ? 110 : 70, freq: 0.009, vitesse: 0.35 }, trajectoire: o.tourb ? 'sinus' : null, sinus: { ampl: 16, freq: 3 }, profondeur: [0, 0.6], retourne: true, vitesseRetourne: 3.5 }; }); };
  C.feuilles = function () { return M('feu', function () { return { nb: [8, 12], sprite: 'feuille', vie: [1.6, 2.8], vitesse: [60, 260], taille: [14, 24], courbeAlpha: [0, 1, 1, 0], gravite: 70, frein: 1.4, vitesseRotation: [-240, 240], couleur: ['#5FAE4B', '#7DC95E', '#3E8A37', '#A8D86E', '#C7D04A'], vent: 1.2, turbulence: { force: 130, freq: 0.01, vitesse: 0.5 }, retourne: true, vitesseRetourne: 4 }; }); };
  C.confettis = function () { return M('conf', function () { return { nb: [28, 40], sprite: 'confetti', vie: [1.6, 2.6], vitesse: [320, 900], cone: [-90, 130], taille: [9, 14], courbeAlpha: [1, 1, 1, 0], gravite: 520, frein: 1.9, vitesseRotation: [-500, 500], couleur: ['#E94F37', '#F6AE2D', '#2A9D8F', '#3A86FF', '#8E5BD6', '#F2EFE6'], turbulence: { force: 110, freq: 0.012, vitesse: 0.6 }, retourne: true, vitesseRetourne: 8, teinter: true }; }); };
  C.pieces = function () { return M('pcs', function () { return { nb: [12, 18], sprite: 'piece', vie: [1.2, 2.0], vitesse: [260, 760], cone: [-90, 120], taille: [18, 26], courbeAlpha: [1, 1, 1, 0], gravite: 1300, vitesseRotation: [-200, 200], collision: { sol: 'origine', decalage: 110, rebond: 0.5, friction: 0.7 }, retourne: true, vitesseRetourne: 10 }; }); };
  C.etoiles = function () { return M('eto', function () { return { nb: [8, 12], sprite: 'etoile', melange: 'add', vie: [0.7, 1.3], vitesse: [80, 300], taille: [12, 22], courbeTaille: [0.3, 1, 0.2], frein: 2, couleur: ['#FFE08A', '#FFFFFF', '#FFC46B'], vitesseRotation: [-200, 200], courbeAlpha: [1, 1, 0], lumiere: true }; }); };
  C.rayons = function (nb) { return M('ray' + nb, function () { return { nb: nb, fixe: true, sprite: 'rayon', melange: 'add', vie: [0.35, 0.5], vitesse: [0, 0], taille: [150, 190], courbeTaille: [0.2, 1.2], courbeAlpha: [0.8, 0.5, 0], couleur: 'base', rotation: [0, 360], vitesseRotation: [0, 0] }; }); };
  C.lumineuses = function () { return M('lum', function () { return { nb: [8, 12], sprite: 'doux', melange: 'add', vie: [1.2, 2.2], vitesse: [20, 90], taille: [9, 18], courbeAlpha: [0, 1, 0.8, 0], courbeTaille: [0.4, 1, 0.5], couleur: 'base', turbulence: { force: 80, freq: 0.008, vitesse: 0.35 }, scintille: true, lumiere: true }; }); };
  C.cendres = function () { return M('cen', function () { return { nb: [8, 14], sprite: 'cendre', vie: [1.4, 2.6], vitesse: [30, 160], taille: [8, 14], courbeAlpha: [1, 1, 0.8, 0], gravite: -25, frein: 1.1, couleur: ['#3A332F', '#5A4F48', '#7C6F66'], turbulence: { force: 90, freq: 0.01, vitesse: 0.4 }, vitesseRotation: [-200, 200], retourne: true }; }); };
  C.comete = function (cc) { return M('comete' + cc, function () { return { nb: 1, fixe: true, sprite: 'comete', melange: 'add', vie: [0.5, 0.6], vitesse: [0, 0], taille: [56, 56], courbeAlpha: [1, 1, 0.8], couleur: cc || 'base', trainee: true, alignement: true, lumiere: true }; }); };

  /* aides d'émission : tout passe par la timeline, donc tout reste synchronisé */
  function ctxDe(nx, o) {
    var c = fusion({}, o); c.x = o.x == null ? nx.L / 2 : o.x; c.y = o.y == null ? nx.H / 2 : o.y;
    c.echelle = (o.echelle == null ? 1 : o.echelle) * (1 + 0.22 * (o.rarete || 0)); c.intensite = (o.intensite == null ? 1 : o.intensite) * (1 + 0.28 * (o.rarete || 0));
    c.couleur = o.couleur || nx.theme && THEMES[nx.theme] && THEMES[nx.theme].couleurs[0] || '#F6AE2D';
    return c;
  }
  function em(tl, t, couche, o, nb) { tl.a(t, 'particules', { couche: couche, o: o, nb: nb }); }
  function sec(nx, o) { return nx.mouvementReduit ? 0 : 1; }

  /* =========================================================================
   * 11. REGISTRE D'EFFETS + API effet()
   * ======================================================================= */
  var EFFETS = {};
  function def(nom, famille, desc, fn) { EFFETS[nom] = { nom: nom, famille: famille, desc: desc, fn: fn }; }
  KwFXNext.prototype.effet = function (nom, o) {
    var e = EFFETS[nom]; if (!e) { if (this.debug) console.warn('KwFX : effet inconnu ' + nom); return null; }
    if (this.mort) return null; o = o || {}; var c = ctxDe(this, o), tl = this.timeline(nom); tl.ctx = c; tl.famille = e.famille; this.stats.effets++;
    // adoucissement en cas de cascade massive : au-delà de 6 effets simultanés, chacun s'allège
    var simult = this._tls.length; if (simult > 6) { c.intensite *= Math.max(0.35, 1 - (simult - 6) * 0.08); }
    var duree = e.fn(this, c, tl) || 600; tl.duree(duree); if (o.duree && o.duree !== 1) tl.v = 1 / Math.max(0.2, Math.min(5, o.duree)); tl.jouer(); return tl;
  };
  KwFXNext.prototype.effets = function () { return Object.keys(EFFETS).map(function (k) { return { nom: k, famille: EFFETS[k].famille, desc: EFFETS[k].desc }; }); };
  KwFXNext.prototype.signature = function (nom, o) { return this.effet(nom, o); };

  /* =========================================================================
   * 12. B — COMBINAISONS MATCH-3 : chacune a son identité (géométrie, durée, intensité, son)
   *     La rareté (0..4) fait croître l'ampleur : particules, lumière, tremblement, ralenti.
   * ======================================================================= */
  function ladder(nx, tl, c, t, rar, hauteurDeg) { // paliers communs : plus c'est rare, plus on ajoute de la caméra et de la lumière
    if (rar >= 1) tl.a(t, 'camera', { secousse: 0.12 + 0.1 * rar, duree: 350 });
    if (rar >= 2) tl.a(t, 'lumiere', { flash: true, x: c.x, y: c.y, rayon: 140 + 40 * rar, force: 0.3 + 0.1 * rar, duree: 240, couleur: c.couleur });
    if (rar >= 3) { tl.a(t, 'camera', { zoom: 0.025 * rar }); tl.a(t + 40, 'camera', { ralenti: 0.45, ms: 260 }); }
    if (rar >= 4) tl.a(t, 'camera', { aberration: 2 });
    tl.a(t, 'haptique', { motif: rar >= 3 ? 'gros' : rar >= 2 ? 'double' : rar >= 1 ? 'moyen' : 'leger', intensite: 0.5 + rar * 0.2 });
  }
  function m3Base(nx, c, tl, ang) {
    var m = mat(c.materiau || 'fruit'), ct = fusion(c, { angle: 0 });
    em(tl, 0, C.haloBlanc(), c); em(tl, 0, C.halo(), c); em(tl, 0, C.anneau(1), c);
    em(tl, 0, C.etincelles(m), c); em(tl, 20, C.fragments(m)[0], c);
    if (m.jus || m.liquide) em(tl, 10, C.gouttes(c.couleur), c);
    return m;
  }
  def('match3', 'match3', 'Match de 3 : éclat net, anneau et trois notes montantes', function (nx, c, tl) {
    var m = m3Base(nx, c, tl); tl.a(0, 'son', { son: m.timbre, hauteur: 1 }); tl.a(0, 'son', { son: 'note', degre: c.degre || 0, delai: 20 }); ladder(nx, tl, c, 0, c.rarete || 0); return 500;
  });
  def('match4h', 'match3', 'Match de 4 horizontal : faisceau lumineux qui balaie la ligne dans les deux sens', function (nx, c, tl) {
    var m = m3Base(nx, c, tl); var L = c.longueur || 220;
    [0, 180].forEach(function (a, i) { em(tl, 30, M('m4hR', function () { return { nb: 1, fixe: true, sprite: 'rayon', melange: 'add', vie: [0.35, 0.4], vitesse: [0, 0], taille: [240, 240], courbeTaille: [0.1, 1.3], courbeAlpha: [0.9, 0.6, 0], couleur: 'base', rotation: [90, 90] }; }), c); });
    em(tl, 30, M('m4hS', function () { return { nb: [18, 24], sprite: 'comete', melange: 'add', vie: [0.28, 0.4], vitesse: [900, 1600], cone: [0, 8], taille: [26, 36], courbeAlpha: [1, 0.8, 0], couleur: 'base', alignement: true, frein: 2 }; }), c);
    em(tl, 30, M('m4hS2', function () { return { nb: [18, 24], sprite: 'comete', melange: 'add', vie: [0.28, 0.4], vitesse: [900, 1600], cone: [180, 8], taille: [26, 36], courbeAlpha: [1, 0.8, 0], couleur: 'base', alignement: true, frein: 2 }; }), c);
    tl.a(0, 'son', { son: 'swoosh', hauteur: 1.2 }); tl.a(40, 'son', { son: 'note', degre: 2 }); tl.a(120, 'son', { son: 'note', degre: 4 });
    tl.a(30, 'camera', { coup: 0, force: 5 }); ladder(nx, tl, c, 30, Math.max(1, c.rarete || 1)); return 650;
  });
  def('match4v', 'match3', 'Match de 4 vertical : colonne de lumière qui monte et descend, pétale de poussière', function (nx, c, tl) {
    var m = m3Base(nx, c, tl);
    em(tl, 30, M('m4vR', function () { return { nb: 1, fixe: true, sprite: 'rayon', melange: 'add', vie: [0.4, 0.45], vitesse: [0, 0], taille: [260, 260], courbeTaille: [0.1, 1.3], courbeAlpha: [0.9, 0.6, 0], couleur: 'base', rotation: [0, 0] }; }), c);
    em(tl, 30, M('m4vS', function () { return { nb: [18, 24], sprite: 'comete', melange: 'add', vie: [0.3, 0.42], vitesse: [900, 1600], cone: [-90, 8], taille: [26, 36], courbeAlpha: [1, 0.8, 0], couleur: 'base', alignement: true, frein: 2 }; }), c);
    em(tl, 30, M('m4vS2', function () { return { nb: [18, 24], sprite: 'comete', melange: 'add', vie: [0.3, 0.42], vitesse: [900, 1600], cone: [90, 8], taille: [26, 36], courbeAlpha: [1, 0.8, 0], couleur: 'base', alignement: true, frein: 2 }; }), c);
    tl.a(0, 'son', { son: 'swoosh', hauteur: 0.8 }); tl.a(40, 'son', { son: 'note', degre: 1 }); tl.a(120, 'son', { son: 'note', degre: 3 });
    tl.a(30, 'camera', { coup: 90, force: 5 }); ladder(nx, tl, c, 30, Math.max(1, c.rarete || 1)); return 650;
  });
  def('match5', 'match3', 'Match de 5 : étoiles qui spiralent vers le centre puis explosent en prisme', function (nx, c, tl) {
    var m = mat(c.materiau || 'cristal'), r = Math.max(2, c.rarete || 2);
    em(tl, 0, M('m5in', function () { return { nb: 26, fixe: true, sprite: 'etoile', melange: 'add', forme: 'anneau', rayon: 130, vie: [0.42, 0.5], vitesse: [0, 0], taille: [14, 20], courbeTaille: [1, 0.3], trajectoire: 'spirale', orbite: { vitesse: 7, expansion: -280 }, couleur: ['#FFE08A', '#FFFFFF', '#7FD4F0'], courbeAlpha: [0.3, 1, 1], lumiere: true }; }), c);
    tl.a(0, 'son', { son: 'energie', hauteur: 0.8 });
    tl.a(430, 'lumiere', { flash: true, x: c.x, y: c.y, rayon: 260, force: 0.8, duree: 300, couleur: '#FFFFFF' });
    em(tl, 430, C.haloBlanc(), c); em(tl, 430, C.anneau(2), c); em(tl, 430, C.rayons(8), c); em(tl, 430, C.etincelles(m), c, 30);
    em(tl, 430, M('m5pr', function () { return { nb: [18, 26], sprite: 'prisme', vie: [0.9, 1.6], vitesse: [220, 700], taille: [14, 24], gravite: 520, frein: 1.4, vitesseRotation: [-400, 400], courbeAlpha: [1, 1, 0], retourne: true, lumiere: true }; }), c);
    em(tl, 440, C.etoiles(), c);
    tl.a(430, 'son', { son: 'glissando' }); tl.a(430, 'son', { son: 'boum', hauteur: 1.2 }); tl.a(430, 'camera', { secousse: 0.45, zoom: 0.04 }); tl.a(430, 'camera', { aberration: 2.4 });
    tl.a(430, 'haptique', { motif: 'recompense' }); tl.a(430, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 380, couleur: '#FFFFFF' }); ladder(nx, tl, c, 430, r); return 1500;
  });
  def('matchT', 'match3', 'Match en T : onde de choc en trois branches', function (nx, c, tl) {
    var m = m3Base(nx, c, tl);
    [0, 90, 180].forEach(function (a) { em(tl, 40, M('mT' + a, function () { return { nb: [10, 14], sprite: 'comete', melange: 'add', vie: [0.3, 0.45], vitesse: [700, 1300], cone: [a, 10], taille: [24, 34], courbeAlpha: [1, 0.8, 0], couleur: 'base', alignement: true, frein: 2 }; }), c); });
    tl.a(40, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 240, couleur: c.couleur }); tl.a(0, 'son', { son: 'zap' }); tl.a(60, 'son', { son: 'note', degre: 2 }); tl.a(140, 'son', { son: 'note', degre: 5 });
    ladder(nx, tl, c, 40, Math.max(1, c.rarete || 1)); return 700;
  });
  def('matchL', 'match3', 'Match en L : deux balayages perpendiculaires qui se rejoignent au coin', function (nx, c, tl) {
    var m = m3Base(nx, c, tl);
    [[0, 0], [90, 110]].forEach(function (a) { em(tl, 20 + a[1], M('mL' + a[0], function () { return { nb: [14, 18], sprite: 'comete', melange: 'add', vie: [0.3, 0.45], vitesse: [800, 1400], cone: [a[0], 8], taille: [24, 34], courbeAlpha: [1, 0.8, 0], couleur: 'base', alignement: true, frein: 2 }; }), c); });
    em(tl, 140, C.haloBlanc(), c); em(tl, 140, C.anneau(1.4), c); tl.a(20, 'son', { son: 'swoosh' }); tl.a(130, 'son', { son: 'carillon', degre: 3 }); tl.a(140, 'camera', { secousse: 0.2 });
    ladder(nx, tl, c, 140, Math.max(1, c.rarete || 1)); return 750;
  });
  def('matchCarre', 'match3', 'Match en carré : quatre coins qui se resserrent puis un diamant de confettis carrés', function (nx, c, tl) {
    var m = mat(c.materiau || 'cristal'), d = 60 * (c.echelle || 1);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q, i) { var o = fusion(c, { x: c.x + q[0] * d, y: c.y + q[1] * d, cible: [c.x, c.y] }); em(tl, i * 40, M('mCq', function () { return { nb: 7, fixe: true, sprite: 'rect' in SP ? 'confetti' : 'confetti', melange: 'add', vie: [0.32, 0.38], vitesse: [0, 0], taille: [12, 16], trajectoire: 'bezier', courbure: 0.15, courbeAlpha: [1, 1, 0.9], couleur: 'base', lumiere: true, retourne: false }; }), o); });
    tl.a(200, 'lumiere', { flash: true, x: c.x, y: c.y, rayon: 200, force: 0.5, duree: 240, couleur: c.couleur });
    em(tl, 200, C.haloBlanc(), c); em(tl, 200, C.anneau(1.6), c); em(tl, 200, C.etincelles(m), c); em(tl, 200, M('mCd', function () { return { nb: 16, sprite: 'gemme', vie: [0.8, 1.3], vitesse: [200, 520], taille: [12, 18], gravite: 600, frein: 1.4, couleur: 'base', vitesseRotation: [-300, 300], courbeAlpha: [1, 1, 0], lumiere: true }; }), c);
    tl.a(0, 'son', { son: 'tic' }); tl.a(120, 'son', { son: 'tic', hauteur: 1.3 }); tl.a(200, 'son', { son: 'cristal', degre: 2 }); tl.a(200, 'son', { son: 'pop' }); ladder(nx, tl, c, 200, Math.max(1, c.rarete || 1)); return 900;
  });
  def('double', 'match3', 'Double combinaison : deux ondes qui se croisent et créent un éclat de rencontre', function (nx, c, tl) {
    var a = c.a || { x: c.x - 80, y: c.y }, b = c.b || { x: c.x + 80, y: c.y }, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    [a, b].forEach(function (p, i) { var o = fusion(c, { x: p.x, y: p.y }); em(tl, i * 60, C.halo(), o); em(tl, i * 60, C.anneau(1.2), o); em(tl, i * 60, C.etincelles(), o); tl.a(i * 60, 'lumiere', { onde: true, x: p.x, y: p.y, rayon: 200, couleur: c.couleur }); tl.a(i * 60, 'son', { son: 'carillon', degre: i * 2 }); });
    var o2 = fusion(c, { x: mx, y: my }); em(tl, 200, C.haloBlanc(), o2); em(tl, 200, C.etoiles(), o2); em(tl, 200, C.anneau(2), o2); tl.a(200, 'son', { son: 'cristal', degre: 4 }); tl.a(200, 'camera', { secousse: 0.3, zoom: 0.02 }); tl.a(200, 'haptique', { motif: 'double' }); ladder(nx, tl, o2, 200, Math.max(2, c.rarete || 2)); return 800;
  });
  def('triple', 'match3', 'Triple combinaison : trois ondes et une étoile à six branches au point de rencontre', function (nx, c, tl) {
    var pts = c.points || [{ x: c.x - 90, y: c.y + 40 }, { x: c.x + 90, y: c.y + 40 }, { x: c.x, y: c.y - 80 }];
    pts.forEach(function (p, i) { var o = fusion(c, { x: p.x, y: p.y, cible: [c.x, c.y] }); em(tl, i * 70, C.halo(), o); em(tl, i * 70, C.anneau(1), o); tl.a(i * 70, 'son', { son: 'carillon', degre: i * 2 }); em(tl, 120 + i * 70, M('trCm', function () { return { nb: 10, fixe: true, sprite: 'comete', melange: 'add', vie: [0.28, 0.34], vitesse: [0, 0], taille: [30, 40], trajectoire: 'bezier', courbure: 0.3, alignement: true, couleur: 'base', courbeAlpha: [1, 1, 0.8], trainee: true }; }), o); });
    em(tl, 380, C.haloBlanc(), c); em(tl, 380, C.rayons(6), c); em(tl, 380, C.etoiles(), c, 14); em(tl, 380, C.anneau(2.4), c); tl.a(380, 'son', { son: 'fanfare' }); tl.a(380, 'camera', { secousse: 0.4, zoom: 0.04, aberration: 2 }); tl.a(380, 'haptique', { motif: 'triple' }); tl.a(380, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 360, couleur: '#FFFFFF' }); ladder(nx, tl, c, 380, Math.max(3, c.rarete || 3)); return 1200;
  });
  def('simultane', 'match3', 'Combinaisons simultanées : toutes les ondes partent au même battement, un seul flash rassemble', function (nx, c, tl) {
    var pts = c.points || [{ x: c.x - 100, y: c.y }, { x: c.x + 100, y: c.y }]; var m = mat(c.materiau || 'fruit');
    tl.a(0, 'lumiere', { flash: true, force: 0.25, duree: 160, couleur: c.couleur });
    pts.forEach(function (p, i) { var o = fusion(c, { x: p.x, y: p.y }); em(tl, 0, C.halo(), o); em(tl, 0, C.anneau(1.2), o); em(tl, 0, C.etincelles(m), o, 12); em(tl, 20, C.fragments(m)[0], o, 5); });
    tl.a(0, 'son', { son: 'cristal', degre: 0 }); tl.a(0, 'son', { son: 'cristal', degre: 2, force: true }); tl.a(0, 'son', { son: 'cristal', degre: 4, force: true }); tl.a(0, 'camera', { secousse: 0.3 }); tl.a(0, 'haptique', { motif: 'double' }); return 700;
  });
  def('cascade', 'match3', 'Cascade successive : chaque étage monte d\'un degré de gamme et gagne en ampleur', function (nx, c, tl) {
    var n = c.n || 1, m = mat(c.materiau || 'fruit'), r = Math.min(4, Math.floor(n / 2));
    var o = fusion(c, { rarete: r, echelle: (c.echelle || 1) * (1 + 0.06 * n) });
    em(tl, 0, C.halo(), o); em(tl, 0, C.anneau(1 + n * 0.12), o); em(tl, 0, C.etincelles(m), o); em(tl, 10, C.fragments(m)[0], o);
    tl.a(0, 'son', { son: 'carillon', degre: n + 1, force: true }); tl.a(0, 'son', { son: m.timbre });
    if (n >= 3) { tl.a(0, 'camera', { secousse: 0.1 + 0.04 * n }); em(tl, 0, C.eclats(), o); }
    if (n >= 5) { tl.a(0, 'lumiere', { flash: true, x: c.x, y: c.y, rayon: 220, force: 0.4, duree: 260, couleur: '#FFE08A' }); em(tl, 0, C.rayons(5), o); }
    if (n >= 7) { tl.a(0, 'camera', { ralenti: 0.5, ms: 300, zoom: 0.03 }); em(tl, 0, C.etoiles(), o); em(tl, 0, C.confettis(), o, 16); }
    tl.a(0, 'haptique', { motif: n >= 5 ? 'double' : 'leger' }); return 600;
  });
  def('superCombo', 'match3', 'Super combo : aspiration, silence d\'une fraction de seconde, puis explosion multicouche', function (nx, c, tl) {
    var m = mat(c.materiau || 'energie');
    em(tl, 0, M('scIn', function () { return { nb: 40, fixe: true, sprite: 'scintille', melange: 'add', forme: 'cercle', rayon: 220, vie: [0.4, 0.5], vitesse: [0, 0], taille: [10, 16], trajectoire: 'bezier', courbure: 0.2, courbeAlpha: [0.2, 1, 1], couleur: ['#FFE08A', '#8EF0FF', '#FFFFFF'], lumiere: true }; }), fusion(c, { cible: [c.x, c.y] }));
    tl.a(0, 'son', { son: 'swooshInv' }); tl.a(0, 'camera', { ralenti: 0.4, ms: 450 });
    tl.a(420, 'camera', { gel: 70 }); tl.a(520, 'lumiere', { flash: true, force: 0.55, duree: 360, couleur: '#FFFFFF' }); tl.a(520, 'lumiere', { flash: true, x: c.x, y: c.y, rayon: 320, force: 0.95, duree: 420, couleur: '#FFF1A8' });
    em(tl, 520, C.haloBlanc(), c); em(tl, 520, C.anneau(3), c); em(tl, 540, C.anneau(2), c); em(tl, 520, C.rayons(10), c); em(tl, 520, C.etincelles(m), c, 40); em(tl, 520, C.fragments(mat('cristal'))[0], c, 20); em(tl, 520, C.etoiles(), c, 20); em(tl, 560, C.confettis(), c, 30); em(tl, 520, C.fumee('#8E9AA8'), c, 6);
    tl.a(520, 'son', { son: 'gros' }); tl.a(540, 'son', { son: 'glissando' }); tl.a(700, 'son', { son: 'fanfare' }); tl.a(520, 'camera', { secousse: 0.85, zoom: 0.06, aberration: 3 }); tl.a(520, 'haptique', { motif: 'gros' });
    tl.a(520, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 520, couleur: '#FFFFFF', duree: 700 }); tl.a(580, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 360, couleur: '#8EF0FF', duree: 600 }); return 1900;
  });
  def('chaine', 'match3', 'Réaction en chaîne : l\'énergie saute de case en case, chaque saut plus aigu', function (nx, c, tl) {
    var pts = c.points || [{ x: c.x, y: c.y }, { x: c.x + 70, y: c.y - 40 }, { x: c.x + 150, y: c.y + 10 }, { x: c.x + 220, y: c.y - 50 }];
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], o = fusion(c, { x: p.x, y: p.y }); em(tl, i * 110, C.halo(), o); em(tl, i * 110, C.anneau(1), o); em(tl, i * 110, C.etincelles(), o); tl.a(i * 110, 'son', { son: 'zap', hauteur: 1 + i * 0.1, force: true }); tl.a(i * 110, 'son', { son: 'carillon', degre: i * 2, force: true }); tl.a(i * 110, 'haptique', { motif: 'tic' });
      if (i) { (function (a, b, t) { tl.a(t, 'fn', { fn: function () { trait(nx, a.x, a.y, b.x, b.y, 10, c.couleur); } }); })(pts[i - 1], p, i * 110 - 60); }
    }
    return pts.length * 110 + 400;
  });

  /* éclair/trait : polyligne de petites particules additives (zéro allocation durable) */
  var TRAIT = { nb: 1, fixe: true, sprite: 'doux', melange: 'add', vie: [0.1, 0.18], vitesse: [0, 0], taille: [9, 13], courbeAlpha: [1, 0.7, 0], couleur: 'base', lumiere: true };
  function trait(nx, x1, y1, x2, y2, jitter, couleur, pas) {
    var d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(3, Math.round(d / (pas || 6))), nx2 = -(y2 - y1) / (d || 1), ny2 = (x2 - x1) / (d || 1), P = nx.particules;
    var off = 0; for (var i = 0; i <= n; i++) { var t = i / n; off += (alea() - 0.5) * jitter; off *= 0.82; var e = Math.sin(t * Math.PI); P.emettre(TRAIT, { x: x1 + (x2 - x1) * t + nx2 * off * e, y: y1 + (y2 - y1) * t + ny2 * off * e, couleur: couleur || '#BFE6FF' }, 1); }
    nx._reveiller();
  }
  KwFXNext.prototype.trait = function (x1, y1, x2, y2, o) { o = o || {}; trait(this, x1, y1, x2, y2, o.jitter == null ? 14 : o.jitter, o.couleur, o.pas); };

  /* =========================================================================
   * 13. C — DESTRUCTION ET EXPLOSIONS
   *     Les fragments reprennent la couleur, la taille et, si on fournit une image/un canvas (o.silhouette ou o.source),
   *     la silhouette réelle de l'objet détruit.
   * ======================================================================= */
  function prepSil(nx, c) {
    if (!c.silhouette && c.source) { c.silhouette = silhouette(c.source, { taille: c.taille || 56 }); if (c.silhouette.dominante && !c.couleurFixe) c.couleur = c.silhouette.dominante; }
    if (c.silhouette && !c.silhouette.points) c.silhouette = null; return c.silhouette;
  }
  function destr(nom, desc, fn) { def('detruire:' + nom, 'destruction', desc, fn); }
  destr('radiale', 'Explosion radiale : halo, anneau, fragments et étincelles dans toutes les directions', function (nx, c, tl) {
    var m = mat(c.materiau || 'fruit'); prepSil(nx, c);
    em(tl, 0, C.haloBlanc(), c); em(tl, 0, C.halo(), c); em(tl, 0, C.anneau(1.6), c); em(tl, 0, C.etincelles(m), c); C.fragments(m).forEach(function (f, i) { em(tl, 10 + i * 10, f, fusion(c, c.silhouette ? { couleur: 'silhouette' } : {})); });
    if (m.poussiere) em(tl, 30, C.poussiere(m), c); if (m.jus || m.liquide) em(tl, 10, C.gouttes(c.couleur), c);
    tl.a(0, 'son', { son: m.timbre, hauteur: m.hauteur }); tl.a(0, 'son', { son: 'boum', hauteur: 1.5 * m.hauteur }); tl.a(0, 'camera', { secousse: m.secousse * 0.8 }); tl.a(0, 'haptique', { motif: m.haptique }); return 900;
  });
  destr('directionnelle', 'Explosion directionnelle : souffle en cône dans la direction du coup', function (nx, c, tl) {
    var m = mat(c.materiau || 'bois'), a = c.angle == null ? -90 : c.angle, cn = M('dirC' + m.nom, function () { return { nb: [16, 22], sprite: m.frag[0], vie: [0.7, 1.3], vitesse: [320, 900], cone: [0, 46], taille: [10, 18], gravite: 700 * m.grav, frein: 0.8, vitesseRotation: [-500, 500], couleur: m.palette, retourne: true, courbeAlpha: [1, 1, 0] }; });
    em(tl, 0, C.haloBlanc(), c); em(tl, 0, cn, fusion(c, { angle: a })); em(tl, 0, M('dirE', function () { return { nb: [12, 16], sprite: 'comete', melange: 'add', vie: [0.2, 0.32], vitesse: [700, 1500], cone: [0, 26], taille: [22, 30], couleur: 'base', alignement: true, frein: 3, courbeAlpha: [1, 0.7, 0] }; }), fusion(c, { angle: a }));
    em(tl, 0, C.poussiere(m), c); tl.a(0, 'son', { son: m.timbre }); tl.a(0, 'son', { son: 'swoosh' }); tl.a(0, 'camera', { coup: a + 180, force: 6, secousse: m.secousse * 0.6 }); tl.a(0, 'haptique', { motif: m.haptique }); return 900;
  });
  destr('onde', 'Onde de choc : anneau qui se propage, poussière soulevée en couronne', function (nx, c, tl) {
    var m = mat(c.materiau || 'pierre');
    tl.a(0, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 360 * (c.echelle || 1), couleur: '#FFFFFF', duree: 620 }); tl.a(60, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 280 * (c.echelle || 1), couleur: c.couleur, duree: 520 });
    em(tl, 0, C.anneau(2.4), c); em(tl, 0, M('ondeP', function () { return { nb: [18, 24], fixe: true, forme: 'anneau', rayon: 24, sprite: 'poussiere', vie: [0.6, 1.0], vitesse: [260, 380], taille: [26, 40], courbeTaille: [0.6, 1.5], courbeAlpha: [0.6, 0.45, 0], frein: 3.2, couleur: '#CDBFAE' }; }), c);
    em(tl, 0, C.haloBlanc(), c); tl.a(0, 'son', { son: 'onde' }); tl.a(0, 'camera', { secousse: 0.5, zoom: 0.03 }); tl.a(0, 'haptique', { motif: 'gros' }); return 900;
  });
  destr('desintegration', 'Désintégration : l\'objet part en grains qui s\'envolent en balayant sa silhouette', function (nx, c, tl) {
    var m = mat(c.materiau || 'sable'); var s = prepSil(nx, c), L = c.taille || 56;
    var g = M('desG' + m.nom, function () { return { nb: [26, 34], sprite: 'grain', vie: [0.9, 1.7], vitesse: [30, 160], cone: [-70, 120], taille: [4, 9], courbeAlpha: [1, 1, 0.8, 0], gravite: -30, frein: 1.6, vent: 1, couleur: m.palette, turbulence: { force: 150, freq: 0.012, vitesse: 0.5 }, forme: 'silhouette', vitesseRotation: [-200, 200] }; });
    var co = fusion(c, s ? { couleur: 'silhouette', silhouette: s } : {});
    for (var i = 0; i < 6; i++) em(tl, i * 70, M('desGv' + m.nom + (s ? 'S' : 'C'), function () { return fusion(g, { couleur: 'silhouette', forme: s ? 'silhouette' : 'cercle', rayon: 24, nb: [14, 20] }); }), co);
    em(tl, 0, C.poussiere(m), c); tl.a(0, 'son', { son: 'sable' }); tl.a(0, 'haptique', { motif: 'leger' }); return 1500;
  });
  destr('fragmentation', 'Fragmentation : l\'objet se brise en éclats qui retombent et rebondissent', function (nx, c, tl) {
    var m = mat(c.materiau || 'verre'); prepSil(nx, c);
    em(tl, 0, C.haloBlanc(), c); C.fragments(m).forEach(function (f, i) { em(tl, i * 14, f, fusion(c, c.silhouette ? { couleur: 'silhouette' } : {}), Math.round(8 * m.fragNb * nx.qualite.p.emission)); });
    em(tl, 0, C.etincelles(m), c, 10); tl.a(0, 'son', { son: m.timbre, hauteur: m.hauteur }); tl.a(60, 'son', { son: m.timbre, hauteur: m.hauteur * 1.3, volume: 0.5 }); tl.a(0, 'camera', { secousse: m.secousse }); tl.a(0, 'haptique', { motif: m.haptique }); return 1200;
  });
  destr('vaporisation', 'Vaporisation : l\'objet devient vapeur qui monte, sans débris', function (nx, c, tl) {
    em(tl, 0, C.halo(), c); for (var i = 0; i < 4; i++) em(tl, i * 90, C.fumee('#F2F5F7'), c, 4); em(tl, 0, C.lumineuses(), c, 8); tl.a(0, 'son', { son: 'eau', hauteur: 1.4 }); tl.a(0, 'son', { son: 'swoosh', hauteur: 0.8 }); tl.a(0, 'haptique', { motif: 'leger' }); return 1600;
  });
  destr('implosion', 'Implosion : tout est aspiré vers le centre, un instant de silence, puis un éclat', function (nx, c, tl) {
    var m = mat(c.materiau || 'energie'), o = fusion(c, { cible: [c.x, c.y] });
    em(tl, 0, M('impIn', function () { return { nb: 30, fixe: true, sprite: 'scintille', melange: 'add', forme: 'anneau', rayon: 90, vie: [0.28, 0.34], vitesse: [0, 0], taille: [10, 15], trajectoire: 'bezier', courbure: 0.1, couleur: 'base', courbeAlpha: [0.3, 1, 1], lumiere: true }; }), o);
    tl.a(0, 'son', { son: 'swooshInv' }); tl.a(300, 'camera', { gel: 45 }); em(tl, 320, C.haloBlanc(), c); em(tl, 320, C.anneau(1.2), c); em(tl, 320, C.etincelles(m), c, 12); tl.a(320, 'son', { son: 'pop', hauteur: 0.8 }); tl.a(320, 'camera', { secousse: 0.3 }); tl.a(320, 'haptique', { motif: 'moyen' }); return 900;
  });
  destr('dissolution', 'Dissolution lumineuse : l\'objet se change en points de lumière qui montent', function (nx, c, tl) {
    var s = prepSil(nx, c), co = fusion(c, s ? { couleur: 'silhouette' } : {});
    var l = M('disL', function () { return { nb: [12, 16], sprite: 'scintille', melange: 'add', forme: 'silhouette', vie: [1.0, 1.8], vitesse: [20, 80], cone: [-90, 80], taille: [7, 13], courbeTaille: [0.4, 1, 0.2], courbeAlpha: [0, 1, 1, 0], degrade: null, couleur: 'silhouette', gravite: -50, frein: 1.4, turbulence: { force: 70, freq: 0.01, vitesse: 0.4 }, scintille: true, lumiere: true }; });
    for (var i = 0; i < 5; i++) em(tl, i * 90, l, co); tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 120, force: 0.5, duree: 800, couleur: c.couleur }); tl.a(0, 'son', { son: 'cristal', degre: 3 }); tl.a(0, 'haptique', { motif: 'leger' }); return 1900;
  });
  destr('organique', 'Éclatement organique : pulpe, jus, graines et éclaboussure', function (nx, c, tl) {
    var m = mat(c.materiau || 'fruit'); prepSil(nx, c);
    em(tl, 0, C.haloBlanc(), c); em(tl, 0, C.pulpe(c.couleur), c); em(tl, 0, C.gouttes(c.couleur), c); em(tl, 10, C.fragments(m)[2], c, 6); em(tl, 0, M('orgS', function () { return { nb: 1, fixe: true, sprite: 'ecume', vie: [0.35, 0.45], vitesse: [0, 0], taille: [60, 60], courbeTaille: [0.3, 1.2], courbeAlpha: [0.9, 0.5, 0], couleur: 'base' }; }), c);
    tl.a(0, 'son', { son: 'fruit', hauteur: m.hauteur }); tl.a(0, 'camera', { secousse: 0.22 }); tl.a(0, 'haptique', { motif: 'moyen' }); return 1200;
  });
  destr('poussiere', 'Explosion de poussière : gros nuage qui s\'étale', function (nx, c, tl) {
    var m = mat(c.materiau || 'pierre'); for (var i = 0; i < 3; i++) em(tl, i * 50, C.poussiere(m), c, 8); em(tl, 0, M('pouG', function () { return { nb: [14, 20], sprite: 'grain', vie: [0.6, 1.1], vitesse: [120, 360], taille: [4, 8], gravite: 700, couleur: ['#B9AD9A', '#8B7E6E', '#D9CDB8'], collision: { sol: 'origine', decalage: 70, rebond: 0.2, friction: 0.5 } }; }), c);
    tl.a(0, 'son', { son: 'sable' }); tl.a(0, 'son', { son: 'pierre', volume: 0.5 }); tl.a(0, 'camera', { secousse: 0.2 }); tl.a(0, 'haptique', { motif: 'moyen' }); return 1200;
  });
  destr('liquide', 'Explosion liquide : jets, couronne et gouttes qui retombent', function (nx, c, tl) {
    var m = mat('eau'), cc = c.couleur;
    em(tl, 0, C.gouttes(cc), c, 22); em(tl, 40, C.gouttes(cc), c, 14); em(tl, 0, C.anneau(1.4), c); em(tl, 0, M('liqE', function () { return { nb: [8, 12], sprite: 'ecume', vie: [0.4, 0.7], vitesse: [120, 320], taille: [24, 40], courbeAlpha: [0.9, 0.6, 0], gravite: 500, couleur: '#FFFFFF' }; }), c); em(tl, 0, M('liqB', function () { return { nb: [6, 9], sprite: 'bulle', vie: [0.6, 1.2], vitesse: [40, 160], taille: [8, 18], gravite: -120, couleur: '#FFFFFF', courbeAlpha: [0.9, 0.8, 0] }; }), c);
    tl.a(0, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 200, couleur: cc, duree: 480 }); tl.a(0, 'son', { son: 'eau' }); tl.a(0, 'haptique', { motif: 'leger' }); return 1000;
  });
  destr('energetique', 'Explosion énergétique : arcs électriques, anneau et éclats d\'énergie', function (nx, c, tl) {
    var m = mat('energie'); em(tl, 0, C.haloBlanc(), c); em(tl, 0, C.anneau(1.8), c); em(tl, 0, C.etincelles(m), c, 26); em(tl, 0, C.eclats(), c, 12);
    for (var i = 0; i < 5; i++) { (function (k) { tl.a(k * 30, 'fn', { fn: function () { var a = alea() * TAU, d = 70 + alea() * 70; trait(nx, c.x, c.y, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, 16, '#BFE6FF', 5); } }); })(i); }
    tl.a(0, 'son', { son: 'energie' }); tl.a(0, 'son', { son: 'zap', delai: 40 }); tl.a(0, 'camera', { secousse: 0.4, aberration: 2 }); tl.a(0, 'lumiere', { flash: true, x: c.x, y: c.y, rayon: 220, force: 0.6, duree: 220, couleur: '#BFE6FF' }); tl.a(0, 'haptique', { motif: 'double' }); return 900;
  });
  destr('prismatique', 'Explosion prismatique : éclats de cristal et gerbe de rayons colorés', function (nx, c, tl) {
    var m = mat('cristal'); em(tl, 0, C.haloBlanc(), c); em(tl, 0, M('prisG', function () { return { nb: [16, 22], sprite: 'prisme', vie: [0.9, 1.6], vitesse: [200, 640], taille: [14, 24], gravite: 520, frein: 1.3, vitesseRotation: [-400, 400], courbeAlpha: [1, 1, 0], retourne: true, lumiere: true }; }), c);
    ['#FF8FA3', '#FFD27A', '#9BE8B0', '#7FD4F0', '#B58CFF'].forEach(function (cc, i) { em(tl, i * 20, C.rayons(2), fusion(c, { couleur: cc })); });
    em(tl, 0, C.etoiles(), c); em(tl, 0, C.anneau(1.8), c); tl.a(0, 'son', { son: 'cristal', degre: 4 }); tl.a(0, 'son', { son: 'glissando' }); tl.a(0, 'camera', { secousse: 0.3 }); tl.a(0, 'haptique', { motif: 'double' }); return 1200;
  });
  destr('multicouche', 'Explosion multicouche : noyau, anneau, fragments puis fumée, en quatre temps', function (nx, c, tl) {
    var m = mat(c.materiau || 'fruit'); prepSil(nx, c);
    em(tl, 0, C.haloBlanc(), c); em(tl, 0, C.rayons(6), c); tl.a(0, 'lumiere', { flash: true, x: c.x, y: c.y, rayon: 200, force: 0.7, duree: 200, couleur: '#FFFFFF' });
    em(tl, 60, C.anneau(2), c); em(tl, 60, C.etincelles(m), c, 24); tl.a(60, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 300, couleur: c.couleur });
    C.fragments(m).forEach(function (f, i) { em(tl, 120 + i * 16, f, fusion(c, c.silhouette ? { couleur: 'silhouette' } : {})); }); em(tl, 220, C.poussiere(m), c); em(tl, 260, C.fumee('#6B625B'), c, 4);
    tl.a(0, 'son', { son: 'boum' }); tl.a(60, 'son', { son: m.timbre }); tl.a(160, 'son', { son: m.timbre, hauteur: 1.3, volume: 0.5 }); tl.a(0, 'camera', { secousse: 0.6, zoom: 0.03 }); tl.a(0, 'haptique', { motif: 'gros' }); return 1600;
  });
  destr('fissuration', 'Fissuration progressive : des lignes de fracture s\'étendent puis l\'objet cède', function (nx, c, tl) {
    var m = mat(c.materiau || 'pierre'), N = 7, cr = M('fisC', function () { return { nb: 1, fixe: true, sprite: 'rayon', vie: [0.55, 0.7], vitesse: [0, 0], taille: [44, 58], courbeTaille: [0.1, 1, 1], courbeAlpha: [0, 1, 1, 0.9], couleur: '#FFF6D8', melange: 'add', lumiere: true, rotation: [0, 360] }; });
    for (var i = 0; i < N; i++) { em(tl, i * 70, cr, c); tl.a(i * 70, 'son', { son: 'tic', hauteur: 0.7 + i * 0.12, force: true }); if (i % 2) tl.a(i * 70, 'haptique', { motif: 'tic' }); tl.a(i * 70, 'camera', { secousse: 0.04 + i * 0.015 }); }
    var T = N * 70 + 40; em(tl, T, C.haloBlanc(), c); C.fragments(m).forEach(function (f, i2) { em(tl, T + i2 * 12, f, c); }); em(tl, T, C.poussiere(m), c); tl.a(T, 'son', { son: m.timbre }); tl.a(T, 'son', { son: 'boum', volume: 0.7 }); tl.a(T, 'camera', { secousse: 0.5, zoom: 0.02 }); tl.a(T, 'haptique', { motif: 'gros' }); return T + 1100;
  });
  destr('cascade', 'Destruction en cascade : les cases tombent comme des dominos, chacune plus aiguë', function (nx, c, tl) {
    var pts = c.points || [{ x: c.x - 120, y: c.y }, { x: c.x - 60, y: c.y }, { x: c.x, y: c.y }, { x: c.x + 60, y: c.y }, { x: c.x + 120, y: c.y }], m = mat(c.materiau || 'fruit');
    pts.forEach(function (p, i) { var o = fusion(c, { x: p.x, y: p.y, echelle: (c.echelle || 1) * (1 + i * 0.05) }); em(tl, i * 80, C.halo(), o); em(tl, i * 80, C.anneau(1), o); em(tl, i * 80, C.fragments(m)[0], o); em(tl, i * 80, C.etincelles(m), o, 8); tl.a(i * 80, 'son', { son: 'carillon', degre: i + 1, force: true }); tl.a(i * 80, 'son', { son: m.timbre, force: true, volume: 0.6 }); tl.a(i * 80, 'haptique', { motif: 'tic' }); if (i > 1) tl.a(i * 80, 'camera', { secousse: 0.08 }); });
    return pts.length * 80 + 900;
  });
  KwFXNext.prototype.detruire_ = null;
  KwFXNext.prototype.detruireObjet = function (type, o) { return this.effet('detruire:' + (type || 'radiale'), o); };
  KWN.TYPES_DESTRUCTION = ['radiale', 'directionnelle', 'onde', 'desintegration', 'fragmentation', 'vaporisation', 'implosion', 'dissolution', 'organique', 'poussiere', 'liquide', 'energetique', 'prismatique', 'multicouche', 'fissuration', 'cascade'];

  /* =========================================================================
   * 14. D — BONUS ET POUVOIRS SPÉCIAUX
   *     Chaque pouvoir a sa propre mise en scène ; chaque PAIRE de pouvoirs a une mise en scène inédite (voir fusionPouvoirs).
   * ======================================================================= */
  function cibleDe(c, defX, defY) { var t = c.cible || [defX, defY]; return { x: t[0], y: t[1] }; }
  function rafale(nx, tl, c, t, ang, long, cc) { // projectile : tête lumineuse + traînée + gerbe le long du trajet
    var cm = M('prjT' + (cc || ''), function () { return { nb: 1, fixe: true, sprite: 'comete', melange: 'add', vie: [0.3, 0.34], vitesse: [1700, 1700], taille: [70, 70], courbeAlpha: [1, 1, 0.8], couleur: cc || 'base', alignement: true, trainee: true, lumiere: true, etirement: 0.0009, etirementMax: 2.5 }; });
    em(tl, t, cm, fusion(c, { angle: ang }));
    em(tl, t, M('prjE' + (cc || ''), function () { return { nb: [22, 30], sprite: 'etincelle', melange: 'add', vie: [0.35, 0.7], vitesse: [60, 300], taille: [8, 14], etirement: 0.01, frein: 3, couleur: cc || 'base', etale: 0.28, cone: [0, 360], courbeAlpha: [1, 0.8, 0] }; }), fusion(c, { angle: ang, forme: 'ligne', longueur: long }));
  }
  function pw(nom, desc, fn) { def('pouvoir:' + nom, 'pouvoir', desc, fn); }
  pw('projectileH', 'Projectile horizontal : tête lumineuse qui traverse la ligne, souffle et poussière', function (nx, c, tl) {
    rafale(nx, tl, c, 0, c.sens === 'g' ? 180 : 0, nx.L, c.couleur); em(tl, 0, C.haloBlanc(), c); tl.a(0, 'son', { son: 'swoosh', hauteur: 1.3 }); tl.a(120, 'son', { son: 'energie' }); tl.a(0, 'camera', { coup: c.sens === 'g' ? 180 : 0, force: 6 }); tl.a(0, 'haptique', { motif: 'moyen' }); tl.a(200, 'camera', { secousse: 0.15 }); return 700;
  });
  pw('projectileV', 'Projectile vertical : colonne de lumière qui monte, nuage de poussière en bas', function (nx, c, tl) {
    rafale(nx, tl, c, 0, c.sens === 'b' ? 90 : -90, nx.H, c.couleur); em(tl, 0, C.haloBlanc(), c); tl.a(0, 'son', { son: 'swoosh', hauteur: 0.9 }); tl.a(120, 'son', { son: 'energie' }); tl.a(0, 'camera', { coup: c.sens === 'b' ? 90 : -90, force: 6 }); tl.a(0, 'haptique', { motif: 'moyen' }); return 700;
  });
  pw('projectileIntelligent', 'Projectile intelligent : choisit sa cible, s\'incline vers elle et prévient avant d\'arriver', function (nx, c, tl) {
    var cs = c.cibles || [{ x: c.x + 200, y: c.y - 60 }]; var best = cs[0], bd = 1e9; cs.forEach(function (p) { var d = Math.hypot(p.x - c.x, p.y - c.y) - (p.priorite || 0) * 200; if (d < bd) { bd = d; best = p; } });
    em(tl, 0, C.anneau(1), c); em(tl, 0, M('piMk', function () { return { nb: 1, fixe: true, sprite: 'anneau', melange: 'add', vie: [0.5, 0.55], vitesse: [0, 0], taille: [70, 70], courbeTaille: [1.6, 0.8], courbeAlpha: [0, 1, 0.5], couleur: '#FFE08A' }; }), fusion(c, { x: best.x, y: best.y }));
    em(tl, 120, M('piTete', function () { return { nb: 1, fixe: true, sprite: 'comete', melange: 'add', vie: [0.45, 0.5], vitesse: [0, 0], taille: [56, 56], trajectoire: 'bezier', courbure: 0.35, alignement: true, trainee: true, couleur: 'base', lumiere: true, courbeAlpha: [1, 1, 0.9] }; }), fusion(c, { cible: [best.x, best.y] }));
    var oc = fusion(c, { x: best.x, y: best.y }); em(tl, 590, C.haloBlanc(), oc); em(tl, 590, C.anneau(1.4), oc); em(tl, 590, C.etincelles(), oc); tl.a(0, 'son', { son: 'tic' }); tl.a(120, 'son', { son: 'swoosh' }); tl.a(590, 'son', { son: 'pop' }); tl.a(590, 'haptique', { motif: 'moyen' }); tl.a(590, 'camera', { secousse: 0.2 }); return 1100;
  });
  pw('tetechercheuse', 'Tête chercheuse : missile qui corrige sa route en continu, traînée de fumée, éclat à l\'impact', function (nx, c, tl) {
    var t = cibleDe(c, c.x + 220, c.y - 80);
    em(tl, 0, M('tcM', function () { return { nb: 1, fixe: true, sprite: 'comete', melange: 'add', vie: [1.2, 1.4], vitesse: [260, 260], cone: [-70, 140], taille: [46, 46], trajectoire: 'chercheuse', chercheuse: { vitesse: 760, braquage: 5 }, alignement: true, trainee: true, couleur: 'base', lumiere: true, courbeAlpha: [1, 1, 1] }; }), fusion(c, { cible: [t.x, t.y], angle: -60 }));
    em(tl, 0, M('tcF', function () { return { nb: 1, fixe: true, sprite: 'fumee', vie: [0.4, 0.5], vitesse: [0, 0], taille: [20, 20], courbeAlpha: [0.5, 0] }; }), c);
    var oc = fusion(c, { x: t.x, y: t.y }); em(tl, 750, C.haloBlanc(), oc); em(tl, 750, C.anneau(1.6), oc); em(tl, 750, C.etincelles(), oc); em(tl, 750, C.fumee('#7E746D'), oc, 3); tl.a(0, 'son', { son: 'swoosh', hauteur: 1.4 }); tl.a(750, 'son', { son: 'boum' }); tl.a(750, 'camera', { secousse: 0.35 }); tl.a(750, 'haptique', { motif: 'fort' }); return 1500;
  });
  function bombe(nx, c, tl, couches, retard, tic) {
    var n = tic || 3; for (var i = 0; i < n; i++) { var t = i * retard / n; em(tl, t, M('bbP', function () { return { nb: 1, fixe: true, sprite: 'anneau', melange: 'add', vie: [0.28, 0.3], vitesse: [0, 0], taille: [46, 46], courbeTaille: [0.6, 1.5], courbeAlpha: [1, 0.4, 0], couleur: '#FF8A5C' }; }), c); tl.a(t, 'son', { son: 'tic', hauteur: 1 + i * 0.15, force: true }); tl.a(t, 'haptique', { motif: 'tic' }); tl.a(t, 'lumiere', { x: c.x, y: c.y, rayon: 70, couleur: '#FF8A5C', force: 0.5, duree: 200 }); }
    return retard;
  }
  pw('bombeProximite', 'Bombe de proximité : veille en pulsant, de plus en plus vite, puis part dès qu\'un objet s\'approche', function (nx, c, tl) {
    var T = c.declenche || 700, t = 0, pas = 280; while (t < T - 80) { em(tl, t, M('bpP', function () { return { nb: 1, fixe: true, sprite: 'anneau', melange: 'add', vie: [0.3, 0.32], vitesse: [0, 0], taille: [40, 40], courbeTaille: [0.5, 1.6], courbeAlpha: [0.9, 0.4, 0], couleur: '#9FE8FF' }; }), c); tl.a(t, 'son', { son: 'tic', hauteur: 1.4, volume: 0.5, force: true }); t += pas; pas = Math.max(80, pas * 0.72); }
    em(tl, T, C.haloBlanc(), c); em(tl, T, C.anneau(2), c); em(tl, T, C.etincelles(mat('metal')), c); tl.a(T, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 300, couleur: '#9FE8FF' }); tl.a(T, 'son', { son: 'boum' }); tl.a(T, 'camera', { secousse: 0.5, zoom: 0.03 }); tl.a(T, 'haptique', { motif: 'gros' }); return T + 900;
  });
  pw('bombeRetardement', 'Bombe à retardement : compte à rebours en trois temps, mèche d\'étincelles, déflagration', function (nx, c, tl) {
    var R = c.delai || 900; bombe(nx, c, tl, null, R, 3); em(tl, 0, M('brM', function () { return { nb: [10, 14], sprite: 'etincelle', melange: 'add', vie: [0.2, 0.4], vitesse: [60, 200], taille: [8, 12], couleur: '#FFC46B', cone: [-90, 120], etale: 0.9, courbeAlpha: [1, 0.7, 0], frein: 2, gravite: 200 }; }), c);
    em(tl, R, C.haloBlanc(), c); em(tl, R, C.anneau(2.2), c); em(tl, R, C.etincelles(mat('feu')), c, 28); em(tl, R, C.fragments(mat('metal'))[0], c, 8); em(tl, R, C.fumee('#3A332F'), c, 5); tl.a(R, 'lumiere', { flash: true, x: c.x, y: c.y, rayon: 280, force: 0.8, duree: 300, couleur: '#FFD27A' }); tl.a(R, 'son', { son: 'boum' }); tl.a(R, 'camera', { secousse: 0.7, zoom: 0.04 }); tl.a(R, 'haptique', { motif: 'gros' }); return R + 1100;
  });
  pw('bombeMulticouche', 'Bombe multicouche : trois anneaux concentriques à retard croissant, chacun d\'une couleur', function (nx, c, tl) {
    ['#FFE08A', '#FF8A5C', '#B58CFF'].forEach(function (cc, i) { var o = fusion(c, { couleur: cc }); em(tl, i * 150, C.anneau(1.6 + i * 1.1), o); em(tl, i * 150, C.etincelles(), o, 14); tl.a(i * 150, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 200 + i * 130, couleur: cc }); tl.a(i * 150, 'son', { son: 'boum', hauteur: 1.3 - i * 0.2, force: true, volume: 0.8 }); tl.a(i * 150, 'camera', { secousse: 0.2 + i * 0.12 }); });
    em(tl, 0, C.haloBlanc(), c); tl.a(0, 'haptique', { motif: 'triple' }); return 1300;
  });
  pw('aspiration', 'Aspiration magnétique : les éléments sont attirés en spirale vers un point', function (nx, c, tl) {
    var o = fusion(c, { cible: [c.x, c.y] }); em(tl, 0, M('aspI', function () { return { nb: 34, fixe: true, sprite: 'doux', melange: 'add', forme: 'cercle', rayon: 160, vie: [0.55, 0.7], vitesse: [0, 0], taille: [8, 14], trajectoire: 'spirale', orbite: { vitesse: 6, expansion: -260 }, couleur: 'base', courbeAlpha: [0.2, 1, 1], lumiere: true }; }), c);
    tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 150, couleur: c.couleur, force: 0.5, duree: 700 }); tl.a(0, 'son', { son: 'swooshInv' }); tl.a(0, 'haptique', { motif: 'double' }); em(tl, 650, C.haloBlanc(), c); em(tl, 650, C.anneau(1), c); tl.a(650, 'son', { son: 'pop' }); return 1100;
  });
  pw('vortex', 'Vortex : disque de lumière en rotation et débris happés', function (nx, c, tl) {
    var A = { x: c.x, y: c.y, rayon: 240, force: 1500, type: 'vortex' }; tl.a(0, 'fn', { fn: function () { nx.attracteur(A); } }); tl.a(c.duree || 1400, 'fn', { fn: function () { nx.retirerAttracteur(A); } });
    for (var i = 0; i < 6; i++) em(tl, i * 150, M('vtx', function () { return { nb: [10, 14], sprite: 'scintille', melange: 'add', forme: 'anneau', rayon: 130, vie: [0.9, 1.3], vitesse: [30, 70], taille: [8, 14], courbeAlpha: [0, 1, 1, 0], couleur: 'base', lumiere: true, trajectoire: 'spirale', orbite: { vitesse: 5, expansion: -90 } }; }), c);
    em(tl, 0, C.anneau(2), c); tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 190, couleur: c.couleur, force: 0.5, duree: c.duree || 1400, battement: 1 }); tl.a(0, 'son', { son: 'onde' }); tl.a(0, 'haptique', { motif: 'double' }); tl.a(0, 'camera', { secousse: 0.15, duree: 1200 }); return (c.duree || 1400) + 500;
  });
  pw('tornade', 'Tornade : entonnoir de poussière et de feuilles qui avance en zigzag', function (nx, c, tl) {
    var N = 10, L = c.longueur || 260;
    for (var i = 0; i < N; i++) { var o = fusion(c, { x: c.x + (i / N) * L, y: c.y + Math.sin(i * 1.3) * 20 }); em(tl, i * 110, M('torP', function () { return { nb: [10, 14], sprite: 'poussiere', vie: [0.7, 1.1], vitesse: [20, 60], forme: 'ligne', longueur: 90, angleLigne: 90, taille: [24, 40], courbeTaille: [0.6, 1.4], courbeAlpha: [0.5, 0.5, 0], couleur: '#CDBFAE', trajectoire: 'spirale', orbite: { vitesse: 9, expansion: 15 }, gravite: -90, frein: 1 }; }), o); em(tl, i * 110, C.feuilles(), o, 3); }
    tl.a(0, 'son', { son: 'onde' }); tl.a(0, 'son', { son: 'swoosh', delai: 200 }); tl.a(0, 'camera', { secousse: 0.25, duree: 1000 }); tl.a(0, 'haptique', { motif: 'recompense' }); return N * 110 + 900;
  });
  pw('eclair', 'Éclair : coup du ciel à la case, flash, étincelles et tonnerre retardé', function (nx, c, tl) {
    var t = cibleDe(c, c.x, c.y);
    tl.a(0, 'lumiere', { flash: true, force: 0.35, duree: 140, couleur: '#E8F0FF' });
    [0, 55, 100].forEach(function (d, k) { tl.a(d, 'fn', { fn: function () { var x0 = t.x + (alea() - 0.5) * 80; var seg = 6, px = x0, py = -10; for (var s = 1; s <= seg; s++) { var qx = s === seg ? t.x : t.x + (x0 - t.x) * (1 - s / seg) + (alea() - 0.5) * 50, qy = -10 + (t.y + 10) * s / seg; trait(nx, px, py, qx, qy, 18, k % 2 ? '#FFFFFF' : '#BFD8FF', 5); px = qx; py = qy; } } }); });
    var o = fusion(c, { x: t.x, y: t.y }); em(tl, 0, C.haloBlanc(), o); em(tl, 0, C.etincelles(), o, 24); em(tl, 0, C.anneau(1.4), o); tl.a(0, 'lumiere', { flash: true, x: t.x, y: t.y, rayon: 220, force: 0.9, duree: 200, couleur: '#FFFFFF' }); tl.a(0, 'son', { son: 'zap' }); tl.a(0, 'son', { son: 'tonnerre', delai: 280 }); tl.a(0, 'camera', { secousse: 0.4, aberration: 2 }); tl.a(0, 'haptique', { motif: 'fort' }); return 1200;
  });
  pw('chaineElectrique', 'Chaîne électrique : un arc saute de case en case, chaque maillon éclaire la suivante', function (nx, c, tl) {
    var pts = c.points || [{ x: c.x, y: c.y }, { x: c.x + 90, y: c.y - 50 }, { x: c.x + 170, y: c.y + 30 }, { x: c.x + 260, y: c.y - 20 }];
    for (var i = 0; i < pts.length; i++) { var o = fusion(c, { x: pts[i].x, y: pts[i].y }); em(tl, i * 120, C.halo(), o); em(tl, i * 120, C.etincelles(), o, 10); tl.a(i * 120, 'son', { son: 'zap', hauteur: 1 + i * 0.12, force: true }); tl.a(i * 120, 'haptique', { motif: 'tic' }); tl.a(i * 120, 'lumiere', { x: pts[i].x, y: pts[i].y, rayon: 90, couleur: '#BFD8FF', force: 0.7, duree: 260 }); if (i) (function (a, b, t) { for (var r = 0; r < 3; r++) tl.a(t + r * 30, 'fn', { fn: function () { trait(nx, a.x, a.y, b.x, b.y, 16, r % 2 ? '#FFFFFF' : '#BFD8FF', 5); } }); })(pts[i - 1], pts[i], i * 120 - 30); }
    tl.a(0, 'camera', { secousse: 0.3 }); return pts.length * 120 + 500;
  });
  pw('rayonEnergetique', 'Rayon énergétique : faisceau continu avec noyau blanc, halo et gerbes d\'impact', function (nx, c, tl) {
    var t = cibleDe(c, c.x + 260, c.y), D = c.duree || 700, n = Math.round(D / 40);
    for (var i = 0; i < n; i++) tl.a(i * 40, 'fn', { fn: function () { trait(nx, c.x, c.y, t.x, t.y, 4, '#8EF0FF', 7); trait(nx, c.x, c.y, t.x, t.y, 1.5, '#FFFFFF', 5); } });
    em(tl, 0, C.haloBlanc(), c); for (var k = 0; k < n; k += 3) em(tl, k * 40, C.etincelles(mat('energie')), fusion(c, { x: t.x, y: t.y }), 5); tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 120, couleur: '#8EF0FF', force: 0.8, duree: D }); tl.a(0, 'lumiere', { x: t.x, y: t.y, rayon: 140, couleur: '#8EF0FF', force: 0.8, duree: D });
    tl.a(0, 'son', { son: 'energie' }); tl.a(D / 2, 'son', { son: 'zap' }); tl.a(0, 'camera', { secousse: 0.22, duree: D }); tl.a(0, 'haptique', { motif: 'recompense' }); return D + 400;
  });
  pw('ondeDestruction', 'Onde de destruction : grande vague plate qui balaie le plateau', function (nx, c, tl) {
    var W = nx.L, N = 14; for (var i = 0; i < N; i++) { var o = fusion(c, { x: (i / (N - 1)) * W, y: c.y }); em(tl, i * 35, M('odP', function () { return { nb: [5, 7], sprite: 'poussiere', vie: [0.5, 0.8], vitesse: [30, 140], cone: [-90, 100], taille: [26, 40], courbeAlpha: [0.55, 0.4, 0], couleur: '#E8DCC8', gravite: 60, frein: 2.4 }; }), o); em(tl, i * 35, C.etincelles(), o, 6); }
    tl.a(0, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: Math.max(W, 400), couleur: c.couleur, duree: 800 }); tl.a(0, 'son', { son: 'onde' }); tl.a(0, 'camera', { secousse: 0.6, zoom: 0.03 }); tl.a(0, 'haptique', { motif: 'gros' }); return N * 35 + 900;
  });
  pw('boulePrismatique', 'Boule prismatique : sphère de lumière irisée qui rebondit, change de teinte et explose', function (nx, c, tl) {
    var pts = c.points || [{ x: c.x, y: c.y }, { x: c.x + 100, y: c.y - 70 }, { x: c.x + 200, y: c.y + 10 }];
    var cols = ['#FF8FA3', '#FFD27A', '#9BE8B0', '#7FD4F0', '#B58CFF'];
    for (var i = 0; i < pts.length; i++) { var o = fusion(c, { x: pts[i].x, y: pts[i].y, couleur: cols[i % 5] }); em(tl, i * 220, C.halo(), o); em(tl, i * 220, C.anneau(1), o); em(tl, i * 220, M('bpPr', function () { return { nb: [6, 9], sprite: 'prisme', vie: [0.6, 1.0], vitesse: [120, 360], taille: [12, 20], gravite: 500, courbeAlpha: [1, 1, 0], vitesseRotation: [-400, 400], retourne: true, lumiere: true }; }), o); tl.a(i * 220, 'son', { son: 'cristal', degre: i * 2, force: true }); if (i) em(tl, i * 220 - 120, M('bpC', function () { return { nb: 1, fixe: true, sprite: 'comete', melange: 'add', vie: [0.18, 0.2], vitesse: [0, 0], taille: [44, 44], trajectoire: 'bezier', courbure: 0.5, alignement: true, couleur: 'base', trainee: true, lumiere: true, courbeAlpha: [1, 1, 0.8] }; }), fusion(o, { x: pts[i - 1].x, y: pts[i - 1].y, cible: [pts[i].x, pts[i].y] })); }
    var L = pts[pts.length - 1], T = pts.length * 220; em(tl, T, C.haloBlanc(), fusion(c, { x: L.x, y: L.y })); em(tl, T, C.rayons(8), fusion(c, { x: L.x, y: L.y, couleur: '#FFFFFF' })); em(tl, T, C.etoiles(), fusion(c, { x: L.x, y: L.y }), 16); tl.a(T, 'son', { son: 'glissando' }); tl.a(T, 'camera', { secousse: 0.4, aberration: 2 }); tl.a(T, 'haptique', { motif: 'recompense' }); return T + 1000;
  });
  pw('transformation', 'Transformation : l\'objet se couvre de lumière, change de couleur et réapparaît autrement', function (nx, c, tl) {
    var n = c.vers || '#F6AE2D'; em(tl, 0, M('trI', function () { return { nb: 18, fixe: true, sprite: 'scintille', melange: 'add', forme: 'cercle', rayon: 70, vie: [0.35, 0.4], vitesse: [0, 0], taille: [8, 12], trajectoire: 'spirale', orbite: { vitesse: 7, expansion: -150 }, couleur: 'base', courbeAlpha: [0.2, 1, 1], lumiere: true }; }), c);
    tl.a(380, 'lumiere', { flash: true, x: c.x, y: c.y, rayon: 160, force: 0.8, duree: 220, couleur: '#FFFFFF' }); var o = fusion(c, { couleur: n }); em(tl, 380, C.haloBlanc(), o); em(tl, 380, C.anneau(1.4), o); em(tl, 380, C.etoiles(), o, 8); em(tl, 380, C.lumineuses(), o, 8); tl.a(0, 'son', { son: 'swooshInv', hauteur: 1.3 }); tl.a(380, 'son', { son: 'glissando' }); tl.a(380, 'haptique', { motif: 'double' }); tl.a(380, 'fn', { fn: function () { if (c.surTransformation) c.surTransformation(); } }); return 1300;
  });
  pw('duplication', 'Duplication : un double se détache, deux anneaux jumeaux et un fil de lumière entre les deux', function (nx, c, tl) {
    var t = cibleDe(c, c.x + 90, c.y), o2 = fusion(c, { x: t.x, y: t.y });
    em(tl, 0, C.halo(), c); em(tl, 0, C.anneau(1.2), c); em(tl, 60, M('dupC', function () { return { nb: 1, fixe: true, sprite: 'comete', melange: 'add', vie: [0.3, 0.34], vitesse: [0, 0], taille: [48, 48], trajectoire: 'bezier', courbure: 0.3, alignement: true, couleur: 'base', trainee: true, courbeAlpha: [1, 1, 0.9], lumiere: true }; }), fusion(c, { cible: [t.x, t.y] }));
    em(tl, 380, C.halo(), o2); em(tl, 380, C.anneau(1.2), o2); em(tl, 380, C.etoiles(), o2, 6); tl.a(0, 'son', { son: 'note', degre: 2 }); tl.a(380, 'son', { son: 'note', degre: 4 }); tl.a(380, 'haptique', { motif: 'double' }); return 1000;
  });
  pw('teleportation', 'Téléportation : disparition en colonne de lumière, traînée, réapparition en gerbe', function (nx, c, tl) {
    var t = cibleDe(c, c.x + 180, c.y - 60), o2 = fusion(c, { x: t.x, y: t.y });
    em(tl, 0, C.rayons(1), fusion(c, { couleur: '#FFFFFF', angle: -90 })); em(tl, 0, M('tpI', function () { return { nb: 20, fixe: true, sprite: 'scintille', melange: 'add', forme: 'cercle', rayon: 40, vie: [0.28, 0.32], vitesse: [0, 0], taille: [8, 12], trajectoire: 'bezier', courbure: 0.1, couleur: 'base', courbeAlpha: [1, 0.8, 0.2], lumiere: true }; }), fusion(c, { cible: [c.x, c.y - 50] }));
    em(tl, 180, M('tpC', function () { return { nb: 1, fixe: true, sprite: 'comete', melange: 'add', vie: [0.2, 0.22], vitesse: [0, 0], taille: [56, 56], trajectoire: 'bezier', courbure: 0.4, alignement: true, couleur: 'base', trainee: true, courbeAlpha: [1, 1, 0.9], lumiere: true }; }), fusion(c, { cible: [t.x, t.y] }));
    em(tl, 400, C.haloBlanc(), o2); em(tl, 400, C.anneau(1.6), o2); em(tl, 400, C.etincelles(mat('energie')), o2, 18); tl.a(0, 'son', { son: 'swooshInv', hauteur: 1.5 }); tl.a(400, 'son', { son: 'swoosh', hauteur: 1.5 }); tl.a(400, 'son', { son: 'cristal', degre: 4 }); tl.a(400, 'haptique', { motif: 'double' }); tl.a(400, 'camera', { secousse: 0.15 }); return 1100;
  });

  /* --- fusion de deux pouvoirs : une mise en scène propre à chaque paire (21 paires) --- */
  var POUVOIRS = ['fuseeH', 'fuseeV', 'bombe', 'prisme', 'vortex', 'eclair'];
  function cleP(a, b) { var n = function (p) { return p === 'fuseeH' || p === 'fuseeV' ? 'fusee' : p; }; var x = n(a), y = n(b), t = [x, y].sort(); return t.join('+'); }
  var FUSIONS = {};
  function fu(cle, desc, fn) { FUSIONS[cle] = { desc: desc, fn: fn }; }
  fu('fusee+fusee', 'Croix de lumière (H+V) ou double balayage (même sens)', function (nx, c, tl, a, b) { var croix = a !== b; rafale(nx, tl, c, 0, 0, nx.L, c.couleur); rafale(nx, tl, c, 0, 180, nx.L, c.couleur); rafale(nx, tl, c, croix ? 0 : 60, croix ? -90 : 0, nx.H, '#FFE08A'); rafale(nx, tl, c, croix ? 0 : 60, croix ? 90 : 180, nx.H, '#FFE08A'); em(tl, 0, C.haloBlanc(), c); em(tl, 0, C.rayons(4), c); tl.a(0, 'son', { son: 'swoosh' }); tl.a(60, 'son', { son: 'energie' }); tl.a(120, 'son', { son: 'boum' }); tl.a(0, 'camera', { secousse: 0.5, zoom: 0.03 }); tl.a(0, 'haptique', { motif: 'gros' }); return 900; });
  fu('bombe+fusee', 'Missile explosif : la fusée emporte la bombe jusqu\'au bout de la ligne, où elle éclate en grand', function (nx, c, tl, a, b) { var v = a === 'fuseeV' || b === 'fuseeV'; rafale(nx, tl, c, 0, v ? -90 : 0, v ? nx.H : nx.L, '#FF8A5C'); var ex = v ? c.x : nx.L - 40, ey = v ? 40 : c.y, o = fusion(c, { x: ex, y: ey, rarete: 3 }); em(tl, 300, C.haloBlanc(), o); em(tl, 300, C.anneau(3), o); em(tl, 300, C.etincelles(mat('feu')), o, 40); em(tl, 300, C.fumee('#3A332F'), o, 6); tl.a(300, 'lumiere', { onde: true, x: ex, y: ey, rayon: 420, couleur: '#FFD27A' }); tl.a(0, 'son', { son: 'swoosh' }); tl.a(300, 'son', { son: 'gros' }); tl.a(300, 'camera', { secousse: 0.8, zoom: 0.05 }); tl.a(300, 'haptique', { motif: 'gros' }); return 1500; });
  fu('fusee+prisme', 'Faisceau arc-en-ciel : une barre de cinq couleurs balaye tout le plateau', function (nx, c, tl, a, b) { var v = a === 'fuseeV' || b === 'fuseeV'; ['#FF8FA3', '#FFD27A', '#9BE8B0', '#7FD4F0', '#B58CFF'].forEach(function (cc, i) { rafale(nx, tl, fusion(c, { x: c.x + (v ? (i - 2) * 22 : 0), y: c.y + (v ? 0 : (i - 2) * 22) }), i * 25, v ? -90 : 0, v ? nx.H : nx.L, cc); }); em(tl, 0, C.rayons(5), c); em(tl, 200, M('fpP', function () { return { nb: [20, 28], sprite: 'prisme', vie: [0.8, 1.4], vitesse: [140, 460], taille: [12, 20], gravite: 480, courbeAlpha: [1, 1, 0], vitesseRotation: [-400, 400], retourne: true, lumiere: true }; }), c); tl.a(0, 'son', { son: 'glissando' }); tl.a(0, 'son', { son: 'swoosh' }); tl.a(0, 'camera', { secousse: 0.4, aberration: 2.5 }); tl.a(0, 'haptique', { motif: 'recompense' }); return 1300; });
  fu('fusee+vortex', 'Tourbillon directionnel : un vortex roule le long de la ligne en happant tout sur son passage', function (nx, c, tl) { var N = 8; for (var i = 0; i < N; i++) { var o = fusion(c, { x: c.x + i * (nx.L / N), y: c.y }); (function (oo, t) { tl.a(t, 'fn', { fn: function () { var A = { x: oo.x, y: oo.y, rayon: 180, force: 1300, type: 'vortex' }; nx.attracteur(A); global.setTimeout(function () { nx.retirerAttracteur(A); }, 260); } }); })(o, i * 90); em(tl, i * 90, M('fvS', function () { return { nb: [8, 10], sprite: 'scintille', melange: 'add', forme: 'anneau', rayon: 80, vie: [0.5, 0.7], vitesse: [20, 50], taille: [8, 12], couleur: 'base', trajectoire: 'spirale', orbite: { vitesse: 8, expansion: -70 }, courbeAlpha: [0.3, 1, 0], lumiere: true }; }), o); } tl.a(0, 'son', { son: 'onde' }); tl.a(0, 'camera', { secousse: 0.35, duree: 900 }); tl.a(0, 'haptique', { motif: 'double' }); return N * 90 + 700; });
  fu('eclair+fusee', 'Foudre guidée : l\'éclair suit la ligne de la fusée en se ramifiant', function (nx, c, tl, a, b) { var v = a === 'fuseeV' || b === 'fuseeV', N = 10; for (var i = 0; i < N; i++) (function (k) { tl.a(k * 40, 'fn', { fn: function () { var x1 = v ? c.x : (k / N) * nx.L, y1 = v ? (k / N) * nx.H : c.y, x2 = v ? c.x : ((k + 1) / N) * nx.L, y2 = v ? ((k + 1) / N) * nx.H : c.y; trait(nx, x1, y1, x2, y2, 22, '#BFD8FF', 5); if (k % 3 === 0) trait(nx, x2, y2, x2 + (alea() - 0.5) * 120, y2 + (alea() - 0.5) * 120, 14, '#FFFFFF', 5); } }); })(i); tl.a(0, 'lumiere', { flash: true, force: 0.3, duree: 160, couleur: '#E8F0FF' }); tl.a(0, 'son', { son: 'zap' }); tl.a(300, 'son', { son: 'tonnerre' }); tl.a(0, 'camera', { secousse: 0.5, aberration: 2 }); tl.a(0, 'haptique', { motif: 'fort' }); return 1200; });
  fu('bombe+bombe', 'Méga bombe : deux noyaux se touchent, grande onde unique à trois anneaux', function (nx, c, tl) { em(tl, 0, C.halo(), fusion(c, { x: c.x - 40 })); em(tl, 0, C.halo(), fusion(c, { x: c.x + 40 })); [0, 1, 2].forEach(function (i) { em(tl, 260 + i * 110, C.anneau(2 + i * 1.3), fusion(c, { couleur: ['#FFE08A', '#FF8A5C', '#E8472A'][i] })); tl.a(260 + i * 110, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 260 + i * 160, couleur: ['#FFE08A', '#FF8A5C', '#E8472A'][i] }); }); em(tl, 260, C.etincelles(mat('feu')), c, 40); em(tl, 260, C.fragments(mat('pierre'))[0], c, 14); em(tl, 260, C.fumee('#3A332F'), c, 6); tl.a(0, 'son', { son: 'swooshInv' }); tl.a(260, 'son', { son: 'gros' }); tl.a(260, 'camera', { secousse: 0.9, zoom: 0.06, gel: 60 }); tl.a(260, 'haptique', { motif: 'gros' }); return 1700; });
  fu('bombe+prisme', 'Pluie prismatique : des bombes de cristal tombent en gerbe et éclatent une à une', function (nx, c, tl) { for (var i = 0; i < 7; i++) { var o = fusion(c, { x: c.x + (alea() - 0.5) * nx.L * 0.6, y: c.y + (alea() - 0.5) * nx.H * 0.4, couleur: choisir(['#FF8FA3', '#FFD27A', '#9BE8B0', '#7FD4F0', '#B58CFF']) }); em(tl, i * 110, C.haloBlanc(), o); em(tl, i * 110, C.anneau(1.4), o); em(tl, i * 110, M('bpr', function () { return { nb: [8, 10], sprite: 'prisme', vie: [0.6, 1.0], vitesse: [150, 420], taille: [12, 18], gravite: 600, courbeAlpha: [1, 1, 0], vitesseRotation: [-400, 400], retourne: true, lumiere: true }; }), o); tl.a(i * 110, 'son', { son: 'cristal', degre: i, force: true }); tl.a(i * 110, 'son', { son: 'pop', force: true }); tl.a(i * 110, 'haptique', { motif: 'tic' }); } tl.a(0, 'camera', { secousse: 0.35, duree: 900 }); return 7 * 110 + 900; });
  fu('bombe+vortex', 'Trou noir explosif : tout est avalé, un battement de silence, puis la bombe libère tout', function (nx, c, tl) { var A = { x: c.x, y: c.y, rayon: 320, force: 1700, type: 'vortex' }; tl.a(0, 'fn', { fn: function () { nx.attracteur(A); } }); tl.a(700, 'fn', { fn: function () { nx.retirerAttracteur(A); } }); em(tl, 0, M('bvA', function () { return { nb: 40, fixe: true, sprite: 'cendre', forme: 'cercle', rayon: 180, vie: [0.6, 0.7], vitesse: [0, 0], taille: [8, 12], trajectoire: 'spirale', orbite: { vitesse: 7, expansion: -280 }, couleur: '#2A2030', courbeAlpha: [0.2, 1, 1] }; }), c); tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 130, couleur: '#7A4DFF', force: 0.8, duree: 700, battement: 1 }); tl.a(0, 'son', { son: 'swooshInv' }); tl.a(640, 'camera', { gel: 80 }); em(tl, 720, C.haloBlanc(), c); em(tl, 720, C.anneau(3), c); em(tl, 720, C.etincelles(), c, 44); em(tl, 720, C.etoiles(), c); tl.a(720, 'lumiere', { flash: true, force: 0.6, duree: 320, couleur: '#E8DCFF' }); tl.a(720, 'son', { son: 'gros' }); tl.a(720, 'camera', { secousse: 0.9, zoom: 0.07, aberration: 3 }); tl.a(720, 'haptique', { motif: 'gros' }); return 1800; });
  fu('bombe+eclair', 'Orage explosif : cinq éclairs frappent, chacun allume une petite bombe', function (nx, c, tl) { for (var i = 0; i < 5; i++) { var t = { x: c.x + (i - 2) * 80 + (alea() - 0.5) * 30, y: c.y + (alea() - 0.5) * 80 }; (function (tt, k) { tl.a(k * 130, 'fn', { fn: function () { trait(nx, tt.x + (alea() - 0.5) * 60, -10, tt.x, tt.y, 20, '#E8F0FF', 5); } }); var o = fusion(c, { x: tt.x, y: tt.y }); em(tl, k * 130 + 30, C.haloBlanc(), o); em(tl, k * 130 + 30, C.anneau(1.4), o); em(tl, k * 130 + 30, C.etincelles(mat('feu')), o, 12); tl.a(k * 130, 'son', { son: 'zap', force: true }); tl.a(k * 130 + 40, 'son', { son: 'boum', force: true, volume: 0.6 }); tl.a(k * 130, 'camera', { secousse: 0.2 }); })(t, i); } tl.a(0, 'haptique', { motif: 'triple' }); return 5 * 130 + 800; });
  fu('prisme+prisme', 'Supernova prismatique : l\'écran entier s\'illumine en cinq couleurs, puis retombe en pluie de gemmes', function (nx, c, tl) { tl.a(0, 'lumiere', { flash: true, force: 0.5, duree: 420, couleur: '#FFFFFF' }); ['#FF8FA3', '#FFD27A', '#9BE8B0', '#7FD4F0', '#B58CFF'].forEach(function (cc, i) { tl.a(i * 70, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 300 + i * 120, couleur: cc, duree: 800 }); em(tl, i * 70, C.rayons(3), fusion(c, { couleur: cc })); }); em(tl, 100, M('sgem', function () { return { nb: 40, sprite: 'gemme', forme: 'ecranHaut', vie: [1.4, 2.2], vitesse: [60, 200], cone: [90, 40], taille: [12, 20], gravite: 400, courbeAlpha: [0, 1, 1, 0], vitesseRotation: [-200, 200], couleur: ['#FF8FA3', '#FFD27A', '#9BE8B0', '#7FD4F0', '#B58CFF'], lumiere: true, retourne: true }; }), c); em(tl, 0, C.haloBlanc(), c); em(tl, 0, C.etoiles(), c, 24); tl.a(0, 'son', { son: 'gros' }); tl.a(60, 'son', { son: 'glissando' }); tl.a(300, 'son', { son: 'fanfare' }); tl.a(0, 'camera', { secousse: 0.8, zoom: 0.06, aberration: 3.5, ralenti: 0.5, ms: 500 }); tl.a(0, 'haptique', { motif: 'gros' }); return 2300; });
  fu('prisme+vortex', 'Galaxie : une spirale d\'étoiles de cinq teintes tourne autour du point central', function (nx, c, tl) { ['#FF8FA3', '#FFD27A', '#9BE8B0', '#7FD4F0', '#B58CFF'].forEach(function (cc, i) { em(tl, i * 90, M('gal', function () { return { nb: 12, fixe: true, sprite: 'etoile', melange: 'add', forme: 'point', vie: [1.0, 1.3], vitesse: [0, 0], taille: [12, 18], trajectoire: 'spirale', orbite: { vitesse: 4.5, expansion: 120 }, couleur: 'base', courbeAlpha: [0, 1, 1, 0], lumiere: true, rotation: [0, 360] }; }), fusion(c, { couleur: cc })); }); em(tl, 0, C.halo(), c); tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 200, couleur: '#B58CFF', force: 0.6, duree: 1400, battement: 1 }); tl.a(0, 'son', { son: 'onde' }); tl.a(200, 'son', { son: 'glissando' }); tl.a(0, 'camera', { secousse: 0.2, duree: 1200 }); tl.a(0, 'haptique', { motif: 'recompense' }); return 2000; });
  fu('eclair+prisme', 'Arc prismatique : un éclair qui change de couleur à chaque maillon', function (nx, c, tl) { var cols = ['#FF8FA3', '#FFD27A', '#9BE8B0', '#7FD4F0', '#B58CFF'], x = c.x; for (var i = 0; i < 5; i++) (function (k) { var nxx = c.x + (k + 1) * 60, ny = c.y + (alea() - 0.5) * 90, px = c.x + k * 60, py = k ? c.y : c.y; tl.a(k * 90, 'fn', { fn: function () { trait(nx, px, py, nxx, ny, 18, cols[k], 5); } }); em(tl, k * 90, C.halo(), fusion(c, { x: nxx, y: ny, couleur: cols[k] })); em(tl, k * 90, C.etincelles(), fusion(c, { x: nxx, y: ny, couleur: cols[k] }), 8); tl.a(k * 90, 'son', { son: 'zap', hauteur: 1 + k * 0.15, force: true }); tl.a(k * 90, 'son', { son: 'cristal', degre: k, force: true }); })(i); tl.a(0, 'camera', { secousse: 0.35, aberration: 2.5 }); tl.a(0, 'haptique', { motif: 'triple' }); return 1300; });
  fu('vortex+vortex', 'Double spirale : deux vortex contre-rotatifs qui fusionnent en un seul', function (nx, c, tl) { var A = { x: c.x - 70, y: c.y, rayon: 220, force: 1400, type: 'vortex' }, B = { x: c.x + 70, y: c.y, rayon: 220, force: -1400, type: 'vortex' }; tl.a(0, 'fn', { fn: function () { nx.attracteur(A); nx.attracteur(B); } }); tl.a(700, 'fn', { fn: function () { A.x = B.x = c.x; B.force = 1400; } }); tl.a(1400, 'fn', { fn: function () { nx.retirerAttracteur(A); nx.retirerAttracteur(B); } }); [-1, 1].forEach(function (s) { em(tl, 0, M('dsp', function () { return { nb: 24, fixe: true, sprite: 'scintille', melange: 'add', forme: 'point', vie: [1.2, 1.4], vitesse: [0, 0], taille: [8, 12], trajectoire: 'spirale', orbite: { vitesse: 5, expansion: 70 }, couleur: 'base', courbeAlpha: [0, 1, 1, 0], lumiere: true }; }), fusion(c, { x: c.x + s * 70, couleur: s < 0 ? '#7FD4F0' : '#FF8A5C' })); }); tl.a(700, 'camera', { secousse: 0.4 }); em(tl, 700, C.haloBlanc(), c); em(tl, 700, C.anneau(2), c); tl.a(0, 'son', { son: 'onde' }); tl.a(700, 'son', { son: 'boum' }); tl.a(0, 'haptique', { motif: 'double' }); return 1900; });
  fu('eclair+vortex', 'Tornade électrique : le vortex crépite d\'arcs qui jaillissent de son bord', function (nx, c, tl) { var A = { x: c.x, y: c.y, rayon: 260, force: 1400, type: 'vortex' }; tl.a(0, 'fn', { fn: function () { nx.attracteur(A); } }); tl.a(1200, 'fn', { fn: function () { nx.retirerAttracteur(A); } }); for (var i = 0; i < 14; i++) tl.a(i * 85, 'fn', { fn: function () { var a = alea() * TAU, r = 60 + alea() * 50; trait(nx, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, c.x + Math.cos(a + 1.1) * (r + 60), c.y + Math.sin(a + 1.1) * (r + 60), 14, '#BFD8FF', 5); } }); em(tl, 0, M('tel', function () { return { nb: 24, fixe: true, sprite: 'cendre', forme: 'cercle', rayon: 120, vie: [1.0, 1.2], vitesse: [0, 0], taille: [8, 12], trajectoire: 'spirale', orbite: { vitesse: 7, expansion: 20 }, couleur: '#5A5470', courbeAlpha: [0, 1, 1, 0] }; }), c); tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 170, couleur: '#BFD8FF', force: 0.6, duree: 1200, battement: 1.4 }); tl.a(0, 'son', { son: 'onde' }); for (var k = 0; k < 4; k++) tl.a(k * 280, 'son', { son: 'zap', force: true }); tl.a(0, 'camera', { secousse: 0.4, duree: 1200, aberration: 1.5 }); tl.a(0, 'haptique', { motif: 'recompense' }); return 1800; });
  fu('eclair+eclair', 'Tempête : plusieurs éclairs simultanés, flash blanc et tonnerre en cascade', function (nx, c, tl) { for (var i = 0; i < 6; i++) (function (k) { var tx = (k + 0.5) / 6 * nx.L, ty = c.y + (alea() - 0.5) * 100; tl.a(k * 70, 'fn', { fn: function () { var px = tx + (alea() - 0.5) * 100, py = -10; for (var s = 1; s <= 6; s++) { var qx = s === 6 ? tx : tx + (px - tx) * (1 - s / 6) + (alea() - 0.5) * 40, qy = -10 + (ty + 10) * s / 6; trait(nx, px, py, qx, qy, 16, '#E8F0FF', 5); px = qx; py = qy; } } }); em(tl, k * 70, C.haloBlanc(), fusion(c, { x: tx, y: ty })); em(tl, k * 70, C.etincelles(), fusion(c, { x: tx, y: ty }), 10); tl.a(k * 70, 'son', { son: 'zap', hauteur: 0.9 + k * 0.08, force: true }); })(i); tl.a(0, 'lumiere', { flash: true, force: 0.45, duree: 260, couleur: '#E8F0FF' }); tl.a(300, 'lumiere', { flash: true, force: 0.3, duree: 200, couleur: '#E8F0FF' }); tl.a(250, 'son', { son: 'tonnerre' }); tl.a(0, 'camera', { secousse: 0.7, aberration: 3 }); tl.a(0, 'haptique', { motif: 'gros' }); return 1600; });
  def('fusionPouvoirs', 'pouvoir', 'Fusion de deux pouvoirs : une mise en scène propre à la paire', function (nx, c, tl) {
    var a = c.a || 'fuseeH', b = c.b || 'bombe', f = FUSIONS[cleP(a, b)]; if (!f) { f = FUSIONS['bombe+bombe']; }
    return f.fn(nx, c, tl, a, b);
  });
  KwFXNext.prototype.fusionPouvoirs = function (a, b, o) { return this.effet('fusionPouvoirs', fusion(o || {}, { a: a, b: b })); };
  def('superExplosion', 'pouvoir', 'Super explosion combinée : trois pouvoirs ou plus, en quatre temps', function (nx, c, tl) {
    tl.a(0, 'camera', { ralenti: 0.35, ms: 700 });
    em(tl, 0, M('seI', function () { return { nb: 50, fixe: true, sprite: 'scintille', melange: 'add', forme: 'anneau', rayon: 250, vie: [0.5, 0.6], vitesse: [0, 0], taille: [10, 16], trajectoire: 'bezier', courbure: 0.15, couleur: ['#FFE08A', '#8EF0FF', '#FF8FA3', '#FFFFFF'], courbeAlpha: [0.2, 1, 1], lumiere: true }; }), fusion(c, { cible: [c.x, c.y] }));
    tl.a(0, 'son', { son: 'swooshInv' }); tl.a(560, 'camera', { gel: 90 });
    tl.a(650, 'lumiere', { flash: true, force: 0.7, duree: 480, couleur: '#FFFFFF' }); em(tl, 650, C.haloBlanc(), c); em(tl, 650, C.rayons(12), c); [1.6, 2.6, 3.8].forEach(function (k, i) { em(tl, 650 + i * 90, C.anneau(k), fusion(c, { couleur: ['#FFE08A', '#FF8FA3', '#8EF0FF'][i] })); tl.a(650 + i * 90, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 360 + i * 180, couleur: ['#FFE08A', '#FF8FA3', '#8EF0FF'][i], duree: 800 }); });
    em(tl, 650, C.etincelles(mat('energie')), c, 50); em(tl, 650, C.fragments(mat('cristal'))[0], c, 24); em(tl, 700, C.etoiles(), c, 24); em(tl, 750, C.confettis(), c, 40); em(tl, 800, C.pieces(), c, 14); em(tl, 700, C.fumee('#8E9AA8'), c, 5);
    tl.a(650, 'son', { son: 'gros' }); tl.a(700, 'son', { son: 'glissando' }); tl.a(900, 'son', { son: 'fanfare' }); tl.a(650, 'camera', { secousse: 1, zoom: 0.08, aberration: 4 }); tl.a(650, 'haptique', { motif: 'gros' }); tl.a(900, 'haptique', { motif: 'recompense' });
    return 2800;
  });
  KWN.POUVOIRS = POUVOIRS; KWN.FUSIONS = Object.keys(FUSIONS);

  /* =========================================================================
   * 15. G — RÉCOMPENSES ET PROGRESSION : mouvement, particules et son tombent sur le même battement
   * ======================================================================= */
  function rw(nom, desc, fn) { def('recompense:' + nom, 'recompense', desc, fn); }
  var OR = '#F2C14E';
  rw('finNiveau', 'Fin de niveau : balayage de lumière, bannière de confettis, trois notes montantes', function (nx, c, tl) {
    tl.a(0, 'lumiere', { flash: true, force: 0.3, duree: 300, couleur: '#FFF1A8' }); em(tl, 0, C.haloBlanc(), c); em(tl, 0, C.rayons(8), fusion(c, { couleur: '#FFE08A' })); em(tl, 60, C.confettis(), fusion(c, { y: c.y + 60 }), 34); em(tl, 220, C.confettis(), fusion(c, { y: c.y + 60 }), 22); em(tl, 100, C.etoiles(), c, 14);
    [0, 2, 4].forEach(function (d, i) { tl.a(i * 160, 'son', { son: 'carillon', degre: d, force: true }); tl.a(i * 160, 'haptique', { motif: 'tic' }); }); tl.a(480, 'son', { son: 'fanfare' }); tl.a(0, 'camera', { zoom: 0.03, secousse: 0.2 }); tl.a(480, 'haptique', { motif: 'recompense' }); return 2000;
  });
  rw('victoire', 'Victoire : explosion dorée, pluie de pièces et pétales de flamboyant', function (nx, c, tl) {
    tl.a(0, 'lumiere', { flash: true, force: 0.45, duree: 360, couleur: '#FFE9A8' }); em(tl, 0, C.haloBlanc(), c); em(tl, 0, C.anneau(3), fusion(c, { couleur: OR })); em(tl, 0, C.etincelles(), fusion(c, { couleur: OR }), 34);
    em(tl, 80, C.pieces(), c, 18); em(tl, 200, C.pieces(), c, 14); em(tl, 160, C.petales('flamboyant'), fusion(c, { forme: 'ecranHaut' }), 18); em(tl, 160, C.confettis(), c, 26);
    tl.a(0, 'son', { son: 'fanfare' }); tl.a(60, 'son', { son: 'glissando' }); for (var i = 0; i < 6; i++) tl.a(100 + i * 70, 'son', { son: 'piece', hauteur: 1 + i * 0.05, force: true }); tl.a(0, 'camera', { secousse: 0.35, zoom: 0.05 }); tl.a(0, 'haptique', { motif: 'recompense' }); return 2600;
  });
  rw('record', 'Record : cercle d\'or qui se referme sur le chiffre, étoiles et trois cloches', function (nx, c, tl) {
    em(tl, 0, M('recR', function () { return { nb: 30, fixe: true, sprite: 'etoile', melange: 'add', forme: 'anneau', rayon: 150, vie: [0.5, 0.55], vitesse: [0, 0], taille: [12, 18], trajectoire: 'spirale', orbite: { vitesse: 5, expansion: -220 }, couleur: ['#FFE08A', '#FFFFFF'], courbeAlpha: [0.2, 1, 1], lumiere: true }; }), c);
    tl.a(520, 'lumiere', { flash: true, x: c.x, y: c.y, rayon: 260, force: 0.8, duree: 300, couleur: '#FFF1A8' }); em(tl, 520, C.haloBlanc(), c); em(tl, 520, C.anneau(2.4), fusion(c, { couleur: OR })); em(tl, 520, C.etoiles(), c, 18); em(tl, 520, C.confettis(), c, 24);
    tl.a(0, 'son', { son: 'swooshInv' }); [0, 150, 300].forEach(function (d, i) { tl.a(520 + d, 'son', { son: 'cloche', hauteur: 1 + i * 0.12, force: true }); }); tl.a(520, 'camera', { secousse: 0.3, zoom: 0.04 }); tl.a(520, 'haptique', { motif: 'recompense' }); return 2000;
  });
  rw('coffre', 'Coffre au trésor : secousse d\'anticipation, couvercle qui saute, colonne de lumière et pièces', function (nx, c, tl) {
    for (var i = 0; i < 4; i++) { tl.a(i * 90, 'camera', { secousse: 0.12 + i * 0.05, duree: 120 }); tl.a(i * 90, 'son', { son: 'bois', hauteur: 0.8 + i * 0.08, force: true }); tl.a(i * 90, 'haptique', { motif: 'tic' }); }
    var T = 440; tl.a(T, 'son', { son: 'coffre' }); tl.a(T, 'lumiere', { flash: true, x: c.x, y: c.y, rayon: 300, force: 0.8, duree: 420, couleur: '#FFE9A8' }); em(tl, T, C.haloBlanc(), c); em(tl, T, C.rayons(10), fusion(c, { couleur: '#FFE08A' })); em(tl, T, M('cofC', function () { return { nb: 1, fixe: true, sprite: 'rayon', melange: 'add', vie: [0.9, 1.0], vitesse: [0, 0], taille: [320, 320], courbeTaille: [0.2, 1], courbeAlpha: [0, 1, 0.8, 0], couleur: '#FFE08A', rotation: [0, 0] }; }), c);
    em(tl, T + 40, C.pieces(), c, 22); em(tl, T + 160, C.etoiles(), c, 16); em(tl, T + 80, C.lumineuses(), fusion(c, { couleur: '#FFE08A' }), 14); for (var k = 0; k < 8; k++) tl.a(T + 60 + k * 60, 'son', { son: 'piece', hauteur: 1 + (k % 4) * 0.08, force: true }); tl.a(T, 'camera', { secousse: 0.4, zoom: 0.04 }); tl.a(T, 'haptique', { motif: 'recompense' }); return T + 1800;
  });
  rw('deblocage', 'Déblocage de contenu : cadenas de lumière qui s\'ouvre, anneau et éclats', function (nx, c, tl) {
    tl.a(0, 'son', { son: 'metal' }); tl.a(0, 'haptique', { motif: 'moyen' }); em(tl, 0, C.anneau(1.4), c); em(tl, 160, C.haloBlanc(), c); em(tl, 160, C.etincelles(mat('metal')), c); em(tl, 160, C.eclats(), c); tl.a(160, 'son', { son: 'cristal', degre: 4 }); tl.a(160, 'son', { son: 'glissando' }); tl.a(160, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 320, couleur: '#FFE08A' }); tl.a(160, 'camera', { secousse: 0.2, zoom: 0.02 }); return 1200;
  });
  rw('collectionComplete', 'Collection complétée : chaque pièce s\'allume l\'une après l\'autre, puis grand éclat', function (nx, c, tl) {
    var n = c.nb || 6; for (var i = 0; i < n; i++) { var o = fusion(c, { x: c.x + (i - (n - 1) / 2) * 64 }); em(tl, i * 150, C.halo(), o); em(tl, i * 150, C.etoiles(), o, 5); tl.a(i * 150, 'son', { son: 'carillon', degre: i, force: true }); tl.a(i * 150, 'haptique', { motif: 'tic' }); }
    var T = n * 150 + 100; tl.a(T, 'lumiere', { flash: true, force: 0.45, duree: 320, couleur: '#FFF1A8' }); em(tl, T, C.haloBlanc(), c); em(tl, T, C.rayons(10), fusion(c, { couleur: '#FFE08A' })); em(tl, T, C.confettis(), c, 30); em(tl, T, C.etoiles(), c, 18); tl.a(T, 'son', { son: 'fanfare' }); tl.a(T, 'camera', { secousse: 0.3, zoom: 0.04 }); tl.a(T, 'haptique', { motif: 'recompense' }); return T + 1600;
  });
  rw('pluieRecompenses', 'Pluie de récompenses : pièces, étoiles et gemmes tombent en trois vagues', function (nx, c, tl) {
    for (var i = 0; i < 3; i++) { em(tl, i * 320, M('prP', function () { return { nb: [10, 14], sprite: 'piece', forme: 'ecranHaut', vie: [1.2, 1.8], vitesse: [60, 220], cone: [90, 50], taille: [18, 26], gravite: 700, courbeAlpha: [0, 1, 1, 0.8, 0], vitesseRotation: [-200, 200], collision: { sol: 'bas', rebond: 0.5, friction: 0.7 }, retourne: true, vitesseRetourne: 10 }; }), c); em(tl, i * 320 + 80, M('prG', function () { return { nb: [5, 8], sprite: 'gemme', forme: 'ecranHaut', vie: [1.4, 2.0], vitesse: [60, 200], cone: [90, 50], taille: [14, 22], gravite: 500, courbeAlpha: [0, 1, 1, 0], couleur: ['#FF8FA3', '#7FD4F0', '#9BE8B0', '#B58CFF'], lumiere: true }; }), c); }
    for (var k = 0; k < 10; k++) tl.a(k * 110, 'son', { son: 'piece', hauteur: 0.9 + (k % 5) * 0.07, force: true }); tl.a(0, 'haptique', { motif: 'recompense' }); return 2400;
  });
  KwFXNext.prototype.collecter = function (de, vers, o) { // pièces qui volent d'un point à un autre ; chaque arrivée = son qui monte + retour tactile + rappel
    o = o || {}; var n = o.nb || 8, nx = this, tl = this.timeline('collecte'), P = M('colP', function () { return { nb: 1, fixe: true, sprite: 'piece', vie: [0.55, 0.7], vitesse: [0, 0], taille: [22, 26], trajectoire: 'bezier', courbure: 0.5, courbeAlpha: [1, 1, 1, 1], trainee: true, retourne: true, vitesseRetourne: 12 }; });
    var cb = o.surArrivee; for (var i = 0; i < n; i++) { (function (k) { tl.a(k * 70, 'particules', { couche: P, o: { x: de[0] + (alea() - 0.5) * 24, y: de[1] + (alea() - 0.5) * 24, cible: [vers[0], vers[1]] }, nb: 1 }); tl.a(k * 70 + 620, 'son', { son: 'piece', hauteur: 1 + k * 0.05, force: true }); tl.a(k * 70 + 620, 'haptique', { motif: 'tic' }); tl.a(k * 70 + 620, 'fn', { fn: function () { nx.particules.emettre(C.etoiles(), { x: vers[0], y: vers[1], couleur: OR }, 3); if (cb) cb(k + 1, n); } }); })(i); }
    tl.duree(n * 70 + 800); return tl.jouer();
  };
  KwFXNext.prototype.jauge = function (el, de, vers, o) { // remplit une jauge DOM (largeur en %) avec étincelles à la pointe, notes montantes, flash final
    o = o || {}; var nx = this, D = o.duree || 900, t0 = maintenant(), fin = false, last = -1; var ab = { fn: null };
    function pas() { if (nx.mort) return; var k = borne((maintenant() - t0) / D, 0, 1), e = Ease.sortieCubique(k), v = mix(de, vers, e); el.style.width = (v * 100).toFixed(2) + '%'; var r = el.getBoundingClientRect(), cr = nx.conteneur.getBoundingClientRect(); var x = r.right - cr.left, y = r.top - cr.top + r.height / 2; if (((k * 12) | 0) !== last) { last = (k * 12) | 0; nx.particules.emettre(C.etincelles(), { x: x, y: y, couleur: o.couleur || OR }, 3); nx.sons.joue('note', { degre: last % 8, force: true, volume: 0.5 }); } if (k < 1) global.requestAnimationFrame(pas); else { nx.flash({ x: x, y: y, rayon: 120, force: 0.5, duree: 240, couleur: '#FFF1A8' }); nx.sons.joue('carillon', { degre: 6, force: true }); nx.haptique.pulse('double'); nx.particules.emettre(C.etoiles(), { x: x, y: y, couleur: OR }, 8); if (o.fin) o.fin(); } }
    global.requestAnimationFrame(pas);
  };
  rw('montee', 'Montée de niveau : colonne de lumière, chiffre qui bondit, anneaux et pluie d\'étoiles', function (nx, c, tl) {
    em(tl, 0, M('mnC', function () { return { nb: 1, fixe: true, sprite: 'rayon', melange: 'add', vie: [0.9, 1.0], vitesse: [0, 0], taille: [300, 300], courbeTaille: [0.2, 1], courbeAlpha: [0, 1, 0.8, 0], couleur: '#FFE08A' }; }), c); em(tl, 0, C.haloBlanc(), c); [0, 140, 280].forEach(function (d, i) { em(tl, d, C.anneau(1.4 + i * 0.8), fusion(c, { couleur: OR })); tl.a(d, 'son', { son: 'carillon', degre: i * 2 + 1, force: true }); }); em(tl, 100, C.etoiles(), c, 20); em(tl, 200, M('mnE', function () { return { nb: [16, 22], sprite: 'etoile', melange: 'add', forme: 'ecranHaut', vie: [1.4, 2.0], vitesse: [30, 120], cone: [90, 40], taille: [10, 18], gravite: 120, courbeAlpha: [0, 1, 1, 0], couleur: ['#FFE08A', '#FFFFFF'], lumiere: true }; }), c); tl.a(0, 'son', { son: 'fanfare' }); tl.a(0, 'camera', { zoom: 0.05, secousse: 0.3 }); tl.a(0, 'haptique', { motif: 'recompense' }); return 2000;
  });
  rw('quotidienne', 'Récompense quotidienne : un calendrier qui s\'ouvre sur un cadeau, ruban de pétales de frangipanier', function (nx, c, tl) {
    tl.a(0, 'son', { son: 'tissu' }); em(tl, 120, C.haloBlanc(), c); em(tl, 120, C.petales('frangipanier', { lent: true }), c, 14); em(tl, 120, C.etoiles(), c, 10); em(tl, 160, C.pieces(), c, 8); tl.a(120, 'son', { son: 'carillon', degre: 2 }); tl.a(260, 'son', { son: 'carillon', degre: 4 }); tl.a(120, 'haptique', { motif: 'double' }); tl.a(120, 'lumiere', { x: c.x, y: c.y, rayon: 200, couleur: '#FFE9A8', force: 0.7, duree: 700 }); return 2200;
  });
  rw('serie', 'Série de victoires : flammes qui s\'ajoutent une à une, chaque jour plus haute', function (nx, c, tl) {
    var n = Math.min(7, c.jours || 3); for (var i = 0; i < n; i++) { var o = fusion(c, { x: c.x + (i - (n - 1) / 2) * 48, echelle: 1 + i * 0.08 }); em(tl, i * 140, M('serF', function () { return { nb: [10, 14], sprite: 'flamme', melange: 'add', vie: [0.5, 0.8], vitesse: [30, 100], cone: [-90, 40], taille: [24, 36], courbeTaille: [0.4, 1, 0.3], courbeAlpha: [0, 1, 0.8, 0], degrade: ['#FFF1A8', '#FFB000', '#FF5A00', '#7A1600'], gravite: -80, lumiere: true }; }), o); tl.a(i * 140, 'son', { son: 'feu', volume: 0.5, force: true }); tl.a(i * 140, 'son', { son: 'note', degre: i, force: true }); tl.a(i * 140, 'lumiere', { x: o.x, y: o.y, rayon: 90, couleur: '#FF8A3C', force: 0.5, duree: 500 }); tl.a(i * 140, 'haptique', { motif: 'tic' }); }
    tl.a(n * 140, 'camera', { secousse: 0.15 }); return n * 140 + 800;
  });
  rw('objetRare', 'Objet rare : halo bleu-violet, cristaux qui orbitent, tintement clair', function (nx, c, tl) {
    em(tl, 0, C.halo(), fusion(c, { couleur: '#8EA8FF' })); em(tl, 0, C.anneau(1.8), fusion(c, { couleur: '#8EA8FF' })); em(tl, 0, M('orR', function () { return { nb: 12, fixe: true, sprite: 'prisme', forme: 'point', vie: [1.0, 1.2], vitesse: [0, 0], taille: [10, 14], trajectoire: 'spirale', orbite: { vitesse: 4, expansion: 35 }, courbeAlpha: [0, 1, 1, 0], lumiere: true, retourne: true }; }), c); em(tl, 200, C.etoiles(), fusion(c, { couleur: '#C9D4FF' }), 10); tl.a(0, 'son', { son: 'cristal', degre: 3 }); tl.a(160, 'son', { son: 'cristal', degre: 5 }); tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 170, couleur: '#8EA8FF', force: 0.6, duree: 1000 }); tl.a(0, 'haptique', { motif: 'double' }); return 1600;
  });
  rw('objetLegendaire', 'Objet légendaire : le monde se fige, rais d\'or, couronne de flammes lentes, explosion d\'étoiles et fanfare', function (nx, c, tl) {
    tl.a(0, 'camera', { ralenti: 0.3, ms: 900 }); tl.a(0, 'lumiere', { flash: true, force: 0.2, duree: 600, couleur: '#FFD27A' }); em(tl, 0, M('olR', function () { return { nb: 1, fixe: true, sprite: 'rayon', melange: 'add', vie: [1.4, 1.6], vitesse: [0, 0], taille: [380, 380], courbeTaille: [0.3, 1.1], courbeAlpha: [0, 1, 1, 0], couleur: '#FFD27A', rotation: [0, 0] }; }), c); em(tl, 0, C.rayons(14), fusion(c, { couleur: '#FFE08A' }));
    em(tl, 0, M('olC', function () { return { nb: 20, fixe: true, sprite: 'flamme', melange: 'add', forme: 'anneau', rayon: 60, vie: [1.2, 1.6], vitesse: [20, 60], taille: [26, 38], courbeAlpha: [0, 1, 1, 0], degrade: ['#FFF1A8', '#FFC24A', '#FF7A1A', '#7A1600'], gravite: -90, lumiere: true }; }), c);
    em(tl, 700, C.haloBlanc(), c); em(tl, 700, C.anneau(3.4), fusion(c, { couleur: '#FFE08A' })); em(tl, 700, C.etoiles(), c, 28); em(tl, 700, C.confettis(), c, 30); em(tl, 700, C.petales('flamboyant'), c, 12); em(tl, 700, C.etincelles(), c, 40);
    tl.a(0, 'son', { son: 'swooshInv' }); tl.a(600, 'son', { son: 'gros' }); tl.a(700, 'son', { son: 'fanfare' }); tl.a(700, 'son', { son: 'glissando' }); tl.a(700, 'camera', { secousse: 0.7, zoom: 0.07, aberration: 3 }); tl.a(700, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 520, couleur: '#FFE08A', duree: 800 }); tl.a(700, 'haptique', { motif: 'gros' }); return 3200;
  });
  rw('celebration', 'Écran de célébration : enchaîne finNiveau, pluie de récompenses et jauge', function (nx, c, tl) {
    em(tl, 0, C.haloBlanc(), c); em(tl, 0, C.rayons(10), fusion(c, { couleur: '#FFE08A' })); em(tl, 0, C.confettis(), fusion(c, { y: c.y + 80 }), 40); em(tl, 300, C.confettis(), fusion(c, { x: nx.L * 0.15, y: nx.H }), 24); em(tl, 300, C.confettis(), fusion(c, { x: nx.L * 0.85, y: nx.H }), 24); em(tl, 500, C.petales('flamboyant', { lent: true }), fusion(c, { forme: 'ecranHaut' }), 12); em(tl, 500, C.petales('frangipanier', { lent: true }), fusion(c, { forme: 'ecranHaut' }), 12);
    tl.a(0, 'son', { son: 'fanfare' }); tl.a(0, 'son', { son: 'glissando', delai: 100 }); tl.a(300, 'son', { son: 'boum', volume: 0.6 }); tl.a(0, 'camera', { zoom: 0.04, secousse: 0.3 }); tl.a(0, 'haptique', { motif: 'recompense' }); return 3000;
  });
  KWN.RECOMPENSES = ['finNiveau', 'victoire', 'record', 'coffre', 'deblocage', 'collectionComplete', 'pluieRecompenses', 'montee', 'quotidienne', 'serie', 'objetRare', 'objetLegendaire', 'celebration'];

  /* =========================================================================
   * 16. A — INTERACTIONS ET DÉPLACEMENTS : ressorts, squash & stretch, masse, inertie
   *     Un « corps » pilote la transformation CSS d'un élément (translate/rotate/scale, composités GPU) sur l'horloge unique.
   *     L'élément reste à sa place dans la mise en page : le corps ne gère que le décalage.
   * ======================================================================= */
  function Corps(nx, el, o) {
    this.nx = nx; this.el = el; this.m = mat(o.materiau || 'fruit'); this.masse = o.masse || this.m.masse; this.k = 240 / Math.max(0.5, this.masse) * this.m.ressort; this.c = 2 * Math.sqrt(this.k) * 0.42;
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.tx = 0; this.ty = 0; this.rot = 0; this.vr = 0; this.trot = 0; this.sx = 1; this.sy = 1; this.vsx = 0; this.vsy = 0; this.tsx = 1; this.tsy = 1;
    this.grav = 0; this.sol = 0; this.rebond = this.m.rebond; this.fin = []; this.osc = null; this.tourne = 0; this.trainee = null; this.actif = true; this.libre = false; this.base = el.style.transform || ''; this.sonImpact = true; this.dernierImpact = 0;
  }
  KwFXNext.prototype.corps = function (el, o) {
    if (typeof el === 'string') el = doc.querySelector(el); if (!el) return null; this._corps = this._corps || []; this._mapC = this._mapC || (global.WeakMap ? new WeakMap() : null);
    var c = this._mapC && this._mapC.get(el); if (c) { if (o && o.materiau) { c.m = mat(o.materiau); c.masse = o.masse || c.m.masse; c.k = 240 / Math.max(0.5, c.masse) * c.m.ressort; c.c = 2 * Math.sqrt(c.k) * 0.42; c.rebond = c.m.rebond; } return c; }
    c = new Corps(this, el, o || {}); el.style.willChange = 'transform'; el.style.transformOrigin = el.style.transformOrigin || '50% 50%'; this._corps.push(c); if (this._mapC) this._mapC.set(el, c); this._reveiller(); return c;
  };
  KwFXNext.prototype.centre = function (el) { var r = el.getBoundingClientRect(), b = this.plein ? { left: 0, top: 0 } : this.conteneur.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; };
  KwFXNext.prototype._corpsAvance = function (dt) {
    var L = this._corps; if (!L) return; dt = Math.min(dt, 1 / 30); var n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (var i = L.length - 1; i >= 0; i--) {
      var b = L[i]; if (!b.actif) continue; if (!b.el.isConnected) { L.splice(i, 1); if (this._mapC) this._mapC.delete(b.el); continue; }
      for (var s = 0; s < n; s++) {
        if (b.grav) { // chute libre avec sol : accélération naturelle, rebond selon la matière
          b.vy += b.grav * h; b.y += b.vy * h; b.x += b.vx * h;
          if (b.y >= b.sol && b.vy > 0) { var vi = b.vy; b.y = b.sol; this._impact(b, vi); if (b.rebond > 0.02 && vi > 160) { b.vy = -vi * b.rebond; b.vx *= 0.7; } else { b.vy = 0; b.grav = 0; b.vx = 0; this._fini(b, 'chute'); } }
        } else {
          var ax = -b.k * (b.x - b.tx) - b.c * b.vx, ay = -b.k * (b.y - b.ty) - b.c * b.vy; b.vx += ax * h; b.vy += ay * h; b.x += b.vx * h; b.y += b.vy * h;
          if (b.libre) { b.vx *= 0.995; b.vy *= 0.995; }
        }
        var kr = b.k * 0.8; b.vr += (-kr * (b.rot - b.trot) - b.c * 0.8 * b.vr) * h; b.rot += b.vr * h; if (b.tourne) { b.rot += b.tourne * h; }
        var ks = 420 * b.m.ressort / Math.max(0.6, b.masse * 0.8), cs = 2 * Math.sqrt(ks) * 0.36; b.vsx += (-ks * (b.sx - b.tsx) - cs * b.vsx) * h; b.vsy += (-ks * (b.sy - b.tsy) - cs * b.vsy) * h; b.sx += b.vsx * h; b.sy += b.vsy * h;
      }
      if (b.osc) { var o = b.osc, tt = (maintenant() - o.t0) / 1000; b.x += Math.sin(tt * o.f * TAU) * o.a * dt * o.f * 2; b.rot += Math.sin(tt * o.f * TAU) * o.r * dt; }
      // squash & stretch d'après la vitesse : l'objet s'étire dans le sens du mouvement et s'aplatit en travers (volume conservé)
      var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy), st = b.m.squash * Math.min(1, sp / 1400) * 1.4, ang = Math.atan2(b.vy, b.vx);
      var ex = 1 + st * Math.abs(Math.cos(ang)) - st * 0.6 * Math.abs(Math.sin(ang)), ey = 1 + st * Math.abs(Math.sin(ang)) - st * 0.6 * Math.abs(Math.cos(ang));
      b.el.style.transform = b.base + ' translate3d(' + b.x.toFixed(2) + 'px,' + b.y.toFixed(2) + 'px,0) rotate(' + b.rot.toFixed(4) + 'rad) scale(' + (b.sx * ex).toFixed(4) + ',' + (b.sy * ey).toFixed(4) + ')';
      if (b.trainee && (b.tr = (b.tr || 0) + dt) > 0.02 && sp > 120) { b.tr = 0; var c = this.centre(b.el); this.particules.emettre(C.lumineuses(), { x: c[0], y: c[1], couleur: b.trainee, taille: 0.6 }, 1); }
      var calme = Math.abs(b.x - b.tx) < 0.15 && Math.abs(b.y - b.ty) < 0.15 && Math.abs(b.vx) + Math.abs(b.vy) < 1.5 && Math.abs(b.sx - b.tsx) < 0.003 && Math.abs(b.sy - b.tsy) < 0.003 && Math.abs(b.rot - b.trot) < 0.002 && Math.abs(b.vr) < 0.02 && !b.grav && !b.osc && !b.tourne && !b.pulse;
      if (calme) { b.x = b.tx; b.y = b.ty; b.sx = b.tsx; b.sy = b.tsy; b.rot = b.trot; b.vx = b.vy = b.vsx = b.vsy = b.vr = 0; b.el.style.transform = b.tx || b.ty || b.tsx !== 1 || b.tsy !== 1 || b.trot ? b.base + ' translate3d(' + b.tx + 'px,' + b.ty + 'px,0) rotate(' + b.trot + 'rad) scale(' + b.tsx + ',' + b.tsy + ')' : b.base; b.actif = false; this._fini(b, 'repos'); }
    }
  };
  KwFXNext.prototype._fini = function (b, quoi) { var f = b.fin; if (!f.length) return; b.fin = []; for (var i = 0; i < f.length; i++) try { f[i](quoi); } catch (e) {} };
  KwFXNext.prototype._impact = function (b, v) {
    var now = maintenant(); if (now - b.dernierImpact < 60) return; b.dernierImpact = now; var k = borne(v / 1100, 0, 1), m = b.m, c = this.centre(b.el);
    b.vsy -= 5.5 * k * (1 + m.squash * 3) / b.masse * 0.8; b.vsx += 3.2 * k * (1 + m.squash * 3) / b.masse * 0.8;
    if (b.sonImpact) { this.sons.joue(m.timbre, { hauteur: m.hauteur * (1.2 - 0.3 * k), force: true, volume: 0.5 + 0.5 * k }); if (k > 0.5) this.haptique.pulse(m.haptique, k); }
    var q = c[1] + (b.el.getBoundingClientRect().height / 2); var P = this.particules;
    if (m.poussiere && k > 0.15) P.emettre(C.poussiere(m), { x: c[0], y: q, echelle: 0.5 + k * 0.6, couleur: m.poussiereCoul }, Math.max(2, Math.round(5 * k)));
    if (k > 0.2) P.emettre(C.fragments(m)[0], { x: c[0], y: q - 4, echelle: 0.5 }, Math.max(1, Math.round(4 * k * m.fragNb)));
    if (k > 0.4) this.secousse({ force: m.secousse * k * 0.6, duree: 260 });
    this._reveiller();
  };
  function fixeCible(b, x, y) { b.tx = x; b.ty = y; b.actif = true; b.nx._reveiller(); }
  KwFXNext.prototype.presser = function (el, o) { // pression tactile : l'objet s'enfonce, plus ou moins selon la matière ; le retour est élastique
    var b = this.corps(el, o), m = b.m; b.tsx = 1 + m.squash * 0.7 + 0.04; b.tsy = 1 - m.squash * 0.9 - 0.06; b.actif = true; this.sons.joue('tic', { hauteur: 0.9 + m.hauteur * 0.2, volume: 0.5 }); this.haptique.pulse('tic', 0.4); this._reveiller();
    var self = this; return function relacher() { b.tsx = b.tsy = 1; b.vsx += 2.4 * m.squash * 3; b.vsy -= 2.4 * m.squash * 3; b.actif = true; self._reveiller(); };
  };
  KwFXNext.prototype.squashStretch = function (el, dirDeg, force, o) { var b = this.corps(el, o), a = (dirDeg || 0) * Math.PI / 180, f = (force == null ? 1 : force) * 5 * (0.5 + b.m.squash * 3); b.vsx += Math.abs(Math.cos(a)) * f - Math.abs(Math.sin(a)) * f * 0.6; b.vsy += Math.abs(Math.sin(a)) * f - Math.abs(Math.cos(a)) * f * 0.6; b.actif = true; this._reveiller(); return b; };
  KwFXNext.prototype.rebondElastique = function (el, o) { o = o || {}; var b = this.corps(el, o), h = o.hauteur || 40; b.y = 0; b.vy = -Math.sqrt(2 * 2200 * h); b.grav = 2200; b.sol = 0; b.rebond = o.rebond == null ? Math.max(b.m.rebond, 0.4) : o.rebond; b.actif = true; this._reveiller(); return b; };
  KwFXNext.prototype.anticipation = function (el, dirDeg, o) { // recule et se comprime avant de partir : le geste devient lisible
    o = o || {}; var b = this.corps(el, o), a = (dirDeg || 0) * Math.PI / 180, d = o.recul || 12, self = this; fixeCible(b, -Math.cos(a) * d, -Math.sin(a) * d); b.tsx = 1 + 0.05 * Math.abs(Math.sin(a)) - 0.12 * Math.abs(Math.cos(a)); b.tsy = 1 + 0.05 * Math.abs(Math.cos(a)) - 0.12 * Math.abs(Math.sin(a));
    global.setTimeout(function () { if (self.mort) return; b.tsx = b.tsy = 1; fixeCible(b, 0, 0); b.vx += Math.cos(a) * (o.elan || 900) / b.masse; b.vy += Math.sin(a) * (o.elan || 900) / b.masse; self.sons.joue('swoosh', { hauteur: 1.2, volume: 0.4 }); if (o.fin) o.fin(); }, o.duree || 130); return b;
  };
  KwFXNext.prototype.magnetique = function (el, o) { // l'élément se laisse attirer par le doigt / pointeur quand il est proche, puis revient
    o = o || {}; var b = this.corps(el, o), self = this, R = o.rayon || 90, F = o.force || 0.35; var ecoute = function (e) { var c = self.centre(el), r = self.conteneur.getBoundingClientRect(), px = (e.clientX - (self.plein ? 0 : r.left)), py = (e.clientY - (self.plein ? 0 : r.top)), dx = px - c[0] + b.x, dy = py - c[1] + b.y, d = Math.hypot(dx, dy); if (d < R) { fixeCible(b, dx * F * (1 - d / R) * 1.6, dy * F * (1 - d / R) * 1.6); } else fixeCible(b, 0, 0); };
    doc.addEventListener('pointermove', ecoute, { passive: true }); var q = function () { doc.removeEventListener('pointermove', ecoute); fixeCible(b, 0, 0); }; this._ressources.push({ parentNode: null }); return q;
  };
  KwFXNext.prototype.permuter = function (a, b, o) { // permutation fluide : les deux éléments s'échangent en arc, sans se traverser
    o = o || {}; var A = this.corps(a, o), B = this.corps(b, o), ca = this.centre(a), cb = this.centre(b), dx = cb[0] - ca[0], dy = cb[1] - ca[1], self = this; var fait = 0;
    var arc = o.arc == null ? 14 : o.arc; var nrm = [-dy, dx], ln = Math.hypot(nrm[0], nrm[1]) || 1; A.k = B.k = 320 / Math.max(0.6, A.masse); A.c = B.c = 2 * Math.sqrt(A.k) * 0.55;
    fixeCible(A, dx, dy); fixeCible(B, -dx, -dy); A.vx += nrm[0] / ln * arc * 22; A.vy += nrm[1] / ln * arc * 22; B.vx -= nrm[0] / ln * arc * 22; B.vy -= nrm[1] / ln * arc * 22; A.trainee = B.trainee = o.traine ? (o.couleur || '#FFFFFF') : null;
    this.sons.joue('swoosh', { hauteur: 1.1, volume: 0.45 }); var fin = function () { if (++fait < 2) return; A.trainee = B.trainee = null; self.sons.joue('tic', { hauteur: 1.2, force: true }); self.haptique.pulse('tic'); if (o.fin) o.fin(); };
    A.fin.push(fin); B.fin.push(fin); return { annulerEtReinitialiser: function () { self.reinitialiser(a); self.reinitialiser(b); } };
  };
  KwFXNext.prototype.permuterInvalide = function (a, b, o) { // l'échange est refusé : les deux avancent à mi-chemin puis reviennent avec un petit élan élastique et un « non » sonore
    o = o || {}; var A = this.corps(a, o), B = this.corps(b, o), ca = this.centre(a), cb = this.centre(b), dx = (cb[0] - ca[0]) * 0.42, dy = (cb[1] - ca[1]) * 0.42, self = this;
    A.k = B.k = 380; A.c = B.c = 2 * Math.sqrt(380) * 0.5; fixeCible(A, dx, dy); fixeCible(B, -dx, -dy);
    global.setTimeout(function () { if (self.mort) return; A.k = B.k = 300; A.c = B.c = 2 * Math.sqrt(300) * 0.22; fixeCible(A, 0, 0); fixeCible(B, 0, 0); A.vsx -= 3; B.vsx -= 3; self.sons.joue('refus', { force: true }); self.haptique.pulse('erreur'); self.secousse({ force: 0.14, duree: 220 }); A.rot = 0.05; B.rot = -0.05; if (o.fin) A.fin.push(o.fin); }, o.pause || 140); this.sons.joue('swoosh', { hauteur: 0.8, volume: 0.35 });
  };
  KwFXNext.prototype.chute = function (el, o) { // chute avec accélération naturelle, impact à l'atterrissage (poussière, écrasement, son, tremblement) selon la matière
    o = o || {}; var b = this.corps(el, o), h = o.hauteur || 220; b.y = -h; b.vy = 0; b.vx = 0; b.grav = o.gravite || 2400 * b.m.grav; b.sol = 0; b.rebond = o.rebond == null ? b.m.rebond : o.rebond; b.actif = true; b.sonImpact = true; b.rot = o.rotation || 0; b.vr = o.rotation ? 0 : 0; b.trot = 0; if (o.fin) b.fin.push(o.fin); this._reveiller(); return b;
  };
  KwFXNext.prototype.inertie = function (el, vx, vy, o) { var b = this.corps(el, o); b.libre = true; b.vx += vx; b.vy += vy; b.actif = true; this._reveiller(); return b; };
  KwFXNext.prototype.osciller = function (el, o) { o = o || {}; var b = this.corps(el, o); b.osc = { a: o.amplitude == null ? 4 : o.amplitude, f: o.frequence || 1.4, r: o.rotation || 0.2, t0: maintenant() }; b.actif = true; this._reveiller(); var self = this; return function () { b.osc = null; b.actif = true; self._reveiller(); }; };
  KwFXNext.prototype.tourner = function (el, vitesseDegS, o) { var b = this.corps(el, o); b.tourne = (vitesseDegS == null ? 90 : vitesseDegS) * Math.PI / 180; b.actif = true; this._reveiller(); var self = this; return function () { b.tourne = 0; b.trot = Math.round(b.rot / TAU) * TAU; b.actif = true; self._reveiller(); }; };
  KwFXNext.prototype.traineeMouvement = function (el, couleur, o) { var b = this.corps(el, o); b.trainee = couleur || '#FFFFFF'; b.actif = true; this._reveiller(); return function () { b.trainee = null; }; };
  KwFXNext.prototype.selection = function (el, o) { // sélection : léger soulèvement, anneau lumineux qui respire, retour doux à la désélection
    o = o || {}; var b = this.corps(el, o), self = this, m = b.m; b.tsx = b.tsy = 1.1; fixeCible(b, 0, -4); var c = this.centre(el); this.particules.emettre(C.anneau(0.8), { x: c[0], y: c[1], couleur: o.couleur || '#FFE08A' }, 1); this.sons.joue('tic', { hauteur: 1.5, force: true, volume: 0.5 }); this.haptique.pulse('tic'); var stop = this.osciller(el, { amplitude: 0, frequence: 1.6, rotation: 0.08 });
    return function () { stop(); b.tsx = b.tsy = 1; fixeCible(b, 0, 0); self._reveiller(); };
  };
  KwFXNext.prototype.pulsationAttente = function (els, o) { // invitation douce : une pulsation tous les N secondes, décalée entre éléments pour ne jamais « clignoter » ensemble
    o = o || {}; var self = this, list = Array.isArray(els) ? els : [els], T = o.periode || 2600, on = true, ids = [];
    list.forEach(function (e, i) { var f = function () { if (!on || self.mort) return; var b = self.corps(e, o); b.vsx += 1.1; b.vsy += 1.1; b.actif = true; self._reveiller(); ids.push(global.setTimeout(f, T + (i % 3) * 140)); }; ids.push(global.setTimeout(f, 400 + i * 220)); });
    return function () { on = false; ids.forEach(global.clearTimeout); };
  };
  KwFXNext.prototype.indice = function (els, o) { // indice visuel intelligent : n'apparaît qu'après une vraie hésitation, pointe la paire et n'insiste pas
    o = o || {}; var self = this, list = Array.isArray(els) ? els : [els], delai = o.apres || 5000, ok = true, rep = 0, id = 0;
    var montre = function () { if (!ok || self.mort || rep >= (o.max || 3)) return; rep++; list.forEach(function (e, i) { var b = self.corps(e, o); b.vsy += 2.2; b.vsx += 2.2; b.actif = true; var c = self.centre(e); self.particules.emettre(C.eclats(), { x: c[0], y: c[1], couleur: o.couleur || '#FFE08A', echelle: 0.6 }, 4); }); self.sons.joue('note', { degre: 4, force: true, volume: 0.4 }); self._reveiller(); id = global.setTimeout(montre, delai * (1 + rep * 0.8)); };
    id = global.setTimeout(montre, delai); var api = function reinitialiser() { global.clearTimeout(id); if (!ok) return; rep = 0; id = global.setTimeout(montre, delai); }; api.arreter = function () { ok = false; global.clearTimeout(id); }; return api;
  };
  KwFXNext.prototype.reinitialiser = function (el) { var b = this._mapC && this._mapC.get(el); if (!b) return; b.x = b.y = b.tx = b.ty = b.vx = b.vy = 0; b.sx = b.sy = b.tsx = b.tsy = 1; b.rot = b.trot = 0; b.grav = 0; b.osc = null; b.tourne = 0; b.trainee = null; b.actif = false; b.fin = []; el.style.transform = b.base; };
  KwFXNext.prototype.libererCorps = function (el) { this.reinitialiser(el); var i = this._corps ? this._corps.findIndex(function (c) { return c.el === el; }) : -1; if (i >= 0) this._corps.splice(i, 1); if (this._mapC) this._mapC.delete(el); el.style.willChange = ''; };

  /* =========================================================================
   * 17. SIGNATURES KWÉLAFÉ (La Réunion) — fleurs : vanille, frangipanier, flamboyant, jacaranda UNIQUEMENT (aucun hibiscus)
   * ======================================================================= */
  function sg(nom, desc, fn) { def(nom, 'signature', desc, fn); }
  var LAVE = ['#FFB43A', '#FF6A12', '#D4380C', '#7A1F10', '#2E1A16'];
  sg('KWFX_PITON_ERUPTION', 'Éruption du Piton : fontaine de lave en trois jets, bombes qui retombent, cendres et fumée, grondement', function (nx, c, tl) {
    tl.a(0, 'son', { son: 'gros' }); tl.a(0, 'camera', { secousse: 0.8, duree: 1400 }); tl.a(0, 'haptique', { motif: 'gros' }); tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 260, couleur: '#FF7A1A', force: 0.8, duree: 2200, battement: 1.2 });
    var jet = M('pitJ', function () { return { nb: [22, 30], sprite: 'lave', melange: 'add', vie: [0.9, 1.6], vitesse: [420, 900], cone: [-90, 36], taille: [8, 17], courbeTaille: [1, 0.8, 0.5], degrade: LAVE, courbeAlpha: [0.75, 0.75, 0.6, 0], gravite: 900, frein: 0.3, lumiere: true, trainee: true, etale: 0.3 }; });
    var bomb = M('pitB', function () { return { nb: [6, 9], sprite: 'lave', vie: [1.2, 1.9], vitesse: [260, 680], cone: [-90, 70], taille: [14, 26], degrade: LAVE, courbeAlpha: [1, 1, 1, 0.3], gravite: 1000, vitesseRotation: [-200, 200], collision: { sol: 'origine', decalage: 130, rebond: 0.15, friction: 0.5 }, lumiere: true }; });
    for (var i = 0; i < 3; i++) { em(tl, i * 260, jet, c); em(tl, i * 260 + 60, bomb, c); }
    em(tl, 0, C.halo(), fusion(c, { couleur: '#FF7A1A' })); em(tl, 0, C.anneau(2.4), fusion(c, { couleur: '#FF7A1A' })); em(tl, 100, C.cendres(), c, 18); em(tl, 200, C.fumee('#3A332F'), c, 6); em(tl, 700, C.fumee('#5A4F48'), c, 5); em(tl, 0, C.etincelles(mat('feu')), c, 20);
    tl.a(0, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: 440, couleur: '#FFB000', duree: 900 }); return 2600;
  });
  sg('KWFX_LAVA_FLOW', 'Coulée de lave : un front lent qui avance, brille puis noircit en basalte', function (nx, c, tl) {
    var L = c.longueur || 320, N = 14; for (var i = 0; i < N; i++) { var o = fusion(c, { x: c.x + i * L / N, y: c.y + Math.sin(i * 0.9) * 6 }); em(tl, i * 90, M('lvF', function () { return { nb: [3, 5], sprite: 'lave', melange: 'add', vie: [1.6, 2.6], vitesse: [6, 28], cone: [0, 120], taille: [16, 28], courbeTaille: [0.5, 1, 1.1], degrade: LAVE, courbeAlpha: [0, 1, 1, 0.8, 0], gravite: 30, frein: 1.6, lumiere: true, turbulence: { force: 25, freq: 0.02, vitesse: 0.2 } }; }), o); if (i % 3 === 0) em(tl, i * 90, C.fumee('#6B625B'), o, 2); if (i % 2 === 0) tl.a(i * 90, 'lumiere', { x: o.x, y: o.y, rayon: 110, couleur: '#FF7A1A', force: 0.55, duree: 900 }); }
    em(tl, 0, C.etincelles(mat('feu')), c, 8); tl.a(0, 'son', { son: 'feu' }); tl.a(300, 'son', { son: 'onde', volume: 0.5 }); tl.a(0, 'camera', { secousse: 0.12, duree: 1500 }); tl.a(0, 'haptique', { motif: 'leger' }); return N * 90 + 1800;
  });
  sg('KWFX_LAGON_WAVE', 'Vague du lagon : crête turquoise qui traverse, écume, gouttes et scintillement', function (nx, c, tl) {
    var N = 18, W = nx.L; for (var i = 0; i < N; i++) { var o = fusion(c, { x: (i / (N - 1)) * W, y: c.y + Math.sin(i * 0.6) * 10 }); em(tl, i * 45, M('lgE', function () { return { nb: [4, 6], sprite: 'ecume', vie: [0.8, 1.3], vitesse: [30, 140], cone: [-90, 110], taille: [26, 46], courbeAlpha: [0, 0.95, 0.7, 0], gravite: 300, frein: 1.4, couleur: ['#FFFFFF', '#C9F0FF', '#7FD4F0'] }; }), o); em(tl, i * 45, C.gouttes('#9FE0F5'), o, 3); if (i % 3 === 0) em(tl, i * 45 + 120, M('lgS', function () { return { nb: 3, sprite: 'scintille', melange: 'add', vie: [0.4, 0.8], vitesse: [10, 50], taille: [8, 12], courbeAlpha: [0, 1, 0], couleur: '#FFFFFF', scintille: true }; }), o); }
    tl.a(0, 'lumiere', { onde: true, x: c.x, y: c.y, rayon: Math.max(W, 400), couleur: '#7FD4F0', duree: 1100 }); tl.a(0, 'son', { son: 'eau' }); tl.a(100, 'son', { son: 'swoosh', hauteur: 0.7 }); tl.a(0, 'camera', { secousse: 0.18, duree: 800 }); tl.a(0, 'haptique', { motif: 'moyen' }); return N * 45 + 1400;
  });
  sg('KWFX_CYCLONE_VORTEX', 'Cyclone : œil calme, bras spiralés de pluie et de feuilles, rafales qui poussent le décor', function (nx, c, tl) {
    var A = { x: c.x, y: c.y, rayon: 320, force: 1300, type: 'vortex' }; tl.a(0, 'fn', { fn: function () { nx.attracteur(A); nx.vent(160, 0); } }); tl.a(2000, 'fn', { fn: function () { nx.retirerAttracteur(A); nx.vent(0, 0); } });
    for (var i = 0; i < 8; i++) { em(tl, i * 200, M('cyP', function () { return { nb: [10, 14], sprite: 'goutte', forme: 'anneau', rayon: 190, vie: [0.9, 1.4], vitesse: [30, 80], taille: [5, 9], etirement: 0.004, etirementMax: 3, alignement: true, couleur: '#BFE6F5', courbeAlpha: [0, 0.9, 0.9, 0], trajectoire: 'spirale', orbite: { vitesse: 4.2, expansion: -30 } }; }), c); em(tl, i * 200, M('cyF', function () { return fusion(C.feuilles(), { forme: 'anneau', rayon: 210, vitesse: [30, 90], nb: [3, 5], trajectoire: 'spirale', orbite: { vitesse: 3.5, expansion: -20 } }); }), c); }
    em(tl, 0, C.fumee('#5B6670'), fusion(c, { forme: 'anneau', rayon: 180 }), 8); tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 220, couleur: '#8FA8B8', force: 0.4, duree: 2200, battement: 0.6 }); tl.a(0, 'son', { son: 'onde' }); tl.a(0, 'son', { son: 'pluie' }); tl.a(900, 'son', { son: 'tonnerre' }); tl.a(0, 'camera', { secousse: 0.5, duree: 2000 }); tl.a(900, 'lumiere', { flash: true, force: 0.25, duree: 160, couleur: '#E8F0FF' }); tl.a(0, 'haptique', { motif: 'recompense' }); return 2800;
  });
  sg('KWFX_VANILLA_BLOOM', 'Floraison de la vanille : orchidées vert-jaune qui s\'ouvrent, gousses noires, poussière dorée', function (nx, c, tl) {
    var fl = M('vaF', function () { return { nb: [8, 12], sprite: 'vanille', vie: [1.8, 2.8], vitesse: [90, 300], cone: [-90, 150], taille: [40, 62], courbeTaille: [0.1, 1.1, 1, 0.9], courbeAlpha: [0, 1, 1, 0.9, 0], gravite: 40, frein: 1.5, vitesseRotation: [-60, 60], turbulence: { force: 50, freq: 0.01, vitesse: 0.3 }, retourne: true, vitesseRetourne: 2.4 }; });
    em(tl, 0, fl, c); em(tl, 200, fl, c); em(tl, 160, M('vaG', function () { return { nb: [5, 7], sprite: 'gousse', vie: [1.4, 2.2], vitesse: [80, 220], cone: [-90, 100], taille: [26, 38], gravite: 380, vitesseRotation: [-120, 120], courbeAlpha: [1, 1, 0.8, 0], retourne: true, vitesseRetourne: 3, collision: { sol: 'origine', decalage: 110, rebond: 0.2, friction: 0.6 } }; }), c); em(tl, 0, M('vaD', function () { return { nb: [16, 22], sprite: 'doux', melange: 'add', vie: [1.2, 2.0], vitesse: [20, 100], taille: [5, 9], couleur: ['#FFE9A8', '#F2C14E'], courbeAlpha: [0, 1, 0.8, 0], turbulence: { force: 70, freq: 0.01, vitesse: 0.3 }, scintille: true, lumiere: true }; }), c);
    tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 190, couleur: '#F2E6A0', force: 0.5, duree: 1400 }); tl.a(0, 'son', { son: 'vegetal' }); tl.a(40, 'son', { son: 'carillon', degre: 1 }); tl.a(220, 'son', { son: 'carillon', degre: 3 }); tl.a(0, 'haptique', { motif: 'leger' }); return 2800;
  });
  sg('KWFX_FLAMBOYANT_BURST', 'Éclat de flamboyant : pétales écarlates en cuillère et étendards crème tachés, qui tourbillonnent', function (nx, c, tl) {
    var ca = M('fbA', function () { return { nb: [14, 20], sprite: 'flamboyant', vie: [1.2, 2.2], vitesse: [260, 620], taille: [20, 30], courbeAlpha: [1, 1, 0.9, 0], gravite: 240, frein: 1.9, vitesseRotation: [-420, 420], turbulence: { force: 130, freq: 0.012, vitesse: 0.5 }, retourne: true, vitesseRetourne: 5, profondeur: [0, 0.5] }; });
    em(tl, 0, ca, c); em(tl, 90, ca, c, 12); em(tl, 40, M('fbE', function () { return { nb: [4, 6], sprite: 'flamboyantEtendard', vie: [1.3, 2.3], vitesse: [200, 500], taille: [22, 32], courbeAlpha: [1, 1, 0.9, 0], gravite: 220, frein: 1.8, vitesseRotation: [-380, 380], turbulence: { force: 120, freq: 0.012, vitesse: 0.5 }, retourne: true, vitesseRetourne: 4.5 }; }), c);
    em(tl, 0, C.haloBlanc(), fusion(c, { couleur: '#FF6B3D' })); em(tl, 0, C.anneau(1.8), fusion(c, { couleur: '#E63B1F' })); em(tl, 0, C.etincelles(), fusion(c, { couleur: '#FFB070' }), 14);
    tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 200, couleur: '#E8472A', force: 0.5, duree: 900 }); tl.a(0, 'son', { son: 'vegetal' }); tl.a(0, 'son', { son: 'pop', hauteur: 0.9 }); tl.a(0, 'camera', { secousse: 0.25, zoom: 0.025 }); tl.a(0, 'haptique', { motif: 'moyen' }); return 2600;
  });
  sg('KWFX_FRANGIPANI_RAIN', 'Pluie de frangipanier : fleurs blanches à cœur jaune qui tombent en tournoyant doucement', function (nx, c, tl) {
    var fl = M('frR', function () { return { nb: [5, 7], sprite: 'frangipanier', forme: 'ecranHaut', vie: [2.6, 4.2], vitesse: [10, 50], cone: [90, 60], taille: [22, 34], courbeAlpha: [0, 1, 1, 1, 0], gravite: 42, frein: 0.9, vitesseRotation: [-90, 90], vent: 1, turbulence: { force: 90, freq: 0.008, vitesse: 0.25 }, trajectoire: 'sinus', sinus: { ampl: 20, freq: 1.8 }, retourne: true, vitesseRetourne: 2.2, profondeur: [0, 0.7] }; });
    for (var i = 0; i < 8; i++) em(tl, i * 260, fl, c); em(tl, 0, C.lumineuses(), fusion(c, { forme: 'ecran', couleur: '#FFF1C9' }), 10); tl.a(0, 'lumiere', { flash: true, force: 0.12, duree: 700, couleur: '#FFF6DA' }); tl.a(0, 'son', { son: 'vegetal', volume: 0.4 }); for (var k = 0; k < 4; k++) tl.a(k * 500, 'son', { son: 'carillon', degre: k * 2 + 1, force: true, volume: 0.35 }); tl.a(0, 'haptique', { motif: 'leger' }); return 4800;
  });
  sg('KWFX_JACARANDA_DREAM', 'Rêve de jacaranda : clochettes violettes qui dérivent, scintillements lavande, lenteur onirique', function (nx, c, tl) {
    var fl = M('jaR', function () { return { nb: [6, 9], sprite: 'jacaranda', forme: 'cercle', rayon: 120, vie: [2.4, 3.8], vitesse: [14, 60], taille: [18, 28], courbeTaille: [0.3, 1, 1, 0.8], courbeAlpha: [0, 1, 1, 0.9, 0], gravite: 20, frein: 0.8, vitesseRotation: [-70, 70], turbulence: { force: 110, freq: 0.007, vitesse: 0.22 }, trajectoire: 'sinus', sinus: { ampl: 18, freq: 1.5 }, retourne: true, vitesseRetourne: 2, profondeur: [0, 0.5] }; });
    for (var i = 0; i < 6; i++) em(tl, i * 300, fl, c); em(tl, 0, M('jaS', function () { return { nb: [14, 20], sprite: 'scintille', melange: 'add', forme: 'cercle', rayon: 160, vie: [1.4, 2.6], vitesse: [8, 40], taille: [8, 14], courbeAlpha: [0, 1, 0.8, 0], couleur: ['#CBB8FF', '#FFFFFF', '#B58CFF'], scintille: true, turbulence: { force: 60, freq: 0.008, vitesse: 0.2 }, lumiere: true }; }), c);
    tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 260, couleur: '#B58CFF', force: 0.4, duree: 3000, pic: 0.3 }); tl.a(0, 'son', { son: 'cristal', degre: 1, volume: 0.6 }); tl.a(500, 'son', { son: 'cristal', degre: 4, volume: 0.5 }); tl.a(1100, 'son', { son: 'cristal', degre: 6, volume: 0.45 }); tl.a(0, 'haptique', { motif: 'leger' }); return 4400;
  });
  sg('KWFX_TROPICAL_RAIN', 'Pluie tropicale : rideaux de gouttes obliques, éclaboussures au sol, brume légère', function (nx, c, tl) {
    var g = M('trG', function () { return { nb: [16, 22], sprite: 'goutte', forme: 'ecranHaut', vie: [0.5, 0.8], vitesse: [900, 1300], cone: [76, 8], taille: [4, 7], etirement: 0.006, etirementMax: 4, alignement: true, couleur: '#CFE8F5', courbeAlpha: [0.7, 0.8, 0.6], gravite: 600, profondeur: [0, 0.8], collision: { sol: 'bas', mort: true } }; });
    var sp = M('trS', function () { return { nb: [2, 3], sprite: 'ecume', forme: 'ecran', vie: [0.25, 0.4], vitesse: [20, 70], taille: [8, 16], courbeAlpha: [0.7, 0.4, 0], cone: [-90, 100], gravite: 200, couleur: '#DFF2FA' }; });
    for (var i = 0; i < 18; i++) { em(tl, i * 100, g, c); if (i % 2) em(tl, i * 100 + 80, sp, fusion(c, { forme: 'rect', largeur: nx.L, hauteur: 40, y: nx.H - 30 })); }
    em(tl, 0, M('trB', function () { return { nb: [6, 9], sprite: 'fumee', forme: 'rect', largeur: 500, hauteur: 30, vie: [1.6, 2.6], vitesse: [10, 40], taille: [70, 110], courbeAlpha: [0, 0.35, 0.25, 0], couleur: '#DDE9EE', turbulence: { force: 30, freq: 0.006, vitesse: 0.2 }, gravite: -6 }; }), fusion(c, { x: nx.L / 2, y: nx.H - 40, largeur: nx.L }), 8); tl.a(0, 'son', { son: 'pluie' }); for (var k = 0; k < 4; k++) tl.a(k * 450, 'son', { son: 'pluie', volume: 0.6, force: true }); tl.a(0, 'haptique', { motif: 'leger' }); return 2200;
  });
  sg('KWFX_CASCADE_LANGEVIN', 'Cascade de la rivière Langevin : chute d\'eau en rubans, brume et petit arc-en-ciel', function (nx, c, tl) {
    var f = M('lgF', function () { return { nb: [10, 14], sprite: 'goutte', forme: 'ligne', longueur: 44, vie: [0.8, 1.1], vitesse: [360, 520], cone: [90, 6], taille: [5, 8], etirement: 0.006, etirementMax: 5, alignement: true, couleur: ['#FFFFFF', '#DFF2FA', '#9FD4EC'], courbeAlpha: [0.9, 0.9, 0.7], gravite: 900, collision: { sol: 'origine', decalage: c.hauteur || 170, mort: true } }; });
    for (var i = 0; i < 22; i++) em(tl, i * 60, f, c); em(tl, 0, M('lgM', function () { return { nb: [3, 4], sprite: 'fumee', vie: [1.2, 2.0], vitesse: [20, 70], cone: [-90, 150], taille: [50, 90], courbeTaille: [0.5, 1.6], courbeAlpha: [0, 0.55, 0.35, 0], couleur: '#EAF6FB', gravite: -20, turbulence: { force: 40, freq: 0.008, vitesse: 0.3 } }; }), fusion(c, { y: c.y + (c.hauteur || 170) }), 4);
    for (var j = 0; j < 12; j++) em(tl, j * 100, M('lgE2', function () { return { nb: [2, 3], sprite: 'ecume', vie: [0.4, 0.8], vitesse: [60, 180], cone: [-90, 130], taille: [20, 34], courbeAlpha: [0.9, 0.6, 0], couleur: '#FFFFFF', gravite: 380 }; }), fusion(c, { y: c.y + (c.hauteur || 170) }));
    tl.a(500, 'fn', { fn: function () { nx.arcEnCiel({ x: c.x + 40, y: c.y + (c.hauteur || 170) - 20, rayon: 110, duree: 2200 }); } }); tl.a(0, 'son', { son: 'eau', volume: 0.6 }); tl.a(0, 'son', { son: 'pluie', volume: 0.5 }); tl.a(0, 'camera', { secousse: 0.08, duree: 1500 }); tl.a(0, 'haptique', { motif: 'leger' }); return 3200;
  });
  sg('KWFX_GOLDEN_SUNSET', 'Coucher de soleil doré : grand disque chaud, rais obliques, poussière d\'or portée par la brise', function (nx, c, tl) {
    tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 360, couleur: '#FFB347', force: 0.8, duree: 3200, pic: 0.35 }); tl.a(0, 'lumiere', { flash: true, force: 0.16, duree: 1600, couleur: '#FFB070' });
    em(tl, 0, M('gsR', function () { return { nb: 7, fixe: true, sprite: 'rayon', melange: 'add', vie: [2.4, 3.0], vitesse: [0, 0], taille: [380, 460], courbeTaille: [0.9, 1.1], courbeAlpha: [0, 0.55, 0.55, 0], couleur: '#FFD08A', rotation: [-50, 50] }; }), c);
    em(tl, 0, M('gsD', function () { return { nb: [22, 30], sprite: 'doux', melange: 'add', forme: 'ecran', vie: [1.8, 3.0], vitesse: [8, 40], taille: [4, 9], courbeAlpha: [0, 1, 0.8, 0], couleur: ['#FFE0A0', '#F2C14E', '#FFFFFF'], vent: 1, turbulence: { force: 50, freq: 0.006, vitesse: 0.2 }, scintille: true, lumiere: true }; }), c); em(tl, 600, M('gsD2', function () { return fusion(C.lumineuses(), { couleur: '#FFD08A' }); }), fusion(c, { forme: 'ecran' }), 12);
    tl.a(0, 'son', { son: 'cloche', hauteur: 0.7, volume: 0.5 }); tl.a(400, 'son', { son: 'carillon', degre: 2, volume: 0.5 }); tl.a(1000, 'son', { son: 'carillon', degre: 5, volume: 0.4 }); tl.a(0, 'haptique', { motif: 'leger' }); return 4200;
  });
  sg('KWFX_ZARLOR_REVEAL', 'Révélation Zarlor : un rideau de lumière dorée se lève, un trait de scintillement balaie et dévoile', function (nx, c, tl) {
    var W = nx.L, N = 16; for (var i = 0; i < N; i++) { var o = fusion(c, { x: (i / (N - 1)) * W, y: c.y }); em(tl, i * 40, M('zrS', function () { return { nb: [5, 7], sprite: 'scintille', melange: 'add', forme: 'ligne', longueur: 40, angleLigne: 90, vie: [0.6, 1.2], vitesse: [10, 60], cone: [-90, 100], taille: [9, 16], courbeAlpha: [0, 1, 0.8, 0], couleur: ['#FFE9A8', '#FFD27A', '#FFFFFF'], gravite: -30, scintille: true, lumiere: true }; }), o); if (i % 4 === 0) em(tl, i * 40, C.rayons(1), fusion(o, { couleur: '#FFE08A', angle: 0 })); }
    tl.a(0, 'lumiere', { flash: true, force: 0.2, duree: 800, couleur: '#FFE9A8' }); tl.a(N * 40, 'lumiere', { flash: true, force: 0.4, duree: 360, couleur: '#FFFFFF' }); em(tl, N * 40, C.haloBlanc(), fusion(c, { x: nx.L / 2 })); em(tl, N * 40, C.etoiles(), fusion(c, { x: nx.L / 2 }), 16); em(tl, N * 40, C.petales('frangipanier'), fusion(c, { x: nx.L / 2 }), 8);
    tl.a(0, 'son', { son: 'swoosh', hauteur: 0.8 }); tl.a(0, 'son', { son: 'glissando' }); tl.a(N * 40, 'son', { son: 'fanfare' }); tl.a(N * 40, 'camera', { zoom: 0.03 }); tl.a(0, 'haptique', { motif: 'double' }); return N * 40 + 1400;
  });
  sg('KWFX_ISLAND_MAGIC', 'Magie de l\'île : lucioles en spirale, feuilles portées par le vent et éclats de cristal', function (nx, c, tl) {
    em(tl, 0, M('imF', function () { return { nb: 28, fixe: true, sprite: 'doux', melange: 'add', forme: 'point', vie: [1.6, 2.4], vitesse: [0, 0], taille: [7, 12], trajectoire: 'spirale', orbite: { vitesse: 3.2, expansion: 90 }, couleur: ['#FFE9A8', '#BFFFD0', '#FFFFFF'], courbeAlpha: [0, 1, 1, 0], scintille: true, lumiere: true }; }), c); em(tl, 200, C.feuilles(), c, 10); em(tl, 300, M('imC', function () { return { nb: [8, 12], sprite: 'prisme', vie: [1.0, 1.8], vitesse: [80, 260], taille: [10, 16], gravite: 120, frein: 1.2, vitesseRotation: [-300, 300], courbeAlpha: [0, 1, 1, 0], retourne: true, lumiere: true }; }), c); em(tl, 0, C.anneau(2), fusion(c, { couleur: '#BFFFD0' }));
    tl.a(0, 'lumiere', { x: c.x, y: c.y, rayon: 230, couleur: '#BFFFD0', force: 0.5, duree: 2200 }); tl.a(0, 'son', { son: 'cristal', degre: 2 }); tl.a(300, 'son', { son: 'cristal', degre: 5 }); tl.a(600, 'son', { son: 'glissando', volume: 0.7 }); tl.a(0, 'haptique', { motif: 'double' }); return 3200;
  });
  sg('KWFX_TROPICAL_FRUIT_BURST', 'Éclatement de fruits tropicaux : mangue, letchi, ananas, papaye — pulpe, jus, graines', function (nx, c, tl) {
    var cs = c.fruits || ['#F2A13A', '#C8283C', '#F6D04D', '#E8793A']; cs.forEach(function (cc, i) { var o = fusion(c, { couleur: cc, x: c.x + (i - 1.5) * 26 }); em(tl, i * 40, C.pulpe(cc), o); em(tl, i * 40, C.gouttes(cc), o, 8); }); em(tl, 0, C.haloBlanc(), c); em(tl, 0, C.anneau(1.8), fusion(c, { couleur: '#F6D04D' })); em(tl, 20, M('tfG', function () { return { nb: [8, 12], sprite: 'graine', vie: [0.8, 1.4], vitesse: [140, 420], taille: [8, 12], gravite: 900, vitesseRotation: [-300, 300], collision: { sol: 'origine', decalage: 90, rebond: 0.3, friction: 0.6 } }; }), c); em(tl, 0, M('tfE', function () { return { nb: [2, 3], sprite: 'ecume', vie: [0.4, 0.5], vitesse: [0, 0], taille: [70, 70], courbeTaille: [0.3, 1.3], courbeAlpha: [0.9, 0.4, 0], couleur: '#FFF3C8' }; }), c);
    tl.a(0, 'son', { son: 'fruit' }); tl.a(40, 'son', { son: 'fruit', hauteur: 1.2, force: true }); tl.a(0, 'son', { son: 'pop' }); tl.a(0, 'camera', { secousse: 0.3, zoom: 0.02 }); tl.a(0, 'haptique', { motif: 'moyen' }); return 1500;
  });
  sg('KWFX_OCEAN_SHIMMER', 'Miroitement de l\'océan : paillettes de lumière qui naissent et meurent sur une surface mouvante', function (nx, c, tl) {
    var g = M('osS', function () { return { nb: [10, 14], sprite: 'scintille', melange: 'add', forme: 'rect', largeur: 420, hauteur: 70, vie: [0.4, 1.0], vitesse: [4, 24], taille: [8, 16], courbeTaille: [0.2, 1, 0.2], courbeAlpha: [0, 1, 0], couleur: ['#FFFFFF', '#CFF3FF', '#9FE0F5'], scintille: true, turbulence: { force: 30, freq: 0.012, vitesse: 0.4 } }; });
    var o = fusion(c, { largeur: nx.L * 0.9, x: nx.L / 2 }); for (var i = 0; i < 24; i++) em(tl, i * 80, g, o); em(tl, 0, M('osB', function () { return { nb: [5, 7], sprite: 'onde', vie: [1.0, 1.6], vitesse: [0, 0], forme: 'rect', largeur: 400, hauteur: 60, taille: [30, 60], courbeTaille: [0.3, 1.6], courbeAlpha: [0, 0.35, 0], couleur: '#CFF3FF', melange: 'add', etale: 1.5 }; }), o);
    tl.a(0, 'son', { son: 'eau', volume: 0.35 }); for (var k = 0; k < 5; k++) tl.a(k * 380, 'son', { son: 'cristal', degre: k + 3, volume: 0.25, force: true }); tl.a(0, 'haptique', { motif: 'leger' }); return 2600;
  });
  sg('KWFX_CREOLE_CELEBRATION', 'Fête créole : rythme de maloya synthétisé (kayamb, rouleur), confettis péi, pétales de flamboyant, pièces', function (nx, c, tl) {
    var pat = [0, 1, 0, 1, 1, 0, 1, 0], T = 170; // 8 temps d'un motif ternaire-croisé simplifié
    for (var i = 0; i < 16; i++) { var t = i * T; tl.a(t, 'son', { son: pat[i % 8] ? 'sable' : 'bois', hauteur: pat[i % 8] ? 1.2 : 0.8, force: true, volume: pat[i % 8] ? 0.5 : 0.8 }); if (i % 4 === 0) { tl.a(t, 'son', { son: 'boum', hauteur: 1.1, force: true, volume: 0.6 }); tl.a(t, 'haptique', { motif: 'moyen' }); tl.a(t, 'camera', { secousse: 0.08 }); em(tl, t, C.anneau(1.2), fusion(c, { couleur: ['#E94F37', '#F6AE2D', '#2A9D8F', '#3A86FF'][(i / 4) | 0] })); } if (i % 2 === 0) em(tl, t, C.confettis(), fusion(c, { x: i % 4 ? nx.L * 0.2 : nx.L * 0.8, y: nx.H }), 12); }
    em(tl, 0, C.haloBlanc(), c); em(tl, 200, C.petales('flamboyant', { lent: true }), fusion(c, { forme: 'ecranHaut' }), 14); em(tl, 400, C.petales('frangipanier', { lent: true }), fusion(c, { forme: 'ecranHaut' }), 10); em(tl, 700, C.pieces(), c, 14); tl.a(0, 'son', { son: 'fanfare' }); tl.a(0, 'lumiere', { flash: true, force: 0.25, duree: 400, couleur: '#FFE9A8' }); return 16 * T + 1800;
  });
  KWN.SIGNATURES = ['KWFX_PITON_ERUPTION', 'KWFX_LAVA_FLOW', 'KWFX_LAGON_WAVE', 'KWFX_CYCLONE_VORTEX', 'KWFX_VANILLA_BLOOM', 'KWFX_FLAMBOYANT_BURST', 'KWFX_FRANGIPANI_RAIN', 'KWFX_JACARANDA_DREAM', 'KWFX_TROPICAL_RAIN', 'KWFX_CASCADE_LANGEVIN', 'KWFX_GOLDEN_SUNSET', 'KWFX_ZARLOR_REVEAL', 'KWFX_ISLAND_MAGIC', 'KWFX_TROPICAL_FRUIT_BURST', 'KWFX_OCEAN_SHIMMER', 'KWFX_CREOLE_CELEBRATION'];
  KWN.FLEURS = ['vanille', 'frangipanier', 'flamboyant', 'jacaranda'];

  /* =========================================================================
   * 18. F — EFFETS CINÉMATIQUES SUPPLÉMENTAIRES (subtils, configurables, jamais au détriment de la lisibilité)
   * ======================================================================= */
  KwFXNext.prototype.arcEnCiel = function (o) { // arc-en-ciel DOM (sept bandes), fondu en entrée et sortie
    o = o || {}; var r = o.rayon || 120, e = doc.createElement('div'); e.setAttribute('aria-hidden', 'true');
    e.style.cssText = 'position:absolute;left:' + (o.x - r) + 'px;top:' + (o.y - r) + 'px;width:' + (2 * r) + 'px;height:' + r + 'px;pointer-events:none;opacity:0;transition:opacity .6s;border-radius:' + r + 'px ' + r + 'px 0 0;overflow:hidden;mix-blend-mode:screen;background:radial-gradient(circle at 50% 100%,transparent 52%,rgba(177,140,255,.55) 54%,rgba(100,160,255,.55) 60%,rgba(120,230,170,.55) 66%,rgba(255,236,130,.55) 72%,rgba(255,170,100,.55) 78%,rgba(255,110,110,.55) 84%,transparent 87%);z-index:' + ((this.opt.zIndex || 9990) - 2);
    this.couche.appendChild(e); var self = this; global.requestAnimationFrame(function () { e.style.opacity = '.9'; }); global.setTimeout(function () { e.style.opacity = '0'; global.setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 700); }, o.duree || 2200); return e;
  };
  KwFXNext.prototype.rayons = function (actif, o) { // rayons de lumière (« god rays ») : un conteneur de dégradés coniques à très faible coût
    o = o || {}; if (this._rays) { this._rays.remove(); this._rays = null; } if (actif === false || !this.qualite.p.rayons) return;
    var e = doc.createElement('div'); e.setAttribute('aria-hidden', 'true'); var x = (o.x == null ? 0.2 : o.x) * 100, f = this.mouvementReduit ? 0.25 : (o.force == null ? 0.45 : o.force);
    e.style.cssText = 'position:absolute;inset:-20%;pointer-events:none;mix-blend-mode:screen;opacity:' + f + ';background:repeating-conic-gradient(from 160deg at ' + x + '% -10%,rgba(255,236,190,0) 0deg,rgba(255,236,190,.35) 2.4deg,rgba(255,236,190,0) 6deg,rgba(255,236,190,0) 11deg);animation:kwfxRay 9s ease-in-out infinite alternate;z-index:' + ((this.opt.zIndex || 9990) - 3);
    if (!doc.getElementById('kwfx-next-kf')) { var st = doc.createElement('style'); st.id = 'kwfx-next-kf'; st.textContent = '@keyframes kwfxRay{from{transform:rotate(-2deg)}to{transform:rotate(2deg)}}@media (prefers-reduced-motion:reduce){.kwfx-next-couche *{animation:none!important}}'; doc.head.appendChild(st); this._ressources.push(st); }
    this.couche.appendChild(e); this._rays = e; return e;
  };
  KwFXNext.prototype.parallaxe = function (calques, o) { // parallaxe au pointeur / à l'inclinaison : chaque calque a une profondeur z (0 loin, 1 près)
    o = o || {}; var self = this, L = Array.prototype.slice.call(typeof calques === 'string' ? doc.querySelectorAll(calques) : calques), amp = (o.amplitude || 14) * (this.mouvementReduit ? 0 : 1), tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, on = true;
    var pas = function () { raf = 0; if (!on || self.mort) return; cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12; L.forEach(function (e) { var z = parseFloat(e.getAttribute('data-kwfx-next-z') || '0.5'); e.style.transform = 'translate3d(' + (cx * amp * z).toFixed(2) + 'px,' + (cy * amp * z).toFixed(2) + 'px,0)'; }); if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002) raf = global.requestAnimationFrame(pas); };
    var mv = function (e) { var r = self.conteneur.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2; if (!raf) raf = global.requestAnimationFrame(pas); }; doc.addEventListener('pointermove', mv, { passive: true });
    return function () { on = false; doc.removeEventListener('pointermove', mv); L.forEach(function (e) { e.style.transform = ''; }); };
  };
  KwFXNext.prototype.profondeurDeChamp = function (focus, autres, o) { // flou léger sur ce qui est hors du plan de netteté (CSS, désactivé en LOW et en mouvement réduit)
    o = o || {}; if (this.qualite.p.niveau < 1 || this.mouvementReduit) return function () {}; var f = typeof focus === 'string' ? doc.querySelector(focus) : focus, A = Array.prototype.slice.call(typeof autres === 'string' ? doc.querySelectorAll(autres) : autres), r = o.flou == null ? 2.5 : o.flou;
    A.forEach(function (e) { if (e !== f) { e.style.transition = 'filter .35s'; e.style.filter = 'blur(' + r + 'px) saturate(.92)'; } }); if (f) f.style.filter = ''; return function () { A.forEach(function (e) { e.style.filter = ''; }); };
  };
  KwFXNext.prototype.transition = function (type, o) { // transitions fluides : iris, rideau, dissolution ; retourne une promesse résolue à mi-parcours (le moment de changer d'écran) puis à la fin
    o = o || {}; var self = this, D = o.duree || 700, e = doc.createElement('div'); e.setAttribute('aria-hidden', 'true'); var x = o.x == null ? this.L / 2 : o.x, y = o.y == null ? this.H / 2 : o.y, col = o.couleur || '#14213D', R = Math.hypot(this.L, this.H);
    e.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:' + col + ';z-index:' + ((this.opt.zIndex || 9990) + 1) + ';will-change:clip-path,opacity,transform';
    var T = type || 'iris'; if (T === 'iris') e.style.clipPath = 'circle(0px at ' + x + 'px ' + y + 'px)'; else if (T === 'rideau') e.style.transform = 'translateY(-101%)'; else e.style.opacity = '0';
    this.couche.appendChild(e); var animIn, animOut;
    return new Promise(function (res) {
      var fin = function () { if (e.parentNode) e.parentNode.removeChild(e); res(); }, mi = function () { if (o.milieu) try { o.milieu(); } catch (er) {} };
      if (!e.animate) { mi(); fin(); return; }
      var kIn = T === 'iris' ? [{ clipPath: 'circle(0px at ' + x + 'px ' + y + 'px)' }, { clipPath: 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)' }] : T === 'rideau' ? [{ transform: 'translateY(-101%)' }, { transform: 'translateY(0)' }] : [{ opacity: 0 }, { opacity: 1 }];
      var a = e.animate(kIn, { duration: D / 2, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' }); a.onfinish = function () { mi(); var kOut = kIn.slice().reverse(); var b = e.animate(kOut, { duration: D / 2, easing: 'cubic-bezier(.3,0,.4,1)', fill: 'forwards' }); b.onfinish = fin; b.oncancel = fin; }; a.oncancel = fin;
    });
  };

  /* =========================================================================
   * 19. PRESETS (Match-3, Kwélafé), ÉVÉNEMENTS, CONFIGURATION JSON, COMPATIBILITÉ v5
   * ======================================================================= */
  var PRESETS = {
    'match3.classique': { theme: 'tropical', materiau: 'fruit', combos: { 3: 'match3', '4h': 'match4h', '4v': 'match4v', 5: 'match5', T: 'matchT', L: 'matchL', carre: 'matchCarre' }, destruction: 'organique', recompense: 'finNiveau', qualite: 'auto' },
    'match3.cristal': { theme: 'nuit', materiau: 'cristal', combos: { 3: 'match3', '4h': 'match4h', '4v': 'match4v', 5: 'match5', T: 'matchT', L: 'matchL', carre: 'matchCarre' }, destruction: 'prismatique', recompense: 'victoire', qualite: 'auto' },
    'match3.volcan': { theme: 'volcan', materiau: 'pierre', combos: { 3: 'match3', '4h': 'match4h', '4v': 'match4v', 5: 'match5', T: 'matchT', L: 'matchL', carre: 'matchCarre' }, destruction: 'fragmentation', recompense: 'coffre', qualite: 'auto' },
    'match3.lagon': { theme: 'lagon', materiau: 'eau', combos: { 3: 'match3', '4h': 'match4h', '4v': 'match4v', 5: 'match5', T: 'matchT', L: 'matchL', carre: 'matchCarre' }, destruction: 'liquide', recompense: 'record', qualite: 'auto' },
    'kwelafe.fete': { signature: 'KWFX_CREOLE_CELEBRATION' }, 'kwelafe.victoire': { signature: 'KWFX_FLAMBOYANT_BURST', recompense: 'victoire' }, 'kwelafe.decouverte': { signature: 'KWFX_ZARLOR_REVEAL' },
    'kwelafe.fruits': { signature: 'KWFX_TROPICAL_FRUIT_BURST' }, 'kwelafe.volcan': { signature: 'KWFX_PITON_ERUPTION' }, 'kwelafe.lagon': { signature: 'KWFX_LAGON_WAVE' }, 'kwelafe.fleurs': { signature: 'KWFX_VANILLA_BLOOM' },
    'cuisine': { materiau: 'fruit', destruction: 'organique' }, 'peche': { materiau: 'eau', destruction: 'liquide', signature: 'KWFX_OCEAN_SHIMMER' }, 'decoupe': { materiau: 'fruit', destruction: 'directionnelle' }, 'memoire': { materiau: 'cristal', destruction: 'dissolution' },
    'plateforme': { materiau: 'pierre', destruction: 'onde' }, 'livre': { materiau: 'vegetal', signature: 'KWFX_FRANGIPANI_RAIN' }, 'education': { materiau: 'bois', destruction: 'radiale', recompense: 'finNiveau' }
  };
  var EVENEMENTS_V5 = { bonne: 'match3', erreur: 'refus', coupe: 'detruire:directionnelle', niveau: 'recompense:montee', victoire: 'recompense:victoire', combo: 'cascade', record: 'recompense:record', piece: 'recompense:collecte' };
  KwFXNext.prototype.preset = function (nom, o) { var p = PRESETS[nom]; if (!p) return null; if (p.theme) this.theme = p.theme; if (p.qualite && this.opt.qualite == null) this.regler({ qualite: p.qualite }); this.presetActif = nom; var r = null; if (p.signature && o && o.jouer !== false) r = this.effet(p.signature, o); return r || p; };
  KwFXNext.prototype.presets = function () { return Object.keys(PRESETS); };
  /* événement générique : un jeu dit CE QUI SE PASSE, KwFX Next décide quoi jouer (compatible avec l'esprit de fx.evenement de KwFX v2-v5) */
  KwFXNext.prototype.evenement = function (nom, o) {
    o = o || {}; var cible = EVENEMENTS_V5[nom] || nom; if (cible === 'refus') { this.sons.joue('refus', { force: true }); this.haptique.pulse('erreur'); if (o.element) this.permuterInvalide(o.element, o.element, {}); return null; }
    if (o.element && o.x == null) { var c = this.centre(o.element); o.x = c[0]; o.y = c[1]; }
    if (cible === 'recompense:collecte') return this.collecter(o.de || [o.x, o.y], o.vers || [this.L - 40, 30], o);
    return this.effet(cible, o);
  };
  /* Match-3 : décrit une combinaison trouvée, KwFX Next choisit la mise en scène et l'ampleur selon la rareté */
  KwFXNext.prototype.match = function (info) {
    info = info || {}; var forme = info.forme || (info.nb >= 5 ? '5' : info.nb === 4 ? (info.sens === 'v' ? '4v' : '4h') : '3'), n = info.cascade || 0, m = info.materiau || 'fruit', type = { '3': 'match3', '4h': 'match4h', '4v': 'match4v', '5': 'match5', 'T': 'matchT', 'L': 'matchL', 'carre': 'matchCarre' }[forme] || 'match3';
    var rar = info.rarete != null ? info.rarete : ({ '3': 0, '4h': 1, '4v': 1, 'L': 2, 'T': 2, 'carre': 2, '5': 3 }[forme] || 0) + (n >= 4 ? 1 : 0);
    var o = fusion(info, { rarete: Math.min(4, rar), materiau: m, degre: n }); var tl = this.effet(type, o); if (n > 0) this.effet('cascade', fusion(o, { n: n, rarete: Math.min(4, Math.floor(n / 2)) })); return tl;
  };
  /* configuration exportable (JSON) */
  KwFXNext.prototype.exporter = function () { return JSON.stringify({ kwfxNext: VERSION, api: API_NIVEAU, theme: this.theme, qualite: this.qualite.mode, volume: this.sons.volume, son: this.sons.actif, vibrations: this.haptique.actif, mouvementReduit: this.opt.mouvementReduit == null ? 'auto' : this.mouvementReduit, gravite: this._grav == null ? 1 : this._grav, vent: [this.particules.ventX, this.particules.ventY], preset: this.presetActif || null }, null, 2); };
  KwFXNext.prototype.importer = function (j) { var c = typeof j === 'string' ? JSON.parse(j) : j; if (c.theme) this.theme = c.theme; this.regler({ qualite: c.qualite, volume: c.volume, son: c.son, vibrations: c.vibrations, gravite: c.gravite }); if (c.vent) this.vent(c.vent[0], c.vent[1]); this.presetActif = c.preset || null; return this; };
  /* silhouettes */
  KwFXNext.prototype.silhouette = function (src, o) { return silhouette(typeof src === 'string' ? doc.querySelector(src) : src, o); };

  /* =========================================================================
   * 20. FAÇADE PUBLIQUE VERSIONNÉE : KwFXNext (API niveau 1, semver ; les noms français ne changent pas dans la série 6.x)
   * ======================================================================= */
  var DEPRECATIONS = {}; // rien d'obsolète en 6.0 ; les futurs retraits passeront ici avec un avertissement une version avant
  var Facade = {
    version: VERSION, nomVersion: NOM_VERSION, apiNiveau: API_NIVEAU, deprecations: DEPRECATIONS,
    creer: function (o) { return new KwFXNext(o); },
    capacites: Capacites, profils: PROFILS, niveaux: NIVEAUX, materiaux: MATERIAUX, themes: THEMES, presets: PRESETS, signatures: KWN.SIGNATURES, fleurs: KWN.FLEURS,
    effets: function () { return Object.keys(EFFETS).map(function (k) { return { nom: k, famille: EFFETS[k].famille, desc: EFFETS[k].desc }; }); },
    familles: function () { var o = {}; Object.keys(EFFETS).forEach(function (k) { (o[EFFETS[k].famille] = o[EFFETS[k].famille] || []).push(k); }); return o; },
    instances: function () { return INSTANCES.slice(); },
    horloge: Horloge, silhouette: silhouette, atlas: atlas, sprites: SP, outils: KWN.outils, easing: Ease, fixerAlea: KWN.fixerAlea,
    typesDestruction: KWN.TYPES_DESTRUCTION, pouvoirs: KWN.POUVOIRS, fusionsPouvoirs: KWN.FUSIONS, recompenses: KWN.RECOMPENSES,
    /* React / Next.js : hook sûr en StrictMode (double montage) et en rendu serveur (rien ne s'exécute hors navigateur) */
    reactHook: function (React) {
      return function useKwFX(ref, opts) {
        var inst = React.useRef(null);
        React.useEffect(function () { if (typeof document === 'undefined' || !ref.current) return; var nx = Facade.creer(fusion({ dans: ref.current }, opts)); inst.current = nx; return function () { nx.detruire(); inst.current = null; }; }, []);
        return inst;
      };
    },
    /* appelé par KwFX complet : fx.next(opts) */
    brancher: function (KwFX) { if (KwFX && KwFX.Directeur !== undefined || KwFX) { KwFX.Next = Facade; } }
  };
  KWN.Facade = Facade;
  global.KwFXNext = Facade;
  if (global.KwFX) try { global.KwFX.Next = Facade; } catch (e) {}
  if (typeof module !== 'undefined' && module.exports) module.exports = Facade;

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

