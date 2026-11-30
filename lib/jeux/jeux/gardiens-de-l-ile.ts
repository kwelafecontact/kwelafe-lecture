// Les Gardiens de l'île : reconnaître les animaux qui vivent naturellement à La Réunion et ceux apportés par l'homme.
// Lot 1 : missions générées (plus de répétition), 5 rencontres par niveau, série de bonnes réponses,
// coup de pouce doux, retour au toucher, carte qui se retourne, fiche agrandie, presque-victoire.
// Lot 2 : illustrations aquarelle des 29 animaux.
// Lot 3 : deux modes (trankil / problèm avec sablier), effets KwFX, album des gardiens, défi du jour.
import { type Contexte, type DefJeu, type Jeu, type Progression, THEMES, melanger, arrondi } from "../commun/moteur2d";
import { paragraphe, panneau, dansTuile, POLICE } from "../commun/texte";
import { dessinerBouton, dans, vers, type Bouton } from "../commun/dessins";
import D from "../serie2/donnees";

const RENCONTRES = 5;
const NIVEAUX = 20;
const GAIN = 150;
const GAIN_SERIE = 25;
const COUT_INDICE = 50;
const BONUS_VITE = 60;   // mode problèm : points de rapidité au maximum

/** Durée du sablier (mode problèm) : 14 s au niveau 1, 8 s à partir du niveau 18. */
const dureeSablier = (n: number) => Math.max(8, Math.round(14 - 0.35 * (n - 1)));

type Info = { nom: string; emoji: string; gardien: boolean; info: string };
const A = D.animaux as Record<string, Info>;
const IDS = Object.keys(A);
const GARDIENS = IDS.filter((id) => A[id].gardien);
const INTRUS = IDS.filter((id) => !A[id].gardien);

// Familles : aux niveaux difficiles, les fausses réponses ressemblent à la bonne (oiseau parmi des oiseaux).
const OISEAUX = new Set(["tuittuit", "papang", "barau", "tektek", "zoizoblan", "zoizover", "merlepei", "zoizolavierz", "payanke", "martin", "merlemaurice", "moino", "cardinal"]);
const REPTILES = new Set(["manapany", "geckohauts", "agame", "geckomada", "endormi", "kouleuv"]);
const famille = (id: string) => (OISEAUX.has(id) ? "o" : REPTILES.has(id) ? "r" : "a");

// Animaux qui ont une illustration aquarelle (public/jeux/gardiens/<id>.webp). Les autres gardent leur emoji.
// Pour ajouter une illustration : déposer le fichier puis ajouter son identifiant ici.
const ILLUSTRES: string[] = [
  "achatine",
  "agame",
  "baleine",
  "barau",
  "bishik",
  "cardinal",
  "cerf",
  "endormi",
  "geckohauts",
  "geckomada",
  "kouleuv",
  "manapany",
  "martin",
  "merlemaurice",
  "merlepei",
  "moino",
  "molosse",
  "papang",
  "papiyon",
  "payanke",
  "rat",
  "shatmaron",
  "tang",
  "tektek",
  "tortivert",
  "tuittuit",
  "zoizoblan",
  "zoizolavierz",
  "zoizover",
];
const cle = (id: string) => `gardien:${id}`;

// ------------------------------------------------------------------ album des gardiens et défi du jour
// Une page d'album par animal : elle s'ouvre à la première bonne réponse sur cet animal. Sauvegarde sur l'appareil.
type Sauvegarde = { pages: string[]; defi: { date: string; k: number; n: number; fait: boolean } | null };
const CLE_SAUVE = "kw-gardiens-album-v1";
let save: Sauvegarde = { pages: [], defi: null };
let charge = false;
function charger() {
  if (charge) return; charge = true;
  try { const v = JSON.parse(localStorage.getItem(CLE_SAUVE) || "null"); if (v && Array.isArray(v.pages)) save = { pages: v.pages.filter((id: string) => IDS.includes(id)), defi: v.defi || null }; } catch { /* rien */ }
}
function sauver() { try { localStorage.setItem(CLE_SAUVE, JSON.stringify(save)); } catch { /* rien */ } }
const pageAlbum = (id: string) => `${A[id].nom} : ${A[id].gardien ? "gardien de l'île" : "apporté par l'homme"}. ${A[id].info}`;

const DEFIS = [
  { type: "serie", cible: 4, txt: (n: number) => `Enchaîne ${n} bonnes réponses d'affilée` },
  { type: "oiseaux", cible: 4, txt: (n: number) => `Retrouve ${n} oiseaux` },
  { type: "reptiles", cible: 2, txt: (n: number) => `Retrouve ${n} geckos, lézards ou serpents` },
  { type: "intrus", cible: 3, txt: (n: number) => `Démasque ${n} intrus` },
  { type: "sanspouce", cible: 6, txt: (n: number) => `Réussis ${n} rencontres sans coup de pouce` },
  { type: "bonnes", cible: 10, txt: (n: number) => `Réussis ${n} rencontres` },
];
const cleDate = (d: Date) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
function defiDuJour() {
  charger();
  const d = new Date(), date = cleDate(d);
  if (!save.defi || save.defi.date !== date) { save.defi = { date, k: (d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % DEFIS.length, n: 0, fait: false }; sauver(); }
  return { ...DEFIS[save.defi.k], n: save.defi.n, fait: save.defi.fait };
}
/** Fait avancer le défi du jour. Renvoie l'animal offert (une page d'album) quand le défi vient d'être réussi. */
function avancerDefi(type: string, valeur: number, rnd: () => number): { offert: string | null } | null {
  const d = defiDuJour();
  if (d.fait || d.type !== type) return null;
  save.defi!.n = type === "serie" ? Math.max(save.defi!.n, valeur) : save.defi!.n + valeur;
  if (save.defi!.n < d.cible) { sauver(); return null; }
  save.defi!.fait = true;
  const manquants = IDS.filter((id) => !save.pages.includes(id));
  let offert: string | null = null;
  if (manquants.length) { offert = manquants[Math.floor(rnd() * manquants.length)]; save.pages.push(offert); }
  sauver();
  return { offert };
}
const progression: Progression = {
  monnaie: () => "",
  defi: () => { const d = defiDuJour(); return d.fait ? "Défi du jour réussi : " + d.txt(d.cible) : `Défi du jour : ${d.txt(d.cible)} (${Math.min(d.n, d.cible)}/${d.cible}) · une page d'album offerte`; },
  boutique: () => [],
  acheter: () => false,
  carnet: () => { charger(); return { titre: "Album des gardiens de l'île", total: IDS.length, pages: IDS.map((id) => (save.pages.includes(id) ? pageAlbum(id) : null)) }; },
  nomCarnet: "Album",
  texteCarnet: (n, total) => n >= total ? "Album complet : tu es un vrai gardien de l'île !" : `${n}/${total} animaux découverts. Une page s'ouvre à ta première bonne réponse sur chaque animal.`,
};

type Mission = { mode: "T" | "F"; ids: string[] };

/** Nombre de cartes : 2 au niveau 1, 3 au niveau 2, puis 4. */
const nbCartes = (n: number) => (n <= 1 ? 2 : n === 2 ? 3 : 4);

/** Fabrique les rencontres d'un niveau : « trouve le gardien » (1 gardien parmi des intrus) ou « trouve l'intrus ». */
function genererMissions(n: number, rnd: () => number): Mission[] {
  const k = nbCartes(n);
  const sortie: Mission[] = [];
  const deja = new Set<string>();
  for (let i = 0; i < RENCONTRES; i++) {
    const mode: "T" | "F" = k === 4 && n >= 4 && (i + n) % 2 === 1 ? "F" : "T";
    const poolRep = mode === "T" ? GARDIENS : INTRUS;
    const poolFaux = mode === "T" ? INTRUS : GARDIENS;
    let dispo = poolRep.filter((id) => !deja.has(id));
    if (!dispo.length) dispo = poolRep;
    const rep = dispo[Math.floor(rnd() * dispo.length)];
    deja.add(rep);
    let faux = melanger(poolFaux, rnd);
    if (n >= 8) faux = [...faux.filter((id) => famille(id) === famille(rep)), ...faux.filter((id) => famille(id) !== famille(rep))];
    sortie.push({ mode, ids: [rep, ...faux.slice(0, k - 1)] });
  }
  return sortie;
}

type Carte = { id: string; x: number; y: number; w: number; h: number; etat: "" | "bon" | "faux"; appui: number; flip: number; ecarte: boolean };
type Photo = { missions: Mission[]; m: number; ordre: string[]; score: number; erreurs: number; serie: number; reste?: number };

class Gardiens implements Jeu {
  L: number; H: number;
  missions: Mission[]; m = 0;
  cartes: Carte[] = []; bonne = -1; touche = -1; bas = 0;
  repondu = false; indiceUtilise = false; erreurs = 0; score = 0; serie = 0; fini = false; temps = 0; compact = 0;
  // mode problèm : sablier ; album : pages ouvertes pendant la partie
  dur = 0; reste = 0; delai = false; nouvelles: string[] = []; defiFait = false; presqueDit = false;
  get probleme() { return this.c.mode === "probleme"; }
  suite: Bouton = { x: 0, y: 0, w: 200, h: 54, texte: "Continuer", actif: true, appui: 0, couleur: "#2e8a4a" };
  indice: Bouton = { x: 0, y: 0, w: 250, h: 48, texte: "Un coup de pouce", actif: false, appui: 0, couleur: "#d9822b" };
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H;
    charger();
    this.dur = dureeSablier(niveau);
    this.missions = genererMissions(niveau, c.rnd);
    this.preparer();
  }
  get mission() { return this.missions[this.m]; }
  preparer(ordre?: string[]) {
    const ids = ordre && ordre.length === this.mission.ids.length ? ordre : melanger([...this.mission.ids], this.c.rnd);
    this.cartes = ids.map((id) => ({ id, x: 0, y: 0, w: 0, h: 0, etat: "", appui: 0, flip: 0, ecarte: false }));
    this.bonne = this.cartes.findIndex((ca) => (this.mission.mode === "T" ? A[ca.id].gardien : !A[ca.id].gardien));
    this.repondu = false; this.touche = -1; this.indiceUtilise = false; this.compact = 0;
    this.reste = this.dur; this.delai = false; this.presqueDit = false;
    this.disposer(); this.hud();
  }
  hud() {
    this.c.hud({ score: this.score, objectif: `Rencontre ${Math.min(this.m + 1, this.missions.length)}/${this.missions.length}`, info: this.serie >= 2 ? `Série ×${this.serie}` : "" });
  }
  /** Place les cartes (1 ou 2 par rangée, centrées). Les cartes rétrécissent quand la fiche s'ouvre. */
  disposer() {
    const n = this.cartes.length, rangs = Math.ceil(n / 2), ecart = 14;
    const w = Math.min((this.L - 50) / 2, 220);
    const hBase = Math.min(w * 1.05, this.H * (rangs === 1 ? 0.34 : 0.25));
    const h = hBase * (1 - 0.4 * this.compact);
    const y0 = this.H * (rangs === 1 ? 0.26 : 0.22);
    this.cartes.forEach((ca, i) => {
      const rang = Math.floor(i / 2), col = i % 2;
      const dansRang = rang === rangs - 1 && n % 2 === 1 ? 1 : 2;
      const x0 = (this.L - (w * dansRang + ecart * (dansRang - 1))) / 2;
      Object.assign(ca, { x: x0 + col * (w + ecart), y: y0 + rang * (h + ecart), w, h });
    });
    this.bas = y0 + rangs * h + (rangs - 1) * ecart;
    this.suite.x = this.L / 2 - this.suite.w / 2; this.suite.y = this.H - 104;
    this.indice.x = this.L / 2 - this.indice.w / 2; this.indice.y = this.H - 104 + 3;
    this.indice.actif = !this.repondu && !this.indiceUtilise && n >= 3;
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.disposer(); }
  down(x: number, y: number) {
    if (this.fini) return;
    if (this.repondu) { if (dans(x, y, this.suite)) { this.suite.appui = 1; this.c.sons.clic(); this.suivant(); } return; }
    if (this.indice.actif && dans(x, y, this.indice)) { this.indice.appui = 1; this.donnerIndice(); return; }
    const i = this.cartes.findIndex((ca) => !ca.ecarte && dansTuile(x, y, ca)); if (i < 0) return;
    this.cartes[i].appui = 1; this.c.sons.pop(0);
    this.repondre(i);
  }
  up() { this.suite.appui = 0; this.indice.appui = 0; }
  /** Coup de pouce doux : une fausse carte s'efface. Pas de punition, seulement un peu moins de points. */
  donnerIndice() {
    const faux = this.cartes.map((ca, i) => i).filter((i) => i !== this.bonne && !this.cartes[i].ecarte);
    if (faux.length <= 1) return;
    const i = faux[Math.floor(this.c.rnd() * faux.length)];
    this.cartes[i].ecarte = true; this.indiceUtilise = true; this.indice.actif = false;
    this.c.sons.clic(); this.c.kw.ev("clic", this.cartes[i].x + this.cartes[i].w / 2, this.cartes[i].y + this.cartes[i].h / 2);
  }
  repondre(i: number) {
    this.repondu = true; this.touche = i;
    const ca = this.cartes[i];
    const cx = ca.x + ca.w / 2, cy = ca.y + ca.h / 2;
    this.cartes[this.bonne].etat = "bon";
    if (i === this.bonne) {
      this.serie++;
      const vite = this.probleme ? Math.round(BONUS_VITE * Math.max(0, this.reste) / this.dur) : 0;
      this.score += GAIN + GAIN_SERIE * Math.min(this.serie - 1, 6) + vite - (this.indiceUtilise ? COUT_INDICE * (this.probleme ? 2 : 1) : 0);
      this.c.sons.bon();
      if (this.serie >= 2) this.c.sons.combo(this.serie);
      this.c.fx.etoiles(cx, cy, 24 + this.serie * 3);
      this.c.kw.ev("bonne", cx, cy);
      this.c.fx.texte((this.mission.mode === "T" ? "Gardien sauvé !" : "Intrus trouvé !") + (vite >= 40 ? " Rapide !" : ""), cx, ca.y, "#ffe066", 24);
      if (this.serie >= 2) this.c.fx.texte(`Série ×${this.serie}`, this.L / 2, this.H * 0.205, "#ffb347", 26);
      this.noterReussite(cx, ca.y + ca.h);
    } else {
      ca.etat = "faux"; this.erreurs++; this.serie = 0;
      this.c.sons.mauvais(); this.c.fx.secouer(0.2); this.c.kw.ev("erreur", cx, cy);
    }
    this.hud();
  }
  /** Album et défi du jour : que des récompenses, jamais de reproche. */
  noterReussite(x: number, y: number) {
    const id = this.cartes[this.bonne].id;
    if (!save.pages.includes(id)) {
      save.pages.push(id); sauver(); this.nouvelles.push(id);
      this.c.fx.texte("Nouvelle page d'album !", this.L / 2, this.H * 0.215, "#9cff9c", 22);
      this.c.kw.ev("pepite", x, y);
    }
    const suite: [string, number][] = [["bonnes", 1], ["serie", this.serie]];
    if (this.mission.mode === "F") suite.push(["intrus", 1]);
    if (famille(id) === "o") suite.push(["oiseaux", 1]);
    if (famille(id) === "r") suite.push(["reptiles", 1]);
    if (!this.indiceUtilise) suite.push(["sanspouce", 1]);
    for (const [type, v] of suite) {
      const r = avancerDefi(type, v, this.c.rnd); if (!r) continue;
      this.defiFait = true;
      if (r.offert) this.nouvelles.push(r.offert);
      this.c.fx.texte("Défi du jour réussi !", this.L / 2, this.H * 0.25, "#ffe066", 24);
      this.c.kw.ev("niveau", this.L / 2, this.H * 0.25);
    }
  }
  /** Mode problèm : le sablier est vide. C'est une erreur douce : on montre la réponse. */
  tempsEcoule() {
    this.repondu = true; this.touche = -1; this.delai = true; this.erreurs++; this.serie = 0;
    this.cartes[this.bonne].etat = "bon";
    this.c.sons.mauvais(); this.c.fx.secouer(0.15);
    this.c.fx.texte("Le sablier est vide !", this.L / 2, this.H * 0.24, "#ffd0b0", 24);
    this.hud();
  }
  suivant() {
    this.m++;
    if (this.m >= this.missions.length) {
      this.fini = true;
      const e = this.erreurs === 0 ? 3 : this.erreurs === 1 ? 2 : 1;
      const lignes = e === 3 ? ["Aucune erreur : tu connais bien les gardiens de l'île !"]
        : e === 2 ? ["Presque ! Une seule erreur, tu étais à une rencontre des 3 étoiles."]
        : ["Chaque animal appris compte. Rejoue : les rencontres changent à chaque partie."];
      if (this.defiFait) lignes.unshift("Défi du jour réussi !");
      const premier = this.nouvelles[0];
      if (this.nouvelles.length) lignes.push(`Album : ${this.nouvelles.length} nouvelle${this.nouvelles.length > 1 ? "s" : ""} page${this.nouvelles.length > 1 ? "s" : ""} (${save.pages.length}/${IDS.length})`);
      this.c.fin({ gagne: true, score: this.score, etoiles: e, lignes,
        ...(premier ? { savoir: { titre: `Nouvelle page d'album : ${A[premier].nom}`, texte: A[premier].info } } : {}) });
      return;
    }
    this.preparer();
  }
  maj(dt: number) {
    this.temps += dt;
    this.compact = this.repondu ? vers(this.compact, 1, 6, dt) : 0;
    if (this.probleme && !this.repondu && !this.fini) {
      this.reste -= dt;
      if (this.reste <= 3 && !this.presqueDit) { this.presqueDit = true; this.c.kw.ev("presque", this.L / 2, this.H * 0.2); }
      if (this.reste <= 0) this.tempsEcoule();
    }
    for (const ca of this.cartes) {
      ca.flip = this.repondu ? vers(ca.flip, 1, 7, dt) : 0;
      ca.appui = vers(ca.appui, 0, 12, dt);
    }
    this.disposer();
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    if (!this.mission) return;
    const consigne = this.mission.mode === "T" ? "Trouve le gardien de l'île : l'animal qui vit ici naturellement." : "Trouve l'intrus : l'animal apporté par l'homme.";
    const w = Math.min(this.L - 40, 520);
    panneau(ctx, (this.L - w) / 2, this.H * 0.08, w, this.H * 0.11, this.mission.mode === "T" ? "rgba(225,250,225,0.96)" : "rgba(255,235,225,0.96)");
    paragraphe(ctx, consigne, this.L / 2, this.H * 0.08 + 12, w - 30, 19, "#2a3a20", "center", 800, this.H * 0.11 - (this.probleme ? 32 : 20));
    if (this.probleme) {
      // sablier : une barre qui se vide, du vert au rouge
      const bw = w - 40, bx = (this.L - w) / 2 + 20, by = this.H * 0.08 + this.H * 0.11 - 16, f = Math.max(0, Math.min(1, this.reste / this.dur));
      ctx.fillStyle = "rgba(0,0,0,0.15)"; arrondi(ctx, bx, by, bw, 8, 4); ctx.fill();
      if (f > 0.01) { ctx.fillStyle = f > 0.5 ? "#3aa655" : f > 0.25 ? "#e0a020" : "#d9482b"; arrondi(ctx, bx, by, Math.max(8, bw * f), 8, 4); ctx.fill(); }
    }
    for (const ca of this.cartes) {
      const a = A[ca.id];
      const cx = ca.x + ca.w / 2, cy = ca.y + ca.h / 2;
      const ouvert = ca.flip > 0.5;
      const sx = Math.max(0.03, Math.abs(Math.cos(ca.flip * Math.PI))) * (1 - ca.appui * 0.06);
      ctx.save();
      ctx.translate(cx, cy); ctx.scale(sx, 1 - ca.appui * 0.06); ctx.translate(-cx, -cy);
      if (ca.ecarte) ctx.globalAlpha = 0.25;
      const fond = ouvert && ca.etat === "bon" ? "#c8f0c0" : ouvert && ca.etat === "faux" ? "#f8c8b8" : "rgba(255,250,240,0.96)";
      panneau(ctx, ca.x, ca.y, ca.w, ca.h, fond, 20);
      // Une fois la carte retournée, le bandeau du haut prend de la place : l'emoji descend un peu.
      const im = this.c.img(cle(ca.id));
      if (im && im.complete && im.naturalWidth > 0) {
        // Illustration : tient dans une zone carrée sans être déformée.
        const zone = Math.min(ca.w - 24, ca.h * (ouvert ? 0.46 : 0.62));
        const k = Math.min(zone / im.naturalWidth, zone / im.naturalHeight);
        const iw = im.naturalWidth * k, ih = im.naturalHeight * k;
        ctx.drawImage(im, cx - iw / 2, ca.y + ca.h * (ouvert ? 0.5 : 0.38) - ih / 2, iw, ih);
      } else {
        ctx.font = `${ca.h * (ouvert ? 0.36 : 0.42)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(a.emoji, cx, ca.y + ca.h * (ouvert ? 0.5 : 0.38));
      }
      // Les noms longs (« Le gecko vert de Manapany ») passent sur deux lignes ou rapetissent, sans déborder.
      paragraphe(ctx, a.nom, cx, ca.y + ca.h * 0.72, ca.w - 16, 18, "#3a2412", "center", 800, ca.h * 0.25);
      if (ouvert) {
        const hb = Math.min(22, ca.h * 0.2);
        ctx.fillStyle = a.gardien ? "#2e8a4a" : "#b8361d"; arrondi(ctx, ca.x + 8, ca.y + 8, ca.w - 16, hb, hb / 2); ctx.fill();
        ctx.font = `800 ${Math.min(12, hb * 0.55)}px ${POLICE}`; ctx.fillStyle = "#fff"; ctx.textBaseline = "middle";
        ctx.fillText(a.gardien ? "Gardien de l'île" : "Apporté par l'homme", cx, ca.y + 8 + hb / 2);
      }
      ctx.restore();
    }
    if (this.repondu) {
      const alpha = Math.max(0, Math.min(1, (this.compact - 0.4) * 2.5));
      if (alpha > 0) {
        const b = this.cartes[this.bonne], ab = A[b.id];
        const yb = this.bas + 14, hb = this.suite.y - yb - 12;
        ctx.save(); ctx.globalAlpha = alpha;
        panneau(ctx, (this.L - w) / 2, yb, w, hb);
        ctx.font = `800 20px ${POLICE}`; ctx.fillStyle = ab.gardien ? "#2e8a4a" : "#b8361d"; ctx.textAlign = "center"; ctx.textBaseline = "top";
        const imf = this.c.img(cle(b.id));
        const avecImage = !!(imf && imf.complete && imf.naturalWidth > 0);
        ctx.fillText(avecImage ? ab.nom : `${ab.emoji} ${ab.nom}`, this.L / 2, yb + 12);
        let reste = hb - 50;
        let extra = "";
        if (this.delai) {
          extra = "Le sablier s'est vidé : voici la réponse. Prends ton temps pour lire, puis continue !";
          reste -= 34;
        } else if (this.touche >= 0 && this.touche !== this.bonne) {
          const t = A[this.cartes[this.touche].id];
          extra = `Tu avais touché : ${t.nom}, ${t.gardien ? "un gardien de l'île" : "un animal apporté par l'homme"}.`;
          reste -= 34;
        }
        paragraphe(ctx, ab.info, this.L / 2, yb + 42, w - 30, 17, "#3a2412", "center", 700, Math.max(40, reste));
        if (extra) paragraphe(ctx, extra, this.L / 2, yb + hb - 40, w - 30, 14, "#7a4a22", "center", 800, 30);
        ctx.restore();
      }
      dessinerBouton(ctx, this.suite, this.temps);
    } else if (this.indice.actif) {
      dessinerBouton(ctx, this.indice, this.temps);
    }
  }
  instantane(): Photo | null {
    if (this.repondu || this.fini) return null;
    return { missions: this.missions, m: this.m, ordre: this.cartes.map((ca) => ca.id), score: this.score, erreurs: this.erreurs, serie: this.serie, reste: this.reste };
  }
  restaurer(etat: unknown) {
    const s = etat as Photo;
    if (!s || !Array.isArray(s.missions) || !s.missions[s.m]) return;
    this.missions = s.missions; this.m = s.m; this.score = s.score || 0; this.erreurs = s.erreurs || 0; this.serie = s.serie || 0;
    this.preparer(s.ordre);
    if (typeof s.reste === "number" && s.reste > 0) this.reste = Math.min(this.dur, s.reste);
  }
}

const def: DefJeu = {
  id: "gardiens-de-l-ile",
  titre: "Les Gardiens de l'île",
  accroche: "Reconnais les animaux qui vivent naturellement à La Réunion.",
  regles: [
    "Lis bien la consigne : parfois il faut trouver le gardien, parfois l'intrus.",
    "Les gardiens vivent ici naturellement ; les intrus ont été apportés par l'homme.",
    "Après chaque réponse, la carte se retourne et tu découvres l'animal.",
    "Enchaîne les bonnes réponses : la série fait gagner plus de points.",
    "Un coup de pouce efface une fausse carte, sans punition.",
    "Sans erreur, tu gagnes 3 étoiles. Les rencontres changent à chaque partie.",
  ],
  niveaux: NIVEAUX,
  modes: {
    trankil: [
      "Touche le gardien de l'île ou l'intrus, selon la consigne.",
      "Prends ton temps : un coup de pouce efface une fausse carte, sans punition.",
      "Chaque bonne réponse ouvre une page de ton album des gardiens.",
    ],
    probleme: [
      "Un sablier se vide : réponds avant la fin de la rencontre.",
      "Plus tu réponds vite, plus tu gagnes de points.",
      "Si le sablier est vide, on te montre la réponse et on continue.",
    ],
  },
  themeFx: "oiseaux",
  nuit: (mode) => (mode === "probleme" ? 0.22 : 0),
  progression,
  images: Object.fromEntries(ILLUSTRES.map((id) => [cle(id), `/jeux/gardiens/${id}.webp`])),
  theme: THEMES.jardin,
  creer: (c, n) => new Gardiens(c, n),
};
export default def;
