// Atelier cuisine péi : on prépare les spécialités de La Réunion avec les gestes et les produits d'origine.
// Chaque atelier commence par une fiche (produits péi, technique) puis se joue en 4 gestes : choisir, couper, piler au kalou,
// mélanger, farcir, frire (sortir au doré), mijoter (garder le feu doux). Après chaque geste, une phrase explique « pourquoi ».
// Trois niveaux par recette : découverte (aide), geste, maître. On glisse avec le doigt plutôt que de toucher.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi, melanger as melangeTab } from "../commun/moteur2d";
import { creerProgression, etoiles3, bouton, dedans, emoji, borne, MARGE, HAUT, type Zone } from "../commun/action-pei";
import { paragraphe } from "../commun/texte";
import { ATELIERS, PRODUITS, type Atelier as AtelierData, type Etape } from "./atelier-cuisine-donnees";

const FAITS = [
  ...ATELIERS.map((a) => a.savoir),
  { titre: "Le kalou", texte: "Le kalou est le mortier de pierre des cuisines créoles. On y pile l'ail, le gingembre, le safran péi et le piment pour libérer tous leurs parfums." },
  { titre: "Le piment", texte: "La chaleur du piment se trouve surtout dans les membranes blanches et les graines. On les retire pour un goût plus doux." },
  { titre: "Les grains", texte: "Les grains (haricots, lentilles, pois du Cap) accompagnent le riz et le cari. Avec le rougail, ils forment un repas complet." },
];
const DEFIS = [
  { txt: "Sors une friture parfaite", cle: "parfaites", cible: 1 },
  { txt: "Réussis un atelier sans aucune faute", cle: "sansfaute", cible: 1 },
  { txt: "Garde le feu parfait pendant un mijotage", cle: "feu", cible: 1 },
  { txt: "Atteins 350 points", cle: "score", cible: 350 },
];
const P = creerProgression("atelier-cuisine-pei", "Carnet de l'atelier", DEFIS, FAITS, "👩‍🍳");

const CIBLES: Record<string, { src: string; tgt: string }> = {
  samoussa: { src: "🥣", tgt: "🫓" }, "piman-farsi": { src: "🥣", tgt: "🫑" }, "bonbon-dimiel": { src: "🍯", tgt: "🍩" }, bouchon: { src: "🥣", tgt: "🫓" },
};
const MIJOT = { fond: "#ffd24a" };

type Tuile = { id: string; ok: boolean; x: number; y: number; hx: number; hy: number; pris: boolean; vu: number };
type Piece = { x: number; y: number; hx: number; hy: number; c: number; d: number; etat: "cuit" | "sorti" | "brule"; q: number; drag: boolean; t: number };
type Cible = { x: number; y: number; rempli: boolean };
type Morceau = { x: number; y: number; e: string; coupe: boolean; perdu: boolean; vie: number };

class AtelierJeu implements Jeu {
  L: number; H: number; pb: boolean; A: AtelierData; diff: number; Z!: Zone; Q!: Zone; wide = false; btn!: Zone;
  phase: "fiche" | "etape" | "pq" = "fiche"; idx = 0; qs: number[] = []; score = 0; fini = false; t = 0; fautes = 0; parfaites = 0; feuParfait = 0;
  px = 0; py = 0; dn = false; appui = 0; tb = 0;
  // état du geste en cours
  s: Record<string, any> = {};
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.A = ATELIERS[Math.floor((niveau - 1) / 3) % ATELIERS.length]; this.diff = (niveau - 1) % 3;
    this.mise(); this.hud();
  }
  get E(): Etape { return this.A.etapes[this.idx]; }
  hud() { this.c.hud({ score: Math.round(this.score), objectif: this.phase === "fiche" ? this.A.nom : `Étape ${Math.min(this.idx + 1, this.A.etapes.length)}/${this.A.etapes.length}`, info: this.A.nom }); }
  mise() {
    const { L, H } = this, Z = { x: MARGE, y: HAUT, w: L - 2 * MARGE, h: Math.max(160, H - HAUT - MARGE - 40) };
    this.Z = Z; this.Q = { x: Z.x, y: Z.y + 30, w: Z.w, h: Z.h - 30 }; this.wide = this.Q.w > this.Q.h * 1.5;
    const lg = Z.w > Z.h * 1.6, bw = Math.min(230, lg ? Z.w * 0.5 - 28 : Z.w - 40); this.btn = { x: lg ? Z.x + Z.w * 0.5 + (Z.w * 0.5 - bw) / 2 : Z.x + (Z.w - bw) / 2, y: Z.y + Z.h - 52, w: bw, h: 42 };
    if (this.phase === "etape") this.debutEtape(true);
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.mise(); }

  // ------------------------------------------------------------------ gestes : mise en place
  debutEtape(garde = false) {
    const g = this.E.g, Q = this.Q, A = this.A, d = this.diff, cx = Q.x + Q.w / 2, cy = Q.y + Q.h / 2, w = this.wide;
    const prev = garde ? this.s : null;
    this.s = { t: 0, err: 0 };
    if (g === "choisir") {
      const ids = [...A.produits, ...A.intrus.slice(0, 2 + d)]; const ordre = melangeTab(ids.map((id, i) => ({ id, i })), this.c.rnd);
      const n = ordre.length, ax = w ? Q.x + Q.w * 0.38 : Q.x, aw = w ? Q.w * 0.62 : Q.w, ay = w ? Q.y : Q.y + Q.h * 0.4, ah = w ? Q.h : Q.h * 0.6;
      const cols = Math.min(n, Math.max(3, Math.floor(aw / 84))), rows = Math.ceil(n / cols), t = Math.max(34, Math.min(74, (aw - (cols + 1) * 8) / cols, (ah - (rows + 1) * 8) / rows));
      const tuiles: Tuile[] = ordre.map((o, k) => {
        const r = Math.floor(k / cols), cc = k % cols, nr = Math.min(cols, n - r * cols), x0 = ax + (aw - nr * (t + 8) + 8) / 2 + t / 2 + cc * (t + 8), y0 = ay + (ah - rows * (t + 8) + 8) / 2 + t / 2 + r * (t + 8);
        const old = prev?.tuiles?.find((u: Tuile) => u.id === o.id);
        return { id: o.id, ok: A.produits.includes(o.id), x: x0, y: y0, hx: x0, hy: y0, pris: old ? old.pris : false, vu: 0 };
      });
      Object.assign(this.s, { tuiles, t: t, bol: { x: w ? Q.x + Q.w * 0.17 : cx, y: w ? cy : Q.y + Q.h * 0.18, r: Math.min(64, Q.h * (w ? 0.3 : 0.15), Q.w * 0.2) }, drag: null as Tuile | null, dedans: prev?.dedans || [] });
    } else if (g === "piler") {
      Object.assign(this.s, { d: prev?.d || 0, need: 700 + d * 450, r: Math.min(74, Q.h * 0.36, Q.w * 0.22), cx, cy: cy + 4, lx: 0, ly: 0, idle: 0 });
    } else if (g === "melanger") {
      Object.assign(this.s, { a: prev?.a || 0, need: Math.PI * 2 * (3 + d * 1.5), r: Math.min(74, Q.h * 0.36, Q.w * 0.22), cx, cy: cy + 4, ang: null as number | null, rot: 0 });
    } else if (g === "couper") {
      const N = 4 + d, tt = Math.max(34, Math.min(58, Q.w / (N + 1) * 0.9, Q.h * 0.42)), gap = (Q.w * 0.66 - tt) / Math.max(1, N - 1);
      const base = this.A.produits.filter((p) => p !== "viande" && p !== "poulet" && p !== "farine");
      const items: Morceau[] = Array.from({ length: N }, (_, i) => ({ x: Q.x + tt + i * gap, y: cy + Math.sin(i * 1.7) * Q.h * 0.12, e: PRODUITS[(base.length ? base : this.A.produits)[i % (base.length || this.A.produits.length)]].e, coupe: false, perdu: false, vie: 0 }));
      Object.assign(this.s, { items, tt, v: [0, 18, 32][d], lx: 0, ly: 0 });
    } else if (g === "frire") {
      const N = 3 + Math.min(1, d), rx = Math.min(w ? Q.w * 0.22 : Q.w * 0.3, 120), ry = rx * 0.55, px = w ? Q.x + Q.w * 0.3 : cx, py = w ? cy : Q.y + Q.h * 0.34, pt = Math.min(44, rx * 0.5);
      const plate = w ? { x: Q.x + Q.w * 0.76, y: cy } : { x: cx, y: Q.y + Q.h * 0.82 };
      const pieces: Piece[] = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2 + 0.4, hx = px + Math.cos(a) * rx * 0.5, hy = py + Math.sin(a) * ry * 0.45; return { x: hx, y: hy, hx, hy, c: 0, d: 0.3 + i * 1.1, etat: "cuit", q: 0, drag: false, t: pt }; });
      const lo = [0.45, 0.5, 0.55][d], hi = [0.82, 0.78, 0.75][d];
      Object.assign(this.s, { pieces, px, py, rx, ry, plate, lo, hi, v: [0.15, 0.2, 0.25][d], pt, nSortis: 0, bul: 0 });
    } else if (g === "mijoter") {
      Object.assign(this.s, { T: 0.15, p: 0.3, bon: 0, D: 9 + d * 2, lo: this.pb ? 0.38 : 0.32, hi: this.pb ? 0.62 : 0.68, ph: this.c.rnd() * 6, cx: w ? cx - Q.w * 0.12 : cx, cy: cy + 6, r: Math.min(78, Q.h * 0.3, Q.w * 0.2), vap: 0, drag: false });
    } else if (g === "farcir") {
      const N = Math.min(5, 3 + d), cfg = CIBLES[A.id] || { src: "🥣", tgt: "🫓" }, ts = Math.max(38, Math.min(66, Q.w / (N + 1) * 0.8, Q.h * (w ? 0.5 : 0.28)));
      const cibles: Cible[] = Array.from({ length: N }, (_, i) => ({ x: (w ? Q.x + Q.w * 0.36 : Q.x) + ((w ? Q.w * 0.64 : Q.w) - N * (ts + 8) + 8) / 2 + ts / 2 + i * (ts + 8), y: w ? cy : Q.y + Q.h * 0.3, rempli: false }));
      Object.assign(this.s, { cibles, ts, src: { x: w ? Q.x + Q.w * 0.14 : cx, y: w ? cy : Q.y + Q.h * 0.78 }, cfg, drag: false, dx: 0, dy: 0 });
    }
    this.hud();
  }

  // ------------------------------------------------------------------ pointeur
  down(x: number, y: number) {
    this.px = x; this.py = y; this.dn = true;
    if (this.fini) return;
    if (this.phase === "fiche" || this.phase === "pq") { if (dedans(this.btn, x, y)) { this.appui = 1; setTimeout(() => (this.appui = 0), 110); this.suite(); } return; }
    const g = this.E.g, s = this.s;
    if (g === "choisir") {
      for (const u of s.tuiles as Tuile[]) if (!u.pris && Math.hypot(x - u.x, y - u.y) < s.t * 0.62) { s.drag = u; this.c.sons.tic(); break; }
    } else if (g === "frire") {
      for (const p of s.pieces as Piece[]) if (p.etat === "cuit" && p.d <= 0 && Math.hypot(x - p.x, y - p.y) < p.t * 0.9) { p.drag = true; this.c.sons.swoosh(); break; }
    } else if (g === "farcir") {
      if (Math.hypot(x - s.src.x, y - s.src.y) < 50) { s.drag = true; s.dx = x; s.dy = y; this.c.sons.tic(); }
    } else if (g === "mijoter") { s.drag = true; this.leviers(y); }
    else if (g === "melanger") s.ang = null;
    else if (g === "couper") { s.lx = x; s.ly = y; this.trancher(x, y, x, y); }
    else if (g === "piler") { s.lx = x; s.ly = y; }
  }
  move(x: number, y: number) {
    const ox = this.px, oy = this.py; this.px = x; this.py = y;
    if (this.fini || this.phase !== "etape") return;
    const g = this.E.g, s = this.s;
    if (g === "choisir") { if (s.drag) { s.drag.x = x; s.drag.y = y; } }
    else if (g === "frire") { for (const p of s.pieces as Piece[]) if (p.drag) { p.x = x; p.y = y; } }
    else if (g === "farcir") { if (s.drag) { s.dx = x; s.dy = y; } }
    else if (g === "mijoter") { if (s.drag) this.leviers(y); }
    else if (g === "couper") { this.trancher(ox, oy, x, y); }
    else if (g === "piler") {
      const dd = Math.hypot(x - ox, y - oy);
      if (Math.hypot(x - s.cx, y - s.cy) < s.r * 1.8 && dd > 0) {
        s.d += dd; s.idle = 0;
        if (Math.floor(s.d / 90) !== Math.floor((s.d - dd) / 90)) { this.c.sons.terre(); this.c.kw.joue("poussiereOr", s.cx, s.cy - s.r * 0.3, { intensite: 0.25 }); }
        if (s.d >= s.need) this.finEtape(this.tempsQ(s.t, s.need / 260));
      }
    } else if (g === "melanger") {
      const dx = x - s.cx, dy = y - s.cy, r = Math.hypot(dx, dy);
      if (r > s.r * 0.25 && r < s.r * 2.1) {
        const a = Math.atan2(dy, dx);
        if (s.ang != null) { let da = a - s.ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; s.a += Math.abs(da); s.rot += da; if (Math.floor(s.a / 2) !== Math.floor((s.a - Math.abs(da)) / 2)) this.c.sons.pop(Math.floor(s.a)); }
        s.ang = a;
        if (s.a >= s.need) this.finEtape(this.tempsQ(s.t, s.need / 7));
      } else s.ang = null;
    }
  }
  up(x: number, y: number) {
    this.px = x; this.py = y; this.dn = false;
    if (this.fini || this.phase !== "etape") return;
    const g = this.E.g, s = this.s;
    if (g === "choisir" && s.drag) {
      const u: Tuile = s.drag; s.drag = null; const b = s.bol;
      if (Math.hypot(u.x - b.x, u.y - b.y) < b.r * 1.35) {
        if (u.ok) { u.pris = true; s.dedans.push(u.id); this.c.sons.pop(s.dedans.length); this.c.kw.joue("jus", b.x, b.y, { intensite: 0.3 }); this.c.fx.gerbe(b.x, b.y, "#ffb347", 6, 150, 0);
          if (s.dedans.length >= this.A.produits.length) this.finEtape(Math.max(0.2, 1 - s.err * 0.2)); }
        else { s.err++; this.fautes++; this.c.sons.mauvais(); this.c.kw.ev("erreur", b.x, b.y, { grave: false }); this.c.fx.texte(`Pas ${PRODUITS[u.id].nom.toLowerCase()}`, b.x, b.y - b.r - 10, "#ffd0c0", 15); u.x = u.hx; u.y = u.hy; }
      } else { u.x = u.hx; u.y = u.hy; }
    } else if (g === "frire") {
      for (const p of s.pieces as Piece[]) if (p.drag) {
        p.drag = false;
        const horsPoele = Math.pow((p.x - s.px) / (s.rx * 1.05), 2) + Math.pow((p.y - s.py) / (s.ry * 1.05), 2) > 1;
        if (horsPoele) this.sortir(p); else { p.x = p.hx; p.y = p.hy; }
      }
    } else if (g === "farcir" && s.drag) {
      s.drag = false; let ok = false;
      for (const ci of s.cibles as Cible[]) if (!ci.rempli && Math.hypot(s.dx - ci.x, s.dy - ci.y) < s.ts * 0.75) { ci.rempli = true; ok = true; this.c.sons.pop(s.cibles.filter((k: Cible) => k.rempli).length); this.c.kw.joue("bonne", ci.x, ci.y, { intensite: 0.3 }); this.c.fx.gerbe(ci.x, ci.y, "#ffd23f", 6, 140, 1); break; }
      if (!ok) { s.err++; this.fautes++; this.c.sons.mauvais(); this.c.kw.ev("erreur", s.dx, s.dy, { grave: false }); }
      else if (s.cibles.every((k: Cible) => k.rempli)) this.finEtape(Math.max(0.3, 1 - s.err * 0.15));
    } else if (g === "mijoter") s.drag = false;
  }
  leviers(y: number) { const Q = this.Q; this.s.p = borne(1 - (y - (Q.y + 10)) / (Q.h - 20), 0, 1); }
  tempsQ(t: number, ideal: number) { return t <= ideal * 2 ? 1 : Math.max(0.5, 1 - (t - ideal * 2) / (ideal * 4)); }
  trancher(x1: number, y1: number, x2: number, y2: number) {
    const s = this.s; if (this.E.g !== "couper") return;
    for (const m of s.items as Morceau[]) {
      if (m.coupe || m.perdu) continue;
      const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy, k = l2 ? borne(((m.x - x1) * dx + (m.y - y1) * dy) / l2, 0, 1) : 0, d = Math.hypot(m.x - (x1 + k * dx), m.y - (y1 + k * dy));
      if (d < s.tt * 0.55) {
        m.coupe = true; m.vie = 0; const n = s.items.filter((i: Morceau) => i.coupe).length;
        this.c.sons.coupe(n); this.c.kw.joue("jus", m.x, m.y, { intensite: 0.3 }); this.c.fx.gerbe(m.x, m.y, "#fff3b0", 6, 170, 0);
        this.verifCouper();
      }
    }
  }
  verifCouper() { const its = this.s.items as Morceau[]; if (its.every((m) => m.coupe || m.perdu)) { const n = its.filter((m) => m.coupe).length; this.finEtape(Math.max(0.3, n / its.length)); } }
  sortir(p: Piece) {
    const s = this.s, w = p.c >= s.lo && p.c <= s.hi, presque = p.c >= s.lo - 0.12 && p.c <= s.hi + 0.1;
    p.etat = "sorti"; p.q = w ? 1 : presque ? 0.55 : 0.15; s.nSortis++;
    const pl = s.plate; p.x = pl.x + (s.nSortis - 2.5) * 16; p.y = pl.y + ((s.nSortis % 2) - 0.5) * 8;
    if (w) { this.parfaites++; this.c.sons.bon(); this.c.kw.ev("trouve", p.x, p.y, { points: 100 }); this.c.fx.texte("Doré !", p.x, p.y - 30, "#ffe066", 20); }
    else { this.fautes++; this.c.sons.mauvais(); this.c.fx.texte(p.c < s.lo ? "Encore cru" : "Trop cuit", p.x, p.y - 30, "#ffd0c0", 16); }
    this.verifFrire();
  }
  verifFrire() { const ps = this.s.pieces as Piece[]; if (ps.every((p) => p.etat !== "cuit")) this.finEtape(ps.reduce((a, p) => a + p.q, 0) / ps.length); }

  // ------------------------------------------------------------------ déroulé
  suite() {
    if (this.phase === "fiche") { this.phase = "etape"; this.t = 0; this.debutEtape(); this.c.sons.pop(1); return; }
    if (this.phase === "pq") {
      if (this.idx + 1 >= this.A.etapes.length) { this.finir(); return; }
      this.idx++; this.phase = "etape"; this.debutEtape(); this.c.sons.pop(1);
    }
  }
  finEtape(q: number) {
    if (this.phase !== "etape") return;
    const g = this.E.g; q = borne(q, 0, 1); this.qs.push(q); this.score += q * 100 * (1 + this.diff * 0.25);
    if (g === "mijoter" && q >= 0.95) this.feuParfait++;
    this.phase = "pq"; this.s.qFin = q; this.s.vu = 0;
    const x = this.Z.x + this.Z.w / 2, y = this.Z.y + this.Z.h * 0.3;
    if (q >= 0.85) { this.c.sons.bon(); this.c.kw.ev("trouve", x, y, { points: Math.round(q * 100) }); this.c.kw.joue("etoiles", x, y, { intensite: 0.4 }); } else this.c.sons.pop(2);
    this.hud();
  }
  finir() {
    this.fini = true; const moy = this.qs.reduce((a, b) => a + b, 0) / this.qs.length, sc = Math.round(this.score + (moy >= 0.98 ? 50 : 0));
    const ok = this.pb ? moy >= 0.55 : true, e = !ok ? 0 : etoiles3(moy * 100, [55, 75, 92]);
    const b = P.bilan(sc, { parfaites: this.parfaites, sansfaute: moy >= 0.98 ? 1 : 0, feu: this.feuParfait, score: sc }, this.c.rnd);
    this.c.fin({ gagne: ok, score: sc, etoiles: e, lignes: [`${this.A.nom} : ${Math.round(moy * 100)} % de réussite`, ...(ok ? [] : ["Reprends les gestes doucement, la recette t'attend !"]), ...b.lignes], savoir: { titre: this.A.nom, texte: this.A.savoir.texte } });
  }

  // ------------------------------------------------------------------ simulation
  maj(dt: number) {
    if (this.fini) return; this.t += dt;
    if (this.phase !== "etape") { this.s.vu = (this.s.vu || 0) + dt; return; }
    const g = this.E.g, s = this.s; s.t += dt;
    if (g === "choisir") { for (const u of s.tuiles as Tuile[]) u.vu += dt; }
    else if (g === "couper") {
      for (const m of s.items as Morceau[]) { if (m.coupe) m.vie += dt; else if (!m.perdu) { m.x += s.v * dt; if (m.x > this.Q.x + this.Q.w - s.tt * 0.4) { m.perdu = true; this.fautes++; this.c.sons.mauvais(); this.verifCouper(); } } }
    } else if (g === "frire") {
      s.bul -= dt; if (s.bul <= 0) { s.bul = 0.28; this.c.kw.joue("bulles", s.px + (this.c.rnd() - 0.5) * s.rx, s.py, { intensite: 0.15 }); if (this.c.rnd() < 0.4) this.c.kw.joue("vapeur", s.px, s.py - s.ry, { intensite: 0.2 }); }
      for (const p of s.pieces as Piece[]) {
        if (p.etat !== "cuit") continue;
        if (p.drag) { /* en l'air, la cuisson continue plus lentement */ p.c += s.v * dt * 0.3; continue; }
        if (p.d > 0) { p.d -= dt; continue; }
        p.c += s.v * dt;
        if (p.c >= 1.02) { p.etat = "brule"; p.q = 0; p.drag = false; s.nSortis++; this.fautes++; this.c.sons.mauvais(); this.c.kw.joue("fumee", p.x, p.y, { intensite: 0.5 }); this.c.fx.texte("Brûlé !", p.x, p.y - 30, "#ffd0c0", 18); this.verifFrire(); }
      }
    } else if (g === "mijoter") {
      const w = (0.1 + 0.05 * this.diff) * (Math.sin(s.t * 1.7 + s.ph) + 0.6 * Math.sin(s.t * 0.7 + s.ph * 2));
      s.T += (borne(s.p + w, 0, 1) - s.T) * 1.3 * dt;
      if (s.T >= s.lo && s.T <= s.hi) s.bon += dt;
      s.vap -= dt; if (s.vap <= 0) { s.vap = 0.35; this.c.kw.joue(s.T > 0.78 ? "fumee" : "vapeur", s.cx + (this.c.rnd() - 0.5) * s.r, s.cy - s.r * 0.7, { intensite: 0.1 + s.T * 0.3 }); }
      if (s.t >= s.D) this.finEtape(Math.min(1, s.bon / (s.D * 0.8)));
    } else if (g === "piler") { s.idle += dt; }
  }

  // ------------------------------------------------------------------ dessin
  dessiner(ctx: CanvasRenderingContext2D) {
    const Z = this.Z;
    // plan de travail
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 12; ctx.fillStyle = "rgba(96,56,24,0.86)"; arrondi(ctx, Z.x, Z.y, Z.w, Z.h, 20); ctx.fill(); ctx.restore();
    ctx.save(); arrondi(ctx, Z.x, Z.y, Z.w, Z.h, 20); ctx.clip();
    ctx.strokeStyle = "rgba(255,230,190,0.12)"; ctx.lineWidth = 2; for (let y = Z.y + 34; y < Z.y + Z.h; y += 34) { ctx.beginPath(); ctx.moveTo(Z.x, y); ctx.lineTo(Z.x + Z.w, y); ctx.stroke(); }
    if (this.phase === "fiche") this.dessinerFiche(ctx); else { this.dessinerBandeau(ctx); if (this.phase === "etape") this.dessinerEtape(ctx); else this.dessinerPourquoi(ctx); }
    ctx.restore();
  }
  dessinerBandeau(ctx: CanvasRenderingContext2D) {
    const Z = this.Z, n = this.A.etapes.length; texteContour(ctx, this.phase === "pq" ? "Bravo !" : this.E.titre, Z.x + Z.w / 2, Z.y + 16, Math.min(17, Z.w / 18), "#fff");
    for (let i = 0; i < n; i++) { ctx.fillStyle = i < this.qs.length ? "#ffd23f" : i === this.idx ? "#ffffff" : "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.arc(Z.x + 18 + i * 14, Z.y + 16, 4.5, 0, 7); ctx.fill(); }
  }
  dessinerFiche(ctx: CanvasRenderingContext2D) {
    const Z = this.Z, A = this.A, w = Z.w > Z.h * 1.6, pad = 14;
    ctx.fillStyle = "rgba(255,250,238,0.94)"; ctx.fillRect(Z.x, Z.y, Z.w, Z.h);
    const gx = w ? Z.x + pad : Z.x + pad, gw = w ? Z.w * 0.46 - pad : Z.w - 2 * pad;
    let y = Z.y + pad;
    emoji(ctx, A.e, gx + 22, y + 22, 36); ctx.textAlign = "left";
    const hn = paragraphe(ctx, A.nom, gx + 52, y + 2, gw - 52, w ? 19 : 24, "#6a2a10", "left", 900, 30);
    paragraphe(ctx, A.fr, gx + 52, y + 2 + hn, gw - 52, 12, "#7a5a3a", "left", 700, 18);
    y += w ? 50 : 56;
    if (!w) y += paragraphe(ctx, A.accroche, gx, y, gw, 15, "#5a3a1a", "left", 700, 44) + 8;
    paragraphe(ctx, "Produits péi", gx, y, gw, 12, "#2f7a3a", "left", 900, 16); y += 18;
    const ps = A.produits, cols = w ? 3 : Math.min(ps.length, 6), cw = gw / cols, rows = Math.ceil(ps.length / cols), rh = Math.min(w ? 48 : 62, (Z.y + Z.h - 64 - y - (w ? 0 : 110)) / rows);
    ps.forEach((id, i) => { const cx = gx + (i % cols) * cw + cw / 2, cy = y + Math.floor(i / cols) * rh + rh * 0.38; emoji(ctx, PRODUITS[id].e, cx, cy, Math.min(w ? 30 : 38, rh * 0.62)); paragraphe(ctx, PRODUITS[id].nom, cx, cy + rh * 0.34, cw - 4, w ? 10 : 12, "#4a2a10", "center", 800, 26); });
    // technique
    const tx = w ? Z.x + Z.w * 0.5 + 4 : gx, ty = w ? Z.y + pad : y + rows * rh + 8, tw = w ? Z.w * 0.5 - pad - 4 : gw, th = Z.y + Z.h - 58 - ty;
    paragraphe(ctx, "La technique", tx, ty, tw, 12, "#2f7a3a", "left", 900, 16);
    const ht = paragraphe(ctx, A.technique.map((t, i) => `${i + 1}. ${t}`).join("\n"), tx, ty + 18, tw, w ? 13 : 16, "#3a2412", "left", 700, Math.max(30, th - 18));
    if (!w) { const sy = ty + 18 + ht + 14, room = this.btn.y - 10 - sy - 20; if (room > 40) { paragraphe(ctx, "Le saviez-vous ?", tx, sy, tw, 12, "#2f7a3a", "left", 900, 16); paragraphe(ctx, A.savoir.texte, tx, sy + 18, tw, 14, "#5a3a1a", "left", 700, room); } }
    bouton(ctx, this.btn, "Commencer", { fond: "#ffd23f", appui: this.appui });
  }
  dessinerPourquoi(ctx: CanvasRenderingContext2D) {
    const Z = this.Z, q = this.s.qFin ?? 1, n = q >= 0.85 ? 3 : q >= 0.55 ? 2 : 1;
    const y0 = Z.y + 36, hh = Z.h - 36 - 58, mx = Z.x + 14, mw = Z.w - 28;
    ctx.fillStyle = "rgba(255,250,238,0.95)"; arrondi(ctx, mx, y0, mw, hh, 16); ctx.fill();
    if (hh < 130) {
      emoji(ctx, "⭐".repeat(n), mx + 52, y0 + hh / 2, 22);
      paragraphe(ctx, this.E.pq, mx + 110 + (mw - 124) / 2, y0 + 10, mw - 124, 16, "#3a2412", "center", 700, hh - 20);
    } else {
      emoji(ctx, "⭐".repeat(n), Z.x + Z.w / 2, y0 + 24, Math.min(26, mw / 10));
      paragraphe(ctx, "Pourquoi ?", Z.x + Z.w / 2, y0 + 48, mw - 24, 13, "#2f7a3a", "center", 900, 18);
      paragraphe(ctx, this.E.pq, Z.x + Z.w / 2, y0 + 68, mw - 28, 17, "#3a2412", "center", 700, hh - 74);
    }
    bouton(ctx, this.btn, this.idx + 1 >= this.A.etapes.length ? "Terminer" : "Suite", { fond: "#ffd23f", appui: this.appui });
  }
  dessinerEtape(ctx: CanvasRenderingContext2D) {
    const g = this.E.g, s = this.s, Q = this.Q, d = this.diff;
    if (g === "choisir") {
      const b = s.bol; ctx.fillStyle = "#f3e3c0"; ctx.beginPath(); ctx.ellipse(b.x, b.y + b.r * 0.1, b.r * 1.15, b.r * 0.7, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#c98e4a"; ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r * 1.0, b.r * 0.55, 0, 0, 7); ctx.fill();
      (s.dedans as string[]).forEach((id, i) => emoji(ctx, PRODUITS[id].e, b.x + (i - (s.dedans.length - 1) / 2) * Math.min(26, b.r * 0.6), b.y - 4 + Math.sin(this.t * 3 + i) * 2, Math.min(28, b.r * 0.6)));
      if (!s.dedans.length) texteContour(ctx, `${s.dedans.length}/${this.A.produits.length}`, b.x, b.y + b.r * 0.85, 13, "#fff");
      for (const u of s.tuiles as Tuile[]) {
        if (u.pris) continue; const lev = s.drag === u;
        ctx.save(); ctx.translate(u.x, u.y); if (lev) ctx.scale(1.12, 1.12);
        if (d === 0 && u.ok && !lev) { ctx.strokeStyle = `rgba(80,220,110,${0.55 + 0.35 * Math.sin(u.vu * 4)})`; ctx.lineWidth = 4; arrondi(ctx, -s.t / 2 - 3, -s.t / 2 - 3, s.t + 6, s.t + 6, 14); ctx.stroke(); }
        ctx.fillStyle = "rgba(255,250,238,0.92)"; arrondi(ctx, -s.t / 2, -s.t / 2, s.t, s.t, 12); ctx.fill();
        emoji(ctx, PRODUITS[u.id].e, 0, -s.t * 0.1, s.t * 0.52); ctx.restore();
        paragraphe(ctx, PRODUITS[u.id].nom, u.x - s.t / 2, u.y + s.t * 0.26 - (lev ? 0 : 0), s.t, 9, "#4a2a10", "center", 800, 14);
      }
      if (this.t < 7 && !s.dedans.length && !s.drag) this.mainGuide(ctx, s.tuiles.find((u: Tuile) => u.ok && !u.pris), b.x, b.y);
    } else if (g === "piler") {
      const r = s.r; ctx.fillStyle = "#7a7a80"; ctx.beginPath(); ctx.ellipse(s.cx, s.cy + r * 0.2, r * 1.2, r * 0.72, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#4a4a50"; ctx.beginPath(); ctx.ellipse(s.cx, s.cy, r, r * 0.55, 0, 0, 7); ctx.fill();
      const pr = borne(s.d / s.need, 0, 1), ids = this.A.produits.slice(0, 3);
      ids.forEach((id, i) => emoji(ctx, PRODUITS[id].e, s.cx + (i - 1) * r * 0.5, s.cy - 2 + (1 - pr) * 2, r * (0.62 - pr * 0.28), 0, 1 - pr * 0.55));
      ctx.fillStyle = `rgba(190,130,60,${0.15 + pr * 0.7})`; ctx.beginPath(); ctx.ellipse(s.cx, s.cy, r * 0.7 * pr + 2, r * 0.38 * pr + 1, 0, 0, 7); ctx.fill();
      this.barre(ctx, pr);
      if (this.dn) emoji(ctx, "🪨", this.px, this.py - 4, 40, Math.sin(this.t * 22) * 0.3);
      else if (s.t < 8) this.mainVa(ctx, s.cx - r * 0.5, s.cy + r * 0.9, s.cx + r * 0.5, s.cy + r * 0.9);
    } else if (g === "melanger") {
      const r = s.r; ctx.fillStyle = "#f3e3c0"; ctx.beginPath(); ctx.ellipse(s.cx, s.cy + r * 0.12, r * 1.25, r * 0.8, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#e0b070"; ctx.beginPath(); ctx.ellipse(s.cx, s.cy, r * 1.08, r * 0.64, 0, 0, 7); ctx.fill();
      const pr = borne(s.a / s.need, 0, 1), ids = this.A.produits.slice(0, 4);
      ids.forEach((id, i) => { const a = s.rot * 0.5 + (i / ids.length) * 6.283, k = 1 - pr * 0.8; emoji(ctx, PRODUITS[id].e, s.cx + Math.cos(a) * r * 0.6 * k, s.cy + Math.sin(a) * r * 0.32 * k, r * 0.34); });
      ctx.fillStyle = `rgba(230,190,110,${pr * 0.7})`; ctx.beginPath(); ctx.ellipse(s.cx, s.cy, r * 0.9 * pr, r * 0.5 * pr, 0, 0, 7); ctx.fill();
      this.barre(ctx, pr);
      if (this.dn) emoji(ctx, "🥄", this.px, this.py, 38, -0.5);
      else if (s.t < 8) { const a = this.t * 3; emoji(ctx, "👆", s.cx + Math.cos(a) * r * 0.9, s.cy + Math.sin(a) * r * 0.5 + 14, 30); }
    } else if (g === "couper") {
      for (const m of s.items as Morceau[]) {
        if (m.perdu) continue;
        if (!m.coupe) { emoji(ctx, m.e, m.x, m.y, s.tt); continue; }
        const k = borne(m.vie / 0.6, 0, 1); ctx.save(); ctx.globalAlpha = 1 - k * 0.6; emoji(ctx, m.e, m.x - 8 - k * 10, m.y + k * 22, s.tt * 0.8, -k * 0.5); emoji(ctx, m.e, m.x + 8 + k * 10, m.y + k * 22, s.tt * 0.8, k * 0.5); ctx.restore();
      }
      if (this.dn) { ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.lx, s.ly); ctx.lineTo(this.px, this.py); ctx.stroke(); s.lx = this.px; s.ly = this.py; emoji(ctx, "🔪", this.px + 10, this.py - 10, 32, 0.6); }
      else if (s.t < 8) { const m = s.items.find((i: Morceau) => !i.coupe && !i.perdu); if (m) this.mainVa(ctx, m.x - s.tt, m.y - s.tt * 0.7, m.x + s.tt, m.y + s.tt * 0.7); }
    } else if (g === "frire") {
      ctx.fillStyle = "#2a2420"; ctx.beginPath(); ctx.ellipse(s.px, s.py + 8, s.rx * 1.12, s.ry * 1.15, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#c98a1c"; ctx.beginPath(); ctx.ellipse(s.px, s.py, s.rx, s.ry, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,230,140,0.35)"; ctx.beginPath(); ctx.ellipse(s.px - s.rx * 0.25, s.py - s.ry * 0.3, s.rx * 0.35, s.ry * 0.2, 0, 0, 7); ctx.fill();
      // assiette
      const pl = s.plate; ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.ellipse(pl.x, pl.y + 4, Math.min(80, Q.w * 0.18), 30, 0, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.lineWidth = 2; ctx.stroke();
      for (const p of s.pieces as Piece[]) {
        if (p.etat === "brule") continue;
        const k = p.c, col = k < 0.55 ? mel("#f1dba0", "#d9a032", k / 0.55) : k < 0.85 ? mel("#d9a032", "#8a4a14", (k - 0.55) / 0.3) : mel("#8a4a14", "#22150a", (k - 0.85) / 0.2);
        ctx.save(); ctx.translate(p.x, p.y - (p.drag ? 6 : 0)); if (p.drag) ctx.scale(1.15, 1.15); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, p.t * 0.55, p.t * 0.45, 0, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.28)"; ctx.beginPath(); ctx.ellipse(-p.t * 0.15, -p.t * 0.15, p.t * 0.2, p.t * 0.12, 0, 0, 7); ctx.fill();
        if (d === 0 && p.etat === "cuit" && k >= s.lo && k <= s.hi) { ctx.strokeStyle = `rgba(80,230,120,${0.6 + 0.3 * Math.sin(this.t * 8)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 0, p.t * 0.68, p.t * 0.58, 0, 0, 7); ctx.stroke(); }
        ctx.restore();
      }
      if (s.nSortis === 0 && s.t > 2.5 && s.t < 12) this.mainVa(ctx, s.px, s.py, s.plate.x, s.plate.y - 10);
    } else if (g === "mijoter") {
      const r = s.r; ctx.fillStyle = "#2a2420"; ctx.beginPath(); ctx.ellipse(s.cx, s.cy, r * 1.25, r * 0.6, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#1a1612"; arrondi(ctx, s.cx - r * 1.25, s.cy, r * 2.5, r * 0.75, r * 0.3); ctx.fill();
      ctx.fillStyle = "#e08a1a"; ctx.beginPath(); ctx.ellipse(s.cx, s.cy, r * 1.05, r * 0.45, 0, 0, 7); ctx.fill();
      for (let i = 0; i < 4; i++) { const k = (this.t * (0.4 + s.T) + i / 4) % 1; if (s.T > 0.2) { ctx.fillStyle = `rgba(255,220,150,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(s.cx + (i - 1.5) * r * 0.4, s.cy - 2 - k * 6, 3 + s.T * 6 * k, 0, 7); ctx.fill(); } }
      this.A.produits.slice(0, 3).forEach((id, i) => emoji(ctx, PRODUITS[id].e, s.cx + (i - 1) * r * 0.5, s.cy + Math.sin(this.t * 2 + i) * 2, r * 0.4));
      // flamme
      for (let i = 0; i < 3; i++) emoji(ctx, "🔥", s.cx + (i - 1) * r * 0.55, s.cy + r * 0.82, 14 + s.p * 26 + Math.sin(this.t * 9 + i) * 2);
      // thermomètre (gauche) et levier (droite)
      const th = Q.h - 24, tx = Q.x + 40, ty = Q.y + 12; ctx.fillStyle = "rgba(0,0,0,0.3)"; arrondi(ctx, tx - 10, ty, 20, th, 10); ctx.fill();
      ctx.fillStyle = "rgba(80,220,110,0.7)"; ctx.fillRect(tx - 10, ty + th * (1 - s.hi), 20, th * (s.hi - s.lo));
      const iy = ty + th * (1 - s.T); ctx.fillStyle = s.T > s.hi ? "#ff5a3a" : s.T < s.lo ? "#6ab4ff" : "#ffffff"; ctx.beginPath(); ctx.arc(tx, iy, 11, 0, 7); ctx.fill();
      const lx = Q.x + Q.w - 44, ly = Q.y + 10, lh = Q.h - 20; ctx.fillStyle = "rgba(0,0,0,0.3)"; arrondi(ctx, lx - 8, ly, 16, lh, 8); ctx.fill();
      ctx.fillStyle = MIJOT.fond; ctx.beginPath(); ctx.arc(lx, ly + lh * (1 - s.p), 17, 0, 7); ctx.fill(); emoji(ctx, "🔥", lx, ly + lh * (1 - s.p), 18);
      ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.font = "800 20px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      if (d === 0 && s.t > 1 && (s.T > s.hi || s.T < s.lo)) ctx.fillText(s.T > s.hi ? "⬇" : "⬆", lx, ly - 2 + (s.T > s.hi ? lh - 8 : 8));
      this.barre(ctx, borne(s.t / s.D, 0, 1));
    } else if (g === "farcir") {
      for (const ci of s.cibles as Cible[]) { ctx.fillStyle = "rgba(255,250,238,0.85)"; ctx.beginPath(); ctx.arc(ci.x, ci.y, s.ts * 0.55, 0, 7); ctx.fill(); emoji(ctx, s.cfg.tgt, ci.x, ci.y, s.ts * 0.8); if (ci.rempli) emoji(ctx, s.cfg.src === "🍯" ? "🍯" : "🟠", ci.x, ci.y + s.ts * 0.05, s.ts * 0.38); }
      ctx.fillStyle = "rgba(255,250,238,0.7)"; ctx.beginPath(); ctx.arc(s.src.x, s.src.y, 40, 0, 7); ctx.fill(); emoji(ctx, s.cfg.src, s.src.x, s.src.y, 46);
      if (s.drag) emoji(ctx, "🥄", s.dx, s.dy - 8, 40, -0.4);
      else if (s.t < 8) { const k = (this.t * 0.8) % 1, c0 = (s.cibles as Cible[]).find((i) => !i.rempli); if (c0) emoji(ctx, "👆", s.src.x + (c0.x - s.src.x) * k, s.src.y + (c0.y - s.src.y) * k + 14, 30); }
    }
  }
  barre(ctx: CanvasRenderingContext2D, pr: number) {
    const Q = this.Q, w = Math.min(Q.w * 0.6, 260), x = Q.x + (Q.w - w) / 2, y = Q.y + Q.h - 16;
    ctx.fillStyle = "rgba(0,0,0,0.35)"; arrondi(ctx, x, y, w, 9, 4); ctx.fill(); ctx.fillStyle = "#ffd23f"; arrondi(ctx, x, y, Math.max(6, w * pr), 9, 4); ctx.fill();
  }
  mainVa(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
    const k = (Math.sin(this.t * 3) + 1) / 2; emoji(ctx, "👆", x1 + (x2 - x1) * k, y1 + (y2 - y1) * k + 14, 30);
  }
  mainGuide(ctx: CanvasRenderingContext2D, u: Tuile | undefined, bx: number, by: number) {
    if (!u) return; const k = (this.t * 0.7) % 1; emoji(ctx, "👆", u.x + (bx - u.x) * k, u.y + (by - u.y) * k + 14, 30);
  }
}

function mel(a: string, b: string, k: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b), t = borne(k, 0, 1);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
}

const GROUPES = ATELIERS.map((a, i) => ({ nom: a.nom, emoji: a.e, debut: i * 3 + 1, fin: i * 3 + 3 }));

const def: DefJeu = {
  id: "atelier-cuisine-pei",
  titre: "Atelier cuisine péi",
  accroche: "Bonbon piment, samoussas, piment farci, bonbon miel : cuisine avec les gestes et les produits d'origine.",
  regles: ["Lis la fiche d'atelier, puis fais chaque geste avec ton doigt.", "Glisse les produits, pile, mélange, coupe, sors la friture au doré.", "Après chaque geste, apprends pourquoi on le fait ainsi."],
  modes: {
    trankil: ["Lis la fiche d'atelier et laisse-toi guider.", "Glisse ton doigt pour faire chaque geste.", "Pas de souci : tu peux prendre ton temps."],
    probleme: ["Lis la fiche d'atelier avec attention.", "Les gestes demandent plus de précision.", "Réussis au moins la moitié des gestes pour valider la recette."],
  },
  decor: { lieu: "bazar", heure: "jour" },
  themeFx: "reunion",
  iakwfx: true,
  niveaux: ATELIERS.length * 3,
  groupes: GROUPES,
  theme: THEMES.marche,
  creer: (c, n) => new AtelierJeu(c, n),
  progression: P.progression,
};
export default def;
