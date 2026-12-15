/* KwMoteur Jeu : règles d'un jeu fait dans le labo (joueur, obstacles, objets à ramasser, dangers doux, arrivée).
   Aucune dépendance graphique : le labo dessine, ce module décide. Aucun minuteur, aucune pénalité : un danger ramène seulement au départ. */
(function (root, f) { const m = f(); if (typeof module === 'object' && module.exports) module.exports = m; else root.KwMoteur = Object.assign(root.KwMoteur || {}, { Jeu: m }); })(this, function () {
  const ROLES = ['decor', 'solide', 'letchi', 'danger', 'arrivee', 'depart'];
  /* pousse un cercle hors d'un rectangle tourné (obstacle carré) ou d'un cercle (obstacle rond) ; renvoie true s'il y a eu contact */
  function repousser(p, o) {
    if (o.rond) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = p.r + o.r; if (d >= m) return false; const n = d > 1e-9 ? [dx / d, dz / d] : [1, 0]; p.x = o.x + n[0] * m; p.z = o.z + n[1] * m; return true; }
    const c = Math.cos(-o.rot), s = Math.sin(-o.rot), dx = p.x - o.x, dz = p.z - o.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
    const qx = Math.max(-o.hx, Math.min(o.hx, lx)), qz = Math.max(-o.hz, Math.min(o.hz, lz)); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
    if (d >= p.r) return false;
    if (d < 1e-9) { const a = o.hx - Math.abs(lx), b = o.hz - Math.abs(lz); return a < b ? majLocal(p, o, (lx >= 0 ? 1 : -1) * (o.hx + p.r), lz) : majLocal(p, o, lx, (lz >= 0 ? 1 : -1) * (o.hz + p.r)); }
    const k = p.r / d; return majLocal(p, o, qx + ex * k, qz + ez * k);
  }
  function majLocal(p, o, lx, lz) { const c = Math.cos(o.rot), s = Math.sin(o.rot); p.x = o.x + lx * c - lz * s; p.z = o.z + lx * s + lz * c; return true; }
  function Jeu(c) {
    const j = { joueur: { x: c.depart ? c.depart.x : 0, z: c.depart ? c.depart.z : 0, r: c.rayon || .3 }, depart: c.depart || { x: 0, z: 0 }, obstacles: c.obstacles || [], ramasser: (c.ramasser || []).map(o => Object.assign({ pris: false }, o)), dangers: c.dangers || [], arrivee: c.arrivee || null,
      objectif: c.objectif || 'tout', limite: c.limite == null ? 14 : c.limite, vitesse: c.vitesse || 3.2, score: 0, fini: false, ouPrisDernier: null, evenements: [] };
    j.total = j.ramasser.length;
    j.reste = () => j.ramasser.filter(o => !o.pris).length;
    j.deplacer = function (dx, dz) { const p = j.joueur; p.x += dx; p.z += dz; for (let k = 0; k < 3; k++) for (const o of j.obstacles) repousser(p, o); p.x = Math.max(-j.limite, Math.min(j.limite, p.x)); p.z = Math.max(-j.limite, Math.min(j.limite, p.z)); };
    /* avance selon une direction (ix, iz entre -1 et 1, dans le monde) */
    j.avancer = function (ix, iz, dt) { if (j.fini) return; const n = Math.hypot(ix, iz); if (n > 1) { ix /= n; iz /= n; } j.deplacer(ix * j.vitesse * dt, iz * j.vitesse * dt); };
    j.maj = function () { const ev = []; if (j.fini) return ev; const p = j.joueur;
      for (const o of j.ramasser) if (!o.pris && Math.hypot(p.x - o.x, p.z - o.z) < p.r + o.r) { o.pris = true; j.score++; ev.push({ type: 'ramasse', id: o.id, x: o.x, z: o.z, reste: j.reste() }); }
      for (const d of j.dangers) if (Math.hypot(p.x - d.x, p.z - d.z) < p.r + d.r) { p.x = j.depart.x; p.z = j.depart.z; ev.push({ type: 'danger', id: d.id }); break; }
      const tout = j.reste() === 0, ar = j.arrivee && Math.hypot(p.x - j.arrivee.x, p.z - j.arrivee.z) < p.r + j.arrivee.r;
      if (j.objectif === 'letchis' && tout && j.total > 0) { j.fini = true; ev.push({ type: 'victoire' }); }
      else if (j.objectif === 'arrivee' && ar) { j.fini = true; ev.push({ type: 'victoire' }); }
      else if (j.objectif === 'tout' && ar) { if (tout) { j.fini = true; ev.push({ type: 'victoire' }); } else ev.push({ type: 'encore', reste: j.reste() }); }
      j.evenements = ev; return ev; };
    j.verifier = function () { const pb = []; if (!c.depart) pb.push('Pas de point de départ : le joueur commence au centre.'); if (j.objectif !== 'letchis' && !j.arrivee) pb.push('Pas d\'arrivée : place une arrivée ou choisis « Ramasser tous les letchis ».'); if (j.objectif !== 'arrivee' && j.total === 0) pb.push('Aucun letchi à ramasser.'); return pb; };
    return j;
  }
  Jeu.ROLES = ROLES; Jeu.repousser = repousser; return Jeu;
});
