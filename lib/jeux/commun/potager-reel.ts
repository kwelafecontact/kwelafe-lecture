// Mon potager péi : le réalisme repris de KwFX Champ v4.6 à v4.9 (kwelafe-game-studio, documentation/KWFX-CHAMP-V4*.md).
// Tout est doux : une culture hors saison, une terre fatiguée ou une sécheresse RALENTISSENT la pousse, jamais de perte, jamais de minuteur.
// Chaque donnée porte son niveau de preuve : « source » (chiffre trouvé dans une source publique) ou « repère » (ordre de grandeur courant,
// À FAIRE VALIDER par la Chambre d'agriculture ou un enseignant agricole avant usage scolaire).

export type Niv = "source" | "repère";
export type Saison = "chaude" | "fraiche";
export type Reel = {
  famille: string;
  /** Durée d'un cycle réel en jours (le jeu l'accélère). */
  jours: number; joursNiv: Niv; joursNote: string;
  /** Saison où la culture pousse à pleine vitesse (null : toute l'année). */
  saison: Saison | null; saisonNiv: Niv;
  /** Un fait court affiché dans la Loupe. */
  fait: string;
};

export const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** Saison chaude et humide de novembre à avril, fraîche et sèche de mai à octobre (Météo-France Réunion). Mois de 0 à 11. */
export const saisonDuMois = (m: number): Saison => (m >= 4 && m <= 9 ? "fraiche" : "chaude");
export const nomSaison = (s: Saison) => (s === "chaude" ? "saison chaude et humide" : "saison fraîche et sèche");

/** Les dix cultures du potager, dans le même ordre que CULTURES (potager-pei.ts). */
export const REEL: Record<string, Reel> = {
  carotte: { famille: "apiacées", jours: 100, joursNiv: "repère", joursNote: "durée courante, à valider", saison: "fraiche", saisonNiv: "repère", fait: "Rendement d'environ 18 t/ha à La Réunion, surtout entre 400 et 1 000 m d'altitude (DAAF, Agreste n° 100)." },
  tomate: { famille: "solanacées", jours: 190, joursNiv: "source", joursNote: "tomate sous abri hors sol, DAAF Agreste n° 100", saison: "fraiche", saisonNiv: "repère", fait: "Après une tomate, évite une autre solanacée (piment, aubergine) : elles partagent leurs maladies (Tropileg, Cirad)." },
  brede: { famille: "feuilles (brèdes)", jours: 45, joursNiv: "repère", joursNote: "durée courante, à valider", saison: "fraiche", saisonNiv: "repère", fait: "Les brèdes se récoltent jeunes et reviennent vite : elles font partie du bouillon et du rougail." },
  chou: { famille: "brassicacées", jours: 90, joursNiv: "repère", joursNote: "durée courante, à valider", saison: "fraiche", saisonNiv: "repère", fait: "Le chou aime la fraîcheur : en altitude il pousse mieux qu'au bord de mer (principe général)." },
  piment: { famille: "solanacées", jours: 120, joursNiv: "repère", joursNote: "durée courante, à valider", saison: "chaude", saisonNiv: "repère", fait: "Le piment est de la même famille que la tomate : ne les enchaîne pas sur la même parcelle." },
  chouchou: { famille: "cucurbitacées", jours: 150, joursNiv: "repère", joursNote: "durée courante, à valider", saison: null, saisonNiv: "repère", fait: "Le chouchou grimpe sur une treille ; fruit et jeunes pousses se mangent." },
  patate: { famille: "convolvulacées", jours: 120, joursNiv: "repère", joursNote: "durée courante, à valider", saison: "chaude", saisonNiv: "repère", fait: "On la plante par bouture de liane ; prix bio producteurs d'environ 4 €/kg en 2025 (mercuriale DAAF)." },
  ananas: { famille: "broméliacées", jours: 540, joursNiv: "source", joursNote: "12 à 24 mois, Cirad (projet Ecofrut)", saison: "chaude", saisonNiv: "source", fait: "L'ananas Victoria a un Label Rouge depuis 2006 ; pleine saison de novembre à mars (Cirad)." },
  songe: { famille: "aracées", jours: 270, joursNiv: "repère", joursNote: "durée courante, à valider", saison: "chaude", saisonNiv: "repère", fait: "Le songe est un tubercule de la famille des aracées, cultivé en terre humide." },
  fraise: { famille: "rosacées", jours: 120, joursNiv: "repère", joursNote: "durée courante, à valider", saison: "fraiche", saisonNiv: "repère", fait: "La fraise préfère la fraîcheur des Hauts : au bord de mer elle pousse moins bien (principe général)." },
};

/** Vitesse de pousse selon la saison : 1 dans sa saison (ou sans saison), 0,6 hors saison (Champ v4.6). */
export function facteurSaison(id: string, mois: number): number {
  const r = REEL[id]; if (!r || !r.saison) return 1;
  return r.saison === saisonDuMois(mois) ? 1 : 0.6;
}
export const dansSaison = (id: string, mois: number) => facteurSaison(id, mois) >= 1;

/** Le sol et la rotation : `hist` garde les 4 derniers légumes de la parcelle (le plus récent à la fin).
 *  Même légume deux fois de suite : la terre se fatigue. Même famille : un peu moins. Autre famille : elle se repose.
 *  Les valeurs sont des choix de jeu (repères), pas des mesures. */
export function facteurRotation(hist: number[], crop: number, ids: string[]): { f: number; etat: "fatigue" | "famille" | "repos" | "neuve" } {
  if (!hist.length) return { f: 1, etat: "neuve" };
  const dernier = ids[hist[hist.length - 1]], cible = ids[crop];
  let f = 1, etat: "fatigue" | "famille" | "repos" = "repos";
  if (dernier === cible) { f = 0.78; etat = "fatigue"; }
  else if (REEL[dernier] && REEL[cible] && REEL[dernier].famille === REEL[cible].famille) { f = 0.9; etat = "famille"; }
  else f = 1.04;
  // plus de deux fois le même légume sur quatre cycles : petit malus (DAAF : il revient 1 à 2 fois sur 4 cycles)
  if (hist.filter((h) => h === crop).length > 2) f *= 0.95;
  return { f, etat };
}
export function ajouterHist(hist: number[], crop: number): number[] { return [...hist, crop].slice(-4); }

/** Jour de culture réel pour une avancée de 0 à 1. */
export const jourReel = (id: string, age: number) => Math.max(1, Math.round((REEL[id]?.jours ?? 100) * Math.min(1, Math.max(0, age))));

/** Sécheresse (côte ouest, mai à octobre, sous 1 000 m : repère) : le sol se vide plus vite, la pluie tarde. Un niveau sur trois, dès le niveau 8. */
export function secheresse(niveau: number, mois: number): boolean { return niveau >= 8 && niveau % 3 === 0 && mois >= 4 && mois <= 9; }
