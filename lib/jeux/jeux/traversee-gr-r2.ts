// Traversée GR R2 : un roguelike de randonnée. Du nord au sud de l'île, de Saint-Denis à Basse-Vallée, avec de l'eau, de l'énergie,
// des vivres et du moral à gérer. À chaque étape, un imprévu et trois façons d'y répondre.
import { type Contexte, type DefJeu, type Jeu, THEMES, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, disposition, dedans, paragrapheDans, borne } from "../commun/action-pei";

type Stat = "eau" | "energie" | "vivres" | "moral";
type D = Partial<Record<Stat, number>>;
type Choix = { t: string; d: D; msg: string; risque?: { p: number; d: D; msg: string } };
type Evt = { titre: string; txt: string; choix: Choix[] };
const EVTS: Record<string, Evt> = {
  brouillard: { titre: "Brouillard", txt: "Le brouillard monte et cache le sentier.", choix: [
    { t: "Attendre qu'il se lève", d: { vivres: -1, energie: 1 }, msg: "Le ciel se dégage, tu repars reposé." },
    { t: "Avancer à pas lents", d: { energie: -1 }, msg: "Tu suis les balises une à une." },
    { t: "Accélérer pour en sortir", d: {}, msg: "Tu passes sans encombre.", risque: { p: 0.5, d: { energie: -2, moral: -1 }, msg: "Tu t'es égaré un moment, il a fallu revenir." } } ] },
  ravine: { titre: "Ravine en crue", txt: "La rivière a grossi et coupe le chemin.", choix: [
    { t: "Attendre sur la berge", d: { vivres: -1, energie: 1, moral: -1 }, msg: "L'eau baisse après une bonne heure." },
    { t: "Chercher un passage", d: { energie: -1 }, msg: "Tu trouves des pierres pour traverser." },
    { t: "Traverser vite", d: {}, msg: "Tu passes d'un trait.", risque: { p: 0.5, d: { eau: -2, energie: -2 }, msg: "Tu as glissé : sac mouillé et jambes fatiguées." } } ] },
  chaleur: { titre: "Grosse chaleur", txt: "Le soleil tape dans le cirque, sans un souffle d'air.", choix: [
    { t: "Pause à l'ombre", d: { energie: 1, eau: -1 }, msg: "Tu récupères avant de repartir." },
    { t: "Continuer à marcher", d: { eau: -2 }, msg: "Tu bois beaucoup, mais tu avances." },
    { t: "Remplir la gourde à une source", d: { eau: 3, vivres: -1 }, msg: "L'eau fraîche fait du bien." } ] },
  froid: { titre: "Nuit fraîche", txt: "En altitude, la nuit tombe et le vent se lève.", choix: [
    { t: "Dormir au gîte", d: { energie: 2, vivres: -1 }, msg: "Une bonne nuit sous les couvertures." },
    { t: "Marcher de nuit", d: { energie: -2 }, msg: "Tu avances à la frontale, épuisé." },
    { t: "Faire un bivouac", d: { energie: 1, moral: -1 }, msg: "Nuit courte, mais tu as tenu." } ] },
  vue: { titre: "Belle vue", txt: "Un tec-tec curieux te suit, et le paysage est magnifique.", choix: [
    { t: "Prendre le temps d'admirer", d: { moral: 2, energie: -1 }, msg: "Ce moment te remonte le moral." },
    { t: "Prendre une photo en marchant", d: { moral: 1 }, msg: "Un joli souvenir, sans perdre de temps." },
    { t: "Ne pas t'arrêter", d: { energie: 1 }, msg: "Tu gardes ton rythme." } ] },
  gite: { titre: "Gîte d'étape", txt: "Le gîte propose un repas chaud et un lit.", choix: [
    { t: "Repas de la table d'hôte", d: { vivres: 3, moral: 1 }, msg: "Le cari te remet d'aplomb." },
    { t: "Dormir tôt", d: { energie: 3 }, msg: "Tu repars en pleine forme." },
    { t: "Remplir tes gourdes", d: { eau: 3, vivres: 1 }, msg: "Tu repars bien chargé en eau." } ] },
  descente: { titre: "Descente raide", txt: "Le sentier plonge, avec des marches de pierre inégales.", choix: [
    { t: "Descendre doucement", d: { energie: -1 }, msg: "Les bâtons aident bien." },
    { t: "Descendre vite", d: {}, msg: "Tu gagnes du temps.", risque: { p: 0.45, d: { energie: -3 }, msg: "Tes genoux n'ont pas aimé la descente." } },
    { t: "Faire une pause en route", d: { energie: 1, vivres: -1 }, msg: "Tu reprends des forces." } ] },
  fruit: { titre: "Coup de main", txt: "Des marmay du coin te proposent quelques fruits.", choix: [
    { t: "Accepter avec le sourire", d: { vivres: 2, moral: 2 }, msg: "Merci, ça fait vraiment plaisir !" },
    { t: "Échanger quelques mots", d: { moral: 2 }, msg: "Une belle rencontre." },
    { t: "Les remercier et repartir", d: { moral: 1 }, msg: "Tu gardes le sourire." } ] },
};
const ETAPES: { nom: string; evts: string[] }[] = [
  { nom: "Saint-Denis", evts: ["brouillard", "descente", "vue"] },
  { nom: "Roche Écrite", evts: ["froid", "brouillard", "gite"] },
  { nom: "Mafate", evts: ["ravine", "chaleur", "gite"] },
  { nom: "Cilaos", evts: ["chaleur", "descente", "fruit"] },
  { nom: "Plaine des Sables", evts: ["froid", "vue", "brouillard"] },
  { nom: "Basse-Vallée", evts: ["descente", "chaleur", "gite"] },
];
const FAITS = [
  { titre: "Le GR R2", texte: "Le GR R2 traverse La Réunion du nord au sud, de Saint-Denis à Basse-Vallée, sur environ 135 kilomètres et plus de 10 000 mètres de dénivelé positif." },
  { titre: "Combien de jours ?", texte: "On fait généralement la traversée en 10 à 14 jours, en dormant dans des gîtes d'étape." },
  { titre: "Mafate sans route", texte: "Le cirque de Mafate n'a aucune route : on y arrive à pied ou en hélicoptère, et on y porte tout à dos d'homme." },
  { titre: "Le tec-tec", texte: "Le tec-tec, petit oiseau protégé de La Réunion, accompagne souvent les randonneurs sur les sentiers de montagne." },
  { titre: "Bien se préparer", texte: "Avant de partir : météo, eau, vivres et chaussures adaptées. Le temps change vite en montagne." },
  { titre: "Du cirque au volcan", texte: "L'itinéraire passe par les cirques de Mafate et de Cilaos, puis par la Plaine des Sables et le Piton de la Fournaise." },
];
const DEFIS = [
  { txt: "Termine la traversée", cle: "arrive", cible: 1 },
  { txt: "Arrive avec 6 de moral ou plus", cle: "moral", cible: 6 },
  { txt: "Arrive sans jamais être à 2 d'eau ou moins", cle: "eau", cible: 1 },
];
const P = creerProgression("traversee-gr-r2", "Carnet du randonneur", DEFIS, FAITS, "🥾");
function txt(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, taille: number, couleur: string, align: CanvasTextAlign = "center") { ctx.font = `800 ${taille}px Nunito, system-ui, sans-serif`; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillStyle = couleur; ctx.fillText(t, x, y); }
const LAB: Record<Stat, string> = { eau: "💧 Eau", energie: "⚡ Énergie", vivres: "🥖 Vivres", moral: "😊 Moral" };
const COUL: Record<Stat, string> = { eau: "#4ab8e8", energie: "#ffc83a", vivres: "#e89a4a", moral: "#e86a9a" };

class Gr implements Jeu {
  L: number; H: number; pb: boolean; z: ReturnType<typeof disposition>;
  st: Record<Stat, number>; etape = 0; evt: Evt; msg = ""; tMsg = 0; fini = false; eauMin = 99; t = 0; vus: string[] = [];
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.z = disposition(this.L, this.H, 3, 1, 1);
    const b = 8 - Math.floor(niveau / 3) - (this.pb ? 1 : 0); this.st = { eau: b, energie: b, vivres: b - 1, moral: b };
    this.evt = this.tirer(); this.hud();
  }
  tirer(): Evt { const l = ETAPES[this.etape].evts; return EVTS[l[Math.floor(this.c.rnd() * l.length)]]; }
  hud() { this.c.hud({ score: this.score(), objectif: `Étape ${this.etape + 1}/${ETAPES.length}`, info: ETAPES[Math.min(this.etape, ETAPES.length - 1)].nom }); }
  score() { return Object.values(this.st).reduce((a, b) => a + Math.max(0, b), 0) * 20 + this.etape * 100; }
  redim(L: number, H: number) { this.L = L; this.H = H; this.z = disposition(L, H, 3, 1, 1); }
  appliquer(d: D) { (Object.keys(d) as Stat[]).forEach((k) => { this.st[k] = borne(this.st[k] + (d[k] || 0), -3, 10); }); }
  down(x: number, y: number) {
    if (this.fini || this.tMsg > 0) return;
    const i = this.z.boutons.findIndex((b) => dedans(b, x, y)); if (i < 0) return;
    const ch = this.evt.choix[i]; this.c.sons.clic(); this.appliquer(ch.d); let msg = ch.msg;
    if (ch.risque && this.c.rnd() < ch.risque.p) { this.appliquer(ch.risque.d); msg = ch.risque.msg; this.c.sons.mauvais(); this.c.kw.ev("erreur", x, y, { grave: false }); } else this.c.kw.ev("bonne", x, y, { points: 20 });
    // marche d'une étape : l'effort quotidien
    this.appliquer({ eau: -1, energie: -1, vivres: -1, moral: this.st.energie <= 2 ? -1 : 0 });
    this.eauMin = Math.min(this.eauMin, this.st.eau); this.msg = msg; this.tMsg = 1.9; this.hud();
  }
  maj(dt: number) {
    this.t += dt; if (this.fini || this.tMsg <= 0) return; this.tMsg -= dt;
    if (this.tMsg > 0) return;
    const mort = (Object.keys(this.st) as Stat[]).find((k) => this.st[k] <= 0);
    if (mort) { this.finir(false, mort); return; }
    this.etape++; if (this.etape >= ETAPES.length) { this.etape = ETAPES.length - 1; this.finir(true); return; }
    this.evt = this.tirer(); this.hud();
  }
  finir(ok: boolean, manque?: Stat) {
    this.fini = true; const s = this.score() + (ok ? 200 : 0);
    const b = P.bilan(s, { arrive: ok ? 1 : 0, moral: ok ? this.st.moral : 0, eau: ok && this.eauMin > 2 ? 1 : 0 }, this.c.rnd);
    const min = Math.min(...Object.values(this.st));
    this.c.fin({ gagne: ok, score: s, etoiles: ok ? etoiles3(min, [1, 3, 5]) : 0, lignes: [ok ? "Tu es arrivé à Basse-Vallée, bravo pour la traversée !" : `Tu dois t'arrêter à ${ETAPES[this.etape].nom} : plus assez ${manque === "eau" ? "d'eau" : manque === "energie" ? "d'énergie" : manque === "vivres" ? "de vivres" : "de moral"}. Pense à te reposer et à remplir tes gourdes aux gîtes.`, ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, z = this.z, sc = z.scene;
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#a8d8e8"); bg.addColorStop(1, "#4a8a5a"); ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    ctx.fillStyle = "rgba(255,250,235,0.9)"; arrondi(ctx, sc.x, sc.y, sc.w, sc.h, 16); ctx.fill();
    // jauges
    const ks = Object.keys(this.st) as Stat[], gw = (sc.w - 24 - 3 * 8) / 4;
    ks.forEach((k, i) => { const x = sc.x + 12 + i * (gw + 8), v = borne(this.st[k], 0, 10) / 10; ctx.fillStyle = "rgba(0,0,0,0.12)"; arrondi(ctx, x, sc.y + 26, gw, 8, 4); ctx.fill(); ctx.fillStyle = v < 0.25 ? "#e8503a" : COUL[k]; arrondi(ctx, x, sc.y + 26, Math.max(4, gw * v), 8, 4); ctx.fill(); txt(ctx, LAB[k], x + gw / 2, sc.y + 14, Math.min(12, gw / 5.2), "#3a2412"); });
    // piste des étapes
    const px = sc.x + 20, pw = sc.w - 40, py = sc.y + 52;
    ctx.strokeStyle = "rgba(60,40,20,0.35)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + pw, py); ctx.stroke();
    ETAPES.forEach((e, i) => { const x = px + (pw * i) / (ETAPES.length - 1); ctx.fillStyle = i <= this.etape ? "#e8503a" : "#fff"; ctx.beginPath(); ctx.arc(x, py, 6, 0, 7); ctx.fill(); });
    txt(ctx, "🥾", px + (pw * this.etape) / (ETAPES.length - 1), py - 14, 18, "#000");
    const cz = { x: sc.x + 12, y: py + 18, w: sc.w - 24, h: sc.h - (py - sc.y) - 28 };
    if (this.tMsg > 0) paragrapheDans(ctx, this.msg, cz, 22, "#3a2412", false);
    else { txt(ctx, this.evt.titre, sc.x + sc.w / 2, cz.y + 12, 20, "#b8503a"); paragrapheDans(ctx, this.evt.txt, { x: cz.x, y: cz.y + 26, w: cz.w, h: cz.h - 26 }, 19, "#3a2412", false); }
    z.boutons.forEach((b, i) => { ctx.fillStyle = this.tMsg > 0 ? "rgba(255,255,255,0.45)" : "#ffe08a"; arrondi(ctx, b.x, b.y, b.w, b.h, 14); ctx.fill(); paragrapheDans(ctx, this.evt.choix[i].t, { x: b.x + 8, y: b.y + 2, w: b.w - 16, h: b.h - 4 }, 16, "#3a2412", false); });
  }
}
const def: DefJeu = {
  id: "traversee-gr-r2", titre: "Traversée GR R2", accroche: "Traverse l'île à pied, de Saint-Denis à Basse-Vallée.",
  regles: ["Chaque étape apporte un imprévu.", "Choisis comment réagir pour garder eau, énergie, vivres et moral.", "Arrive jusqu'à Basse-Vallée sans rien laisser tomber à zéro."],
  modes: {
    trankil: ["Choisis ta réaction à chaque imprévu.", "Tu pars avec de bonnes réserves.", "Les gîtes te remettent d'aplomb."],
    probleme: ["Choisis ta réaction à chaque imprévu.", "Tu pars avec moins de réserves.", "Les risques se paient cher."],
  },
  themeFx: "oiseaux", niveaux: 8, theme: THEMES.jardin, creer: (c, n) => new Gr(c, n), progression: P.progression,
};
export default def;
