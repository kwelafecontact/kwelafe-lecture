// Les Gardiens de l'île : reconnaître les animaux qui vivent naturellement à La Réunion et ceux apportés par l'homme.
// Lot 1 : missions générées (plus de répétition), 5 rencontres par niveau, série de bonnes réponses,
// coup de pouce doux, retour au toucher, carte qui se retourne, fiche agrandie, presque-victoire.
// Lot 2 : illustrations aquarelle des animaux (41 avec le lot 5).
// Lot 3 : deux modes (trankil / problèm avec sablier), effets KwFX, album des gardiens, défi du jour.
// Lot 4 : six habitats qui retrouvent leurs couleurs (décor terne qui se colore, médaille à la fin),
//         rencontres « Qui suis-je ? » (reconnaître l'animal à son ombre).
import { type Contexte, type DefJeu, type Jeu, type Progression, THEMES, melanger, arrondi } from "../commun/moteur2d";
import { paragraphe, panneau, dansTuile, POLICE } from "../commun/texte";
import { dessinerBouton, dans, vers, type Bouton } from "../commun/dessins";
import { VueInsectes } from "../commun/insectes3d";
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
// Insecte ajouté au jeu (statut vérifié : moustique tigre = espèce naturalisée et envahissante à La Réunion, vecteur de la dengue et du chikungunya).
const SUPPL: Record<string, Info> = {
  moustiktigre: { nom: "Le moustique tigre", emoji: "🦟", gardien: false, info: "Le moustique tigre s'est installé à La Réunion, où il est devenu envahissant. Il pique en journée et peut transmettre la dengue et le chikungunya. Vider les eaux qui stagnent l'empêche de se multiplier." },
};
const A = { ...(D.animaux as Record<string, Info>), ...SUPPL } as Record<string, Info>;
// Animaux dessinés en 3D par KwFX (insectes qui bougent) : espèce du module, variante et taille.
const INSECTES_3D: Record<string, { espece: string; variante?: string; echelle: number }> = {
  papiyon: { espece: "papillon", variante: "phorbanta", echelle: 0.16 },
  moustiktigre: { espece: "moustique", echelle: 0.7 },
};
const IDS = Object.keys(A);
const GARDIENS = IDS.filter((id) => A[id].gardien);
const INTRUS = IDS.filter((id) => !A[id].gardien);

// Familles : aux niveaux difficiles, les fausses réponses ressemblent à la bonne (oiseau parmi des oiseaux).
const OISEAUX = new Set(["pouledeau", "puffin", "tuittuit", "papang", "barau", "tektek", "zoizoblan", "zoizover", "merlepei", "zoizolavierz", "payanke", "martin", "merlemaurice", "moino", "cardinal"]);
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
  "cabot",
  "cardinal",
  "cerf",
  "chevrette",
  "dauphin",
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
  "murene",
  "oursin",
  "papang",
  "papiyon",
  "payanke",
  "perroquet",
  "pouledeau",
  "puffin",
  "rat",
  "requin",
  "shatmaron",
  "tang",
  "tektek",
  "tortimbriquee",
  "tortivert",
  "tuittuit",
  "zanguille",
  "zoizoblan",
  "zoizolavierz",
  "zoizover",
  "zourite",
];
const cle = (id: string) => `gardien:${id}`;
// « Qui suis-je ? » demande une silhouette : seuls les animaux illustrés y participent.
const IDS_Q = IDS.filter((id) => ILLUSTRES.includes(id));

// ------------------------------------------------------------------ habitats qui retrouvent leurs couleurs
// Chaque niveau se passe dans un habitat. Chaque bonne réponse lui rend un peu de couleur (OBJ_HABITAT bonnes réponses = toutes ses couleurs
// et une médaille). La progression est gardée sur l'appareil : on peut rejouer pour finir de colorer un habitat.
const HABITATS = [
  { id: "belouve", nom: "la forêt de Bélouve", emoji: "🌳", debut: 1, fin: 3 },
  { id: "lagon", nom: "le lagon", emoji: "🪸", debut: 4, fin: 6 },
  { id: "falaise", nom: "la côte sauvage", emoji: "🌊", debut: 7, fin: 9 },
  { id: "riviere", nom: "la rivière et ses cascades", emoji: "💧", debut: 10, fin: 12 },
  { id: "volcan", nom: "le volcan", emoji: "🌋", debut: 13, fin: 16 },
  { id: "cirques", nom: "les cirques", emoji: "⛰️", debut: 17, fin: 20 },
];
const OBJ_HABITAT = 15;
const habitatDe = (n: number) => HABITATS.find((h) => n >= h.debut && n <= h.fin) || HABITATS[HABITATS.length - 1];
const maj1 = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const min1 = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

// Images chargées à la demande (décors de l'habitat en cours, médailles) : pas de téléchargement inutile au lancement.
const cacheImg = new Map<string, HTMLImageElement>();
function imageLegere(c: Contexte, cleCtx: string, src: string): HTMLImageElement | undefined {
  const pre = c.img(cleCtx); if (pre) return pre;
  if (typeof Image === "undefined") return undefined;
  let im = cacheImg.get(src);
  if (!im) { im = new Image(); im.decoding = "async"; im.src = src; cacheImg.set(src, im); }
  return im;
}
const prete = (im?: HTMLImageElement): im is HTMLImageElement => !!im && im.complete && im.naturalWidth > 0;

// Silhouette sombre d'un animal (mission « Qui suis-je ? »), fabriquée une fois puis gardée.
const cacheOmbre = new Map<string, HTMLCanvasElement>();
function ombre(im: HTMLImageElement, id: string): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  let cv = cacheOmbre.get(id); if (cv) return cv;
  cv = document.createElement("canvas"); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const x = cv.getContext("2d"); if (!x) return null;
  x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#26323f"; x.fillRect(0, 0, cv.width, cv.height);
  cacheOmbre.set(id, cv); return cv;
}

// ------------------------------------------------------------------ album des gardiens et défi du jour
// Une page d'album par animal : elle s'ouvre à la première bonne réponse sur cet animal. Sauvegarde sur l'appareil.
type Sauvegarde = { pages: string[]; defi: { date: string; k: number; n: number; fait: boolean } | null; hab: Record<string, number> };
const CLE_SAUVE = "kw-gardiens-album-v1";
let save: Sauvegarde = { pages: [], defi: null, hab: {} };
let charge = false;
function charger() {
  if (charge) return; charge = true;
  try { const v = JSON.parse(localStorage.getItem(CLE_SAUVE) || "null"); if (v && Array.isArray(v.pages)) save = { pages: v.pages.filter((id: string) => IDS.includes(id)), defi: v.defi || null, hab: v.hab && typeof v.hab === "object" ? v.hab : {} }; } catch { /* rien */ }
}
function sauver() { try { localStorage.setItem(CLE_SAUVE, JSON.stringify(save)); } catch { /* rien */ } }
const avancementHabitat = (id: string) => Math.min(1, (save.hab[id] || 0) / OBJ_HABITAT);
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
  exporter: () => { charger(); return { album: [...save.pages], hab: { ...save.hab } }; },
  importer: (d) => {
    charger();
    if (Array.isArray(d.album)) for (const id of d.album) if (typeof id === "string" && IDS.includes(id) && !save.pages.includes(id)) save.pages.push(id);
    const h = d.hab && typeof d.hab === "object" ? (d.hab as Record<string, unknown>) : {};
    for (const x of HABITATS) { const v = Math.min(OBJ_HABITAT, Math.round(Number(h[x.id]) || 0)); if (v > (save.hab[x.id] || 0)) save.hab[x.id] = v; }
    sauver();
  },
  texteCarnet: (n, total) => {
    charger();
    const rendus = HABITATS.filter((h) => avancementHabitat(h.id) >= 1).length;
    return (n >= total ? "Album complet : tu es un vrai gardien de l'île ! " : `${n}/${total} animaux découverts. Une page s'ouvre à ta première bonne réponse sur chaque animal. `) + `Habitats qui ont retrouvé leurs couleurs : ${rendus}/${HABITATS.length}. Letchis précieux : 1 par nouvelle page, 10 par médaille d'habitat, 20 pour l'album complet.`;
  },
};

type Mission = { mode: "T" | "F" | "Q"; ids: string[] };

/** Nombre de cartes : 2 au niveau 1, 3 au niveau 2, puis 4. */
const nbCartes = (n: number) => (n <= 1 ? 2 : n === 2 ? 3 : 4);

/** Fabrique les rencontres d'un niveau : « trouve le gardien » (1 gardien parmi des intrus) ou « trouve l'intrus ». */
function genererMissions(n: number, rnd: () => number): Mission[] {
  const k = nbCartes(n);
  const sortie: Mission[] = [];
  const deja = new Set<string>();
  for (let i = 0; i < RENCONTRES; i++) {
    // « Qui suis-je ? » : à partir du niveau 3, une rencontre sur silhouettes (deux à partir du niveau 10)
    if (n >= 3 && (i === 2 || (n >= 10 && i === 4))) {
      let dispoQ = IDS_Q.filter((id) => !deja.has(id)); if (!dispoQ.length) dispoQ = IDS_Q;
      const repQ = dispoQ[Math.floor(rnd() * dispoQ.length)];
      deja.add(repQ);
      let fauxQ = melanger(IDS_Q.filter((id) => id !== repQ), rnd);
      if (n >= 8) fauxQ = [...fauxQ.filter((id) => famille(id) === famille(repQ)), ...fauxQ.filter((id) => famille(id) !== famille(repQ))];
      sortie.push({ mode: "Q", ids: [repQ, ...fauxQ.slice(0, k - 1)] });
      continue;
    }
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
  // habitat : couleur affichée (0 décor terne, 1 toutes ses couleurs), médaille gagnée pendant la partie
  hab = HABITATS[0]; col = 0; celeb = 0; medailleGagnee = false;
  // insectes 3D des cartes : une petite vue par carte d'insecte, refaite à chaque rencontre
  vues = new Map<string, VueInsectes>(); demandes = 0; detruit = false;
  get probleme() { return this.c.mode === "probleme"; }
  suite: Bouton = { x: 0, y: 0, w: 200, h: 54, texte: "Continuer", actif: true, appui: 0, couleur: "#2e8a4a" };
  indice: Bouton = { x: 0, y: 0, w: 250, h: 48, texte: "Un coup de pouce", actif: false, appui: 0, couleur: "#d9822b" };
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H;
    charger();
    this.hab = habitatDe(niveau); this.col = avancementHabitat(this.hab.id);
    imageLegere(c, "hab:" + this.hab.id, `/jeux/gardiens/habitats/${this.hab.id}.webp`); imageLegere(c, "hab:" + this.hab.id + "-terne", `/jeux/gardiens/habitats/${this.hab.id}-terne.webp`);
    this.dur = dureeSablier(niveau);
    this.missions = genererMissions(niveau, c.rnd);
    this.preparer();
  }
  get mission() { return this.missions[this.m]; }
  preparer(ordre?: string[]) {
    const ids = ordre && ordre.length === this.mission.ids.length ? ordre : melanger([...this.mission.ids], this.c.rnd);
    this.cartes = ids.map((id) => ({ id, x: 0, y: 0, w: 0, h: 0, etat: "", appui: 0, flip: 0, ecarte: false }));
    this.bonne = this.mission.mode === "Q" ? this.cartes.findIndex((ca) => ca.id === this.mission.ids[0])
      : this.cartes.findIndex((ca) => (this.mission.mode === "T" ? A[ca.id].gardien : !A[ca.id].gardien));
    this.repondu = false; this.touche = -1; this.indiceUtilise = false; this.compact = 0;
    this.reste = this.dur; this.delai = false; this.presqueDit = false;
    this.disposer(); this.hud();
    this.lancerInsectes();
  }
  /** Les insectes des cartes sont dessinés en 3D (vol, pattes, ailes) ; sans WebGL ou animations coupées, l'illustration ou l'emoji reste. */
  lancerInsectes() {
    this.vues.forEach((v) => v.detruire()); this.vues.clear();
    const num = ++this.demandes;
    if (this.mission.mode === "Q") return;   // « Qui suis-je ? » : silhouette
    for (const ca of this.cartes) {
      const d = INSECTES_3D[ca.id]; if (!d) continue;
      void VueInsectes.creer({ largeur: 256, hauteur: 256, camera: "face", echelle: d.echelle }).then((v) => {
        if (!v) return;
        if (this.detruit || num !== this.demandes) { v.detruire(); return; }
        const o: Record<string, unknown> = { position: [0, 1.3, 0], graine: 3 + ca.id.length };
        if (d.variante) o.variante = d.variante;
        v.ajouter(d.espece, o);
        this.vues.set(ca.id, v);
      });
    }
  }
  detruire() { this.detruit = true; this.vues.forEach((v) => v.detruire()); this.vues.clear(); }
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
      this.c.fx.texte((this.mission.mode === "Q" ? "Bien vu !" : this.mission.mode === "T" ? "Gardien sauvé !" : "Intrus trouvé !") + (vite >= 40 ? " Rapide !" : ""), cx, ca.y, "#ffe066", 24);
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
    const avant = save.hab[this.hab.id] || 0;
    if (avant < OBJ_HABITAT) {
      save.hab[this.hab.id] = avant + 1; sauver();
      if (avant + 1 >= OBJ_HABITAT) {
        this.medailleGagnee = true; this.celeb = 3.2;
        this.c.fx.etoiles(this.L / 2, this.H * 0.45, 60); this.c.kw.ev("record", this.L / 2, this.H * 0.45);
      }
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
      const pct = Math.round(avancementHabitat(this.hab.id) * 100);
      lignes.push(this.medailleGagnee ? `Médaille gagnée : ${this.hab.nom} a retrouvé toutes ses couleurs !` : pct >= 100 ? `${maj1(this.hab.nom)} a toutes ses couleurs.` : `${maj1(this.hab.nom)} a retrouvé ${pct} % de ses couleurs.`);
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
    this.vues.forEach((v) => v.maj(dt));
    this.compact = this.repondu ? vers(this.compact, 1, 6, dt) : 0;
    this.col = vers(this.col, avancementHabitat(this.hab.id), 2.5, dt);
    if (this.celeb > 0) this.celeb = Math.max(0, this.celeb - dt);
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
  /** Décor de l'habitat : la version terne, puis les couleurs qui reviennent au fil des bonnes réponses. */
  dessinerHabitat(ctx: CanvasRenderingContext2D) {
    const couvre = (im: HTMLImageElement) => {
      const s = Math.max(this.L / im.naturalWidth, this.H / im.naturalHeight) * 1.02, w = im.naturalWidth * s, h = im.naturalHeight * s;
      ctx.drawImage(im, (this.L - w) / 2, (this.H - h) / 2, w, h);
    };
    const terne = imageLegere(this.c, "hab:" + this.hab.id + "-terne", `/jeux/gardiens/habitats/${this.hab.id}-terne.webp`);
    const coul = imageLegere(this.c, "hab:" + this.hab.id, `/jeux/gardiens/habitats/${this.hab.id}.webp`);
    if (prete(terne)) couvre(terne);
    if (prete(coul) && this.col > 0.003) { ctx.save(); ctx.globalAlpha = Math.min(1, this.col); couvre(coul); ctx.restore(); }
    if (prete(terne) || prete(coul)) { ctx.fillStyle = "rgba(255,250,240,0.10)"; ctx.fillRect(0, 0, this.L, this.H); }
  }
  /** Rangée des six médailles : dorées quand l'habitat a retrouvé ses couleurs, pâles sinon, avec un anneau d'avancement pour l'habitat en cours. */
  dessinerMedailles(ctx: CanvasRenderingContext2D) {
    const t = 32, ec = 7, total = HABITATS.length * t + (HABITATS.length - 1) * ec, y = Math.max(6, this.H * 0.08 / 2 - t / 2);
    HABITATS.forEach((h, i) => {
      const x = (this.L - total) / 2 + i * (t + ec), cx = x + t / 2, cy = y + t / 2, gagnee = avancementHabitat(h.id) >= 1;
      const im = imageLegere(this.c, "med:" + h.id, `/jeux/gardiens/medailles/${h.id}.webp`);
      ctx.save();
      if (!gagnee) { ctx.fillStyle = "rgba(255,250,240,0.55)"; ctx.beginPath(); ctx.arc(cx, cy, t / 2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.45; }
      if (prete(im)) ctx.drawImage(im, x, y, t, t);
      ctx.restore();
      if (h.id === this.hab.id && !gagnee) {
        ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath();
        ctx.arc(cx, cy, t / 2 + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, this.col)); ctx.stroke();
      }
    });
  }
  /** Médaille qui apparaît quand un habitat retrouve toutes ses couleurs. */
  dessinerCelebration(ctx: CanvasRenderingContext2D) {
    if (this.celeb <= 0) return;
    const im = imageLegere(this.c, "med:" + this.hab.id, `/jeux/gardiens/medailles/${this.hab.id}.webp`);
    const dep = 3.2 - this.celeb, alpha = Math.min(1, dep * 4, this.celeb * 1.6), pop = 1 + 0.25 * Math.max(0, 1 - dep * 3);
    const taille = Math.min(this.L * 0.5, 170) * pop, cx = this.L / 2, cy = this.H * 0.4;
    ctx.save(); ctx.globalAlpha = alpha;
    if (prete(im)) ctx.drawImage(im, cx - taille / 2, cy - taille / 2, taille, taille);
    const w = Math.min(this.L - 40, 420);
    panneau(ctx, (this.L - w) / 2, cy + taille / 2 + 8, w, 54, "rgba(255,248,225,0.97)");
    paragraphe(ctx, `${maj1(this.hab.nom)} a retrouvé ses couleurs !`, this.L / 2, cy + taille / 2 + 18, w - 24, 19, "#7a4a10", "center", 800, 36);
    ctx.restore();
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    if (!this.mission) return;
    this.dessinerHabitat(ctx);
    this.dessinerMedailles(ctx);
    const q = this.mission.mode === "Q";
    const consigne = q ? `Où se cache ${min1(A[this.mission.ids[0]].nom)}\u00a0? Reconnais l'animal à son ombre.`
      : this.mission.mode === "T" ? "Trouve le gardien de l'île : l'animal qui vit ici naturellement." : "Trouve l'intrus : l'animal apporté par l'homme.";
    const w = Math.min(this.L - 40, 520);
    panneau(ctx, (this.L - w) / 2, this.H * 0.08, w, this.H * 0.11, q ? "rgba(225,235,255,0.96)" : this.mission.mode === "T" ? "rgba(225,250,225,0.96)" : "rgba(255,235,225,0.96)");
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
      const masque = q && !ouvert;   // « Qui suis-je ? » : on ne voit que l'ombre, sans le nom
      const vue3d = masque ? undefined : this.vues.get(ca.id);
      if (vue3d) {
        // Insecte vivant en 3D : même zone carrée que l'illustration.
        const zone = Math.min(ca.w - 24, ca.h * (ouvert ? 0.46 : 0.62));
        vue3d.dessiner(ctx, cx - zone / 2, ca.y + ca.h * (ouvert ? 0.5 : 0.38) - zone / 2, zone, zone);
      } else if (im && im.complete && im.naturalWidth > 0) {
        // Illustration : tient dans une zone carrée sans être déformée.
        const zone = Math.min(ca.w - 24, ca.h * (ouvert ? 0.46 : 0.62));
        const k = Math.min(zone / im.naturalWidth, zone / im.naturalHeight);
        const iw = im.naturalWidth * k, ih = im.naturalHeight * k;
        ctx.drawImage((masque && ombre(im, ca.id)) || im, cx - iw / 2, ca.y + ca.h * (ouvert ? 0.5 : 0.38) - ih / 2, iw, ih);
      } else {
        ctx.font = `${ca.h * (ouvert ? 0.36 : 0.42)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(a.emoji, cx, ca.y + ca.h * (ouvert ? 0.5 : 0.38));
      }
      // Les noms longs (« Le gecko vert de Manapany ») passent sur deux lignes ou rapetissent, sans déborder.
      paragraphe(ctx, masque ? "?" : a.nom, cx, ca.y + ca.h * 0.72, ca.w - 16, 18, "#3a2412", "center", 800, ca.h * 0.25);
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
    this.dessinerCelebration(ctx);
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
  bandeau: true,
  hautPortrait: 136,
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
      "Chaque bonne réponse ouvre une page de ton album et rend des couleurs à l'habitat.",
    ],
    probleme: [
      "Un sablier se vide : réponds avant la fin de la rencontre.",
      "Plus tu réponds vite, plus tu gagnes de points.",
      "Si le sablier est vide, on te montre la réponse et on continue.",
    ],
  },
  groupes: HABITATS.map((h) => ({ nom: maj1(h.nom), emoji: h.emoji, debut: h.debut, fin: h.fin })),
  themeFx: "oiseaux",
  nuit: (mode) => (mode === "probleme" ? 0.22 : 0),
  progression,
  images: Object.fromEntries(ILLUSTRES.map((id) => [cle(id), `/jeux/gardiens/${id}.webp`])),
  theme: THEMES.jardin,
  creer: (c, n) => new Gardiens(c, n),
};
export default def;
