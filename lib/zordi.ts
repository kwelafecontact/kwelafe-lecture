// « Zordi » : le rendez-vous quotidien de l'accueil. Une sirandane, un mot péi, un lieu à
// deviner ou une chose étonnante sur l'île, tirés des livres Kwélafé. Rien n'est inventé ici :
// tout vient de « Kosa in shoz ? », « OTÉ ! Les zarlor », « Où suis-je à La Réunion ? » et
// « Ou té koné ? ». Le contenu change chaque jour à minuit, heure de La Réunion.
import D from "./jeux/serie2/donnees";
import { KONE } from "./decouvrir";
import { identVoix } from "./cle-voix";

export type Zordi = {
  jour: string;
  type: "sirandane" | "mot" | "ousuis" | "savais";
  eyebrow: string;
  titre: string;
  question: string;
  sous?: string;
  indices?: string[];
  reponse?: string;
  source: string;
  cleAudio?: string; // la voix enregistrée au studio, quand elle existe
  lien: { nom: string; href: string };
};

/** La Réunion vit à UTC+4 toute l'année : la journée change à minuit là-bas, pas à Paris. */
function jourReunion(maintenant = Date.now()) {
  const d = new Date(maintenant + 4 * 3600 * 1000);
  return { jour: d.toISOString().slice(0, 10), n: Math.floor((maintenant + 4 * 3600 * 1000) / 86400000), jsem: d.getUTCDay() };
}

// dim, lun, mar, mer, jeu, ven, sam
const SEMAINE: { type: Zordi["type"]; place: number; par: number }[] = [
  { type: "savais", place: 0, par: 1 },
  { type: "sirandane", place: 0, par: 2 },
  { type: "mot", place: 0, par: 2 },
  { type: "ousuis", place: 0, par: 2 },
  { type: "sirandane", place: 1, par: 2 },
  { type: "mot", place: 1, par: 2 },
  { type: "ousuis", place: 1, par: 2 },
];

/** Construit un rendez-vous d'un type donné. `rang` dit quel élément de la liste prendre. */
function construire(type: Zordi["type"], jour: string, rang: (longueur: number) => number): Zordi {
  if (type === "sirandane") {
    const s = D.sirandanes[rang(D.sirandanes.length)];
    return {
      jour, type, eyebrow: "La sirandane du jour", titre: "Kosa in shoz ?",
      cleAudio: `sirandanes/${identVoix(s.rep || s.q)}/kr`,
      question: s.q, sous: s.fr,
      reponse: s.rep ? `${s.rep} (${s.repFr})` : s.repFr[0].toUpperCase() + s.repFr.slice(1),
      source: "Kosa in shoz ? 80 devinettes de La Réunion",
      lien: { nom: "Le gratuit du jour", href: "/gratuit" },
    };
  }
  if (type === "mot") {
    const z = D.zarlor[rang(D.zarlor.length)];
    return {
      jour, type, eyebrow: "Le mot péi du jour", titre: z.mot,
      question: z.indice, reponse: z.sens,
      source: "OTÉ ! Les zarlor de la langue créole réunionnaise",
      cleAudio: `mots-pei/${identVoix(z.mot)}/kr`,
      lien: { nom: "Apprendre le créole", href: "/apprendre" },
    };
  }
  if (type === "ousuis") {
    const l = D.lieux[rang(D.lieux.length)];
    return {
      jour, type, eyebrow: "Où suis-je ?", titre: "Devine l'endroit",
      question: l.indices[0], indices: l.indices.slice(1),
      reponse: l.nom, sous: l.info,
      source: "Où suis-je à La Réunion ?",
      lien: { nom: "Voir la carte de l'île", href: "/decouvrir?r=carte" },
    };
  }
  const k = KONE[rang(KONE.length)];
  return {
    jour, type: "savais", eyebrow: "Ou té koné ?", titre: k.titre,
    question: k.texte, source: "Ou té koné ? Les choses étonnantes de La Réunion",
    lien: { nom: "En découvrir d'autres", href: "/decouvrir?r=kone" },
  };
}

export function zordiDuJour(maintenant = Date.now()): Zordi {
  const { jour, n, jsem } = jourReunion(maintenant);
  const { type, place, par } = SEMAINE[jsem];
  const semaine = Math.floor((n + 4) / 7); // les semaines commencent le dimanche
  return construire(type, jour, (l) => (((semaine * par + place) % l) + l) % l);
}

/** Les quatre rendez-vous du jour, pour la page « Gratuit chaque jour ». Celui qui est aussi
 *  à l'accueil garde exactement le même contenu : les deux écrans ne doivent pas se contredire.
 *  Les trois autres changent chaque jour, avec un décalage propre à chacun. */
export function zordiTous(maintenant = Date.now()): Zordi[] {
  const { jour, n, jsem } = jourReunion(maintenant);
  const semaine = Math.floor((n + 4) / 7);
  const accueil = SEMAINE[jsem];
  const ORDRE: Zordi["type"][] = ["sirandane", "mot", "ousuis", "savais"];
  return ORDRE.map((type, k) =>
    type === accueil.type
      ? construire(type, jour, (l) => (((semaine * accueil.par + accueil.place) % l) + l) % l)
      : construire(type, jour, (l) => (((n + k * 11) % l) + l) % l),
  );
}
