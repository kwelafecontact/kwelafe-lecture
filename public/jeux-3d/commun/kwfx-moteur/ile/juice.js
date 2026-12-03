/* KwFX+ « Jus » 1.0 — couche d'effets jouissifs au-dessus de KwFX, sans modifier le moteur d'origine.
   Secousse par traumatisme (bruit lissé, décroissance quadratique), arrêt sur image, flash, ondes de choc,
   éclats additifs avec traînées, confettis de pétales tropicaux, nombres qui rebondissent, rayons, aspiration
   vers le score, feux d'artifice. Réserve de particules + budget adaptatif. Branchement opt-in : KwJuice.brancher(fx).
   Intensité réglable par le jeu (0 = aucun mouvement). Pas de son ici : les sons restent ceux de KwFX. */
(function (g, f) { const m = f(g.KwRuntime || (typeof require === 'function' ? require('./runtime.js') : null)); if (typeof module === 'object' && module.exports) module.exports = m; else g.KwJuice = m; })(typeof globalThis !== 'undefined' ? globalThis : this, function (RT) {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
  const PALETTES = {
    soleil: ['#fff3b0', '#ffd166', '#f4a259', '#ef476f'], lagon: ['#e0fbfc', '#9be7e1', '#3dccc7', '#068d9d'],
    frangipane: ['#fffaf0', '#fff1c1', '#ffd88a', '#f7b267'], bougainvillier: ['#ff4fa3', '#e0218a', '#c2187a', '#ffd1e8'],
    flamboyant: ['#ffbe0b', '#fb5607', '#e2362b', '#ff006e'], volcan: ['#fff1a8', '#ffb703', '#fb8500', '#d62828'], or: ['#fffbe6', '#ffe08a', '#ffc94a', '#e0a400'],
    letchi: ['#ffd6dc', '#ff8fa3', '#e63950', '#9b1d33'], vanille: ['#fffdf2', '#f3efc2', '#d9c98a', '#8a6a3a'], foret: ['#e9f5db', '#b5e48c', '#52b788', '#2d6a4f']
  };
  const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const easeOutElastic = t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1;

  function create(cible, opts = {}) {
    const doc = typeof document !== 'undefined' ? document : null;
    const host = cible || (doc && doc.body);
    let canvas = opts.canvas || null, ctx = null, W = 0, H = 0, dpr = 1;
    if (!canvas && doc) {
      canvas = doc.createElement('canvas'); canvas.className = 'kwjuice-layer'; canvas.setAttribute('aria-hidden', 'true');
      Object.assign(canvas.style, { position: host === doc.body ? 'fixed' : 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: opts.zIndex || 50 });
      if (host !== doc.body && getComputedStyle(host).position === 'static') host.style.position = 'relative';
      host.appendChild(canvas);
    }
    if (canvas && canvas.getContext) ctx = canvas.getContext('2d');
    const shakeTarget = opts.secouer === false ? null : (opts.cibleSecousse || host);
    const noise = RT.noise1(opts.graine || 42), rnd = RT.rng(opts.graine || 42);
    const st = { intensite: opts.intensite ?? 1, trauma: 0, t: 0, flash: null, freeze: 0, budget: opts.budget || 900, combo: 0, comboT: 0, running: false, last: 0, emitted: 0, offset: { x: 0, y: 0, a: 0 } };
    const parts = [], rings = [], texts = [], rays = [];
    const P = RT.pool(() => ({}), null, 256);
    let onFreeze = opts.arretImage || null;

    function resize() { if (!canvas) return; const r = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: canvas.width, height: canvas.height }; dpr = Math.min(2, (typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1)); W = Math.max(1, r.width); H = Math.max(1, r.height); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } }
    function wake() { if (st.running || !ctx) return; st.running = true; st.last = 0; (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : cb => setTimeout(() => cb(Date.now()), 16))(loop); }
    function idle() { return !parts.length && !rings.length && !texts.length && !rays.length && st.trauma <= 0.001 && !st.flash; }

    /* ---- émetteurs ---- */
    function particle(o) {
      if (parts.length >= st.budget) return null;
      const p = P.get(); Object.assign(p, { x: 0, y: 0, vx: 0, vy: 0, g: 300, drag: 1.5, life: 1, age: 0, size: 4, color: '#fff', type: 'etincelle', rot: 0, vr: 0, add: true, trail: 0, px: 0, py: 0, home: null, flutter: 0 }, o); p.px = p.x; p.py = p.y; parts.push(p); st.emitted++; return p;
    }
    function eclat(x, y, o = {}) {
      const k = st.intensite; if (k <= 0) return api;
      const n = Math.round((o.n || 40) * clamp(k, 0.3, 1.5)), pal = PALETTES[o.palette] || o.couleurs || PALETTES.soleil, sp = (o.vitesse || 420) * (0.6 + 0.4 * k);
      for (let i = 0; i < n; i++) {
        const a = (o.angle ?? -Math.PI / 2) + (rnd() - 0.5) * (o.cone ?? TAU), v = sp * (0.25 + rnd() * 0.85);
        particle({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.gravite ?? 520, drag: o.frein ?? 1.8, life: (o.duree || 0.9) * (0.6 + rnd() * 0.7), size: (o.taille || 4) * (0.6 + rnd() * 0.9), color: pal[(rnd() * pal.length) | 0], type: o.type || 'etincelle', rot: rnd() * TAU, vr: (rnd() - 0.5) * 12, add: o.additif ?? (o.type !== 'confetti' && o.type !== 'petale' && o.type !== 'feuille'), trail: o.trainee ?? (o.type === 'etincelle' ? 1 : 0), flutter: o.type === 'petale' || o.type === 'feuille' || o.type === 'confetti' ? 1 : 0 });
      }
      wake(); return api;
    }
    function onde(x, y, o = {}) { if (st.intensite <= 0) return api; rings.push({ x, y, r: o.depart || 6, max: (o.rayon || 160) * clamp(st.intensite, 0.5, 1.4), life: o.duree || 0.55, age: 0, color: o.couleur || '#fff6d5', w: o.epaisseur || 10 }); wake(); return api; }
    function rayons(x, y, o = {}) { if (st.intensite <= 0) return api; rays.push({ x, y, n: o.n || 14, life: o.duree || 0.7, age: 0, color: o.couleur || 'rgba(255,236,170,', len: o.longueur || 260, rot: rnd() * TAU }); wake(); return api; }
    function nombre(x, y, texte, o = {}) { texts.push({ x, y, texte: String(texte), life: o.duree || 1.1, age: 0, color: o.couleur || '#fff3b0', size: (o.taille || 34) * (0.8 + 0.2 * Math.min(2, st.intensite)), stroke: o.contour || '#5b2a0a', vy: -(o.monte || 70) }); wake(); return api; }
    function flash(couleur = '#ffffff', ms = 120, force = 0.55) { if (st.intensite <= 0) return api; st.flash = { color: couleur, life: ms / 1000, age: 0, a: force * Math.min(1, st.intensite) }; wake(); return api; }
    function secousse(t = 0.4) { st.trauma = clamp(st.trauma + t * st.intensite, 0, 1); wake(); return api; }
    function arretImage(ms = 60) { if (st.intensite <= 0) return api; st.freeze = Math.max(st.freeze, ms / 1000); onFreeze && onFreeze(ms); return api; }
    /* Aspiration : des éclats volent vers la cible (compteur de score, panier). */
    function aspirer(x, y, cx, cy, o = {}) {
      const n = Math.round((o.n || 14) * clamp(st.intensite, 0.3, 1.5)), pal = PALETTES[o.palette] || PALETTES.or;
      for (let i = 0; i < n; i++) { const a = rnd() * TAU, v = 160 + rnd() * 220; particle({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0, drag: 2.5, life: 1.4, size: 5 + rnd() * 3, color: pal[(rnd() * pal.length) | 0], type: 'etoile', add: true, trail: 1, home: { x: cx, y: cy, delay: 0.18 + i * 0.025 } }); }
      wake(); return api;
    }
    function feuArtifice(x, y, o = {}) {
      const pal = o.palette || ['flamboyant', 'lagon', 'or', 'bougainvillier'][(rnd() * 4) | 0];
      eclat(x, y, { n: 70, palette: pal, vitesse: 380, gravite: 140, frein: 1.2, duree: 1.4, taille: 3, cone: TAU });
      onde(x, y, { rayon: 90, couleur: PALETTES[pal][1], epaisseur: 4, duree: 0.4 });
      return api;
    }

    /* ---- préréglages de jeu (ce qui rend un geste « jouissif ») ---- */
    const presets = {
      bonne(d = {}) { const x = d.x ?? W / 2, y = d.y ?? H / 2; arretImage(40); onde(x, y, { rayon: 110, couleur: '#fff6d5', epaisseur: 8 }); eclat(x, y, { n: 26, palette: 'soleil', vitesse: 360, taille: 3.5 }); nombre(x, y - 20, d.texte || '+1'); secousse(0.12); },
      impact(d = {}) { const x = d.x ?? W / 2, y = d.y ?? H / 2, f = clamp(d.force ?? 1, 0.2, 2); arretImage(70 * f); flash('#ffffff', 70, 0.35 * f); secousse(0.35 * f); onde(x, y, { rayon: 180 * f, epaisseur: 14 }); eclat(x, y, { n: 50 * f, palette: d.palette || 'volcan', vitesse: 560, taille: 4, gravite: 700 }); eclat(x, y, { n: 14, palette: 'foret', type: 'feuille', vitesse: 260, gravite: 160, duree: 1.6, taille: 7 }); },
      combo(d = {}) { st.combo = d.n ?? (st.combo + 1); st.comboT = 1.6; const n = st.combo, x = d.x ?? W / 2, y = d.y ?? H / 2, k = Math.min(3, 0.6 + n * 0.25); arretImage(30 + n * 8); onde(x, y, { rayon: 90 + n * 22, couleur: PALETTES.flamboyant[n % 4], epaisseur: 6 + n }); eclat(x, y, { n: 20 + n * 10, palette: n > 5 ? 'or' : 'flamboyant', vitesse: 300 + n * 40, taille: 3 + n * 0.3 }); if (n >= 3) rayons(x, y, { n: 8 + n * 2, duree: 0.5 }); nombre(x, y - 30, 'x' + n, { taille: 30 + n * 5, couleur: n > 5 ? '#ffe08a' : '#ffd166' }); secousse(0.08 * k); },
      etoile(d = {}) { const x = d.x ?? W / 2, y = d.y ?? H / 2; rayons(x, y, { n: 12, duree: 0.9 }); eclat(x, y, { n: 40, palette: 'or', type: 'etoile', vitesse: 300, gravite: 120, duree: 1.3, taille: 6 }); onde(x, y, { rayon: 140, couleur: '#ffe08a' }); if (d.versX != null) aspirer(x, y, d.versX, d.versY, {}); },
      niveau(d = {}) { flash('#fff3b0', 160, 0.4); for (let i = 0; i < 3; i++) setTimeout(() => feuArtifice(W * (0.25 + 0.25 * i), H * (0.3 + rnd() * 0.15)), i * 180); nombre(W / 2, H * 0.4, d.texte || 'Niveau supérieur !', { taille: 40, duree: 1.6 }); },
      record(d = {}) { flash('#ffe08a', 200, 0.5); rayons(W / 2, H * 0.45, { n: 22, duree: 1.4, longueur: Math.max(W, H) }); eclat(W / 2, H * 0.45, { n: 120, palette: 'or', type: 'etoile', vitesse: 520, gravite: 200, duree: 1.8, taille: 5 }); nombre(W / 2, H * 0.4, d.texte || 'Nouveau record !', { taille: 46, duree: 2 }); secousse(0.25); },
      victoire(d = {}) { flash('#fffbe6', 220, 0.45); secousse(0.2); for (let i = 0; i < 6; i++) setTimeout(() => feuArtifice(W * (0.15 + rnd() * 0.7), H * (0.15 + rnd() * 0.35)), i * 220); confettis(); nombre(W / 2, H * 0.42, d.texte || 'Bravo !', { taille: 52, duree: 2.2 }); },
      /* défaite douce : aucun reproche, pas de minuteur culpabilisant (règle Kwélafé enfants) */
      defaite(d = {}) { const x = d.x ?? W / 2, y = d.y ?? H / 2; eclat(x, y, { n: 18, palette: 'lagon', type: 'goutte', vitesse: 160, gravite: 260, duree: 1.2, taille: 4 }); nombre(x, y - 10, d.texte || 'On réessaie ?', { couleur: '#e0fbfc', contour: '#064e5a', taille: 30 }); },
      collecte(d = {}) { const x = d.x ?? W / 2, y = d.y ?? H / 2; eclat(x, y, { n: 16, palette: d.palette || 'letchi', vitesse: 240, taille: 3.5 }); onde(x, y, { rayon: 60, epaisseur: 5 }); if (d.versX != null) aspirer(x, y, d.versX, d.versY, { n: 8, palette: d.palette || 'or' }); nombre(x, y - 16, d.texte || '+1', { taille: 26 }); }
    };
    function confettis(o = {}) { const n = (o.n || 120); for (let i = 0; i < n; i++) { const pal = rnd() < 0.5 ? PALETTES.frangipane : PALETTES.bougainvillier; particle({ x: rnd() * W, y: -20 - rnd() * H * 0.4, vx: (rnd() - 0.5) * 80, vy: 60 + rnd() * 120, g: 60, drag: 0.6, life: 3 + rnd() * 2, size: 6 + rnd() * 6, color: pal[(rnd() * pal.length) | 0], type: rnd() < 0.6 ? 'petale' : 'confetti', rot: rnd() * TAU, vr: (rnd() - 0.5) * 6, add: false, flutter: 1 }); } wake(); return api; }
    function jouer(nom, d) { const f = presets[nom]; if (!f) return false; resize(); f(d || {}); return true; }

    /* ---- boucle ---- */
    function loop(t) {
      if (!st.running) return;
      const dtReal = st.last ? Math.min(0.05, (t - st.last) / 1000) : 1 / 60; st.last = t;
      step(dtReal); draw();
      if (idle()) { st.running = false; if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height); applyShake(0, 0, 0); return; }
      (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : cb => setTimeout(() => cb(Date.now()), 16))(loop);
    }
    function step(dtReal) {
      st.t += dtReal;
      // arrêt sur image : les particules gèlent, la secousse continue (sensation d'impact)
      let dt = dtReal; if (st.freeze > 0) { st.freeze -= dtReal; dt = 0; }
      st.trauma = Math.max(0, st.trauma - dtReal * 1.4);
      const s = st.trauma * st.trauma, mx = 16 * s, ma = 0.04 * s;
      st.offset.x = mx * noise(st.t * 28); st.offset.y = mx * noise(st.t * 28 + 100); st.offset.a = ma * noise(st.t * 22 + 200);
      applyShake(st.offset.x, st.offset.y, st.offset.a);
      if (st.comboT > 0) { st.comboT -= dtReal; if (st.comboT <= 0) st.combo = 0; }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.age += dt; if (p.age >= p.life) { parts.splice(i, 1); P.release(p); continue; }
        p.px = p.x; p.py = p.y;
        if (p.home && p.age > p.home.delay) { const dx = p.home.x - p.x, dy = p.home.y - p.y, d = Math.hypot(dx, dy); if (d < 14) { p.age = p.life; continue; } const acc = 2600; p.vx += dx / d * acc * dt; p.vy += dy / d * acc * dt; p.vx *= 0.92; p.vy *= 0.92; }
        else { p.vy += p.g * dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; }
        if (p.flutter) { p.vx += Math.sin(st.t * 4 + p.rot * 3) * 40 * dt; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      }
      for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.age += dtReal; if (r.age >= r.life) rings.splice(i, 1); }
      for (let i = rays.length - 1; i >= 0; i--) { const r = rays[i]; r.age += dtReal; if (r.age >= r.life) rays.splice(i, 1); }
      for (let i = texts.length - 1; i >= 0; i--) { const tx = texts[i]; tx.age += dtReal; if (tx.age >= tx.life) texts.splice(i, 1); }
      if (st.flash) { st.flash.age += dtReal; if (st.flash.age >= st.flash.life) st.flash = null; }
    }
    function applyShake(x, y, a) { if (!shakeTarget || !shakeTarget.style || shakeTarget === (doc && doc.body)) return; shakeTarget.style.transform = (x || y || a) ? `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${a.toFixed(4)}rad)` : ''; }
    function draw() {
      if (!ctx) return; resize();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (const r of rays) { const k = r.age / r.life, a = (1 - k) * 0.5; ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot + k * 0.6); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < r.n; i++) { ctx.rotate(TAU / r.n); const L = r.len * (0.4 + 0.6 * easeOutBack(Math.min(1, k * 2))); const g = ctx.createLinearGradient(0, 0, L, 0); g.addColorStop(0, r.color + a + ')'); g.addColorStop(1, r.color + '0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, -L * 0.06); ctx.lineTo(L, L * 0.06); ctx.fill(); } ctx.restore(); }
      for (const r of rings) { const k = r.age / r.life, e = 1 - Math.pow(1 - k, 3); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = r.color; ctx.globalAlpha = (1 - k) * 0.9; ctx.lineWidth = r.w * (1 - k) + 1; ctx.beginPath(); ctx.arc(r.x, r.y, r.r + (r.max - r.r) * e, 0, TAU); ctx.stroke(); ctx.globalAlpha = (1 - k) * 0.25; ctx.lineWidth = r.w * 2.5 * (1 - k); ctx.stroke(); }
      ctx.globalAlpha = 1;
      for (const p of parts) {
        const k = p.age / p.life, a = 1 - k * k;
        ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over'; ctx.globalAlpha = a;
        if (p.trail) { ctx.strokeStyle = p.color; ctx.lineWidth = p.size * 0.7 * (1 - k); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.px - (p.x - p.px) * 2, p.py - (p.y - p.py) * 2); ctx.lineTo(p.x, p.y); ctx.stroke(); }
        ctx.fillStyle = p.color; const s = p.size * (p.type === 'etincelle' ? (1 - k * 0.6) : 1);
        if (p.type === 'etoile') { star(p.x, p.y, s, p.rot); if (p.add) { ctx.globalAlpha = a * 0.35; ctx.beginPath(); ctx.arc(p.x, p.y, s * 2.2, 0, TAU); ctx.fill(); } }
        else if (p.type === 'confetti') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.abs(Math.cos(p.rot * 2)) + 0.15); ctx.fillRect(-s / 2, -s / 4, s, s / 2); ctx.restore(); }
        else if (p.type === 'petale') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.abs(Math.cos(p.rot * 1.5)) * 0.8 + 0.2); for (let i = 0; i < 5; i++) { ctx.rotate(TAU / 5); ctx.beginPath(); ctx.ellipse(s * 0.45, 0, s * 0.45, s * 0.22, 0, 0, TAU); ctx.fill(); } ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.arc(0, 0, s * 0.15, 0, TAU); ctx.fill(); ctx.restore(); }
        else if (p.type === 'feuille') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.4, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        else if (p.type === 'goutte') { ctx.beginPath(); ctx.ellipse(p.x, p.y, s * 0.6, s, Math.atan2(p.vy, p.vx) - Math.PI / 2, 0, TAU); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill(); if (p.add) { ctx.globalAlpha = a * 0.3; ctx.beginPath(); ctx.arc(p.x, p.y, s * 2.4, 0, TAU); ctx.fill(); } }
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      for (const tx of texts) { const k = tx.age / tx.life, sc = easeOutElastic(Math.min(1, k * 2.2)), a = k > 0.7 ? (1 - k) / 0.3 : 1; ctx.save(); ctx.translate(tx.x, tx.y + tx.vy * easeOutBack(Math.min(1, k * 1.3)) * 0.6); ctx.scale(sc, sc); ctx.globalAlpha = a; ctx.font = `900 ${tx.size}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = tx.size * 0.16; ctx.strokeStyle = tx.stroke; ctx.strokeText(tx.texte, 0, 0); ctx.fillStyle = tx.color; ctx.fillText(tx.texte, 0, 0); ctx.globalAlpha = a * 0.5; ctx.fillStyle = '#fff'; ctx.fillText(tx.texte, 0, -tx.size * 0.06); ctx.restore(); }
      if (st.flash) { const k = st.flash.age / st.flash.life; ctx.globalAlpha = st.flash.a * (1 - k); ctx.fillStyle = st.flash.color; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    }
    function star(x, y, r, rot) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = rot + i * Math.PI / 5; i ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }

    const api = {
      VERSION: '1.0.0', state: st, PALETTES, presets: Object.keys(presets),
      eclat, onde, rayons, nombre, flash, secousse, arretImage, aspirer, feuArtifice, confettis, jouer,
      intensite(v) { if (v == null) return st.intensite; st.intensite = clamp(+v || 0, 0, 1.5); if (st.intensite === 0) { parts.length = rings.length = texts.length = rays.length = 0; st.trauma = 0; st.flash = null; } return st.intensite; },
      budget(n) { st.budget = clamp(n | 0, 50, 4000); },
      surArretImage(fn) { onFreeze = fn; },
      avancer(dt) { step(dt); draw(); },
      compter() { return { particules: parts.length, ondes: rings.length, textes: texts.length, rayons: rays.length, emises: st.emitted, trauma: +st.trauma.toFixed(3) }; },
      detruire() { st.running = false; parts.length = rings.length = texts.length = rays.length = 0; applyShake(0, 0, 0); if (canvas && canvas.parentNode && !opts.canvas) canvas.parentNode.removeChild(canvas); }
    };
    resize();
    return api;
  }

  /* Branche un moteur KwFX existant (instance renvoyée par KwFX.init) sans le modifier :
     l'appel d'origine part toujours en premier, le jus est ajouté après, et une erreur du jus ne casse jamais KwFX. */
  function brancher(fx, juice, opts = {}) {
    if (!fx || typeof fx.evenement !== 'function' || fx.__kwJuice) return fx;
    const original = fx.evenement;
    const map = Object.assign({ bonne: 'bonne', combo: 'combo', victoire: 'victoire', record: 'record', niveau: 'niveau', impact: 'impact', etoile: 'etoile', defaite: 'defaite', perdu: 'defaite' }, opts.correspondances || {});
    fx.evenement = function (type, d) {
      const r = original.apply(this, arguments);
      try { const preset = map[type]; if (preset) juice.jouer(preset, d && typeof d === 'object' ? d : {}); } catch (e) { if (typeof console !== 'undefined') console.warn('KwFX+ : effet ignoré', e); }
      return r;
    };
    fx.__kwJuice = { juice, debrancher() { fx.evenement = original; delete fx.__kwJuice; } };
    return fx;
  }

  return { VERSION: '1.0.0', create, brancher, PALETTES, easeOutBack, easeOutElastic };
});
