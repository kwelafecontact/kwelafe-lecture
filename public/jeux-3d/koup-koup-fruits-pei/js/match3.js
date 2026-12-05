// Scène match-3 « Fruits péi » : glisser un fruit vers son voisin pour aligner 3 fruits ou plus.
// Même contrat que game.js (creerScene) : demarrer, pause, reprendre, destroy, stats, setEffets, _debug.
// La logique (plateau, formes, pièces spéciales, chute) est dans match3core.js ; ici : entrées, animations, dessin, effets.
import { makeRng, worldFor } from "./core.js";
import {
  COLS, ROWS, NB_NIVEAUX, SPECIAL, ORDRE, niveauConfig, etoilesPour, creerPlateau, resoudre, chute, echangeValide, echanger, aDesCoups, melanger, adjacents,
} from "./match3core.js";
import { createFx, QUALITES } from "./fx-adapter.js";

const LOT_DECOUVERTE = ORDRE.slice(0, 6);
const VIT = 9;           // vitesse minimale de déplacement des tuiles (cases par seconde)

export function creerMatch3(opts) {
  const { root, banque, sons, mode, cb } = opts;
  const rng = makeRng(opts.seed ?? (Date.now() & 0xffffffff));
  const defi = mode === "m3-defi";
  const S = {
    mode, destroyed: false, paused: true, raf: 0, last: 0, lastDraw: 0, frames: [], longues: 0,
    score: 0, comboMax: 0, reconnus: [], niveau: 0, etoilesTotal: 0, coups: 0, progres: 0, cfg: null,
    etat: "attente", etatTimer: 0, phase: "repos", cascade: 0, sel: -1, glisse: null, indice: null, idleT: 0, curseur: 24, saisi: false,
    echanges: 0, alignements: 0, melanges: 0,
  };
  let P = null;
  const vis = new Map();                       // id -> { id,t,s,x,y,tx,ty,sc,al,mort,flash }
  let file = [];                               // étapes en attente
  const off = []; const timers = new Set(); let listeners = 0;
  function on(target, type, fn, o) { target.addEventListener(type, fn, o); listeners++; off.push(() => { target.removeEventListener(type, fn, o); listeners--; }); }

  // ---- canvas -----------------------------------------------------------------------------
  const canvas = document.createElement("canvas");
  canvas.className = "kfp-canvas"; canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Plateau de fruits : glisse un fruit vers son voisin pour aligner trois fruits identiques");
  root.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  let W = 360, H = 640, dpr = 1, rect = canvas.getBoundingClientRect(), world = worldFor(W, H), hudBottom = 120;
  let cell = 40, bx = 0, by = 0;

  const effets = () => {
    const r = opts.reglages;
    if (r.effets && r.effets !== "auto") return r.effets;
    if (reduit()) return "reduit";
    return r.fps30 ? "leger" : "complet";
  };
  const reduit = () => opts.reglages.mouvement === "oui" || (opts.reglages.mouvement === "auto" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const minFrame = () => (opts.reglages.fps30 || effets() === "leger" ? 1000 / 30 - 3 : 0);
  const fx = createFx({ quality: effets(), world, root, mouvementReduit: opts.reglages.mouvement === "oui" });

  function mesurer() {
    const rr = root.getBoundingClientRect();
    W = Math.max(240, Math.round(rr.width)); H = Math.max(320, Math.round(rr.height));
    dpr = Math.min(globalThis.devicePixelRatio || 1, effets() === "complet" ? 2 : 1.5);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    rect = canvas.getBoundingClientRect();
    world = worldFor(W, H); fx.setWorld(world);
    const hud = opts.hudEl;
    hudBottom = hud ? Math.max(60, hud.getBoundingClientRect().bottom - rr.top + 8) : 120;
    const m = Math.max(8, W * 0.025), libreH = H - hudBottom - m;
    cell = Math.max(24, Math.floor(Math.min((W - 2 * m) / COLS, libreH / ROWS)));
    bx = Math.round((W - cell * COLS) / 2); by = Math.round(hudBottom + Math.max(0, (libreH - cell * ROWS) / 2));
    if (!S.paused) draw();
  }
  const centre = i => ({ x: bx + ((i % COLS) + 0.5) * cell, y: by + (((i / COLS) | 0) + 0.5) * cell });
  const caseDe = (px, py) => { const c = Math.floor((px - bx) / cell), r = Math.floor((py - by) / cell); return c < 0 || r < 0 || c >= COLS || r >= ROWS ? -1 : r * COLS + c; };
  const nomFruit = t => S.cfg.fruits[t];
  const couleurDe = id => (id && banque.fruit(id) && banque.fruit(id).couleur) || "#ffd36a";

  // ---- plateau et tuiles ------------------------------------------------------------------
  function ajouterVis(tile, i, depuisHaut) {
    const c = i % COLS, r = (i / COLS) | 0;
    vis.set(tile.id, { id: tile.id, t: tile.t, s: tile.s, x: c, y: depuisHaut != null ? depuisHaut : r, tx: c, ty: r, sc: 1, al: 1, mort: false, flash: 0 });
  }
  function nouveauPlateau() {
    vis.clear(); file = [];
    P = creerPlateau(rng, S.cfg.fruits.length);
    P.cells.forEach((t, i) => ajouterVis(t, i, ((i / COLS) | 0) - ROWS - ((i % COLS) * 0.35)));
    S.phase = "chute"; S.cascade = 0; S.sel = -1; S.idleT = 0; S.indice = null;
  }

  // ---- échange (glisser ou tapoter) -------------------------------------------------------
  function tenter(a, b) {
    if (S.paused || S.etat !== "jeu" || S.phase !== "repos" || a < 0 || b < 0 || !adjacents(P, a, b)) return false;
    S.sel = -1; S.indice = null; S.idleT = 0; sons.debloquer();
    const ta = P.cells[a], tb = P.cells[b], va = vis.get(ta.id), vb = vis.get(tb.id);
    const ok = echangeValide(P, a, b);
    va.tx = b % COLS; va.ty = (b / COLS) | 0; vb.tx = a % COLS; vb.ty = (a / COLS) | 0;
    if (!ok) { S.phase = "refus"; S.refus = { a, b, ta, tb }; sons._tone && sons._tone(220, 160, 0.14, "triangle", 0.4); return true; }
    echanger(P, a, b); S.echanges++;
    if (defi) { S.coups--; }
    S.phase = "echange"; S.cascade = 0;
    const forces = [ta.s ? b : null, tb.s ? a : null].filter(x => x !== null);   // cases d'arrivée des pièces spéciales
    let prismType = null;
    if (ta.s === SPECIAL.PRISME) prismType = tb.t; else if (tb.s === SPECIAL.PRISME) prismType = ta.t;
    S.suite = { hints: [a, b], forces, prismType };
    hud();
    return true;
  }

  function etape() {
    const o = S.suite || {}; S.suite = null;
    const st = resoudre(P, o);
    if (!st) { fin_de_serie(); return; }
    S.cascade++; S.alignements += st.groups.length; if (S.cascade > S.comboMax) S.comboMax = S.cascade;
    const mult = 1 + (S.cascade - 1) * 0.5;
    const gain = Math.round(st.score * mult); S.score += gain;
    let cx = 0, cy = 0;
    for (const { i, tile } of st.cleared) {
      const p = centre(i); cx += p.x; cy += p.y;
      const v = vis.get(tile.id); if (v) v.mort = true;
      if (defi && S.cfg.fruits[tile.t] === S.cfg.cible) S.progres++;
    }
    cx /= st.cleared.length; cy /= st.cleared.length;
    // transformation en pièce spéciale
    for (const sp of st.spawns) { const t = P.cells[sp.i], v = vis.get(t.id); if (v) { v.s = sp.s; v.t = sp.t; v.flash = 1; } }
    // effets : un effet KwFX par alignement, quelques éclats locaux (budget)
    const budget = fx.qName === "reduit" ? 4 : 10; let n = 0;
    for (const g of st.groups) {
      const gc = g.cells.reduce((a, i) => { const p = centre(i); return { x: a.x + p.x, y: a.y + p.y }; }, { x: 0, y: 0 });
      fx.match({ forme: g.shape, nb: g.cells.length, sens: g.shape === "4v" ? "v" : "h", x: gc.x / g.cells.length, y: gc.y / g.cells.length, couleur: couleurDe(nomFruit(g.t)), materiau: "fruit", cascade: S.cascade - 1 });
    }
    for (const { i, tile } of st.cleared) {
      if (n++ >= budget) break; const p = centre(i), id = nomFruit(tile.t);
      if (id) fx.tileBurst({ x: p.x, y: p.y, size: cell * 0.9, col: couleurDe(id), imgs: { pulpe: banque.role(id, "pulpe"), graine: banque.role(id, "graine"), ecorce: banque.role(id, "ecorce"), goutte: banque.role(id, "goutte") } });
    }
    for (const a of st.actives) {
      const c0 = centre(a.i);
      const pts = st.cleared.map(({ i }) => centre(i)).sort((u, v) => Math.hypot(u.x - c0.x, u.y - c0.y) - Math.hypot(v.x - c0.x, v.y - c0.y)).slice(0, 6).map(q => ({ x: q.x, y: q.y }));
      fx.special(a.s, c0.x, c0.y, pts);
    }
    if (defi) {
      const cib = st.cleared.filter(({ tile }) => S.cfg.fruits[tile.t] === S.cfg.cible);
      if (cib.length) fx.collecte([cx, cy], [W / 2, Math.max(30, hudBottom - 24)], cib.length > 5 ? 5 : cib.length);
    }
    if (S.cascade >= 3) fx.serie(W / 2, by + cell * ROWS * 0.5);
    fx.pop("+" + gain, cx, cy - cell * 0.3, { col: "#ffe27a", key: "pts" });
    if (S.cascade >= 2) { fx.pop("Cascade ×" + S.cascade, W / 2, by - cell * 0.35, { big: true, col: "#ffb347", key: "combo" }); sons.combo(S.cascade); }
    else sons.coupe(Math.min(st.groups[0] ? st.groups[0].cells.length - 3 : 0, 4));
    if (st.spawns.length || st.actives.length) sons.bien();
    // apprentissage : un fruit s'identifie à son premier alignement
    for (const g of st.groups) { const id = nomFruit(g.t); if (id && !S.reconnus.includes(id) && (!defi || !opts.decouverts.includes(id) || id === S.cfg.cible)) { S.reconnus.push(id); cb.reconnu && cb.reconnu(id); } }
    S.phase = "casse"; S.attente = 0;
    hud();
  }
  function remplir() {
    const { fall, neu } = chute(P);
    for (const m of fall) { const v = vis.get(m.id); if (v) { v.tx = m.to % COLS; v.ty = (m.to / COLS) | 0; } }
    for (const m of neu) ajouterVis(m.tile, m.to, m.fromRow);
    S.phase = "chute";
  }
  function fin_de_serie() {
    S.phase = "repos"; S.idleT = 0; S.cascade = 0;
    if (!aDesCoups(P)) {
      melanger(P); S.melanges++;
      P.cells.forEach((t, i) => { const v = vis.get(t.id); if (v) { v.t = t.t; v.tx = i % COLS; v.ty = (i / COLS) | 0; v.flash = 1; } });
      fx.melange(W / 2, by + cell * ROWS * 0.5);
      fx.pop("On mélange !", W / 2, by + cell * ROWS * 0.5, { big: true, col: "#fff", key: "info" });
    }
    if (S.mode === "m3-decouverte") { if (S.reconnus.length >= LOT_DECOUVERTE.length && S.etat === "jeu") { S.etat = "fini"; S.etatTimer = 1.6; } }
    else if (S.progres >= S.cfg.but && S.etat === "jeu") niveauReussi();
    else if (S.coups <= 0 && S.etat === "jeu") { S.etat = "fini"; S.echec = true; S.etatTimer = 1.4; fx.echec(W / 2, by); }
    hud();
  }
  function niveauReussi() {
    const e = etoilesPour(S.coups); S.etoilesTotal += e;
    cb.vagueFinie && cb.vagueFinie({ vague: S.niveau, etoiles: e, coupes: S.progres, requis: S.cfg.but, detail: `${S.coups} coup(s) restant(s)` });
    fx.transition("fin-vague"); fx.niveau(e, W / 2, by + cell * ROWS * 0.5); sons.fin();
    S.etat = "entre"; S.etatTimer = 2.4; cb.sauver && cb.sauver(serialiser());
  }
  async function lancerNiveau(n) {
    S.niveau = n; S.cfg = niveauConfig(n); S.coups = S.cfg.coups; S.progres = 0;
    await banque.lot(S.cfg.fruits);
    if (S.destroyed) return;
    if (n < NB_NIVEAUX) banque.lot(niveauConfig(n + 1).fruits).catch(() => {});
    nouveauPlateau(); S.etat = "jeu";
    const nouveau = S.cfg.fruits.find(id => !opts.decouverts.includes(id) && !S.reconnus.includes(id));
    cb.vague && cb.vague({ vague: n, cible: S.cfg.cible, nouveau, verbe: "Aligne" });
    fx.transition("vague"); sons.vague(); cb.sauver && cb.sauver(serialiser());
    hud();
  }
  function hud() {
    if (!cb.hud) return;
    if (defi) cb.hud({ score: S.score, cible: S.cfg.cible, mode, vague: S.niveau, nbVagues: NB_NIVEAUX, progres: `${Math.min(S.progres, S.cfg.but)}/${S.cfg.but}`,
      libelle: `Niveau ${S.niveau}/${NB_NIVEAUX} · ${S.coups} coup${S.coups > 1 ? "s" : ""} · Aligne : ${banque.fruit(S.cfg.cible).nom}`, etat: S.etat });
    else { const inconnu = LOT_DECOUVERTE.find(id => !S.reconnus.includes(id)) || null;
      cb.hud({ score: S.score, cible: inconnu, mode, vague: 1, nbVagues: 1, progres: `${S.reconnus.length}/${LOT_DECOUVERTE.length}`,
        libelle: inconnu ? "Découvre : " + banque.fruit(inconnu).nom : "Tous les fruits sont découverts", etat: S.etat }); }
  }

  // ---- mise à jour ------------------------------------------------------------------------
  function maj(dt) {
    fx.update(dt);
    let mouvement = false;
    for (const v of vis.values()) {
      if (v.mort) { v.sc -= dt * 5.5; v.al = Math.max(0, v.sc); if (v.sc <= 0) vis.delete(v.id); else mouvement = true; continue; }
      const dx = v.tx - v.x, dy = v.ty - v.y, d = Math.hypot(dx, dy);
      if (d > 0.004) { const vit = Math.max(VIT, d * 11) * dt, k = Math.min(1, vit / d); v.x += dx * k; v.y += dy * k; mouvement = true; } else { v.x = v.tx; v.y = v.ty; }
      if (v.flash > 0) v.flash = Math.max(0, v.flash - dt * 3);
    }
    if (S.phase === "echange" && !mouvement) etape();
    else if (S.phase === "refus" && !mouvement) {
      const r = S.refus; if (!r.retour) { r.retour = true; const va = vis.get(r.ta.id), vb = vis.get(r.tb.id); va.tx = r.a % COLS; va.ty = (r.a / COLS) | 0; vb.tx = r.b % COLS; vb.ty = (r.b / COLS) | 0; } else { S.phase = "repos"; S.refus = null; }
    }
    else if (S.phase === "casse" && !mouvement) remplir();
    else if (S.phase === "chute" && !mouvement) { if (S.cascade === 0 && !S.suite) { S.phase = "repos"; hud(); } else etape(); }
    if (S.phase === "repos" && S.etat === "jeu") { S.idleT += dt; if (S.idleT > 6 && !S.indice) S.indice = trouverIndice(); }
    if (S.etat === "entre") { S.etatTimer -= dt; if (S.etatTimer <= 0) { if (S.niveau >= NB_NIVEAUX) terminer(); else { S.etat = "chargement"; lancerNiveau(S.niveau + 1); } } }
    else if (S.etat === "fini") { S.etatTimer -= dt; if (S.etatTimer <= 0) terminer(); }
  }
  function trouverIndice() {
    for (let i = 0; i < P.cells.length; i++) for (const j of [i + 1, i + COLS]) if (j < P.cells.length && !(j === i + 1 && i % COLS === COLS - 1) && echangeValide(P, i, j)) return [i, j];
    return null;
  }

  // ---- dessin -----------------------------------------------------------------------------
  function arrondi(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function dessinerTuile(v, now) {
    const px = bx + (v.x + 0.5) * cell, py = by + (v.y + 0.5) * cell;
    const pulse = S.indice && (S.indice[0] === (v.ty * COLS + v.tx) || S.indice[1] === (v.ty * COLS + v.tx)) ? 1 + 0.08 * Math.sin(now / 160) : 1;
    const sel = S.sel === v.ty * COLS + v.tx;
    const k = v.sc * pulse * (sel ? 1.08 : 1) * (1 + v.flash * 0.25);
    const R = cell * 0.46;
    ctx.save(); ctx.globalAlpha = v.al; ctx.translate(px, py); ctx.scale(k, k);
    if (v.s === SPECIAL.PRISME) {                       // prisme : orbe nacrée aux arcs colorés
      const g = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
      g.addColorStop(0, "#ffffff"); g.addColorStop(0.7, "#cfe9ff"); g.addColorStop(1, "#9ad0ff");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 0.92, 0, 6.283); ctx.fill();
      const cols = ["#e8284a", "#ffb02e", "#6fcf4a", "#3aa0ff", "#a45bd6"];
      ctx.lineWidth = R * 0.14; ctx.lineCap = "round";
      for (let i = 0; i < 5; i++) { ctx.strokeStyle = cols[i]; ctx.beginPath(); ctx.arc(0, 0, R * 0.7, now / 700 + i * 1.2566, now / 700 + i * 1.2566 + 0.9); ctx.stroke(); }
    } else {
      const id = nomFruit(v.t), img = id && banque.entier(id);
      if (img) { const e = banque.fruit(id), f = Math.min(2 * R / img.width, 2 * R / img.height) * Math.min(1.1, (e.echelle || 0.78) / 0.78 * 0.95 + 0.1); ctx.drawImage(img, -img.width * f / 2, -img.height * f / 2, img.width * f, img.height * f); }
      else { ctx.fillStyle = id ? couleurDe(id) : "#ccc"; ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, 6.283); ctx.fill(); }
      if (v.s) {
        ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.fillStyle = "#fff"; ctx.lineWidth = Math.max(2, cell * 0.06);
        ctx.shadowColor = "rgba(255,230,120,0.9)"; ctx.shadowBlur = cell * 0.25 * (0.6 + 0.4 * Math.sin(now / 240));
        ctx.beginPath(); ctx.arc(0, 0, R * 0.98, 0, 6.283); ctx.stroke(); ctx.shadowBlur = 0;
        if (v.s === SPECIAL.RAYON_H || v.s === SPECIAL.RAYON_V) {
          ctx.rotate(v.s === SPECIAL.RAYON_V ? Math.PI / 2 : 0);
          for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sgn * R * 0.98, 0); ctx.lineTo(sgn * R * 0.62, -R * 0.26); ctx.lineTo(sgn * R * 0.62, R * 0.26); ctx.closePath(); ctx.fill(); }
        } else if (v.s === SPECIAL.BOMBE) {
          for (let i = 0; i < 8; i++) { const a = i * 0.7854 + now / 900; ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98, R * 0.1, 0, 6.283); ctx.fill(); }
        }
      }
    }
    if (sel) { ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(2, cell * 0.06); ctx.beginPath(); ctx.arc(0, 0, R * 1.05, 0, 6.283); ctx.stroke(); }
    ctx.restore();
  }
  function draw() {
    const now = performance.now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "rgba(45,25,12,0.34)"; arrondi(ctx, bx - cell * 0.12, by - cell * 0.12, cell * COLS + cell * 0.24, cell * ROWS + cell * 0.24, cell * 0.28); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if ((r + c) & 1) { arrondi(ctx, bx + c * cell + 2, by + r * cell + 2, cell - 4, cell - 4, cell * 0.18); ctx.fill(); }
    ctx.save(); ctx.beginPath(); ctx.rect(bx - cell * 0.1, by - cell * 0.1, cell * COLS + cell * 0.2, cell * ROWS + cell * 0.2); ctx.clip();
    for (const v of vis.values()) if (!v.mort) dessinerTuile(v, now);
    for (const v of vis.values()) if (v.mort) dessinerTuile(v, now);
    if (S.saisi || S.curseur >= 0 && S.kbActif) { const p = centre(S.curseur); ctx.strokeStyle = S.saisi ? "#ffe27a" : "#fff"; ctx.lineWidth = 3; arrondi(ctx, p.x - cell / 2 + 3, p.y - cell / 2 + 3, cell - 6, cell - 6, cell * 0.2); ctx.stroke(); }
    ctx.restore();
    fx.draw(ctx);
  }
  function frame(ts) {
    if (S.destroyed) return;
    S.raf = requestAnimationFrame(frame);
    if (S.paused) return;
    const mf = minFrame();
    if (mf && ts - S.lastDraw < mf) return;
    const dtMs = S.last ? ts - S.last : 16.7;
    S.last = ts; S.lastDraw = ts;
    if (dtMs > 100) return;
    S.frames.push(dtMs); if (S.frames.length > 900) S.frames.shift();
    if (dtMs > (mf ? 45 : 25)) S.longues++;
    maj(Math.min(dtMs, 50) / 1000);
    draw();
  }

  // ---- entrées : Pointer Events (glisser pour échanger, ou toucher deux cases voisines) ------
  function pt(e) { rect = canvas.getBoundingClientRect(); return { x: (e.clientX - rect.left) * (W / rect.width), y: (e.clientY - rect.top) * (H / rect.height) }; }
  function down(e) {
    if (S.paused || S.glisse) return;
    const p = pt(e), i = caseDe(p.x, p.y); if (i < 0) return;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    sons.debloquer(); S.kbActif = false;
    S.glisse = { id: e.pointerId, i, x0: p.x, y0: p.y, fait: false };
    e.preventDefault();
  }
  function move(e) {
    const g = S.glisse; if (!g || g.id !== e.pointerId || g.fait || S.paused) return;
    const evts = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (evts.length ? evts : [e])) {
      const p = pt(ev), dx = p.x - g.x0, dy = p.y - g.y0;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < cell * 0.32) continue;
      const c = g.i % COLS, r = (g.i / COLS) | 0;
      const dc = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0, dr = dc ? 0 : Math.sign(dy);
      const nc = c + dc, nr = r + dr;
      g.fait = true;
      if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS) tenter(g.i, nr * COLS + nc);
      break;
    }
  }
  function fin(e) {
    const g = S.glisse; if (!g || g.id !== e.pointerId) return;
    S.glisse = null; try { canvas.releasePointerCapture(e.pointerId); } catch {}
    if (e.type === "pointercancel" || e.type === "lostpointercapture" || g.fait || S.paused) return;
    // simple toucher : sélectionne, puis un second toucher sur une case voisine échange
    const p = pt(e), i = caseDe(p.x, p.y); if (i < 0) { S.sel = -1; return; }
    if (S.sel >= 0 && adjacents(P, S.sel, i)) tenter(S.sel, i);
    else S.sel = S.sel === i ? -1 : i;
  }
  on(canvas, "pointerdown", down); on(canvas, "pointermove", move);
  on(canvas, "pointerup", fin); on(canvas, "pointercancel", fin); on(canvas, "lostpointercapture", fin);
  on(canvas, "contextmenu", e => e.preventDefault());

  function clavier(e) {
    const k = e.key;
    if (k === "p" || k === "P" || k === "Escape") { if (!S.paused) { pause(); cb.pause && cb.pause("manuel"); e.preventDefault(); } return; }
    if (S.paused || (e.target && e.target.closest && e.target.closest("button,[role=dialog]"))) return;
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (dir) {
      e.preventDefault(); S.kbActif = true;
      const c = S.curseur % COLS, r = (S.curseur / COLS) | 0, nc = c + dir[0], nr = r + dir[1];
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) return;
      const n = nr * COLS + nc;
      if (S.saisi) { S.saisi = false; tenter(S.curseur, n); S.curseur = n; } else S.curseur = n;
    } else if (k === " " || k === "Enter") { e.preventDefault(); S.kbActif = true; sons.debloquer(); S.saisi = !S.saisi; }
  }
  on(document, "keydown", clavier);
  on(document, "visibilitychange", () => { if (document.hidden && !S.paused) { pause(); cb.pause && cb.pause("arriere-plan"); } if (document.hidden) cb.sauver && cb.sauver(serialiser()); });
  on(globalThis, "pagehide", () => cb.sauver && cb.sauver(serialiser()));
  on(globalThis, "resize", () => mesurer());
  on(globalThis, "orientationchange", () => setTimeout(mesurer, 120));
  let ro = null;
  if (globalThis.ResizeObserver) { ro = new ResizeObserver(() => mesurer()); ro.observe(root); }

  // ---- cycle de vie -----------------------------------------------------------------------
  function resultats() { return { mode: S.mode, score: S.score, vague: S.niveau, etoiles: S.etoilesTotal, etoilesMax: NB_NIVEAUX * 3, reconnus: [...S.reconnus], coupes: S.alignements, comboMax: S.comboMax, echec: !!S.echec, niveau: S.niveau }; }
  function serialiser() { return S.etat === "termine" ? null : { mode: S.mode, vague: S.niveau, score: S.score, reconnus: [...S.reconnus], etoilesTotal: S.etoilesTotal, t: Date.now() }; }
  function terminer() { if (S.etat === "termine") return; S.etat = "termine"; pause(true); cb.fin && cb.fin(resultats()); }
  function pause(silencieux) { S.paused = true; fx.pause(); S.glisse = null; if (!silencieux) cb.sauver && cb.sauver(serialiser()); }
  function reprendre() { if (S.destroyed || S.etat === "termine") return; S.paused = false; S.last = 0; fx.reprise(); mesurer(); }
  async function demarrer() {
    mesurer(); cb.chargement && cb.chargement(0);
    S.score = opts.score || 0; S.etoilesTotal = opts.etoilesTotal || 0; S.reconnus = [...(opts.reconnus || [])];
    const n = defi ? (opts.vague || 1) : 1;
    S.cfg = defi ? niveauConfig(n) : { niveau: 1, fruits: LOT_DECOUVERTE, cible: LOT_DECOUVERTE[0], but: 0, coups: 0 };
    await banque.lot(S.cfg.fruits, p => cb.chargement && cb.chargement(p));
    if (S.destroyed) return;
    cb.chargement && cb.chargement(1);
    if (defi) await lancerNiveau(n); else { S.niveau = 1; nouveauPlateau(); S.etat = "jeu"; hud(); fx.transition("vague"); sons.vague(); }
    if (S.destroyed) return;
    S.paused = false; S.last = 0; S.raf = requestAnimationFrame(frame);
  }
  function destroy() {
    if (S.destroyed) return;
    S.destroyed = true; S.paused = true; cancelAnimationFrame(S.raf);
    for (const o of off.splice(0)) o();
    if (ro) ro.disconnect();
    for (const t of timers) clearTimeout(t);
    timers.clear(); vis.clear(); fx.dispose(); canvas.remove();
  }
  function stats() {
    const a = S.frames.slice().sort((x, y) => x - y), n = a.length, moy = n ? a.reduce((s, v) => s + v, 0) / n : 0;
    return { images: n, ms_moyen: +moy.toFixed(2), fps_moyen: moy ? +(1000 / moy).toFixed(1) : 0, ms_p95: n ? +a[Math.floor(n * 0.95)].toFixed(2) : 0, ms_max: n ? +a[n - 1].toFixed(2) : 0,
      images_longues: S.longues, particules: fx.stats(), ecouteurs: listeners, moteur: fx.engine, manquants: banque.manquants.slice(), qualite: effets(), dpr, taille: [W, H] };
  }
  return {
    demarrer, pause, reprendre, destroy, mesurer, stats, resultats, serialiser,
    get paused() { return S.paused; }, get destroyed() { return S.destroyed; },
    setEffets() { fx.setQuality(effets()); mesurer(); },
    _debug: { S, fx, terminer, canvas, tenter, trouverIndice, centre, caseDe, get P() { return P; }, get vis() { return vis; }, get layout() { return { bx, by, cell, W, H }; }, get hudBottom() { return hudBottom; }, resetFrames() { S.frames.length = 0; S.longues = 0; fx.resetPeak(); } },
  };
}
