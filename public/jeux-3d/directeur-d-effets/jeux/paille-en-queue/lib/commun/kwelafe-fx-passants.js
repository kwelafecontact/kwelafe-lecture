/* KwFX Passants 1.1 (28 décembre 2026) : des gens qui marchent sur les trottoirs d'une vraie ville.
 * Calcul pur (mètres, secondes), sans three.js : le jeu donne ses rues et dit où l'on peut poser le pied ; le module trace un chemin de chaque côté de la rue,
 * relie les chemins au coin des rues et aux vrais passages piétons, et dit à chaque personne où aller. Le corps reste celui de KwFX Personnages (ou un autre).
 *   const R = KwFX_PASSANTS.reseau({ libre: (x, z, rayon) => bool, trottoir: (x, z) => bool, chaussee: (x, z) => bool, passages: [[x, z, cap, demi, longueur]] });
 *   R.ajouter({ id, X, Z, demi });  R.relier();
 *   const M = R.marcheur({ id, graine, chemin, s });  const v = M.penser(dt, { x, z, vitesse }, autres);   // v : { x, z, part, regarde, geste }
 * Version 1.1 : R.halte(n, h) trouve où un petit groupe peut s'arrêter sans barrer le trottoir ; KwFX_PASSANTS.cercle(n) dit comment on se place ; KwFX_PASSANTS.causerie({ n, graine }) dit qui parle, qui écoute et qui regarde qui (sans voix ni paroles).
 * On ne traverse la rue que l'on suit que sur un passage piéton ; au coin d'une rue de côté on continue tout droit, comme dans la vie. Aucun moteur modifié. */
(function (racine, fab) { const api = fab(); if (typeof module === 'object' && module.exports) module.exports = api; else racine.KwFX_PASSANTS = api; })(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const VERSION = '1.1', borne = (v, a, b) => v < a ? a : v > b ? b : v, PAS = 2, RAYON = 0.27, COTE = 0.34;
  /** une suite de nombres au hasard qui redonne toujours la même chose pour la même graine */
  function des(g) { let s = (g * 2654435761 >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  function reseau(o) {
    const libre = o.libre, trottoir = o.trottoir, chaussee = o.chaussee, caniveau = o.caniveau || (() => false) /* le bord de la chaussée, où l'on descend un instant pour laisser passer ou contourner un poteau */, passages = o.passages || [], chemins = [], bouts = new Map(), vus = new Set(), cle = (x, z) => Math.floor(x / 16) * 1e5 + Math.floor(z / 16); let nouveaux = [];
    const bon = (x, z, r) => trottoir(x, z) && libre(x, z, r);

    /** les deux trottoirs d'une rue, un point tous les 2 m ; rend la main au jeu entre deux points (générateur) */
    function* tracer(r) {
      const n = r.X.length, S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(r.X[i] - r.X[i - 1], r.Z[i] - r.Z[i - 1])); const L = S[n - 1]; if (L < 5) return;
      for (const cote of [1, -1]) {
        let x_ = [], z_ = [], g = [], d = [], av = null; const finir = () => { if (x_.length > 2) poser(r, cote, x_, z_, g, d); x_ = []; z_ = []; g = []; d = []; av = null; };
        for (let k = 0, i = 1, N = Math.max(2, Math.round(L / PAS)); k <= N; k++) {
          const s = L * k / N; while (i < n - 1 && S[i] < s) i++; const f = (s - S[i - 1]) / Math.max(1e-6, S[i] - S[i - 1]), dx = r.X[i] - r.X[i - 1], dz = r.Z[i] - r.Z[i - 1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * cote, nz = dx / l * cote, ax = r.X[i - 1] + dx * f, az = r.Z[i - 1] + dz * f;
          let mieux = null, note = -9; for (let q = -2; q <= 10; q++) { const e = r.demi + 0.5 + q * 0.2, x = ax + nx * e, z = az + nz * e; if (!bon(x, z, RAYON)) continue; /* près du milieu du trottoir, et dans la suite du point d'avant */ const w = -Math.abs(q * 0.2 - 0.3) * 0.5 - (av == null ? 0 : Math.abs(e - av) * 1.4); if (w > note) { note = w; mieux = [x, z, e]; } }
          if (mieux && x_.length) { const j = x_.length - 1, mx = (mieux[0] + x_[j]) / 2, mz = (mieux[1] + z_[j]) / 2; if (Math.hypot(mieux[0] - x_[j], mieux[1] - z_[j]) > PAS * 2.2 || !bon(mx, mz, RAYON)) finir(); }
          if (!mieux) finir(); else { x_.push(mieux[0]); z_.push(mieux[1]); /* de la place pour se croiser, vers les murs (g) et vers la rue (d) */ const e = COTE; g.push(bon(mieux[0] + nx * e, mieux[1] + nz * e, 0.22)); d.push(bon(mieux[0] - nx * e, mieux[1] - nz * e, 0.22) || caniveau(mieux[0] - nx * e, mieux[1] - nz * e) && libre(mieux[0] - nx * e, mieux[1] - nz * e, 0.22)); av = mieux[2]; }
          yield;
        }
        finir();
      }
    }
    function poser(r, cote, X, Z, mur, rue) {
      const S = [0]; for (let i = 1; i < X.length; i++) S.push(S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1])); const c = { id: chemins.length, rue: r.id, cote, X, Z, S, L: S[S.length - 1], mur, bord: rue, liens: [[], []], traverses: [], n: 0 }; if (c.L < 6) return; chemins.push(c); nouveaux.push(c);
      for (const b of [0, 1]) { const i = b ? X.length - 1 : 0, j = b ? i - 1 : 1, l = Math.hypot(X[i] - X[j], Z[i] - Z[j]) || 1, e = { c, b, x: X[i], z: Z[i], dx: (X[i] - X[j]) / l, dz: (Z[i] - Z[j]) / l }, k = cle(e.x, e.z); if (!bouts.has(k)) bouts.set(k, []); bouts.get(k).push(e); c['e' + b] = e; }
    }
    /** de A à B à pied : rien dans les jambes, et pas de chaussée sauf si l'on continue tout droit au coin d'une rue de côté */
    function passable(a, b, route) { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / 0.4)); for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (!libre(x, z, 0.24) || !route && chaussee(x, z) && !caniveau(x, z)) return false; } return true; }
    /** tout droit, ou par un point de côté (coin arrondi, poteau au milieu du trottoir) ; null si l'on ne passe pas */
    function detour(a, b, route) { if (passable(a, b, route)) return []; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < 0.8) return null; for (const e of [0.5, -0.5, 0.9, -0.9, 1.4, -1.4, 2, -2, 2.8, -2.8]) { const m = { x: (a.x + b.x) / 2 - dz / l * e, z: (a.z + b.z) / 2 + dx / l * e }; if (libre(m.x, m.z, 0.24) && passable(a, m, route) && passable(m, b, route)) return [m]; } return null; }
    /** x, z, rayon : ne regarder que les passages piétons de ce coin de la ville */
    function relier(cx, cz, rayon) {
      const L = nouveaux; nouveaux = [];
      for (const c of L) for (const a of [c.e0, c.e1]) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of bouts.get(cle(a.x + i * 16, a.z + j * 16)) || []) {
        if (b.c === c || b.c.id > c.id && L.includes(b.c) || a.c.liens[a.b].some(q => q.c === b.c && q.b === b.b)) continue; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l > 15) continue;
        const face = l < 0.6 || (dx * a.dx + dz * a.dz) / l > 0.8 && -(dx * b.dx + dz * b.dz) / l > 0.8 && -(a.dx * b.dx + a.dz * b.dz) > 0.75; if (!face && l > 9) continue;
        /* revenir sur ses pas de l'autre côté de la même rue n'est pas un coin de rue */ const sur = l < 9 ? detour(a, b, false) : null, route = !sur, via = sur || (face ? detour(a, b, true) : null); if (!via) continue; a.c.liens[a.b].push({ c: b.c, b: b.b, l, route, via }); b.c.liens[b.b].push({ c: a.c, b: a.b, l, route, via });
      }
      for (const p of passages) {
        if (p.fait || rayon && Math.hypot(p[0] - cx, p[1] - cz) > rayon) continue; const nx = Math.cos(p[2]), nz = -Math.sin(p[2]), v = [];
        for (const k of [1, -1]) { let m = null, md = 2.4; for (const u of [0.6, 1.1]) { const x = p[0] + nx * k * (p[3] + u), z = p[1] + nz * k * (p[3] + u); for (const c of pres(x, z)) for (let i = 0; i < c.X.length; i++) { const d = Math.hypot(c.X[i] - x, c.Z[i] - z); if (d < md) { md = d; m = { c, s: c.S[i], x: c.X[i], z: c.Z[i] }; } } } v.push(m); }
        if (!v[0] || !v[1] || v[0].c === v[1].c) continue; const bord = k => ({ x: p[0] + nx * k * p[3], z: p[1] + nz * k * p[3] }), A = bord(1), B = bord(-1);
        if (!passable(v[0], A, true) || !passable(A, B, true) || !passable(B, v[1], true)) continue; p.fait = true; v[0].c.traverses.push({ s: v[0].s, c: v[1].c, a: v[1].s, par: [A, B] }); v[1].c.traverses.push({ s: v[1].s, c: v[0].c, a: v[0].s, par: [B, A] });
      }
    }
    /** où n personnes (2 ou 3) peuvent s'arrêter pour causer : toutes sur le trottoir, et 62 cm libres le long du chemin pour les autres ; null si la rue est trop étroite. ok(x, z) : autre condition du jeu */
    function halte(n, h, o_) {
      o_ = o_ || {}; const c = o_.chemin || chemins[Math.floor(h() * chemins.length)]; if (!c || c.L < 6) return null; const s = o_.s != null ? o_.s : 2 + h() * (c.L - 4), p = point(c, s, {}), cap = Math.atan2(p.dx, p.dz);
      for (const e of [1.05, 1.3, 1.6, 0.9, 2, 2.5, 3.1]) for (const k of h() < 0.5 ? [1, -1] : [-1, 1]) { const x = p.x - p.dz * k * e, z = p.z + p.dx * k * e; for (const t of n === 2 ? [0, 0.3, -0.3] : [0, Math.PI / 2, 0.5]) { const L = cercle(n, cap + t).map(q => ({ x: x + q.x, z: z + q.z, cap: q.cap })); if (L.every(q => bon(q.x, q.z, 0.3) && ecart(c, s, q.x, q.z) > 0.62 && (!o_.ok || o_.ok(q.x, q.z)))) return { x, z, places: L, chemin: c, s }; } }
      return null;
    }
    /** distance d'un point au chemin, autour de l'abscisse s */
    function ecart(c, s, x, z) { let m = 1e9; const q = {}; for (let u = Math.max(0, s - 4); u <= Math.min(c.L, s + 4); u += 0.25) { point(c, u, q); m = Math.min(m, Math.hypot(q.x - x, q.z - z)); } return m; }
    const GR = new Map(); let range = 0; function pres(x, z) { for (; range < chemins.length; range++) { const c = chemins[range], v = new Set(); for (let i = 0; i < c.X.length; i++) v.add(cle(c.X[i], c.Z[i])); for (const k of v) { if (!GR.has(k)) GR.set(k, []); GR.get(k).push(c); } } const L = new Set(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const c of GR.get(cle(x + i * 16, z + j * 16)) || []) L.add(c); return L; }
    function point(c, s, o_) { let a = 0, b = c.S.length - 1; s = borne(s, 0, c.L); while (b - a > 1) { const m = (a + b) >> 1; if (c.S[m] <= s) a = m; else b = m; } const l = c.S[b] - c.S[a] || 1, f = (s - c.S[a]) / l; o_ = o_ || {}; o_.x = c.X[a] + (c.X[b] - c.X[a]) * f; o_.z = c.Z[a] + (c.Z[b] - c.Z[a]) * f; o_.dx = (c.X[b] - c.X[a]) / l; o_.dz = (c.Z[b] - c.Z[a]) / l; o_.mur = c.mur[a] && c.mur[b]; o_.bord = c.bord[a] && c.bord[b]; return o_; }

    /** la tête d'un passant : où poser le pied ensuite */
    function marcheur(q) {
      const h = des((q.graine || 1) * 7919 + 13), M = { id: q.id, c: q.chemin, s: q.s, sens: q.sens || (h() < 0.5 ? 1 : -1), etat: 'marche', perdu: false, traversees: 0, demis: 0 }; let lat = 0, trajet = null, pause = 0, prochaine = 12 + h() * 45, coince = 0, bloque = 0, px = null, pz = 0, saluer = 0, choisi = null, tt = 0; M.c.n++; const P = {}, V = { x: 0, z: 0, part: 0, regarde: null, geste: null };
      const demi = () => { M.sens = -M.sens; M.demis++; choisi = null; bloque = 0; lat = 0; }, suivre = l => { M.c.n--; M.c = l.c; M.c.n++; choisi = null; };
      M.quitter = () => { M.c.n--; };
      /** autres : { id, x, z, vx, vz, joueur, engin } ; engin = un véhicule conduit, on s'en écarte */
      M.penser = (dt, moi, autres) => {
        V.regarde = null; V.geste = null; tt += dt; saluer -= dt; let bx, bz, arrive = 9;
        if (trajet) { const t = trajet[0]; if (Math.hypot(t.x - moi.x, t.z - moi.z) < 0.4) { trajet.shift(); if (!trajet.length) { M.s = t.s; M.sens = t.sens; trajet = null; M.etat = 'marche'; } } }
        if (!trajet) { const c = M.c; let m = 1e9, ms = M.s; for (let s = M.s - 1; s <= M.s + 2.01; s += 0.25) { const u = M.s + (s - M.s) * M.sens; if (u < 0 || u > c.L) continue; const p = point(c, u, P), d = Math.hypot(p.x - moi.x, p.z - moi.z); if (d < m - 1e-6) { m = d; ms = u; } } const av = M.s; M.s = ms; M.loin = m > 3.5; if (M.loin) M.perdu = true;
          if (M.etat === 'marche') { for (const t of c.traverses) if ((t.s - av) * M.sens > 0 && (t.s - M.s) * M.sens <= 0 && h() < 0.3) { suivre(t); const [A, B] = t.par, l = Math.hypot(B.x - A.x, B.z - A.z) || 1, rx = -(B.z - A.z) / l * 0.42, rz = (B.x - A.x) / l * 0.42; /* sur le passage aussi, chacun marche à sa droite */ trajet = [...t.par.map(p => libre(p.x + rx, p.z + rz, 0.24) ? { x: p.x + rx, z: p.z + rz } : { x: p.x, z: p.z }), { ...point(t.c, t.a, {}), s: t.a, sens: h() < 0.5 ? 1 : -1 }]; M.etat = 'traverse'; M.traversees++; break; } }
          if (!trajet && (M.sens > 0 ? c.L - M.s : M.s) < 0.5) { const L = c.liens[M.sens > 0 ? 1 : 0].filter(l => l.c.n < 1 + l.c.L / 9); /* pas d'attroupement sur un bout de trottoir */ if (L.length) { const l = L[Math.floor(h() * L.length)], e = l.c['e' + l.b]; suivre(l); trajet = [...l.via.map(p => ({ x: p.x, z: p.z })), { x: e.x, z: e.z, s: l.b ? l.c.L : 0, sens: l.b ? -1 : 1 }]; M.etat = l.route ? 'coin' : 'tourne'; } else demi(); }
        }
        if (trajet) { bx = trajet[0].x; bz = trajet[0].z; lat = 0; } else { const p = point(M.c, M.s + M.sens * 1.4, P), k = M.sens * M.c.cote; /* à sa droite, s'il y a la place ; côté 1 = à droite de l'axe tracé */ const place = lat * k > 0 ? p.mur : p.bord, l = Math.abs(lat) > 0.02 && !place ? 0 : lat; bx = p.x - p.dz * M.sens * l; bz = p.z + p.dx * M.sens * l; }
        let ux = bx - moi.x, uz = bz - moi.z; const l_ = Math.hypot(ux, uz) || 1; ux /= l_; uz /= l_; let part = 1, vise = 0, attend = false;
        if (!trajet && M.etat === 'marche') { prochaine -= dt; if (prochaine < 0 && autres.some(a => Math.hypot(a.x - moi.x, a.z - moi.z) < 2.5)) prochaine = 3; /* on ne s'arrête pas au milieu des autres */ if (prochaine < 0) { pause = 2.5 + h() * 7; prochaine = 25 + h() * 70; M.etat = 'pause'; V.geste = ['hanches', 'montrer', 'etirer', null, null][Math.floor(h() * 5)]; } } if (M.etat === 'pause') { pause -= dt; part = 0; if (pause <= 0) M.etat = 'marche'; }
        let fx = 0, fz = 0; for (const a of autres) {
          const rx = a.x - moi.x, rz = a.z - moi.z, d = Math.hypot(rx, rz); if (a.engin) { /* un véhicule qui vient : on s'écarte de son chemin, vers les murs */ if (d > 14) continue; const v = Math.hypot(a.vx, a.vz); if (v < 0.6 && d > 3.4) continue; const dv = v > 0.6 ? [a.vx / v, a.vz / v] : [rx / d, rz / d], t = borne(-(rx * dv[0] + rz * dv[1]), -3, 14), ex = -rx - dv[0] * t, ez = -rz - dv[1] * t, e = Math.hypot(ex, ez); if (t > -2.5 && t < 2 + v * 1.4 && e < 2.1) { fx += (e > 0.05 ? ex / e : -dv[1]) * 3; fz += (e > 0.05 ? ez / e : dv[0]) * 3; V.regarde = a; } continue; }
          if (d > 4.5 || d < 1e-3) continue; const dev = (rx * ux + rz * uz) / d, cap = a.vx * ux + a.vz * uz, v = Math.hypot(a.vx, a.vz);
          if (a.joueur && d < 3.4 && dev > 0.2) { V.regarde = a; if (saluer < 0 && d < 2.8) { saluer = 40 + h() * 40; if (h() < 0.6) V.geste = 'saluer'; } }
          if (dev < 0.35) continue; if (d < 3.6 && !trajet) { const cote = rx * -uz + rz * ux; /* positif : il est à ma droite */ if (cap < -0.2) vise = 0.36; /* en face : chacun à sa droite */ else if (v < 0.35) vise = cote > 0 ? -0.36 : 0.36; }
          const large = Math.abs(rx * uz - rz * ux); if (d < 1.15 && large < 0.44) { part = Math.min(part, d < 0.62 ? 0 : cap > 0.2 ? borne((d - 0.55) / 0.6, 0, 1) * 0.9 : borne((d - 0.5) / 0.6, 0.12, 1)); if (part < 0.3) attend = true; }
        }
        lat += borne(vise - lat, -0.9 * dt, 0.9 * dt); if (attend && trajet) { /* face à face hors du trottoir : un pas de côté, à droite */ const x = ux * 0.35 - uz * 0.95, z = uz * 0.35 + ux * 0.95; ux = x; uz = z; part = 0.45; } if (fx || fz) { ux = fx; uz = fz; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; part = 2.2; if (M.etat === 'pause') M.etat = 'marche'; }
        /* face à face sans la place de passer : l'un des deux fait demi-tour, jamais les deux en même temps */ bloque = attend ? bloque + dt : Math.max(0, bloque - dt * 2); if (bloque > 1.6 + (M.id % 7) * 0.45 && !trajet) demi();
        /* il devrait avancer et n'avance pas */ if (px == null) { px = moi.x; pz = moi.z; } coince += part > 0.5 ? dt : 0; if (coince > 2) { if (Math.hypot(moi.x - px, moi.z - pz) < 0.4) { M.bloques = (M.bloques || 0) + 1; if (M.bloques > 2) M.perdu = true; if (!trajet) demi(); } else { M.bloques = 0; if (!M.loin) M.perdu = false; } coince = 0; px = moi.x; pz = moi.z; } else if (!part) { px = moi.x; pz = moi.z; }
        V.x = ux; V.z = uz; V.part = part; return V;
      };
      M.pause = () => pause; return M;
    }
    return { ajouter: r => { if (vus.has(r.id)) return; vus.add(r.id); for (const _ of tracer(r)); }, tracer: function* (r) { if (vus.has(r.id)) return; vus.add(r.id); yield* tracer(r); }, a: id => vus.has(id), relier, pres, point, marcheur, halte, ecart, chemins };
  }
  /** deux personnes se font face à 1,05 m, trois se mettent en rond : [{ x, z, cap }] autour de (0, 0). Distances : repères (distance sociale proche de Hall, 1966 : 1,2 m ; ici un peu moins, de centre à centre) */
  function cercle(n, cap) { const r = n < 3 ? 0.525 : 0.64, L = []; for (let i = 0; i < n; i++) { const a = (cap || 0) + i * 2 * Math.PI / n; L.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, cap: Math.atan2(-Math.sin(a), -Math.cos(a)) }); } return L; }
  /** une conversation muette : chacun son tour, avec des silences. V.maj(dt) rend [{ regarde: rang ou -1 (personne), geste }] ; un geste n'est donné qu'une fois. Durées : repères */
  function causerie(o) {
    const n = o.n, h = des((o.graine || 1) * 104729 + 7), V = { qui: Math.floor(h() * n), tours: 0, t: 0 }, L = Array.from({ length: n }, () => ({ regarde: -1, geste: null, ailleurs: 0 })); let reste = 1 + h() * 3, geste = 0.4, silence = false, avant = (V.qui + 1) % n;
    V.maj = dt => {
      V.t += dt; reste -= dt; geste -= dt; for (const l of L) { l.geste = null; l.ailleurs -= dt; }
      if (reste <= 0) { if (!silence && h() < 0.28) { silence = true; reste = 2 + h() * 5; } else { silence = false; avant = V.qui; if (n > 1) { let q = Math.floor(h() * (n - 1)); if (q >= V.qui) q++; V.qui = q; } V.tours++; reste = 3.2 + h() * 6.5; geste = 0.3 + h() * 0.5; if (n > 1 && h() < 0.4) L[avant].geste = 'oui'; } }
      if (n > 1 && !silence && geste <= 0) { L[V.qui].geste = h() < 0.86 ? 'parler' : 'montrer'; geste = 3.1 + h() * 2.4; if (h() < 0.35) { const e = (V.qui + 1 + Math.floor(h() * (n - 1))) % n; L[e].geste = h() < 0.85 ? 'oui' : 'non'; } }
      for (let i = 0; i < n; i++) { const l = L[i]; /* on quitte l'autre des yeux de temps en temps, plus souvent quand on parle ou qu'on se tait */ if (l.ailleurs < -6 && h() < dt * (silence || i === V.qui ? 0.35 : 0.12)) l.ailleurs = 0.8 + h() * 1.8; l.regarde = n < 2 || l.ailleurs > 0 || silence && i % 2 ? -1 : i === V.qui ? avant === i ? (i + 1) % n : avant : V.qui; }
      V.silence = silence; return L;
    };
    return V;
  }
  /** un petit groupe de corps de KwFX Personnages, debout en rond ou assis sur un banc : corps[i] va à places[i] { x, y, z, cap, siege } (siege : hauteur de l'assise au-dessus des pieds), puis G.maj(dt, joueur) les fait causer. Le corps lui-même avance par son propre maj. */
  function groupe(o) {
    const C = o.corps, n = C.length, V = causerie({ n, graine: o.graine }), P_ = o.places, yeux = i => C[i].position.y + (P_[i].siege ? P_[i].siege + 0.68 : 1.52) * (C[i].caractere ? C[i].caractere().taille / 1.7 : 1), pts = C.map(c => c.position.clone()); let salue = 0;
    C.forEach((c, i) => { const q = P_[i]; c.arreter(); c.regarder(null); c.position.set(q.x, q.y || 0, q.z); c.cap = q.cap; c.vitesse = 0; if (q.siege) c.asseoir(q.siege); });
    const G = { V, corps: C, places: P_, assis: P_.some(q => q.siege), t: 0,
      maj(dt, joueur) { G.t += dt; salue -= dt; const L = V.maj(dt); for (let i = 0; i < n; i++) { const c = C[i], l = L[i], q = P_[i], p = pts[i]; let v = l.regarde;
        if (joueur) { const dx = joueur.x - q.x, dz = joueur.z - q.z, d = Math.hypot(dx, dz), devant = (dx * Math.sin(q.cap) + dz * Math.cos(q.cap)) / (d || 1); if (d < 3 && devant > 0.1 && (G.t * 0.21 + i * 0.37) % 1 < 0.45) { v = -2; if (salue < 0 && d < 2.6) { salue = 35 + 10 * i; if (!c.occupe()) c.geste('saluer'); } } }
        if (v === -2) c.regarder(p.set(joueur.x, joueur.y != null ? joueur.y + 1.55 : yeux(i), joueur.z)); else if (v >= 0) c.regarder(p.set(P_[v].x, yeux(v), P_[v].z)); else { /* au loin devant soi, un peu de côté */ const a = q.cap + 0.55 * Math.sin(G.t * 0.17 + i * 2.4); c.regarder(p.set(q.x + Math.sin(a) * 9, yeux(i) - 0.5, q.z + Math.cos(a) * 9)); }
        c.oeil = p; /* pendant un geste aussi, il regarde celui à qui il parle, pas la caméra */
        if (l.geste && !c.occupe()) c.geste(l.geste);
        /* les lèvres de celui qui parle, le visage de ceux qui écoutent (si le corps sait le faire) */
        if (c.parler) { const p_ = V.qui === i && n > 1 && !V.silence; if (p_ && !c.parle()) c.parler(1.4 + ((V.t * 0.618) % 1) * 1.6); else if (!p_ && c.parle()) c.parler(null); c.humeur = p_ ? ((V.tours + i) % 3 ? null : 'content') : ['content', null, 'sourire', 'content', null, 'surprise', 'rire'][(V.tours * 3 + i * 2) % 7]; c.humeurForce = c.humeur === 'surprise' ? 0.5 : 0.8; } } },
      quitter() { C.forEach(c => { if (c.parler) { c.parler(null); c.humeur = null; } c.regarder(null); c.oeil = null; c.lever(); }); } };
    return G;
  }
  /** les places d'un banc { x, z, u: [sens], l, p, h } : tous les 68 cm, les pieds devant ; on regarde vers (-uz, ux) */
  function placesBanc(b, n) { const ec = 0.68, m = Math.max(1, Math.floor((b.l - 0.5) / ec) + 1), k = Math.min(n || m, m), L = [], d = b.p / 2 + 0.19; for (let i = 0; i < k; i++) { const s = (i - (k - 1) / 2) * ec, cap = Math.atan2(-b.u[1], b.u[0]); L.push({ x: b.x + b.u[0] * s - b.u[1] * d, z: b.z + b.u[1] * s + b.u[0] * d, cap, siege: b.h }); } return L; }
  const API = { VERSION, reseau, cercle, causerie, groupe, placesBanc, des };
  const SAVOIR = { sujet: 'passants d\'une ville : trottoirs, coins de rue, passages piétons, croisements', version: VERSION, date: '2026-12-28', moduleNom: 'kwelafe-fx-passants.js',
    resume: 'Des gens légers (KwFX Personnages, leger: true) marchent sur les vrais trottoirs : un chemin de chaque côté de la rue, tracé là où le pied se pose et où aucun mur, poteau ni arbre ne gêne, relié aux coins et aux passages relevés. KwFX_PASSANTS.reseau puis R.marcheur.', quand: ['ville à peupler', 'rue vide', 'piétons', 'marché et trottoirs'],
    regles: ['Un groupe ne s\'arrête que là où il reste 62 cm de libre le long du chemin ; on ne s\'assoit que sur un banc qui existe déjà dans la ville, jamais ajouté pour l\'occasion.', 'Une conversation est muette : regards, tours de parole, gestes et lèvres calculés, ni voix ni phrases.', 'Un passant ne traverse la rue qu\'il suit que sur un passage piéton relevé ; au coin d\'une rue de côté il continue tout droit.', 'Le trottoir se vérifie mètre par mètre (murs, poteaux, arbres) avant d\'y faire marcher quelqu\'un ; sans place, pas de chemin.', 'Deux personnes face à face prennent chacune leur droite ; sans la place de passer, une seule fait demi-tour.', 'Les gens apparaissent et disparaissent loin du joueur ou hors de sa vue, jamais sous ses yeux.', 'Dire que ces gens sont imaginés : ni leur nombre ni leur visage ne sont relevés.', 'Un passant s\'écarte d\'un véhicule et l\'arrête s\'il ne peut plus reculer : personne n\'est renversé.'] };
  { const g = typeof window !== 'undefined' ? window : globalThis; if (g.KwFX_SAVOIRS) { try { g.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } }
  API.SAVOIR = SAVOIR; return API;
});
