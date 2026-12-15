/*!
 * KwFX Banc v1.0 « Banc d'essai » : mesurer la fluidité réelle d'un jeu sur l'appareil qui le joue.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Ouvrir le jeu avec ?banc=1 : un petit encadré mesure les images par seconde, le pire 5 % des images (p95), les saccades,
 * donne les informations de l'appareil et du processeur graphique, et peut tester automatiquement chaque niveau de KwFX Cinéma
 * (3, 2, 1, 0) pendant quelques secondes chacun. Le rapport se copie d'un toucher pour être collé dans une conversation.
 *
 *   const B = KwFX_BANC.installer({ cine: host.cine, renderer, nom: 'Paille-en-queue' });   // sans ?banc=1 : ne fait rien
 *   B.image()   // à appeler à chaque image (facultatif : le banc se branche sinon sur requestAnimationFrame)
 *   option position : chaîne CSS (ex. 'left:90px;bottom:4px;') ; on peut aussi tirer l'encadré au doigt
 *   B.rapport() // texte du rapport    B.tester() // lance le test automatique    B.liberer()
 *
 * L'encadré est petit, à gauche au tiers de la hauteur (zone libre des jeux), loin des bords utiles, et ne prend aucun toucher hors de ses boutons.
 * Rien n'est envoyé nulle part : le rapport reste sur l'appareil jusqu'à ce que la personne le copie.
 * Non Stable. C'est l'outil qui permettra de prouver (ou non) la fluidité sur iPhone et iPad : il ne la prouve pas lui-même.
 */
(function (global) {
  'use strict';
  var VERSION = '1.0';

  function moyenne(a) { if (!a.length) return 0; var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
  function percentile(a, p) {
    if (!a.length) return 0;
    var b = a.slice().sort(function (x, y) { return x - y; });
    var i = Math.min(b.length - 1, Math.max(0, Math.ceil(p * b.length) - 1));
    return b[i];
  }
  // statistiques d'une série de durées d'image (millisecondes)
  function stats(durees) {
    var d = durees.filter(function (x) { return isFinite(x) && x > 0 && x < 2000; });
    if (!d.length) return { images: 0, fps: 0, moyenneMs: 0, p50: 0, p95: 0, p99: 0, pire: 0, saccades: 0, tauxSaccades: 0 };
    var m = moyenne(d), p50 = percentile(d, 0.5);
    var sacc = d.filter(function (x) { return x > Math.max(33.4, p50 * 2); }).length;
    return { images: d.length, fps: m > 0 ? 1000 / m : 0, moyenneMs: m, p50: p50, p95: percentile(d, 0.95), p99: percentile(d, 0.99), pire: Math.max.apply(null, d), saccades: sacc, tauxSaccades: sacc / d.length };
  }
  // verdict simple, lisible par tout le monde
  function verdict(s) {
    if (!s || s.images < 30) return 'mesure trop courte';
    if (s.fps >= 55 && s.p95 <= 22) return 'très fluide';
    if (s.fps >= 40 && s.p95 <= 33) return 'fluide';
    if (s.fps >= 25) return 'jouable, un peu lourd';
    return 'trop lourd : baisser la qualité';
  }
  function arrondi(v, n) { var k = Math.pow(10, n == null ? 1 : n); return Math.round(v * k) / k; }
  function ligne(nom, s) { return nom + ' : ' + arrondi(s.fps, 1) + ' i/s, moy ' + arrondi(s.moyenneMs, 1) + ' ms, p95 ' + arrondi(s.p95, 1) + ' ms, pire ' + arrondi(s.pire, 0) + ' ms, saccades ' + s.saccades + '/' + s.images + ' (' + verdict(s) + ')'; }

  function infosAppareil(renderer) {
    var n = global.navigator || {}, sc = global.screen || {}, i = { agent: String(n.userAgent || '').slice(0, 160), coeurs: n.hardwareConcurrency || null, memoireGo: n.deviceMemory || null, ecran: (sc.width || 0) + 'x' + (sc.height || 0), ratio: global.devicePixelRatio || 1, fenetre: (global.innerWidth || 0) + 'x' + (global.innerHeight || 0), gpu: null, webgl: null, tactile: !!(n.maxTouchPoints > 0), batterie: null };
    try {
      var gl = renderer && renderer.getContext ? renderer.getContext() : null;
      if (gl) {
        i.webgl = gl.getParameter(gl.VERSION);
        var ext = gl.getExtension('WEBGL_debug_renderer_info');
        i.gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
        i.texMax = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      }
    } catch (e) {}
    return i;
  }
  function logiciel(i) {
    var g = String(i.gpu || '').toLowerCase();
    return /swiftshader|llvmpipe|software|softpipe/.test(g);
  }

  function texteRapport(R) {
    var L = [];
    L.push('KwFX Banc ' + VERSION + ' · ' + (R.nom || 'jeu') + ' · ' + R.date);
    var a = R.appareil;
    L.push('Appareil : ' + a.ecran + ' (ratio ' + a.ratio + '), fenêtre ' + a.fenetre + ', coeurs ' + (a.coeurs || '?') + ', mémoire ' + (a.memoireGo || '?') + ' Go, tactile ' + (a.tactile ? 'oui' : 'non'));
    L.push('Graphique : ' + (a.gpu || '?') + ' · ' + (a.webgl || '?'));
    if (R.logiciel) L.push('ATTENTION : rendu logiciel (sans carte graphique) : ces chiffres ne disent rien de l\'iPhone ou de l\'iPad.');
    L.push('Cinéma : ' + (R.cine ? 'niveau ' + R.cine.niveau + (R.cine.adaptatif ? ' (adaptatif)' : ' (fixe)') + (R.cine.fxaa ? ', FXAA' : '') : 'absent'));
    if (R.libre) L.push(ligne('Mesure libre', R.libre));
    if (R.niveaux && R.niveaux.length) { L.push('Test par niveau :'); R.niveaux.forEach(function (n) { L.push('  ' + ligne('niveau ' + n.niveau, n.stats)); }); if (R.conseil != null) L.push('Niveau conseillé sur cet appareil : ' + R.conseil); }
    L.push('Statut : non Stable, mesure ponctuelle.');
    return L.join('\n');
  }

  // le niveau le plus riche qui reste « fluide » (≥ 40 i/s et p95 ≤ 33 ms) ; sinon le plus bas mesuré
  function conseiller(niveaux) {
    var ok = niveaux.filter(function (n) { return n.stats.images >= 30 && n.stats.fps >= 40 && n.stats.p95 <= 33; }).map(function (n) { return n.niveau; });
    if (ok.length) return Math.max.apply(null, ok);
    var tous = niveaux.map(function (n) { return n.niveau; });
    return tous.length ? Math.min.apply(null, tous) : null;
  }

  function installer(o) {
    o = o || {};
    var Q = null; try { Q = new URLSearchParams(global.location ? global.location.search : ''); } catch (e) { Q = null; }
    var voulu = o.force === true || (Q && Q.get('banc') === '1');
    var inerte = { actif: false, image: function () {}, rapport: function () { return ''; }, tester: function () {}, liberer: function () {}, etat: function () { return { actif: false }; } };
    if (!voulu || !global.document) return inerte;

    var cine = o.cine || null, renderer = o.renderer || null;
    var vivant = true, tPrec = 0, fenetre = [], libre = [], mesure = null, rafId = 0, auto = false, resultatNiveaux = [], el = null, txt = null, rapportCourant = null;
    var appareil = infosAppareil(renderer);

    function image(now) {
      if (!vivant) return;
      now = now || ((global.performance && performance.now) ? performance.now() : Date.now());
      if (tPrec) {
        var d = now - tPrec;
        if (d > 0 && d < 2000) { fenetre.push(d); if (fenetre.length > 120) fenetre.shift(); libre.push(d); if (libre.length > 3600) libre.shift(); if (mesure) mesure.push(d); }
      }
      tPrec = now;
    }
    function boucle(t) { image(t); if (vivant && !o.manuel) rafId = global.requestAnimationFrame(boucle); }
    if (!o.manuel && global.requestAnimationFrame) rafId = global.requestAnimationFrame(boucle);

    function construireRapport() {
      var d = new Date();
      rapportCourant = { nom: o.nom, date: d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC', appareil: appareil, logiciel: logiciel(appareil), cine: cine && cine.etat ? cine.etat() : null, libre: stats(libre), niveaux: resultatNiveaux, conseil: resultatNiveaux.length ? conseiller(resultatNiveaux) : null };
      return texteRapport(rapportCourant);
    }

    // ---------- l'encadré ----------
    function ui() {
      var D = global.document;
      el = D.createElement('div');
      el.setAttribute('data-kwfx-banc', '1');
      el.style.cssText = 'position:fixed;'+(o.position||'left:max(14px,env(safe-area-inset-left));top:34%;')+'z-index:2147483000;font:12px/1.35 system-ui,-apple-system,sans-serif;color:#fff;background:rgba(16,24,32,.82);border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:6px 8px;max-width:min(230px,60vw);pointer-events:auto;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);';
      txt = D.createElement('div'); txt.style.cssText = 'white-space:pre-wrap;font-variant-numeric:tabular-nums;'; el.appendChild(txt);
      var rang = D.createElement('div'); rang.style.cssText = 'display:flex;gap:6px;margin-top:5px;flex-wrap:wrap;';
      function bouton(t, f) { var b = D.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = 'min-height:30px;padding:3px 9px;border-radius:8px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.12);color:#fff;font:inherit;'; b.addEventListener('click', function (e) { e.stopPropagation(); f(); }); rang.appendChild(b); return b; }
      bouton('Tester', function () { tester(); });
      bouton('Copier', function () { copier(); });
      bouton('Fermer', function () { liberer(); });
      el.appendChild(rang);
      el.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
      // déplacement au doigt ou à la souris en tirant sur le texte : l'encadré ne gêne jamais longtemps
      var dep = null; txt.style.touchAction = 'none'; txt.style.cursor = 'grab';
      txt.addEventListener('pointerdown', function (e) { var r = el.getBoundingClientRect(); dep = { dx: e.clientX - r.left, dy: e.clientY - r.top }; try { txt.setPointerCapture(e.pointerId); } catch (x) {} e.stopPropagation(); });
      txt.addEventListener('pointermove', function (e) { if (!dep) return; el.style.left = Math.max(0, Math.min((global.innerWidth || 800) - 60, e.clientX - dep.dx)) + 'px'; el.style.top = Math.max(0, Math.min((global.innerHeight || 600) - 40, e.clientY - dep.dy)) + 'px'; el.style.bottom = 'auto'; el.style.right = 'auto'; e.stopPropagation(); });
      var fin = function (e) { dep = null; if (e && e.stopPropagation) e.stopPropagation(); };
      txt.addEventListener('pointerup', fin); txt.addEventListener('pointercancel', fin);
      D.body.appendChild(el);
    }
    function maj() {
      if (!vivant || !txt) return;
      var s = stats(fenetre), n = cine && cine.niveau ? cine.niveau() : null;
      var l = arrondi(s.fps, 0) + ' i/s · p95 ' + arrondi(s.p95, 0) + ' ms' + (n != null ? ' · niveau ' + n : '');
      if (logiciel(appareil)) l += '\n(rendu logiciel)';
      if (auto) l += '\nTest en cours…';
      else if (resultatNiveaux.length) l += '\nConseil : niveau ' + conseiller(resultatNiveaux);
      txt.textContent = l;
    }
    var timerUi = global.setInterval(maj, 500);

    function copier() {
      var t = construireRapport();
      var fin = function (ok) { if (txt) txt.textContent = ok ? 'Rapport copié.' : 'Copie impossible : le rapport est dans la console.'; if (!ok && global.console) console.log(t); };
      try {
        if (global.navigator && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { fin(true); }, function () { fin(false); });
        else { var ta = global.document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0;'; global.document.body.appendChild(ta); ta.select(); var ok = global.document.execCommand('copy'); ta.remove(); fin(ok); }
      } catch (e) { fin(false); }
      return t;
    }

    // ---------- test automatique : chaque niveau Cinéma pendant quelques secondes ----------
    function tester(opts) {
      opts = opts || {};
      if (auto || !cine || !cine.niveau) return Promise.resolve(null);
      auto = true; resultatNiveaux = [];
      var duree = opts.dureeMs || 4000, attente = opts.attenteMs || 900;
      var avant = cine.niveau(), etatAvant = cine.etat ? cine.etat() : null;
      var niveaux = opts.niveaux || [3, 2, 1, 0];
      var dormir = function (ms) { return new Promise(function (r) { global.setTimeout(r, ms); }); };
      return niveaux.reduce(function (p, n) {
        return p.then(function () {
          if (!vivant) return;
          cine.niveau(n);
          return dormir(attente).then(function () { mesure = []; return dormir(duree); }).then(function () { resultatNiveaux.push({ niveau: n, stats: stats(mesure) }); mesure = null; });
        });
      }, Promise.resolve()).then(function () {
        if (etatAvant && etatAvant.adaptatif) cine.niveau(null); else cine.niveau(avant);
        auto = false; maj();
        var t = construireRapport(); if (global.console) console.log(t);
        return rapportCourant;
      });
    }

    function liberer() {
      vivant = false;
      try { if (rafId && global.cancelAnimationFrame) global.cancelAnimationFrame(rafId); global.clearInterval(timerUi); if (el && el.parentNode) el.parentNode.removeChild(el); } catch (e) {}
      el = txt = null;
    }
    try { ui(); } catch (e) { if (global.console) console.warn('KwFX Banc : encadré indisponible.', e); }

    return { actif: true, version: VERSION, image: image, rapport: construireRapport, tester: tester, copier: copier, liberer: liberer, etat: function () { return { actif: vivant, auto: auto, fenetre: stats(fenetre), niveaux: resultatNiveaux, appareil: appareil }; } };
  }

  var SAVOIR = {
    sujet: 'banc d\'essai de fluidité', version: '1.0', date: '2026-12-06', moduleNom: 'kwelafe-fx-banc.js',
    resume: 'Ouvrir un jeu avec ?banc=1 affiche les images par seconde, le p95 et les saccades, teste chaque niveau de qualité et produit un rapport à copier. C\'est la seule façon de savoir ce que vaut un jeu sur un vrai iPhone ou iPad.',
    types: [
      { id: 'mesure', nom: 'Mesure libre', regle: 'Images par seconde, durée moyenne, p95 (le pire 5 % des images), saccades (images plus de deux fois plus longues que la médiane).' },
      { id: 'niveaux', nom: 'Test par niveau', regle: 'Chaque niveau de KwFX Cinéma (3, 2, 1, 0) pendant quelques secondes ; le niveau conseillé est le plus riche qui reste à 40 i/s et p95 sous 33 ms.' },
      { id: 'rapport', nom: 'Rapport', regle: 'Texte court à coller dans une conversation : appareil, processeur graphique, niveaux, verdicts. Rien n\'est envoyé automatiquement.' }
    ],
    regles: ['Mesurer sur l\'appareil réel, en jouant normalement, écran allumé et batterie non économe.', 'Un rendu logiciel (SwiftShader) est signalé : ses chiffres ne comptent pas pour iPhone ou iPad.', 'L\'encadré reste petit et loin des bords utiles.'],
    pieges: ['Safari plafonne à 60 i/s et peut passer à 30 en économie d\'énergie.', 'Une mesure de quelques secondes ne remplace pas un test de longue durée (chauffe de l\'appareil).']
  };

  var API = { version: VERSION, installer: installer, stats: stats, verdict: verdict, conseiller: conseiller, texteRapport: texteRapport, infosAppareil: infosAppareil, savoir: SAVOIR };
  global.KwFX_BANC = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) {} }
})(typeof window !== 'undefined' ? window : globalThis);
