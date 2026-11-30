// Les grands espaces de l'application, pour que la recherche trouve aussi une page
// et pas seulement un livre. Fichier ordinaire : il est lu par le serveur comme par le navigateur.
export type Espace = { href: string; nom: string; sous: string; mots: string };

export const ESPACES: Espace[] = [
  { href: "/enfants", nom: "Coin des enfants", sous: "Jeux, coloriages et histoires", mots: "enfants marmay jeux coloriages colorier histoires bebe petits musee lontan" },
  { href: "/apprendre", nom: "Apprendre le créole", sous: "Leçons ti pa ti pa", mots: "creole kreol apprendre lecons mots phrases vocabulaire traduire" },
  { href: "/jeux", nom: "Jeux péi", sous: "Mini-jeux, quiz et 3D", mots: "jeux jeu pei bichik koup kann jus quiz 2048 memory" },
  { href: "/decouvrir", nom: "Découvrir La Réunion", sous: "Vidéos et documentaires", mots: "decouvrir videos video documentaires volcan cirques cases lontan communes" },
  { href: "/livres", nom: "Mes lectures", sous: "Reprendre où j'en suis", mots: "mes lectures en cours reprendre favoris finis telecharger hors connexion" },
  { href: "/univers", nom: "Thèmes et âges", sous: "Choisir par thème ou par âge", mots: "themes theme ages age univers categories classer" },
  { href: "/noel", nom: "Kalandriyé Kwélafé", sous: "Le calendrier de décembre", mots: "noel kalandriye calendrier avent decembre cases sirandanes" },
  { href: "/compte", nom: "Mon compte", sous: "Abonnement et factures", mots: "compte abonnement abonne facture resilier annuler essai paiement" },
  { href: "/reglages", nom: "Réglages", sous: "Confort de lecture et mode dys", mots: "reglages parametres taille texte lecture confort dys dyslexie notifications" },
];
