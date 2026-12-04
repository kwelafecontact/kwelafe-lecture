// Maïdo Run : banque de questions sur La Réunion et petit tuteur (iakwfx) qui choisit la prochaine question.
// Les faits viennent de sources officielles (Parc national, SEOR, Météo-France, UNESCO) ; le créole suit la graphie de l'Académie.
// Le tuteur retient, sur l'appareil seulement, ce qui a été vu et réussi : il propose d'abord le neuf et ce qui a été manqué.
import { QUESTIONS_COMMUNES } from "./tour-ile-communes";

export type Theme = "faune" | "flore" | "ile" | "creole";
export type Question = { id: string; theme: Theme; niv: 1 | 2 | 3; q: string; r: [string, string, string]; ex: string; commune?: string };

export const THEMES: Record<Theme, { nom: string; icone: string }> = {
  faune: { nom: "Faune", icone: "🦜" },
  flore: { nom: "Flore", icone: "🌺" },
  ile: { nom: "L'île", icone: "⛰️" },
  creole: { nom: "Créole", icone: "💬" },
};

// r[0] est toujours la bonne réponse : le jeu mélange l'ordre au moment de poser la question.
export const BANQUE: Question[] = [
  // faune
  { id: "f1", theme: "faune", niv: 1, q: "Quel oiseau à longue queue blanche est l'emblème de l'île ?", r: ["Le paille-en-queue", "Le perroquet", "Le flamant rose"], ex: "Le paille-en-queue plane le long des falaises. Ses deux longs brins blancs le rendent facile à reconnaître." },
  { id: "f2", theme: "faune", niv: 1, q: "Quel est le seul rapace qui niche à La Réunion ?", r: ["Le papangue", "L'aigle royal", "La chouette"], ex: "Le papangue, ou busard de Maillard, est protégé. Il ne niche qu'à La Réunion." },
  { id: "f3", theme: "faune", niv: 1, q: "Le tec-tec est un petit...", r: ["Oiseau", "Poisson", "Insecte"], ex: "Le tec-tec est un petit oiseau qui ne vit qu'à La Réunion. Son nom imite son cri." },
  { id: "f4", theme: "faune", niv: 1, q: "Pendant l'hiver austral, quels géants viennent près des côtes ?", r: ["Les baleines à bosse", "Les requins blancs", "Les orques"], ex: "Les baleines à bosse viennent donner naissance à leurs petits dans l'eau chaude de l'île." },
  { id: "f5", theme: "faune", niv: 2, q: "Que veut dire « endémique » ?", r: ["Qui vit seulement ici", "Qui vient de loin", "Qui vit dans l'eau"], ex: "Un animal ou une plante endémique ne vit naturellement que dans un seul endroit du monde." },
  { id: "f6", theme: "faune", niv: 2, q: "D'où vient le tangue, petit animal piquant ?", r: ["De Madagascar", "D'Europe", "D'Amérique"], ex: "Le tangue vient de Madagascar. Il a été amené à La Réunion il y a longtemps." },
  { id: "f7", theme: "faune", niv: 2, q: "Pourquoi éteint-on des lumières certaines nuits ?", r: ["Pour les jeunes pétrels", "Pour l'eau", "Pour les étoiles"], ex: "Les jeunes pétrels de Barau se perdent près des lumières. Éteindre aide à les protéger." },
  { id: "f8", theme: "faune", niv: 2, q: "Où niche le pétrel de Barau ?", r: ["Dans les hauts de l'île", "Sur les plages", "En ville"], ex: "Il niche en altitude, dans les hauts remparts, et vit en mer le reste du temps." },
  { id: "f9", theme: "faune", niv: 2, q: "Le gecko vert de Manapany vit...", r: ["Seulement à La Réunion", "Partout en Afrique", "Seulement en mer"], ex: "Ce petit gecko vert ne vit qu'à La Réunion, sur la côte sud. Il est protégé." },
  { id: "f10", theme: "faune", niv: 3, q: "Quel rapace porte aussi le nom de busard de Maillard ?", r: ["Le papangue", "Le paille-en-queue", "Le tuit-tuit"], ex: "Le papangue porte aussi le nom de busard de Maillard." },
  { id: "f11", theme: "faune", niv: 3, q: "Quel oiseau très rare vit dans les forêts des Hauts ?", r: ["Le tuit-tuit", "Le moineau", "Le martin"], ex: "Le tuit-tuit est très rare : on le cherche dans les forêts de montagne. On le protège." },
  { id: "f12", theme: "faune", niv: 3, q: "D'où vient le martin qu'on voit près des villes ?", r: ["D'Asie", "D'Amérique", "De l'Antarctique"], ex: "Le martin vient d'Asie. Il a été amené à La Réunion il y a longtemps." },
  // flore
  { id: "p1", theme: "flore", niv: 1, q: "Quel arbre se couvre de fleurs rouges en fin d'année ?", r: ["Le flamboyant", "Le palmier", "Le sapin"], ex: "Le flamboyant fleurit en rouge vif à la saison chaude, vers Noël." },
  { id: "p2", theme: "flore", niv: 1, q: "Quel fruit rouge à peau rugueuse mûrit vers Noël ?", r: ["Le letchi", "La banane", "La pomme"], ex: "Le letchi mûrit en fin d'année. Sa peau rouge cache une chair blanche, sucrée et juteuse." },
  { id: "p3", theme: "flore", niv: 1, q: "Que donne la canne à sucre ?", r: ["Du sucre", "Du sel", "De la farine"], ex: "La canne pousse dans les champs de l'île. On en tire le sucre, le sirop et le rhum." },
  { id: "p4", theme: "flore", niv: 2, q: "Que sent l'huile du géranium rosat ?", r: ["La rose", "Le café", "La mer"], ex: "Le géranium rosat est cultivé dans les Hauts. Son huile essentielle sent la rose." },
  { id: "p5", theme: "flore", niv: 2, q: "Le fanjan est...", r: ["Une fougère géante", "Un poisson", "Un champignon"], ex: "Le fanjan est une fougère arborescente des forêts humides. Elle peut devenir très haute." },
  { id: "p6", theme: "flore", niv: 2, q: "Avec les feuilles de vacoa, on tresse...", r: ["Des sacs et des paniers", "Des bouteilles", "Des casseroles"], ex: "Les feuilles du vacoa servent à tresser des sacs, des paniers et des chapeaux." },
  { id: "p7", theme: "flore", niv: 3, q: "La vanille est le fruit d'une...", r: ["Orchidée", "Fougère", "Algue"], ex: "La vanille est une orchidée. À La Réunion, on féconde ses fleurs à la main." },
  { id: "p8", theme: "flore", niv: 3, q: "En 1841, qui a trouvé comment féconder la vanille à la main ?", r: ["Edmond Albius", "Roland Garros", "Mahé de La Bourdonnais"], ex: "Edmond Albius avait environ 12 ans quand il a trouvé ce geste, encore utilisé aujourd'hui." },
  // île
  { id: "i1", theme: "ile", niv: 1, q: "Quel volcan est encore actif ?", r: ["Le Piton de la Fournaise", "Le Piton des Neiges", "Le Maïdo"], ex: "Le Piton de la Fournaise est l'un des volcans les plus actifs du monde." },
  { id: "i2", theme: "ile", niv: 1, q: "Combien y a-t-il de cirques à La Réunion ?", r: ["Trois", "Un", "Dix"], ex: "Il y en a trois : Mafate, Cilaos et Salazie." },
  { id: "i3", theme: "ile", niv: 1, q: "Quel cirque n'a pas de route ?", r: ["Mafate", "Cilaos", "Salazie"], ex: "On rejoint Mafate à pied, ou en hélicoptère." },
  { id: "i4", theme: "ile", niv: 1, q: "Le belvédère du Maïdo domine quel cirque ?", r: ["Mafate", "Cilaos", "Salazie"], ex: "Du Maïdo, on voit le cirque de Mafate depuis plus de 2 000 mètres d'altitude." },
  { id: "i5", theme: "ile", niv: 2, q: "Quel est le point le plus haut de l'île ?", r: ["Le Piton des Neiges", "Le Piton de la Fournaise", "Le Maïdo"], ex: "Le Piton des Neiges culmine à 3 070 mètres." },
  { id: "i6", theme: "ile", niv: 2, q: "D'où vient l'alizé qui souffle souvent ?", r: ["De l'est", "De l'ouest", "Du nord"], ex: "L'alizé vient le plus souvent de l'est. Il apporte les nuages et la pluie sur la côte au vent." },
  { id: "i7", theme: "ile", niv: 2, q: "Le Maïdo se trouve dans...", r: ["L'ouest de l'île", "L'est de l'île", "Le sud de l'île"], ex: "Le Maïdo est dans l'ouest, au-dessus de Saint-Paul." },
  { id: "i8", theme: "ile", niv: 3, q: "Quel cyclone a apporté la pluie record de 1966 ?", r: ["Denise", "Gamède", "Dina"], ex: "Le cyclone Denise a fait tomber 1 825 mm d'eau en 24 heures à Foc-Foc : un record du monde." },
  { id: "i9", theme: "ile", niv: 3, q: "Depuis 2010, qu'a classé l'UNESCO à La Réunion ?", r: ["Pitons, cirques et remparts", "Les plages de l'ouest", "La ville de Saint-Denis"], ex: "Les Pitons, cirques et remparts sont inscrits au patrimoine mondial de l'UNESCO depuis 2010." },
  // créole
  { id: "c1", theme: "creole", niv: 1, q: "Zoizo, ça veut dire...", r: ["Oiseau", "Poisson", "Fleur"], ex: "Zoizo veut dire oiseau, et zoizo blan veut dire oiseau blanc." },
  { id: "c2", theme: "creole", niv: 1, q: "Lapli, ça veut dire...", r: ["Pluie", "Lapin", "Lait"], ex: "Lapli veut dire pluie." },
  { id: "c3", theme: "creole", niv: 1, q: "Soley, ça veut dire...", r: ["Soleil", "Sel", "Sable"], ex: "Soley veut dire soleil." },
  { id: "c4", theme: "creole", niv: 1, q: "Kaz, ça veut dire...", r: ["Maison", "Chat", "Voiture"], ex: "Kaz veut dire maison." },
  { id: "c5", theme: "creole", niv: 1, q: "Bonzour, ça veut dire...", r: ["Bonjour", "Bonsoir", "Au revoir"], ex: "Bonzour veut dire bonjour : le premier mot à dire en arrivant." },
  { id: "c6", theme: "creole", niv: 1, q: "Comment dit-on merci en créole ?", r: ["Mèrsi", "Bonzour", "Pardon"], ex: "On dit mèrsi." },
  { id: "c7", theme: "creole", niv: 2, q: "Marmay, ça veut dire...", r: ["Enfant", "Papillon", "Marin"], ex: "Un marmay, c'est un enfant." },
  { id: "c8", theme: "creole", niv: 2, q: "Gramoun, ça veut dire...", r: ["Personne âgée", "Grand frère", "Grand arbre"], ex: "Un gramoun est une personne âgée, qu'on respecte et qui transmet." },
  { id: "c9", theme: "creole", niv: 2, q: "Lontan, ça veut dire...", r: ["Autrefois", "Demain", "Très loin"], ex: "Lontan veut dire autrefois, le temps d'avant." },
];

// Questions du tour de l'île : une par commune, posées seulement quand on la traverse.
for (const c of QUESTIONS_COMMUNES) BANQUE.push({ id: c.id, theme: "ile", niv: 1, q: c.q, r: [c.r[0], c.r[1], c.r[2]], ex: c.ex, commune: c.commune });

const CLE = "kw-maido-savoir-v1";
type Memoire = Record<string, [number, number]>; // id -> [fois vue, fois juste]

function lire(): Memoire {
  try { const o = JSON.parse(localStorage.getItem(CLE) || "{}"); return o && typeof o === "object" ? (o as Memoire) : {}; } catch { return {}; }
}
function ecrire(m: Memoire) { try { localStorage.setItem(CLE, JSON.stringify(m)); } catch { /* rien */ } }

/** Tuteur : choisit la question suivante selon le niveau de la partie, l'état du joueur (iakwfx) et ce qui est déjà maîtrisé. */
export class Tuteur {
  private mem: Memoire = lire();
  private vues = new Set<string>();
  private aRevoir: { q: Question; dans: number }[] = [];
  private dernierTheme: Theme | "" = "";
  juste = 0; faux = 0;
  rate: Question[] = [];
  parTheme: Record<Theme, [number, number]> = { faune: [0, 0], flore: [0, 0], ile: [0, 0], creole: [0, 0] };
  constructor(private rnd: () => number) {}

  /** Niveau visé : monte avec la partie et les réussites, descend quand le joueur peine. */
  niveau(allure: number, flux: "flow" | "frustration" | "ennui"): 1 | 2 | 3 {
    let n = allure <= 2 ? 1 : allure <= 4 ? 2 : 3;
    const tot = this.juste + this.faux;
    if (tot >= 3 && this.juste / tot >= 0.8) n++; else if (tot >= 3 && this.juste / tot < 0.5) n--;
    if (flux === "frustration") n--; else if (flux === "ennui") n++;
    return Math.max(1, Math.min(3, n)) as 1 | 2 | 3;
  }
  suivante(allure: number, flux: "flow" | "frustration" | "ennui", commune?: string): Question {
    // une question manquée revient après deux autres portiques : c'est comme ça qu'on retient
    for (const r of this.aRevoir) r.dans--;
    const pret = this.aRevoir.find((r) => r.dans <= 0);
    if (pret) { this.aRevoir = this.aRevoir.filter((r) => r !== pret); this.vues.add(pret.q.id); this.dernierTheme = pret.q.theme; return pret.q; }
    const cible = this.niveau(allure, flux);
    let reste = BANQUE.filter((q) => !this.vues.has(q.id) && q.niv <= cible);
    if (!reste.length) reste = BANQUE.filter((q) => !this.vues.has(q.id));
    if (!reste.length) { this.vues.clear(); reste = BANQUE.filter((q) => q.niv <= cible); }
    // la commune traversée pose sa propre question : c'est le principe du tour de l'île
    const ici = commune ? reste.find((q) => q.commune === commune) : undefined;
    if (ici) { this.vues.add(ici.id); this.dernierTheme = ici.theme; return ici; }
    const poids = reste.map((q) => {
      const [v, j] = this.mem[q.id] || [0, 0];
      let w = v === 0 ? 3 : j / v < 0.6 ? 3 : j >= 2 ? 0.7 : 1.4;   // le neuf et le manqué d'abord, le maîtrisé plus rarement
      if (q.niv === cible) w *= 2;
      if (q.theme === this.dernierTheme) w *= 0.3;
      if (q.commune) w *= q.commune === commune ? 8 : 0;   // la question d'une commune ne se pose que dans cette commune
      return w;
    });
    let x = this.rnd() * poids.reduce((a, b) => a + b, 0), i = 0;
    for (; i < poids.length - 1; i++) { x -= poids[i]; if (x <= 0) break; }
    const q = reste[i]; this.vues.add(q.id); this.dernierTheme = q.theme; return q;
  }
  /** Les panneaux de la route aident selon le joueur (iakwfx) : réponse claire s'il peine, phrase à trous d'ordinaire, simple initiale s'il maîtrise déjà. */
  modeAide(q: Question, flux: "flow" | "frustration" | "ennui"): "clair" | "aide" | "lettre" {
    const [v, j] = this.mem[q.id] || [0, 0];
    if (flux === "frustration" || (v > 0 && j / v < 0.5) || (this.faux >= 2 && this.faux > this.juste)) return "clair";
    if (j >= 2 || flux === "ennui") return "lettre";
    return "aide";
  }
  repondre(q: Question, ok: boolean) {
    const m = this.mem[q.id] || [0, 0]; m[0]++; if (ok) m[1]++; this.mem[q.id] = m; ecrire(this.mem);
    this.parTheme[q.theme][ok ? 0 : 1]++;
    if (ok) this.juste++; else { this.faux++; if (!this.rate.includes(q)) this.rate.push(q); this.aRevoir.push({ q, dans: 2 }); }
  }
  /** Part des questions du jeu déjà réussies au moins une fois sur cet appareil. */
  maitrise() { return BANQUE.filter((q) => (this.mem[q.id] || [0, 0])[1] > 0).length; }
}
