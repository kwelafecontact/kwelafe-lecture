/*!
 * KwTempete : décor de tempête vivant pour les jeux Kwélafé vus de dessus (savoir à reprendre dans les prochains jeux)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Ce que ça dessine, tout en canvas 2D, léger pour iPhone et iPad :
 *   - le vent LOCAL autour de l'œil (il tourne dans le sens des aiguilles d'une montre dans l'hémisphère sud, fort au mur de l'œil, calme dans l'œil) ;
 *   - des cocotiers et des filaos vus de dessus, dont les palmes plient et se couchent dans le vent ;
 *   - la houle : écume qui court le long de la côte et grandes ondes qui s'éloignent de l'île ;
 *   - des rafales (traits de vent par à-coups), des éclairs ramifiés avec le flash, des abris qui rayonnent, un coin de soleil dans l'œil.
 *
 *   const T = KwTempete.creer({ coast: [[x,y],...], lieux: [[nom,x,y],...], rnd });
 *   T.vent(x, y, oeil, I)                         // -> { dx, dy, m } direction (unitaire) et force 0..1 au point
 *   T.houle(c, w2s, k, I, t)                      // écume + ondes
 *   T.palmiers(c, w2s, k, oeil, I, t, W, H)       // arbres qui plient
 *   T.rafales(c, W, H, I, ventEcran, t, dt)       // ventEcran(px,py) -> [dx,dy,m]
 *   T.eclairs(c, W, H, I, dt, onEclair)           // renvoie la force du flash 0..1
 *   T.halo(c, x, y, r, couleur, t)                // lumière d'un abri (additif)
 *   T.accalmie(c, x, y, R, f)                     // soleil dans l'œil, f de 0 à 1
 * Aucune dépendance. Les nombres de particules sont bornés (le moteur KwFX peut baisser I sur un appareil lent).
 */
(function (global) {
  'use strict';
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function creer(o) {
    o = o || {}; var rnd = o.rnd || Math.random, coast = o.coast || [], lieux = o.lieux || [];
    var T = {}, arbres = [], bolts = [], gust = [], gustN = 0;

    /* arbres : le long de la côte (un peu dans les terres) et autour des villes */
    var perim = 0; for (var i = 0; i < coast.length; i++) { var a = coast[i], b = coast[(i + 1) % coast.length]; perim += Math.hypot(a[0] - b[0], a[1] - b[1]); }
    var pas = 5.2, acc = 0;
    for (var j = 0; j < coast.length; j++) {
      var p = coast[j], q = coast[(j + 1) % coast.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (var s = acc; s < L; s += pas) { var f = s / L, x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f, d = Math.hypot(x, y) || 1;
        arbres.push({ x: x - x / d * 1.1 + (rnd() - .5) * .8, y: y - y / d * 1.1 + (rnd() - .5) * .8, ph: rnd() * 6.28, esp: rnd() < .72 ? 'coco' : 'filao', s: .8 + rnd() * .5 }); }
      acc = (acc + (L % pas)) % pas;
    }
    lieux.forEach(function (l) { for (var n = 0; n < 3; n++) arbres.push({ x: l[1] + (rnd() - .5) * 3.2, y: l[2] + (rnd() - .5) * 3.2, ph: rnd() * 6.28, esp: rnd() < .6 ? 'coco' : 'filao', s: .7 + rnd() * .5 }); });
    T.nbArbres = arbres.length;

    T.vent = function (x, y, oeil, I) {
      var rx = x - oeil[0], ry = y - oeil[1], d = Math.hypot(rx, ry) || .001;
      var tx = -ry / d, ty = rx / d, ix = -rx / d, iy = -ry / d;                     // tangente (sens horaire à l'écran) + un peu d'appel d'air vers l'œil
      var dx = tx * .92 + ix * .38, dy = ty * .92 + iy * .38, n = Math.hypot(dx, dy) || 1;
      var m = clamp(I * clamp(1.18 - d / 85, .1, 1), 0, 1); if (d < 7) m *= .12 + d / 7 * .5;
      return { dx: dx / n, dy: dy / n, m: m };
    };

    T.houle = function (c, w2s, k, I, t) {
      if (I < .03 || !coast.length) return;
      var n = coast.length, i, P = coast.map(function (p) { return w2s(p[0], p[1]); });
      function trace(sc) { c.beginPath(); var o0 = w2s(0, 0); for (i = 0; i < n; i++) { var x = o0[0] + (P[i][0] - o0[0]) * sc, y = o0[1] + (P[i][1] - o0[1]) * sc; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); }
      c.save(); c.lineJoin = 'round';
      for (var r = 0; r < 3; r++) {                                                      // grandes ondes qui s'éloignent
        var ph = (t * (.12 + .22 * I) + r / 3) % 1; trace(1.012 + ph * .09); c.lineWidth = 2 + 4 * I * (1 - ph); c.strokeStyle = 'rgba(235,248,255,' + (.34 * I * (1 - ph)).toFixed(3) + ')'; c.stroke();
      }
      trace(1); c.lineWidth = 3 + k * .22 * I; c.strokeStyle = 'rgba(255,255,255,' + (.16 + .3 * I).toFixed(3) + ')'; c.stroke();            // écume continue
      c.setLineDash([k * .9 + 3, k * 1.3 + 6]); c.lineDashOffset = -t * (14 + 60 * I); c.lineWidth = 2 + k * .12; c.strokeStyle = 'rgba(255,255,255,' + (.35 + .45 * I).toFixed(3) + ')'; c.stroke(); c.setLineDash([]);
      c.restore();
    };

    function palme(c, x, y, L, ang, w, dxw, dyw, col) {
      var tx = x + Math.cos(ang) * L, ty = y + Math.sin(ang) * L;
      tx += dxw * w * L * .55; ty += dyw * w * L * .55;
      var mx = x + (tx - x) * .55 - dyw * w * L * .12, my = y + (ty - y) * .55 + dxw * w * L * .12;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, tx, ty); c.strokeStyle = col; c.stroke();
    }
    T.palmiers = function (c, w2s, k, oeil, I, t, W, H) {
      var L0 = clamp(k * .75, 4.5, 14); c.save(); c.lineCap = 'round';
      for (var i = 0; i < arbres.length; i++) {
        var a = arbres[i], p = w2s(a.x, a.y); if (p[0] < -20 || p[1] < -20 || p[0] > W + 20 || p[1] > H + 20) continue;
        var v = T.vent(a.x, a.y, oeil, I), w = v.m, sw = Math.sin(t * (2.2 + 5 * w) + a.ph) * (.05 + .3 * w), L = L0 * a.s * (1 - .12 * w);
        if (a.esp === 'coco') {
          c.lineWidth = Math.max(1.4, L * .17); var nF = 8;
          for (var f = 0; f < nF; f++) { var ang = f * 6.283 / nF + a.ph * .3, aw = Math.atan2(v.dy, v.dx), diff = Math.atan2(Math.sin(aw - ang), Math.cos(aw - ang)); ang += diff * w * .55 + sw * Math.sin(f * 1.7); palme(c, p[0], p[1], L, ang, w, v.dx, v.dy, f % 2 ? '#2f7a3a' : '#1f5a2e'); }
          c.fillStyle = '#6b4a2a'; c.beginPath(); c.arc(p[0], p[1], Math.max(1.2, L * .13), 0, 7); c.fill();
        } else {
          c.lineWidth = Math.max(1, L * .1); for (var g = 0; g < 9; g++) { var an = g * 6.283 / 9 + a.ph; palme(c, p[0], p[1], L * .8, an + sw * .6, w * .8, v.dx, v.dy, g % 2 ? '#3f8a52' : '#2a6a40'); }
        }
      }
      c.restore();
    };

    T.rafales = function (c, W, H, I, ventEcran, t, dt) {
      if (I < .12) return;
      var env = clamp(.35 + .65 * (Math.sin(t * .9) * .5 + Math.sin(t * 2.3 + 1) * .5 + .4), 0, 1);
      var cible = Math.floor((10 + 56 * I) * env); gustN = cible;
      while (gust.length < cible) { var px = rnd() * W, py = rnd() * H, v = ventEcran(px, py); gust.push({ x: px, y: py, dx: v[0], dy: v[1], m: v[2], l: 24 + rnd() * 46, life: 0, dur: .5 + rnd() * .7 }); }
      c.save(); c.lineCap = 'round'; c.lineWidth = 1.4; c.beginPath(); var alpha = 0;
      for (var i = gust.length - 1; i >= 0; i--) { var g = gust[i]; g.life += dt; if (g.life > g.dur || i >= cible + 4) { gust.splice(i, 1); continue; }
        var sp = (120 + 520 * g.m * I) * dt; g.x += g.dx * sp; g.y += g.dy * sp;
        var f = g.life / g.dur, a = Math.sin(f * Math.PI); alpha = .12 + .4 * I * a * g.m;
        c.strokeStyle = 'rgba(235,245,255,' + alpha.toFixed(3) + ')'; c.beginPath(); c.moveTo(g.x, g.y); c.lineTo(g.x - g.dx * g.l * (.5 + g.m), g.y - g.dy * g.l * (.5 + g.m)); c.stroke(); }
      c.restore();
    };

    function bolt(W, H) {
      var x = rnd() * W * .8 + W * .1, y = -10, pts = [[x, y]], ty = H * (.35 + rnd() * .45);
      while (y < ty) { x += (rnd() - .5) * 46; y += 18 + rnd() * 26; pts.push([x, y]); }
      var br = []; for (var i = 2; i < pts.length - 1; i++) if (rnd() < .35) { var b = [pts[i]], bx = pts[i][0], by = pts[i][1], d = rnd() < .5 ? -1 : 1; for (var j = 0; j < 3; j++) { bx += d * (10 + rnd() * 20); by += 12 + rnd() * 16; b.push([bx, by]); } br.push(b); }
      return { pts: pts, br: br, life: 0, dur: .32 };
    }
    T.eclairs = function (c, W, H, I, dt, onEclair) {
      if (I > .5 && rnd() < dt * (.15 + 1.2 * I * I)) { bolts.push(bolt(W, H)); if (onEclair) onEclair(I); }
      var flash = 0; c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
      for (var i = bolts.length - 1; i >= 0; i--) { var b = bolts[i]; b.life += dt; if (b.life > b.dur) { bolts.splice(i, 1); continue; }
        var f = 1 - b.life / b.dur, fl = b.life < .08 ? 1 : f; flash = Math.max(flash, fl);
        function ligne(pts, w, col) { c.beginPath(); pts.forEach(function (p, j) { j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
        ligne(b.pts, 7, 'rgba(190,210,255,' + (.25 * fl).toFixed(3) + ')'); ligne(b.pts, 2.4, 'rgba(255,255,255,' + fl.toFixed(3) + ')'); b.br.forEach(function (br) { ligne(br, 1.4, 'rgba(235,240,255,' + (.8 * fl).toFixed(3) + ')'); }); }
      c.restore(); return flash;
    };

    T.halo = function (c, x, y, r, col, t) {
      var pul = .75 + .25 * Math.sin(t * 3 + x), R = r * (1 + .15 * Math.sin(t * 2 + y));
      c.save(); c.globalCompositeOperation = 'lighter';
      var g = c.createRadialGradient(x, y, 0, x, y, R * 2.4); g.addColorStop(0, col + 'aa'); g.addColorStop(.4, col + '44'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.globalAlpha = pul; c.beginPath(); c.arc(x, y, R * 2.4, 0, 7); c.fill();
      c.globalAlpha = .28 * pul; c.fillStyle = col; for (var i = 0; i < 6; i++) { var a = i * 1.047 + t * .35; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - .08) * R * 2.8, y + Math.sin(a - .08) * R * 2.8); c.lineTo(x + Math.cos(a + .08) * R * 2.8, y + Math.sin(a + .08) * R * 2.8); c.closePath(); c.fill(); }
      c.restore();
    };

    T.accalmie = function (c, x, y, R, f) {
      if (f <= .01) return; c.save(); c.globalCompositeOperation = 'lighter';
      var g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(255,226,140,' + (.55 * f).toFixed(3) + ')'); g.addColorStop(.5, 'rgba(255,200,110,' + (.22 * f).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,190,100,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.restore();
    };
    return T;
  }
  global.KwTempete = { creer: creer, version: '1.0' };
})(typeof window !== 'undefined' ? window : globalThis);
