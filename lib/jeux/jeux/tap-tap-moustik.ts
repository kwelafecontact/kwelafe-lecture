// Tap tap moustik : dans la cour d'une kaz, on écrase les moustiques tigres, on vide les gîtes (soucoupes, pneus, seaux, bâches)
// avant que l'eau stagnante ne donne de nouveaux moustiques, et on laisse tranquilles les abeilles et les papillons.
// 150 niveaux, 15 chapitres, un fait vérifié par chapitre. Aucun minuteur qui culpabilise : on ne perd jamais de progression.
import { type Contexte, type DefJeu, type Jeu, THEMES, arrondi, sprite, texteContour } from "../commun/moteur2d";
import { creerProgression, etoiles3, borne, graine } from "../commun/action-pei";
import { cadencePrecieux } from "../commun/cadence-precieux";
import { chargerKwPerf, kwPerfPret, type KwPerf } from "../commun/kwperf";

void chargerKwPerf();   // KwFX Perf : pas de temps fixe (le jeu se passe de lui s'il ne vient pas)

export const NIVEAUX = 150;
export const PAR_CHAPITRE = 10;

// Un fait par chapitre (15 chapitres). Repères de santé publique (ARS La Réunion, Santé publique France), reformulés.
export const SAVOIRS = [
  { titre: "Le moustique tigre", texte: "Le moustique tigre (Aedes albopictus) se reconnaît à ses rayures noires et blanches. Il vit à La Réunion." },
  { titre: "Seules les femelles piquent", texte: "Seules les femelles piquent : elles ont besoin de sang pour faire mûrir leurs œufs. Les mâles se nourrissent de nectar." },
  { titre: "Un fond d'eau suffit", texte: "Les moustiques pondent dans de l'eau stagnante. Une soucoupe, un bouchon de bouteille rempli d'eau peuvent suffire." },
  { titre: "Le cycle en quelques jours", texte: "Œuf, larve, nymphe, moustique : quand il fait chaud, le cycle peut tenir en une semaine environ. Vider les récipients chaque semaine le coupe." },
  { titre: "Des œufs patients", texte: "Les œufs du moustique tigre résistent au sec. Ils peuvent attendre plusieurs mois et éclosent à la prochaine pluie." },
  { titre: "Il pique le jour", texte: "Le moustique tigre pique surtout le jour, plutôt au début de la matinée et en fin d'après-midi." },
  { titre: "Il reste près de chez toi", texte: "Le moustique tigre s'éloigne peu de l'endroit où il est né, souvent à une centaine de mètres. Ton jardin compte vraiment." },
  { titre: "Dengue et chikungunya", texte: "Le moustique tigre peut transmettre la dengue et le chikungunya. La Réunion a connu une grande épidémie de chikungunya en 2005 et 2006." },
  { titre: "Se protéger", texte: "Pour se protéger : vêtements couvrants, répulsif adapté (demande conseil à ton pharmacien) et moustiquaire pour les bébés." },
  { titre: "Les gîtes à vider", texte: "Environ 80 % des gîtes sont créés par l'homme près de la maison : soucoupes, pneus, seaux, bâches, bidons, vases, gouttières, déchets." },
  { titre: "Les abeilles sont nos amies", texte: "Les abeilles et les papillons butinent les fleurs et aident les plantes à se reproduire : on les laisse tranquilles." },
  { titre: "Après la pluie", texte: "Après la pluie, vide tous les récipients : c'est le moment où les moustiques ont le plus d'eau pour pondre." },
  { titre: "Du sable dans la soucoupe", texte: "Mettre du sable humide dans les soucoupes de pots de fleurs, ou les retourner, évite que l'eau stagne." },
  { titre: "Les gouttières", texte: "Une gouttière bouchée garde de l'eau. Pense à la nettoyer : ce gîte-là est facile à oublier." },
  { titre: "Chacun son geste", texte: "En vidant chez toi, tu protèges aussi tes voisins. Les équipes de lutte contre les moustiques aident, mais le premier geste est le tien." },
];
const DEFIS = [
  { txt: "Écrase 25 moustiques en une partie", cle: "ecrases", cible: 25 },
  { txt: "Vide 8 gîtes en une partie", cle: "vides", cible: 8 },
  { txt: "Réussis un niveau sans piqûre", cle: "sanspiqure", cible: 1 },
  { txt: "Enchaîne 10 moustiques sans erreur", cle: "serie", cible: 10 },
  { txt: "Gagne un niveau en mode « Mi rode problèm »", cle: "probleme", cible: 1 },
  { txt: "Vide 3 gîtes avant qu'une larve devienne moustique", cle: "videssanslarve", cible: 3 },
];
const P = creerProgression("tap-tap-moustik", "Carnet anti-moustiques", DEFIS, SAVOIRS, "🦟");

export type Reglages = {
  cible: number; gites: number; apparition: number; vitesse: number; leurres: number; pluie: number; eclosion: number; maxVolants: number; chapitre: number;
};
/** Réglages d'un niveau (1 à 150) : tout grandit doucement, rien de brutal. Le mode « problèm » est un peu plus rapide. */
export function reglages(niveau: number, probleme: boolean): Reglages {
  const n = borne(Math.round(niveau), 1, NIVEAUX), k = probleme ? 1 : 0;
  return {
    cible: Math.min(46, 8 + Math.floor(n * 0.25) + k * 2),
    gites: Math.min(12, 3 + Math.floor(n / 12)),                         // jusqu'à 12 récipients à surveiller
    apparition: Math.max(0.55, 1.9 - n * 0.009 - k * 0.2),          // secondes entre deux moustiques
    vitesse: 66 + n * 0.9 + k * 12,                                    // px/s pour un écran de 400 px
    leurres: n < 4 ? 0 : Math.min(0.3, 0.06 + n * 0.0016),            // part d'abeilles et de papillons
    pluie: Math.max(10, 17 - n * 0.05),                                  // secondes entre deux averses : la pluie remplit les récipients
    eclosion: Math.max(5.5, 11 - n * 0.035 - k),                        // secondes avant qu'une larve devienne moustique
    maxVolants: Math.min(9, 3 + Math.floor(n / 14) + k),
    chapitre: Math.floor((n - 1) / PAR_CHAPITRE),
  };
}
export const savoirDuNiveau = (n: number) => SAVOIRS[Math.min(SAVOIRS.length - 1, reglages(n, false).chapitre)];

type Moustique = { x: number; y: number; ph: number; v: number; mort: number; pique: number; sort: boolean; fx: number };
type Leurre = { type: "abeille" | "papillon"; x: number; y: number; vx: number; ph: number; ok: number };
type TypeGite = "soucoupe" | "pneu" | "seau" | "bache" | "vase" | "bidon" | "pot" | "gouttiere" | "boite" | "bassine" | "coco" | "brouette";
type Gite = { type: TypeGite; x: number; y: number; eau: number; larve: number; ph: number; vide: number };
const TYPES_GITES: TypeGite[] = ["soucoupe", "pneu", "seau", "bache", "vase", "bidon", "pot", "gouttiere", "boite", "bassine", "coco", "brouette"];
const NOMS_GITES: Record<TypeGite, string> = { soucoupe: "soucoupe", pneu: "pneu", seau: "seau", bache: "bâche", vase: "vase", bidon: "bidon", pot: "coupelle de pot", gouttiere: "gouttière", boite: "boîte de conserve", bassine: "bassine", coco: "noix de coco vide", brouette: "brouette" };
// Le bon geste pour chaque gîte (repères de la lutte anti-vectorielle de l'ARS La Réunion, reformulés).
const CONSEILS: Record<TypeGite, string> = {
  soucoupe: "Soucoupe vidée : mets du sable humide dedans ou range-la.",
  pneu: "Pneu vidé : abrite-le de la pluie ou recouvre-le.",
  seau: "Seau vidé : range-le retourné, à l'abri de la pluie.",
  bache: "Bâche vidée : tends-la pour que l'eau ne s'y installe pas.",
  vase: "Vase vidé : change l'eau des vases et des boutures chaque semaine.",
  bidon: "Bidon vidé : un réservoir se couvre avec un tissu ou un couvercle.",
  pot: "Coupelle vidée : vide les coupelles sous les pots chaque semaine.",
  gouttiere: "Gouttière nettoyée : l'eau doit bien s'écouler.",
  boite: "Boîte vidée : jette les petits déchets dans une poubelle fermée.",
  bassine: "Bassine vidée : range-la retournée.",
  coco: "Noix de coco vidée : les déchets verts retiennent l'eau, jette-les.",
  brouette: "Brouette vidée : retourne-la après chaque usage.",
};

class Moustik implements Jeu {
  L: number; H: number; pb: boolean; r: Reglages; niveau: number;
  moustiques: Moustique[] = []; leurres: Leurre[] = []; gites: Gite[] = [];
  ecrases = 0; vides = 0; piqures = 0; erreurs = 0; serie = 0; serieMax = 0; videsSansLarve = 0; score = 0;
  protection = 3; fini = false; temps = 0; prochain = 1.4; pluieDans = 0; pluieT = 0; pluiesVues = 0; sortie = 0; intro = 1.3;
  appui = false; rate = false; conseilsVus = new Set<TypeGite>(); etapeVue = 0; flash = 0; bulle = ""; bulleT = 0;
  lt: { x: number; y: number; t: number; vie: number } | null = null; ltPris = 0; ltDans = 25;
  ltPartie = Date.now() + "-" + Math.floor(Math.random() * 1e6);
  rnd: () => number; private P: KwPerf | null = null; private pas: { avancer: (dt: number) => number } | null = null;
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor(private c: Contexte, niveau: number) {
    this.L = c.L; this.H = c.H; this.niveau = niveau; this.pb = c.mode === "probleme"; this.r = reglages(niveau, this.pb);
    this.rnd = graine(9000 + niveau * 31);
    this.pluieDans = niveau < 8 ? 5 + this.rnd() * 2 : this.r.pluie * (0.5 + this.rnd() * 0.4);   // la première averse vient vite : on la voit remplir les récipients
    this.placerGites();
    this.gites.forEach((g, i) => { if (niveau >= 8 && i % 2 === 0) { g.eau = 0.55 + this.rnd() * 0.3; g.larve = this.rnd() * this.r.eclosion * 0.4; } });
    this.hud();
    const prem = (niveau - 1) % PAR_CHAPITRE === 0;
    if (prem) this.timers.push(setTimeout(() => this.c.kw.banniere(`Chapitre ${this.r.chapitre + 1} · ${SAVOIRS[this.r.chapitre].titre}`, 0.7), 500));
  }

  // ---- géométrie : recalculée à chaque image, donc toujours juste après une rotation de l'écran
  geo() {
    const L = this.L, H = this.H, pay = L > H * 1.1, haut = 10, u = borne(Math.min(L, H) / 400, 0.8, 1.7);
    const sol = haut + (H - haut) * (pay ? 0.52 : 0.5), bas = H - (pay ? 22 : 34);
    const kaz = { x: L / 2, y: sol + (bas - sol) * 0.28, s: Math.min(L * 0.3, (bas - sol) * 0.62) };
    return { L, H, pay, haut, u, sol, bas, kaz, cible: { x: kaz.x, y: kaz.y - kaz.s * 0.15 } };
  }
  placerGites() {
    const g = this.geo(), n = this.r.gites, { rangs, parRang } = this.rangs(), ligneY = g.bas - Math.min(54 * g.u, (g.bas - g.sol) * 0.22), t = this.tailleGite();
    const marge = Math.max(40, g.L * 0.08);
    this.gites = Array.from({ length: n }, (_, i) => {
      const rang = Math.floor(i / parRang), k = i % parRang, nr = Math.min(parRang, n - rang * parRang), pas = nr > 1 ? (g.L - 2 * marge) / (nr - 1) : 0;
      return { type: TYPES_GITES[(i + this.niveau) % TYPES_GITES.length], x: nr > 1 ? marge + pas * k : g.L / 2, y: ligneY - (rangs - 1 - rang) * (t * 1.15 + 14), eau: 0, larve: 0, ph: i * 1.7, vide: 0 };
    });
  }
  redim(L: number, H: number) { this.L = L; this.H = H; const eaux = this.gites.map((x) => ({ e: x.eau, l: x.larve })); this.placerGites(); this.gites.forEach((x, i) => { x.eau = eaux[i]?.e ?? 0; x.larve = eaux[i]?.l ?? 0; }); }
  /** Taille d'un gîte à l'écran (même valeur pour le dessin et le toucher). */
  /** En paysage, tout sur une ligne (jusqu'à 12) ; en portrait, des rangs de 6 au plus. */
  rangs() { const g = this.geo(), n = this.r.gites, max = g.pay ? 12 : 6, rangs = Math.ceil(n / max); return { rangs, parRang: Math.ceil(n / rangs) }; }
  tailleGite() { const g = this.geo(), { rangs, parRang } = this.rangs(); return Math.min((g.L / (parRang + 0.6)) * 0.8, 76 * g.u, ((g.bas - g.sol) * 0.34) / (rangs > 1 ? 1.5 : 1)); }
  pleins() { return this.gites.filter((x) => x.eau > 0.2).length; }
  private hudCle = "";
  hud() {
    const objectif = `Moustiques ${Math.min(this.ecrases, this.r.cible)}/${this.r.cible}`, info = `${"♥".repeat(Math.max(0, this.protection))}${"♡".repeat(Math.max(0, 3 - this.protection))} · gîtes pleins ${this.pleins()}`, cle = `${this.score}|${objectif}|${info}`;
    if (cle === this.hudCle) return;   // on ne touche à l'affichage que si quelque chose a changé
    this.hudCle = cle; this.c.hud({ score: this.score, objectif, info });
  }
  dire(t: string, d = 2.2) { this.bulle = t; this.bulleT = d; }

  // ---- règles
  lacher(depuis?: Gite) {
    const g = this.geo(), k = this.rnd();
    let x: number, y: number;
    if (depuis) { x = depuis.x; y = depuis.y - 20; }
    else if (k < 0.4) { x = -20; y = g.haut + this.rnd() * (g.sol - g.haut); }
    else if (k < 0.8) { x = g.L + 20; y = g.haut + this.rnd() * (g.sol - g.haut); }
    else { x = g.L * (0.15 + this.rnd() * 0.7); y = g.haut - 10; }
    this.moustiques.push({ x, y, ph: this.rnd() * 6, v: 1 + this.rnd() * 0.35, mort: 0, pique: 0, sort: false, fx: depuis ? 1 : 0 });
  }
  lacherLeurre() {
    const g = this.geo(), droite = this.rnd() < 0.5, y = g.haut + 20 + this.rnd() * (g.sol - g.haut - 40);
    this.leurres.push({ type: this.rnd() < 0.5 ? "abeille" : "papillon", x: droite ? g.L + 20 : -20, y, vx: (droite ? -1 : 1) * (40 + this.rnd() * 30) * g.u, ph: this.rnd() * 6, ok: 0 });
  }
  ecraser(m: Moustique) {
    if (m.mort) return;
    m.mort = 0.01; this.ecrases++; this.serie++; this.serieMax = Math.max(this.serieMax, this.serie);
    const g = this.geo(), kw = this.c.kw; kw.joue("etincelles", m.x, m.y, { intensite: 0.4 }); const r = kw.ev("bonne", m.x, m.y);
    const gain = 10 * Math.max(1, r.m) + (this.serie >= 5 ? 5 : 0); this.score += gain;
    this.c.fx.gerbe(m.x, m.y, "#ffe9b5", 8, 200, 1, 300); this.c.fx.texte(`+${gain}`, m.x, m.y - 14 * g.u, "#ffe066", 18);
    if (this.serie > 0 && this.serie % 5 === 0) this.c.fx.texte(`x${this.serie} !`, m.x, m.y - 40 * g.u, "#ff9ec2", 22);
    this.c.sons.pop(Math.min(6, this.serie)); this.hud();
  }
  vider(g: Gite) {
    if (g.eau <= 0.2) { this.dire("Ce gîte est déjà vide : bravo !", 1.6); return; }
    const avantLarve = g.larve > 0.1, k = this.geo();
    g.eau = 0; g.larve = 0; g.vide = 0.7; this.vides++; if (avantLarve) this.videsSansLarve++;
    this.score += 15; this.serie++; this.serieMax = Math.max(this.serieMax, this.serie);
    this.c.kw.joue("eclat", g.x, g.y, { intensite: 0.4 }); this.c.kw.ev("bonne", g.x, g.y); this.c.fx.gerbe(g.x, g.y - 8, "#7fd8ff", 16, 220, 0, 500); this.c.fx.texte("+15", g.x, g.y - 34 * k.u, "#9be7ff", 18);
    this.c.sons.eau(0.35);
    if (!this.conseilsVus.has(g.type)) { this.conseilsVus.add(g.type); this.dire(CONSEILS[g.type], 3.2); }
    this.hud();
  }
  erreur(x: number, y: number, txt: string) {
    this.erreurs++; this.serie = 0; this.c.kw.ev("erreur", x, y); this.c.sons.mauvais(); this.c.fx.texte("Oups !", x, y - 16, "#ffb0a0", 20); this.dire(txt, 2.4); this.hud();
  }
  piquer(m: Moustique) {
    m.sort = true; this.piqures++; this.serie = 0;
    if (this.pb) this.protection = Math.max(0, this.protection - 1);
    this.c.kw.ev("erreur", m.x, m.y); this.c.sons.mauvais(); this.c.fx.secouer(0.15); this.c.fx.eclair("255,120,120", 0.18);
    this.c.fx.texte("Aïe, piqûre !", m.x, m.y - 24, "#ffb0a0", 20); this.hud();
  }

  // ---- toucher : un doigt qui glisse écrase tout ce qu'il frôle
  agir(x: number, y: number, glisse: boolean) {
    if (this.fini) { if (!glisse) this.c.kw.joue("etincelles", x, y, { intensite: 0.3 }); return; }   // niveau fini : le doigt reçoit quand même une réponse
    const g = this.geo();
    if (this.lt && Math.hypot(x - this.lt.x, y - this.lt.y) < 50) { this.prendreLetchi(); return; }
    let best: Moustique | null = null, bd = 1e9;
    for (const m of this.moustiques) { if (m.mort || m.sort) continue; const d = Math.hypot(x - m.x, y - m.y); if (d < bd) { bd = d; best = m; } }
    if (best && bd < 38 * g.u + (glisse ? 0 : 8)) { this.ecraser(best); return; }
    if (glisse) return;
    this.rate = true;
    for (const l of this.leurres) if (Math.hypot(x - l.x, y - l.y) < 36 * g.u) { l.ok = 1; this.erreur(l.x, l.y, l.type === "abeille" ? "Ça, c'est une abeille : on la laisse butiner." : "Ça, c'est un papillon : il ne pique pas."); return; }
    const t = this.tailleGite();
    for (const gi of this.gites) if (Math.abs(x - gi.x) < t * 0.62 && y > gi.y - t * 0.8 && y < gi.y + t * 0.6) { this.vider(gi); return; }
    // rien touché : le jeu répond quand même (petite onde et clic), pour que le doigt se sente écouté
    this.c.fx.gerbe(x, y, "#ffffff", 5, 120, 0, 200); this.c.kw.joue("etincelles", x, y, { intensite: 0.3 }); this.c.sons.clic();
  }
  down(x: number, y: number) { this.appui = true; this.agir(x, y, false); }
  move(x: number, y: number) { if (this.appui) this.agir(x, y, true); }
  up() { this.appui = false; }

  // ---- letchi précieux (toutes les 3 à 5 minutes de jeu, jamais plus de 3 par partie)
  lancerLetchi() {
    const g = this.geo(); this.lt = { x: g.L * (0.15 + this.rnd() * 0.7), y: g.haut + (g.sol - g.haut) * (0.25 + this.rnd() * 0.4), t: 0, vie: 9 };
    this.c.kw.joue("poussiereOr", this.lt.x, this.lt.y, { intensite: 0.7 }); this.c.kw.banniere("Un letchi précieux !", 0.9);
  }
  prendreLetchi() {
    const l = this.lt; if (!l) return; this.lt = null; this.ltPris++;
    this.c.kw.ev("letchi", l.x, l.y, { n: 1 }); this.c.kw.joue("poussiereOr", l.x, l.y, { intensite: 1 }); this.c.kw.eclat(l.x, l.y, "#FF7AA8", 140, 520);
    this.c.kw.banniere("Letchi précieux !", 1); this.c.fx.gerbe(l.x, l.y, "#ff8ab4", 26, 300, 1); this.c.fx.etoiles(l.x, l.y, 18); this.c.sons.piece?.();
  }

  // ---- boucle
  maj(dt: number) {
    if (!this.P) this.P = kwPerfPret();
    if (this.P && !this.pas) this.pas = this.P.pasFixe({ pas: 1 / 60, maxPas: 6, maj: (d) => this.avance(d) });
    if (this.pas) this.pas.avancer(dt); else this.avance(dt);
  }
  avance(dt: number) {
    this.temps += dt; this.flash = Math.max(0, this.flash - dt * 2); this.bulleT = Math.max(0, this.bulleT - dt);
    if (this.sortie > 0) { this.sortie -= dt; if (this.sortie <= 0) this.finir(); return; }
    if (this.fini) return;
    const g = this.geo(), kw = this.c.kw;
    if (this.intro > 0) { this.intro -= dt; return; }
    const lent = this.pb ? 1 : 0.8;
    // apparition des moustiques et des leurres
    this.prochain -= dt;
    if (this.prochain <= 0) {
      const vivants = this.moustiques.filter((m) => !m.mort && !m.sort).length;
      if (vivants < this.r.maxVolants) { if (this.rnd() < this.r.leurres) this.lacherLeurre(); else this.lacher(); }
      this.prochain = (this.r.apparition * (this.pb ? 1 : 1.15)) * (0.7 + this.rnd() * 0.6);
    }
    // eau des gîtes : l'eau stagne, les larves grandissent, puis un moustique sort
    this.pluieDans -= dt;
    if (this.pluieDans <= 0) { this.pluieT = 4.5; this.pluieDans = this.r.pluie * (0.8 + this.rnd() * 0.5); this.dire(this.pluiesVues++ === 0 ? "Il pleut : l'eau remplit les récipients. Vide-les !" : "Il pleut ! Vide les récipients.", 3.2); kw.banniere("Il pleut !", 0.6); this.c.sons.eau(0.25); for (const gi of this.gites) kw.joue("eclat", gi.x, gi.y - 6, { intensite: 0.18 }); }   // un petit plouf sur chaque récipient
    if (this.pluieT > 0) this.pluieT -= dt;
    for (const gi of this.gites) {
      gi.ph += dt; gi.vide = Math.max(0, gi.vide - dt * 1.4);
      if (this.pluieT > 0) gi.eau = Math.min(1, gi.eau + dt * (0.3 + 0.06 * Math.sin(gi.ph * 3)));
      if (gi.eau > 0.2) {
        gi.larve += dt * (this.pb ? 1 : 0.8);
        if (this.etapeVue < 1 && gi.larve > this.r.eclosion * 0.3) { this.etapeVue = 1; this.dire("Des larves dans l'eau ! Vide le gîte avant qu'elles deviennent moustiques.", 3); }
        if (gi.larve >= this.r.eclosion) { gi.larve = this.r.eclosion * 0.15; this.lacher(gi); this.dire("Une larve est devenue moustique : vide le gîte !", 2.6); this.c.sons.swoosh(); }
      }
    }
    // vol des moustiques vers la kaz
    for (const m of this.moustiques) {
      if (m.mort) { m.mort += dt; continue; }
      m.ph += dt;
      if (m.sort) { m.y -= 120 * dt; m.x += Math.sin(m.ph * 9) * 40 * dt; continue; }
      const dx = g.cible.x - m.x, dy = g.cible.y - m.y, d = Math.hypot(dx, dy) || 1, sp = this.r.vitesse * g.u * m.v * lent * (0.75 + 0.45 * Math.sin(m.ph * 2.3));
      const bx = (-dy / d) * Math.sin(m.ph * 5.4) * 0.9, by = (dx / d) * Math.sin(m.ph * 5.4) * 0.9;   // zigzag
      m.x += ((dx / d) + bx) * sp * dt; m.y += ((dy / d) + by) * sp * dt;
      if (d < 46 * g.u) { m.pique += dt; if (m.pique > 0.7) this.piquer(m); } else m.pique = Math.max(0, m.pique - dt);
    }
    for (const l of this.leurres) { l.ph += dt; l.x += l.vx * dt; l.y += Math.sin(l.ph * 2.1) * 18 * dt; if (l.ok) l.ok += dt; }
    this.moustiques = this.moustiques.filter((m) => m.mort < 0.5 && m.y > -60);
    this.leurres = this.leurres.filter((l) => l.x > -60 && l.x < g.L + 60 && l.ok < 0.7);
    // letchi précieux
    if (this.lt) { this.lt.t += dt; this.lt.vie -= dt; if (this.lt.vie <= 0) { this.lt = null; } }
    else if (this.ltPris < 3 && this.temps > 20 && (this.ltDans -= dt) <= 0) { this.ltDans = 12; if (cadencePrecieux.demander()) this.lancerLetchi(); }
    // fin du niveau
    if (this.ecrases >= this.r.cible) { this.fini = true; this.sortie = 0.9; this.c.fx.etoiles(g.L / 2, g.H * 0.4, 26); this.c.kw.ev("niveau");  }
    else if (this.pb && this.protection <= 0) { this.fini = true; this.sortie = 0.9; }
    this.hud();
  }
  finir() {
    const gagne = this.ecrases >= this.r.cible, e = !gagne ? 0 : etoiles3(3 - Math.min(2, this.piqures + Math.floor(this.erreurs / 3)), [1, 2, 3]);
    const lignes: string[] = [`${this.ecrases} moustique${this.ecrases > 1 ? "s" : ""} écrasé${this.ecrases > 1 ? "s" : ""} · ${this.vides} gîte${this.vides > 1 ? "s" : ""} vidé${this.vides > 1 ? "s" : ""}`];
    if (gagne && this.piqures === 0) lignes.push("Aucune piqûre : ta famille est bien protégée !");
    if (this.ltPris) lignes.push(`💎 ${this.ltPris} letchi${this.ltPris > 1 ? "s" : ""} précieux brisé${this.ltPris > 1 ? "s" : ""}`);
    const b = P.bilan(this.score, { ecrases: this.ecrases, vides: this.vides, sanspiqure: gagne && this.piqures === 0 ? 1 : 0, serie: this.serieMax, probleme: gagne && this.pb ? 1 : 0, videssanslarve: this.videsSansLarve }, this.c.rnd);
    lignes.push(...b.lignes);
    const fait = gagne ? savoirDuNiveau(this.niveau) : { titre: "Pour la prochaine fois", texte: "Vide d'abord les gîtes pleins : sans eau stagnante, il n'y a plus de nouveaux moustiques." };
    this.c.fin({ gagne, score: this.score, etoiles: Math.max(e, gagne ? 1 : 0), lignes, savoir: { titre: "Lé vré ! " + fait.titre, texte: fait.texte }, extra: { ltPartie: this.ltPartie, ltPrecieux: Math.min(3, this.ltPris) } });
  }
  detruire() { this.timers.forEach(clearTimeout); this.timers = []; }

  // ---- dessin
  dessiner(ctx: CanvasRenderingContext2D) {
    const g = this.geo(), u = g.u;
    this.fond(ctx, g);
    this.kaz(ctx, g);
    const t = this.tailleGite();
    this.gites.forEach((gi) => this.gite(ctx, gi, t));
    for (const l of this.leurres) this.leurre(ctx, l, u);
    for (const m of this.moustiques) this.moustique(ctx, m, u);
    if (this.pluieT > 0) this.pluie(ctx, g);
    if (this.lt && !this.fini) {
      const { x, y } = this.lt, clig = this.lt.vie < 2.5 ? 0.55 + 0.45 * Math.sin(this.lt.t * 16) : 1, yy = y + Math.sin(this.lt.t * 2.4) * 6;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = clig;
      const hg = ctx.createRadialGradient(x, yy, 4, x, yy, 58); hg.addColorStop(0, "rgba(255,130,175,0.65)"); hg.addColorStop(1, "rgba(255,60,120,0)"); ctx.fillStyle = hg; ctx.fillRect(x - 70, yy - 70, 140, 140); ctx.restore();
      ctx.save(); ctx.globalAlpha = clig; sprite(ctx, this.c.img("precieux"), x, yy, 62, Math.sin(this.lt.t * 3) * 0.2); ctx.restore();
    }
    // bulle d'information : une phrase courte, au-dessus de la kaz, jamais sous les boutons
    if (this.bulleT > 0) {
      const a = Math.min(1, this.bulleT * 2), w = Math.min(g.L - 24, 340 * Math.max(0.9, g.u)), y = g.haut + 74, fs = Math.round(13 * Math.max(0.95, g.u));
      ctx.save(); ctx.globalAlpha = a; ctx.font = `800 ${fs}px Nunito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      // la phrase passe à la ligne (deux lignes au plus) au lieu d'être coupée
      const lignes: string[] = []; let cur = "";
      for (const mot of this.bulle.split(" ")) { const essai = cur ? cur + " " + mot : mot; if (ctx.measureText(essai).width > w - 20 && cur) { lignes.push(cur); cur = mot; } else cur = essai; }
      if (cur) lignes.push(cur);
      const nl = Math.min(2, lignes.length), hb = 14 + nl * (fs + 4);
      ctx.fillStyle = "rgba(20,40,30,0.78)"; arrondi(ctx, g.L / 2 - w / 2, y + 8 - hb, w, hb, 14); ctx.fill(); ctx.fillStyle = "#fff";
      for (let q = 0; q < nl; q++) { let txt = lignes[q]; if (q === 1 && lignes.length > 2) txt += "…"; ctx.fillText(txt, g.L / 2, y + 8 - hb + 7 + (fs + 4) * (q + 0.5)); }
      ctx.restore();
    }
    if (this.intro > 0 && this.niveau === 1) texteContour(ctx, "Écrase les moustiques, vide l'eau de la pluie", g.L / 2, g.haut + 24, Math.round(17 * Math.max(0.9, u)), "#fff");
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.3})`; ctx.fillRect(0, 0, g.L, g.H); }
  }
  fond(ctx: CanvasRenderingContext2D, g: ReturnType<Moustik["geo"]>) {
    const ciel = ctx.createLinearGradient(0, 0, 0, g.sol); ciel.addColorStop(0, this.pluieT > 0 ? "#7e93a0" : "#8fd3ee"); ciel.addColorStop(1, this.pluieT > 0 ? "#b9c8cc" : "#ffe9b0"); ctx.fillStyle = ciel; ctx.fillRect(0, 0, g.L, g.sol + 2);
    this.cielVivant(ctx, g);
    // remparts lointains et cocotiers : de quoi sentir La Réunion
    ctx.fillStyle = "#5d8f76"; ctx.beginPath(); ctx.moveTo(0, g.sol); const pics = 7; for (let i = 0; i <= pics; i++) ctx.lineTo((g.L / pics) * i, g.sol - (18 + ((i * 37) % 28)) * g.u * (i % 2 ? 1.2 : 0.8)); ctx.lineTo(g.L, g.sol); ctx.fill();
    ctx.fillStyle = "#437a5c"; ctx.beginPath(); ctx.moveTo(0, g.sol); for (let i = 0; i <= 9; i++) ctx.lineTo((g.L / 9) * i, g.sol - (8 + ((i * 53) % 16)) * g.u); ctx.lineTo(g.L, g.sol); ctx.fill();
    for (const px of [g.L * 0.07, g.L * 0.93]) {   // cocotiers qui se balancent dans l'alizé
      const h = 70 * g.u, sw = Math.sin(this.temps * 1.3 + px) * 6 * g.u;
      ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 5 * g.u; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(px, g.sol + 6); ctx.quadraticCurveTo(px + sw * 0.5, g.sol - h * 0.5, px + sw, g.sol - h); ctx.stroke();
      ctx.fillStyle = "#2f8f4a"; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(this.temps * 1.8 + i) * 0.07; ctx.beginPath(); ctx.moveTo(px + sw, g.sol - h); ctx.quadraticCurveTo(px + sw + Math.cos(a) * 26 * g.u, g.sol - h + Math.sin(a) * 26 * g.u - 8, px + sw + Math.cos(a) * 40 * g.u, g.sol - h + Math.sin(a) * 40 * g.u + 10 * g.u); ctx.quadraticCurveTo(px + sw + Math.cos(a) * 24 * g.u, g.sol - h + Math.sin(a) * 24 * g.u + 2, px + sw, g.sol - h); ctx.fill(); }
    }
    const sol = ctx.createLinearGradient(0, g.sol, 0, g.H); sol.addColorStop(0, "#7bbf5a"); sol.addColorStop(0.5, "#5ea348"); sol.addColorStop(1, "#4a8a3c"); ctx.fillStyle = sol; ctx.fillRect(0, g.sol, g.L, g.H - g.sol);
    ctx.fillStyle = "rgba(255,255,255,0.12)"; for (let i = 0; i < 14; i++) { const x = ((i * 97) % 100) / 100 * g.L, y = g.sol + 8 + (((i * 53) % 100) / 100) * (g.H - g.sol - 16); ctx.beginPath(); ctx.ellipse(x, y, 16 * g.u, 4 * g.u, 0, 0, 7); ctx.fill(); }
    // fleurs de bougainvillée au bord du jardin
    for (let i = 0; i < 6; i++) { const x = ((i * 191 + 40) % 100) / 100 * g.L, y = g.sol + 14 + (i % 3) * 10 * g.u; ctx.fillStyle = i % 2 ? "#e0409a" : "#ff7a2e"; ctx.beginPath(); ctx.arc(x, y, 4 * g.u, 0, 7); ctx.fill(); }
  }
  /** Le décor ne reste jamais immobile : nuages qui dérivent, soleil qui respire, paille-en-queue qui passe, cocotiers qui se balancent. */
  cielVivant(ctx: CanvasRenderingContext2D, g: ReturnType<Moustik["geo"]>) {
    const t = this.temps, pluie = this.pluieT > 0;
    // soleil bas qui respire
    const sx = g.L * 0.82, sy = g.sol * 0.38, sr = g.u * (46 + Math.sin(t * 0.9) * 5);
    const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr * 2.4); sg.addColorStop(0, pluie ? "rgba(255,255,255,0.25)" : "rgba(255,245,190,0.95)"); sg.addColorStop(0.4, pluie ? "rgba(255,255,255,0.1)" : "rgba(255,225,140,0.45)"); sg.addColorStop(1, "rgba(255,225,140,0)");
    ctx.fillStyle = sg; ctx.fillRect(sx - sr * 2.4, sy - sr * 2.4, sr * 4.8, sr * 4.8);
    // nuages qui dérivent d'un bord à l'autre
    for (let i = 0; i < 5; i++) {
      const w = (110 + i * 38) * g.u, x = (((t * (9 + i * 4) + i * 260) % (g.L + 2 * w)) - w), y = g.haut + 14 * g.u + i * ((g.sol - g.haut) * 0.13);
      ctx.fillStyle = pluie ? "rgba(120,135,145,0.8)" : "rgba(255,255,255,0.88)";
      for (const [dx, dy, r] of [[0, 0, 0.3], [0.28, -0.12, 0.38], [0.58, -0.02, 0.32], [0.82, 0.04, 0.24]] as const) { ctx.beginPath(); ctx.ellipse(x + dx * w, y + dy * w * 0.5, r * w * 0.55, r * w * 0.34, 0, 0, 7); ctx.fill(); }
    }
    // un paille-en-queue (l'oiseau emblème de l'île) traverse le ciel de temps en temps
    const cycle = (t * 0.06) % 1;
    if (cycle < 0.6 && !pluie) {
      const k = cycle / 0.6, bx = -40 + k * (g.L + 80), by = g.haut + (g.sol - g.haut) * 0.3 + Math.sin(k * 9) * 8 * g.u, ail = Math.sin(t * 8) * 6 * g.u;
      ctx.save(); ctx.translate(bx, by); ctx.scale(g.u, g.u); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-16, ail); ctx.quadraticCurveTo(-6, -6, 0, 0); ctx.quadraticCurveTo(6, -6, 16, ail); ctx.stroke();
      ctx.strokeStyle = "#e0412f"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-1, 2); ctx.lineTo(-30, 8); ctx.stroke(); ctx.restore();
    }
  }
  kaz(ctx: CanvasRenderingContext2D, g: ReturnType<Moustik["geo"]>) {
    const { x, y, s } = g.kaz; ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100);
    ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(0, 40, 80, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#f3d9a4"; ctx.fillRect(-60, -30, 120, 70);                       // murs
    ctx.fillStyle = "#c8372d"; ctx.beginPath(); ctx.moveTo(-72, -28); ctx.lineTo(0, -78); ctx.lineTo(72, -28); ctx.closePath(); ctx.fill();   // toit de tôle rouge
    ctx.fillStyle = "#a82a22"; ctx.fillRect(-72, -30, 144, 5);
    ctx.fillStyle = "#4a8f9c"; ctx.fillRect(-48, -8, 26, 30); ctx.fillRect(22, -8, 26, 30);   // volets
    ctx.fillStyle = "#8a5530"; arrondi(ctx, -13, 2, 26, 38, 4); ctx.fill();         // la porte
    ctx.fillStyle = "#fff"; ctx.fillRect(-60, 36, 120, 4);                           // la varangue
    // un enfant sur la varangue : c'est lui qu'on protège
    ctx.fillStyle = "#ffcf5a"; ctx.beginPath(); ctx.arc(0, 18, 8, 0, 7); ctx.fill(); ctx.fillStyle = "#1a1410"; ctx.beginPath(); ctx.arc(0, 15, 8.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#e0412f"; arrondi(ctx, -8, 26, 16, 12, 4); ctx.fill();
    ctx.restore();
  }
  gite(ctx: CanvasRenderingContext2D, gi: Gite, t: number) {
    const { x, y } = gi, w = t, f = gi.eau;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.beginPath(); ctx.ellipse(0, 6, w * 0.5, w * 0.12, 0, 0, 7); ctx.fill();
    const eau = (rx: number, ry: number, cy: number) => {
      if (f <= 0.02) return;
      ctx.fillStyle = `rgba(80,170,215,${0.55 + 0.35 * f})`; ctx.beginPath(); ctx.ellipse(0, cy, rx * Math.max(0.5, f), ry * Math.max(0.5, f), 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, cy, rx * Math.max(0.5, f) * 0.6, ry * Math.max(0.5, f) * 0.6, 0, 0, 5); ctx.stroke();
      const k = gi.larve / this.r.eclosion;
      if (f > 0.2 && k > 0.05) {
        if (k < 0.3) { ctx.fillStyle = "#2a2018"; for (let q = 0; q < 6; q++) { const a = q * 1.05 + 0.4; ctx.beginPath(); ctx.ellipse(Math.cos(a) * rx * 0.62, cy + Math.sin(a) * ry * 0.5, 1.8, 1, 0, 0, 7); ctx.fill(); } }   // œufs sur le bord
        else if (k < 0.7) { ctx.strokeStyle = "#2a2018"; ctx.lineWidth = 1.8; ctx.lineCap = "round"; for (let q = 0; q < 3; q++) { const lx = (q - 1) * rx * 0.4 + Math.sin(gi.ph * 3 + q) * 3, ly = cy + Math.cos(gi.ph * 2.4 + q * 2) * ry * 0.3; ctx.beginPath(); ctx.moveTo(lx - 3, ly); ctx.quadraticCurveTo(lx, ly - 3 + Math.sin(gi.ph * 8 + q) * 2, lx + 3, ly); ctx.stroke(); } }   // larves qui frétillent
        else { ctx.fillStyle = "#3a2c20"; for (let q = 0; q < 3; q++) { const lx = (q - 1) * rx * 0.42 + Math.sin(gi.ph * 2 + q) * 2, ly = cy + Math.cos(gi.ph * 1.7 + q * 2) * ry * 0.25; ctx.beginPath(); ctx.arc(lx, ly, 3.2, 0, 7); ctx.fill(); ctx.strokeStyle = "#3a2c20"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(lx + 2, ly + 1); ctx.quadraticCurveTo(lx + 6, ly + 3, lx + 5, ly - 1); ctx.stroke(); } }   // nymphes en virgule, prêtes à sortir
      }
    };
    switch (gi.type) {
      case "soucoupe": ctx.fillStyle = "#c8643a"; ctx.beginPath(); ctx.ellipse(0, -4, w * 0.5, w * 0.17, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#a84e2c"; ctx.beginPath(); ctx.ellipse(0, -4, w * 0.4, w * 0.12, 0, 0, 7); ctx.fill(); eau(w * 0.38, w * 0.1, -4); break;
      case "pneu": ctx.strokeStyle = "#26262c"; ctx.lineWidth = w * 0.2; ctx.beginPath(); ctx.ellipse(0, -w * 0.14, w * 0.36, w * 0.18, 0, 0, 7); ctx.stroke(); eau(w * 0.22, w * 0.09, -w * 0.14); break;
      case "seau": ctx.fillStyle = "#2f78c8"; ctx.beginPath(); ctx.moveTo(-w * 0.28, -w * 0.5); ctx.lineTo(w * 0.28, -w * 0.5); ctx.lineTo(w * 0.22, 0); ctx.lineTo(-w * 0.22, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#215c9c"; ctx.beginPath(); ctx.ellipse(0, -w * 0.5, w * 0.28, w * 0.07, 0, 0, 7); ctx.fill(); eau(w * 0.24, w * 0.055, -w * 0.5); break;
      case "bache": ctx.fillStyle = "#3f7fb8"; ctx.beginPath(); ctx.moveTo(-w * 0.5, 0); ctx.quadraticCurveTo(-w * 0.45, -w * 0.3, 0, -w * 0.22); ctx.quadraticCurveTo(w * 0.45, -w * 0.3, w * 0.5, 0); ctx.closePath(); ctx.fill(); eau(w * 0.3, w * 0.08, -w * 0.1); break;
      case "vase": ctx.fillStyle = "#d86a8a"; ctx.beginPath(); ctx.moveTo(-w * 0.14, -w * 0.62); ctx.quadraticCurveTo(-w * 0.34, -w * 0.3, -w * 0.2, 0); ctx.lineTo(w * 0.2, 0); ctx.quadraticCurveTo(w * 0.34, -w * 0.3, w * 0.14, -w * 0.62); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#2f8f4a"; ctx.fillRect(-2, -w * 0.9, 4, w * 0.3); eau(w * 0.12, w * 0.04, -w * 0.6); break;
      case "pot": ctx.fillStyle = "#b9552f"; ctx.beginPath(); ctx.ellipse(0, -4, w * 0.5, w * 0.15, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#cf6a3e"; ctx.beginPath(); ctx.ellipse(0, -4, w * 0.4, w * 0.1, 0, 0, 7); ctx.fill(); eau(w * 0.36, w * 0.08, -4); ctx.fillStyle = "#c8643a"; ctx.beginPath(); ctx.moveTo(-w * 0.2, -w * 0.6); ctx.lineTo(w * 0.2, -w * 0.6); ctx.lineTo(w * 0.14, -w * 0.12); ctx.lineTo(-w * 0.14, -w * 0.12); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#2f8f4a"; ctx.beginPath(); ctx.ellipse(-w * 0.1, -w * 0.78, w * 0.1, w * 0.2, -0.5, 0, 7); ctx.ellipse(w * 0.1, -w * 0.78, w * 0.1, w * 0.2, 0.5, 0, 7); ctx.ellipse(0, -w * 0.86, w * 0.08, w * 0.2, 0, 0, 7); ctx.fill(); break;
      case "gouttiere": ctx.fillStyle = "#98a2a8"; ctx.beginPath(); ctx.moveTo(-w * 0.5, -w * 0.34); ctx.lineTo(w * 0.5, -w * 0.34); ctx.quadraticCurveTo(w * 0.48, -w * 0.04, w * 0.3, -w * 0.04); ctx.lineTo(-w * 0.3, -w * 0.04); ctx.quadraticCurveTo(-w * 0.48, -w * 0.04, -w * 0.5, -w * 0.34); ctx.closePath(); ctx.fill(); eau(w * 0.42, w * 0.05, -w * 0.32); ctx.fillStyle = "#4f8f3a"; for (let q = 0; q < 4; q++) { ctx.beginPath(); ctx.ellipse(-w * 0.3 + q * w * 0.2, -w * 0.33, 4, 2, q, 0, 7); ctx.fill(); } break;
      case "boite": ctx.fillStyle = "#b6bcc2"; arrondi(ctx, -w * 0.16, -w * 0.46, w * 0.32, w * 0.46, 3); ctx.fill(); ctx.fillStyle = "#d94a3a"; ctx.fillRect(-w * 0.16, -w * 0.32, w * 0.32, w * 0.16); ctx.fillStyle = "#8d949a"; ctx.beginPath(); ctx.ellipse(0, -w * 0.46, w * 0.16, w * 0.045, 0, 0, 7); ctx.fill(); eau(w * 0.13, w * 0.032, -w * 0.46); break;
      case "bassine": ctx.fillStyle = "#e8708a"; ctx.beginPath(); ctx.moveTo(-w * 0.46, -w * 0.4); ctx.lineTo(w * 0.46, -w * 0.4); ctx.lineTo(w * 0.34, 0); ctx.lineTo(-w * 0.34, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#c95670"; ctx.beginPath(); ctx.ellipse(0, -w * 0.4, w * 0.46, w * 0.09, 0, 0, 7); ctx.fill(); eau(w * 0.4, w * 0.07, -w * 0.4); break;
      case "coco": ctx.fillStyle = "#6b4a2b"; ctx.beginPath(); ctx.arc(0, -w * 0.12, w * 0.3, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#4e351e"; ctx.beginPath(); ctx.ellipse(0, -w * 0.12, w * 0.3, w * 0.07, 0, 0, 7); ctx.fill(); eau(w * 0.25, w * 0.05, -w * 0.12); break;
      case "brouette": ctx.fillStyle = "#3d8a5a"; ctx.beginPath(); ctx.moveTo(-w * 0.36, -w * 0.5); ctx.lineTo(w * 0.3, -w * 0.5); ctx.lineTo(w * 0.18, -w * 0.18); ctx.lineTo(-w * 0.24, -w * 0.18); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#2c6a44"; ctx.beginPath(); ctx.ellipse(-w * 0.03, -w * 0.5, w * 0.33, w * 0.06, 0, 0, 7); ctx.fill(); eau(w * 0.28, w * 0.045, -w * 0.5); ctx.fillStyle = "#1c1c20"; ctx.beginPath(); ctx.arc(w * 0.34, -w * 0.1, w * 0.1, 0, 7); ctx.fill(); ctx.strokeStyle = "#5a3a1e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-w * 0.24, -w * 0.3); ctx.lineTo(-w * 0.5, -w * 0.12); ctx.moveTo(-w * 0.2, -w * 0.2); ctx.lineTo(-w * 0.2, 0); ctx.stroke(); break;
      case "bidon": ctx.fillStyle = "#e8b42a"; arrondi(ctx, -w * 0.24, -w * 0.56, w * 0.48, w * 0.56, 6); ctx.fill(); ctx.fillStyle = "#b88a18"; ctx.fillRect(-w * 0.1, -w * 0.66, w * 0.2, w * 0.1); eau(w * 0.16, w * 0.04, -w * 0.54); break;
    }
    if (gi.eau > 0.2) { const k = Math.min(1, gi.larve / this.r.eclosion); ctx.fillStyle = k > 0.7 ? "#e0412f" : "#ffd24a"; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(this.temps * (4 + k * 8)); ctx.beginPath(); ctx.arc(w * 0.36, -w * 0.72, 5 + k * 3, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    if (gi.vide > 0) { ctx.strokeStyle = `rgba(150,230,255,${gi.vide})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -4, w * (0.5 + (0.7 - gi.vide) * 0.7), w * 0.16, 0, 0, 7); ctx.stroke(); }
    ctx.restore();
  }
  moustique(ctx: CanvasRenderingContext2D, m: Moustique, u: number) {
    ctx.save(); ctx.translate(m.x, m.y);
    const s = 17 * u, bat = Math.sin(m.ph * 60);
    if (m.mort) { ctx.globalAlpha = Math.max(0, 1 - m.mort * 2); ctx.rotate(m.mort * 7); ctx.scale(1 - m.mort, 1 - m.mort); }
    if (m.pique > 0.05 && !m.mort) { ctx.strokeStyle = `rgba(255,70,70,${Math.min(1, m.pique * 1.5)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, s * 1.5 + m.pique * 6, 0, 7); ctx.stroke(); }
    // ailes qui battent
    ctx.fillStyle = "rgba(220,240,255,0.7)"; ctx.beginPath(); ctx.ellipse(-s * 0.15, -s * 0.55, s * 0.28, s * (0.6 + 0.2 * bat), -0.4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(s * 0.15, -s * 0.55, s * 0.28, s * (0.6 - 0.2 * bat), 0.4, 0, 7); ctx.fill();
    // pattes rayées
    ctx.strokeStyle = "#2a2018"; ctx.lineWidth = 1.6; ctx.lineCap = "round";
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(d * s * 0.2, s * (-0.1 + i * 0.28)); ctx.lineTo(d * s * 0.75, s * (0.1 + i * 0.4 + Math.sin(m.ph * 12 + i) * 0.1)); ctx.stroke(); }
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(d * s * 0.5, s * (0.02 + i * 0.34)); ctx.lineTo(d * s * 0.58, s * (0.08 + i * 0.37)); ctx.stroke(); }
    // corps rayé noir et blanc, tête, trompe
    ctx.fillStyle = "#2a2018"; ctx.beginPath(); ctx.ellipse(0, s * 0.45, s * 0.28, s * 0.75, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#f6f2e6"; for (let i = 0; i < 3; i++) ctx.fillRect(-s * 0.26, s * (0.2 + i * 0.35), s * 0.52, s * 0.1);
    ctx.fillStyle = "#2a2018"; ctx.beginPath(); ctx.arc(0, -s * 0.25, s * 0.26, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-s * 0.1, -s * 0.3, 2.2, 0, 7); ctx.arc(s * 0.1, -s * 0.3, 2.2, 0, 7); ctx.fill();
    ctx.strokeStyle = "#2a2018"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -s * 0.45); ctx.lineTo(0, -s * 1.0); ctx.stroke();
    ctx.restore();
  }
  leurre(ctx: CanvasRenderingContext2D, l: Leurre, u: number) {
    ctx.save(); ctx.translate(l.x, l.y); if (l.vx < 0) ctx.scale(-1, 1); if (l.ok) ctx.globalAlpha = Math.max(0, 1 - l.ok * 1.4);
    const s = 18 * u, bat = Math.sin(l.ph * (l.type === "abeille" ? 50 : 9));
    if (l.type === "abeille") {
      ctx.fillStyle = "rgba(230,245,255,0.75)"; ctx.beginPath(); ctx.ellipse(-s * 0.1, -s * 0.5, s * 0.3, s * (0.5 + 0.18 * bat), 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffc93a"; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.62, s * 0.4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#2a2018"; ctx.fillRect(-s * 0.2, -s * 0.38, s * 0.14, s * 0.76); ctx.fillRect(s * 0.1, -s * 0.34, s * 0.14, s * 0.68); ctx.beginPath(); ctx.arc(s * 0.62, 0, s * 0.22, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = "#ff8a3c"; ctx.beginPath(); ctx.ellipse(-s * 0.1, -s * 0.2, s * 0.55, s * (0.55 + 0.35 * bat), -0.3, 0, 7); ctx.fill(); ctx.fillStyle = "#e0409a"; ctx.beginPath(); ctx.ellipse(-s * 0.1, s * 0.2, s * 0.42, s * (0.4 + 0.25 * bat), 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = "#2a2018"; ctx.fillRect(-s * 0.7, -s * 0.05, s * 1.0, 3);
    }
    ctx.restore();
  }
  pluie(ctx: CanvasRenderingContext2D, g: ReturnType<Moustik["geo"]>) {
    ctx.save(); ctx.strokeStyle = "rgba(210,235,255,0.55)"; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = 0; i < 70; i++) { const x = ((i * 137.5 + this.temps * 40) % (g.L + 40)) - 20, y = ((i * 89 + this.temps * 520) % (g.H + 40)) - 20; ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); }
    ctx.stroke();
    // la pluie tombe dans chaque récipient : gouttes qui plongent et petits ronds sur l'eau
    const t = this.tailleGite();
    for (const gi of this.gites) for (let j = 0; j < 3; j++) {
      const ph = (this.temps * 2.1 + j * 0.37 + gi.ph * 0.13) % 1, x = gi.x + (j - 1) * t * 0.2, y = gi.y - t * 1.5 + ph * t * 1.25;
      ctx.strokeStyle = "rgba(200,232,255,0.95)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 1.5, y + 10); ctx.stroke();
      const sp = (this.temps * 2.1 + j * 0.37 + gi.ph * 0.13) % 1; ctx.strokeStyle = `rgba(190,230,255,${1 - sp})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(gi.x + (j - 1) * t * 0.14, gi.y - t * 0.22, t * 0.06 + sp * t * 0.16, t * 0.02 + sp * t * 0.05, 0, 0, 7); ctx.stroke();
    }
    ctx.restore();
  }
  instantane() { return null; }
}

const def: DefJeu = {
  id: "tap-tap-moustik",
  bandeau: true,
  hautPortrait: 70,
  titre: "Tap tap moustik",
  accroche: "Écrase les moustiques tigres et vide l'eau des gîtes pour protéger la kaz.",
  regles: ["Touche ou glisse le doigt sur les moustiques pour les écraser.", "Touche un récipient plein d'eau pour le vider avant que la larve devienne moustique.", "Laisse tranquilles les abeilles et les papillons."],
  modes: {
    trankil: ["Touche ou glisse sur les moustiques pour les écraser.", "Touche les récipients pleins d'eau pour les vider.", "Les piqûres ne te font pas perdre : tu gagnes juste moins d'étoiles."],
    probleme: ["Touche ou glisse sur les moustiques pour les écraser.", "Vide vite les gîtes : les larves deviennent moustiques plus vite.", "Trois piqûres et la partie s'arrête."],
  },
  themeFx: "reunion",
  iakwfx: true,
  ambiance: "jardin",
  nuit: () => 0,
  niveaux: NIVEAUX,
  theme: THEMES.jardin,
  images: { precieux: "/visuels/letchi-precieux.webp" },
  creer: (c, n) => new Moustik(c, n),
  progression: P.progression,
};
export default def;
