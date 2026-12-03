// Cyclone Alerte : l'alerte monte, la case doit être prête. Prépare-la avant la première vague, profite de l'accalmie de l'œil, puis tiens bon.
import { type Contexte, type DefJeu, type Jeu, THEMES, arrondi, texteContour } from "../commun/moteur2d";
import { creerProgression, etoiles3, disposition, bouton, dedans, emoji, borne, consigne } from "../commun/action-pei";

type Tache = { id: string; ic: string; nom: string; duree: number; poids: number; place: [number, number] };
const TACHES: Tache[] = [
  { id: "toit", ic: "🏠", nom: "Attacher la toiture", duree: 4, poids: 3, place: [0.5, 0.22] },
  { id: "volets", ic: "🪟", nom: "Fermer les volets", duree: 2.5, poids: 3, place: [0.3, 0.5] },
  { id: "jardin", ic: "🪴", nom: "Rentrer le jardin", duree: 2, poids: 2, place: [0.82, 0.72] },
  { id: "eau", ic: "💧", nom: "Stocker l'eau", duree: 2, poids: 2, place: [0.15, 0.78] },
  { id: "lampe", ic: "🔦", nom: "Lampe et radio", duree: 1.5, poids: 2, place: [0.7, 0.5] },
  { id: "vivres", ic: "🥫", nom: "Vivres et papiers", duree: 2, poids: 1, place: [0.5, 0.8] },
];
const FAITS = [
  { titre: "La saison cyclonique", texte: "À La Réunion, la saison des cyclones va de novembre à avril, pendant l'été austral." },
  { titre: "Les niveaux d'alerte", texte: "La préfecture annonce la pré-alerte, puis l'alerte orange, l'alerte rouge et enfin l'alerte violette, la plus forte, où l'on ne sort plus." },
  { titre: "L'œil du cyclone", texte: "Au passage de l'œil, le vent tombe et le ciel s'éclaircit. C'est une accalmie trompeuse : le vent revient de l'autre côté, il ne faut pas sortir." },
  { titre: "Se préparer à l'avance", texte: "On prépare son kit avant la saison : eau, vivres, lampe, radio à piles, papiers et médicaments importants." },
  { titre: "Ce qui s'envole", texte: "Au moment de l'alerte, on rentre ou on attache tout ce que le vent peut emporter : chaises, pots, tôles, bâches." },
  { titre: "Entraide", texte: "Beaucoup de familles aident un voisin âgé à fermer ses volets avant l'alerte. L'entraide fait partie de la culture créole." },
];
const DEFIS = [
  { txt: "Sauve toute la case", cle: "intact", cible: 6 },
  { txt: "Sécurise 4 éléments avant la première vague", cle: "prets", cible: 4 },
  { txt: "Réussis 2 préparations dans la journée", cle: "parties", cible: 2 },
];
const P = creerProgression("cyclone-alerte", "Carnet du cyclone", DEFIS, FAITS, "🌀");

class Cyclone implements Jeu {
  L: number; H: number; pb: boolean; z: ReturnType<typeof disposition>;
  phase: "prep" | "vague1" | "oeil" | "vague2" | "fin" = "prep"; t = 0; tPhase: number; faits = new Set<string>(); perdus = new Set<string>(); courant: { id: string; reste: number } | null = null; prets = 0; fini = false; score = 0; vent = 0; tVague = 0; sec = -1; prepare = 0; partis: { x: number; y: number; vx: number; vy: number; ic: string }[] = [];
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.z = disposition(this.L, this.H, 6, 2, 2);
    this.tPhase = this.dureePrep(); this.hud();
  }
  dureePrep() { return Math.max(9, (this.pb ? 15 : 20) - this.niveau * 0.8); }
  hud() { const nom = this.phase === "prep" ? "Pré-alerte" : this.phase === "oeil" ? "L'œil : accalmie" : this.phase === "fin" ? "Terminé" : "Alerte violette"; this.c.hud({ score: this.score, temps: this.phase === "prep" || this.phase === "oeil" ? Math.max(0, this.tPhase) : undefined, objectif: `${this.faits.size}/6 prêts`, info: nom }); }
  redim(L: number, H: number) { this.L = L; this.H = H; this.z = disposition(L, H, 6, 2, 2); }
  down(x: number, y: number) {
    if (this.fini || (this.phase !== "prep" && this.phase !== "oeil") || this.courant) return;
    const i = this.z.boutons.findIndex((b) => dedans(b, x, y)); if (i < 0) return; const t = TACHES[i];
    if (this.faits.has(t.id) || this.perdus.has(t.id)) { this.c.fx.texte("Déjà fait", x, y - 20, "#ffd0c0", 15); return; }
    this.c.sons.clic(); this.courant = { id: t.id, reste: t.duree * (this.phase === "oeil" ? 0.8 : 1) * (this.pb ? 1.15 : 1) };
  }
  vague(f: number) {
    this.vent = 1; this.tVague = 3.4;
    for (const t of TACHES) {
      if (this.perdus.has(t.id)) continue;
      const risque = this.faits.has(t.id) ? 0.04 * f : (0.55 + 0.08 * Math.min(8, this.niveau)) * f;
      if (this.c.rnd() < risque) { this.perdus.add(t.id); this.faits.delete(t.id); const p = this.pos(t); this.partis.push({ x: p.x, y: p.y, vx: 120 + this.c.rnd() * 200, vy: -80 - this.c.rnd() * 120, ic: t.ic }); this.c.kw.ev("erreur", p.x, p.y, { grave: true }); this.c.fx.texte(`${t.nom} : emporté`, p.x, p.y - 20, "#ffd0c0", 15); }
    }
    this.c.fx.secouer?.(0.6);
  }
  pos(t: Tache) { const s = this.z.scene; return { x: s.x + s.w * t.place[0], y: s.y + s.h * (0.15 + 0.7 * t.place[1]) }; }
  maj(dt: number) {
    if (this.fini) return; this.t += dt; this.tPhase -= dt;
    if (this.vent > 0) this.vent = Math.max(0, this.vent - dt / this.tVague);
    for (const p of this.partis) { p.x += p.vx * dt; p.y += p.vy * dt; }
    if (this.courant) { this.courant.reste -= dt; if (this.courant.reste <= 0) { const t = TACHES.find((q) => q.id === this.courant!.id)!; this.faits.add(t.id); if (this.phase === "prep") this.prets++; const p = this.pos(t); this.score += t.poids * 40; this.c.kw.ev("bonne", p.x, p.y, { points: t.poids * 40 }); this.c.sons.pop(this.faits.size); this.c.fx.texte("Sécurisé", p.x, p.y - 24, "#bfffc8", 17); this.courant = null; this.hud(); } }
    if (this.tPhase <= 0) {
      if (this.phase === "prep") { this.courant = null; this.phase = "vague1"; this.tPhase = 3.5; this.vague(1); }
      else if (this.phase === "vague1") { this.phase = "oeil"; this.tPhase = this.pb ? 5 : 7; this.c.fx.texte("L'œil : une courte accalmie", this.L / 2, 150, "#fff", 20); }
      else if (this.phase === "oeil") { this.courant = null; this.phase = "vague2"; this.tPhase = 3.5; this.vague(1.25); }
      else if (this.phase === "vague2") { this.phase = "fin"; this.finir(); }
      this.hud();
    }
    const sec = Math.ceil(this.tPhase); if (sec !== this.sec) { this.sec = sec; this.hud(); }
  }
  finir() {
    this.fini = true; const n = this.faits.size, besoin = Math.min(5, 3 + Math.floor(this.niveau / 3)), ok = n >= besoin;
    this.score += n * 60;
    const b = P.bilan(this.score, { intact: n, prets: this.prets, parties: ok ? 1 : 0 }, this.c.rnd);
    this.c.fin({ gagne: ok, score: this.score, etoiles: ok ? etoiles3(n, [besoin, Math.min(6, besoin + 1), 6]) : 0, lignes: [`${n} élément${n > 1 ? "s" : ""} sur 6 ont tenu face au cyclone.`, ok ? "La case a résisté, la famille est en sécurité." : "Il fallait sécuriser plus de choses avant la première vague : commence par la toiture et les volets.", ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, z = this.z, s = z.scene, danger = this.phase === "prep" ? borne(1 - this.tPhase / this.dureePrep(), 0, 1) : 1;
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, this.phase === "oeil" ? "#9ad0e8" : danger > 0.8 ? "#3a3a5a" : "#7a9ab0"); bg.addColorStop(1, this.phase === "oeil" ? "#5aa8a0" : "#4a6a70"); ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    ctx.save(); ctx.translate(this.vent > 0 ? Math.sin(this.t * 50) * 4 * this.vent : 0, 0);
    ctx.fillStyle = "#3f7a48"; ctx.fillRect(s.x, s.y + s.h * 0.62, s.w, s.h * 0.38);
    // case créole
    const hx = s.x + s.w * 0.2, hw = s.w * 0.6, hy = s.y + s.h * 0.22, hh = s.h * 0.4;
    ctx.fillStyle = "#f4d9a8"; ctx.fillRect(hx, hy + hh * 0.3, hw, hh * 0.7); ctx.fillStyle = this.faits.has("toit") ? "#c86a4a" : this.perdus.has("toit") ? "#8a4a3a" : "#e0884a"; ctx.beginPath(); ctx.moveTo(hx - 12, hy + hh * 0.34); ctx.lineTo(hx + hw / 2, hy - 6); ctx.lineTo(hx + hw + 12, hy + hh * 0.34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = this.faits.has("volets") ? "#3a7ab8" : "#fff"; ctx.fillRect(hx + hw * 0.12, hy + hh * 0.5, hw * 0.22, hh * 0.3); ctx.fillRect(hx + hw * 0.66, hy + hh * 0.5, hw * 0.22, hh * 0.3);
    ctx.fillStyle = "#8a5a3a"; ctx.fillRect(hx + hw * 0.43, hy + hh * 0.52, hw * 0.14, hh * 0.48);
    for (const t of TACHES) { const p = this.pos(t), ok = this.faits.has(t.id), perdu = this.perdus.has(t.id); emoji(ctx, t.ic, p.x, p.y, Math.min(34, s.w * 0.1), 0, perdu ? 0.25 : 1); if (ok) emoji(ctx, "✅", p.x + 16, p.y - 14, 16); if (this.courant?.id === t.id) { const tt = TACHES.find((q) => q.id === t.id)!; ctx.strokeStyle = "#ffe066"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - this.courant.reste / (tt.duree * (this.phase === "oeil" ? 0.8 : 1) * (this.pb ? 1.15 : 1)))); ctx.stroke(); } }
    ctx.restore();
    for (const p of this.partis) emoji(ctx, p.ic, p.x, p.y, 28, this.t * 6);
    if (this.vent > 0) { ctx.strokeStyle = `rgba(255,255,255,${0.5 * this.vent})`; ctx.lineWidth = 2; for (let i = 0; i < 18; i++) { const y = ((i * 53 + this.t * 400) % (H + 40)) - 20, x = (i * 97 + this.t * 900) % (L + 100); ctx.beginPath(); ctx.moveTo(x - 80, y); ctx.lineTo(x, y + 6); ctx.stroke(); } }
    z.boutons.forEach((b, i) => { const t = TACHES[i], fait = this.faits.has(t.id), perdu = this.perdus.has(t.id), actif = !fait && !perdu && (this.phase === "prep" || this.phase === "oeil") && !this.courant; bouton(ctx, b, `${t.ic} ${t.nom}`, { fond: fait ? "#9fe0a8" : perdu ? "#e0c0b8" : "#ffe08a", actif: actif || fait || perdu, taille: 14, appui: this.courant?.id === t.id ? 1 : 0 }); });
    if (this.phase === "prep" && this.t < 7) { ctx.save(); ctx.globalAlpha = Math.min(1, 7 - this.t); consigne(ctx, "Sécurise la case avant la première vague", this.z.scene.x + this.z.scene.w / 2, Math.max(140, H * 0.2), Math.min(16, L / 24), this.z.scene.w - 24); ctx.restore(); }
    if (this.phase === "vague1" || this.phase === "vague2") texteContour(ctx, this.phase === "vague1" ? "Première vague !" : "Deuxième vague !", L / 2, Math.max(150, H * 0.24), 24, "#fff");
  }
}
const def: DefJeu = {
  id: "cyclone-alerte", titre: "Cyclone Alerte", accroche: "Prépare ta case avant l'arrivée du cyclone.",
  regles: ["L'alerte monte : touche une tâche pour la faire.", "Ce qui n'est pas sécurisé peut être emporté.", "Profite de l'œil du cyclone pour finir."],
  modes: {
    trankil: ["Touche une tâche pour sécuriser la case.", "Tu as un peu plus de temps.", "Commence par la toiture et les volets."],
    probleme: ["Touche une tâche pour sécuriser la case.", "Le temps est plus court.", "Les vagues sont plus fortes."],
  },
  themeFx: "volcan", niveaux: 8, theme: THEMES.nuit, creer: (c, n) => new Cyclone(c, n), progression: P.progression,
};
export default def;
