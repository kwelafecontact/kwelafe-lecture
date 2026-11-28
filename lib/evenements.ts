// Les rendez-vous culturels de La Réunion, pour la section « Prochain rendez-vous péi ».
// Deux formes de date : jour fixe (jour + mois), ou date annoncée chaque année (fixe: "AAAA-MM-JJ").
// Quand une fête suit un calendrier lunaire et que la date de l'année n'est pas encore sûre,
// on affiche la période plutôt qu'un jour faux.

export type Evenement = {
  id: string;
  nom: string;
  creole?: string;        // le nom tel qu'on le dit ici
  jour?: number;          // date fixe, chaque année
  mois?: number;          // 1 à 12
  dates?: string[];       // dates connues pour une fête mobile, format AAAA-MM-JJ
  periode?: string;       // à défaut de date sûre : « janvier ou février »
  moisPeriode?: number;   // mois indicatif, pour ranger dans l'année
  lieu?: string;
  ico: string;
  couleur: string;
  texte: string;
  univers?: string;       // univers Kwélafé à proposer en lecture
  livre?: string;         // slug d'un livre précis, qui passe avant l'univers
};

export const EVENEMENTS: Evenement[] = [
  {
    id: "20-desanm", nom: "20 Désanm", creole: "Fèt Kaf", jour: 20, mois: 12,
    lieu: "Partout sur l'île", ico: "tambour", couleur: "#c8361d", univers: "patrimoine",
    livre: "sois-fiere-du-passe-de-ton-ile-la-reunion",
    texte: "L'abolition de l'esclavage, proclamée par Sarda Garriga le 20 décembre 1848. Jour férié à La Réunion depuis 1983. On allume les feux, on danse le maloya, on mange ensemble, et on se souvient.",
  },
  {
    id: "nouvel-an-chinois", nom: "Nouvel an chinois", creole: "Fête du Printemps",
    dates: ["2027-02-06", "2028-01-26"], lieu: "Saint-Denis, Saint-Pierre, Saint-André",
    ico: "lampion", couleur: "#d6332a", univers: "patrimoine",
    texte: "L'année de la Chèvre de Feu s'ouvre le 6 février 2027. Danses du lion et du dragon, pétards, lampions dans les quartiers chinois. La fête des Lanternes clôt la période quinze jours plus tard.",
  },
  {
    id: "cavadee", nom: "Cavadee", periode: "janvier ou février", moisPeriode: 1,
    lieu: "Saint-André, Saint-Louis, Saint-Leu", ico: "feu", couleur: "#f08a24", univers: "patrimoine",
    texte: "Grande cérémonie tamoule en l'honneur du dieu Mourouga, après une période de carême. La date suit le calendrier tamoul et change chaque année.",
  },
  {
    id: "fete-musique", nom: "Fête de la musique", jour: 21, mois: 6,
    lieu: "Partout sur l'île", ico: "tambour", couleur: "#7a2e8f", univers: "patrimoine",
    texte: "Maloya, séga, fonnkèr et scènes de quartier : une soirée où l'île entière joue dehors.",
  },
  {
    id: "sakifo", nom: "Sakifo", periode: "juin", moisPeriode: 6, lieu: "Saint-Pierre",
    ico: "tambour", couleur: "#1f6fb2",
    texte: "Le grand festival de musique de l'île, sur plusieurs scènes à Saint-Pierre pendant quatre ou cinq jours.",
  },
  {
    id: "fete-vacoa", nom: "Fête du vacoa", periode: "août", moisPeriode: 8, lieu: "Saint-Philippe",
    ico: "panier", couleur: "#2e9d4f", univers: "patrimoine",
    texte: "Le Sud sauvage célèbre la plante qui a tout donné : on tresse les feuilles de vacoa pour faire paniers, chapeaux et nattes, comme lontan.",
  },
  {
    id: "dipavali", nom: "Dipavali", creole: "la fête de la lumière",
    periode: "octobre ou novembre", moisPeriode: 10, lieu: "Saint-André",
    ico: "feu", couleur: "#f2b705", univers: "patrimoine",
    texte: "La fête tamoule des lumières. Lampes à huile devant les kaz, chars fleuris, saris et sucreries. La date suit le calendrier hindou.",
  },
  {
    id: "florileges", nom: "Florilèges", periode: "octobre", moisPeriode: 10, lieu: "Le Tampon",
    ico: "vanille", couleur: "#e0457b", univers: "biodiversite",
    texte: "Le grand festival des fleurs des Hauts, avec ses jardins éphémères et ses concours d'orchidées.",
  },
  {
    id: "lentilles-cilaos", nom: "Fête des lentilles", periode: "octobre", moisPeriode: 10, lieu: "Cilaos",
    ico: "marmite", couleur: "#8a5a32", univers: "cuisine",
    texte: "Avec le vin et la broderie, la lentille a fait la renommée de Cilaos. On la goûte en cari, en salade, en gâteau.",
  },
  {
    id: "grand-raid", nom: "Le Grand Raid", creole: "La Diagonale des Fous",
    periode: "octobre", moisPeriode: 10, lieu: "Saint-Pierre à Saint-Denis",
    ico: "montagne", couleur: "#254b3d", univers: "patrimoine",
    texte: "La traversée de l'île à pied par les cirques et le volcan. Toute La Réunion suit la course, de jour comme de nuit.",
  },
  {
    id: "teemeedee", nom: "Marche sur le feu", creole: "Teemeedee",
    periode: "décembre et janvier", moisPeriode: 12, lieu: "Saint-André et ailleurs",
    ico: "feu", couleur: "#a3221b", univers: "patrimoine",
    texte: "Après dix-huit jours de préparation, les pénitents marchent sur les braises en l'honneur de la déesse Pandialé.",
  },
];

/** La prochaine date de l'événement, ou null si on ne connaît que sa période. */
export function prochaineDate(e: Evenement, aujourdhui = new Date()): Date | null {
  const j0 = new Date(Date.UTC(aujourdhui.getUTCFullYear(), aujourdhui.getUTCMonth(), aujourdhui.getUTCDate()));
  if (e.dates) {
    for (const d of e.dates) {
      const x = new Date(d + "T00:00:00Z");
      if (x >= j0) return x;
    }
    return null;
  }
  if (e.jour && e.mois) {
    const an = j0.getUTCFullYear();
    let d = new Date(Date.UTC(an, e.mois - 1, e.jour));
    if (d < j0) d = new Date(Date.UTC(an + 1, e.mois - 1, e.jour));
    return d;
  }
  return null;
}

/** Les événements rangés du plus proche au plus lointain, dates sûres d'abord. */
export function agenda(aujourdhui = new Date()) {
  const j0 = new Date(Date.UTC(aujourdhui.getUTCFullYear(), aujourdhui.getUTCMonth(), aujourdhui.getUTCDate()));
  const moisAuj = j0.getUTCMonth() + 1;
  return EVENEMENTS.map((e) => {
    const d = prochaineDate(e, aujourdhui);
    const jours = d ? Math.round((d.getTime() - j0.getTime()) / 86400000) : null;
    // Pour une période, on estime l'attente au mois indicatif, seulement pour trier
    const m = e.moisPeriode || 13;
    const rang = jours ?? ((m - moisAuj + 12) % 12) * 30 + 15;
    return { e, date: d, jours, rang };
  }).sort((a, b) => a.rang - b.rang);
}
