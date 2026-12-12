/*!
 * KwFX v5.5 « Mixaj » — la table de mixage : un son de jeu de studio, sans voix, avec les bruitages et ambiances existants.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Tous les sons de KwFX (synthétisés, ElevenLabs, sonothèque) passent désormais par une chaîne unique :
 *
 *   sons → bus (effets, ambiance, musique, interface) → réverbération en parallèle → compresseur → limiteur → sortie
 *
 *   const mx = fx.mixage();                         // actif et automatique dès que le module est chargé
 *   mx.piece('kaz' | 'grotte' | 'lagon' | 'foret' | 'plein-air' | 'cratere')    // acoustique du lieu : réverbération + brillance
 *   mx.volume('musique', .5, 1.2)                   // volume d'un bus (effets, ambiance, musique, interface), glissé en 1,2 s
 *   mx.duck(.45, { duree: 900 })                    // baisse l'ambiance et la musique pendant un moment fort, puis les rend en douceur
 *   mx.etouffer(true)                               // menu ou pause : le son devient sourd, comme derrière une porte ; false pour rendre
 *   mx.panoramique(x)                               // les prochains sons sont placés à gauche ou à droite selon x (en pixels)
 *   mx.bus('effets')                                // un nœud Web Audio où brancher ses propres sons : source.connect(mx.bus('effets'))
 *   mx.etat() ; mx.liberer()
 *
 * Automatique : les grands moments (pépite, niveau, victoire, combo) baissent l'ambiance et la musique un instant (ducking), la
 * pause étouffe le son, et le thème du jeu choisit l'acoustique (lagon → lagon, volcan → cratère, lontan → kaz, mystère → grotte).
 * Aucune voix : uniquement des bruitages, des ambiances et des musiques instrumentales (règle de la maison).
 * Le limiteur empêche toute saturation, même quand dix bruitages partent en même temps.
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX;
  if (!KwFX || !KwFX.extension) { if (global.console) console.error('KwFX Mixage : chargez kwelafe-fx.js (v5.2 ou plus) avant ce fichier.'); return; }
  if (KwFX.mixage && KwFX.mixage.version >= 5.5) return;

  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }

  var PIECES = {
    'plein-air': { reverb: 0.03, duree: 0.7, brillance: 16000 },
    kaz:         { reverb: 0.08, duree: 0.9, brillance: 11000 },
    foret:       { reverb: 0.11, duree: 1.4, brillance: 9000 },
    lagon:       { reverb: 0.1,  duree: 1.2, brillance: 12000 },
    cratere:     { reverb: 0.15, duree: 1.8, brillance: 7500 },
    grotte:      { reverb: 0.26, duree: 2.6, brillance: 5200 }
  };
  var PIECE_THEME = { lagon: 'lagon', volcan: 'cratere', lontan: 'kaz', mystere: 'grotte', noel: 'kaz', oiseaux: 'foret', flore: 'foret', fruits: 'plein-air', reunion: 'plein-air' };
  var BUS_NOMS = ['effets', 'ambiance', 'musique', 'interface'];
  var CATEGORIE_BUS = { musique: 'musique', ambiance: 'ambiance', reussite: 'effets', echec: 'effets', impact: 'effets', objets: 'effets', animaux: 'ambiance' };
  var GAINS = { effets: 1, ambiance: 0.9, musique: 0.8, interface: 0.8 };

  /* réponse impulsionnelle fabriquée par le code : bruit stéréo qui décroît, sans fichier à charger */
  function impulsion(ctx, duree) {
    var n = Math.max(1, Math.round(ctx.sampleRate * duree)), buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var c = 0; c < 2; c++) { var d = buf.getChannelData(c); for (var i = 0; i < n; i++) { var u = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - u, 2.4) * (i < 40 ? i / 40 : 1); } }
    return buf;
  }

  function creer(fx, o) {
    o = o || {};
    var vie = fx._vie, audio = fx.audio; if (!audio) return null;
    var M = { ctx: null, maitre: null, bus: {}, reverb: null, wet: null, filtre: null, comp: null, limiteur: null, piece: 'plein-air', pan: null, vivant: true, etouffe: false, duck: 0 };
    var reel = null;     /* destination matérielle de l'appareil */
    var vraiDestination = null;
    var theme = PIECE_THEME[fx.opt.theme] || 'plein-air';
    var timerDuck = null;

    function installer(ctx) {
      if (M.ctx === ctx || !ctx) return;
      M.ctx = ctx;
      /* la vraie destination (le getter est sur le prototype) ; on la mémorise avant de masquer ctx.destination */
      try { var desc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ctx), 'destination') || Object.getOwnPropertyDescriptor(global.BaseAudioContext && BaseAudioContext.prototype, 'destination'); reel = desc && desc.get ? desc.get.call(ctx) : ctx.destination; } catch (e) { reel = ctx.destination; }
      M.maitre = ctx.createGain(); M.maitre.gain.value = 1;
      M.filtre = ctx.createBiquadFilter(); M.filtre.type = 'lowpass'; M.filtre.frequency.value = 18000; M.filtre.Q.value = 0.5;
      M.comp = ctx.createDynamicsCompressor(); M.comp.threshold.value = -16; M.comp.knee.value = 14; M.comp.ratio.value = 5; M.comp.attack.value = 0.004; M.comp.release.value = 0.22;
      M.limiteur = ctx.createDynamicsCompressor(); M.limiteur.threshold.value = -2.5; M.limiteur.knee.value = 0; M.limiteur.ratio.value = 20; M.limiteur.attack.value = 0.001; M.limiteur.release.value = 0.08;
      M.reverb = ctx.createConvolver(); M.wet = ctx.createGain(); M.wet.gain.value = 0;
      BUS_NOMS.forEach(function (n) { var g = ctx.createGain(); g.gain.value = GAINS[n]; g.connect(M.maitre); M.bus[n] = g; });
      M.maitre.connect(M.filtre); M.filtre.connect(M.comp);
      M.maitre.connect(M.reverb); M.reverb.connect(M.wet); M.wet.connect(M.comp);
      M.comp.connect(M.limiteur); M.limiteur.connect(reel);
      /* tout ce qui se branche sur ctx.destination passe désormais par la table de mixage */
      try {
        Object.defineProperty(ctx, 'destination', { configurable: true, get: function () { return sortie(null); } });
      } catch (e) { /* si le navigateur refuse, les sons passent comme avant */ }
      appliquerPiece(M.piece, 0);
    }

    /* le point d'entrée d'un son : un bus et, si un panoramique est demandé, un panneau stéréo propre à ce son */
    function sortie(nomBus) {
      var b = M.bus[nomBus] || M.bus.effets;
      if (M.pan != null && M.ctx && M.ctx.createStereoPanner) { try { var p = M.ctx.createStereoPanner(); p.pan.value = M.pan; p.connect(b); return p; } catch (e) { /* rien */ } }
      return b;
    }
    audio.sortie = function (ctx, categorie) { installer(ctx); return sortie(CATEGORIE_BUS[categorie] || 'effets'); };

    function appliquerPiece(nom, ms) {
      var p = PIECES[nom] || PIECES['plein-air']; M.piece = PIECES[nom] ? nom : 'plein-air'; if (!M.ctx) return;
      try { M.reverb.buffer = impulsion(M.ctx, p.duree); } catch (e) { /* rien */ }
      var t = M.ctx.currentTime, d = Math.max(0.01, (ms == null ? 600 : ms) / 1000);
      M.wet.gain.cancelScheduledValues(t); M.wet.gain.setTargetAtTime(M.reverbeOn === false ? 0 : p.reverb, t, d / 3);
      if (!M.etouffe) { M.filtre.frequency.cancelScheduledValues(t); M.filtre.frequency.setTargetAtTime(p.brillance, t, d / 3); }
    }

    /* installation dès qu'un contexte audio existe (ou tout de suite si le moteur en a déjà un) */
    if (audio.ctx) installer(audio.ctx);
    else {
      var pret = audio.pret, contexte = audio.contexteSilencieux;
      audio.pret = function () { var c = pret.apply(this, arguments); if (c) installer(c); return c; };
      audio.contexteSilencieux = function () { var c = contexte.apply(this, arguments); if (c) installer(c); return c; };
    }

    var X = {
      piece: function (nom, ms) { if (nom === undefined) return M.piece; appliquerPiece(nom, ms); return X; },
      volume: function (nomBus, v, duree) {
        var g = M.bus[nomBus]; if (!g || !M.ctx) { GAINS[nomBus] = borne(num(v, 1), 0, 1.5); return X; }
        var t = M.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t);
        g.gain.linearRampToValueAtTime(borne(num(v, 1), 0, 1.5), t + Math.max(0.02, num(duree, 0.1))); return X;
      },
      duck: function (profondeur, p) {
        if (!M.ctx) return X; p = p || {}; var k = borne(num(profondeur, 0.5), 0, 0.95), dur = borne(num(p.duree, 900), 150, 6000) / 1000, t = M.ctx.currentTime;
        ['ambiance', 'musique'].forEach(function (n) { var g = M.bus[n]; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(GAINS[n] * (1 - k), t + 0.06); g.gain.linearRampToValueAtTime(GAINS[n], t + 0.06 + dur); });
        M.duck = k; vie.clearTimeout(timerDuck); timerDuck = vie.setTimeout(function () { M.duck = 0; }, (dur + 0.06) * 1000); return X;
      },
      etouffer: function (oui) {
        M.etouffe = oui !== false; if (!M.ctx) return X; var t = M.ctx.currentTime, p = PIECES[M.piece];
        M.filtre.frequency.cancelScheduledValues(t); M.filtre.frequency.setTargetAtTime(M.etouffe ? 650 : p.brillance, t, 0.08);
        M.maitre.gain.cancelScheduledValues(t); M.maitre.gain.setTargetAtTime(M.etouffe ? 0.7 : 1, t, 0.1); return X;
      },
      panoramique: function (x) {
        if (x == null) { M.pan = null; return X; }
        var l = (fx.taille && fx.taille().l) || global.innerWidth || 1; M.pan = borne((num(x, l / 2) / l) * 2 - 1, -0.85, 0.85) * 0.8; return X;
      },
      /* réverbération allumée ou coupée (le gouverneur la coupe sur les appareils lents : la convolution coûte du processeur) */
      reverbe: function (oui) { M.reverbeOn = oui !== false; if (!M.ctx) return X; var t = M.ctx.currentTime; M.wet.gain.cancelScheduledValues(t); M.wet.gain.setTargetAtTime(M.reverbeOn ? PIECES[M.piece].reverb : 0, t, 0.2); return X; },
      bus: function (nom) { return (M.bus[nom] || M.bus.effets) || null; },
      etat: function () { return { actif: !!M.ctx, piece: M.piece, etouffe: M.etouffe, duck: M.duck, reverb: M.wet ? (M.reverbeOn === false ? 0 : PIECES[M.piece].reverb) : 0, reverbReel: M.wet ? Math.round(M.wet.gain.value * 100) / 100 : 0, contexte: M.ctx ? M.ctx.state : 'aucun', reduction: M.comp ? Math.round(M.comp.reduction * 10) / 10 : 0, limiteur: M.limiteur ? Math.round(M.limiteur.reduction * 10) / 10 : 0, bus: BUS_NOMS.map(function (n) { return n + ':' + (M.bus[n] ? Math.round(M.bus[n].gain.value * 100) / 100 : GAINS[n]); }) }; },
      liberer: function () {
        if (!M.vivant) return; M.vivant = false; vie.clearTimeout(timerDuck);
        if (evOrig && fx.evenement === evAuto) fx.evenement = evOrig; if (pauseOrig && fx.pause === pauseAuto) fx.pause = pauseOrig; if (repOrig && fx.reprendre === repAuto) fx.reprendre = repOrig;
        try { if (M.ctx) delete M.ctx.destination; } catch (e) { /* rien */ }
        try { [M.maitre, M.filtre, M.comp, M.limiteur, M.reverb, M.wet].forEach(function (n) { if (n) n.disconnect(); }); BUS_NOMS.forEach(function (n) { if (M.bus[n]) M.bus[n].disconnect(); }); } catch (e) { /* rien */ }
        audio.sortie = null; if (fx._mixage === X) fx._mixage = null;
      }
    };

    /* gestes automatiques : ducking sur les grands moments, panoramique selon x */
    var evOrig = fx.evenement, evAuto = function (type, d) {
      var x = d && (d.x != null ? d.x : d.element && d.element.getBoundingClientRect ? (function (r) { return r.left + r.width / 2; })(d.element.getBoundingClientRect()) : null);
      if (x != null) X.panoramique(x);
      var dec; try { dec = evOrig.apply(fx, arguments); } finally { M.pan = null; }
      try { if (type === 'pepite' || type === 'victoire' || type === 'niveau' || type === 'record') X.duck(0.5, { duree: 1100 }); else if (type === 'combo') X.duck(0.3, { duree: 600 }); } catch (e) { /* rien */ }
      return dec;
    };
    fx.evenement = evAuto;
    var pauseOrig = fx.pause, pauseAuto = function () { var r = pauseOrig.apply(fx, arguments); try { X.etouffer(true); } catch (e) { /* rien */ } return r; };
    var repOrig = fx.reprendre, repAuto = function () { var r = repOrig.apply(fx, arguments); try { X.etouffer(false); } catch (e) { /* rien */ } return r; };
    fx.pause = pauseAuto; fx.reprendre = repAuto;
    M.piece = theme; fx._mixage = X; return X;
  }

  KwFX.mixage = { version: 5.5, pieces: Object.keys(PIECES), bus: BUS_NOMS.slice() };
  KwFX.extension('mixage', function (fx) {
    var X = null;
    fx.mixage = function (o) { if (!X) X = creer(fx, o); return X; };
    try { fx.mixage(); } catch (e) { /* le jeu continue avec les sons d'origine */ }
  });
})(typeof window !== 'undefined' ? window : this);
