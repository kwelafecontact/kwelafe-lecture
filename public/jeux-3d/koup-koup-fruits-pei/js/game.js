// Scène de jeu : une instance = une partie. destroy() retire tout (écouteurs, animations, pools).
import {
  FRUIT_ORDER, makeRng, segmentHitsCircle, clientToCanvas, worldFor, launchParams,
  waveConfig, planWave, starsFor, Swipe, comboBonus, cutPoints, NB_VAGUES,
} from "./core.js";
import { createFx, QUALITES } from "./fx-adapter.js";

const LOT_DECOUVERTE = FRUIT_ORDER.slice(0, 8);
const RECONNUS_POUR_FINIR = 10;

export function creerScene(opts) {
  const { root, banque, sons, mode, cb } = opts;
  const rng = makeRng(opts.seed ?? (Date.now() & 0xffffffff));
  const S = {
    mode, destroyed: false, paused: true, running: false, raf: 0, last: 0, lastDraw: 0,
    score: 0, coupes: 0, comboMax: 0, reconnus: [], vague: 0, etoiles: 0, etoilesTotal: 0,
    cfg: null, plan: [], planIdx: 0, spawnTimer: 0, etat: "attente", etatTimer: 0,
    cible: null, cibleCoupes: 0, cibleTirees: 0, sansCible: 0,
    frames: [], longues: 0,
  };
  const off = [];                     // fonctions de retrait des écouteurs
  const timers = new Set();
  let listeners = 0;
  function on(target, type, fn, o) { target.addEventListener(type, fn, o); listeners++; off.push(() => { target.removeEventListener(type, fn, o); listeners--; }); }

  // ---- canvas -----------------------------------------------------------------------------
  const canvas = document.createElement("canvas");
  canvas.className = "kfp-canvas"; canvas.setAttribute("aria-label", "Zone de jeu : glisse le doigt sur les fruits"); canvas.setAttribute("role", "img");
  root.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const probe = document.createElement("div");
  probe.className = "kfp-probe"; root.appendChild(probe);

  let W = 360, H = 640, dpr = 1, rect = canvas.getBoundingClientRect(), world = worldFor(W, H);
  let hudBottom = 120, insets = { l: 0, r: 0 };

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
    const nW = Math.max(240, Math.round(rr.width)), nH = Math.max(320, Math.round(rr.height));
    const pr = Math.min(globalThis.devicePixelRatio || 1, effets() === "complet" ? 2 : 1.5);
    const sx = nW / W, sy = nH / H;
    const changed = nW !== W || nH !== H;
    W = nW; H = nH; dpr = pr;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    rect = canvas.getBoundingClientRect();
    world = worldFor(W, H); fx.setWorld(world);
    const cs = getComputedStyle(probe);
    insets = { l: parseFloat(cs.paddingLeft) || 0, r: parseFloat(cs.paddingRight) || 0 };
    const hud = opts.hudEl;
    hudBottom = hud ? Math.max(60, hud.getBoundingClientRect().bottom - rr.top + 8) : 120;
    if (changed && S.fruits) {                   // les objets en vol suivent le nouvel écran
      for (const f of S.fruits) if (f.on) { f.x *= sx; f.y *= sy; f.vx *= sx; f.vy *= sy; f.ax *= sx; calibrer(f); }
      for (const h of S.halves) if (h.on) { h.x *= sx; h.y *= sy; h.vx *= sx; h.vy *= sy; h.w *= Math.min(sx, sy); h.h *= Math.min(sx, sy); }
      for (const p of fx.pool) if (p.on) { p.x *= sx; p.y *= sy; p.vx *= sx; p.vy *= sy; }
      fx.trails.clear(); pointers.clear();
    }
    if (kbX == null || changed) kbX = W / 2;
    if (!S.paused) draw();
  }

  // ---- pools ------------------------------------------------------------------------------
  S.fruits = Array.from({ length: 24 }, () => ({ on: false, id: "", serial: 0, x: 0, y: 0, vx: 0, vy: 0, ax: 0, rot: 0, vr: 0, size: 0, r: 0, estCible: false }));
  S.halves = Array.from({ length: 48 }, () => ({ on: false, img: null, mode: "miroir", flip: 1, side: 1, clipAng: 0, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, w: 0, h: 0, life: 0, col: "#fff" }));
  let serial = 0;

  function calibrer(f) {
    const e = banque.fruit(f.id), k = Math.max(0.82, Math.min(1.15, e.echelle / 0.78));
    f.size = world.base * k;
    f.r = f.size * e.hit_rel + world.base * 0.07;      // marge de tolérance au doigt
  }

  function lancer(id, spec = {}) {
    const f = S.fruits.find(o => !o.on); if (!f) return null;
    f.id = id; calibrer(f);
    const lp = launchParams(rng, world, {
      hudBottom, margin: Math.max(insets.l, insets.r, 6), r: f.size / 2,
      apexFrac: spec.apexFrac ?? 0.62, curve: spec.curve ?? 0, xApex: spec.xApex ?? null, xFrom: spec.xFrom ?? 0, xTo: spec.xTo ?? 1,
    });
    Object.assign(f, { on: true, serial: ++serial, x: lp.x, y: lp.y, vx: lp.vx, vy: lp.vy, ax: lp.ax,
      rot: rng() * 6.28, vr: (rng() - 0.5) * (reduit() ? 1.5 : 5), estCible: id === S.cible });
    if (f.estCible) S.cibleTirees++;
    return f;
  }

  // ---- coupe ------------------------------------------------------------------------------
  function demiImage(id) {
    const e = banque.fruit(id), c = e.coupe;
    const src = [].concat(...Object.values(e.roles)).find(x => x.id === c.source);
    return { mode: c.mode, img: src && src.__img || null };
  }
  function couper(f, angle, swipe, tMs) {
    f.on = false;
    S.coupes++;
    const bonus = cutPoints(1, f.estCible), n = swipe.count;
    const inc = comboBonus(n) - comboBonus(n - 1);
    S.score += bonus + inc;
    if (n > S.comboMax) S.comboMax = n;
    const e = banque.fruit(f.id);
    // moitiés
    const nx = -Math.sin(angle), ny = Math.cos(angle), sep = world.unit * (reduit() ? 0.18 : 0.34);
    let { mode: m, img } = demiImage(f.id);
    if (m === "miroir" && !img) { m = "clip"; img = banque.entier(f.id); }
    const full = banque.entier(f.id);
    for (let side = -1; side <= 1; side += 2) {
      const h = S.halves.find(o => !o.on); if (!h) break;
      const base = m === "clip" ? (img || full) : img;
      const r = base ? base.naturalWidth / base.naturalHeight : 1;
      Object.assign(h, { on: true, img: base, mode: base ? m : "cercle", side, flip: side, clipAng: angle - f.rot,
        x: f.x, y: f.y, vx: f.vx + nx * side * sep, vy: f.vy + ny * side * sep - world.unit * 0.1,
        rot: f.rot, vr: f.vr + side * (reduit() ? 0.6 : 3), w: r >= 1 ? f.size : f.size * r, h: r >= 1 ? f.size / r : f.size,
        life: 0, col: e.couleur });
      if (m === "miroir") { h.w *= 0.94; h.h *= 0.94; }
    }
    fx.cut({ x: f.x, y: f.y, vx: f.vx, vy: f.vy, angle, size: f.size, col: e.couleur, imgs: {
      pulpe: banque.role(f.id, "pulpe"), graine: banque.role(f.id, "graine"), ecorce: banque.role(f.id, "ecorce"), goutte: banque.role(f.id, "goutte") } });
    fx.pop("+" + (bonus), f.x, f.y - f.size * 0.4, { col: f.estCible ? "#ffe27a" : "#fff" });
    sons.coupe(Math.min(n - 1, 4));
    if (n >= 2) { fx.combo(n, f.x, f.y); fx.pop("Combo ×" + n, f.x, f.y - f.size * 0.85, { big: true, col: "#ffb347", key: "combo" }); sons.combo(n); }
    if (f.estCible) { S.cibleCoupes++; sons.bien(); reconnu(f.id); }
    hud();
  }

  function reconnu(id) {
    if (!S.reconnus.includes(id)) S.reconnus.push(id);
    cb.reconnu && cb.reconnu(id);
    if (S.mode === "decouverte") {
      S.score += 0;
      if (S.reconnus.length >= RECONNUS_POUR_FINIR && S.etat !== "fini") { S.etat = "fini"; S.etatTimer = 1.6; }
      else { choisirCible(id); }
    }
  }

  function traiterSegment(pid, ax, ay, bx, by, tMs) {
    const sw = swipes.get(pid); if (!sw) return;
    for (const f of S.fruits) {
      if (!f.on) continue;
      if (segmentHitsCircle(ax, ay, bx, by, f.x, f.y, f.r)) {
        if (!sw.add(f.serial, tMs)) continue;
        const ang = (ax === bx && ay === by) ? -Math.PI / 4 + rng() * 0.5 : Math.atan2(by - ay, bx - ax);
        couper(f, ang, sw, tMs);
      }
    }
  }

  // ---- entrées ----------------------------------------------------------------------------
  const pointers = new Map(), swipes = new Map();
  function pt(e) { rect = canvas.getBoundingClientRect(); return clientToCanvas(e.clientX, e.clientY, rect, W, H); }
  function down(e) {
    if (S.paused || pointers.size >= 10) return;
    sons.debloquer();
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    const p = pt(e), t = performance.now();
    pointers.set(e.pointerId, p); swipes.set(e.pointerId, new Swipe());
    fx.trail(e.pointerId, p.x, p.y);
    traiterSegment(e.pointerId, p.x, p.y, p.x, p.y, t);
    kbActif = false;
    e.preventDefault();
  }
  function move(e) {
    const last = pointers.get(e.pointerId); if (!last || S.paused) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    const list = evs && evs.length ? evs : [e];
    for (const ev of list) {
      const p = pt(ev), t = performance.now();
      traiterSegment(e.pointerId, last.x, last.y, p.x, p.y, t);
      fx.trail(e.pointerId, p.x, p.y);
      last.x = p.x; last.y = p.y;
    }
    e.preventDefault();
  }
  function fin(e) {
    if (e.type === "pointercancel") fx.clearTrail(e.pointerId);
    pointers.delete(e.pointerId); swipes.delete(e.pointerId);
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
  }
  on(canvas, "pointerdown", down); on(canvas, "pointermove", move);
  on(canvas, "pointerup", fin); on(canvas, "pointercancel", fin); on(canvas, "lostpointercapture", fin);
  on(canvas, "contextmenu", e => e.preventDefault());

  // clavier : ← → déplacent la lame, Espace/Entrée tranche de haut en bas, P/Échap met en pause
  let kbX = W / 2, kbActif = false;
  function clavier(e) {
    if (S.destroyed) return;
    const k = e.key;
    if (k === "p" || k === "P" || k === "Escape") { if (!S.paused) { pause(); cb.pause && cb.pause("manuel"); e.preventDefault(); } return; }
    if (S.paused || (e.target && e.target.closest && e.target.closest("button,[role=dialog]"))) return;
    if (k === "ArrowLeft" || k === "ArrowRight") { kbActif = true; kbX = Math.max(10, Math.min(W - 10, kbX + (k === "ArrowLeft" ? -1 : 1) * W * 0.06)); e.preventDefault(); }
    else if (k === " " || k === "Enter") {
      kbActif = true; e.preventDefault(); sons.debloquer();
      swipes.set("kb", new Swipe(600));
      const t0 = performance.now(); let prev = { x: kbX, y: hudBottom };
      for (let i = 1; i <= 10; i++) {
        const q = { x: kbX, y: hudBottom + (H - hudBottom) * (i / 10) };
        traiterSegment("kb", prev.x, prev.y, q.x, q.y, t0 + i * 10); fx.trail("kb", q.x, q.y); prev = q;
      }
      swipes.delete("kb");
    }
  }
  on(document, "keydown", clavier);

  // visibilité : pause automatique quand l'onglet est masqué ; sauvegarde à la fermeture
  on(document, "visibilitychange", () => { if (document.hidden && !S.paused) { pause(); cb.pause && cb.pause("arriere-plan"); } if (document.hidden) cb.sauver && cb.sauver(serialiser()); });
  on(globalThis, "pagehide", () => cb.sauver && cb.sauver(serialiser()));
  on(globalThis, "resize", () => mesurer());
  on(globalThis, "orientationchange", () => setTimeout(mesurer, 120));
  let ro = null;
  if (globalThis.ResizeObserver) { ro = new ResizeObserver(() => mesurer()); ro.observe(root); }

  // ---- objectifs --------------------------------------------------------------------------
  function lotCourant() { return S.mode === "decouverte" ? LOT_DECOUVERTE : S.cfg.fruits; }
  function choisirCible(precedent) {
    const lot = LOT_DECOUVERTE.filter(x => x !== precedent);
    const nouveaux = lot.filter(x => !opts.decouverts.includes(x) && !S.reconnus.includes(x));
    const src = nouveaux.length ? nouveaux : lot;
    S.cible = src[Math.floor(rng() * src.length)]; S.sansCible = 99; S.cibleCoupes = 0; S.cibleTirees = 0;
    hud();
  }
  function hud() { cb.hud && cb.hud({ score: S.score, cible: S.cible, mode: S.mode, vague: S.vague, nbVagues: NB_VAGUES,
    progres: S.mode === "decouverte" ? `${S.reconnus.length}/${RECONNUS_POUR_FINIR}` : `${S.cibleCoupes}/${S.cfg ? S.cfg.cibleMin : 0}`, etat: S.etat }); }

  function lancerVague(n) {
    S.vague = n; S.cfg = waveConfig(n);
    S.cible = S.cfg.fruits[Math.floor(rng() * Math.min(S.cfg.fruits.length, 5))];
    S.plan = planWave(rng, S.cfg, S.cible); S.planIdx = 0; S.cibleCoupes = 0; S.cibleTirees = 0;
    S.etat = "intro"; S.etatTimer = 1.9; S.spawnTimer = 0;
    fx.transition("vague"); sons.vague();
    cb.vague && cb.vague({ vague: n, cible: S.cible, total: NB_VAGUES, nouveau: n === 1 ? null : S.cfg.fruits.slice(-1)[0] });
    hud();
    // précharge discrètement la vague suivante
    if (n < NB_VAGUES) banque.lot(waveConfig(n + 1).fruits).catch(() => {});
    cb.sauver && cb.sauver(serialiser());
  }

  // ---- boucle -----------------------------------------------------------------------------
  function majSpawn(dt) {
    if (S.etat === "intro") { S.etatTimer -= dt; if (S.etatTimer <= 0) { S.etat = "tir"; S.spawnTimer = 0.2; hud(); } return; }
    if (S.etat === "entre") { S.etatTimer -= dt; if (S.etatTimer <= 0) { if (S.vague >= NB_VAGUES) terminer(); else lancerVague(S.vague + 1); } return; }
    if (S.etat === "fini") { S.etatTimer -= dt; if (S.etatTimer <= 0) terminer(); return; }
    S.spawnTimer -= dt;
    if (S.mode === "decouverte") {
      if (S.spawnTimer > 0) return;
      const n = rng() < 0.3 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        let id;
        if (S.sansCible >= 2 || rng() < 0.35) { id = S.cible; S.sansCible = 0; }
        else { id = LOT_DECOUVERTE[Math.floor(rng() * LOT_DECOUVERTE.length)]; S.sansCible++; if (id === S.cible) S.sansCible = 0; }
        lancer(id, { apexFrac: 0.58, curve: 0 });
      }
      S.spawnTimer = 1.5 + rng() * 0.8;
    } else {
      if (S.planIdx < S.plan.length) {
        if (S.spawnTimer > 0) return;
        const n = Math.min(S.plan.length - S.planIdx, 1 + Math.floor(rng() * S.cfg.groupeMax));
        const cx = 0.2 + rng() * 0.6;
        for (let i = 0; i < n; i++) {
          const xa = Math.max(0.05, Math.min(0.95, cx + (i - (n - 1) / 2) * 0.17));
          lancer(S.plan[S.planIdx++], { apexFrac: S.cfg.apexFrac, curve: S.cfg.courbe, xApex: n > 1 ? xa : null });
        }
        S.spawnTimer = S.cfg.intervalle * (0.85 + rng() * 0.3);
      } else if (!S.fruits.some(f => f.on)) {      // vague terminée : tous les fruits sont passés
        S.etoiles = starsFor(S.cibleCoupes, S.cfg.cibleMin); S.etoilesTotal += S.etoiles;
        S.etat = "entre"; S.etatTimer = 2.2; fx.transition("fin-vague"); sons.fin();
        cb.vagueFinie && cb.vagueFinie({ vague: S.vague, etoiles: S.etoiles, cible: S.cible, coupes: S.cibleCoupes, requis: S.cfg.cibleMin });
      }
    }
  }

  function maj(dt) {
    majSpawn(dt);
    const g = world.g, hb = H + world.base;
    for (const f of S.fruits) {
      if (!f.on) continue;
      f.vy += g * dt; f.vx += f.ax * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      if (f.y > hb && f.vy > 0) f.on = false;       // tombé sans être coupé : aucune pénalité
    }
    for (const h of S.halves) {
      if (!h.on) continue;
      h.life += dt; h.vy += g * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt;
      if (h.y > hb || h.life > 2.5) { h.on = false; h.img = null; }
    }
    fx.update(dt);
  }

  function dessinerCorps(f, size) {
    const img = banque.entier(f.id);
    if (img) {
      const r = img.naturalWidth / img.naturalHeight, w = r >= 1 ? size : size * r, h = r >= 1 ? size / r : size;
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else {                                    // repli : disque coloré si le fichier manque
      const e = banque.fruit(f.id);
      ctx.fillStyle = e.couleur; ctx.beginPath(); ctx.arc(0, 0, size * 0.42, 0, 6.283); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(-size * 0.12, -size * 0.14, size * 0.12, 0, 6.283); ctx.fill();
    }
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (const h of S.halves) {
      if (!h.on) continue;
      ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.rot);
      ctx.globalAlpha = h.life > 1.8 ? Math.max(0, (2.5 - h.life) / 0.7) : 1;
      if (h.mode === "miroir") { ctx.scale(h.flip, 1); ctx.drawImage(h.img, -h.w / 2, -h.h / 2, h.w, h.h); }
      else if (h.mode === "clip" && h.img) {
        const S2 = Math.max(h.w, h.h);
        ctx.rotate(h.clipAng); ctx.beginPath(); ctx.rect(-S2, h.side > 0 ? 0 : -S2, S2 * 2, S2); ctx.clip(); ctx.rotate(-h.clipAng);
        ctx.drawImage(h.img, -h.w / 2, -h.h / 2, h.w, h.h);
      } else {                                      // repli sans image : demi-disque
        const R = h.w * 0.42; ctx.rotate(h.clipAng); ctx.fillStyle = h.col; ctx.beginPath();
        ctx.arc(0, 0, R, h.side > 0 ? 0 : Math.PI, h.side > 0 ? Math.PI : 2 * Math.PI); ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (const f of S.fruits) {
      if (!f.on) continue;
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); dessinerCorps(f, f.size); ctx.restore();
    }
    fx.draw(ctx);
    if (kbActif && !S.paused) { ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.setLineDash([8, 8]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(kbX, hudBottom); ctx.lineTo(kbX, H); ctx.stroke(); ctx.setLineDash([]); }
  }

  function frame(ts) {
    if (S.destroyed) return;
    S.raf = requestAnimationFrame(frame);
    if (S.paused) return;
    const mf = minFrame();
    if (mf && ts - S.lastDraw < mf) return;
    const dtMs = S.last ? ts - S.last : 16.7;
    S.last = ts; S.lastDraw = ts;
    if (dtMs > 100) { return; }                       // reprise après blocage : on ignore ce pas
    S.frames.push(dtMs); if (S.frames.length > 900) S.frames.shift();
    if (dtMs > (mf ? 45 : 25)) S.longues++;
    maj(Math.min(dtMs, 50) / 1000);
    draw();
  }

  function terminer() {
    if (S.etat === "termine") return;
    S.etat = "termine"; pause(true);
    cb.fin && cb.fin(resultats());
  }
  function resultats() { return { mode: S.mode, score: S.score, vague: S.vague, etoiles: S.etoilesTotal, etoilesMax: NB_VAGUES * 3,
    reconnus: [...S.reconnus], coupes: S.coupes, comboMax: S.comboMax }; }
  function serialiser() { return S.etat === "termine" ? null : { mode: S.mode, vague: S.vague, score: S.score, reconnus: [...S.reconnus], etoilesTotal: S.etoilesTotal, t: Date.now() }; }

  function pause(silencieux) { S.paused = true; fx.pause(); pointers.clear(); swipes.clear(); fx.trails.clear(); if (!silencieux) cb.sauver && cb.sauver(serialiser()); }
  function reprendre() { if (S.destroyed || S.etat === "termine") return; S.paused = false; S.last = 0; fx.reprise(); mesurer(); }

  async function demarrer() {
    mesurer();
    const lot = S.mode === "decouverte" ? LOT_DECOUVERTE : waveConfig(opts.vague || 1).fruits;
    cb.chargement && cb.chargement(0);
    await banque.lot(lot, p => cb.chargement && cb.chargement(p));
    if (S.destroyed) return;
    cb.chargement && cb.chargement(1);
    S.score = opts.score || 0; S.etoilesTotal = opts.etoilesTotal || 0; S.reconnus = [...(opts.reconnus || [])];
    if (S.mode === "decouverte") { S.etat = "tir"; choisirCible(null); S.spawnTimer = 0.4; }
    else lancerVague(opts.vague || 1);
    S.paused = false; S.last = 0;
    S.raf = requestAnimationFrame(frame);
  }

  function destroy() {
    if (S.destroyed) return;
    S.destroyed = true; S.paused = true;
    cancelAnimationFrame(S.raf);
    for (const o of off.splice(0)) o();
    if (ro) ro.disconnect();
    for (const t of timers) clearTimeout(t);
    timers.clear(); pointers.clear(); swipes.clear();
    fx.dispose();
    S.fruits.length = 0; S.halves.length = 0; S.plan.length = 0;
    canvas.remove(); probe.remove();
  }

  function stats() {
    const a = S.frames.slice().sort((x, y) => x - y), n = a.length;
    const moy = n ? a.reduce((s, v) => s + v, 0) / n : 0;
    return { images: n, ms_moyen: +moy.toFixed(2), fps_moyen: moy ? +(1000 / moy).toFixed(1) : 0,
      ms_p95: n ? +a[Math.floor(n * 0.95)].toFixed(2) : 0, ms_max: n ? +a[n - 1].toFixed(2) : 0,
      images_longues: S.longues, particules: fx.stats(), ecouteurs: listeners, moteur: fx.engine,
      manquants: banque.manquants.slice(), qualite: effets(), dpr, taille: [W, H] };
  }

  const api = {
    demarrer, pause, reprendre, destroy, mesurer, stats, resultats, serialiser,
    get paused() { return S.paused; }, get destroyed() { return S.destroyed; },
    setEffets() { fx.setQuality(effets()); mesurer(); },
    // accès de test (utilisés par tests/e2e.mjs via ?debug=1)
    _debug: { S, fx, terminer, lancer, traiterSegment, swipes, pointers, canvas, get world() { return world; }, get hudBottom() { return hudBottom; }, resetFrames() { S.frames.length = 0; S.longues = 0; fx.resetPeak(); } },
  };
  return api;
}
