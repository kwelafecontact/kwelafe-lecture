// Paille-en-queue Glide : tu pilotes le payanké (paille-en-queue) le long des remparts. Un toucher donne un coup d'aile,
// les courants d'air (anneaux lumineux) se chaînent pour les points, et les letchis précieux rejoignent ton total de letchis.
// Visuels : illustrations de la bibliothèque Kwélafé (oiseau), décor dessiné avec les couleurs de l'île (aucune image inventée).
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, consigne, borne, graine } from "../commun/action-pei";
import { cadencePrecieux } from "../commun/cadence-precieux";

// Faits vérifiés (SEOR, Université de La Réunion, Parc national, reunion.fr) : un seul œuf couvé environ 40 jours par les deux parents,
// espèce protégée, nids en ville (opération « Paille-en-queue la kour »), remparts de plusieurs centaines de mètres à plus de 1000 m.
type FaitGlide = { titre: string; texte: string; court: string };
const FAITS: FaitGlide[] = [
  { titre: "Le payanké", texte: "Le paille-en-queue, aussi appelé phaéton à bec jaune ou phaéton à brins blancs, se dit payanké en créole. C'est un oiseau marin blanc, avec deux longs brins de queue.", court: "Le payanké a deux longs brins de queue blancs." },
  { titre: "Un seul œuf", texte: "Le couple ne pond qu'un seul œuf. Papa et maman le couvent à tour de rôle pendant environ 40 jours.", court: "Le payanké ne pond qu'un seul œuf par nid." },
  { titre: "Un nid en ville", texte: "Il niche d'abord sur les falaises de la côte sauvage. Depuis quelques années, on trouve aussi ses nids en ville : l'opération « Paille-en-queue la kour » les recense.", court: "Le paille-en-queue niche aussi en ville." },
  { titre: "Un oiseau protégé", texte: "Le paille-en-queue est une espèce protégée à La Réunion. On l'admire de loin, sans déranger son nid.", court: "Le paille-en-queue est un oiseau protégé." },
  { titre: "Des remparts géants", texte: "Les remparts qui entourent Mafate, Cilaos et Salazie font de plusieurs centaines de mètres à plus de 1000 m de haut.", court: "Les remparts des cirques dépassent parfois 1000 m de haut." },
  { titre: "Une légende", texte: "Selon une légende, le paille-en-queue serait une sirène changée en oiseau : ses longs brins rappelleraient sa queue de sirène.", court: "Selon la légende, c'est une sirène changée en oiseau." },
];
const DEFIS = [
  { txt: "Passe 15 remparts", cle: "murs", cible: 15 },
  { txt: "Attrape 6 courants d'air", cle: "courants", cible: 6 },
  { txt: "Enchaîne 4 courants d'air d'affilée", cle: "chaine", cible: 4 },
  { txt: "Atteins 400 points", cle: "score", cible: 400 },
  { txt: "Ramasse 2 letchis précieux", cle: "precieux", cible: 2 },
];
const PALIERS: [number, number, number] = [150, 400, 800];
const P = creerProgression("paille-en-queue-glide", "Carnet des remparts", DEFIS, FAITS, "🪽");

type Mur = { x: number; haut: number; bas: number; id: number; passe?: boolean };
type Courant = { x: number; y: number; pris?: boolean; rate?: boolean };
type Letchi = { x: number; y: number; pris?: boolean };
type Photo = { L: number; H: number; t: number; y: number; vy: number; vx: number; dec: number; murs: Mur[]; courants: Courant[]; letchis: Letchi[]; prochainX: number;
  nMurs: number; nCourants: number; chaine: number; chaineMax: number; score: number; coeurs: number; choc: number; plane: number; dernierY: number;
  attente: boolean; precieux: number; lSpawn: number; idMur: number; etoilesAtt: number; idPartie: string };

const mix = (a: number[], b: number[], k: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;
// Palette de l'île : bleu océan, jaune soleil, rouge flamboyant, vert canne et forêt, terre volcanique
const CIEL_JOUR = [[47, 143, 216], [143, 211, 240], [255, 238, 190]];
const CIEL_SOIR = [[58, 108, 190], [255, 178, 120], [255, 226, 150]];

class Glide implements Jeu {
  L: number; H: number; u: number; pb: boolean;
  t = 0; dec = 0; y: number; vy = 0; vx: number; murs: Mur[] = []; courants: Courant[] = []; letchis: Letchi[] = []; prochainX: number;
  nMurs = 0; nCourants = 0; chaine = 0; chaineMax = 0; score = 0; coeurs: number; max: number; choc = 0; plane = 0; flap = 0; fini = false; dernierY: number;
  attente = true; precieux = 0; lSpawn = 0; idMur = 0; etoilesAtt = 0; presque = false; soir = 0; heure = 0; faitVie = 0; faitTexte = ""; faitSuivant = 8; faitN = 0;
  idPartie: string; ciel = 0; cascades = [0.31, 0.74];
  private gSoleil: CanvasGradient | null = null; private gBrume: CanvasGradient | null = null;
  constructor(private c: Contexte, _n: number) {
    this.L = c.L; this.H = c.H; this.u = this.unite(); this.pb = c.mode === "probleme"; this.y = this.yAttente(); this.dernierY = c.H * 0.5;
    this.max = this.pb ? 3 : 5; this.coeurs = this.max; this.vx = (this.pb ? 210 : 175) * this.u; this.prochainX = c.L * 0.9;
    this.idPartie = Date.now() + "-" + Math.floor(c.rnd() * 1e6);
    c.ciel({ meteo: "alize", force: 0.3 });   // un peu d'alizé : feuilles et brise venues de KwFX
    this.hud();
  }
  /** Unité d'échelle : tout (oiseau, remparts, vitesses) grandit un peu sur iPad pour garder les mêmes proportions. */
  unite() { return borne(Math.min(this.L, this.H) / 400, 0.9, 1.6); }
  yAttente() { return Math.max(this.H * 0.5, 170 * this.u); }
  px() { return this.L * 0.28; }
  mw() { return 70 * this.u; }
  trou() { return Math.min((this.pb ? 150 : 188) * this.u, this.H * 0.52) * (1 - Math.min(0.14, this.t / 420)); }
  coeursTexte() { return "🧡".repeat(this.coeurs) + "🤍".repeat(Math.max(0, this.max - this.coeurs)); }
  hud() { this.c.hud({ score: this.score, objectif: `${this.nMurs} rempart${this.nMurs > 1 ? "s" : ""}`, info: this.coeursTexte() + ` · ★${this.etoilesAtt}/3` + (this.chaine >= 2 ? ` · chaîne ×${this.chaine}` : "") }); }
  /** La taille de l'écran change (rotation) : on garde le même parcours, recentré sur la nouvelle hauteur. */
  redim(L: number, H: number) {
    const ancienH = this.H; this.L = L; this.H = H; this.u = this.unite(); this.gSoleil = null; this.gBrume = null;
    if (ancienH > 0 && Math.abs(ancienH - H) > 1) this.recaler(H / ancienH);
  }
  private recaler(k: number) {
    const H = this.H, u = this.u, m = 40 * u;
    this.y = borne(this.y * k, 18 * u, H - 30 * u); this.dernierY = borne(this.dernierY * k, m, H - m);
    for (const w of this.murs) { const g = Math.min(w.bas - w.haut, H * 0.6), c = borne(((w.haut + w.bas) / 2) * k, g / 2 + m, H - g / 2 - m); w.haut = c - g / 2; w.bas = c + g / 2; }
    for (const q of this.courants) q.y = borne(q.y * k, 60 * u, H - 60 * u);
    for (const q of this.letchis) q.y = borne(q.y * k, 60 * u, H - 60 * u);
  }
  instantane(): Photo {
    return { L: this.L, H: this.H, t: this.t, y: this.y, vy: this.vy, vx: this.vx, dec: this.dec, murs: this.murs.map((m) => ({ ...m })), courants: this.courants.map((q) => ({ ...q })), letchis: this.letchis.map((q) => ({ ...q })), prochainX: this.prochainX,
      nMurs: this.nMurs, nCourants: this.nCourants, chaine: this.chaine, chaineMax: this.chaineMax, score: this.score, coeurs: this.coeurs, choc: this.choc, plane: this.plane, dernierY: this.dernierY,
      attente: this.attente, precieux: this.precieux, lSpawn: this.lSpawn, idMur: this.idMur, etoilesAtt: this.etoilesAtt, idPartie: this.idPartie };
  }
  restaurer(etat: unknown) {
    const p = etat as Partial<Photo> | null; if (!p || typeof p.score !== "number" || !Array.isArray(p.murs)) return;
    Object.assign(this, { t: p.t ?? 0, y: p.y ?? this.y, vy: p.vy ?? 0, vx: p.vx ?? this.vx, dec: p.dec ?? 0, prochainX: p.prochainX ?? this.prochainX, nMurs: p.nMurs ?? 0, nCourants: p.nCourants ?? 0, chaine: p.chaine ?? 0, chaineMax: p.chaineMax ?? 0,
      score: Math.max(0, p.score), coeurs: borne(p.coeurs ?? this.max, 1, this.max), choc: 0, plane: p.plane ?? 0, dernierY: p.dernierY ?? this.dernierY, attente: !!p.attente, precieux: p.precieux ?? 0, lSpawn: p.lSpawn ?? 0,
      idMur: p.idMur ?? 0, etoilesAtt: p.etoilesAtt ?? 0, idPartie: p.idPartie || this.idPartie });
    this.murs = p.murs.map((m) => ({ ...m })); this.courants = (p.courants || []).map((q) => ({ ...q })); this.letchis = (p.letchis || []).map((q) => ({ ...q }));
    if (p.H && Math.abs(p.H - this.H) > 1) this.recaler(this.H / p.H);
    this.heure = Math.min(1, this.score / 900); this.faitSuivant = Math.max(8, Math.ceil((this.nMurs + 1) / 12) * 12 - 4);
    this.hud();
  }
  down() {
    if (this.fini) return;
    if (this.attente) { this.attente = false; this.c.kw.son("oiseau"); }
    this.vy = -300 * this.u; this.flap = 0.28; this.c.sons.swoosh(); this.c.kw.joue("plumes", this.px() - 10, this.y + 10, { intensite: 0.25 });
  }
  etoilesTest() {
    const e = etoiles3(this.score, PALIERS);
    if (e > this.etoilesAtt) {
      this.etoilesAtt = e; this.presque = false;
      this.c.kw.ev("objectif", undefined, undefined, { etat: "atteint" }); this.c.kw.son("objectif");
      this.c.fx.texte(`★ ${e} étoile${e > 1 ? "s" : ""} ! Zoli !`, this.L / 2, this.H * 0.34, "#ffe08a", 26); this.c.fx.etoiles(this.L / 2, this.H * 0.34, 22);
      if (e === 2) this.c.nuit(0.2, 6000);   // la lumière dorée du soir arrive
      this.hud();
    } else if (!this.presque && this.etoilesAtt < 3 && this.score >= PALIERS[this.etoilesAtt] * 0.85) { this.presque = true; this.c.kw.ev("objectif", undefined, undefined, { etat: "presque" }); }
  }
  fin() {
    if (this.fini) return; this.fini = true;
    const e = etoiles3(this.score, PALIERS), n = this.nMurs, k = this.nCourants, lp = Math.min(3, this.precieux);
    const b = P.bilan(this.score, { murs: n, courants: k, chaine: this.chaineMax, score: this.score, precieux: this.precieux }, this.c.rnd);
    const lignes = [`${n} rempart${n > 1 ? "s" : ""} passé${n > 1 ? "s" : ""}, ${k} courant${k > 1 ? "s" : ""} d'air`, `Étoiles : ${"★".repeat(e)}${"☆".repeat(3 - e)}`];
    if (this.precieux > 0) lignes.push(`${this.precieux} letchi${this.precieux > 1 ? "s" : ""} précieux ramassé${this.precieux > 1 ? "s" : ""}`);
    if (e === 0) lignes.push("Les remparts sont hauts. Réessaie : le payanké apprend vite !");
    lignes.push(...b.lignes);
    this.c.fin({ gagne: e > 0, score: this.score, etoiles: e, lignes, savoir: { titre: `Lé vré ! ${b.savoir.titre}`, texte: b.savoir.texte }, extra: { ltPartie: this.idPartie, ltPrecieux: lp } });
  }
  maj(dt: number) {
    if (this.fini) return;
    const u = this.u; this.t += dt; this.flap = Math.max(0, this.flap - dt); this.faitVie = Math.max(0, this.faitVie - dt);
    this.heure += (Math.min(1, this.score / 900) - this.heure) * Math.min(1, dt * 0.6);
    if (this.attente) { this.y = this.yAttente() + Math.sin(this.t * 3) * 7 * u; this.dec += 16 * dt; return; }
    this.vx = Math.min((this.pb ? 330 : 260) * u, this.vx + dt * 2.5 * u);
    this.vy += (this.plane > 0 ? 330 : 780) * u * dt; this.vy = Math.min(this.vy, 520 * u); this.y += this.vy * dt;
    this.plane = Math.max(0, this.plane - dt); this.choc = Math.max(0, this.choc - dt);
    const d = this.vx * dt; this.prochainX -= d; this.dec += d;
    for (const m of this.murs) m.x -= d; for (const k of this.courants) k.x -= d; for (const q of this.letchis) q.x -= d;
    if (this.prochainX <= 0) this.nouveauMur();
    const px = this.px(), mw = this.mw(), rx = 12 * u, ry = 10 * u;
    // le sol (la canopée) et le plafond rebondissent doucement
    if (this.y > this.H - 30 * u) { this.y = this.H - 30 * u; this.vy = -200 * u; this.toucher(px, this.y); }
    if (this.y < 18 * u) { this.y = 18 * u; this.vy = 80 * u; }
    for (const m of this.murs) {
      if (!m.passe && m.x + mw < px - rx) {
        m.passe = true; this.nMurs++; this.score += 10; this.hud(); this.etoilesTest(); this.c.sons.pop(2);
        if (this.nMurs % 10 === 0) { this.c.kw.ev("niveau", px, this.y, { transition: false }); this.c.kw.onoma("ZOLI !", px + 40 * u, this.y - 50 * u, 0.6); }
        if (this.nMurs >= this.faitSuivant) { this.faitSuivant += 14; this.faitTexte = FAITS[this.faitN++ % FAITS.length].court; this.faitVie = 5; }
      }
      if (px + rx > m.x && px - rx < m.x + mw && (this.y - ry < m.haut || this.y + ry > m.bas)) this.toucher(px, this.y);
    }
    for (const k of this.courants) {
      if (k.pris || k.rate) continue;
      if (Math.hypot(k.x - px, k.y - this.y) < 46 * u) this.attraper(k);
      else if (k.x < px - 60 * u) { k.rate = true; if (this.chaine > 0) { this.chaine = 0; this.hud(); } }
    }
    for (const q of this.letchis) if (!q.pris && Math.hypot(q.x - px, q.y - this.y) < 38 * u) this.ramasser(q);
    this.murs = this.murs.filter((m) => m.x > -140 * u); this.courants = this.courants.filter((k) => k.x > -90 * u); this.letchis = this.letchis.filter((q) => q.x > -90 * u && !q.pris);
  }
  nouveauMur() {
    const u = this.u, trou = this.trou(), marge = 56 * u, delta = (this.pb ? 150 : 120) * u;
    const centre = borne(this.dernierY + (this.c.rnd() * 2 - 1) * delta, trou / 2 + marge, this.H - trou / 2 - marge); this.dernierY = centre;
    const mur: Mur = { x: this.L + 60 * u, haut: centre - trou / 2, bas: centre + trou / 2, id: this.idMur++ };
    this.murs.push(mur);
    this.courants.push({ x: mur.x + 280 * u, y: borne(centre + (this.c.rnd() - 0.5) * this.H * 0.26, 80 * u, this.H - 80 * u) });
    // un letchi précieux de temps en temps, au milieu du passage (3 par partie au plus)
    if (this.lSpawn < 3 && mur.id >= 4 && mur.id % 5 === 4 && this.c.rnd() < 0.85 && cadencePrecieux.demander()) { this.lSpawn++; this.letchis.push({ x: mur.x + this.mw() / 2, y: centre }); }
    this.prochainX = (430 + this.c.rnd() * 50) * u;
  }
  attraper(k: Courant) {
    k.pris = true; this.chaine++; this.chaineMax = Math.max(this.chaineMax, this.chaine); this.nCourants++; this.plane = 1.1; this.vy = Math.min(this.vy, -120 * this.u);
    const g = 25 * this.chaine; this.score += g; this.hud(); this.etoilesTest();
    this.c.kw.ev("bonne", k.x, k.y, { points: g }); this.c.sons.pop(Math.min(this.chaine, 9)); this.c.kw.joue("anneau", k.x, k.y, { intensite: 0.5 }); this.c.kw.joue("alizePei", this.px(), k.y, { intensite: 0.35 });
    this.c.fx.texte(this.chaine > 1 ? `Courant ×${this.chaine} · +${g}` : `+${g}`, k.x, k.y - 40 * this.u, "#bff3ff", 22);
    if (this.chaine === 4) this.c.kw.comboMax(k.x, k.y - 20, "FIOU !");
  }
  ramasser(q: Letchi) {
    q.pris = true; this.precieux++; this.score += 40; this.hud(); this.etoilesTest();
    this.c.kw.ev("pepite", q.x, q.y); this.c.kw.son("letchi"); this.c.fx.gerbe(q.x, q.y, "#ff5a4a", 16, 240, 2, 300); this.c.fx.etoiles(q.x, q.y, 10);
    this.c.fx.texte("Letchi précieux ! +40", q.x, q.y - 44 * this.u, "#ffd0c0", 22);
  }
  toucher(x: number, y: number) {
    if (this.choc > 0) return;
    this.coeurs--; this.choc = 1.2; this.chaine = 0; this.vy = -240 * this.u;
    this.c.kw.ev("erreur", x, y, { grave: true }); this.c.fx.secouer(0.3); this.c.sons.mauvais(); this.c.kw.onoma("PAF !", x, y - 30 * this.u, 0.6);
    this.c.fx.texte(this.coeurs > 0 ? "Courage, replane !" : "Le payanké se pose…", x + 40 * this.u, y - 40 * this.u, "#ffd0c0", 20); this.hud();
    if (this.coeurs <= 0) this.fin();
  }
  detruire() { this.fini = true; this.gSoleil = null; this.gBrume = null; }

  // ---------------------------------------------------------------- dessin
  dessiner(ctx: CanvasRenderingContext2D) {
    this.decor(ctx);
    for (const k of this.courants) if (!k.pris) this.anneau(ctx, k);
    for (const m of this.murs) { this.roc(ctx, m.x, 0, this.mw(), m.haut, true, m.id); this.roc(ctx, m.x, m.bas, this.mw(), this.H - m.bas, false, m.id); }
    this.canopee(ctx);
    for (const q of this.letchis) if (!q.pris) this.letchi(ctx, q);
    this.oiseau(ctx, this.px(), this.y);
    this.textes(ctx);
  }
  decor(ctx: CanvasRenderingContext2D) {
    const { L, H, u } = this, k = this.heure;
    // ciel : bleu océan le matin, jaune et orangé quand le score monte
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mix(CIEL_JOUR[0], CIEL_SOIR[0], k)); g.addColorStop(0.62, mix(CIEL_JOUR[1], CIEL_SOIR[1], k)); g.addColorStop(1, mix(CIEL_JOUR[2], CIEL_SOIR[2], k));
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    const sx = L * 0.8, sy = H * (0.2 + 0.22 * k), r = 120 * u;
    if (!this.gSoleil) { this.gSoleil = ctx.createRadialGradient(0, 0, 0, 0, 0, r); this.gSoleil.addColorStop(0, "rgba(255,246,200,0.95)"); this.gSoleil.addColorStop(0.25, "rgba(255,226,120,0.5)"); this.gSoleil.addColorStop(1, "rgba(255,226,120,0)"); }
    ctx.save(); ctx.translate(sx, sy); ctx.fillStyle = this.gSoleil; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.fillStyle = "#fff3c4"; ctx.beginPath(); ctx.arc(0, 0, 26 * u, 0, 7); ctx.fill(); ctx.restore();
    // nuages doux
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let i = 0; i < 4; i++) { const x = (((i * 0.31 + 0.1) * (L + 240) - this.dec * (0.02 + i * 0.008) - this.t * 6) % (L + 240) + (L + 240)) % (L + 240) - 120, y = H * (0.1 + i * 0.07), s = (22 + i * 6) * u;
      ctx.beginPath(); ctx.ellipse(x, y, s * 2.4, s * 0.8, 0, 0, 7); ctx.ellipse(x + s * 0.9, y - s * 0.4, s * 1.3, s * 0.75, 0, 0, 7); ctx.fill(); }
    // remparts lointains (falaises en gradins, bleu brumeux) avec leurs cascades
    this.falaise(ctx, this.dec * 0.08, H * 0.62, H * 0.2, 34 * u, mix([112, 150, 186], [150, 120, 150], k), 1.7);
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2.5 * u; ctx.lineCap = "round";
    for (const c of this.cascades) { const x = (((c * (L + 160) - this.dec * 0.08) % (L + 160)) + (L + 160)) % (L + 160) - 80; ctx.beginPath(); ctx.moveTo(x, this.cime(x + this.dec * 0.08, H * 0.62, H * 0.2, 34 * u, 1.7) + 4); ctx.lineTo(x, H * 0.78); ctx.stroke(); }
    this.falaise(ctx, this.dec * 0.16, H * 0.74, H * 0.14, 26 * u, mix([66, 112, 100], [104, 96, 110], k), 4.1);
    // forêt et champs de canne, avec des touches de rouge flamboyant
    this.collines(ctx, this.dec * 0.3, H * 0.85, H * 0.08, mix([52, 140, 84], [72, 130, 80], k), 2.2);
    ctx.fillStyle = "#e0402e";
    for (let i = 0; i < 12; i++) { const x = (((i * 97 + 30) * u - this.dec * 0.3) % (L + 160) + (L + 160)) % (L + 160) - 80, y = this.hauteurColline(x + this.dec * 0.3, H * 0.85, H * 0.08, 2.2) + 2 * u;
      ctx.beginPath(); ctx.arc(x, y, 6 * u, 0, 7); ctx.arc(x + 8 * u, y + 3 * u, 5 * u, 0, 7); ctx.arc(x - 7 * u, y + 4 * u, 4.5 * u, 0, 7); ctx.fill(); }
    // brume des Hauts
    if (!this.gBrume) { this.gBrume = ctx.createRadialGradient(0, 0, 0, 0, 0, 100); this.gBrume.addColorStop(0, "rgba(255,255,255,0.4)"); this.gBrume.addColorStop(1, "rgba(255,255,255,0)"); }
    for (let i = 0; i < 2; i++) { const x = (((i * 0.55 + 0.1) * (L + 400) - this.dec * 0.12 - this.t * 8) % (L + 400) + (L + 400)) % (L + 400) - 200;
      ctx.save(); ctx.translate(x, H * (0.6 + i * 0.1)); ctx.scale(3.2 * u, 0.7 * u); ctx.fillStyle = this.gBrume; ctx.fillRect(-100, -100, 200, 200); ctx.restore(); }
  }
  cime(x: number, base: number, amp: number, pas: number, g: number) {
    const v = Math.sin(x * 0.0042 + g) * 0.5 + Math.sin(x * 0.0113 + g * 2.1) * 0.3 + Math.sin(x * 0.0271 + g * 0.7) * 0.2;
    return base - amp * (0.5 + 0.5 * v);
  }
  falaise(ctx: CanvasRenderingContext2D, dec: number, base: number, amp: number, pas: number, couleur: string, g: number) {
    ctx.fillStyle = couleur; ctx.beginPath(); ctx.moveTo(-pas, this.H + 2);
    let ypre = 0;
    for (let x = -pas; x <= this.L + pas; x += pas) {
      const y = Math.round(this.cime(x + dec, base, amp, pas, g) / (pas * 0.2)) * pas * 0.2;   // gradins : parois verticales
      if (x === -pas) ctx.lineTo(x, y); else { ctx.lineTo(x, ypre); ctx.lineTo(x, y); } ypre = y;
    }
    ctx.lineTo(this.L + pas, this.H + 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(20,40,60,0.10)"; ctx.lineWidth = 2 * this.u; ctx.beginPath();
    for (let x = -pas; x <= this.L + pas; x += pas * 0.5) { const y = Math.round(this.cime(x + dec, base, amp, pas, g) / (pas * 0.2)) * pas * 0.2; ctx.moveTo(x, y + 6); ctx.lineTo(x, y + amp * 0.5); }
    ctx.stroke();
  }
  hauteurColline(x: number, base: number, amp: number, g: number) { return base - amp * (0.5 + 0.5 * Math.sin(x * 0.006 + g)) - amp * 0.4 * Math.sin(x * 0.017 + g * 2); }
  collines(ctx: CanvasRenderingContext2D, dec: number, base: number, amp: number, couleur: string, g: number) {
    ctx.fillStyle = couleur; ctx.beginPath(); ctx.moveTo(0, this.H + 2);
    for (let x = 0; x <= this.L + 20; x += 20) ctx.lineTo(x, this.hauteurColline(x + dec, base, amp, g));
    ctx.lineTo(this.L + 20, this.H + 2); ctx.closePath(); ctx.fill();
  }
  /** Premier plan : la canopée de la forêt, qui sert de sol. */
  canopee(ctx: CanvasRenderingContext2D) {
    const { L, H, u } = this, pas = 44 * u;
    ctx.fillStyle = "#1c5a37"; ctx.beginPath(); ctx.moveTo(0, H + 2);
    for (let x = -pas; x <= L + pas; x += pas) { const dx = x - (this.dec * 0.6 % pas), y = H - 24 * u - Math.abs(Math.sin((x + this.dec * 0.6 - dx) * 0.05 + Math.floor((this.dec * 0.6 + x) / pas) * 1.3)) * 10 * u; ctx.arc(dx, y + 22 * u, 28 * u, Math.PI, 0); }
    ctx.lineTo(L + pas, H + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2e7d4f";
    for (let x = -pas; x <= L + pas; x += pas) { const dx = x - (this.dec * 0.6 % pas); ctx.beginPath(); ctx.arc(dx + 10 * u, H - 8 * u, 24 * u, Math.PI, 0); ctx.fill(); }
    ctx.fillStyle = "#143f27"; ctx.fillRect(0, H - 6 * u, L, 8 * u);
  }
  /** Rempart : roche volcanique en colonnes, avec fougères et fleurs de flamboyant au bord du passage. */
  roc(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, haut: boolean, id: number) {
    if (h <= 0) return; const u = this.u;
    ctx.save(); ctx.translate(x, y);
    const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#4a3027"); g.addColorStop(0.45, "#7a5640"); g.addColorStop(1, "#3d261f");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,225,190,0.10)"; ctx.fillRect(w * 0.1, 0, w * 0.12, h);
    ctx.strokeStyle = "rgba(25,14,10,0.38)"; ctx.lineWidth = 2 * u; ctx.beginPath();
    for (let i = 1; i < 4; i++) { ctx.moveTo(w * i / 4, 0); ctx.lineTo(w * i / 4, h); }
    for (let yy = ((id * 17) % 46) * u; yy < h; yy += 46 * u) { ctx.moveTo(0, yy); ctx.lineTo(w, yy); }
    ctx.stroke();
    // végétation au bord du passage
    const bord = haut ? h : 0, s = haut ? -1 : 1, rnd = graine(id * 7919 + 13);
    ctx.fillStyle = "#2e7d4f";
    for (let i = 0; i <= 5; i++) { ctx.beginPath(); ctx.arc(w * i / 5, bord + s * -3 * u, (10 + rnd() * 7) * u, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#58ad5e";
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(w * (i + 0.5) / 5, bord - s * 4 * u, (6 + rnd() * 4) * u, 0, 7); ctx.fill(); }
    ctx.strokeStyle = "#2e7d4f"; ctx.lineWidth = 3 * u; ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) { const cx = w * (i + 0.5) / 4; ctx.beginPath(); ctx.moveTo(cx, bord); ctx.quadraticCurveTo(cx + (rnd() - 0.5) * 22 * u, bord + s * -16 * u, cx + (rnd() - 0.5) * 30 * u, bord + s * -26 * u); ctx.stroke(); }
    if (id % 2 === 0) { ctx.fillStyle = "#e0402e"; for (let i = 0; i < 3; i++) { const cx = w * (0.2 + rnd() * 0.6); ctx.beginPath(); ctx.arc(cx, bord + s * -10 * u, 4.5 * u, 0, 7); ctx.fill(); } ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(w * 0.5, bord + s * -12 * u, 2 * u, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  anneau(ctx: CanvasRenderingContext2D, k: Courant) {
    const u = this.u, p = 1 + Math.sin(this.t * 6 + k.x * 0.01) * 0.08, a = k.rate ? 0.28 : 1;
    ctx.save(); ctx.translate(k.x, k.y); ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(0, 0, 4 * u, 0, 0, 56 * u * p); g.addColorStop(0, "rgba(220,248,255,0.5)"); g.addColorStop(1, "rgba(220,248,255,0)");
    ctx.fillStyle = g; ctx.fillRect(-60 * u, -60 * u, 120 * u, 120 * u);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5 * u; ctx.beginPath(); ctx.ellipse(0, 0, 24 * u * p, 38 * u * p, 0, 0, 7); ctx.stroke();
    ctx.lineWidth = 2 * u; ctx.strokeStyle = "#bff3ff"; ctx.beginPath(); ctx.ellipse(0, 0, 14 * u * p, 24 * u * p, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 2.5 * u; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(30 * u + i * 6 * u, (i - 1) * 14 * u); ctx.lineTo(62 * u + i * 8 * u, (i - 1) * 14 * u); ctx.stroke(); }
    ctx.restore();
  }
  letchi(ctx: CanvasRenderingContext2D, q: Letchi) {
    const u = this.u, im = this.c.img("letchi-or"), s = 46 * u * (1 + Math.sin(this.t * 5) * 0.06);
    ctx.save(); ctx.translate(q.x, q.y + Math.sin(this.t * 3 + q.x * 0.02) * 4 * u);
    const g = ctx.createRadialGradient(0, 0, 4 * u, 0, 0, 40 * u); g.addColorStop(0, "rgba(255,214,90,0.6)"); g.addColorStop(1, "rgba(255,214,90,0)"); ctx.fillStyle = g; ctx.fillRect(-42 * u, -42 * u, 84 * u, 84 * u);
    if (im && im.complete && im.naturalWidth > 0) ctx.drawImage(im, -s / 2, -s / 2, s, s * (im.naturalHeight / im.naturalWidth));
    else { ctx.fillStyle = "#d8322a"; ctx.beginPath(); ctx.arc(0, 0, 16 * u, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  /** Le payanké : illustrations de la bibliothèque (ailes ouvertes pour planer, ailes levées pour le coup d'aile). */
  oiseau(ctx: CanvasRenderingContext2D, x: number, y: number) {
    if (this.choc > 0 && Math.floor(this.t * 16) % 2 === 0) return;
    const u = this.u, rot = borne(this.vy / (900 * u), -0.4, 0.5), haut = this.flap > 0;
    const im = this.c.img(haut ? "ppq-bat" : "ppq-vol"), W = (haut ? 104 : 132) * u;
    ctx.save(); ctx.translate(x, y); ctx.rotate(this.attente ? 0 : rot);
    if (im && im.complete && im.naturalWidth > 0) {
      const h = W * (im.naturalHeight / im.naturalWidth), ax = haut ? 0.6 : 0.6, ay = haut ? 0.56 : 0.5;
      ctx.shadowColor = "rgba(20,40,70,0.25)"; ctx.shadowBlur = 6 * u; ctx.shadowOffsetY = 3 * u;
      ctx.drawImage(im, -W * ax, -h * ay, W, h);
    } else this.oiseauSecours(ctx);
    ctx.restore();
    if (this.plane > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, this.plane) * 0.8; ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3 * u; ctx.lineCap = "round"; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 44 * u - i * 14 * u, y + 14 * u + i * 8 * u); ctx.lineTo(x - 78 * u - i * 14 * u, y + 14 * u + i * 8 * u); ctx.stroke(); } ctx.restore(); }
  }
  /** Dessin de secours si l'illustration n'est pas encore chargée : oiseau blanc, brins blancs, bec jaune. */
  oiseauSecours(ctx: CanvasRenderingContext2D) {
    const u = this.u, bat = Math.sin(this.t * 14) * (this.vy < 0 ? 16 : 5);
    ctx.strokeStyle = "#e9eef2"; ctx.lineWidth = 2.5 * u; ctx.beginPath(); ctx.moveTo(-18 * u, 2 * u); ctx.quadraticCurveTo(-48 * u, 10 * u + bat * 0.3, -78 * u, 20 * u); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-18 * u, 4 * u); ctx.quadraticCurveTo(-46 * u, 14 * u, -72 * u, 30 * u); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(0, 0, 24 * u, 12 * u, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4 * u, -2 * u); ctx.quadraticCurveTo(-10 * u, (-30 - bat) * u, 8 * u, (-34 - bat) * u); ctx.quadraticCurveTo(10 * u, -14 * u, 8 * u, -2 * u); ctx.fill();
    ctx.beginPath(); ctx.arc(20 * u, -4 * u, 9 * u, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffb000"; ctx.beginPath(); ctx.moveTo(27 * u, -6 * u); ctx.lineTo(40 * u, -3 * u); ctx.lineTo(27 * u, 0); ctx.fill();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(22 * u, -6 * u, 2.4 * u, 0, 7); ctx.fill(); ctx.fillRect(14 * u, -7 * u, 6 * u, 2 * u);
  }
  textes(ctx: CanvasRenderingContext2D) {
    const { L, H, u } = this;
    if (this.attente || this.t < 4) {
      ctx.save(); ctx.globalAlpha = this.attente ? 1 : Math.min(1, 4 - this.t);
      consigne(ctx, "Touche pour battre des ailes. Passe dans les anneaux de vent.", L / 2, Math.max(150 * u, H * 0.24), Math.min(17, L / 24), Math.min(L - 120, 420)); ctx.restore();
    }
    if (this.faitVie > 0 && this.faitTexte) {
      const a = Math.min(1, this.faitVie * 2, (5 - this.faitVie) * 3);
      ctx.save(); ctx.globalAlpha = a; ctx.font = `800 ${Math.round(14 * Math.min(1.2, u))}px Nunito, system-ui, sans-serif`;
      const t = "Lé vré ! " + this.faitTexte, w = Math.min(L - 120, ctx.measureText(t).width + 36), h = 34 * u, x = L / 2 - w / 2, y = H - 70 * u;
      ctx.fillStyle = "rgba(20,30,50,0.62)"; arrondi(ctx, x, y, w, h, h / 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(t, L / 2, y + h / 2 + 1, w - 20); ctx.restore();
    }
    if (this.chaine >= 4) texteContour(ctx, `Chaîne ×${this.chaine}`, L / 2, H * 0.3, 18, "#fff6b0");
  }
}

const def: DefJeu = {
  id: "paille-en-queue-glide",
  titre: "Paille-en-queue Glide",
  accroche: "Plane avec le payanké le long des remparts et chaîne les courants d'air.",
  regles: ["Touche pour battre des ailes.", "Passe entre les remparts sans les toucher.", "Chaîne les anneaux de vent et ramasse les letchis précieux."],
  modes: {
    trankil: ["Touche pour battre des ailes.", "Cinq cœurs et de larges passages entre les remparts.", "Les anneaux de vent te font planer. Les letchis précieux rapportent des letchis."],
    probleme: ["Touche pour battre des ailes.", "Trois cœurs et des passages plus étroits.", "Plus la chaîne d'anneaux est longue, plus elle rapporte. Garde le rythme !"],
  },
  themeFx: "oiseaux",
  niveaux: 0,
  theme: THEMES.lagon,
  images: { "ppq-vol": "/jeux-3d/marche-des-jus-v2/paille-en-queue.webp", "ppq-bat": "/jeux/gardiens/payanke.webp" },
  creer: (c, n) => new Glide(c, n),
  progression: P.progression,
};
export default def;
