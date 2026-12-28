// Letchis précieux : le jeton des jeux Kwélafé.
// Gagné uniquement en jouant, jamais acheté. Pas de minuteur, pas de message qui met la pression.
// Pilote : Koup Koup 2 foi. Les autres jeux se brancheront sur la même API.
import { premier, executer } from "./cf";
import type { Session } from "./session";
import { jourReunion } from "./jour";
import { noterPartie } from "./activite";
import { etatSaison, ajouterPointsSaison } from "./saisons";
import { etatPousse, recolterPousse } from "./pousses";
import { evaluerPartie, objectifsDuJeu, lireMode, JEUX_OBJECTIFS } from "./objectifs";
import { noterPartieIle } from "./ile";

/** Jeux branchés sur les Letchis (identifiants des jeux 3D). */
export const JEUX_LETCHIS = new Set(["ile-lontan", "ma-kaz-liberte", "koup-koup", "koup-kann-v2", "mariaz-la-vanille-v2", "zardin-pei", "ferme-pei", "bichik-rush-v2", "cascade-pei-v2", "zoizodoku", "koup-rougail-v2", "kosa-in-shoz", "kar-pei", "route-littoral", "pixel-pei", "kaz-gramoun", "mot-pei", "tang-i-kour", "apres-cyclone", "blocs-de-kaz", "tap-tap-moustik-v2", "marche-des-jus-v2", "bouclier-volcan-v2", "kass-koko-v2", "pete-petard-v3", "volcan-cycle3", "plas-pei", "match3-pei", "canons-barachois", "tresor-de-la-buse", "desanm-1848", "kiz-pei", "banc-du-lagon", "batay-kitsinn", "bond-de-tangue", "cache-cache-pei", "cerf-volant-pei", "course-goni", "defrichage-pei", "flech-pei", "fusion-pei", "gardiens-du-petrel", "kanett", "kanett-communes", "la-mok", "la-roue-pei", "marelle-pei", "naufrages-de-bourbon", "osselets-pei", "port-de-peche-pei", "si-mwin-lete", "jeu-de-l-oie-reunion", "oie-tour-de-l-ile", "memory-faune-pei", "memory-lontan-studio", "sept-familles-pei", "pirates-des-mascareignes", "cyclone-alerte-carte", "cyclone-alerte-equipes", "paille-en-queue", "letchi-express", "ferme-des-ecoles", "la-grande-parcelle", "la-grande-reconquete", "regulateur-de-trafic", "ti-zan-pei", "petit-train-lontan", "marche-forain", "prefecture-pei", "reconquete-pei", "kar-pei-tour", "kar-pei-tour-3d", "canyoning-trou-de-fer", "baleines-de-l-hiver", "facteur-de-mafate", "gardien-du-lagon", "operation-tuit-tuit", "petrels-en-detresse", "sirandanes-en-duel", "koup-pilon", "pourquoi-enfants", "volcan-alerte", "volkan-la-pete", "tapis-mendiant", "tapis-mendiant-3", "tapis-mendiant-4", "tapis-mendiant-5", "tapis-mendiant-6", "tapis-mendiant-7", "tapis-mendiant-8", "tapis-mendiant-9", "tapis-mendiant-10", "kolam-pei", "lambrequins-kaz", "tapis-mendiant-2", "dipavali-lumieres", "guirlandes-fleurs", "il-etait-une-fois-l-ile"]);
/** Les scores n'ont pas la même échelle d'un jeu à l'autre : on les ramène à celle de Koup Koup. */
const ECHELLE_SCORE: Record<string, number> = { "ma-kaz-liberte": 10, "koup-koup": 1, "koup-kann-v2": 1, "mariaz-la-vanille-v2": 3.3, "zardin-pei": 1.2, "ferme-pei": 1, "bichik-rush-v2": 4, "cascade-pei-v2": 40, "zoizodoku": 8, "koup-rougail-v2": 1, "kosa-in-shoz": 25, "kar-pei": 1, "route-littoral": 1, "pixel-pei": 1, "kaz-gramoun": 1, "mot-pei": 1, "tang-i-kour": 1, "apres-cyclone": 1, "blocs-de-kaz": 1, "tap-tap-moustik-v2": 1, "marche-des-jus-v2": 1, "bouclier-volcan-v2": 1, "kass-koko-v2": 1, "pete-petard-v3": 1, "volcan-cycle3": 1, "plas-pei": 1, "match3-pei": 40, "canons-barachois": 25, "tresor-de-la-buse": 10, "desanm-1848": 10, "kiz-pei": 1, "banc-du-lagon": 1, "batay-kitsinn": 1, "bond-de-tangue": 1, "cache-cache-pei": 1, "cerf-volant-pei": 1, "course-goni": 1, "defrichage-pei": 1, "flech-pei": 1, "fusion-pei": 1, "gardiens-du-petrel": 1, "kanett": 1, "kanett-communes": 1, "la-mok": 1, "la-roue-pei": 1, "marelle-pei": 1, "naufrages-de-bourbon": 1, "osselets-pei": 1, "port-de-peche-pei": 1, "si-mwin-lete": 1, "jeu-de-l-oie-reunion": 1, "oie-tour-de-l-ile": 1, "memory-faune-pei": 1, "memory-lontan-studio": 1, "sept-familles-pei": 1, "pirates-des-mascareignes": 1, "cyclone-alerte-carte": 1, "cyclone-alerte-equipes": 1, "paille-en-queue": 1, "letchi-express": 1, "ferme-des-ecoles": 1, "la-grande-parcelle": 1, "la-grande-reconquete": 1, "regulateur-de-trafic": 1, "ti-zan-pei": 1, "petit-train-lontan": 1, "marche-forain": 1, "prefecture-pei": 1, "reconquete-pei": 1, "kar-pei-tour": 1, "kar-pei-tour-3d": 1, "canyoning-trou-de-fer": 1, "baleines-de-l-hiver": 1, "facteur-de-mafate": 1, "gardien-du-lagon": 1, "operation-tuit-tuit": 1, "petrels-en-detresse": 1, "sirandanes-en-duel": 1, "koup-pilon": 1, "pourquoi-enfants": 1, "volcan-alerte": 1, "volkan-la-pete": 1, "tapis-mendiant": 1, "tapis-mendiant-3": 1, "tapis-mendiant-4": 1, "tapis-mendiant-5": 1, "tapis-mendiant-6": 1, "tapis-mendiant-7": 1, "tapis-mendiant-8": 1, "tapis-mendiant-9": 1, "tapis-mendiant-10": 1, "kolam-pei": 1, "lambrequins-kaz": 1, "tapis-mendiant-2": 1, "dipavali-lumieres": 1, "guirlandes-fleurs": 1, "il-etait-une-fois-l-ile": 1 };

const PLAFOND_JOUR = 150;      // letchis gagnés en partie par jour : au-delà, on a bien joué, à demain
const MAX_PAR_PARTIE = 30;
const GAIN_MISSION = 10;
const BONUS_TROIS_MISSIONS = 15;
const JOKERS_MAX = 2;
/** Un nouveau joueur commence avec 2 jours cyclone : un oubli ne fait jamais perdre sa série. */
const JOKERS_DEPART = 2;
export { jourReunion };
const BONUS_ERUPTION = 25;     // tous les 7 jours de suite, le petit volcan entre en éruption

/** Contenu possible du bertel du jour (gratuit, une fois par jour). Les chances sont affichées au joueur. */
export const BERTEL = [
  { gain: 5, chance: 40 },
  { gain: 8, chance: 30 },
  { gain: 12, chance: 18 },
  { gain: 20, chance: 9 },
  { gain: 50, chance: 3 },
] as const;

type Avancement = { coupes: number; precieux: number; multi: number; score: number; parties: number; faites: string[]; bonus: boolean; ids: string[] };
type Mission = { id: string; texte: string; cible: number; champ: keyof Omit<Avancement, "faites" | "bonus" | "ids"> };

const MISSIONS: Mission[][] = [
  [
    { id: "coupes60", texte: "Réussis 60 gestes (coupes, fleurs mariées ou vouvées)", cible: 60, champ: "coupes" },
    { id: "coupes120", texte: "Réussis 120 gestes (coupes, fleurs mariées ou vouvées)", cible: 120, champ: "coupes" },
    { id: "coupes90", texte: "Réussis 90 gestes (coupes, fleurs mariées ou vouvées)", cible: 90, champ: "coupes" },
  ],
  [
    { id: "multi4", texte: "Réussis un Multi ×4 dans Koup Koup", cible: 4, champ: "multi" },
    { id: "score80", texte: "Fais 80 points en une partie", cible: 80, champ: "score" },
    { id: "multi5", texte: "Réussis un Multi ×5 dans Koup Koup", cible: 5, champ: "multi" },
    { id: "score150", texte: "Fais 150 points en une partie", cible: 150, champ: "score" },
  ],
  [
    { id: "parties3", texte: "Joue 3 parties de jeux péi", cible: 3, champ: "parties" },
    { id: "precieux2", texte: "Brise 2 letchis précieux", cible: 2, champ: "precieux" },
    { id: "parties2", texte: "Joue 2 parties de jeux péi", cible: 2, champ: "parties" },
    { id: "precieux3", texte: "Brise 3 letchis précieux", cible: 3, champ: "precieux" },
  ],
];

type Ligne = {
  client_id: string; solde: number; total: number; serie: number; meilleure_serie: number;
  dernier_jour: string | null; jokers: number; jour: string | null; gagne_jour: number; bertel_jour: string | null; missions: string;
  /** Solde et total tels qu'on les a lus : l'écriture ajoute la différence, elle n'écrase pas (un crédit arrivé entre-temps ne se perd pas). */
  _s0?: number; _t0?: number;
};


function numeroJour(jour: string): number {
  return Math.floor(Date.parse(jour + "T00:00:00Z") / 86400e3);
}

/** Les 3 missions du jour : les mêmes pour tout le monde, elles changent chaque jour. */
export function missionsDuJour(jour: string): Mission[] {
  const n = numeroJour(jour);
  return MISSIONS.map((groupe, i) => groupe[(n + i * 2) % groupe.length]);
}

const vide = (): Avancement => ({ coupes: 0, precieux: 0, multi: 0, score: 0, parties: 0, faites: [], bonus: false, ids: [] });

let tablePrete = false;
/** La table est créée à la première utilisation : pas de manipulation à faire au déploiement. */
async function preparer() {
  if (tablePrete) return;
  await executer(`CREATE TABLE IF NOT EXISTS letchis (
    client_id TEXT PRIMARY KEY, solde INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL DEFAULT 0,
    serie INTEGER NOT NULL DEFAULT 0, meilleure_serie INTEGER NOT NULL DEFAULT 0, dernier_jour TEXT,
    jokers INTEGER NOT NULL DEFAULT 0, jour TEXT, gagne_jour INTEGER NOT NULL DEFAULT 0, bertel_jour TEXT,
    missions TEXT NOT NULL DEFAULT '{}', maj TEXT NOT NULL)`);
  tablePrete = true;
}

async function lire(cid: string): Promise<{ l: Ligne; av: Avancement }> {
  await preparer();
  const l = (await premier<Ligne>("SELECT * FROM letchis WHERE client_id = ?", cid)) ||
    { client_id: cid, solde: 0, total: 0, serie: 0, meilleure_serie: 0, dernier_jour: null, jokers: JOKERS_DEPART, jour: null, gagne_jour: 0, bertel_jour: null, missions: "{}" };
  l._s0 = l.solde; l._t0 = l.total;
  const aujourdhui = jourReunion();
  let av = vide();
  if (l.jour === aujourdhui) { try { av = { ...vide(), ...JSON.parse(l.missions || "{}") }; } catch { /* avancement illisible : on repart de zéro */ } }
  else { l.jour = aujourdhui; l.gagne_jour = 0; }
  return { l, av };
}

async function ecrire(l: Ligne, av: Avancement) {
  await executer(
    `INSERT INTO letchis (client_id, solde, total, serie, meilleure_serie, dernier_jour, jokers, jour, gagne_jour, bertel_jour, missions, maj)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(client_id) DO UPDATE SET solde = letchis.solde + (excluded.solde - ?), total = letchis.total + (excluded.total - ?), serie = excluded.serie, meilleure_serie = excluded.meilleure_serie,
       dernier_jour = excluded.dernier_jour, jokers = excluded.jokers, jour = excluded.jour, gagne_jour = excluded.gagne_jour,
       bertel_jour = excluded.bertel_jour, missions = excluded.missions, maj = excluded.maj`,
    l.client_id, l.solde, l.total, l.serie, l.meilleure_serie, l.dernier_jour, l.jokers, l.jour, l.gagne_jour, l.bertel_jour, JSON.stringify(av), new Date().toISOString(),
    l._s0 ?? 0, l._t0 ?? 0
  );
}

/** Série telle qu'on l'affiche : elle tient si on a joué hier, ou avant-hier avec un jour cyclone en réserve. */
function serieAffichee(l: Ligne): number {
  if (!l.dernier_jour) return 0;
  const ecart = numeroJour(jourReunion()) - numeroJour(l.dernier_jour);
  if (ecart <= 1) return l.serie;
  if (ecart - 1 <= l.jokers) return l.serie; // jours manqués couverts par les jours cyclone
  return 0;
}

/** Première activité du jour : fait avancer la série. Renvoie le petit bonus de série et si un jour cyclone a servi. */
function avancerSerie(l: Ligne): { bonus: number; cyclone: boolean; jokerGagne: boolean; eruption: number } {
  const aujourdhui = jourReunion();
  if (l.dernier_jour === aujourdhui) return { bonus: 0, cyclone: false, jokerGagne: false, eruption: 0 };
  const ecart = l.dernier_jour ? numeroJour(aujourdhui) - numeroJour(l.dernier_jour) : 99;
  let cyclone = false;
  if (ecart === 1) l.serie += 1;
  else if (ecart - 1 <= l.jokers) { l.jokers -= ecart - 1; l.serie += 1; cyclone = true; }
  else l.serie = 1;
  l.dernier_jour = aujourdhui;
  l.meilleure_serie = Math.max(l.meilleure_serie, l.serie);
  let jokerGagne = false;
  if (l.serie % 7 === 0 && l.jokers < JOKERS_MAX) { l.jokers += 1; jokerGagne = true; }
  // le bonus grandit avec la série, jusqu'au 7e jour ; tous les 7 jours, éruption du volcan
  const eruption = l.serie % 7 === 0 ? BONUS_ERUPTION : 0;
  return { bonus: Math.min(l.serie, 7) * 2 + eruption, cyclone, jokerGagne, eruption };
}

function crediter(l: Ligne, n: number) { l.solde += n; l.total += n; }

function vue(l: Ligne, av: Avancement) {
  const aujourdhui = jourReunion();
  const missions = missionsDuJour(aujourdhui).map((m) => ({
    id: m.id, texte: m.texte, cible: m.cible, valeur: Math.min(m.cible, av[m.champ] || 0), fait: av.faites.includes(m.id), gain: GAIN_MISSION,
  }));
  return {
    actif: true as const,
    solde: l.solde, total: l.total,
    serie: serieAffichee(l), meilleureSerie: l.meilleure_serie, jokers: l.jokers,
    joueAujourdhui: l.dernier_jour === aujourdhui,
    bertelDispo: l.bertel_jour !== aujourdhui,
    bertelChances: BERTEL,
    missions, bonusMissions: { gain: BONUS_TROIS_MISSIONS, fait: av.bonus },
    plafond: { gagne: l.gagne_jour, max: PLAFOND_JOUR },
  };
}

/** Les Letchis ne concernent pas l'espace école (élèves) : là-bas, pas de série ni de jeton. */
export function letchisActifs(session: Session): boolean {
  return !session.eleve;
}

export async function etatLetchis(session: Session, jeu?: string) {
  if (!letchisActifs(session)) return { actif: false as const };
  const { l, av } = await lire(session.cid);
  const objectifs = jeu && JEUX_OBJECTIFS.has(jeu) ? await objectifsDuJeu(session.cid, jeu) : null;
  const saison = await etatSaison(session.cid).catch(() => null);
  const pousse = jeu ? await etatPousse(session.cid, jeu).catch(() => null) : null;
  return { ...vue(l, av), objectifs, saison, pousse };
}

const borne = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));

/** Enregistre une partie terminée et calcule les Letchis gagnés. */
export async function partieLetchis(session: Session, corps: { jeu?: unknown; mode?: unknown; score?: unknown; coupes?: unknown; precieux?: unknown; multi?: unknown; idPartie?: unknown }) {
  if (!letchisActifs(session)) return { actif: false as const };
  const score = Math.round(borne(corps.score, 100_000) / (ECHELLE_SCORE[String(corps.jeu)] || 1)), coupes = borne(corps.coupes, 5000), precieux = borne(corps.precieux, 5), multi = borne(corps.multi, 30);
  const { l, av } = await lire(session.cid);
  // une partie envoyée deux fois (coupure réseau après coup, onglet rechargé) ne paie qu'une fois
  const idPartie = String(corps.idPartie || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
  if (idPartie && av.ids.includes(idPartie)) {
    return {
      actif: true as const, deja: true as const, ile: null, objectif: null, saison: null, pousse: null,
      gains: { partie: 0, premiere: 0, serie: 0, eruption: 0, missions: [], bonusMissions: 0, total: 0, cyclone: false, jokerGagne: false, plein: l.gagne_jour >= PLAFOND_JOUR },
      etat: vue(l, av),
    };
  }
  if (idPartie) av.ids = [...av.ids, idPartie].slice(-30);
  const serie = avancerSerie(l);
  const premiere = av.parties === 0 ? 5 : 0;
  // objectif du niveau : calculé sur le score brut du jeu (avant mise à l'échelle)
  const objectif = await evaluerPartie(session.cid, String(corps.jeu), lireMode(corps.mode),
    { score: borne(corps.score, 100_000), coupes, precieux, multi }).catch(() => null);

  // gain de la partie : le score, plus 3 par letchi précieux coupé ; plafonné par partie et par jour
  let partie = Math.min(MAX_PAR_PARTIE, Math.floor(score / 12) + precieux * 3);
  partie = Math.max(0, Math.min(partie, PLAFOND_JOUR - l.gagne_jour));
  l.gagne_jour += partie;

  av.parties += 1; av.coupes += coupes; av.precieux += precieux; av.multi = Math.max(av.multi, multi); av.score = Math.max(av.score, score);
  const reussies: { id: string; texte: string; gain: number }[] = [];
  const duJour = missionsDuJour(jourReunion());
  for (const m of duJour) {
    if (!av.faites.includes(m.id) && (av[m.champ] || 0) >= m.cible) { av.faites.push(m.id); reussies.push({ id: m.id, texte: m.texte, gain: GAIN_MISSION }); }
  }
  let bonusMissions = 0;
  if (!av.bonus && duJour.every((m) => av.faites.includes(m.id))) { av.bonus = true; bonusMissions = BONUS_TROIS_MISSIONS; }

  const gainObjectif = objectif ? objectif.gainEtoiles + objectif.gainCommunes : 0;
  // récolte qui a mûri pendant l'absence (une partie suffit, même courte)
  const pousse = await recolterPousse(session.cid, String(corps.jeu)).catch(() => null);
  // saison du mois : letchis précieux brisés + nouvelles étoiles
  const saison = await ajouterPointsSaison(session.cid, precieux + (objectif?.nouvelles || 0)).catch(() => null)
    ?? { gain: 0, paliers: [], ajoutes: 0, etat: await etatSaison(session.cid).catch(() => null) };
  const total = partie + premiere + serie.bonus + reussies.length * GAIN_MISSION + bonusMissions + gainObjectif + saison.gain + (pousse?.gain || 0);
  crediter(l, total);
  await ecrire(l, av);
  await noterPartie(session.cid, String(corps.jeu));
  // Mon île : la partie fait avancer les chantiers en cours (sans jamais bloquer la partie)
  const ile = await noterPartieIle(session.cid, String(corps.jeu)).catch(() => null);
  return {
    actif: true as const,
    ile,
    gains: { partie, premiere, serie: serie.bonus - serie.eruption, eruption: serie.eruption, missions: reussies, bonusMissions, total, cyclone: serie.cyclone, jokerGagne: serie.jokerGagne, plein: l.gagne_jour >= PLAFOND_JOUR },
    objectif,
    saison,
    pousse,
    etat: vue(l, av),
  };
}

/** Ouvre le bertel du jour : une surprise gratuite, une fois par jour. */
export async function ouvrirBertel(session: Session) {
  if (!letchisActifs(session)) return { actif: false as const };
  const { l, av } = await lire(session.cid);
  const aujourdhui = jourReunion();
  if (l.bertel_jour === aujourdhui) return { actif: true as const, deja: true, gain: 0, serie: 0, etat: vue(l, av) };
  const serie = avancerSerie(l);
  const tirage = new Uint32Array(1); crypto.getRandomValues(tirage);
  let reste = tirage[0] % 100, gain: number = BERTEL[0].gain;
  for (const lot of BERTEL) { if (reste < lot.chance) { gain = lot.gain; break; } reste -= lot.chance; }
  l.bertel_jour = aujourdhui;
  crediter(l, gain + serie.bonus);
  await ecrire(l, av);
  return { actif: true as const, deja: false, gain, serie: serie.bonus, eruption: serie.eruption, cyclone: serie.cyclone, jokerGagne: serie.jokerGagne, etat: vue(l, av) };
}

/** Dépense des letchis si le solde suffit. Renvoie true si c'est fait (opération atomique). */
export async function depenserLetchis(cid: string, n: number): Promise<boolean> {
  await preparer();
  return (await executer("UPDATE letchis SET solde = solde - ?, maj = ? WHERE client_id = ? AND solde >= ?", n, new Date().toISOString(), cid, n)) === 1;
}

/** Ajoute des letchis gagnés hors partie, en créant le portefeuille s'il n'existe pas encore (étoiles des jeux 2D). */
export async function crediterLetchisCreer(cid: string, n: number): Promise<void> {
  await preparer();
  const maj = new Date().toISOString();
  // un portefeuille créé par ce chemin garde les 2 jours cyclone de départ, comme celui créé par une partie 3D
  await executer(`INSERT INTO letchis (client_id, solde, total, jokers, maj) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(client_id) DO UPDATE SET solde = solde + excluded.solde, total = total + excluded.total, maj = excluded.maj`, cid, n, n, JOKERS_DEPART, maj);
}

/** Ajoute des letchis gagnés hors partie (bonus d'album complet, par exemple). */
export async function crediterLetchis(cid: string, n: number): Promise<void> {
  await preparer();
  await executer("UPDATE letchis SET solde = solde + ?, total = total + ?, maj = ? WHERE client_id = ?", n, n, new Date().toISOString(), cid);
}
