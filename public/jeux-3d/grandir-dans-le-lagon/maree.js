/* La marée et la houle de « Grandir dans le lagon ». La mer monte et descend pour de vrai (L.maree de KwFX Lagon) : à marée haute on passe au-dessus du corail et jusqu'à la barrière, les brouteurs montent sur le platier, le plancton entre ; à marée basse le platier se ferme.
   Vrai : deux marées par jour, quelques dizaines de centimètres à La Réunion, plus fortes autour de la pleine et de la nouvelle lune. Règle de jeu : une marée dure ici six minutes, et la mer descend un peu moins qu'elle ne monte pour laisser de l'eau aux poissons du platier. */
import { MER_DITS } from './donnees.js';
const TOUR = 360, PI2 = Math.PI * 2, borne = (x, a, b) => Math.max(a, Math.min(b, x)), lisse = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* force de la marée selon la Lune, de -1 (quartiers) à 1 (pleine ou nouvelle lune) ; nouvelle lune de référence : 6 janvier 2000, 18 h 14 TU */
export function lune(ms) { const age = ((ms - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588; return Math.cos(2 * PI2 * age / 29.530588); }
export function creerMer(o) {
  const { E, L, T3, sc, mpos, toit, autour, aLAbri, immobile, bulle, oter, souffler, semer, ev, vu, dire, but, jauge, $, libre, son, porter } = o, V = L.vie;
  const force = o.force == null ? lune(Date.now()) : o.force, grande = force > 0.75, ampl = 0.82 + 0.18 * force;
  let u = 0.02, etat = 0, annonce = null, attend = 0, refus = 0, dans = 2, tour = 0, aff = '', gros = 1, groVise = 1; const dits = { haute: 0, vague: 0 };
  const fait = k => MER_DITS[k][dits[k]++ % MER_DITS[k].length];
  const M = {
    get ecume() { return ecume && { z: zEcume, op: ecume.m.material.opacity, vu: ecume.m.visible }; }, n: 0, monte: true, grande, force,
    /* jusqu'où l'on nage vers le large : la barrière ne s'ouvre qu'avec assez d'eau */
    get zMax() { return 27.6 + (5.2 + (grande ? 0.3 : 0)) * lisse(-0.05, 0.45, M.n); },
    poser(n, monte) { M.n = n; if (monte != null) M.monte = monte; E.mer = (n > 0 ? 0.27 : 0.18) * ampl * n; L.maree(E.mer); montrer(); },
    aller(x) { u = x; M.maj(0.001); },
    maj(dt) {
      if (!dt) return; if (o.fixe == null) { u = (u + dt / TOUR) % 1; M.poser(Math.sin(u * PI2), Math.cos(u * PI2) >= 0); } else M.poser(o.fixe);
      gros += (groVise - gros) * Math.min(1, dt * 2.2); L.houler((1 + 0.35 * M.n) * gros); if (!(E.jeu && E.jeu.vagues)) groVise = 1;
      if (refus > 0) refus -= dt; const e = M.n > 0.6 ? 1 : M.n < -0.6 ? -1 : 0;
      if (e && e !== etat) { etat = e; troupeaux(e > 0); annonce = e > 0 ? (grande ? 'Grande marée ! Le passage vers la barrière est grand ouvert.' : 'La mer est haute : le passage vers la barrière est ouvert.') : 'La mer est basse : le corail touche presque la surface.'; attend = 14; }
      if (annonce) { attend -= dt; if (libre()) { dire(annonce, 4); annonce = null; } else if (attend < 0) annonce = null; }
      if (grains) briller(dt);
    },
    /* on bute sur le platier : on dit pourquoi, pas plus d'une fois toutes les vingt secondes */
    arret() { if (M.n < 0.45 && refus <= 0 && libre()) { refus = 20; dire(M.monte ? 'Pas encore assez d\'eau pour passer. La mer monte, attends un peu.' : 'Plus assez d\'eau pour passer. Reviens à marée haute.', 4); } },
    /* entre deux missions, la mer propose parfois quelque chose ; rien à marée basse */
    temps() { if (dans-- > 0 || M.n < -0.4) return null; dans = 2 + (Math.random() < 0.5 ? 1 : 0); const k = M.n > 0.3 && tour % 2 === 0 || mpos()[2] < -3 ? 'festin' : 'vagues'; tour++; return k; },
    festin, vagues
  };
  function montrer() { const e = $('#maree'), h = Math.round(18 + 32 * (M.n + 1)), s = h + (M.monte ? '+' : '-'); if (!e || s === aff) return; aff = s; e.style.setProperty('--h', h + '%'); e.classList.toggle('descend', !M.monte); e.setAttribute('aria-label', 'Marée ' + (M.n > 0.6 ? 'haute' : M.n < -0.6 ? 'basse' : M.monte ? 'montante' : 'descendante')); }
  /* avec l'eau, les brouteurs montent sur le platier ; quand elle se retire, ils redescendent */
  function troupeaux(haut) { V.groupes.forEach((g, k) => { const c = V.especes[g.e].f.conduite; if (g.maison || g.chef || !/^(bande|rape|broute)$/.test(c) || !/[fj]/.test(g.z) || (k * 0.618) % 1 > 0.6) return; if (g.hz0 == null) { g.hz0 = g.hz; g.hx0 = g.hx; } const q = (k * 0.7549) % 1; g.hz = haut ? 24 + 6 * q : Math.min(g.hz0, 22); g.hx = haut ? borne(g.hx0, -15, 15) : g.hx0; g.bx = g.hx; g.bz = g.hz; g.but = 'route'; g.t = 0; }); }

  /* ---------- le festin : à marée haute, le plancton du large entre dans le lagon ---------- */
  let grains = null;
  function briller(dt) { const p = grains.p; grains.t += dt; grains.nuages.forEach((c, k) => { for (let i = 0; i < 20; i++) { const j = (k * 20 + i) * 3, a = i * 2.39996 + grains.t * (0.5 + 0.05 * (i % 5)), r = 0.15 * Math.sqrt((i + 0.5) / 20); if (!c) { p[j + 1] = -50; continue; } p[j] = c[0] + Math.cos(a) * r; p[j + 1] = c[1] + 0.09 * Math.sin(a * 1.7 + i); p[j + 2] = c[2] + Math.sin(a) * r; } }); grains.g.attributes.position.needsUpdate = true; }
  function preparerGrains() { if (grains) return; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), q = g.createRadialGradient(16, 16, 1, 16, 16, 15); q.addColorStop(0, 'rgba(255,250,225,1)'); q.addColorStop(0.35, 'rgba(255,228,160,.75)'); q.addColorStop(1, 'rgba(255,214,120,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32);
    const p = new Float32Array(60 * 3).fill(-50), b = new T3.BufferGeometry(); b.setAttribute('position', new T3.BufferAttribute(p, 3)); const m = new T3.Points(b, new T3.PointsMaterial({ map: new T3.CanvasTexture(c), size: 0.026, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 5; sc.add(m); grains = { p, g: b, m, t: 0, nuages: [null, null, null] }; }
  function festin(apres) {
    preparerGrains(); const N = 10, j = { mer: 'festin', apres, fautes: 0, fait: 0, cible: null, prix: 0 }; let t = 0, file = []; const G = grains.nuages;
    const poser = () => { const d = file[file.length - 1] || mpos(), m = mpos(), c = V.cap[E.moi]; let mieux = null, mn = 99; for (let k = 0; k < 10; k++) { const p = autour(0.6 + file.length * 0.55, 1 + file.length * 0.6, 0.3, (Math.random() - 0.5) * 1.5), a = Math.abs(Math.hypot(p[0] - d[0], p[2] - d[2]) - 0.75) + (file.some(q => Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.45) ? 2 : 0); if (a < mn) { mn = a; mieux = p; } } file.push(mieux); };
    const rang = () => { while (file.length < 3 && j.fait + file.length < N) poser(); for (let k = 0; k < 3; k++) G[k] = file[k] || null; if (j.b) oter(j.b); j.b = file[0] ? bulle(file[0], 'plancton', '#ffe4a0') : null; j.cible = file[0] || null; };
    rang(); $('#tT').textContent = 'Le festin de la marée'; but('Traverse les nuages de plancton'); dire('La mer haute apporte du plancton ! Traverse les nuages qui brillent.', 4.5); ev('trouve'); vu('scene-plancton'); L.nourrir(...file[0]); j.aimant = () => j.cible;
    j.maj = dt => { t += dt; const m = mpos(), r = 0.24 + V.longueur[E.moi] * 0.5; for (let k = 0; k < file.length; k++) if (Math.hypot(m[0] - file[k][0], m[2] - file[k][2]) < r && Math.abs(m[1] - file[k][1]) < 0.4) { const p = file.splice(k, 1)[0]; j.fait++; souffler(p, 7, 0.1); ev(j.fait % 3 === 0 ? 'bonne' : 'trouve'); o.grandir(0.006); if (j.fait % 4 === 0) { L.nourrir(p[0], p[1], p[2]); but('Tout le lagon vient manger avec toi'); } rang(); break; }
      if (file.length && Math.hypot(m[0] - file[0][0], m[2] - file[0][2]) > 4) { file = []; rang(); }
      jauge(j.fait / N); return j.fait >= N || t > 40; };
    j.fin = () => { G[0] = G[1] = G[2] = null; briller(0.01); j.gagne = j.fait >= 5; j.prix = j.fait >= N ? (grande ? 3 : 2) : j.gagne ? 1 : 0; j.dit = fait('haute'); };
    return j;
  }

  /* l'écume vue d'en dessous : une ligne de mousse pendue sous la surface, avec ses traînées de bulles */
  let ecume = null, zEcume = 0;
  function mousse(z, x, dt, force) {
    if (!ecume) { const N = 2400, c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const voile = g.createRadialGradient(32, 32, 0, 32, 32, 31); voile.addColorStop(0, 'rgba(222,248,255,.46)'); voile.addColorStop(1, 'rgba(190,238,250,0)'); g.fillStyle = voile; g.fillRect(0, 0, 64, 64); for (let k = 0; k < 150; k++) { const a = Math.random() * 7, d = Math.sqrt(Math.random()), r = 29 * d; g.fillStyle = 'rgba(236,252,255,' + (0.85 * (1 - d) + 0.1).toFixed(2) + ')'; g.beginPath(); g.arc(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 0.5 + 1.1 * ((k * 0.618) % 1), 0, 7); g.fill(); }
      const p = new Float32Array(N * 3).fill(-50), b = new T3.BufferGeometry(); b.setAttribute('position', new T3.BufferAttribute(p, 3)); const m = new T3.Points(b, new T3.PointsMaterial({ map: new T3.CanvasTexture(c), size: 0.2, color: 0xd8f7ff, transparent: true, depthWrite: false, opacity: 0 })); m.frustumCulled = false; m.renderOrder = 5; sc.add(m); ecume = { N, p, b, m, t: 0 }; }
    const e = ecume; e.t += dt; zEcume = z; e.m.visible = force > 0.01; if (!e.m.visible) return; e.m.material.opacity = 0.95 * force;
    for (let k = 0; k < e.N; k++) { const u = (k * 0.618034) % 1, w = (k * 0.754878) % 1, h = (k * 0.569840) % 1, tr = w * w; const pan = 0.25 + 0.75 * Math.pow(Math.abs(Math.sin(u * 23 + 1.3 * Math.sin(u * 57))), 1.5); e.p[k * 3] = x + (u - 0.5) * 7.6 + 0.06 * Math.sin(e.t * 3 + k); e.p[k * 3 + 2] = z + 0.14 * Math.sin(u * 19) + 0.05 * Math.sin(e.t * 5 + k * 1.7) + tr * 0.5; e.p[k * 3 + 1] = E.mer - 0.06 - (1 - tr * 0.6) * 0.78 * pan * Math.pow(h, 0.8) * (0.75 + 0.25 * Math.sin(e.t * 7 + k * 2.1)); }
    e.b.attributes.position.needsUpdate = true;
  }

  /* ---------- les vagues : la houle passe la barrière et pousse vers la plage ; on la surfe, ou on s'accroche au corail ---------- */
  function vagues(apres) {
    const N = 3, j = { mer: 'vagues', vagues: true, apres, fautes: 0, fait: 0, cible: null, prix: 0 }, c = [0, 0, 0]; let front = null, zv = null, pousse = 0, q = 0, nb = 0, pause = 1.6, gl = 1;
    const vise = () => { const m = mpos(); c[0] = m[0] + borne(-m[0] * 0.1, -0.5, 0.5); c[1] = Math.max(m[1], toit(c[0], m[2] - 1.2) + 0.2); c[1] = Math.min(c[1], E.mer - 0.16); c[2] = Math.max(m[2] - 3, -15); };
    vise(); j.cible = c; j.b = bulle(c, 'vers la plage', '#9fe3ff'); $('#tT').textContent = 'La houle se lève'; but('Nage vers la plage quand la vague arrive'); dire('La houle passe la barrière ! Nage dans son sens pour la surfer, ou colle-toi au corail.', 5.5); ev('trouve'); j.aimant = () => null;
    j.maj = dt => { vise(); const m = mpos(), i = E.moi, O = V.obstacles(); if (zv != null) { zv -= (zv < m[2] + 0.3 ? 3.3 : 1.75) * dt; mousse(zv, m[0], dt, lisse(6.5, 4.5, zv - m[2]) * lisse(-5.6, -3, zv - m[2]) * lisse(-16, -14, zv)); if (zv - m[2] < -5.6) zv = null; } else if (ecume) ecume.m.visible = false;
      if (front == null) { groVise = 1.15; pause -= dt; if (pause <= 0) { front = zv = m[2] + 6.5; nb++; } }
      else if (front > -90) { front -= 1.75 * dt; const d = front - m[2]; groVise = d < 3 ? 2.3 : 1.6; /* le front : un rideau de bulles et de sable qui avance */
        for (let k = 0; k < 3; k++) { const x = m[0] + (Math.random() - 0.5) * 4.4, z = front + (Math.random() - 0.5) * 0.3, s = toit(x, z); semer([x, Math.min(E.mer - 0.12, s + 0.1 + Math.random() * 0.5), z], 1, 0.16); if (Math.random() < 0.06) L.bouffee(x, L.relief.sol(x, z) + 0.03, z, 0.9); } vu('scene-vague'); if (!j.son && d < 3) { j.son = true; son(); }
        but(d > 2.6 ? 'La vague arrive…' : 'Maintenant ! Vers la plage !');
        if (d < 0.25) { front = -99; j.son = false; const sens = -Math.cos(V.cap[i]), surfe = sens > 0.35 && !immobile(), tient = !surfe && aLAbri(m); but(surfe ? 'Laisse-toi porter !' : tient ? 'La vague passe…' : 'Une autre vague va venir'); pousse = 1.7; gl = surfe ? 1 : tient ? 0 : 0.45; souffler(m, 14, 0.3); if (surfe || tient) { j.fait++; ev('bonne'); dire(surfe ? ['Tu glisses avec la vague !', 'Encore ! Quelle glissade !', 'Te voilà surfeur du lagon !'][Math.min(j.fait, N) - 1] : 'Bien accroché ! La vague passe au-dessus de toi.', 2.6); } else dire('Elle t\'a fait rouler ! Nage dans son sens, ou colle-toi au corail.', 3.2); } }
      if (pousse > 0) { pousse -= dt; 
        const v = 1.5 * gl * Math.sin(Math.PI * borne(pousse / 1.7, 0, 1)), z = V.z[i] - v * dt; q = O ? O.pres(V.x[i], V.y[i], V.z[i] - 0.14, 0.12) : 1; if (gl > 0) V.y[i] += (Math.min(E.mer - 0.16, Math.max(V.y[i], toit(V.x[i], z - 0.5) + 0.16)) - V.y[i]) * Math.min(1, dt * 4); if (z > -15 && q > 0.05) { porter((z - V.z[i]) * 0.88); V.z[i] = z; } /* l'œil est porté aussi, un peu en retard : on sent la vitesse sans perdre le poisson de vue */ if (pousse <= 0) { front = null; pause = 1.1; } }
      jauge(j.fait / N); return pousse <= 0 && front == null && (j.fait >= N || nb >= 6 || (m[2] < -12 && j.fait > 0)); };
    j.fin = () => { groVise = 1; if (ecume) ecume.m.visible = false; j.gagne = j.fait > 0; j.prix = j.fait >= N ? 2 : j.gagne ? 1 : 0; j.dit = fait('vague'); };
    return j;
  }
  M.poser(0, true); return M;
}
