// Oussa i lé ? : retrouver un lieu de La Réunion sur la carte, en chaud / froid.
// Jeu refait (KwFX) : deux modes, 10 niveaux à thème, carte aquarelle, flèche et cercle d'aide, carnet de tampons.
import { type Contexte, type DefJeu, type Jeu, type Progression, THEMES, arrondi, melanger, texteContour } from "../commun/moteur2d";
import { paragraphe, panneau, POLICE } from "../commun/texte";
import { dessinerBouton, dans, type Bouton } from "../commun/dessins";
import D from "../serie2/donnees";

type Lieu = (typeof D.lieux)[number];
const COTE = D.cote as unknown as [number, number][];
const LAT0 = -21.13, KX = Math.cos((LAT0 * Math.PI) / 180);
const KM_PAR_DEGRE = 111.32;
const lats = COTE.map((p) => p[0]), lons = COTE.map((p) => p[1]);
const B = { latMin: Math.min(...lats), latMax: Math.max(...lats), lonMin: Math.min(...lons), lonMax: Math.max(...lons) };

function km(a: [number, number], b: [number, number]) {
  const r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
const NIVEAUX_CHAUD: [number, string, string][] = [[6, "Brûlant !", "#ff3a1a"], [12, "Chaud", "#ff8a1a"], [20, "Tiède", "#ffd23a"], [30, "Froid", "#6ac8ff"], [999, "Glacé…", "#3a7aff"]];
// Rayon (en km) du cercle « c'est dans cette zone » après chaque essai raté : il se resserre à chaque fois.
const RAYONS_ZONE = [22, 14, 9, 6, 4.5, 4.5, 4.5, 4.5, 4.5];
const DOIGT_PX = 18;   // un doigt couvre au moins ce rayon sur l'écran : la victoire n'est jamais plus fine que lui

// ------------------------------------------------------------------ niveaux à thème
type Niveau = { nom: string; emoji: string; lieux: string[]; nouveau: string };
const NIVEAUX: Niveau[] = [
  { nom: "Mon premier tour", emoji: "🧭", lieux: ["Le Piton des Neiges", "Le Barachois et le Jardin de l'État", "Le front de mer de Saint-Pierre"], nouveau: "Nouveauté : une flèche te montre la direction du lieu." },
  { nom: "Les trois cirques", emoji: "⛰️", lieux: ["Cilaos", "Salazie", "La Nouvelle, dans Mafate"], nouveau: "Nouveauté : les cirques sont dessinés sur la carte." },
  { nom: "Le volcan", emoji: "🌋", lieux: ["Le cratère Dolomieu", "Le Pas de Bellecombe", "La Cité du Volcan", "Notre-Dame-des-Laves"], nouveau: "Nouveauté : le volcan s'éveille sur la carte." },
  { nom: "Plages et lagons", emoji: "🏖️", lieux: ["La plage de Grand Anse", "Manapany-les-Bains", "Le lagon de l'Hermitage", "Kélonia"], nouveau: "Nouveauté : plus le lieu est près, plus le son monte." },
  { nom: "Les cascades", emoji: "💧", lieux: ["La cascade Niagara", "La cascade de Grand Galet", "L'Anse des Cascades", "Le Trou de Fer"], nouveau: "Nouveauté : la tolérance est un peu plus fine." },
  { nom: "Villages des Hauts", emoji: "🏡", lieux: ["Hell-Bourg", "Grand Coude", "La Plaine-des-Palmistes", "L'Entre-Deux"], nouveau: "Nouveauté : des villages proches les uns des autres." },
  { nom: "Patrimoine", emoji: "🏛️", lieux: ["Stella Matutina", "Le musée de Villèle", "Le cimetière marin de Saint-Paul"], nouveau: "Nouveauté : le cercle d'aide reste, mais la flèche s'en va." },
  { nom: "Belvédères dans la brume", emoji: "☁️", lieux: ["Le Maïdo", "Le belvédère de Takamaka", "Grand Étang", "La Plaine des Sables"], nouveau: "Nouveauté : un brouillard cache la carte, il se lève à chaque essai." },
  { nom: "Nuit sur l'île", emoji: "🌙", lieux: ["Grand Bassin", "La plage de l'Étang-Salé", "Le bassin La Paix", "Le temple du Colosse", "Le Cap Méchant"], nouveau: "Nouveauté : la nuit tombe, les lucioles t'accompagnent." },
  { nom: "Le grand tour", emoji: "🏆", lieux: [], nouveau: "Six lieux tirés au hasard dans toute l'île. Bonne chance !" },
];
export const NB_NIVEAUX = NIVEAUX.length;
const lieuParNom = (nom: string) => D.lieux.find((l) => l.nom === nom);

// ------------------------------------------------------------------ progression : carnet de tampons, boussoles, défi du jour
const CLE = "oussa_v1";
type Sauvegarde = { boussoles: number; tampons: string[]; amelio: { jumelles: number; sac: number }; defi: { date: string; k: number; n: number; fait: boolean } | null };
let save: Sauvegarde = { boussoles: 0, tampons: [], amelio: { jumelles: 0, sac: 0 }, defi: null };
function charger() { try { const v = JSON.parse(localStorage.getItem(CLE) || "null"); if (v) save = { ...save, ...v, amelio: { ...save.amelio, ...(v.amelio || {}) } }; } catch { /* rien */ } }
function sauver() { try { localStorage.setItem(CLE, JSON.stringify(save)); } catch { /* rien */ } }
if (typeof window !== "undefined") charger();
const AMELIOS = [
  { id: "jumelles", ic: "🔭", nom: "Jumelles", txt: "Le cercle d'aide est un peu plus serré.", prix: [8, 20] },
  { id: "sac", ic: "🎒", nom: "Bon sac de voyage", txt: "Un essai de plus à chaque lieu.", prix: [10, 25] },
] as const;
const DEFIS = [
  { type: "trouves", cible: 4, txt: (n: number) => `Trouve ${n} lieux dans la journée` },
  { type: "premier", cible: 2, txt: (n: number) => `Trouve ${n} lieux du premier coup` },
  { type: "etoiles3", cible: 1, txt: () => "Gagne 3 étoiles à un niveau" },
] as const;
function defiDuJour() {
  const d = new Date(), cle = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  if (!save.defi || save.defi.date !== cle) { save.defi = { date: cle, k: (d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % DEFIS.length, n: 0, fait: false }; sauver(); }
  return { ...DEFIS[save.defi.k], n: save.defi.n, fait: save.defi.fait };
}
/** Fait avancer le défi du jour ; renvoie true quand il vient d'être réussi (+5 boussoles). */
function avancerDefi(type: string, n = 1): boolean {
  const d = defiDuJour();
  if (d.type !== type || d.fait || !save.defi) return false;
  save.defi.n += n;
  if (save.defi.n >= d.cible) { save.defi.fait = true; save.boussoles += 5; sauver(); return true; }
  sauver(); return false;
}
const progression: Progression = {
  monnaie: () => `${save.boussoles} 🧭`,
  defi: () => { const d = defiDuJour(); return d.fait ? `Défi du jour réussi : ${d.txt(d.cible)}` : `Défi du jour : ${d.txt(d.cible)} (${d.n}/${d.cible}) · +5 🧭`; },
  boutique: () => AMELIOS.map((a) => { const n = save.amelio[a.id], prix = n < a.prix.length ? a.prix[n] : null; return { id: a.id, ic: a.ic, nom: a.nom, txt: a.txt, niveau: n, max: a.prix.length, prix, peut: prix != null && save.boussoles >= prix }; }),
  acheter: (id) => { const a = AMELIOS.find((x) => x.id === id); if (!a) return false; const n = save.amelio[a.id]; if (n >= a.prix.length || save.boussoles < a.prix[n]) return false; save.boussoles -= a.prix[n]; save.amelio[a.id]++; sauver(); return true; },
  carnet: () => ({ titre: "Carnet de voyage péi : un tampon par lieu trouvé", total: D.lieux.length, pages: D.lieux.map((l) => (save.tampons.includes(l.nom) ? `${l.nom}. ${l.info}` : null)) }),
};

// ------------------------------------------------------------------ repères de la carte (cachés quand ce sont eux qu'on cherche)
type Repere = { t: string; lat: number; lon: number; al: CanvasTextAlign; dx: number; dy: number; cache: RegExp };
const REPERES: Repere[] = [
  { t: "Saint-Denis", lat: -20.882, lon: 55.45, al: "left", dx: 8, dy: -4, cache: /Barachois|Jardin/ },
  { t: "Saint-Pierre", lat: -21.339, lon: 55.478, al: "left", dx: 8, dy: 10, cache: /Saint-Pierre/ },
  { t: "Saint-Paul", lat: -21.01, lon: 55.27, al: "left", dx: 7, dy: 12, cache: /Saint-Paul/ },
  { t: "Mafate", lat: -21.06, lon: 55.42, al: "right", dx: -6, dy: -2, cache: /Mafate|Maïdo/ },
  { t: "Salazie", lat: -21.03, lon: 55.535, al: "left", dx: 6, dy: -6, cache: /Salazie|Hell-Bourg/ },
  { t: "Cilaos", lat: -21.14, lon: 55.455, al: "right", dx: -6, dy: 8, cache: /Cilaos/ },
  { t: "Piton des Neiges", lat: -21.099, lon: 55.478, al: "center", dx: 0, dy: -12, cache: /Piton des Neiges/ },
  { t: "Piton de la Fournaise", lat: -21.244, lon: 55.709, al: "center", dx: 0, dy: 26, cache: /Dolomieu|Bellecombe|Volcan|Fournaise/ },
];

type Touche = { lat: number; lon: number; d: number; t: number; cap: number };
type Zone = { lat: number; lon: number; r: number };

class Oussa implements Jeu {
  L: number; H: number;
  lieux: Lieu[]; i = 0;
  touches: Touche[] = []; zone: Zone | null = null; aff: Zone | null = null; etat: "cherche" | "trouve" | "rate" = "cherche";
  carte = { x: 0, y: 0, w: 0, h: 0 };
  score = 0; trouves = 0; premiers = 0; essaisTotal = 0; fini = false; temps = 0;
  essais: number; tolBase: number; fleche: boolean; lignes: string[] = [];
  intro: string; introT = 0; lucioles = false;
  fond: HTMLCanvasElement | null = null; fondPad = 0;
  suite: Bouton = { x: 0, y: 0, w: 200, h: 54, texte: "Continuer", actif: true, appui: 0, couleur: "#2e8a4a" };
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H;
    const n = Math.min(NIVEAUX.length, Math.max(1, niveau)), def = NIVEAUX[n - 1];
    const sac = save.amelio.sac;
    this.essais = (c.mode === "probleme" ? 6 : 8) + sac;
    // tolérance : large au début en mode tranquille, fine ensuite ; en mode problème, toujours fine
    this.tolBase = c.mode === "probleme" ? 3 : n <= 2 ? 5 : n <= 6 ? 4 : 3;
    this.fleche = c.mode !== "probleme" && n <= 6;
    this.lieux = (n === NIVEAUX.length ? melanger(D.lieux.slice(), c.rnd).slice(0, 6) : def.lieux.map(lieuParNom).filter((l): l is Lieu => !!l));
    this.intro = def.nouveau; this.introT = 6;
    this.disposer(); this.hud();
  }
  get lieu() { return this.lieux[this.i]; }
  get theme() { return NIVEAUX[Math.min(NIVEAUX.length, Math.max(1, this.niveau)) - 1]; }
  get pxParKm() { return this.carte.w / ((B.lonMax - B.lonMin) * KM_PAR_DEGRE * KX); }
  /** Tolérance réelle en km : jamais plus fine qu'un doigt. */
  get tol() { return Math.max(this.tolBase, DOIGT_PX / this.pxParKm); }
  get cote() { return this.L > this.H * 1.5; }
  get xPanneau() { return this.cote ? 12 : (this.L - this.wPanneau) / 2; }
  get wPanneau() { return this.cote ? Math.min(this.L * 0.36, 330) : Math.min(this.L - 30, 560); }
  get yPanneau() { return this.cote ? 8 : this.H * 0.065; }
  get hPanneau() { return this.cote ? Math.max(150, this.H * 0.55) : this.H * 0.17; }
  hud() { this.c.hud({ score: this.score, objectif: `${this.theme.emoji} Lieu ${Math.min(this.i + 1, this.lieux.length)}/${this.lieux.length}`, info: `${Math.max(0, this.essais - this.touches.length)} essais` }); }
  disposer() {
    // Paysage large : la consigne passe à gauche, la carte occupe la droite (sinon la carte devient minuscule).
    const cote = this.cote, top = cote ? 6 : this.H * 0.25, dispoH = cote ? this.H - 12 - 70 : this.H * 0.56, dispoW = cote ? this.L * 0.6 - 12 : this.L - 30, x0 = cote ? this.L * 0.4 : 15;
    const rw = (B.lonMax - B.lonMin) * KX, rh = B.latMax - B.latMin;
    const s = Math.min(dispoW / rw, dispoH / rh);
    this.carte = { w: rw * s, h: rh * s, x: x0 + (dispoW - rw * s) / 2, y: top + (dispoH - rh * s) / 2 };
    this.suite.x = this.L / 2 - this.suite.w / 2; this.suite.y = this.H - 76;
    this.fond = null;   // la carte aquarelle est redessinée à la nouvelle taille
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.disposer(); }
  vers(lat: number, lon: number) { const c = this.carte; return [c.x + ((lon - B.lonMin) / (B.lonMax - B.lonMin)) * c.w, c.y + ((B.latMax - lat) / (B.latMax - B.latMin)) * c.h] as const; }
  depuis(x: number, y: number) { const c = this.carte; return [B.latMax - ((y - c.y) / c.h) * (B.latMax - B.latMin), B.lonMin + ((x - c.x) / c.w) * (B.lonMax - B.lonMin)] as const; }
  /** Cercle qui contient toujours le lieu, mais jamais centré dessus : le centre bouge un peu à chaque essai. */
  nouvelleZone(k: number): Zone {
    const jum = 1 - 0.15 * save.amelio.jumelles;
    const r = Math.max(RAYONS_ZONE[Math.min(k, RAYONS_ZONE.length - 1)] * jum, this.tol * 1.4), off = r * 0.4, a = this.c.rnd() * Math.PI * 2, l = this.lieu;
    return { lat: l.lat + (Math.sin(a) * off) / KM_PAR_DEGRE, lon: l.lon + (Math.cos(a) * off) / (KM_PAR_DEGRE * Math.cos((l.lat * Math.PI) / 180)), r };
  }
  down(x: number, y: number) {
    if (this.fini) return;
    if (this.etat !== "cherche") { if (dans(x, y, this.suite)) { this.suite.appui = 1; this.suivant(); } return; }
    const c = this.carte;
    if (x < c.x - 10 || x > c.x + c.w + 10 || y < c.y - 10 || y > c.y + c.h + 10) return;
    const [lat, lon] = this.depuis(x, y), l = this.lieu;
    const d = km([lat, lon], [l.lat, l.lon]);
    const [tx, ty] = this.vers(l.lat, l.lon);
    this.touches.push({ lat, lon, d, t: 0, cap: Math.atan2(ty - y, tx - x) });
    if (d <= this.tol) {
      this.etat = "trouve"; this.trouves++; this.essaisTotal += this.touches.length;
      const premier = this.touches.length === 1; if (premier) this.premiers++;
      const gain = 100 + (this.essais - this.touches.length) * 30; this.score += gain;
      this.c.sons.victoire(); this.c.fx.etoiles(tx, ty, 28); this.c.fx.texte(`Trouvé ! +${gain}`, tx, ty - 30, "#ffe066", 26);
      this.c.kw.ev("trouve", tx, ty);
      if (/Dolomieu|Bellecombe|Volcan|Laves/.test(l.nom)) this.c.kw.joue("lavePei", tx, ty, { intensite: 0.8 });
      // carnet de tampons : un tampon par lieu, des boussoles, et le défi du jour
      const nouveau = !save.tampons.includes(l.nom);
      if (nouveau) save.tampons.push(l.nom);
      save.boussoles += nouveau ? (premier ? 2 : 1) : 0; sauver();
      if (nouveau) this.c.fx.texte("Tampon ajouté au carnet", tx, ty + 34, "#ffffff", 16);
      if (avancerDefi("trouves")) this.lignes.push("Défi du jour réussi ! +5 boussoles");
      if (premier && avancerDefi("premier")) this.lignes.push("Défi du jour réussi ! +5 boussoles");
    } else {
      const k = NIVEAUX_CHAUD.findIndex((v) => d < v[0]), n = NIVEAUX_CHAUD[k];
      this.c.fx.texte(n[1], x, y - 24, n[2], 22);
      // le son monte quand on se rapproche
      this.c.sons.pop(Math.max(0, 4 - k));
      if (k <= 1) this.c.kw.ev("bonne", x, y);
      this.zone = this.nouvelleZone(this.touches.length - 1);
      if (!this.aff) this.aff = { lat, lon, r: 40 };   // le premier cercle part de la touche et se resserre
      if (this.touches.length >= this.essais) { this.etat = "rate"; this.essaisTotal += this.essais + 2; this.c.sons.mauvais(); }
    }
    this.hud();
  }
  up() { this.suite.appui = 0; }
  suivant() {
    this.i++; this.touches = []; this.zone = this.aff = null; this.etat = "cherche";
    if (this.i >= this.lieux.length) {
      this.fini = true;
      const nb = this.lieux.length, moy = this.essaisTotal / nb, besoin = Math.ceil(nb * 0.6);
      const seuil = this.c.mode === "probleme" ? [2.5, 4] : [3, 5];
      const e = this.trouves < besoin ? (this.trouves > 0 ? 1 : 0) : this.trouves < nb ? 1 : moy <= seuil[0] ? 3 : moy <= seuil[1] ? 2 : 1;
      if (e === 3 && avancerDefi("etoiles3")) this.lignes.push("Défi du jour réussi ! +5 boussoles");
      if (e === 3) { save.boussoles += 3; sauver(); this.lignes.push("Trois étoiles : +3 boussoles"); }
      const dernier = this.lieux[nb - 1];
      this.c.fin({ gagne: this.trouves >= besoin, score: this.score, etoiles: e, lignes: this.lignes, savoir: { titre: `Le saviez-vous ? ${dernier.nom}`, texte: dernier.info } });
      return;
    }
    this.hud();
  }
  maj(dt: number) {
    this.temps += dt; this.introT = Math.max(0, this.introT - dt); for (const t of this.touches) t.t += dt;
    // le cercle affiché glisse doucement vers sa nouvelle position et son nouveau rayon
    if (this.zone && this.aff) { const k = 1 - Math.exp(-5 * dt); this.aff.lat += (this.zone.lat - this.aff.lat) * k; this.aff.lon += (this.zone.lon - this.aff.lon) * k; this.aff.r += (this.zone.r - this.aff.r) * k; }
    if (this.niveau === 9 && !this.lucioles && this.temps > 1.5) { this.lucioles = true; this.c.kw.lucioles(8); }
  }
  ile(ctx: CanvasRenderingContext2D) {
    const pts = COTE.map((p) => this.vers(p[0], p[1]));
    ctx.beginPath();
    const mid = (a: readonly number[], b: readonly number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m0 = mid(pts[pts.length - 1], pts[0]); ctx.moveTo(m0[0], m0[1]);
    pts.forEach((p, k) => { const m = mid(p, pts[(k + 1) % pts.length]); ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]); });
    ctx.closePath();
  }
  /** Carte aquarelle dessinée une seule fois (mer, île, relief, cirques) puis recopiée à chaque image. */
  construireFond() {
    const c = this.carte, pad = Math.max(6, Math.min(16, (this.L - c.w) / 2 - 4)), dpr = Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1);
    const W = c.w + pad * 2, Ht = c.h + pad * 2;
    const cv = document.createElement("canvas"); cv.width = Math.ceil(W * dpr); cv.height = Math.ceil(Ht * dpr);
    const ctx = cv.getContext("2d"); if (!ctx) return;
    ctx.scale(dpr, dpr); ctx.translate(pad - c.x, pad - c.y);
    // mer : dégradé de lagon et grandes vagues douces
    const mer = ctx.createLinearGradient(0, c.y - pad, 0, c.y + c.h + pad);
    mer.addColorStop(0, "#7fd6ee"); mer.addColorStop(0.5, "#35b0d2"); mer.addColorStop(1, "#1f86b0");
    arrondi(ctx, c.x - pad, c.y - pad, W, Ht, 22); ctx.fillStyle = mer; ctx.fill();
    ctx.save(); arrondi(ctx, c.x - pad, c.y - pad, W, Ht, 22); ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2;
    for (let k = 0; k < 14; k++) {
      const y = c.y - pad + (k + 0.5) * (Ht / 14);
      ctx.beginPath(); for (let x = c.x - pad; x <= c.x + c.w + pad; x += 14) ctx.lineTo(x, y + Math.sin(x * 0.05 + k * 1.7) * 3);
      ctx.stroke();
    }
    ctx.restore();
    // halo du lagon, puis île
    ctx.save(); ctx.lineJoin = "round";
    this.ile(ctx); ctx.strokeStyle = "rgba(190,250,255,0.28)"; ctx.lineWidth = 22; ctx.stroke();
    this.ile(ctx); ctx.strokeStyle = "rgba(255,255,255,0.32)"; ctx.lineWidth = 11; ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.shadowColor = "rgba(0,40,80,0.35)"; ctx.shadowBlur = 16;
    this.ile(ctx);
    const [gx, gy] = this.vers(-21.12, 55.52);
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, c.w * 0.62);
    g.addColorStop(0, "#5f8a3e"); g.addColorStop(0.5, "#4f9c44"); g.addColorStop(1, "#9bd067"); ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    // relief et cirques, en taches d'aquarelle posées sur l'île
    ctx.save(); this.ile(ctx); ctx.clip();
    const tache = (la: number, lo: number, rKm: number, col: string) => {
      const [x, y] = this.vers(la, lo), rr = rKm * this.pxParKm;
      const gg = ctx.createRadialGradient(x, y, 0, x, y, rr); gg.addColorStop(0, col); gg.addColorStop(0.7, col.replace(/[\d.]+\)$/, "0.18)")); gg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill();
    };
    tache(-21.099, 55.478, 13, "rgba(96,78,52,0.60)");      // massif du Piton des Neiges
    tache(-21.075, 55.425, 7.5, "rgba(214,188,120,0.55)");  // cirque de Mafate
    tache(-21.04, 55.535, 7, "rgba(120,170,90,0.55)");      // cirque de Salazie
    tache(-21.13, 55.468, 6, "rgba(214,176,112,0.55)");     // cirque de Cilaos
    tache(-21.244, 55.709, 10, "rgba(104,52,38,0.60)");     // massif du Piton de la Fournaise
    tache(-21.25, 55.69, 5, "rgba(40,28,30,0.55)");         // l'Enclos
    tache(-21.17, 55.32, 7, "rgba(60,120,56,0.45)");        // forêt de l'ouest
    tache(-21.15, 55.6, 8, "rgba(70,130,70,0.45)");         // Plaine des Cafres
    ctx.restore();
    // liseré de côte
    ctx.strokeStyle = "rgba(255,255,240,0.9)"; ctx.lineWidth = 2.5; ctx.lineJoin = "round"; this.ile(ctx); ctx.stroke();
    // rose des vents, simple et discrète
    const rx = c.x + c.w - 22, ry = c.y + 24;
    ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.beginPath(); ctx.moveTo(rx, ry - 14); ctx.lineTo(rx + 5, ry + 2); ctx.lineTo(rx - 5, ry + 2); ctx.closePath(); ctx.fill();
    ctx.font = `800 11px ${POLICE}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText("N", rx, ry + 12);
    this.fond = cv; this.fondPad = pad;
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const l = this.lieu; if (!l) return;
    const w = this.wPanneau, c = this.carte, y0 = this.yPanneau, h0 = this.hPanneau, cx = this.xPanneau + w / 2;
    panneau(ctx, this.xPanneau, y0, w, h0);
    paragraphe(ctx, this.theme.nom, cx, y0 + 8, w, 14, "#9a5a2a");
    const nIndices = this.etat === "cherche" ? Math.min(l.indices.length, 1 + this.touches.length) : l.indices.length;
    const titre = this.etat === "cherche" ? l.indices.slice(0, nIndices).join(" ") : l.nom;
    paragraphe(ctx, titre, cx, y0 + 28, w - 30, this.etat === "cherche" ? 17 : 24, "#3a2412", "center", 800, h0 - 36);
    // carte aquarelle (mise en cache)
    if (!this.fond) this.construireFond();
    if (this.fond) ctx.drawImage(this.fond, c.x - this.fondPad, c.y - this.fondPad, c.w + this.fondPad * 2, c.h + this.fondPad * 2);
    ctx.save(); this.ile(ctx); ctx.clip();
    // le volcan s'éveille (niveau 3), un peu de braise partout ailleurs
    const [vx, vy] = this.vers(-21.244, 55.709), braise = this.niveau === 3 ? 1 : 0.35, p = 0.5 + 0.5 * Math.sin(this.temps * 2.2);
    const lg = ctx.createRadialGradient(vx, vy, 0, vx, vy, 34); lg.addColorStop(0, `rgba(255,120,40,${(0.45 + 0.35 * p) * braise})`); lg.addColorStop(1, "rgba(255,80,20,0)");
    ctx.fillStyle = lg; ctx.fillRect(vx - 40, vy - 40, 80, 80);
    // la nuit (niveau 9) : la carte s'assombrit, les lucioles dansent
    if (this.niveau === 9) {
      ctx.fillStyle = "rgba(10,18,50,0.42)"; ctx.fillRect(c.x, c.y, c.w, c.h);
      for (let k = 0; k < 14; k++) {
        const fx = c.x + ((Math.sin(k * 12.9 + this.temps * 0.3 + k) * 0.5 + 0.5) * c.w), fy = c.y + ((Math.cos(k * 7.7 + this.temps * 0.25) * 0.5 + 0.5) * c.h), a = 0.4 + 0.6 * Math.abs(Math.sin(this.temps * 1.4 + k));
        ctx.fillStyle = `rgba(255,236,140,${a * 0.9})`; ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
    // repères (mode tranquille) : jamais celui qu'on cherche
    if (this.c.mode !== "probleme") {
      for (const r of REPERES) {
        if (r.cache.test(l.nom)) continue;
        const [x, y] = this.vers(r.lat, r.lon);
        ctx.fillStyle = "#fff"; ctx.strokeStyle = "rgba(40,20,10,0.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill(); ctx.stroke();
        ctx.save(); ctx.globalAlpha = 0.92; texteContour(ctx, r.t, x + r.dx, y + r.dy, 11, "#fff8e0", r.al); ctx.restore();
      }
    }
    // brouillard (niveau 8) : il se lève à chaque essai
    if (this.niveau === 8 && this.etat === "cherche") {
      const a = Math.max(0, 0.78 - 0.17 * this.touches.length);
      if (a > 0) {
        ctx.save(); ctx.beginPath(); ctx.rect(c.x - 6, c.y - 6, c.w + 12, c.h + 12); ctx.clip();
        for (let k = 0; k < 7; k++) {
          const bx = c.x + (((k * 0.31 + this.temps * 0.012) % 1.2) - 0.1) * c.w, by = c.y + ((k * 0.17) % 1) * c.h, r = c.w * 0.38;
          const bg = ctx.createRadialGradient(bx, by, 0, bx, by, r); bg.addColorStop(0, `rgba(240,248,252,${a})`); bg.addColorStop(1, "rgba(240,248,252,0)");
          ctx.fillStyle = bg; ctx.fillRect(bx - r, by - r, r * 2, r * 2);
        }
        ctx.fillStyle = `rgba(240,248,252,${a * 0.55})`; ctx.fillRect(c.x - 6, c.y - 6, c.w + 12, c.h + 12);
        ctx.restore();
      }
    }
    // cercle « c'est dans cette zone » (tout de suite en mode tranquille, dès le 3e essai raté en mode problème)
    if (this.etat === "cherche" && this.aff && (this.c.mode !== "probleme" || this.touches.length >= 3)) {
      const [zx, zy] = this.vers(this.aff.lat, this.aff.lon), zr = Math.max(8, this.aff.r * this.pxParKm), pulse = 0.5 + 0.5 * Math.sin(this.temps * 3);
      ctx.save();
      ctx.beginPath(); ctx.arc(zx, zy, zr, 0, 7);
      ctx.fillStyle = `rgba(255,255,255,${0.10 + 0.05 * pulse})`; ctx.fill();
      ctx.shadowColor = "rgba(255,240,160,0.9)"; ctx.shadowBlur = 10 + 8 * pulse;
      ctx.strokeStyle = "rgba(255,246,190,0.95)"; ctx.lineWidth = 3; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -this.temps * 12; ctx.stroke();
      ctx.restore();
    }
    // flèches de direction (aide du mode tranquille, niveaux 1 à 6)
    if (this.fleche) {
      this.touches.forEach((t, k) => {
        if (t.d <= this.tol) return;
        const [x, y] = this.vers(t.lat, t.lon), recent = k === this.touches.length - 1 && this.etat === "cherche";
        const n = NIVEAUX_CHAUD.find((v) => t.d < v[0])!, pop = Math.min(1, t.t * 5), len = (recent ? 34 : 24) * pop, a0 = 14;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t.cap); ctx.globalAlpha = recent ? 1 : 0.5;
        ctx.strokeStyle = "rgba(40,20,10,0.85)"; ctx.fillStyle = n[2]; ctx.lineJoin = ctx.lineCap = "round"; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(a0, 0); ctx.lineTo(a0 + len, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(a0 + len + 10, 0); ctx.lineTo(a0 + len - 4, -9); ctx.lineTo(a0 + len - 4, 9); ctx.closePath(); ctx.stroke(); ctx.fill();
        ctx.strokeStyle = n[2]; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(a0, 0); ctx.lineTo(a0 + len, 0); ctx.stroke();
        ctx.restore();
      });
    }
    // touches
    for (const t of this.touches) {
      const [x, y] = this.vers(t.lat, t.lon), n = NIVEAUX_CHAUD.find((v) => t.d < v[0])!;
      const col = t.d <= this.tol ? "#3aff6a" : n[2];
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.globalAlpha = Math.max(0, 1 - t.t * 0.8);
      ctx.beginPath(); ctx.arc(x, y, 10 + t.t * 40, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    }
    if (this.etat !== "cherche") {
      const [x, y] = this.vers(l.lat, l.lon);
      ctx.fillStyle = "#ff3a5a"; ctx.beginPath(); ctx.arc(x, y - 16, 10, Math.PI, 0); ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y - 16, 4, 0, 7); ctx.fill();
      ctx.font = `800 14px ${POLICE}`; const tw = ctx.measureText(l.nom).width + 16;
      ctx.fillStyle = "rgba(40,20,10,0.85)"; arrondi(ctx, x - tw / 2, y - 50, tw, 24, 12); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(l.nom, x, y - 38);
      const yb = c.y + c.h + 6, hb = this.suite.y - yb - 10;
      if (hb > 40) { panneau(ctx, (this.L - w) / 2, yb, w, hb); paragraphe(ctx, l.info, this.L / 2, yb + 10, w - 30, 15, "#3a2412", "center", 700, hb - 16); }
      dessinerBouton(ctx, this.suite, this.temps);
    }
    // nouveauté du niveau : une petite bannière qui s'efface (sans dépendre des animations du système)
    if (this.introT > 0 && this.etat === "cherche" && this.i === 0 && this.touches.length === 0) {
      const a = Math.min(1, this.introT, 6 - this.introT + 0.3);
      ctx.save(); ctx.globalAlpha = Math.max(0, a);
      ctx.font = `800 14px ${POLICE}`; const tw = Math.min(this.L - 24, ctx.measureText(this.intro).width + 28);
      ctx.fillStyle = "rgba(40,20,10,0.82)"; arrondi(ctx, (this.L - tw) / 2, c.y + c.h * 0.5 - 18, tw, 36, 18); ctx.fill();
      ctx.fillStyle = "#ffe9b5"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(this.intro, this.L / 2, c.y + c.h * 0.5, tw - 16);
      ctx.restore();
    }
  }
  /** Photo de la partie pour la reprendre après une interruption. */
  instantane() {
    return { i: this.i, noms: this.lieux.map((l) => l.nom), touches: this.touches.map((t) => ({ lat: t.lat, lon: t.lon })), zone: this.zone, aff: this.aff, etat: this.etat, score: this.score, trouves: this.trouves, premiers: this.premiers, essaisTotal: this.essaisTotal, lignes: this.lignes };
  }
  restaurer(e: unknown) {
    const s = e as ReturnType<Oussa["instantane"]>;
    const lieux = (s.noms || []).map(lieuParNom).filter((l): l is Lieu => !!l);
    if (!lieux.length || lieux.length !== s.noms.length) return;
    this.lieux = lieux; this.i = Math.min(s.i, lieux.length - 1); this.etat = s.etat; this.score = s.score; this.trouves = s.trouves; this.premiers = s.premiers; this.essaisTotal = s.essaisTotal; this.lignes = s.lignes || [];
    this.zone = s.zone; this.aff = s.aff; this.introT = 0;
    const l = this.lieu;
    this.touches = (s.touches || []).map((t) => { const [px, py] = this.vers(t.lat, t.lon), [tx, ty] = this.vers(l.lat, l.lon); return { lat: t.lat, lon: t.lon, d: km([t.lat, t.lon], [l.lat, l.lon]), t: 1, cap: Math.atan2(ty - py, tx - px) }; });
    this.hud();
  }
}

const def: DefJeu = {
  id: "oussa-i-le",
  bandeau: true,
  hautPortrait: 136,
  titre: "Oussa i lé ?",
  accroche: "Retrouve les lieux de La Réunion sur la carte, en chaud ou froid.",
  regles: ["Lis l'indice, puis touche la carte là où tu penses trouver le lieu.", "Brûlant, chaud, tiède, froid, glacé : la couleur te dit si tu es près.", "Un cercle doré se resserre autour du lieu à chaque essai raté.", "Chaque lieu trouvé ajoute un tampon à ton carnet de voyage."],
  modes: {
    trankil: ["Une flèche te montre la direction du lieu, et un cercle doré se resserre à chaque essai.", "Huit essais par lieu, et la victoire est large : tu n'as pas besoin d'être très précis.", "Les grandes villes et les cirques sont écrits sur la carte pour t'aider."],
    probleme: ["Pas de flèche et pas de noms sur la carte : tu te repères avec la couleur et les indices.", "Six essais par lieu, et la victoire demande d'être précis.", "Le cercle doré n'apparaît qu'après trois essais ratés."],
  },
  themeFx: "lagon",
  nuit: (_mode, niveau) => (niveau === 9 ? 0.7 : 0),
  niveaux: NB_NIVEAUX,
  theme: THEMES.lagon,
  progression,
  creer: (c, n) => new Oussa(c, n),
};
export default def;
