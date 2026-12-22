/*!
 * KwFX Beauté v1.0 « Zoli » : la couche de beauté prête à brancher dans n'importe quel jeu Kwélafé (carte, DOM ou canvas 2D)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX, né de l'audit « Qu'est-ce qui rendrait mes jeux plus beaux ? » (6 décembre 2026). Aucune dépendance, aucune image à charger.
 * Tout est posé SOUS l'interface du jeu (z-index 2 par défaut) : les boutons, textes et écrans d'affiche restent nets et ne sont jamais recouverts.
 *
 *   var B = KwFX_BEAUTE.installer({ heure: 'reelle', vue: 'dessus' | 'ciel', petales: true, vie: true, toucher: true, haptique: true });
 *        // ou, avec le moteur chargé :  var B = fx.beaute({ ... })
 *   B.heure(18.2)                    // lumière : aube, jour, heure dorée, crépuscule, nuit (fondu doux) ; 'reelle' suit l'horloge de l'appareil
 *   B.haptique('leger' | 'moyen' | 'fort' | 'succes' | 'erreur')     // vibration (Android) ou petit « tic » système (iPhone, Safari récent)
 *   B.sons(true)                     // ambiance synthétisée très douce (alizé, tec-tec le jour, criquets la nuit), sans voix ; à brancher sur le bouton son du jeu
 *   B.cartePostale({ source: canvas, titre, legende }).then(blob => B.partager(blob, 'carte.jpg'))     // une carte postale à garder et à envoyer
 *   B.regler({ vie, petales, toucher, haptique, intensite })   // intensite 0..2 : force de la lumière (1 par défaut)
 *   B.etat() ; B.liberer()
 *   ?beaute=0 dans l'adresse coupe tout ; ?heure=18.5 force l'heure (essais).
 *
 * Ce qui est dessiné : lumière selon l'heure (voile + lueur), papillons timides, paille-en-queue qui passe, pétales portés par le vent,
 * ombres de nuages, étoiles et Croix du Sud (vue « ciel » la nuit), éclat de pétales à chaque toucher, qualité qui s'adapte seule.
 * Respect : aucune récompense cachée, aucun minuteur, aucune voix, aucune pub. La qualité baisse toute seule si l'appareil est lent.
 */
(function (global) {
  'use strict';
  var doc = global.document;
  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function essaye(f) { try { return f(); } catch (e) { return null; } }

  /* ================================================================ la lumière selon l'heure */
  /* [heure, voile multiplicateur r,g,b,a, lueur douce r,g,b,a] : le voile assombrit et teinte, la lueur réchauffe (lumière douce) */
  var CLES = [
    [0,    10, 24, 72, 0.34,   150, 180, 255, 0.10],
    [4.8,  18, 30, 80, 0.30,   150, 180, 255, 0.08],
    [5.8, 255, 170, 150, 0.14, 255, 140, 110, 0.38],
    [7,   255, 225, 190, 0.06, 255, 200, 140, 0.20],
    [8.5, 255, 255, 255, 0,    255, 255, 255, 0],
    [15.5, 255, 255, 255, 0,   255, 255, 255, 0],
    [16.8, 255, 220, 170, 0.05, 255, 190, 100, 0.24],
    [17.8, 255, 185, 120, 0.15, 255, 140, 50, 0.48],
    [18.7, 120, 60, 130, 0.26, 255, 100, 90, 0.38],
    [19.5, 24, 36, 96, 0.30,   150, 180, 255, 0.10],
    [21,   10, 24, 72, 0.34,   150, 180, 255, 0.10],
    [24,   10, 24, 72, 0.34,   150, 180, 255, 0.10]
  ];
  function lumiere(h, k) {
    k = k == null ? 1 : borne(num(k, 1), 0, 2);
    h = ((num(h, 12) % 24) + 24) % 24;
    var i = 0; while (i < CLES.length - 2 && h > CLES[i + 1][0]) i++;
    var a = CLES[i], b = CLES[i + 1], t = borne((h - a[0]) / (b[0] - a[0]), 0, 1), r = [];
    for (var q = 1; q < 9; q++) r.push(lerp(a[q], b[q], t));
    r[3] = borne(r[3] * k, 0, 0.5); r[7] = borne(r[7] * k, 0, 0.6);
    function c(o) { return 'rgba(' + Math.round(r[o]) + ',' + Math.round(r[o + 1]) + ',' + Math.round(r[o + 2]) + ',' + (Math.round(r[o + 3] * 1000) / 1000) + ')'; }
    var jour = lisse(5.8, 7.2, h) * (1 - lisse(18.2, 19.4, h));
    return { heure: h, voile: c(0), lueur: c(4), voileAlpha: r[3], lueurAlpha: r[7], jour: jour, nuit: 1 - jour, dore: lisse(16.5, 17.8, h) * (1 - lisse(18.4, 19, h)) };
  }
  function heureReelle() { var d = new Date(); return d.getHours() + d.getMinutes() / 60; }
  function heureUrl() { var m = global.location && /[?&]heure=([0-9.]+)/.exec(global.location.search || ''); return m ? num(m[1], null) : null; }

  /* ================================================================ le lambrequin (frise de case créole) */
  function lambrequin(g, x, y, w, h, couleurs, sens) {
    couleurs = couleurs || ['#1b4fc4', '#e0703a', '#ffc53d', '#2f9e44']; sens = sens || 1;
    var n = Math.max(3, Math.round(w / (h * 0.9))), pas = w / n;
    g.save();
    for (var i = 0; i < n; i++) {
      var x0 = x + i * pas, cx = x0 + pas / 2, c = couleurs[i % couleurs.length];
      g.fillStyle = c; g.beginPath();
      if (sens > 0) { g.moveTo(x0, y); g.lineTo(x0 + pas, y); g.lineTo(x0 + pas, y + h * 0.55); g.quadraticCurveTo(x0 + pas, y + h, cx, y + h); g.quadraticCurveTo(x0, y + h, x0, y + h * 0.55); }
      else { g.moveTo(x0, y + h); g.lineTo(x0 + pas, y + h); g.lineTo(x0 + pas, y + h * 0.45); g.quadraticCurveTo(x0 + pas, y, cx, y); g.quadraticCurveTo(x0, y, x0, y + h * 0.45); }
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,244,220,.92)'; g.beginPath();
      var dy = sens > 0 ? y + h * 0.42 : y + h * 0.58, r = Math.min(pas, h) * 0.17;
      g.moveTo(cx, dy - r * 1.5); g.lineTo(cx + r, dy); g.lineTo(cx, dy + r * 1.5); g.lineTo(cx - r, dy); g.closePath(); g.fill();
    }
    g.restore();
  }

  /* ================================================================ dessins du décor vivant (vue de dessus) */
  var COUL_PAPILLON = [['#ffc53d', '#ff9a52'], ['#ff7aa8', '#ffd1e8'], ['#ffffff', '#cfe4fb'], ['#7ad0ff', '#2f8cf0']];
  var COUL_PETALE = [['#ff4fa3', '#c2187a'], ['#fff1c1', '#f7b267'], ['#e2362b', '#ff7b54'], ['#ffffff', '#ffd1e8'], ['#ffbe0b', '#fb5607']];
  function dessinePapillon(g, x, y, ang, t, ph, coul, s, alpha) {
    var f = Math.abs(Math.sin(t * 15 + ph)), ww = (2.5 + 7 * f) * s, hh = 7 * s;
    g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(ang + Math.PI / 2);
    g.strokeStyle = 'rgba(22,49,95,.75)'; g.lineWidth = 0.9;
    g.fillStyle = coul[1];
    g.beginPath(); g.ellipse(-ww * 0.55, 3 * s, ww * 0.8, hh * 0.6, 0.5, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(ww * 0.55, 3 * s, ww * 0.8, hh * 0.6, -0.5, 0, 7); g.fill(); g.stroke();
    g.fillStyle = coul[0];
    g.beginPath(); g.ellipse(-ww * 0.6, -2 * s, ww, hh, -0.45, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(ww * 0.6, -2 * s, ww, hh, 0.45, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#16315f'; g.lineWidth = 1.6 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -6 * s); g.lineTo(0, 7 * s); g.stroke();
    g.restore();
  }
  function dessineOiseau(g, x, y, ang, t, u, alpha) {
    var w = Math.sin(t * 3.4) * 4;
    g.save(); g.globalAlpha = alpha * 0.14; g.fillStyle = '#000'; g.translate(x + 14 * u, y + 20 * u); g.rotate(ang + Math.PI / 2);
    g.beginPath(); g.ellipse(0, 0, 30 * u, 6 * u, 0, 0, 7); g.fill(); g.restore();
    g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(ang + Math.PI / 2); g.scale(u, u);
    g.lineCap = 'round'; g.strokeStyle = '#e0243a'; g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(-1.2, 9); g.quadraticCurveTo(-3 + Math.sin(t * 2) * 2, 30, -2 + Math.sin(t * 2.3) * 3, 52); g.stroke();
    g.beginPath(); g.moveTo(1.2, 9); g.quadraticCurveTo(3 + Math.sin(t * 2.2) * 2, 26, 2 + Math.sin(t * 2.6) * 3, 42); g.stroke();
    g.fillStyle = '#fff'; g.strokeStyle = '#16315f'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-2, -3); g.lineTo(-32, 3 + w); g.lineTo(-27, 11 + w); g.lineTo(-3, 7); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(2, -3); g.lineTo(32, 3 + w); g.lineTo(27, 11 + w); g.lineTo(3, 7); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#16315f'; g.beginPath(); g.moveTo(-32, 3 + w); g.lineTo(-27, 11 + w); g.lineTo(-24, 6 + w * 0.8); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(32, 3 + w); g.lineTo(27, 11 + w); g.lineTo(24, 6 + w * 0.8); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 1, 4.4, 11, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#f6c945'; g.beginPath(); g.moveTo(-1.4, -9.5); g.lineTo(1.4, -9.5); g.lineTo(0, -15); g.closePath(); g.fill();
    g.restore();
  }
  function dessinePetale(g, p, alpha) {
    g.save(); g.globalAlpha = alpha * p.a; g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(p.r * 1.7 + p.ph)));
    g.fillStyle = p.c[0]; g.beginPath(); g.ellipse(0, 0, p.s, p.s * 0.62, 0, 0, 7); g.fill();
    g.fillStyle = p.c[1]; g.globalAlpha *= 0.55; g.beginPath(); g.ellipse(p.s * 0.25, 0, p.s * 0.5, p.s * 0.3, 0, 0, 7); g.fill();
    g.restore();
  }
  function dessineEtoiles(g, W, H, t, force) {
    g.save(); g.fillStyle = '#fff';
    for (var i = 0; i < 70; i++) {
      var x, y;
      x = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * W; y = ((Math.sin(i * 78.233) * 12345.678) % 1 + 1) % 1 * H * 0.5;
      var a = (0.45 + 0.55 * Math.sin(t * (0.8 + (i % 5) * 0.3) + i)) * force * 0.9; if (a <= 0.05) continue;
      g.globalAlpha = a; g.beginPath(); g.arc(x, y, 0.7 + (i % 4) * 0.35, 0, 7); g.fill();
    }
    /* Croix du Sud : quatre étoiles en croix, la plus longue branche penchée */
    var cx = W * 0.8, cy = H * 0.22, k = Math.min(W, H) * 0.045, P = [[0, -2.2], [0.35, 0.1], [0, 2.2], [-1.25, 0.2]];
    g.globalAlpha = force * 0.95;
    P.forEach(function (p, j) { g.beginPath(); g.arc(cx + p[0] * k, cy + p[1] * k, j === 3 ? 1.6 : 2.4, 0, 7); g.fill(); });
    g.restore();
  }

  /* ================================================================ le module */
  function installer(o) {
    o = o || {};
    var bidon = { heure: function () { return bidon; }, haptique: function () { return bidon; }, sons: function () { return bidon; }, regler: function () { return bidon; }, liberer: function () {}, etat: function () { return { actif: false }; }, cartePostale: cartePostale, partager: partager, facteur: function () { return 0; } };
    if (!doc || !doc.body) return bidon;
    if (global.location && /[?&]beaute=0/.test(global.location.search || '')) return bidon;
    if (global.__kwBeaute) global.__kwBeaute.liberer();

    var S = { vie: o.vie !== false, petales: o.petales !== false, toucher: o.toucher !== false, haptique: o.haptique !== false, vue: o.vue === 'ciel' ? 'ciel' : 'dessus', intensite: borne(num(o.intensite, 1), 0, 2), z: num(o.zIndex, 2), mouvement: o.respecterMouvementReduit === true };
    var forceHeure = heureUrl(), suivre = (o.heure == null || o.heure === 'reelle') && forceHeure == null, h = forceHeure != null ? forceHeure : (typeof o.heure === 'number' ? o.heure : heureReelle());
    var vivant = true, niveau = 0, ema = 16, tPerf = 0, t = 0, last = 0, W = 0, H = 0, dpr = 1, raf = 0, ptr = { x: -999, y: -999 };
    var reduit = S.mouvement && global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ecouteurs = [], noeuds = [];
    function ecoute(cible, ev, f, opt) { cible.addEventListener(ev, f, opt); ecouteurs.push([cible, ev, f, opt]); }

    function calque(css, mode) {
      var d = doc.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.className = 'kwbeaute';
      d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:' + S.z + ';' + css + (mode ? ';mix-blend-mode:' + mode : '');
      doc.body.appendChild(d); noeuds.push(d); return d;
    }
    var voile = calque('background:transparent;transition:background 2.5s linear', 'multiply');
    var lueur = calque('background:transparent;transition:background 2.5s linear', 'soft-light');
    var vign = calque('background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 58%,rgba(10,24,60,.16) 100%)');
    var cv = doc.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.className = 'kwbeaute';
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:' + S.z; doc.body.appendChild(cv); noeuds.push(cv);
    var g = cv.getContext('2d');

    function applique() {
      var L = lumiere(h, S.intensite); voile.style.background = L.voile;
      lueur.style.background = 'linear-gradient(160deg,' + L.lueur + ' 0%,rgba(0,0,0,0) 72%)';
      return L;
    }
    var L = applique();

    function mesure() {
      W = global.innerWidth || 800; H = global.innerHeight || 600; dpr = Math.min(global.devicePixelRatio || 1, 1.5);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    mesure(); ecoute(global, 'resize', mesure);

    /* ---------- acteurs ---------- */
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    var petales = [], papillons = [], oiseau = null, prochainOiseau = 6, bursts = [];
    function nouveauPetale(initial) {
      var c = COUL_PETALE[(rnd() * COUL_PETALE.length) | 0];
      return { x: initial ? rnd() * W : -20 - rnd() * 60, y: initial ? rnd() * H : rnd() * H * 0.9 - 30, vx: 14 + rnd() * 16, vy: 6 + rnd() * 10, r: rnd() * 6, vr: (rnd() - 0.5) * 2.2, s: 4 + rnd() * 3.5, c: c, a: 0.7 + rnd() * 0.3, ph: rnd() * 6 };
    }
    function nouveauPapillon() {
      return { x: rnd() * W, y: rnd() * H, ang: rnd() * 6.28, cible: rnd() * 6.28, v: 26 + rnd() * 18, ph: rnd() * 6, c: COUL_PAPILLON[(rnd() * COUL_PAPILLON.length) | 0], s: 0.85 + rnd() * 0.5, tour: rnd() * 2 };
    }
    var BASE_PETALES = 12, BASE_PAPILLONS = 4;
    function facteur() { return [1, 0.6, 0.3, 0][niveau]; }

    function boucle(ts) {
      if (!vivant) return; raf = global.requestAnimationFrame(boucle);
      if (doc.hidden) { last = ts; return; }
      var dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016); last = ts;
      /* qualité adaptative : on mesure le temps entre deux images sur 2 s */
      ema = lerp(ema, dt * 1000, 0.08); tPerf += dt;
      if (tPerf > 2) { tPerf = 0; if (ema > 27 && niveau < 3) niveau++; else if (ema < 18 && niveau > 0 && Math.random() < 0.15) niveau--; }
      if (niveau >= 3) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); return; }
      t += dt; if (reduit) return;
      if (suivre) { var hh = heureReelle(); if (Math.abs(hh - h) > 0.02) { h = hh; L = applique(); } }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      var F = facteur(), jour = L.jour, nuit = L.nuit;

      /* ombres de nuages (le jour) : on réutilise KwFX Plaisir s'il est là */
      if (S.vie && jour > 0.3 && global.KwFX_PLAISIR && global.KwFX_PLAISIR.ombresNuages && F >= 0.6 && S.vue === 'dessus') { g.save(); g.globalAlpha = jour; global.KwFX_PLAISIR.ombresNuages(g, t, W, H, 3); g.restore(); }

      if (S.vue === 'ciel' && nuit > 0.15) dessineEtoiles(g, W, H, t, nuit);

      /* pétales portés par le vent */
      if (S.petales) {
        var nP = Math.round(BASE_PETALES * F);
        while (petales.length < nP) petales.push(nouveauPetale(petales.length < 6));
        if (petales.length > nP) petales.length = nP;
        var rafale = 0.5 + 0.5 * Math.sin(t * 0.35) + 0.35 * Math.sin(t * 0.91 + 2);
        for (var i = 0; i < petales.length; i++) {
          var p = petales[i];
          p.x += (p.vx * (0.6 + rafale)) * dt; p.y += (p.vy + Math.sin(t * 1.3 + p.ph) * 9) * dt; p.r += p.vr * dt;
          if (p.x > W + 30 || p.y > H + 30) petales[i] = nouveauPetale(false);
          else dessinePetale(g, p, 0.35 + 0.65 * jour * 0.6 + 0.2);
        }
      }

      if (S.vie) {
        /* papillons timides : ils s'écartent du doigt */
        var nB = jour > 0.35 ? Math.round(BASE_PAPILLONS * F) : 0;
        while (papillons.length < nB) papillons.push(nouveauPapillon());
        if (papillons.length > nB) papillons.length = nB;
        for (var j = 0; j < papillons.length; j++) {
          var b = papillons[j]; b.tour -= dt;
          if (b.tour <= 0) { b.cible = b.ang + (rnd() - 0.5) * 2.4; b.tour = 0.6 + rnd() * 1.6; }
          var dx = b.x - ptr.x, dy = b.y - ptr.y, d2 = dx * dx + dy * dy, v = b.v;
          if (d2 < 120 * 120) { b.cible = Math.atan2(dy, dx); v = b.v * 3; }
          var da = Math.atan2(Math.sin(b.cible - b.ang), Math.cos(b.cible - b.ang)); b.ang += da * Math.min(1, dt * 3.5);
          b.x += Math.cos(b.ang) * v * dt; b.y += Math.sin(b.ang) * v * dt + Math.sin(t * 2.4 + b.ph) * 8 * dt;
          if (b.x < -20) b.x = W + 10; else if (b.x > W + 20) b.x = -10; if (b.y < -20) b.y = H + 10; else if (b.y > H + 20) b.y = -10;
          dessinePapillon(g, b.x, b.y, b.ang, t, b.ph, b.c, b.s, borne(jour * 1.4, 0, 1) * 0.95);
        }
        /* le paille-en-queue qui passe, de temps en temps */
        if (!oiseau && jour > 0.6 && F >= 0.6) {
          prochainOiseau -= dt;
          if (prochainOiseau <= 0) {
            var gauche = rnd() < 0.5, u = Math.min(W, H) / 520; u = borne(u, 0.7, 1.3);
            oiseau = { x: gauche ? -80 : W + 80, y: H * (0.18 + rnd() * 0.5), vx: (gauche ? 1 : -1) * (70 + rnd() * 25), ph: rnd() * 6, u: u };
            oiseau.ang = gauche ? 0.12 : Math.PI - 0.12; prochainOiseau = 24 + rnd() * 20;
          }
        }
        if (oiseau) {
          oiseau.x += oiseau.vx * dt; oiseau.y += Math.sin(t * 0.8 + oiseau.ph) * 14 * dt;
          dessineOiseau(g, oiseau.x, oiseau.y, oiseau.ang + Math.sin(t * 0.8 + oiseau.ph) * 0.05, t, oiseau.u, 1);
          if (oiseau.x < -140 || oiseau.x > W + 140) oiseau = null;
        }
      }

      /* éclats de pétales au toucher */
      for (var k = bursts.length - 1; k >= 0; k--) {
        var e = bursts[k]; e.t += dt; var q = e.t / 0.55; if (q >= 1) { bursts.splice(k, 1); continue; }
        g.save(); g.globalAlpha = (1 - q) * 0.55; g.strokeStyle = e.c[0]; g.lineWidth = 2.2 * (1 - q) + 0.6; g.beginPath(); g.arc(e.x, e.y, 6 + 40 * (1 - Math.pow(1 - q, 3)), 0, 7); g.stroke(); g.restore();
        for (var m = 0; m < e.p.length; m++) { var pp = e.p[m]; pp.x += pp.vx * dt; pp.y += pp.vy * dt; pp.vy += 90 * dt; pp.r += pp.vr * dt; dessinePetale(g, pp, 1 - q); }
      }
    }

    /* ---------- toucher, vent, haptique ---------- */
    var dernierTic = 0, sw = null, lab = null;
    function interrupteur(n) {
      essaye(function () {
        if (!sw) {
          lab = doc.createElement('label'); lab.setAttribute('aria-hidden', 'true'); lab.style.cssText = 'position:fixed;left:-300px;top:-300px;width:1px;height:1px;opacity:0;pointer-events:none';
          sw = doc.createElement('input'); sw.type = 'checkbox'; sw.setAttribute('switch', ''); sw.tabIndex = -1; lab.appendChild(sw); doc.body.appendChild(lab); noeuds.push(lab);
        }
        for (var i = 0; i < n; i++) global.setTimeout(function () { essaye(function () { lab.click(); }); }, i * 70);
      });
    }
    var MOTIFS = { leger: [8], moyen: [16], fort: [28], succes: [10, 40, 18], erreur: [30, 50, 30] };
    function haptique(type) {
      if (!S.haptique) return B;
      var m = MOTIFS[type] || MOTIFS.leger, now = Date.now(); if (now - dernierTic < 70) return B; dernierTic = now;
      if (global.navigator && navigator.vibrate) { if (essaye(function () { return navigator.vibrate(m); })) return B; }
      interrupteur(m.length > 1 ? 2 : 1); return B;
    }
    function interactif(el) { return !!(el && el.closest && el.closest('button,a,input,select,textarea,label,[role=button],.chip,.opt,.btn,.tb,.act,.team')); }
    ecoute(global, 'pointermove', function (e) { ptr.x = e.clientX; ptr.y = e.clientY; }, { passive: true, capture: true });
    ecoute(global, 'pointerdown', function (e) {
      ptr.x = e.clientX; ptr.y = e.clientY;
      if (!S.toucher || niveau >= 2 || interactif(e.target)) return;
      var c = COUL_PETALE[(rnd() * COUL_PETALE.length) | 0], ps = [], n = niveau ? 4 : 7;
      for (var i = 0; i < n; i++) { var a = rnd() * 6.28, v = 40 + rnd() * 70; ps.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, r: rnd() * 6, vr: (rnd() - 0.5) * 8, s: 3.2 + rnd() * 2.4, c: COUL_PETALE[(rnd() * COUL_PETALE.length) | 0], a: 1, ph: rnd() * 6 }); }
      bursts.push({ x: e.clientX, y: e.clientY, t: 0, c: c, p: ps });
      if (bursts.length > 8) bursts.shift();
    }, { passive: true, capture: true });
    ecoute(global, 'click', function (e) { if (S.haptique && o.hapAuto !== false) haptique('leger'); }, { passive: true, capture: true });

    /* ---------- ambiance sonore synthétisée (sans voix) ---------- */
    var AC = null, ambiance = null, sonsOn = false, minuteurSon = 0;
    function demarrerSons() {
      try {
        AC = AC || new (global.AudioContext || global.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
        if (ambiance) { ambiance.maitre.gain.setTargetAtTime(0.5, AC.currentTime, 0.4); return; }
        var len = AC.sampleRate * 3, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0), l = 0;
        for (var i = 0; i < len; i++) { l = (l + (Math.random() * 2 - 1) * 0.1) * 0.985; d[i] = l * 3; }
        var src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
        var f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 360;
        var gv = AC.createGain(); gv.gain.value = 0.05;
        var lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 0.12; lg.gain.value = 0.025; lfo.connect(lg); lg.connect(gv.gain);
        var maitre = AC.createGain(); maitre.gain.value = 0;
        src.connect(f); f.connect(gv); gv.connect(maitre); maitre.connect(AC.destination); src.start(); lfo.start();
        maitre.gain.setTargetAtTime(0.5, AC.currentTime, 0.6);
        ambiance = { maitre: maitre };
      } catch (e) { AC = null; }
    }
    function pepiement() {
      if (!AC || !sonsOn || AC.state !== 'running') return;
      var now = AC.currentTime, nuit = L.nuit > 0.5;
      function bip(t0, f0, f1, dur, vol) {
        var os = AC.createOscillator(), gg = AC.createGain(); os.type = 'sine'; os.frequency.setValueAtTime(f0, t0); os.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
        gg.gain.setValueAtTime(0.0001, t0); gg.gain.exponentialRampToValueAtTime(vol, t0 + 0.006); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        os.connect(gg); gg.connect(ambiance.maitre); os.start(t0); os.stop(t0 + dur + 0.02);
      }
      if (nuit) { for (var i = 0; i < 14; i++) bip(now + i * 0.16, 4300, 4200, 0.05, 0.006); }
      else { var b = 2800 + Math.random() * 600; bip(now, b, b * 0.82, 0.05, 0.02); bip(now + 0.11, b, b * 0.8, 0.05, 0.016); if (Math.random() < 0.5) bip(now + 0.26, b * 1.1, b * 0.9, 0.06, 0.012); }
    }
    function sons(on) {
      sonsOn = !!on;
      if (sonsOn) { demarrerSons(); if (!minuteurSon) minuteurSon = global.setInterval(pepiement, 7000); }
      else { if (ambiance && AC) ambiance.maitre.gain.setTargetAtTime(0, AC.currentTime, 0.2); if (minuteurSon) { global.clearInterval(minuteurSon); minuteurSon = 0; } }
      return B;
    }

    var B = {
      version: '1.0',
      heure: function (x) { if (x === 'reelle') { suivre = true; h = heureReelle(); } else { suivre = false; h = num(x, h); } L = applique(); return B; },
      lumiere: function () { return L; },
      haptique: haptique,
      sons: sons,
      cartePostale: cartePostale,
      partager: partager,
      facteur: facteur,
      regler: function (p) { p = p || {}; ['vie', 'petales', 'toucher', 'haptique'].forEach(function (k) { if (p[k] != null) S[k] = !!p[k]; }); if (p.intensite != null) { S.intensite = borne(num(p.intensite, 1), 0, 2); L = applique(); }
      if (p.vue) S.vue = p.vue === 'ciel' ? 'ciel' : 'dessus'; return B; },
      etat: function () { return { actif: vivant, heure: Math.round(h * 100) / 100, suitHorloge: suivre, niveau: niveau, facteur: facteur(), petales: petales.length, papillons: papillons.length, oiseau: !!oiseau, vue: S.vue, sons: sonsOn, ms: Math.round(ema * 10) / 10 }; },
      liberer: function () {
        if (!vivant) return; vivant = false; if (raf) global.cancelAnimationFrame(raf); if (minuteurSon) global.clearInterval(minuteurSon);
        ecouteurs.forEach(function (e) { e[0].removeEventListener(e[1], e[2], e[3]); });
        noeuds.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        if (ambiance && AC) essaye(function () { ambiance.maitre.gain.value = 0; });
        if (global.__kwBeaute === B) global.__kwBeaute = null;
      }
    };
    global.__kwBeaute = B;
    if (!reduit) raf = global.requestAnimationFrame(boucle);
    return B;
  }

  /* ================================================================ la carte postale */
  function cartePostale(o) {
    o = o || {};
    return new Promise(function (resolve, reject) {
      try {
        var creer = o.creerCanvas || function (w, h) { var c = doc.createElement('canvas'); c.width = w; c.height = h; return c; };
        var W = 1600, H = 1130, c = creer(W, H), g = c.getContext('2d'), INK = '#16315f';
        g.fillStyle = '#fff4dc'; g.fillRect(0, 0, W, H);
        /* la photo */
        var px = 64, py = 112, pw = W - 128, ph = 700;
        g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip();
        var gr = g.createLinearGradient(0, py, 0, py + ph); gr.addColorStop(0, '#7fc4ff'); gr.addColorStop(1, '#2f8cf0'); g.fillStyle = gr; g.fillRect(px, py, pw, ph);
        var s = o.source;
        if (s && (s.width || s.videoWidth)) {
          var sw = s.width || s.videoWidth, sh = s.height || s.videoHeight, k = Math.max(pw / sw, ph / sh), dw = sw * k, dh = sh * k;
          essaye(function () { g.drawImage(s, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh); });
        }
        g.restore();
        g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(px, py, pw, ph);
        /* les frises */
        lambrequin(g, 0, 0, W, 80, null, 1); lambrequin(g, 0, H - 56, W, 56, null, -1);
        /* le texte */
        var titre = String(o.titre || 'La Réunion'), legende = String(o.legende || 'Un souvenir de l\'île');
        g.fillStyle = INK; g.textBaseline = 'alphabetic';
        g.font = '900 64px "Trebuchet MS", system-ui, sans-serif'; g.fillText(titre, px, py + ph + 84);
        g.font = 'italic 600 38px "Snell Roundhand", "Segoe Script", "Bradley Hand", cursive';
        var mots = legende.split(/\s+/), ligne = '', y = py + ph + 138, max = pw - 380;
        for (var i = 0; i < mots.length; i++) {
          var essai = ligne ? ligne + ' ' + mots[i] : mots[i];
          if (g.measureText && g.measureText(essai).width > max && ligne) { g.fillText(ligne, px, y); ligne = mots[i]; y += 48; if (y > H - 100) break; } else ligne = essai;
        }
        if (ligne && y <= H - 100) g.fillText(ligne, px, y);
        /* le timbre */
        var tx = W - 64 - 250, ty = py + ph + 36, tw = 250, th = 190;
        g.fillStyle = '#fffaf0'; g.fillRect(tx, ty, tw, th);
        g.fillStyle = '#fff4dc'; for (var a = 0; a <= tw; a += 20) { g.beginPath(); g.arc(tx + a, ty, 7, 0, 7); g.arc(tx + a, ty + th, 7, 0, 7); g.fill(); }
        for (var b = 0; b <= th; b += 20) { g.beginPath(); g.arc(tx, ty + b, 7, 0, 7); g.arc(tx + tw, ty + b, 7, 0, 7); g.fill(); }
        g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(tx + 14, ty + 14, tw - 28, th - 28);
        g.fillStyle = '#1b4fc4'; g.fillRect(tx + 18, ty + 18, tw - 36, th - 36);
        g.fillStyle = '#ffc53d'; g.beginPath(); g.arc(tx + tw / 2 + 34, ty + 66, 30, 0, 7); g.fill();
        dessineOiseau(g, tx + tw / 2 - 14, ty + 76, -0.35, 0.4, 1.25, 1);
        g.fillStyle = '#fff'; g.font = '800 30px "Trebuchet MS", system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('974', tx + tw / 2, ty + 160); g.textAlign = 'left';
        /* le cachet */
        var d = o.date ? new Date(o.date) : new Date(), cx = tx - 90, cy = ty + th / 2;
        g.strokeStyle = 'rgba(22,49,95,.55)'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 70, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy, 58, 0, 7); g.stroke();
        g.fillStyle = 'rgba(22,49,95,.7)'; g.textAlign = 'center'; g.font = '800 14px "Trebuchet MS", system-ui, sans-serif';
        g.fillText('LA RÉUNION', cx, cy - 8); g.font = '700 16px "Trebuchet MS", system-ui, sans-serif';
        g.fillText(d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(), cx, cy + 18); g.textAlign = 'left';
        g.textAlign = 'center'; g.fillStyle = 'rgba(22,49,95,.75)'; g.font = '700 26px "Trebuchet MS", system-ui, sans-serif'; g.fillText('kwelafeproduction.com', W / 2, H - 70); g.textAlign = 'left';
        if (c.toBlob) c.toBlob(function (b2) { b2 ? resolve(b2) : reject(new Error('carte postale vide')); }, 'image/jpeg', 0.92);
        else resolve(c);
      } catch (e) { reject(e); }
    });
  }
  function partager(blob, nom) {
    nom = nom || 'carte-postale-kwelafe.jpg';
    return new Promise(function (resolve) {
      try {
        var F = global.File && blob && blob.size != null ? new global.File([blob], nom, { type: 'image/jpeg' }) : null;
        if (F && global.navigator && navigator.canShare && navigator.canShare({ files: [F] })) { navigator.share({ files: [F], title: 'Kwélafé', text: 'Une carte postale de La Réunion · kwelafeproduction.com' }).then(function () { resolve('partage'); }, function () { resolve('annule'); }); return; }
        var url = global.URL.createObjectURL(blob), a = doc.createElement('a'); a.href = url; a.download = nom; doc.body.appendChild(a); a.click(); global.setTimeout(function () { a.remove(); global.URL.revokeObjectURL(url); }, 4000); resolve('telecharge');
      } catch (e) { resolve('erreur'); }
    });
  }

  /* ================================================================ le savoir */
  var SAVOIR = {
    sujet: 'beauté des jeux', version: '1.0', date: '2026-12-06', moduleNom: 'kwelafe-fx-beaute.js',
    resume: 'Onze leviers de beauté repérés par l\'audit des jeux : lumière selon l\'heure, météo, vent, vie ambiante, profondeur, jus de l\'interface, retour tactile, identité créole, sons d\'ambiance, souvenirs, fluidité.',
    types: [
      { id: 'lumiere', nom: 'Lumière selon l\'heure', regle: 'Un voile multiplicateur (assombrit, teinte) et une lueur douce (réchauffe) qui suivent l\'heure : aube rose, jour franc, heure dorée, crépuscule violet, nuit bleue plafonnée à 34 % pour rester lisible.' },
      { id: 'vie', nom: 'Vie ambiante', regle: 'Papillons timides qui s\'écartent du doigt, paille-en-queue qui passe toutes les 24 à 44 s, pétales portés par le vent. Le jour seulement.' },
      { id: 'dessous', nom: 'Sous l\'interface', regle: 'Tout est posé à z-index 2, sous les boutons et les écrans d\'affiche : aucun chevauchement avec le texte, jamais.' },
      { id: 'tactile', nom: 'Retour tactile', regle: 'Vibration sur Android ; sur iPhone, un interrupteur système invisible fait « tic ». Apple Books peut l\'ignorer.' },
      { id: 'souvenir', nom: 'Carte postale', regle: 'Une capture du jeu encadrée d\'une frise de lambrequin, avec timbre 974, cachet et adresse du site, à partager ou garder.' },
      { id: 'qualite', nom: 'Fluidité', regle: 'La qualité baisse toute seule en 3 paliers (100 %, 60 %, 30 %, rien) si les images dépassent 27 ms pendant 2 s.' }
    ],
    regles: [
      'La beauté ne doit jamais gêner la lecture : voile plafonné, aucun élément sur le texte, décor sous l\'interface.',
      'Pas de mouvement vif ni de clignotement : tout est lent et doux ; aucune récompense cachée, aucun minuteur.',
      'La nuit d\'une carte vue de dessus n\'a pas d\'étoiles (vue « dessus ») ; les étoiles et la Croix du Sud sont réservées à la vue « ciel ».',
      'L\'ambiance sonore est synthétisée, très douce, sans voix, et se branche sur le bouton son du jeu ; sans bouton son, ne pas l\'activer.'
    ],
    pieges: [
      'Un mix-blend-mode ne fonctionne que dans le même contexte d\'empilement : ne pas envelopper les calques dans un conteneur fixe.',
      'Mesuré dans Chromium (ordinateur) seulement : ni iPhone ni iPad réels. Le « tic » sur iPhone dépend de la version de Safari.',
      'L\'heure suivie est celle de l\'appareil du joueur, pas celle de La Réunion.'
    ]
  };
  var API = { version: '1.0', installer: installer, lumiere: lumiere, lambrequin: lambrequin, cartePostale: cartePostale, partager: partager, savoir: SAVOIR, CLES: CLES };
  global.KwFX_BEAUTE = API;
  if (global.KwFX_SAVOIRS) essaye(function () { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); });
  if (global.KwFX && global.KwFX.extension) essaye(function () { global.KwFX.extension('beaute', function (fx) { fx.beaute = function (p) { p = p || {}; p.fx = fx; return installer(p); }; }); });
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
