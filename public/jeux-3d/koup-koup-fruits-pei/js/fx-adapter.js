// Adaptateur entre le jeu et les moteurs d'effets.
//
// ÉTAT RÉEL : KwFX Next 6.0.0 « Lot Nivo » (kwelafe-fx-next.js, copié tel quel dans public/vendor/) est branché par FxNext.
// Le moteur n'est JAMAIS modifié. Seuls des symboles lus dans son code sont appelés :
//   KwFXNext.creer / .version / .nomVersion / .apiNiveau, nx.effet, nx.regler, nx.suspendre, nx.reprendre, nx.vider, nx.etat, nx.detruire,
//   effets « detruire:organique », « match3 », « cascade », « superCombo », signatures « KWFX_TROPICAL_FRUIT_BURST »,
//   « KWFX_ZARLOR_REVEAL », « KWFX_CREOLE_CELEBRATION ».
// Le moteur complet KwFX 5.8 « Fizyon » (kwelafe-fx.js) n'est pas chargé : il apporte sa propre boucle, son DOM et ses sons.
// Le trait du doigt, les demi-fruits et les popups restent dessinés par FxLocal (sprites du jeu).
// Si KwFXNext est absent ou incomplet, FxLocal fait tout seul : le jeu reste jouable.
//
// Interface : trail(id,x,y) endTrail(id) cut(info) combo(n,x,y) pop(texte,x,y,opts) transition(type)
//             update(dt) draw(ctx) stats() setQuality(q) pause() reprise() dispose()

export const MAPPING_KWFX = {
  trail: "FxLocal (dégradé canvas, hors KwFX)",
  impact: "nx.effet('detruire:organique', {x,y,couleur,materiau:'fruit',angle})",
  particules: "KwFXNext : pulpe, gouttes, graines (profil LOW/MEDIUM/HIGH selon l'appareil)",
  combo: "nx.effet('match3' | 'cascade' | 'superCombo')",
  transition: "nx.effet('KWFX_TROPICAL_FRUIT_BURST' | 'KWFX_ZARLOR_REVEAL' | 'KWFX_CREOLE_CELEBRATION')",
  ambiance: null, son: "nx.regler({son:false}) : sons doux du jeu seuls, sans voix", profilMobile: "qualiteMax MEDIUM sur mobile",
};

export function detectKwFX(g = globalThis) {
  const nx = g.KwFXNext || null, base = g.KwFX || g.KwelafeFX || null;
  if (!nx && !base) return { present: false, version: null, note: "KwFX absent : effets locaux utilisés" };
  return { present: !!nx, version: nx ? `${nx.version} « ${nx.nomVersion} »` : null, moteurComplet: base ? (base.version || "inconnue") : null,
    note: nx ? "KwFX Next branché (FxNext)" : "KwFX complet détecté mais non branché" };
}

/** Charge kwelafe-fx-next.js (script classique, global KwFXNext). Résout toujours : en cas d'échec, le jeu reste en FxLocal. */
export function chargerKwFXNext(base = "") {
  if (globalThis.KwFXNext) return Promise.resolve(true);
  return new Promise(res => {
    const s = document.createElement("script"); s.src = base + "vendor/kwelafe-fx-next.js"; s.async = true;
    s.onload = () => res(!!globalThis.KwFXNext); s.onerror = () => { s.remove(); res(false); };
    document.head.appendChild(s);
  });
}

export const etatMoteur = { texte: "" };
export const QUALITES = {
  complet: { maxP: 200, trailMs: 170, glow: true, ring: true, motes: 14, gouttes: 4, pulpe: 2, graine: 3, ecorce: 2, fps: 60 },
  leger:   { maxP: 80,  trailMs: 140, glow: false, ring: false, motes: 0, gouttes: 2, pulpe: 1, graine: 2, ecorce: 1, fps: 30 },
  reduit:  { maxP: 24,  trailMs: 90,  glow: false, ring: false, motes: 0, gouttes: 2, pulpe: 1, graine: 1, ecorce: 1, fps: 60 },
};

const GRAVITE = 1.3; // multiple de H par s² pour les fragments

class FxLocal {
  constructor({ quality = "complet", world }) {
    this.world = world;
    this.q = QUALITES[quality] || QUALITES.complet;
    this.qName = quality;
    this.pool = [];                // pool prérempli : aucun objet créé pendant le jeu
    for (let i = 0; i < 220; i++) this.pool.push({ on: false, kind: 0, img: null, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, s: 1, life: 0, max: 1, col: "#fff", gv: 1 });
    this.pops = [];
    for (let i = 0; i < 12; i++) this.pops.push({ on: false, t: "", x: 0, y: 0, life: 0, big: false, col: "#fff" });
    this.trails = new Map();
    this.blobs = new Map();        // sprites de gouttelette colorée prérendus
    this.motes = [];
    this.peak = 0; this.active = 0; this.totalSpawned = 0;
    this.pulse = { on: false, life: 0 };
    this._initMotes();
  }
  setWorld(w) { this.world = w; }
  setQuality(name) { this.q = QUALITES[name] || QUALITES.complet; this.qName = name; this._initMotes(); }
  _initMotes() {
    this.motes.length = 0;
    for (let i = 0; i < this.q.motes; i++) this.motes.push({ x: Math.random(), y: Math.random(), s: 0.4 + Math.random() * 0.8, v: 0.01 + Math.random() * 0.03, p: Math.random() * 6 });
  }
  _blob(col) {
    let c = this.blobs.get(col);
    if (c) return c;
    c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, col); gr.addColorStop(0.55, col + "aa"); gr.addColorStop(1, col + "00");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.blobs.set(col, c); return c;
  }
  _take() {
    const p = this.pool;
    const cap = Math.min(this.q.maxP, p.length);
    let n = 0;
    for (let i = 0; i < p.length; i++) {
      if (p[i].on) { n++; continue; }
      if (n >= cap) return null;   // densité adaptée : on refuse au-delà du plafond
      return p[i];
    }
    return null;
  }
  trail(id, x, y) {
    let t = this.trails.get(id);
    if (!t) { t = []; this.trails.set(id, t); }
    t.push(x, y, performance.now());
    if (t.length > 3 * 24) t.splice(0, 3);   // 24 points maximum par doigt
  }
  endTrail(id) { /* le dégradé s'efface seul ; la clé est supprimée quand la queue est vide */ }
  clearTrail(id) { this.trails.delete(id); }
  cut(info) {
    const { x, y, angle, col, imgs, size } = info;
    const nx = -Math.sin(angle), ny = Math.cos(angle);    // normale à la coupe
    const q = this.q;
    const emit = (list, n, sizeK, kind) => {
      if (!list || !list.length) return;
      for (let i = 0; i < n; i++) {
        const p = this._take(); if (!p) return;
        const side = i % 2 ? 1 : -1, sp = this.world.unit * (0.5 + Math.random() * 0.8);
        p.on = true; p.kind = kind; p.img = list[i % list.length];
        p.x = x + (Math.random() - 0.5) * size * 0.3; p.y = y + (Math.random() - 0.5) * size * 0.3;
        p.vx = nx * side * sp * (0.6 + Math.random() * 0.6) + (Math.random() - 0.5) * sp * 0.4 + (info.vx || 0) * 0.3;
        p.vy = ny * side * sp * 0.6 - sp * 0.35 + (info.vy || 0) * 0.3;
        p.rot = Math.random() * 6.28; p.vr = (Math.random() - 0.5) * 12;
        p.s = size * sizeK * (0.8 + Math.random() * 0.4);
        p.life = 0; p.max = 0.8 + Math.random() * 0.6; p.col = col; p.gv = kind === 3 ? 0.8 : 1;
        this.totalSpawned++;
      }
    };
    emit(imgs.pulpe, q.pulpe, 0.42, 1);
    emit(imgs.graine, q.graine, 0.22, 2);
    emit(imgs.ecorce, q.ecorce, 0.4, 1);
    emit(imgs.goutte, q.gouttes, 0.24, 3);
    const b = this._take();
    if (b) { b.on = true; b.kind = 4; b.img = this._blob(col); b.x = x; b.y = y; b.vx = b.vy = 0; b.rot = 0; b.vr = 0; b.s = size * 0.6; b.life = 0; b.max = 0.38; b.col = col; }
    if (q.ring) { const r = this._take(); if (r) { r.on = true; r.kind = 5; r.img = null; r.x = x; r.y = y; r.vx = r.vy = 0; r.s = size * 0.4; r.life = 0; r.max = 0.32; r.col = col; } }
  }
  pop(text, x, y, opts = {}) {
    if (opts.key) for (const p of this.pops) if (p.on && p.key === opts.key) { p.t = text; p.x = x; p.y = y; p.life = 0; return; }   // un seul « Combo » à l'écran
    for (const p of this.pops) if (!p.on) { p.key = opts.key || null; p.on = true; p.t = text; p.x = x; p.y = y; p.life = 0; p.big = !!opts.big; p.col = opts.col || "#fff"; return; }
  }
  transition() { if (this.q.ring) { this.pulse.on = true; this.pulse.life = 0; } }
  update(dt) {
    const w = this.world, g = w.H * GRAVITE;
    let n = 0;
    for (const p of this.pool) {
      if (!p.on) continue;
      p.life += dt;
      if (p.life >= p.max) { p.on = false; continue; }
      if (p.kind <= 3) { p.vy += g * p.gv * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
      n++;
    }
    this.active = n; if (n > this.peak) this.peak = n;
    for (const p of this.pops) if (p.on) { p.life += dt; p.y -= w.unit * 0.12 * dt; if (p.life > 0.8) p.on = false; }
    if (this.pulse.on) { this.pulse.life += dt; if (this.pulse.life > 0.6) this.pulse.on = false; }
    for (const m of this.motes) { m.y -= m.v * dt; m.p += dt; if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); } }
  }
  draw(ctx) {
    const w = this.world, now = performance.now();
    if (this.motes.length) {
      ctx.fillStyle = "rgba(255,244,200,0.35)";
      for (const m of this.motes) { ctx.globalAlpha = 0.25 + 0.2 * Math.sin(m.p * 1.7); ctx.beginPath(); ctx.arc(m.x * w.W + Math.sin(m.p) * 8, m.y * w.H, m.s * w.unit * 0.006, 0, 6.283); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    for (const p of this.pool) {
      if (!p.on) continue;
      const k = p.life / p.max;
      if (p.kind === 4) {            // éclaboussure colorée
        ctx.globalAlpha = (1 - k) * 0.7; const s = p.s * (0.6 + k * 1.3);
        ctx.drawImage(p.img, p.x - s, p.y - s, s * 2, s * 2);
      } else if (p.kind === 5) {     // anneau
        ctx.globalAlpha = (1 - k) * 0.6; ctx.strokeStyle = p.col; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1 + k * 2.2), 0, 6.283); ctx.stroke();
      } else {
        ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
        const img = p.img, r = img.naturalWidth / (img.naturalHeight || 1);
        const dw = r >= 1 ? p.s : p.s * r, dh = r >= 1 ? p.s / r : p.s;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh); ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    if (this.pulse.on) { const k = this.pulse.life / 0.6; ctx.globalAlpha = (1 - k) * 0.25; ctx.strokeStyle = "#fff4c2"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(w.W / 2, w.H / 2, k * Math.max(w.W, w.H) * 0.6, 0, 6.283); ctx.stroke(); ctx.globalAlpha = 1; }
    // traînées
    const ttl = this.q.trailMs;
    for (const [id, t] of this.trails) {
      while (t.length && now - t[2] > ttl) t.splice(0, 3);
      if (t.length < 6) { if (!t.length) this.trails.delete(id); continue; }
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (let pass = this.q.glow ? 0 : 1; pass < 2; pass++) {
        for (let i = 3; i < t.length; i += 3) {
          const age = (now - t[i + 2]) / ttl, a = Math.max(0, 1 - age);
          ctx.strokeStyle = pass === 0 ? `rgba(255,236,170,${a * 0.28})` : `rgba(255,255,255,${a * 0.95})`;
          ctx.lineWidth = (pass === 0 ? 16 : 5) * (0.3 + a * 0.7) * (w.unit / 400 > 1.4 ? 1.4 : Math.max(0.8, w.unit / 400));
          ctx.beginPath(); ctx.moveTo(t[i - 3], t[i - 2]); ctx.lineTo(t[i], t[i + 1]); ctx.stroke();
        }
      }
    }
    // textes de score
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const p of this.pops) {
      if (!p.on) continue;
      const k = p.life / 0.8; ctx.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
      ctx.font = `800 ${Math.round(w.unit * (p.big ? 0.075 : 0.05))}px system-ui, sans-serif`;
      ctx.lineWidth = 5; ctx.strokeStyle = "rgba(40,20,10,.65)"; ctx.strokeText(p.t, p.x, p.y);
      ctx.fillStyle = p.col; ctx.fillText(p.t, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }
  stats() { return { actives: this.active, pic: this.peak, emises: this.totalSpawned, qualite: this.qName }; }
  resetPeak() { this.peak = 0; }
  combo() {}
  /** Éclats locaux d'une case vidée (match-3). */
  tileBurst(info) { this.cut({ vx: 0, vy: 0, angle: Math.random() * 6.283, ...info }); }
  /** Alignement trouvé : sans KwFX, simple anneau de lumière. */
  match(info) { if (this.q.ring) { const r = this._take(); if (r) { r.on = true; r.kind = 5; r.img = null; r.x = info.x; r.y = info.y; r.vx = r.vy = 0; r.s = this.world.unit * 0.12 * Math.min(3, info.nb); r.life = 0; r.max = 0.4; r.col = info.couleur || "#fff"; } } }
  special(s, x, y) { this.match({ forme: "5", nb: 5, x, y, couleur: "#FFE08A" }); }
  serie() { this.transition("vague"); }
  melange(x, y) { this.match({ forme: "5", nb: 5, x, y, couleur: "#FFFFFF" }); }
  niveau() { this.transition("fin-vague"); }
  echec() {}
  collecte() {}
  pause() {}
  reprise() {}
  dispose() {
    for (const p of this.pool) { p.on = false; p.img = null; }
    this.pops.length = 0; this.trails.clear(); this.blobs.clear(); this.motes.length = 0;
  }
}

const REQUIS = ["effet", "regler", "suspendre", "reprendre", "vider", "etat", "detruire"];
const PROFIL_Q = { complet: "auto", leger: "LOW", reduit: "LOW" };

/** KwFX Next par-dessus FxLocal : impacts, combos et fins de vague par le moteur ; trait, demi-fruits et popups restent locaux. */
class FxNext extends FxLocal {
  constructor(opts, K) {
    super(opts);
    this.nx = null; this.manquants = []; this._lents = 0; this._dernier = 0; this.abandon = null;
    const ua = navigator.userAgent, mobile = /iPhone|iPad|Android|Mobile/i.test(ua) || (navigator.maxTouchPoints > 1 && /Mac/i.test(ua));
    this.nx = K.creer({ dans: opts.root, qualite: PROFIL_Q[opts.quality] || "auto", qualiteMax: mobile ? "MEDIUM" : "HIGH", zIndex: 4,
      rendu: new URLSearchParams(location.search).get("rendu") || undefined, mouvementReduit: !!opts.mouvementReduit, vibrations: false, theme: "tropical" });
    for (const m of REQUIS) if (typeof this.nx[m] !== "function") this.manquants.push("nx." + m);
    if (this.manquants.length) { try { this.nx.detruire(); } catch {} this.nx = null; return; }
    this.nx.regler({ son: false });
    etatMoteur.texte = "KwFX Next " + K.version + " (" + this.nx.modeRendu + ")";
    this.engineInfo = { nom: "KwFX Next " + K.version + " « " + K.nomVersion + " »", api: K.apiNiveau, rendu: this.nx.modeRendu };
    this.setQuality(opts.quality);
  }
  setQuality(name) {
    super.setQuality(name);
    if (!this.nx) return;
    this.q = { ...this.q, pulpe: 0, gouttes: 0, graine: Math.min(this.q.graine, 1), ring: false };
    this.nx.regler({ qualite: PROFIL_Q[name] || "auto" });
  }
  _marque() { this._dernier = performance.now(); }
  /** Gouverneur : si les images restent longues juste après des effets KwFX, on retire KwFX Next et FxLocal prend le relais. */
  update(dt) {
    super.update(dt);
    if (!this.nx) return;
    const seuil = (this.q.fps === 30 ? 1 / 30 : 1 / 60) * 1.7;
    if (performance.now() - (this._dernier || 0) < 1500) {
      if (dt > seuil) {
        this._lents++;
        // d'abord on allège KwFX Next (qualité LOW), on ne l'abandonne que s'il reste lent après cela
        if (!this._allege && this._lents >= 40) { this._allege = true; this._lents = 0; try { this.nx.regler({ qualite: "LOW" }); } catch {} this._etat("KwFX Next, qualité allégée (appareil chargé)"); }
        else if (this._allege && this._lents >= 90) this._abandonner("images longues après effets KwFX");
      } else if (this._lents > 0) this._lents -= 0.5;
    }
  }
  _etat(t) { etatMoteur.texte = t; }
  _abandonner(raison) {
    this._etat("Effets locaux (repli automatique : " + raison + ")");
    try { this.nx.detruire(); } catch {}
    this.nx = null; this.abandon = raison;
    this.q = { ...QUALITES[this.qName] || QUALITES.complet };
    if (this.engine) { this.engine.repli = raison; this.engine.nom = "FxLocal (repli automatique : " + raison + ")"; }
  }
  cut(info) {
    super.cut(info);
    if (!this.nx) return;
    this._marque();
    this.nx.effet("detruire:organique", { x: info.x, y: info.y, couleur: info.col, materiau: "fruit", angle: info.angle * 180 / Math.PI,
      echelle: Math.max(0.5, Math.min(0.9, info.size / 220)) });
  }
  tileBurst(info) { FxLocal.prototype.cut.call(this, { vx: 0, vy: 0, angle: Math.random() * 6.283, ...info }); }
  match(info) {
    if (!this.nx) return super.match(info);
    this._marque();
    this.nx.match({ forme: info.forme, nb: info.nb, sens: info.sens, x: info.x, y: info.y, couleur: info.couleur, materiau: info.materiau || "fruit", cascade: info.cascade || 0 });
  }
  // Pouvoirs : effets « pouvoir:* » de KwFX Next (ceux que la démo Match-3 du moteur utilise). pts = quelques points de la zone touchée.
  special(s, x, y, pts) {
    if (!this.nx) return;
    this._marque();
    const o = { x, y, couleur: "#FFE08A", points: pts && pts.length ? pts : undefined };
    if (s === 1) this.nx.effet("pouvoir:projectileH", o);
    else if (s === 2) this.nx.effet("pouvoir:projectileV", o);
    else if (s === 3) { this.nx.effet("pouvoir:bombeMulticouche", { x, y, couleur: "#FF7A1A" }); this.nx.secousse({ force: 0.25, duree: 350 }); }
    else this.nx.effet("pouvoir:boulePrismatique", o);
  }
  // Série de cascades : récompense au centre du plateau.
  serie(x, y) { if (!this.nx) return; this._marque(); this.nx.effet("recompense:serie", { x, y }); }
  // Plateau mélangé : magie de l'île (lucioles, feuilles, cristaux), douce.
  melange(x, y) { if (!this.nx) return; this._marque(); this.nx.effet("KWFX_ISLAND_MAGIC", { x, y }); }
  // Fin de niveau réussi : fin de niveau, puis pluie et célébration à 3 étoiles.
  niveau(etoiles, x, y) {
    if (!this.nx) return;
    this._marque();
    this.nx.effet("recompense:finNiveau", { x, y });
    if (etoiles >= 2) this.nx.effet("recompense:pluieRecompenses", {});
    if (etoiles >= 3) this.nx.effet("recompense:celebration", { x, y });
  }
  // Niveau manqué : pluie de frangipanier, sans secousse ni son d'échec.
  echec(x, y) { if (!this.nx) return; this._marque(); this.nx.effet("KWFX_FRANGIPANI_RAIN", { x, y: 40 }); }
  // Fruits recherchés : des pièces s'envolent vers le compteur d'objectif.
  collecte(de, vers, nb) { if (!this.nx) return; this._marque(); this.nx.collecter(de, vers, { nb: Math.max(1, Math.min(6, nb)) }); }
  combo(n, x, y) {
    if (!this.nx) return;
    this._marque();
    this.nx.effet(n >= 5 ? "superCombo" : n >= 3 ? "cascade" : "match3", { x, y, rarete: Math.min(3, n - 2), materiau: "fruit" });
  }
  transition(type) {
    super.transition(type);
    if (!this.nx) return;
    this._marque();
    const L = this.nx.L || 360, H = this.nx.H || 640;
    if (type === "vague") this.nx.effet("KWFX_TROPICAL_FRUIT_BURST", { x: L / 2, y: H * 0.5 });
    else if (type === "fin-vague") this.nx.effet("KWFX_ZARLOR_REVEAL", { x: L / 2, y: H * 0.55 });
    else if (type === "victoire") this.nx.effet("KWFX_CREOLE_CELEBRATION", { x: L / 2, y: H * 0.5 });
  }
  pause() { if (this.nx) this.nx.suspendre(); }
  reprise() { if (this.nx) this.nx.reprendre(); }
  stats() {
    const b = super.stats(); if (!this.nx) return { ...b, kwfx: { abandon: this.abandon } };
    const e = this.nx.etat(); return { ...b, kwfx: { particules: e.particules, pic: e.pic, qualite: e.qualite, rendu: e.rendu, fps: e.fps, p90: e.p90, majMs: e.majMs, renduMs: e.renduMs, dpr: e.dpr, repli: e.repli, abandon: null } };
  }
  dispose() { if (this.nx) { try { this.nx.detruire(); } catch {} this.nx = null; } super.dispose(); }
}

export function createFx(opts) {
  const detection = detectKwFX();
  let fx = null;
  const K = globalThis.KwFXNext;
  if (K && typeof K.creer === "function" && opts.root && new URLSearchParams(location.search).get("fx") !== "local") {
    try { const f = new FxNext(opts, K); if (f.nx) fx = f; } catch (e) { console.warn("KwFX Next indisponible, repli FxLocal :", e && e.message); }
  }
  if (!fx) { etatMoteur.texte = "Effets locaux (KwFX Next indisponible)"; fx = new FxLocal(opts); fx.engine = { nom: "FxLocal (repli)", kwfx: detection, mapping: MAPPING_KWFX }; }
  else fx.engine = { nom: fx.engineInfo.nom, api: fx.engineInfo.api, rendu: fx.engineInfo.rendu, kwfx: detection, mapping: MAPPING_KWFX };
  return fx;
}
