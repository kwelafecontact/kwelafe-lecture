/*!
 * KwFX v5.6 « Gouvèrnèr » — la qualité qui s'adapte toute seule à l'appareil, du vieil iPhone au iPad Pro.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Un moteur n'est puissant que s'il tient ses 60 images par seconde partout. Le gouverneur mesure chaque image (moyenne, pire 5 %,
 * saccades), repère l'appareil (processeur, mémoire, carte graphique, batterie) et règle six paliers de qualité :
 *
 *   palier 5 : tout (bloom, grain, aberration, réverbération, pleine résolution)
 *   palier 4 : grain réduit            palier 3 : plus de grain, résolution 1,5×, moins de particules
 *   palier 2 : plus de bloom, réverbération coupée, résolution 1,25×
 *   palier 1 : particules à 45 %, résolution 1×     palier 0 : l'essentiel (particules à 30 %, ambiances au minimum)
 *
 *   const g = fx.gouverneur();                     // déjà actif et automatique si le module est chargé
 *   g.palier()          // 0..5, le palier actuel            g.fixer(3)   // force un palier (null pour redonner la main)
 *   g.facteur()         // 0.3..1 : multipliez-y le nombre de particules ou d'objets de VOTRE jeu pour qu'il s'adapte lui aussi
 *   g.mesure()          // { fps, p95, saccades, palier, appareil, batterie }
 *   g.renderer(renderer)                           // jeux three.js : ajoute appels de dessin et triangles à la mesure
 *   g.superRes(sr)                                 // jeux three.js : le palier pilote aussi la super-résolution (fx.superRes3d)
 *   g.panneau(true)                                // petit tableau de bord à l'écran (ou ouvrir le jeu avec ?gouv=1)
 *   g.surPalier(function (p, avant) { ... })       // être prévenu à chaque changement
 *   KwFX.sante()                                   // un bilan de santé de tout le moteur (version, modules, erreurs, palier, images/s)
 *
 * Règles : on descend vite (le pire 5 % dépasse 24 ms pendant 1,2 s), on ne remonte que lentement (8 s calmes, pas de remontée dans
 * les 15 s qui suivent une baisse), trois baisses en une minute verrouillent le palier (appareil qui chauffe). Le meilleur palier
 * tenu est retenu sur l'appareil, jeu par jeu. Batterie sous 20 % et non branchée : palier 3 au plus.
 * Chaque réglage passe par l'API publique du module concerné : si un module manque, il est simplement ignoré.
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX;
  if (!KwFX || !KwFX.extension) { if (global.console) console.error('KwFX Gouverneur : chargez kwelafe-fx.js (v5.2 ou plus) avant ce fichier.'); return; }
  if (KwFX.gouverneur && KwFX.gouverneur.version >= 5.6) return;

  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }

  var PALIERS = [
    { q: 0.3,  dpr: 1,    bloom: false, grain: 0,   aber: 0,   reverb: false, sr: 'performance', facteur: 0.3 },
    { q: 0.45, dpr: 1,    bloom: false, grain: 0,   aber: 0,   reverb: false, sr: 'performance', facteur: 0.45 },
    { q: 0.6,  dpr: 1.25, bloom: false, grain: 0,   aber: 0,   reverb: false, sr: 'equilibre',   facteur: 0.6 },
    { q: 0.8,  dpr: 1.5,  bloom: true,  grain: 0,   aber: 0.5, reverb: true,  sr: 'equilibre',   facteur: 0.8 },
    { q: 1,    dpr: 2,    bloom: true,  grain: 0.5, aber: 1,   reverb: true,  sr: 'auto',        facteur: 0.95 },
    { q: 1,    dpr: 2,    bloom: true,  grain: 1,   aber: 1,   reverb: true,  sr: 'auto',        facteur: 1 }
  ];

  function appareil() {
    var nav = global.navigator || {}, ua = nav.userAgent || '', coeurs = num(nav.hardwareConcurrency, 4), memoire = num(nav.deviceMemory, 4), gpu = '';
    try {
      var c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'); if (gl) { var ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : ''; var l = gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); }
    } catch (e) { /* rien */ }
    var iphone = /iPhone|iPod/i.test(ua), ipad = /iPad/i.test(ua) || (nav.platform === 'MacIntel' && num(nav.maxTouchPoints, 0) > 1);
    var logiciel = /swiftshader|llvmpipe|software|basic render/i.test(gpu), score = 0;
    score += coeurs >= 8 ? 2 : coeurs >= 6 ? 1 : coeurs <= 2 ? -1 : 0; score += memoire >= 8 ? 2 : memoire >= 4 ? 1 : memoire <= 1 ? -2 : 0;
    score += ipad ? 2 : iphone ? 1 : 0; score += num(global.devicePixelRatio, 1) >= 3 ? -1 : 0; if (logiciel) score -= 4;
    var palier = score >= 4 ? 'haut' : score >= 1 ? 'moyen' : 'bas';
    return { palier: palier, coeurs: coeurs, memoire: memoire, gpu: gpu, iphone: iphone, ipad: ipad, logiciel: logiciel, score: score };
  }

  function creer(fx, o) {
    o = o || {};
    var vie = fx._vie, m = fx.particules, app = appareil();
    var cle = 'kwfx-gouv-' + (fx.opt.jeu || (global.location ? global.location.pathname.split('/').filter(Boolean).slice(-2, -1)[0] : '') || 'jeu');
    var depart = app.palier === 'haut' ? 5 : app.palier === 'moyen' ? 4 : 2;
    try { var mem = parseInt(global.localStorage.getItem(cle), 10); if (mem >= 0 && mem <= 5) depart = Math.min(depart, mem); } catch (e) { /* rien */ }
    var G = { palier: borne(num(o.palier, depart), 0, 5), force: null, plafond: 5, vivant: true, batterie: null, ecoutes: [], renderer: null, sr: null, panneau: null, base: null };
    var tampon = new Float32Array(120), n = 0, i0 = 0, dernier = 0, lent = 0, calme = 0, derniereBaisse = -1e9, baisses = [], saccades = 0, verrou = false, rafId = null, ema = 16.7;

    /* Mode économie d'énergie d'iOS : l'écran est limité à 30 images/s, avec des images toutes de 33 ms. Ce n'est pas une lenteur : on ne baisse pas la qualité
       (sauf sur un appareil déjà jugé faible, où le même chiffre peut vouloir dire que le jeu n'y arrive pas). */
    function plafond30(L) { return app.palier !== 'bas' && ema > 30 && ema < 37 && L.p95 < 40 && L.fps >= 27; }
    function lire() {
      var t = tampon.subarray(0, Math.min(n, 120)), tri = Array.prototype.slice.call(t).sort(function (a, b) { return a - b; });
      var p95 = tri.length ? tri[Math.min(tri.length - 1, Math.floor(tri.length * 0.95))] : 16.7;
      return { fps: Math.round(1000 / Math.max(4, ema)), p95: Math.round(p95 * 10) / 10, saccades: saccades };
    }

    /* applique un palier à tout ce que le moteur et ses modules savent régler */
    function appliquer() {
      var p = Math.min(G.force != null ? G.force : G.palier, G.plafond), P = PALIERS[p];
      try {
        if (m) {
          m.qualiteMax = P.q; if (m.qualite > P.q) m.qualite = P.q;
          var dpr = Math.min(P.dpr, fx.opt.dprMax0 || 2); if (fx.opt.dprMax !== dpr) { fx.opt.dprMax = dpr; try { m.redim(); } catch (e) { /* rien */ } }
          if (m.rendu && 'bloom' in m.rendu) { if (G.base == null) G.base = { bloom: m.rendu.bloom }; m.rendu.bloom = P.bloom && G.base.bloom; }
        }
        var r = fx._rendu2d; if (r) { if (!G.baseRendu) { var e = r.etat(); G.baseRendu = { grain: e.grain || 0.045, aberration: e.aberration }; } r.regler({ grain: G.baseRendu.grain * P.grain, aberration: G.baseRendu.aberration * P.aber }); }
        var r3 = fx._rendu3d; if (r3) { if (!G.baseRendu3) { var e3 = r3.etat(); G.baseRendu3 = { grain: e3.grain, aberration: e3.aberration }; } r3.regler({ grain: G.baseRendu3.grain * P.grain, aberration: G.baseRendu3.aberration * P.aber }); }
        var mx = fx._mixage; if (mx && mx.reverbe) mx.reverbe(P.reverb);
        if (G.sr && G.sr.regler) G.sr.regler({ mode: P.sr });
      } catch (e) { /* un réglage qui échoue ne gêne jamais le jeu */ }
    }
    function changer(vers, cause) {
      vers = borne(vers, 0, 5); if (vers === G.palier) return;
      var avant = G.palier; G.palier = vers; appliquer();
      if (vers < avant) { var t = vie.maintenant(); derniereBaisse = t; baisses.push(t); baisses = baisses.filter(function (b) { return t - b < 60000; }); if (baisses.length >= 3 && !verrou) { verrou = true; G.plafond = Math.max(0, vers); } }
      else { try { global.localStorage.setItem(cle, String(G.palier)); } catch (e) { /* rien */ } }
      G.ecoutes.forEach(function (f) { try { f(G.palier, avant, cause); } catch (e) { /* rien */ } });
      if (G.panneau) majPanneau();
    }

    function image(t) {
      rafId = null; if (!G.vivant || fx._detruit) return;
      if (fx.enPause || document.hidden) { dernier = 0; calme = 0; lent = 0; rafId = vie.requestAnimationFrame(image); return; }
      if (dernier) {
        var d = t - dernier; if (d > 0 && d < 1000) {
          if (fx._v73image) { try { fx._v73image(d); } catch (e) { /* jamais bloquant */ } }   /* moteur V7.3 : même boucle, pas de seconde RAF */
          ema = ema * 0.9 + d * 0.1; tampon[i0] = d; i0 = (i0 + 1) % 120; n++; if (d > 50) saccades++;
          var L = lire(), maintenant = vie.maintenant();
          if (G.force == null && n > 30) {
            if ((L.p95 > 24 || ema > 22) && !plafond30(L)) { lent += d; calme = 0; if (lent > 1200) { lent = 0; changer(G.palier - (L.p95 > 45 ? 2 : 1), 'lent'); } }
            else { lent = Math.max(0, lent - d); if (L.fps >= 56 && L.p95 < 20) { calme += d; if (calme > 8000 && maintenant - derniereBaisse > 15000 && G.palier < G.plafond) { calme = 0; changer(G.palier + 1, 'calme'); } } else calme = Math.max(0, calme - d); }
          }
        }
      }
      dernier = t; rafId = vie.requestAnimationFrame(image);
    }

    /* batterie : sous 20 % et non branchée, on ne dépasse pas le palier 3 */
    try {
      if (global.navigator && navigator.getBattery) navigator.getBattery().then(function (b) {
        if (!G.vivant) return; G.batterie = b;
        function etat() { var faible = b.level < 0.2 && !b.charging; G.plafond = verrou ? G.plafond : (faible ? 3 : 5); if (G.palier > G.plafond) changer(G.plafond, 'batterie'); }
        etat(); b.addEventListener('levelchange', etat); b.addEventListener('chargingchange', etat);
      }).catch(function () { /* rien */ });
    } catch (e) { /* rien */ }

    function majPanneau() {
      if (!G.panneau) return; var L = lire(), r = G.renderer && G.renderer.info ? G.renderer.info.render : null;
      G.panneau.textContent = L.fps + ' i/s · p95 ' + L.p95 + ' ms · palier ' + G.palier + (G.force != null ? ' (fixé)' : '') + ' · ' + app.palier + (r ? ' · ' + r.calls + ' appels · ' + Math.round(r.triangles / 1000) + ' k△' : '');
    }

    var Gv = {
      palier: function () { return Math.min(G.force != null ? G.force : G.palier, G.plafond); },
      fixer: function (p) { G.force = p == null ? null : borne(Math.round(num(p, 5)), 0, 5); appliquer(); if (G.panneau) majPanneau(); return Gv; },
      facteur: function () { return PALIERS[Gv.palier()].facteur; },
      mesure: function () { var L = lire(); L.palier = Gv.palier(); L.appareil = { palier: app.palier, coeurs: app.coeurs, memoire: app.memoire, gpu: app.gpu, logiciel: app.logiciel }; L.batterie = G.batterie ? { niveau: Math.round(G.batterie.level * 100), branchee: G.batterie.charging } : null; L.plafond = G.plafond; L.verrou = verrou; if (G.renderer && G.renderer.info) { var r = G.renderer.info.render; L.dessin = { appels: r.calls, triangles: r.triangles }; } return L; },
      renderer: function (r) { G.renderer = r || null; return Gv; },
      superRes: function (sr) { G.sr = sr || null; appliquer(); return Gv; },
      surPalier: function (f) { if (typeof f === 'function') G.ecoutes.push(f); return Gv; },
      panneau: function (oui) {
        if (oui === false) { if (G.panneau) { G.panneau.remove(); G.panneau = null; } return Gv; }
        if (G.panneau) return Gv;
        var el = fx.calqueDiv('left:50%;top:6px;transform:translateX(-50%);padding:3px 10px;border-radius:10px;background:rgba(10,20,40,.72);color:#9CFFB8;font:600 11px/1.3 ui-monospace,Menlo,monospace;white-space:nowrap;z-index:2147483000');
        G.panneau = el; majPanneau(); G.pan = vie.setInterval(majPanneau, 500); return Gv;
      },
      appareil: function () { return { palier: app.palier, coeurs: app.coeurs, memoire: app.memoire, gpu: app.gpu, iphone: app.iphone, ipad: app.ipad, logiciel: app.logiciel }; },
      liberer: function () {
        if (!G.vivant) return; G.vivant = false; if (rafId != null) vie.cancelAnimationFrame(rafId); if (G.pan) vie.clearInterval(G.pan); if (G.panneau) G.panneau.remove();
        if (m) { m.qualiteMax = 1; } if (fx._gouverneur === Gv) fx._gouverneur = null;
      }
    };
    if (!fx.opt.dprMax0) fx.opt.dprMax0 = fx.opt.dprMax || 2;
    appliquer(); rafId = vie.requestAnimationFrame(image); fx._gouverneur = Gv;
    if (global.location && /[?&]gouv=1/.test(global.location.search)) Gv.panneau(true);
    return Gv;
  }

  KwFX.gouverneur = { version: 5.6, paliers: PALIERS.length };
  KwFX.extension('gouverneur', function (fx) {
    var G = null;
    fx.gouverneur = function (o) { if (!G) G = creer(fx, o); return G; };
    try { fx.gouverneur(); } catch (e) { /* le jeu continue */ }
  });
})(typeof window !== 'undefined' ? window : this);
