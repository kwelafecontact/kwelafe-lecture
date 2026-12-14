/*!
 * KwFX v5.4 « Sensation » — le « game feel » : ce qui fait qu'un geste est jouissif avant même qu'on voie le résultat.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Reprend les recettes des jeux d'action (secousse à traumatisme, coup de zoom à ressort, arrêt sur image, ralenti,
 * écrasement et étirement, retour haptique) et les branche toutes seules sur les événements de KwFX.
 *
 *   const s = fx.sensation();                       // déjà actif et automatique si le module est chargé
 *   s.secousse(.6)                                  // traumatisme 0..1 : plus il est grand, plus la secousse est forte (puis s'éteint seule)
 *   s.zoom(.5)                                      // coup de zoom : l'image « gonfle » puis revient en ressort
 *   s.arret(70)                                     // arrêt sur image (hit stop) de 70 ms
 *   s.ralenti(.35, 450)                             // le temps des particules passe à 35 % pendant 450 ms, puis revient en douceur
 *   s.ecraser(element, { k: .35, axe: 'y' })        // écrasement puis étirement, comme une balle qui touche le sol
 *   s.haptique('leger' | 'moyen' | 'fort' | 'succes' | 'erreur')
 *   s.impact(.8, { x, y })                          // le tout d'un coup : secousse + zoom + arrêt + haptique
 *   s.regler({ force: 1, auto: true, haptique: true }) ; s.etat() ; s.liberer()
 *
 * Automatique : bonne série longue, coupe, combo, pépite, erreur grave, niveau, victoire, record.
 * Respecte : secousses: false, reduireAnimations: true (tout coupé), public « petit » (moitié moins fort).
 * Utilise les propriétés CSS « translate », « rotate » et « scale » : le jeu garde son propre « transform ».
 * Retour haptique : vibration sur Android ; sur iPhone et Safari récent, un interrupteur invisible déclenche le petit « tic » du système
 * (Apple Books peut l'ignorer : le jeu reste identique, sans le retour tactile).
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX;
  if (!KwFX || !KwFX.extension) { if (global.console) console.error('KwFX Sensation : chargez kwelafe-fx.js (v5.2 ou plus) avant ce fichier.'); return; }
  if (KwFX.sensation && KwFX.sensation.version >= 5.4) return;

  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function lisse(t, g) { return Math.sin(t * 13.1 + g) * 0.5 + Math.sin(t * 7.7 + g * 1.7) * 0.3 + Math.sin(t * 21.3 + g * 0.6) * 0.2; }
  var PROPRIETES = (function () { try { return !!(global.CSS && CSS.supports && CSS.supports('translate', '1px') && CSS.supports('rotate', '1deg') && CSS.supports('scale', '1')); } catch (e) { return false; } })();

  var HAPTIQUES = { leger: [6], moyen: [14], fort: [26, 30, 26], succes: [12, 40, 12, 40, 28], erreur: [34, 30, 46] };

  function creer(fx, o) {
    o = o || {};
    var vie = fx._vie, m = fx.particules, reduit = !!fx.opt.reduireAnimations;
    var S = { force: borne(num(o.force, 1), 0, 2), auto: o.auto !== false, haptique: o.haptique !== false };
    var cible = o.cible || fx.cibleEcran(), avant = cible ? { t: cible.style.translate, r: cible.style.rotate, s: cible.style.scale, tr: cible.style.transform } : null;
    var trauma = 0, zoom = 0, vzoom = 0, graine = Math.random() * 100, tt = 0, boucle = null, vivant = true, dernier = 0, ralentiFin = 0;
    function echelle() { return S.force * (fx.opt.public === 'petit' ? 0.5 : 1) * (fx.opt.secousses === false || reduit ? 0 : 1); }

    function appliquer(dx, dy, rot, sc) {
      if (!cible) return;
      if (PROPRIETES) { cible.style.translate = (dx || dy) ? dx.toFixed(2) + 'px ' + dy.toFixed(2) + 'px' : ''; cible.style.rotate = rot ? rot.toFixed(3) + 'deg' : ''; cible.style.scale = sc !== 1 ? sc.toFixed(4) : ''; }
      else { var t = ''; if (dx || dy) t += 'translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px) '; if (rot) t += 'rotate(' + rot.toFixed(3) + 'deg) '; if (sc !== 1) t += 'scale(' + sc.toFixed(4) + ')'; cible.style.transform = (avant.tr ? avant.tr + ' ' : '') + t; }
    }
    function repos() {
      if (!cible) return;
      if (PROPRIETES) { cible.style.translate = avant.t || ''; cible.style.rotate = avant.r || ''; cible.style.scale = avant.s || ''; } else cible.style.transform = avant.tr || '';
    }
    function lancer() { if (boucle == null && vivant && !fx._detruit) boucle = vie.requestAnimationFrame(pas); }
    function pas(t) {
      boucle = null; if (!vivant || fx._detruit) return;
      var dt = dernier ? Math.min(0.05, (t - dernier) / 1000) : 0.016; dernier = t; if (fx.enPause) { dernier = 0; return; }
      tt += dt;
      trauma = Math.max(0, trauma - dt * 1.7);
      /* ressort du zoom : raideur 160, amortissement 13 (un seul petit dépassement, jamais de balancement) */
      vzoom += (-160 * zoom - 13 * vzoom) * dt; zoom += vzoom * dt;
      var a = trauma * trauma, e = echelle();
      var dx = lisse(tt * 9, graine) * 16 * a * e, dy = lisse(tt * 9, graine + 40) * 16 * a * e, rot = lisse(tt * 9, graine + 80) * 2.4 * a * e;
      var sc = 1 + zoom * 0.06 * e;
      appliquer(dx, dy, rot, sc);
      if (trauma > 0.002 || Math.abs(zoom) > 0.002 || Math.abs(vzoom) > 0.02) lancer();
      else { zoom = vzoom = 0; trauma = 0; repos(); dernier = 0; }
    }

    var Sn = {
      secousse: function (k) { if (echelle() <= 0) return Sn; trauma = Math.min(1, trauma + borne(num(k, 0.5), 0, 1)); lancer(); return Sn; },
      zoom: function (k) { if (echelle() <= 0) return Sn; vzoom += borne(num(k, 0.5), 0, 1) * 9; lancer(); return Sn; },
      arret: function (ms) { try { fx.hitStop(borne(num(ms, 70), 20, 220)); } catch (e) { /* rien */ } return Sn; },
      ralenti: function (facteur, ms) {
        if (reduit || fx.enPause || !m) return Sn; facteur = borne(num(facteur, 0.4), 0.1, 1); ms = borne(num(ms, 450), 80, 2500);
        m.tempsCible = facteur; ralentiFin = vie.maintenant() + ms;
        vie.setTimeout(function () { if (vie.maintenant() >= ralentiFin - 5 && !fx.fige && !fx.enPause && m) m.tempsCible = 1; }, ms);
        return Sn;
      },
      ecraser: function (el, p) {
        if (!el || !el.animate || reduit || echelle() <= 0) return Sn; p = p || {};
        var k = borne(num(p.k, 0.3), 0.05, 0.7) * echelle(), y = p.axe !== 'x', ms = borne(num(p.ms, 360), 120, 900);
        var sx = y ? 1 + k * 0.7 : 1 - k, sy = y ? 1 - k : 1 + k * 0.7, ex = y ? 1 - k * 0.35 : 1 + k * 0.25, ey = y ? 1 + k * 0.35 : 1 - k * 0.25;
        var f = PROPRIETES ? [{ scale: '1 1' }, { scale: sx + ' ' + sy, offset: 0.25 }, { scale: ex + ' ' + ey, offset: 0.6 }, { scale: '1 1' }]
          : [{ transform: 'scale(1,1)' }, { transform: 'scale(' + sx + ',' + sy + ')', offset: 0.25 }, { transform: 'scale(' + ex + ',' + ey + ')', offset: 0.6 }, { transform: 'scale(1,1)' }];
        vie.anime(el, f, { duration: ms, easing: 'cubic-bezier(.3,.7,.4,1)' }); return Sn;
      },
      haptique: function (type) {
        if (!S.haptique || reduit || fx.opt.vibrations === false) return Sn;
        var v = HAPTIQUES[type] || HAPTIQUES.leger; if (fx.opt.public === 'petit') v = v.slice(0, 1);
        try { if (global.navigator && navigator.vibrate) { navigator.vibrate(v); return Sn; } } catch (e) { /* rien */ }
        interrupteur(v.length > 1 ? 2 : 1); return Sn;
      },
      impact: function (k, p) {
        k = borne(num(k, 0.6), 0, 1); p = p || {};
        Sn.secousse(0.25 + 0.55 * k).zoom(0.2 + 0.7 * k); if (k > 0.35) Sn.arret(40 + 70 * k);
        Sn.haptique(k > 0.75 ? 'fort' : k > 0.4 ? 'moyen' : 'leger');
        if (m && p.x != null && p.y != null) { try { fx.lance('eclat', { x: p.x, y: p.y }, k * 0.6); } catch (e) { /* rien */ } }
        return Sn;
      },
      regler: function (p) { p = p || {}; if (p.force != null) S.force = borne(num(p.force, S.force), 0, 2); if (p.auto != null) S.auto = !!p.auto; if (p.haptique != null) S.haptique = !!p.haptique; return Sn; },
      etat: function () { return { force: S.force, auto: S.auto, haptique: S.haptique, traumatisme: Math.round(trauma * 100) / 100, zoom: Math.round(zoom * 1000) / 1000, proprietes: PROPRIETES, actif: echelle() > 0, ralenti: m ? m.tempsCible : 1 }; },
      liberer: function () {
        if (!vivant) return; vivant = false; if (boucle != null) vie.cancelAnimationFrame(boucle);
        repos(); if (sw && sw.parentNode) sw.remove();
        if (evOrig && fx.evenement === evAuto) fx.evenement = evOrig; if (secOrig && fx.secousse === secNeuve) fx.secousse = secOrig;
        if (fx._sensation === Sn) fx._sensation = null;
      }
    };

    /* retour haptique de secours : l'interrupteur système des navigateurs récents (iOS 17.4 et plus) fait « tic » à chaque bascule */
    var sw = null, lab = null;
    function interrupteur(n) {
      try {
        if (!sw) {
          lab = document.createElement('label'); lab.setAttribute('aria-hidden', 'true'); lab.style.cssText = 'position:fixed;left:-300px;top:-300px;width:1px;height:1px;opacity:0;pointer-events:none';
          sw = document.createElement('input'); sw.type = 'checkbox'; sw.setAttribute('switch', ''); sw.tabIndex = -1; lab.appendChild(sw); document.body.appendChild(lab); vie.root(lab);
        }
        for (var i = 0; i < n; i++) vie.setTimeout(function () { try { lab.click(); } catch (e) { /* rien */ } }, i * 70);
      } catch (e) { /* le jeu continue sans haptique */ }
    }

    /* secousse du moteur : même appel, mais à traumatisme */
    var secOrig = fx.secousse, secNeuve = function (k) { try { Sn.secousse(0.2 + 0.55 * borne(num(k, 0.5), 0, 1)); } catch (e) { /* rien */ } };
    fx.secousse = secNeuve;

    /* gestes automatiques */
    var evOrig = fx.evenement, evAuto = function (type, d) {
      var dec = evOrig.apply(fx, arguments);
      if (!S.auto || !vivant) return dec;
      try {
        var serie = dec && dec.serie || 0, pep = dec && dec.pepite;
        if (type === 'coupe' || type === 'trouve') { Sn.zoom(0.12 + Math.min(0.25, serie * 0.02)); Sn.haptique('leger'); }
        else if (type === 'bonne' && serie >= 5 && serie % 5 === 0) { Sn.zoom(0.3); Sn.haptique('moyen'); }
        else if (type === 'combo') { Sn.secousse(0.18 + Math.min(0.3, ((d && d.n) || 3) * 0.04)).zoom(0.35); }
        else if (type === 'erreur' && d && d.grave) { Sn.secousse(0.55); Sn.haptique('erreur'); }
        else if (type === 'niveau') { Sn.zoom(0.55); Sn.haptique('succes'); }
        else if (type === 'victoire' || type === 'record') { Sn.ralenti(0.45, 500).zoom(0.7).secousse(0.2); Sn.haptique('succes'); }
        if (pep && type !== 'pepite') { Sn.zoom(0.5); Sn.haptique('succes'); }
        if (type === 'pepite') { Sn.zoom(0.6).secousse(0.3).ralenti(0.4, 380); Sn.haptique('succes'); }
      } catch (e) { /* jamais bloquant */ }
      return dec;
    };
    fx.evenement = evAuto;
    fx._sensation = Sn; return Sn;
  }

  KwFX.sensation = { version: 5.4, haptiques: Object.keys(HAPTIQUES) };
  KwFX.extension('sensation', function (fx) {
    var S = null;
    fx.sensation = function (o) { if (!S) S = creer(fx, o); else if (o) S.regler(o); return S; };
    try { fx.sensation(); } catch (e) { /* le jeu continue */ }
  });
})(typeof window !== 'undefined' ? window : this);
