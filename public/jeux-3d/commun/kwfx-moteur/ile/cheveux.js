/* KwCheveux 1.0 — moteur de cheveux procédural (Canvas 2D).
   Physique : mèches guides en intégration de Verlet, contraintes de longueur, raideur décroissante de la racine
   à la pointe, gravité, vent avec rafales par mèche, traînée, collision avec la tête et les épaules.
   Rendu : boucles, ondulations, frisure et tresses calculées sur la mèche guide (déformation au rendu),
   épaisseur effilée, reflet anisotrope. Stable à 30-120 images/s grâce au pas fixe. */
(function (g, f) { const m = f(g.KwRuntime || (typeof require === 'function' ? require('./runtime.js') : null)); if (typeof module === 'object' && module.exports) module.exports = m; else g.KwCheveux = m; })(typeof globalThis !== 'undefined' ? globalThis : this, function (RT) {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  const STYLES = {
    lisse: { nom: 'Lisses', longueur: 1.6, boucle: 0, freq: 0, frisure: 0, raideur: 0.25, nombre: 46, epaisseur: 2.2, volume: 1 },
    ondule: { nom: 'Ondulés', longueur: 1.5, boucle: 0.07, freq: 0.9, frisure: 0, raideur: 0.3, nombre: 44, epaisseur: 2.4, volume: 1.08 },
    boucle: { nom: 'Bouclés', longueur: 1.25, boucle: 0.11, freq: 1.8, frisure: 0, raideur: 0.42, nombre: 52, epaisseur: 2.4, volume: 1.25, ressort: true },
    crepu: { nom: 'Crépus (afro)', longueur: 0.34, boucle: 0.06, freq: 4, frisure: 0.015, raideur: 0.85, nombre: 120, epaisseur: 2.6, volume: 1.6, radial: true, ressort: true },
    tresses: { nom: 'Tresses', longueur: 1.7, boucle: 0, freq: 0, frisure: 0, raideur: 0.3, nombre: 8, epaisseur: 9, volume: 1, tresse: true },
    nattes: { nom: 'Vanilles (twists)', longueur: 1.2, boucle: 0, freq: 0, frisure: 0, raideur: 0.35, nombre: 18, epaisseur: 6, volume: 1.1, vanille: true },
    queue: { nom: 'Queue de cheval', longueur: 1.4, boucle: 0.03, freq: 1.2, frisure: 0, raideur: 0.2, nombre: 30, epaisseur: 2.2, volume: 1, queue: true },
    dreads: { nom: 'Locks', longueur: 1.5, boucle: 0.02, freq: 0.6, frisure: 0, raideur: 0.35, nombre: 22, epaisseur: 7, volume: 1.05 },
    court: { nom: 'Courts', longueur: 0.2, boucle: 0.02, freq: 2, frisure: 0, raideur: 0.9, nombre: 70, epaisseur: 2.2, volume: 1.05 }
  };
  const COULEURS = { noir: '#1b1512', brun: '#4a2f1f', chatain: '#7a4f2e', auburn: '#8f3b22', blond: '#c9a25a', gris: '#9c9894', tropical: '#5b2a6e' };

  function create(o = {}) {
    const style = STYLES[o.style] || STYLES.lisse;
    const p = Object.assign({}, style, o.reglages || {});
    const r = RT.rng(o.graine || 7);
    const segs = o.segments || 12;
    const hair = { style: o.style || 'lisse', p, couleur: o.couleur || COULEURS.noir, meches: [], segs, t: 0, impulsion: { x: 0, y: 0 }, tete: null, longueurMult: o.longueurMult || 1 };
    for (let i = 0; i < p.nombre; i++) {
      // angle de racine sur le crâne : de l'oreille gauche à l'oreille droite par le sommet (repère tête, 0 = haut)
      let a;
      if (p.radial) a = -2.2 + 4.4 * (i / (p.nombre - 1)) + (r() - 0.5) * 0.08;
      else a = -1.75 + 3.5 * (i / Math.max(1, p.nombre - 1)) + (r() - 0.5) * 0.06;
      const front = !p.radial && !p.queue && !p.tresse && Math.abs(a) < 0.55 && r() < 0.45; // frange
      hair.meches.push({ a, front, len: (0.85 + r() * 0.3), phase: r() * Math.PI * 2, gustK: 0.6 + r() * 0.8, pts: [], prev: [], init: false, ep: 0.8 + r() * 0.4, teinte: (r() - 0.5) * 0.18 });
    }
    return hair;
  }

  function rootOf(h, m, head) {
    const R = head.r, ang = head.angle || 0, a = m.a + ang;
    const rx = head.x + Math.sin(a) * R * 0.98, ry = head.y - Math.cos(a) * R * 0.98;
    let dir = a; // direction de pousse : normale au crâne
    return { x: rx, y: ry, dir };
  }

  /* Pas de simulation. head = {x, y, r, angle}; env = { vent:{x,y}, gravite, t }. */
  function update(h, dt, head, env = {}) {
    h.t += dt; h.tete = head;
    const p = h.p, n = h.segs, R = head.r, gravity = (env.gravite ?? 900) * dt * dt;
    const L = R * p.longueur * 1.9 * h.longueurMult / n;
    const wind = env.vent || { x: 0, y: 0 }, t = h.t;
    const tie = p.queue ? { x: head.x - Math.sin(head.angle || 0) * R * 0.2 + Math.cos(head.angle || 0) * R * 0.0, y: head.y - R * 0.95 } : null;
    for (const m of h.meches) {
      const root = rootOf(h, m, head);
      const segL = L * m.len;
      if (!m.init) { for (let i = 0; i <= n; i++) { const d = segL * i, dir = p.radial ? root.dir : lerp(root.dir, Math.PI, clamp(i / 3, 0, 1)); const x = root.x + Math.sin(dir) * d, y = root.y - Math.cos(dir) * d; m.pts[i] = { x, y }; m.prev[i] = { x, y }; } m.init = true; }
      // rafale propre à la mèche (le vent n'arrive pas partout en même temps)
      const gust = 1 + 0.6 * Math.sin(t * 3.1 * m.gustK + m.phase) * Math.sin(t * 1.3 + m.a * 2);
      for (let i = 1; i <= n; i++) {
        const q = m.pts[i], pr = m.prev[i], f = i / n;
        const vx = (q.x - pr.x) * 0.985, vy = (q.y - pr.y) * 0.985;
        pr.x = q.x; pr.y = q.y;
        const wk = (0.25 + 0.75 * f) * gust * 260 * dt * dt;
        q.x += vx + wind.x * wk + h.impulsion.x * f * dt; q.y += vy + gravity * (p.radial ? 0.25 : 1) + wind.y * wk + h.impulsion.y * f * dt;
      }
      // contraintes : racine fixe, longueur, raideur angulaire, collisions
      for (let it = 0; it < 4; it++) {
        m.pts[0].x = root.x; m.pts[0].y = root.y;
        if (tie) { const k = 2; const tq = m.pts[k]; tq.x = lerp(tq.x, tie.x, 0.6); tq.y = lerp(tq.y, tie.y, 0.6); }
        for (let i = 1; i <= n; i++) {
          const a = m.pts[i - 1], b = m.pts[i];
          let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
          const diff = (d - segL) / d; b.x -= dx * diff; b.y -= dy * diff;
          // raideur : tire vers la direction de repos (pousse depuis le crâne puis tombe)
          const stiff = p.raideur * Math.pow(1 - (i - 1) / n, p.radial ? 0.5 : 1.6) * 0.5;
          if (stiff > 0.001) {
            const restDir = p.radial ? root.dir : lerp(root.dir, Math.PI + (m.a + (head.angle || 0)) * 0.12, clamp((i - 1) / 2.5, 0, 1));
            const tx = a.x + Math.sin(restDir) * segL, ty = a.y - Math.cos(restDir) * segL;
            b.x = lerp(b.x, tx, stiff); b.y = lerp(b.y, ty, stiff);
          }
          // collision tête (cercle) et épaules (plan incliné sous la tête)
          dx = b.x - head.x; dy = b.y - head.y; d = Math.hypot(dx, dy);
          const minD = R * (p.radial ? 1.0 : 1.04) * (m.front ? 0.97 : 1);
          if (d < minD && i > 0) { b.x = head.x + dx / d * minD; b.y = head.y + dy / d * minD; }
          const shoulderY = head.y + R * 1.55 + Math.abs(b.x - head.x) * 0.35;
          if (b.y > shoulderY && Math.abs(b.x - head.x) > R * 0.85 && Math.abs(b.x - head.x) < R * 2.4) b.y = shoulderY;
        }
      }
    }
    h.impulsion.x *= Math.pow(0.02, dt); h.impulsion.y *= Math.pow(0.02, dt);
    return h;
  }
  /* Secousse (saut, coup de tête, atterrissage). */
  function secouer(h, x, y) { h.impulsion.x += x; h.impulsion.y += y; }

  function shade(hex, k) { const v = parseInt(hex.slice(1), 16); const f = c => clamp(Math.round(c + (k > 0 ? (255 - c) * k : c * k)), 0, 255); return `rgb(${f(v >> 16)},${f((v >> 8) & 255)},${f(v & 255)})`; }

  /* Points rendus d'une mèche : spline guide + boucles (hélice projetée) + frisure. */
  function renderPoints(h, m, sub = 6) {
    const p = h.p, out = [], pts = m.pts, n = pts.length - 1, R = h.tete ? h.tete.r : 40;
    for (let i = 0; i < n; i++) for (let s = 0; s < sub; s++) {
      const t = s / sub, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)];
      const t2 = t * t, t3 = t2 * t; // Catmull-Rom
      const x = 0.5 * ((2 * b.x) + (-a.x + c.x) * t + (2 * a.x - 5 * b.x + 4 * c.x - d.x) * t2 + (-a.x + 3 * b.x - 3 * c.x + d.x) * t3);
      const y = 0.5 * ((2 * b.y) + (-a.y + c.y) * t + (2 * a.y - 5 * b.y + 4 * c.y - d.y) * t2 + (-a.y + 3 * b.y - 3 * c.y + d.y) * t3);
      out.push({ x, y, u: (i + t) / n });
    }
    out.push({ x: pts[n].x, y: pts[n].y, u: 1 });
    if (p.boucle > 0 || p.frisure > 0) {
      // tension : une mèche étirée (vent, chute) déroule ses boucles, effet ressort
      let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      const tension = p.ressort ? clamp(1.25 - (Math.hypot(pts[n].x - pts[0].x, pts[n].y - pts[0].y) / (len || 1)) * 0.5, 0.55, 1.1) : 1;
      for (let k = 0; k < out.length; k++) {
        const q = out[k], q2 = out[Math.min(out.length - 1, k + 1)], q1 = out[Math.max(0, k - 1)];
        let tx = q2.x - q1.x, ty = q2.y - q1.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
        const env = Math.min(1, q.u * 4), ph = q.u * p.freq * Math.PI * 2 * (pts.length - 1) / 6 + m.phase;
        const amp = R * p.boucle * env * tension * (1 + q.u * 0.4);
        const fr = R * p.frisure * Math.sin(q.u * 97 + m.phase * 3) * env;
        q.x += -ty * (Math.sin(ph) * amp + fr); q.y += tx * (Math.sin(ph) * amp + fr);
        q.z = Math.cos(ph); // profondeur de l'hélice pour l'ombrage
      }
    }
    return out;
  }

  function strokeStrand(ctx, pts, w0, col, light, tint) {
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1], b = pts[k], u = b.u;
      const dirA = Math.atan2(b.y - a.y, b.x - a.x);
      const sheen = Math.pow(Math.max(0, Math.cos(dirA - light)), 6) * 0.35 + (b.z != null ? b.z * 0.12 : 0);
      ctx.strokeStyle = shade(col, clamp(sheen + tint - u * 0.08, -0.6, 0.6));
      ctx.lineWidth = Math.max(0.6, w0 * (1 - u * 0.75));
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }

  /* layer : 'arriere' (derrière le visage) ou 'avant' (frange, mèches de devant). */
  function draw(ctx, h, layer = 'arriere', opts = {}) {
    if (!h.tete) return;
    const p = h.p, col = h.couleur, light = opts.lumiere ?? -0.9, head = h.tete;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (layer === 'arriere') {
      // calotte de base : évite de voir le crâne entre les mèches
      ctx.fillStyle = shade(col, -0.15); ctx.beginPath(); ctx.arc(head.x, head.y, head.r * (p.radial ? 1.08 * p.volume : 1.05), Math.PI * 0.95 + (head.angle || 0), Math.PI * 2.05 + (head.angle || 0)); ctx.fill();
    }
    for (const m of h.meches) {
      if ((layer === 'avant') !== m.front && !(layer === 'arriere' && p.radial)) continue;
      const pts = renderPoints(h, m);
      const w = p.epaisseur * m.ep * (head.r / 60);
      if (p.tresse || p.vanille) {
        // tresse : trois brins entrelacés (vanille : deux brins torsadés)
        const brins = p.tresse ? 3 : 2;
        for (let b = 0; b < brins; b++) {
          const shifted = pts.map((q, k) => { const q2 = pts[Math.min(pts.length - 1, k + 1)], q1 = pts[Math.max(0, k - 1)]; let tx = q2.x - q1.x, ty = q2.y - q1.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl; const ph = q.u * 26 + b * Math.PI * 2 / brins; const a = w * 0.35 * (1 - q.u * 0.5) * Math.min(1, q.u * 8); return { x: q.x - ty * Math.sin(ph) * a, y: q.y + tx * Math.sin(ph) * a, u: q.u, z: Math.cos(ph) }; });
          strokeStrand(ctx, shifted, w * 0.55, col, light, m.teinte + (b - 1) * 0.04);
        }
        const tip = pts[pts.length - 1]; ctx.fillStyle = opts.perle || '#e9c46a'; ctx.beginPath(); ctx.arc(tip.x, tip.y, w * 0.35, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.globalAlpha = 0.35; strokeStrand(ctx, pts, w * 2.2, col, light, -0.35); ctx.globalAlpha = 1;
        strokeStrand(ctx, pts, w, col, light, m.teinte);
        if (p.radial) { const tip = pts[pts.length - 1]; ctx.fillStyle = shade(col, 0.05 + m.teinte); ctx.beginPath(); ctx.arc(tip.x, tip.y, w * 1.6, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    if (p.queue && layer === 'arriere') { ctx.fillStyle = opts.elastique || '#d1495b'; ctx.beginPath(); ctx.arc(head.x - Math.sin(head.angle || 0) * head.r * 0.2, head.y - head.r * 0.95, head.r * 0.09, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  function stats(h) { let maxV = 0, nan = 0; for (const m of h.meches) for (let i = 0; i < m.pts.length; i++) { const q = m.pts[i], pr = m.prev[i]; if (!Number.isFinite(q.x) || !Number.isFinite(q.y)) nan++; else maxV = Math.max(maxV, Math.hypot(q.x - pr.x, q.y - pr.y)); } return { meches: h.meches.length, points: h.meches.length * (h.segs + 1), vitesseMax: +maxV.toFixed(2), invalides: nan }; }

  return { VERSION: '1.0.0', STYLES, COULEURS, create, update, draw, secouer, stats, renderPoints };
});
