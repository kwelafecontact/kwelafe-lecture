/*!
 * KwFX Effets v1.0 « Faisceaux, cascades, volcans, explosions » (7 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Savoir tiré de quatre tutoriels publics de Roblox Creator Docs (VFX) : pièges laser avec Beam, cascades, volcans,
 * explosions par particules. Seules les TECHNIQUES et les ordres de grandeur sont repris (émetteur de particules avec
 * séquences de couleur, de taille et de transparence, frottement, éclat ponctuel « Emit », faisceau courbe à deux
 * attaches, couches de vitesses différentes pour la profondeur, lumières locales, bloom). Aucune texture, aucun
 * code et aucun fichier de Roblox n'est copié : les stries, les étincelles et les lueurs sont fabriquées ici par code.
 * Les distances sont en « studs » comme dans les tutoriels ; l'option echelle les convertit en pixels (4 par défaut).
 *
 *   const E = KwFX_EFFETS;
 *   E.sequence([[0,1],[.2,0],[1,1]])                  // séquence de nombres (taille, transparence...) ; couleurs : [[0,[255,0,0]],[1,[0,0,0]]]
 *   E.valeur(seq, t) / E.couleur(seq, t)              // lecture linéaire entre deux clés, t de 0 à 1
 *   const em = E.emetteur({ vie:[.2,.6], vitesse:[20,40], angle:180, frottement:10, taille:..., transparence:..., couleur:..., graine:7 })
 *   em.emettre(100, {x,y})                            // éclat ponctuel (explosion) ; em.debit = n par seconde (flux continu)
 *   em.maj(dt, {x,y}); em.dessiner(ctx)               // dt en secondes
 *   const f = E.faisceau({ a:{x,y}, b:{x,y}, largeur0:4, largeur1:4, courbe0:0, courbe1:0, ... }); f.dessiner(ctx, temps); f.touche({x,y,r})
 *   const s = E.cascade({x,y,hauteur,largeur}) / E.volcan({x,y}) / E.explosion({x,y}) / E.laser({a,b})   // scènes prêtes : s.maj(dt); s.dessiner(ctx)
 *   s.declencher(): explosion ; s.qualite(0.5) : moins de particules sur petit appareil (la qualité adaptative du jeu l'appelle)
 *   E.reglagesLumiere('volcan')                       // lumières locales, bloom et correction de couleur pour three.js ou le fond du jeu
 *   E.regles(), E.savoir                              // ce que iakwfx doit respecter avant d'ajouter un effet
 *
 * Choix Kwélafé : un laser ne « tue » jamais (dans le tutoriel, la santé tombe à 0). Ici le piège renvoie un événement
 * doux (« touche »), le jeu décide : retour au dernier point, perte d'un coup de lumière, jamais de pression ni de minuteur.
 * Les animations ignorent le réglage « réduire les animations » comme les EPUB de KWélafé (demande du 7 déc. 2026) ;
 * le jeu peut couper les effets avec qualite(0). Non Stable : calcul vérifié sous node (tests/kwfx-effets.test.cjs),
 * rendu 2D vérifié par appels de dessin simulés. Rien n'est mesuré sur iPhone ou iPad.
 */
(function (global) {
  'use strict';
  if (global.KwFX_EFFETS) return;
  var VERSION = '1.0', ECHELLE = 4;

  /* ---------- petits outils ---------- */
  function graineRng(g) { var s = (g | 0) || 1234567; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; }
  function entre(r, a, b) { return a + (b - a) * r(); }
  function bornes(v, d) { if (v == null) return d; return typeof v === 'number' ? [v, v] : v; }

  /* Séquences : tableau de clés { t, v }, t croissant de 0 à 1 (comme ColorSequence et NumberSequence de Roblox). */
  function sequence(cles) {
    var s = cles.map(function (c) { return { t: c[0], v: c[1] }; });
    s.sort(function (a, b) { return a.t - b.t; });
    if (s.length && s[0].t > 0) s.unshift({ t: 0, v: s[0].v });
    if (s.length && s[s.length - 1].t < 1) s.push({ t: 1, v: s[s.length - 1].v });
    return s;
  }
  function trouve(s, t) { t = t < 0 ? 0 : t > 1 ? 1 : t; for (var i = 1; i < s.length; i++) if (t <= s[i].t) return [s[i - 1], s[i], (s[i].t === s[i - 1].t) ? 0 : (t - s[i - 1].t) / (s[i].t - s[i - 1].t)]; return [s[s.length - 1], s[s.length - 1], 0]; }
  function valeur(s, t) { if (!s || !s.length) return 0; var r = trouve(s, t); return r[0].v + (r[1].v - r[0].v) * r[2]; }
  function couleur(s, t) { if (!s || !s.length) return [255, 255, 255]; var r = trouve(s, t), a = r[0].v, b = r[1].v; return [a[0] + (b[0] - a[0]) * r[2], a[1] + (b[1] - a[1]) * r[2], a[2] + (b[2] - a[2]) * r[2]]; }
  function constante(v) { return [{ t: 0, v: v }, { t: 1, v: v }]; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }

  /* Sprites doux mis en cache (un par couleur arrondie) : un seul dessin d'image par particule. */
  var cache = {};
  function sprite(c) {
    if (!global.document || !global.document.createElement) return null;
    var q = [(c[0] / 32) | 0, (c[1] / 32) | 0, (c[2] / 32) | 0], cle = q.join(',');
    if (cache[cle]) return cache[cle];
    try {
      var cv = global.document.createElement('canvas'); cv.width = cv.height = 32;
      var x = cv.getContext('2d'); if (!x) return null;
      var rgb = [q[0] * 32 + 16, q[1] * 32 + 16, q[2] * 32 + 16], g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, rgba(rgb, 1)); g.addColorStop(.5, rgba(rgb, .45)); g.addColorStop(1, rgba(rgb, 0));
      x.fillStyle = g; x.fillRect(0, 0, 32, 32); cache[cle] = cv; return cv;
    } catch (e) { return null; }
  }

  /* ---------- émetteur de particules ---------- */
  function emetteur(o) {
    o = o || {};
    var echelle = o.echelle || ECHELLE, rng = graineRng(o.graine), puissance = o.puissance || 1;
    var E = {
      nom: o.nom || 'emetteur', forme: o.forme || 'rond',            // 'rond' | 'etincelle' | 'trait'
      vie: bornes(o.vie, [1, 1]), vitesse: bornes(o.vitesse, [5, 5]), angle: o.angle == null ? 0 : o.angle,   // degrés, 180 = toutes directions
      direction: o.direction == null ? -Math.PI / 2 : o.direction,   // radians, par défaut vers le haut de l'écran
      acceleration: o.acceleration || { x: 0, y: 0 }, frottement: o.frottement || 0, debit: o.debit || 0,
      taille: o.taille || constante(1), transparence: o.transparence || constante(0), couleur: o.couleur || constante([255, 255, 255]),
      etirement: o.etirement || 0,                                     // « squash » négatif de Roblox : particule allongée
      lumiere: o.lumiere == null ? 0 : o.lumiere,                      // 0 à 1 ; à partir de 0,5 les couleurs s'additionnent (effet lumineux)
      rotation: bornes(o.rotation, [0, 0]), vitesseRotation: bornes(o.vitesseRotation, [0, 0]),
      puissance: puissance, max: o.max || 400, actif: o.actif !== false, graine: o.graine || 1234567
    };
    var liste = [], reste = 0, qual = 1, vent = { x: 0, y: 0 };
    E.vent = function (x, y) { vent.x = x; vent.y = y; };
    E.qualite = function (q) { qual = Math.max(0, Math.min(1, q)); var cap = Math.floor(E.max * qual); if (liste.length > cap) liste.length = cap;   /* qualité 0 : tout s'éteint tout de suite */ return qual; };
    E.compte = function () { return liste.length; };
    E.particules = function () { return liste; };
    function nee(pos, dirBase) {
      if (liste.length >= Math.max(1, Math.floor(E.max * qual))) return;
      var a = dirBase + (rng() * 2 - 1) * (E.angle * Math.PI / 180), v = entre(rng, E.vitesse[0], E.vitesse[1]) * echelle * puissance;
      liste.push({ x: pos.x, y: pos.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, vie: Math.max(.01, entre(rng, E.vie[0], E.vie[1])),
        k: rng(), rot: entre(rng, E.rotation[0], E.rotation[1]) * Math.PI / 180, vrot: entre(rng, E.vitesseRotation[0], E.vitesseRotation[1]) * Math.PI / 180 });
    }
    E.emettre = function (n, pos, dir) { pos = pos || E.position || { x: 0, y: 0 }; var d = dir == null ? E.direction : dir; n = Math.round(n * (qual < 1 ? Math.max(.2, qual) : 1)); for (var i = 0; i < n; i++) nee(pos, d); return n; };
    E.maj = function (dt, pos) {
      pos = pos || E.position || { x: 0, y: 0 }; E.position = pos;
      if (dt > .1) dt = .1;
      if (E.actif && E.debit > 0 && qual > 0) { reste += E.debit * qual * dt; while (reste >= 1) { nee(pos, E.direction); reste -= 1; } }
      var fr = Math.exp(-E.frottement * dt);
      for (var i = liste.length - 1; i >= 0; i--) {
        var p = liste[i]; p.age += dt;
        if (p.age >= p.vie) { liste[i] = liste[liste.length - 1]; liste.pop(); continue; }
        p.vx += (E.acceleration.x * echelle + vent.x) * dt; p.vy += (E.acceleration.y * echelle + vent.y) * dt;
        p.vx *= fr; p.vy *= fr; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt;
      }
    };
    E.dessiner = function (ctx) {
      if (!liste.length) return;
      var add = E.lumiere >= .5; ctx.save(); if (add) ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < liste.length; i++) {
        var p = liste[i], t = p.age / p.vie, a = 1 - valeur(E.transparence, t); if (a <= .004) continue;
        var c = couleur(E.couleur, t), r = Math.max(add ? 1.2 : .2, valeur(E.taille, t) * echelle * .5) * (add ? 2.6 : 1), s;   /* halo ×2,6 : remplace le bloom de Roblox */
        if (E.forme === 'etincelle' || E.forme === 'trait') {
          ctx.globalAlpha = Math.min(1, a); ctx.strokeStyle = rgba(c, 1); ctx.lineWidth = Math.max(1.6, r * .5);
          var vv = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1, lg = Math.max(5, vv * .06); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / vv * lg, p.y - p.vy / vv * lg); ctx.stroke(); continue;
        }
        s = sprite(c);   /* sprite doux pour toutes : la fumée n'a pas de bord dur */
        if (s) { ctx.globalAlpha = Math.min(1, a); var l = 1 + E.etirement, w = r * 2, h = r * 2 * l;
          if (E.etirement) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx) + Math.PI / 2); ctx.drawImage(s, -w / 2, -h / 2, w, h); ctx.restore(); } else ctx.drawImage(s, p.x - r, p.y - r, w, w); }
        else { ctx.globalAlpha = 1; ctx.fillStyle = rgba(c, a); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.fill(); }
      }
      ctx.restore();
    };
    return E;
  }

  /* ---------- faisceau (Beam) : courbe de Bézier entre deux attaches ---------- */
  function faisceau(o) {
    o = o || {};
    var echelle = o.echelle || ECHELLE;
    var F = {
      nom: o.nom || 'faisceau', a: o.a || { x: 0, y: 0 }, b: o.b || { x: 0, y: 100 }, largeur0: o.largeur0 == null ? 4 : o.largeur0, largeur1: o.largeur1 == null ? 4 : o.largeur1,
      courbe0: o.courbe0 || 0, courbe1: o.courbe1 || 0, segments: Math.max(2, o.segments || 24),
      couleur: o.couleur || constante([255, 255, 255]), transparence: o.transparence || constante(0), lumiere: o.lumiere == null ? 0 : o.lumiere,
      vitesseTexture: o.vitesseTexture == null ? 1 : o.vitesseTexture, longueurTexture: o.longueurTexture || 2, stries: o.stries == null ? 4 : o.stries,
      motif: o.motif || 'lisse', actif: o.actif !== false, graine: o.graine || 99
    };
    function normale() { var dx = F.b.x - F.a.x, dy = F.b.y - F.a.y, l = Math.sqrt(dx * dx + dy * dy) || 1; return { x: -dy / l, y: dx / l }; }
    F.points = function () {
      var n = normale(), c0 = { x: F.a.x + n.x * F.courbe0 * echelle * .1, y: F.a.y + n.y * F.courbe0 * echelle * .1 }, c1 = { x: F.b.x + n.x * F.courbe1 * echelle * .1, y: F.b.y + n.y * F.courbe1 * echelle * .1 }, pts = [];
      for (var i = 0; i <= F.segments; i++) {
        var t = i / F.segments, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
        pts.push({ x: w[0] * F.a.x + w[1] * c0.x + w[2] * c1.x + w[3] * F.b.x, y: w[0] * F.a.y + w[1] * c0.y + w[2] * c1.y + w[3] * F.b.y, t: t, l: (F.largeur0 + (F.largeur1 - F.largeur0) * t) * echelle });
      }
      return pts;
    };
    /* Touche : un cercle {x,y,r} coupe-t-il le faisceau ? (les Beams de Roblox n'ont pas de collision : on la calcule ici) */
    F.touche = function (forme) {
      if (!F.actif || !forme) return false; var pts = F.points();
      for (var i = 1; i < pts.length; i++) {
        var A = pts[i - 1], B = pts[i], dx = B.x - A.x, dy = B.y - A.y, L = dx * dx + dy * dy, t = L ? ((forme.x - A.x) * dx + (forme.y - A.y) * dy) / L : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t; var px = A.x + dx * t, py = A.y + dy * t, ddx = forme.x - px, ddy = forme.y - py, lim = (forme.r || 0) + (A.l + (B.l - A.l) * t) * .5;
        if (ddx * ddx + ddy * ddy <= lim * lim) return true;
      }
      return false;
    };
    /* une bande : décalage f (de -0,5 à 0,5 de la largeur) et part de largeur fw ; la largeur s'interpole entre les deux bouts (pas de marches) */
    function bande(ctx, A, B, nA, nB, f, fw) {
      var a0 = A.l * f + A.l * fw / 2, a1 = A.l * f - A.l * fw / 2, b0 = B.l * f + B.l * fw / 2, b1 = B.l * f - B.l * fw / 2;
      ctx.beginPath(); ctx.moveTo(A.x + nA.x * a0, A.y + nA.y * a0); ctx.lineTo(B.x + nB.x * b0, B.y + nB.y * b0);
      ctx.lineTo(B.x + nB.x * b1, B.y + nB.y * b1); ctx.lineTo(A.x + nA.x * a1, A.y + nA.y * a1); ctx.closePath(); ctx.fill();
    }
    F.dessiner = function (ctx, temps) {
      if (!F.actif) return; temps = temps || 0;
      var pts = F.points(), add = F.lumiere >= .5, nor = [], i, k;
      for (i = 0; i < pts.length; i++) {   /* normale lissée à chaque point : les segments se touchent sans trou ni bout rond */
        var P = pts[Math.max(0, i - 1)], Q = pts[Math.min(pts.length - 1, i + 1)], dx = Q.x - P.x, dy = Q.y - P.y, L = Math.sqrt(dx * dx + dy * dy) || 1; nor.push({ x: -dy / L, y: dx / L });
      }
      ctx.save(); if (add) ctx.globalCompositeOperation = 'lighter';
      for (i = 1; i < pts.length; i++) {
        var A = pts[i - 1], B = pts[i], t = (A.t + B.t) / 2, a = 1 - valeur(F.transparence, t); if (a <= .004) continue;
        var c = couleur(F.couleur, t), n = Math.max(1, F.stries);
        ctx.fillStyle = rgba(c, 1);
        if (F.motif === 'lisse') { ctx.globalAlpha = Math.min(1, a); bande(ctx, A, B, nor[i - 1], nor[i], 0, 1); continue; }
        ctx.globalAlpha = Math.min(1, a * .4); bande(ctx, A, B, nor[i - 1], nor[i], 0, 1);   /* fond doux */
        for (k = 0; k < n; k++) {
          var f = ((k + .5) / n - .5), ph = (t * F.longueurTexture - temps * F.vitesseTexture + k * .37) % 1, m = .35 + .65 * Math.abs(Math.sin(ph * 3.1416 + k * 1.7));
          ctx.globalAlpha = Math.min(1, a * m); bande(ctx, A, B, nor[i - 1], nor[i], f, .8 / n);
        }
      }
      ctx.restore();
    };
    return F;
  }

  /* ---------- lueur locale (PointLight 2D) ---------- */
  function lueur(ctx, x, y, rayon, c, intensite) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; var s = sprite(c);
    if (s) { ctx.globalAlpha = Math.max(0, Math.min(1, intensite)); ctx.drawImage(s, x - rayon, y - rayon, rayon * 2, rayon * 2); }
    else { ctx.fillStyle = rgba(c, intensite * .3); ctx.beginPath(); ctx.arc(x, y, rayon, 0, 6.2832); ctx.fill(); }
    ctx.restore();
  }

  /* ---------- scène : un groupe d'émetteurs, de faisceaux et de lueurs ---------- */
  function scene(nom) {
    var S = { nom: nom, emetteurs: [], faisceaux: [], lueurs: [], temps: 0, q: 1, sur: {} };
    S.ajouter = function (x) { if (x && x.points) S.faisceaux.push(x); else if (x && x.emettre) S.emetteurs.push(x); return x; };
    S.prechauffer = function (secondes) { var n = Math.round(secondes / .1); for (var i = 0; i < n; i++) S.maj(.1); return S.compte(); };   /* installe la fumée lente avant d'afficher */
    S.maj = function (dt) { S.temps += dt; S.emetteurs.forEach(function (e) { e.maj(dt, e.position); }); };
    S.dessiner = function (ctx) {
      S.faisceaux.forEach(function (f) { f.dessiner(ctx, S.temps); });
      S.emetteurs.forEach(function (e) { e.dessiner(ctx); });
      S.lueurs.forEach(function (l) { lueur(ctx, l.x, l.y, l.rayon * (1 + .05 * Math.sin(S.temps * 3 + l.x)), l.couleur, l.intensite); });
    };
    S.qualite = function (q) { S.q = Math.max(0, Math.min(1, q)); S.emetteurs.forEach(function (e) { e.qualite(S.q); }); return S.q; };
    S.compte = function () { return S.emetteurs.reduce(function (n, e) { return n + e.compte(); }, 0); };
    return S;
  }

  /* ---------- coulée de lave fluide (remplace les traits du Beam : la lave est visqueuse, pas rayée) ----------
   * Un corps unique aux bords qui ondulent (bruit lissé qui avance avec l'écoulement), plus large au front, un dégradé
   * blanc-jaune au cœur, orange, rouge puis croûte sombre sur les côtés, des plaques de croûte qui glissent et des bulles
   * lumineuses. Technique : courbe de Bézier du faisceau + bruit 1D ; rien n'est copié de Roblox. */
  function bruit1(x) { return (Math.sin(x * 1.7) + .5 * Math.sin(x * 3.1 + 1.3) + .25 * Math.sin(x * 5.3 + 2.1)) / 1.75; }
  function contour(P, nor, temps, k, graine) {
    var G = [], D = [], i, n = P.length;
    for (i = 0; i < n; i++) {
      var t = P[i].t, r = P[i].r == null ? t : P[i].r, l = P[i].l * (.72 + .3 * bruit1(t * 5 - temps * .25 + graine)) * (r > .8 ? 1 + (r - .8) * 1.8 : 1) * (r < .06 ? .5 + r * 8 : 1) * k;
      var g = l * (.5 + .13 * bruit1(t * 9 - temps * .4 + graine * 2)), d = l * (.5 + .13 * bruit1(t * 8 - temps * .33 + graine * 3 + 5));
      G.push({ x: P[i].x + nor[i].x * g, y: P[i].y + nor[i].y * g }); D.push({ x: P[i].x - nor[i].x * d, y: P[i].y - nor[i].y * d });
    }
    return G.concat(D.reverse());
  }
  function tracer(ctx, pts) {
    ctx.beginPath(); ctx.moveTo((pts[0].x + pts[pts.length - 1].x) / 2, (pts[0].y + pts[pts.length - 1].y) / 2);
    for (var i = 0; i < pts.length; i++) { var q = pts[(i + 1) % pts.length]; ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + q.x) / 2, (pts[i].y + q.y) / 2); }
    ctx.closePath();
  }
  function dessinerLave(F, ctx, temps) {
    if (!F.actif) return;
    var P = F.points(), nor = [], i, k; if (P.length < 3) return;
    for (i = 0; i < P.length; i++) { var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy) || 1; nor.push({ x: -dy / L, y: dx / L }); }
    var A = P[0], B = P[P.length - 1], gr = F.graine * .1;
    ctx.save(); ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.save(); ctx.translate(3, 5); tracer(ctx, contour(P, nor, temps, 1.08, gr)); ctx.fill(); ctx.restore();   /* ombre portée : la lave repose sur la pente */
    var croute = ctx.createLinearGradient(A.x, A.y, B.x, B.y); croute.addColorStop(0, 'rgba(70,14,6,0)'); croute.addColorStop(.1, 'rgba(70,14,6,.95)'); croute.addColorStop(.85, 'rgba(55,12,8,.9)'); croute.addColorStop(1, 'rgba(40,10,8,0)');
    ctx.fillStyle = croute; tracer(ctx, contour(P, nor, temps, 1, gr)); ctx.fill();                       /* croûte refroidie sur les bords */
    var corps = ctx.createLinearGradient(A.x, A.y, B.x, B.y);
    corps.addColorStop(0, 'rgba(255,225,120,0)'); corps.addColorStop(.08, 'rgba(255,215,100,1)'); corps.addColorStop(.3, 'rgba(255,140,30,1)'); corps.addColorStop(.7, 'rgba(215,55,12,.97)'); corps.addColorStop(1, 'rgba(130,28,10,0)');
    ctx.fillStyle = corps; tracer(ctx, contour(P, nor, temps, .8, gr + 1.7)); ctx.fill();                  /* lave liquide */
    ctx.globalCompositeOperation = 'lighter';
    var coeur = ctx.createLinearGradient(A.x, A.y, B.x, B.y); coeur.addColorStop(0, 'rgba(255,240,170,0)'); coeur.addColorStop(.12, 'rgba(255,230,140,.85)'); coeur.addColorStop(.55, 'rgba(255,120,30,.5)'); coeur.addColorStop(1, 'rgba(255,60,10,0)');
    ctx.fillStyle = coeur; tracer(ctx, contour(P, nor, temps, .36, gr + 3.1)); ctx.fill();                  /* cœur incandescent */
    ctx.globalCompositeOperation = 'source-over';
    for (k = 0; k < 14; k++) {                                                                              /* plaques de croûte qui glissent */
      var t = (k / 14 + temps * (.05 + (k % 3) * .02)) % 1, j = Math.min(P.length - 1, Math.floor(t * (P.length - 1))), w = P[j].l * .55, off = bruit1(k * 3.7 + temps * .2) * w * .55, al = Math.sin(t * 3.1416) * .55;
      ctx.globalAlpha = al; ctx.fillStyle = 'rgb(48,10,8)'; ctx.save(); ctx.translate(P[j].x + nor[j].x * off, P[j].y + nor[j].y * off);
      ctx.rotate(Math.atan2(nor[j].x, -nor[j].y)); ctx.scale(1, .55 + .25 * Math.abs(bruit1(k * 1.9))); ctx.beginPath(); ctx.arc(0, 0, Math.max(2, w * (.09 + .07 * Math.abs(bruit1(k)))), 0, 6.2832); ctx.fill(); ctx.restore();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (k = 0; k < 10; k++) {                                                                              /* bulles et points chauds */
      var t2 = (k / 10 + temps * (.025 + (k % 4) * .01)) % 1, j2 = Math.min(P.length - 1, Math.floor(t2 * (P.length - 1))), o2 = bruit1(k * 5.1 + temps * .6) * P[j2].l * .28;
      lueur(ctx, P[j2].x + nor[j2].x * o2, P[j2].y + nor[j2].y * o2, Math.max(4, P[j2].l * .16), [255, 190, 70], .55 * Math.sin(t2 * 3.1416));
    }
    lueur(ctx, B.x, B.y, Math.max(10, B.l * .9), [255, 100, 20], .35);                                       /* le front rougeoie */
    ctx.restore();
  }

  /* ---------- relief du volcan : flancs éclairés par la gauche, cretes, ravines, cailloux, bouche du cratère ---------- */
  function relief(o) {
    o = o || {}; var rng = graineRng(o.graine || 77), X = o.x || 0, Y = o.y || 0, LG = o.largeur || 600, HT = o.hauteur || 330, rim = Math.max(18, LG * .07);
    var G = [], D = [], i, n = 28;
    for (i = 0; i <= n; i++) {   /* silhouette : pente raide en haut, douce en bas, avec des bosses */
      var u = i / n, ex = rim + (LG / 2 - rim) * Math.pow(u, 1.55), bos = bruit1(u * 11 + 1.3) * 7 * u;
      G.push({ x: X - ex - bos, y: Y + HT * u }); D.push({ x: X + ex + bos * .7, y: Y + HT * u });
    }
    var cretes = [], R = 9, k;
    for (k = 0; k < R; k++) { var a = (k / (R - 1)) * 2 - 1, pts = [], b = a * (.7 + .3 * rng()); for (i = 0; i <= 14; i++) { var uu = i / 14, ex2 = (rim + (LG / 2 - rim) * Math.pow(uu, 1.55)) * (a * (.35 + .65 * uu) + bruit1(uu * 6 + k * 2.3) * .06 * uu); pts.push({ x: X + ex2, y: Y + HT * uu + 2 }); } cretes.push({ a: a, pts: pts, b: b }); }
    var rochers = [], m; for (m = 0; m < 320; m++) { var uy = Math.pow(rng(), .8), ex3 = rim + (LG / 2 - rim) * Math.pow(uy, 1.55); rochers.push({ x: X + (rng() * 2 - 1) * ex3 * .96, y: Y + HT * uy, r: 1.2 + rng() * 3.2 * (.4 + uy), c: rng() }); }
    var cache = null;
    function dessin(ctx) {
      var g = ctx.createLinearGradient(X - LG / 2, 0, X + LG / 2, 0); g.addColorStop(0, '#5b3326'); g.addColorStop(.42, '#3a1d18'); g.addColorStop(.75, '#1d0d0c'); g.addColorStop(1, '#0f0707');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(G[0].x, G[0].y); for (i = 1; i < G.length; i++) ctx.lineTo(G[i].x, G[i].y); for (i = D.length - 1; i >= 0; i--) ctx.lineTo(D[i].x, D[i].y); ctx.closePath(); ctx.fill();
      var v = ctx.createLinearGradient(0, Y, 0, Y + HT); v.addColorStop(0, 'rgba(255,150,80,.14)'); v.addColorStop(.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,4,4,.75)');
      ctx.fillStyle = v; ctx.beginPath(); ctx.moveTo(G[0].x, G[0].y); for (i = 1; i < G.length; i++) ctx.lineTo(G[i].x, G[i].y); for (i = D.length - 1; i >= 0; i--) ctx.lineTo(D[i].x, D[i].y); ctx.closePath(); ctx.fill();   /* lueur du haut, brume du bas */
      cretes.forEach(function (c) {   /* cretes : côté éclairé (gauche) clair, côté ombre foncé */
        var lum = Math.max(0, .55 - c.a * .5);
        ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(8,3,3,.4)'; ctx.lineWidth = 9; ctx.beginPath(); c.pts.forEach(function (p, j) { j ? ctx.lineTo(p.x + 3, p.y) : ctx.moveTo(p.x + 3, p.y); }); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,170,110,' + (lum * .22).toFixed(3) + ')'; ctx.lineWidth = 3.5; ctx.beginPath(); c.pts.forEach(function (p, j) { j ? ctx.lineTo(p.x - 1.5, p.y) : ctx.moveTo(p.x - 1.5, p.y); }); ctx.stroke();
      });
      rochers.forEach(function (r) { ctx.fillStyle = r.c < .5 ? 'rgba(10,4,4,.38)' : 'rgba(255,170,120,.12)'; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 6.2832); ctx.fill(); });
      ctx.save(); ctx.translate(X, Y); ctx.scale(1, .3); ctx.fillStyle = '#120606'; ctx.beginPath(); ctx.arc(0, 0, rim, 0, 6.2832); ctx.fill(); ctx.strokeStyle = 'rgba(255,150,90,.35)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();   /* bouche du cratère */
    }
    return { x: X, y: Y, largeur: LG, hauteur: HT, bouche: rim, silhouette: function () { return { gauche: G, droite: D }; }, cretes: cretes, dessiner: function (ctx, ech) {
      if (!global.document || !global.document.createElement || !ctx.drawImage) { dessin(ctx); return; }
      try {
        if (!cache) { var bx = X - LG / 2 - 20, by = Y - rim, w = LG + 40, h = HT + rim + 6, cv = global.document.createElement('canvas'), q = 2; cv.width = Math.round(w * q); cv.height = Math.round(h * q); var cx = cv.getContext('2d'); cx.scale(q, q); cx.translate(-bx, -by); dessin(cx); cache = { cv: cv, bx: bx, by: by, w: w, h: h }; }
        ctx.drawImage(cache.cv, cache.bx, cache.by, cache.w, cache.h);
      } catch (e) { dessin(ctx); }
    } };
  }

  /* ---------- flux de lave : un chemin qui avance lentement et ralentit en refroidissant ---------- */
  function cheminLave(x0, y0, angle, longueur, rng, tire, pas) {
    var pts = [{ x: x0, y: y0 }], x = x0, y = y0, a = angle, n = Math.max(3, Math.round(longueur / (pas || 8))), i; tire = tire == null ? .04 : tire;
    for (i = 1; i <= n; i++) { a += (rng() - .5) * .22 + (Math.PI / 2 - a) * tire; x += Math.cos(a) * (pas || 8); y += Math.sin(a) * (pas || 8); pts.push({ x: x, y: y }); }
    return pts;
  }
  function flux(o) {
    var F = faisceau({ nom: o.nom, a: o.pts[0], b: o.pts[o.pts.length - 1], largeur0: o.largeur0, largeur1: o.largeur1, courbe0: o.courbe0, courbe1: o.courbe1, lumiere: 1, graine: o.graine, echelle: o.echelle });
    F.pts = o.pts; F.larg = o.larg; F.debut = o.debut; F.duree = o.duree; F.avance = 0; F.parent = o.parent || null; F.profondeur = o.profondeur || 0;
    F.maj = function (temps) { var p = (temps - F.debut) / F.duree; p = p < 0 ? 0 : p > 1 ? 1 : p; F.avance = 1 - (1 - p) * (1 - p) * (1 - p); };   /* ralentit : vive au départ, visqueuse à l'arrivée */
    F.points = function () {
      var N = F.pts.length, n = Math.floor(F.avance * (N - 1)) + 1, P = [], i; if (F.avance <= 0 || n < 3) return P;
      for (i = 0; i < n; i++) { var t = i / (N - 1); P.push({ x: F.pts[i].x, y: F.pts[i].y, t: t, r: i / (n - 1), l: F.larg * (1 - .5 * t) }); }
      return P;
    };
    F.dessiner = function (ctx, temps) { dessinerLave(F, ctx, temps); };
    return F;
  }


  /* ---------- rendu d'eau et de laser : un seul corps lisse (sans marches), des filets qui coulent, des lueurs ---------- */
  function normalesLissees(P) {
    var nor = [], i; for (i = 0; i < P.length; i++) { var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy) || 1; nor.push({ x: -dy / L, y: dx / L }); }
    return nor;
  }
  /* une chute d'eau : nappe translucide en trois épaisseurs, filets qui glissent à vitesses différentes, reflets clairs */
  function chute(F, o) {
    var rng = graineRng(F.graine || 7), K = o.filets || 16, fil = [], k;
    for (k = 0; k < K; k++) fil.push({ f: (rng() - .5) * .88, lw: .8 + rng() * 2.2, long: 5 + rng() * 26, trou: 10 + rng() * 44, v: (.75 + rng() * .5) * o.vitesse, al: .22 + rng() * .5, clair: rng() < .35 });
    F.dessiner = function (ctx, temps) {
      if (!F.actif) return; var P = F.points(), nor = normalesLissees(P), n = P.length, i; if (n < 2) return;
      function poly(kk) {
        var G = [], D = [], w;
        for (i = 0; i < n; i++) { w = P[i].l * .5 * kk * (1 + .05 * bruit1(P[i].t * 7 - temps * 1.6 + F.graine)); G.push(P[i].x + nor[i].x * w); G.push(P[i].y + nor[i].y * w); D.push(P[i].x - nor[i].x * w); D.push(P[i].y - nor[i].y * w); }
        ctx.beginPath(); ctx.moveTo(G[0], G[1]); for (i = 1; i < n; i++) ctx.lineTo(G[i * 2], G[i * 2 + 1]); for (i = n - 1; i >= 0; i--) ctx.lineTo(D[i * 2], D[i * 2 + 1]); ctx.closePath();
      }
      ctx.save();
      [[1, .13], [.78, .2], [.52, .3]].forEach(function (c) {   /* du bord vers le cœur : l'eau est plus dense au milieu */
        var g = ctx.createLinearGradient(P[0].x, P[0].y, P[n - 1].x, P[n - 1].y), al = c[1] * o.alpha;
        if (o.entree) { g.addColorStop(0, 'rgba(225,247,255,0)'); g.addColorStop(o.entree, 'rgba(225,247,255,' + (al * 1.5).toFixed(3) + ')'); } else g.addColorStop(0, 'rgba(225,247,255,' + (al * 1.5).toFixed(3) + ')'); g.addColorStop(.55, 'rgba(190,226,245,' + al.toFixed(3) + ')'); g.addColorStop(1, 'rgba(235,248,255,' + (al * .55).toFixed(3) + ')');
        ctx.fillStyle = g; poly(c[0]); ctx.fill();
      });
      if (ctx.setLineDash) {
        ctx.lineCap = 'round';
        fil.forEach(function (t) {
          ctx.setLineDash([t.long, t.trou]); ctx.lineDashOffset = -temps * t.v * 48; ctx.lineWidth = t.lw; ctx.globalAlpha = Math.min(1, t.al * o.alpha);
          ctx.strokeStyle = t.clair ? 'rgb(255,255,255)' : 'rgb(170,214,238)'; ctx.beginPath();
          for (i = 0; i < n; i++) { var x = P[i].x + nor[i].x * P[i].l * t.f, y = P[i].y + nor[i].y * P[i].l * t.f; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.stroke();
        });
        ctx.setLineDash([]);
      }
      ctx.restore();
    };
    return F;
  }
  /* bassin d'impact : écume, ronds qui s'élargissent, reflet */
  function bassin(ctx, x, y, L, temps, q) {
    lueur(ctx, x, y, L * .95, [220, 240, 255], .32 * q);
    ctx.save(); ctx.translate(x, y); ctx.scale(1, .24); ctx.lineWidth = 3;
    for (var j = 0; j < 4; j++) { var ph = (temps * .5 + j / 4) % 1, r = L * (.22 + ph * 1.05); ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(235,248,255,' + ((1 - ph) * .5 * q).toFixed(3) + ')'; ctx.lineWidth = 1 + 3 * (1 - ph); ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.stroke(); }
    ctx.restore();
  }
  /* brume d'impact : de grosses bouffées douces naissent là où l'eau touche le bassin, montent, s'élargissent et se dissipent */
  function brume(ctx, x, y, L, temps, q) {
    var sp = sprite([238, 247, 255]), k;
    function h(n) { var v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }
    function bouffee(px, py, rx, ry, al) { ctx.globalAlpha = Math.max(0, Math.min(1, al)); if (sp) ctx.drawImage(sp, px - rx, py - ry, rx * 2, ry * 2); else { ctx.fillStyle = 'rgb(238,247,255)'; ctx.beginPath(); ctx.arc(px, py, rx, 0, 6.2832); ctx.fill(); } }
    ctx.save();
    for (k = 0; k < Math.round(4 + 3 * q); k++) { var ph = (temps * .12 + h(k) + k / 7) % 1; bouffee(x + (h(k + 9) - .5) * L * 1.4, y - ph * L * 1.1, L * (.55 + ph * .5), L * (.4 + ph * .3), Math.sin(ph * 3.1416) * .14 * q); }   /* voile large et très léger */
    for (k = 0; k < Math.round(10 + 16 * q); k++) {   /* petits filaments : nombreux, fins, qui montent à des vitesses différentes */
      var v = .2 + h(k + 30) * .25, ph2 = (temps * v + h(k + 50)) % 1, dx = (h(k + 70) - .5) * L * 1.5 * (.45 + ph2 * .8), r = L * (.1 + ph2 * .26) * (.7 + h(k + 90) * .6);
      bouffee(x + dx + Math.sin(temps * .9 + k * 1.7) * L * .07 * ph2, y - ph2 * L * (.9 + h(k + 110) * .9), r, r * 1.35, Math.pow(Math.sin(ph2 * 3.1416), .8) * .4 * q);
    }
    ctx.restore();
  }
  /* bras d'eau : un ruisseau qui se détache de la chute, part de côté puis la pesanteur le ramène vers le bas le long du flanc */
  function cheminEau(x0, y0, dir, long, yFin, rng) {
    var pts = [{ x: x0, y: y0 }], x = x0, y = y0, a = dir, pas = 6, n = Math.max(4, Math.round(long / pas)), i;
    for (i = 1; i <= n; i++) {
      a += (rng() - .5) * .16 + (Math.PI / 2 - a) * .06; x += Math.cos(a) * pas; y += Math.sin(a) * pas;
      if (y >= yFin) { pts.push({ x: x, y: yFin }); break; } pts.push({ x: x, y: y });
    }
    return pts;
  }
  function bras(o) {
    var pts = o.pts, N = pts.length, F = faisceau({ nom: o.nom, a: pts[0], b: pts[N - 1], largeur0: 1, largeur1: 1, lumiere: 0, graine: o.graine, echelle: 1 });
    F.chemin = pts; F.larg = o.larg; F.parent = o.parent || null; F.profondeur = o.profondeur || 1;
    F.points = function () { var P = [], i; for (i = 0; i < N; i++) { var t = i / (N - 1); P.push({ x: pts[i].x, y: pts[i].y, t: t, l: F.larg * (1 - .72 * Math.pow(t, .8)) }); } return P; };
    chute(F, { alpha: 1.2, vitesse: 1.25, filets: 9, entree: .16 });
    var d0 = F.dessiner; F.dessiner = function (ctx, temps) { d0(ctx, temps); var e = pts[N - 1]; lueur(ctx, e.x, e.y, F.larg * 1.6, [225, 240, 255], .3); };   /* petite écume là où le bras touche l'eau */
    return F;
  }
  /* lèvre de la cascade : un bourrelet d'eau arrondi, pas un trapèze */
  function levre(F, L) {
    F.dessiner = function (ctx, temps) {
      if (!F.actif) return; var x = F.a.x, y = F.a.y + 6; ctx.save();
      var g = ctx.createLinearGradient(x, y - L * .1, x, y + L * .2); g.addColorStop(0, 'rgba(245,252,255,.75)'); g.addColorStop(1, 'rgba(190,226,245,.15)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - L * .6, y - L * .05); ctx.quadraticCurveTo(x, y - L * .2 + Math.sin(temps * 2) * 1.5, x + L * .6, y - L * .05); ctx.quadraticCurveTo(x + L * .3, y + L * .22, x, y + L * .26); ctx.quadraticCurveTo(x - L * .3, y + L * .22, x - L * .6, y - L * .05); ctx.closePath(); ctx.fill();
      ctx.restore(); lueur(ctx, x, y, L * .5, [235, 248, 255], .16);
    };
  }
  /* laser : halo doux, cœur blanc qui vacille, grains d'énergie qui courent, bornes aux deux bouts */
  function dessinerLaser(F, S, ctx, temps) {
    if (!F.actif) return; var P = F.points(), n = P.length, w = P[0].l, c = F.couleurBase, fl = 1 + .07 * Math.sin(temps * 47) + .04 * Math.sin(temps * 113), ex = 1 + S.chaleur * .9, i, k;
    function trait(lw, col, al) { ctx.strokeStyle = rgba(col, 1); ctx.globalAlpha = Math.min(1, al); ctx.lineWidth = lw; ctx.beginPath(); for (i = 0; i < n; i++) i ? ctx.lineTo(P[i].x, P[i].y) : ctx.moveTo(P[i].x, P[i].y); ctx.stroke(); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    trait(w * 7 * fl * ex, c, .05); trait(w * 4 * fl * ex, c, .09); trait(w * 2.2 * fl, c, .2); trait(w * 1.1, c, .55); trait(w * .5, [255, 255, 255], .95);
    ctx.restore();
    for (k = 0; k < 6; k++) { var u = (temps * 1.4 * (F.vitesseTexture || 1) + k / 6) % 1, j = Math.min(n - 1, Math.floor(u * (n - 1))); lueur(ctx, P[j].x, P[j].y, w * 1.7, [255, 190, 225], .55); }   /* grains d'énergie */
    [P[0], P[n - 1]].forEach(function (b) {
      lueur(ctx, b.x, b.y, w * 3.2 * fl, c, .55); ctx.save(); ctx.fillStyle = '#14101e'; ctx.strokeStyle = rgba(c, .9); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, w * .95, 0, 6.2832); ctx.fill(); ctx.stroke(); ctx.restore();
      lueur(ctx, b.x, b.y, w * .9, [255, 255, 255], .85);
    });
  }

  /* ---------- préréglages tirés des tutoriels (valeurs en studs et en secondes) ---------- */
  function laser(o) {
    o = o || {}; var S = scene('laser'), f = faisceau({ nom: 'laser', a: o.a || { x: 0, y: 0 }, b: o.b || { x: 200, y: 0 }, largeur0: 4, largeur1: 4, lumiere: .5, vitesseTexture: 2, motif: 'stries', stries: 3, longueurTexture: 3,
      couleur: constante(o.couleur || [255, 47, 137]), transparence: sequence([[0, .15], [.5, 0], [1, .15]]), echelle: o.echelle });
    f.couleurBase = o.couleur || [255, 47, 137]; S.ajouter(f); S.faisceau = f; S.touches = 0; S.chaleur = 0; S.anneaux = []; var attente = 0;
    var etincelles = emetteur({ nom: 'etincelles-laser', forme: 'etincelle', vie: [.2, .6], vitesse: [20, 40], angle: 180, frottement: 10, lumiere: 1, max: 150, couleur: sequence([[0, [255, 255, 255]], [.4, [255, 47, 137]], [1, [120, 10, 60]]]), taille: constante(1), transparence: sequence([[0, 0], [1, 1]]), echelle: o.echelle, graine: 5 });
    S.ajouter(etincelles);
    /* test de contact sans danger : renvoie 'touche' au plus une fois par 0,8 s, les étincelles sont le seul effet */
    S.verifier = function (forme, dt) {
      attente = Math.max(0, attente - (dt || 0)); if (attente > 0 || !f.touche(forme)) return null;
      attente = .8; S.touches++; S.chaleur = 1; S.anneaux.push({ x: forme.x, y: forme.y, t: 0 }); etincelles.emettre(30, { x: forme.x, y: forme.y }); return { evenement: 'touche', x: forme.x, y: forme.y };
    };
    var maj0 = S.maj, dess0 = S.dessiner, rngL = graineRng(41), cumul = 0;
    S.maj = function (dt) {
      maj0(dt); S.chaleur = Math.max(0, S.chaleur - dt * 2.2); S.anneaux.forEach(function (r) { r.t += dt; }); S.anneaux = S.anneaux.filter(function (r) { return r.t < .6; });
      cumul += dt * 16 * S.q; while (cumul >= 1) { cumul -= 1; var u = rngL(); etincelles.emettre(1, { x: f.a.x + (f.b.x - f.a.x) * u, y: f.a.y + (f.b.y - f.a.y) * u }); }   /* crépitement le long du faisceau */
    };
    S.dessiner = function (ctx) {
      dessinerLaser(f, S, ctx, S.temps);
      S.anneaux.forEach(function (r) { var k = r.t / .6; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - k; ctx.strokeStyle = rgba(f.couleurBase, 1); ctx.lineWidth = 3 * (1 - k) + 1; ctx.beginPath(); ctx.arc(r.x, r.y, 8 + k * 46, 0, 6.2832); ctx.stroke(); ctx.restore(); });
      S.emetteurs.forEach(function (e) { e.dessiner(ctx); });
    };
    return S;
  }

  function explosion(o) {
    o = o || {}; var S = scene('explosion'), pos = { x: o.x || 0, y: o.y || 0 };
    var etincelles = emetteur({ nom: 'Explosion', forme: 'etincelle', vie: [.2, .6], vitesse: [20, 40], angle: 180, frottement: 10, lumiere: 1, actif: false, max: 400, echelle: o.echelle, puissance: o.puissance || 4,
      couleur: sequence([[0, [255, 255, 235]], [.25, [255, 200, 60]], [.7, [255, 90, 20]], [1, [90, 20, 10]]]), taille: sequence([[0, 1.6], [1, .3]]), transparence: sequence([[0, 0], [.5, .2], [1, 1]]), graine: 11 });
    var fumee = emetteur({ nom: 'fumee', vie: [.6, 1.2], vitesse: [4, 10], angle: 180, frottement: 3, lumiere: 0, actif: false, max: 120, echelle: o.echelle, puissance: o.puissance || 4,
      couleur: sequence([[0, [90, 80, 75]], [1, [40, 40, 40]]]), taille: sequence([[0, 3], [1, 9]]), transparence: sequence([[0, .5], [1, 1]]), graine: 12 });
    etincelles.position = fumee.position = pos; S.ajouter(etincelles); S.ajouter(fumee); S.etincelles = etincelles; S.position = pos;
    /* éclat ponctuel : EMIT_AMOUNT = 100 dans le tutoriel */
    S.eclair = 0; S.lieu = pos;
    S.declencher = function (x, y) { var p = { x: x == null ? pos.x : x, y: y == null ? pos.y : y }; S.lieu = p; S.eclair = 1; var n = etincelles.emettre(100, p); fumee.emettre(14, p); return n; };
    var maj0 = S.maj, dess0 = S.dessiner;
    S.maj = function (dt) { maj0(dt); S.eclair = Math.max(0, S.eclair - dt * 4); };
    S.dessiner = function (ctx) { if (S.eclair > .02) lueur(ctx, S.lieu.x, S.lieu.y, 45 * (o.echelle || ECHELLE) * (1.4 - S.eclair * .4), [255, 210, 110], S.eclair); dess0(ctx); };   /* la lumière « Flash » */
    return S;
  }

  function cascade(o) {
    o = o || {}; var S = scene('cascade'), x = o.x || 0, y = o.y || 0, H = o.hauteur || 300, ech = o.echelle || ECHELLE, L = (o.largeur || 20) * ech;
    var bleuBlanc = sequence([[0, [208, 247, 255]], [.135, [210, 246, 255]], [.25, [255, 255, 255]], [.384, [163, 187, 202]], [.757, [214, 229, 248]], [1, [255, 255, 255]]]);
    var transp = sequence([[0, 1], [.115, 0], [.835, 0], [.881, .994], [1, 1]]);
    /* Trois couches de vitesses différentes : l'écart de vitesse donne la profondeur (parallaxe) */
    var ecoulement = faisceau({ nom: 'OutflowWater', a: { x: x, y: y - 10 }, b: { x: x, y: y + 20 }, largeur0: 60 * L / (20 * ech), largeur1: 20 * L / (20 * ech), vitesseTexture: .4, longueurTexture: 64, couleur: bleuBlanc, transparence: sequence([[0, 1], [.3, .45], [.8, .45], [1, 1]]), motif: 'lisse', segments: 8, echelle: ech });
    var rapide = faisceau({ nom: 'FastDrop', a: { x: x, y: y }, b: { x: x, y: y + H }, largeur0: 5, largeur1: 10, courbe0: 10, courbe1: 20, vitesseTexture: 1.3, longueurTexture: 2, couleur: bleuBlanc, transparence: transp, motif: 'stries', stries: 5, segments: 40, echelle: ech });
    var lente = faisceau({ nom: 'SlowDrop', a: { x: x, y: y }, b: { x: x, y: y + H }, largeur0: 5, largeur1: 20, courbe0: 10, courbe1: 20, vitesseTexture: 1, longueurTexture: 1.5, couleur: bleuBlanc, transparence: transp, motif: 'stries', stries: 4, segments: 40, echelle: ech });
    chute(lente, { alpha: .9, vitesse: 1, filets: 14 }); chute(rapide, { alpha: 1.1, vitesse: 1.7, filets: 18 }); levre(ecoulement, L);
    S.ajouter(lente); S.ajouter(rapide); S.ajouter(ecoulement);
    /* bras qui se séparent de chaque côté et ruissellent sur le flanc ; chaque bras en porte un plus fin */
    S.bras = []; var rngB = graineRng(o.graine || 63), yFin = y + H, demi = function (fr) { return (5 + 15 * fr) * ech * .5; };
    function nouveau(nom, x0, y0, dir, long, larg, parent, prof) { var b = bras({ nom: nom, pts: cheminEau(x0, y0, dir, long, yFin, rngB), larg: larg, graine: 70 + S.bras.length * 3, parent: parent, profondeur: prof }); S.bras.push(b); return b; }
    if (o.bras !== false) [[1, .22, 1.3, 'Bras-droit'], [-1, .3, 1.3, 'Bras-gauche'], [1, .52, 1.1, 'Bras-droit-bas'], [-1, .6, 1.1, 'Bras-gauche-bas']].forEach(function (c) {
      var side = c[0], fr = c[1], large = demi(fr) * 2 * .85, b = nouveau(c[3], x + side * demi(fr) * .12, y + H * fr, side > 0 ? .5 : Math.PI - .5, H * c[2], large, null, 1);   /* le bras naît au cœur de la chute, aussi large qu'elle, puis s'écarte et s'affine */
      if (c[1] < .4) { var mi = Math.floor(b.chemin.length * .45), m = b.chemin[mi]; nouveau(c[3] + '-fin', m.x, m.y, side > 0 ? .85 : Math.PI - .85, H * 1.1, large * .6, b, 2); }   /* le bras se sépare lui aussi */
    });
    var base = { x: x, y: y + H };
    var blanc = sequence([[0, [255, 255, 255]], [1, [225, 238, 250]]]);
    S.ajouter(Object.assign(emetteur({ nom: 'SplashDense', vie: [.25, .35], debit: 30, vitesse: [20, 35], angle: 50, acceleration: { x: 0, y: 40 }, lumiere: .5, couleur: blanc, taille: sequence([[0, 1.81], [1, 5.75]]), transparence: sequence([[0, .2], [1, 1]]), echelle: ech, graine: 21, max: 120 }), { position: base }));
    S.ajouter(Object.assign(emetteur({ nom: 'SplashDroplets', vie: [.15, .6], debit: 20, vitesse: [20, 35], angle: 60, acceleration: { x: 0, y: 40 }, couleur: blanc, taille: sequence([[0, 1.81], [1, 3]]), transparence: sequence([[0, .1], [1, 1]]), echelle: ech, graine: 22, max: 100 }), { position: base }));
    S.ajouter(Object.assign(emetteur({ nom: 'GentleWW', vie: [1.25, 1.5], debit: 12, vitesse: [15, 18], angle: 5, acceleration: { x: 0, y: 35 }, frottement: .25, lumiere: .6, direction: Math.PI / 2, couleur: blanc, taille: sequence([[0, 5], [1, 14]]), transparence: sequence([[0, .3], [1, 1]]), echelle: ech, graine: 23, max: 80 }), { position: { x: x, y: y } }));
    S.ajouter(Object.assign(emetteur({ nom: 'Mist', vie: [.5, 1], debit: 20, vitesse: [35, 50], angle: 25, acceleration: { x: -10, y: -25 }, frottement: 1.5, direction: -Math.PI / 2, couleur: constante([235, 245, 255]), taille: sequence([[0, 8], [1, 10]]), transparence: sequence([[0, .8], [.4, .85], [1, 1]]), echelle: ech, graine: 24, max: 80 }), { position: base }));
    S.ajouter(Object.assign(emetteur({ nom: 'RiseMist', vie: 4, debit: 3, vitesse: 25, angle: 20, frottement: 1, direction: -Math.PI / 2, couleur: constante([240, 248, 255]), taille: sequence([[0, 20], [1, 25]]), transparence: sequence([[0, 1], [.3, .8], [1, 1]]), echelle: ech, graine: 25, max: 40 }), { position: base }));
    S.arcEnCiel = emetteur({ nom: 'Rainbow', vie: [1.5, 2.5], debit: .25, vitesse: 0, lumiere: 1, couleur: sequence([[0, [255, 110, 110]], [.33, [255, 240, 120]], [.66, [110, 230, 140]], [1, [120, 150, 255]]]), taille: constante(25), transparence: sequence([[0, 1], [.3, .75], [.7, .75], [1, 1]]), echelle: ech, graine: 26, max: 6 });
    S.arcEnCiel.position = { x: x + 40, y: y + H - 40 }; S.ajouter(S.arcEnCiel);
    var dessC = S.dessiner; S.dessiner = function (ctx) { bassin(ctx, base.x, base.y, L, S.temps, Math.max(.3, S.q)); S.bras.forEach(function (b) { b.dessiner(ctx, S.temps); }); dessC(ctx); if (S.q > 0) brume(ctx, base.x, base.y, L, S.temps, S.q); };   /* la brume passe devant la chute */
    return S;
  }

  function volcan(o) {
    o = o || {}; var S = scene('volcan'), x = o.x || 0, y = o.y || 0, ech = o.echelle || ECHELLE;
    var braise = sequence([[0, [130, 53, 2]], [.5, [224, 82, 0]], [1, [147, 5, 0]]]);
    var emb = emetteur({ nom: 'Embers', vie: [1, 5], debit: 14, vitesse: [5, 8], angle: 180, acceleration: { x: 0, y: -10 }, frottement: .8, lumiere: 1, etirement: .5, puissance: 2.5, couleur: braise, taille: sequence([[0, .313], [1, 0]]), transparence: sequence([[0, .6], [.2, 0], [1, 1]]), echelle: ech, graine: 31, max: 200 });
    var splash = emetteur({ nom: 'SplashFill', vie: 1.5, debit: 8, vitesse: [12, 20], angle: 45, acceleration: { x: 0, y: 25 }, frottement: 1, lumiere: 1, couleur: constante([255, 152, 33]), taille: sequence([[0, 1.25], [1, 6.38]]), transparence: sequence([[0, 1], [.19, 0], [.795, 0], [1, 1]]), echelle: ech, graine: 32, max: 80 });
    var fumee = emetteur({ nom: 'Smoke', vie: [50, 60], debit: .3, vitesse: 5, angle: 5, acceleration: { x: 0, y: -7 }, frottement: 1, lumiere: .1, rotation: [-360, 360], vitesseRotation: [-5, 5],
      couleur: sequence([[0, [0, 0, 0]], [.374, [195, 104, 76]], [.469, [225, 121, 86]], [.709, [111, 111, 111]], [1, [113, 113, 113]]]), taille: sequence([[0, 40], [1, 100]]), transparence: sequence([[0, 1], [.06, .62], [.845, .62], [1, 1]]), echelle: ech * .3, graine: 33, max: 20 });   /* le volcan de Roblox fait des centaines de studs : la fumée est réduite à 30 % pour un écran */
    var ondulations = emetteur({ nom: 'Ripples', vie: [5, 8], debit: 12, vitesse: .01, lumiere: 1, couleur: sequence([[0, [130, 53, 2]], [.5, [224, 37, 0]], [1, [147, 5, 0]]]), taille: sequence([[0, 3], [.497, 6], [1, 3]]), transparence: sequence([[0, 1], [.5, .62], [1, 1]]), echelle: ech, graine: 34, max: 120 });   /* ondulations plus petites et moins opaques qu'au tutoriel : l'addition de lumière brûlait le cratère */
    [emb, splash, fumee, ondulations].forEach(function (e) { e.position = { x: x, y: y }; S.ajouter(e); });
    S.lueurs.push({ x: x, y: y, rayon: 60 * ech, couleur: [255, 85, 0], intensite: .75 });
    var LG = o.largeur || 200 * ech, HT = o.hauteur || 110 * ech, rng = graineRng(o.graine || 5), larg = Math.max(22, LG * .09);
    S.relief = relief({ x: x, y: y, largeur: LG, hauteur: HT, graine: o.graine || 77 });
    /* L'arbre des coulées : un tronc qui descend du cratère, puis des branches qui se séparent et se resserrent.
     * Les coulées avancent lentement (des dizaines de secondes) et suivent la pente ; la branche cadette part plus tard. */
    function branche(parent, frac, angle, long, largeur, retard, duree, nom, prof) {
      var d = parent ? parent.pts[Math.min(parent.pts.length - 1, Math.floor(parent.pts.length * frac))] : { x: x + 2, y: y + 4 };
      var f = flux({ nom: nom, pts: cheminLave(d.x, d.y, angle, long, rng, parent ? .02 : .05), larg: largeur, debut: retard, duree: duree, parent: parent, profondeur: prof, largeur0: 50, largeur1: 50, courbe0: -50, courbe1: 5, graine: 5 + (nom.length + (prof || 0) * 3), echelle: ech * .6 });
      S.coulees.push(f); S.ajouter(f); return f;
    }
    S.coulees = [];
    var tronc = branche(null, 0, Math.PI / 2 + .12, HT * .36, larg, 0, 6, 'Magma', 0);
    var b1 = branche(tronc, 1, Math.PI / 2 + .85, HT * .55, larg * .66, 4.5, 9, 'Branche-droite', 1);
    var b2 = branche(tronc, 1, Math.PI / 2 - .6, HT * .46, larg * .6, 5, 9, 'Branche-gauche', 1);
    branche(b1, .5, Math.PI / 2 + .1, HT * .36, larg * .42, 9, 8, 'Rameau-droit', 2);
    branche(b2, .55, Math.PI / 2 - 1.05, HT * .26, larg * .4, 9.5, 7, 'Rameau-gauche', 2);
    branche(b1, .78, Math.PI / 2 + 1.2, HT * .22, larg * .34, 11, 6, 'Rameau-lointain', 2);
    S.coulee = tronc;
    var maj0 = S.maj, dess0 = S.dessiner; S.depart = 0;
    S.maj = function (dt) { maj0(dt); S.coulees.forEach(function (f) { f.maj(S.temps - S.depart); }); };
    S.relancer = function () { S.depart = S.temps; S.coulees.forEach(function (f) { f.avance = 0; }); };   /* nouvelle éruption : les coulées repartent du cratère */
    S.dessiner = function (ctx) { S.relief.dessiner(ctx); dess0(ctx); };
    S.fumee = fumee; S.braises = emb;
    return S;
  }

  /* Valeurs de lumière des tutoriels, pour three.js ou le fond d'un jeu (hex ou rgb 0-255) */
  var LUMIERES = {
    volcan: { lumieres: [{ nom: 'LightCaldera', intensite: 15, couleur: [255, 85, 0], portee: 60 }, { nom: 'LightMagma', intensite: 2, couleur: [255, 81, 0], portee: 50 }], ambiance: [133, 152, 176], luminosite: 2, heure: 4.3, exposition: -1, bloom: { intensite: .75, taille: 80, seuil: .85 }, correction: { luminosite: .017, contraste: .25, saturation: -.15, teinte: [255, 214, 143] } },
    laser: { lumieres: [{ nom: 'LightLaser', intensite: 3, couleur: [255, 47, 137], portee: 30 }], bloom: { intensite: .5, taille: 24, seuil: .9 } },
    cascade: { lumieres: [], bloom: { intensite: .3, taille: 30, seuil: .9 } },
    explosion: { lumieres: [{ nom: 'Flash', intensite: 10, couleur: [255, 200, 90], portee: 40 }], bloom: { intensite: .6, taille: 40, seuil: .8 } }
  };
  function reglagesLumiere(n) { var r = LUMIERES[n]; return r ? JSON.parse(JSON.stringify(r)) : null; }

  var SAVOIR = {
    sujet: 'effets : faisceaux, cascades, volcans, explosions', version: VERSION, date: '2026-12-07', moduleNom: 'kwelafe-fx-effets.js',
    resume: 'Techniques de particules et de faisceaux apprises des tutoriels VFX de Roblox Creator Docs : séquences de couleur, de taille et de transparence, frottement, éclat ponctuel, faisceaux courbes, couches de vitesses pour la profondeur, lumières locales et bloom. Refaites par code pour La Réunion (lave du Piton de la Fournaise, cascades de Salazie et du Bras de la Plaine, étincelles et lasers).',
    sources: ['create.roblox.com/docs/tutorials/use-case-tutorials/vfx/laser-traps-with-beams', 'create.roblox.com/docs/tutorials/use-case-tutorials/vfx/create-waterfalls', 'create.roblox.com/docs/tutorials/use-case-tutorials/vfx/create-volcanoes', 'create.roblox.com/docs/tutorials/use-case-tutorials/vfx/use-particles-for-explosions'],
    types: [
      { id: 'faisceau', nom: 'Faisceaux', regle: 'Un faisceau relie deux points ; Bézier avec courbe0 et courbe1 ; largeurs de départ et d\'arrivée ; stries qui défilent. Il n\'a pas de collision propre : utiliser touche({x,y,r}).' },
      { id: 'cascade', nom: 'Cascades', regle: 'Trois couches de faisceaux à vitesses différentes (profondeur), éclaboussures denses et gouttes en bas, eau blanche, mousse, brume qui monte, arc-en-ciel très rare en addition de lumière.' },
      { id: 'volcan', nom: 'Volcans', regle: 'Braises vers le haut, éclaboussures de lave qui retombent, ondulations de surface, panache de fumée lent et immense, coulée en faisceau, lumière locale orange et bloom. Pas de cendres distinctes : la lueur vient de la lumière.' },
      { id: 'explosion', nom: 'Explosions', regle: 'Ne pas émettre en continu : un éclat unique de 100 étincelles, durée de vie 0,2 à 0,6 s, vitesse 20 à 40, frottement 10, toutes directions, couleur et transparence qui évoluent.' }
    ],
    regles: [
      'Une couche = un rôle (étincelle, fumée, braise, brume) : plusieurs émetteurs simples valent mieux qu\'un seul réglé à l\'extrême.',
      'Couleur, taille et transparence évoluent toujours avec l\'âge de la particule (séquences), jamais en valeur fixe.',
      'L\'effet qui éblouit (lumière ≥ 0,5) s\'additionne ; la fumée et la brume ne s\'additionnent pas.',
      'Un laser ou une lave ne tue jamais : le jeu reçoit l\'événement « touche » et choisit une réponse douce, sans minuteur ni pression.',
      'Sur petit appareil, baisser qualite() avant de baisser la résolution ; qualite(0) coupe tout proprement.',
      'Les textures de Roblox ne se copient pas : les stries et lueurs sont fabriquées par code.'
    ],
    pieges: [
      'Un émetteur continu pour une explosion : l\'effet ne finit jamais. Utiliser emettre(n).',
      'Fumée de volcan : durée de vie de 50 à 60 s dans le tutoriel, mais le plafond max la limite ; ne pas la monter au-dessus de 30 particules sur mobile.',
      'Le tutoriel mélange millisecondes et secondes pour la brume et l\'arc-en-ciel : ici tout est en secondes.',
      'Ne pas empiler lumière additive et résolution dynamique de KwFX Cinéma ou Échelle sur le même canvas sans mesurer.'
    ]
  };

  var API = {
    version: VERSION, relief: relief, sequence: sequence, valeur: valeur, couleur: couleur, constante: constante, emetteur: emetteur, faisceau: faisceau, scene: scene, lueur: lueur,
    laser: laser, explosion: explosion, cascade: cascade, volcan: volcan, reglagesLumiere: reglagesLumiere, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR
  };
  global.KwFX_EFFETS = API;
  if (global.KwFX) global.KwFX.effets = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
