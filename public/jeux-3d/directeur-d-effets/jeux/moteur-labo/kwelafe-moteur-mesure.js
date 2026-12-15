/* KwMoteur Mesure : fluidité, mémoire et dérive thermique sur l'appareil. Mesure réelle seulement là où le navigateur la donne. */
(function (root, f) { const m = f(); if (typeof module === 'object' && module.exports) module.exports = m; else root.KwMoteur = Object.assign(root.KwMoteur || {}, { Mesure: m }); })(this, function () {
  function percentile(v, p) { if (!v.length) return 0; const s = v.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }
  function Mesure(opt) {
    opt = opt || {}; const m = { dt: [], fenetres: [], t0: 0, dern: 0, actif: false, lourd: 0 };
    m.demarrer = function (now) { m.dt = []; m.fenetres = []; m.t0 = now; m.dern = now; m.actif = true; m.fen = { t: now, n: 0 }; };
    m.image = function (now) { if (!m.actif) return; const d = now - m.dern; m.dern = now; if (d > 0 && d < 1000) m.dt.push(d); if (d > 50) m.lourd++;
      m.fen.n++; if (now - m.fen.t >= 5000) { m.fenetres.push(m.fen.n / ((now - m.fen.t) / 1000)); m.fen = { t: now, n: 0 }; } };
    m.memoire = function () { const p = typeof performance !== 'undefined' && performance.memory; return p ? { utilise: p.usedJSHeapSize, limite: p.jsHeapSizeLimit } : null; };
    m.rapport = function (infos) {
      const d = m.dt, n = d.length, moy = n ? d.reduce((a, b) => a + b, 0) / n : 0, f = m.fenetres, derive = f.length >= 2 ? (f[f.length - 1] - f[0]) / f[0] : null;
      const r = { images: n, fps_moyen: moy ? 1000 / moy : 0, fps_pire_1pct: percentile(d, .99) ? 1000 / percentile(d, .99) : 0, ms_p50: percentile(d, .5), ms_p95: percentile(d, .95), ms_p99: percentile(d, .99), images_lentes_50ms: m.lourd,
        fps_par_5s: f.map(x => Math.round(x * 10) / 10), derive_fps: derive, memoire: m.memoire(), duree_s: Math.round((m.dern - m.t0) / 100) / 10 };
      r.verdict = !n ? 'aucune mesure' : r.fps_moyen >= 55 && r.fps_pire_1pct >= 40 ? 'fluide' : r.fps_moyen >= 40 ? 'correct' : 'à alléger';
      r.chaleur = derive == null ? 'trop court (moins de 10 s) pour juger' : derive < -.15 ? 'baisse de ' + Math.round(-derive * 100) + ' % : appareil probablement en limitation thermique' : 'stable';
      r.appareil = Object.assign({ agent: typeof navigator !== 'undefined' ? navigator.userAgent : 'node', pixelRatio: typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1, ecran: typeof screen !== 'undefined' ? screen.width + 'x' + screen.height : '' }, infos || {});
      r.avertissement = 'Mesure du navigateur sur cet appareil. Elle ne remplace pas un test sur iPhone et iPad réels dans la durée, batterie comprise.';
      return r; };
    return m;
  }
  Mesure.percentile = percentile; return Mesure;
});
