// Le parcours « Découvrir l'île » : un tour de La Réunion, étape par étape.
// Les textes s'appuient sur les contenus Découvrir des livres Kwélafé.
export type Etape = {
  id: string; nom: string; photo: string; couleur: string;
  x: number; y: number; // position sur la carte, en pourcentage
  texte: string;
  question: string; reponses: [string, string]; bonne: 0 | 1;
};

export const ETAPES_ILE: Etape[] = [
  { id: "saint-denis", nom: "Saint-Denis", photo: "/kwelafe/lieux-photos/nord.webp", couleur: "#1f6fb2", x: 38, y: 12,
    texte: "La capitale de l'île, son Barachois et ses canons tournés vers la mer. La rue de Paris aligne ses cases créoles et ses jardins.",
    question: "Saint-Denis se trouve…", reponses: ["au nord de l'île", "au sud de l'île"], bonne: 0 },
  { id: "salazie", nom: "Salazie", photo: "/kwelafe/lieux-photos/salazie.webp", couleur: "#2e9d4f", x: 56, y: 32,
    texte: "Le cirque le plus vert, ses cascades du Voile de la Mariée et ses chouchous. Hell-Bourg y est classé parmi les plus beaux villages de France.",
    question: "Que cultive-t-on surtout à Salazie ?", reponses: ["le chouchou", "l'ananas"], bonne: 0 },
  { id: "est", nom: "L'Est et la vanille", photo: "/kwelafe/lieux-photos/est.webp", couleur: "#14692e", x: 74, y: 40,
    texte: "Le pays de la pluie et de la vanille. C'est ici qu'Edmond Albius, à 12 ans, a découvert comment féconder la fleur de vanille à la main.",
    question: "Qui a découvert la fécondation de la vanille ?", reponses: ["Edmond Albius", "Roland Garros"], bonne: 0 },
  { id: "volcan", nom: "Le Piton de la Fournaise", photo: "/kwelafe/lieux-photos/volcan.webp", couleur: "#b84d2e", x: 70, y: 72,
    texte: "Un des volcans les plus actifs du monde. Quand « volkan la pété », les Réunionnais montent le voir couler, de nuit, depuis la Plaine des Sables.",
    question: "Le Piton de la Fournaise est…", reponses: ["un volcan endormi depuis 1900", "un des volcans les plus actifs du monde"], bonne: 1 },
  { id: "sud", nom: "Le Sud sauvage", photo: "/kwelafe/lieux-photos/sud.webp", couleur: "#7a2e8f", x: 48, y: 88,
    texte: "Les coulées de lave qui plongent dans l'océan, les plages de sable noir, Grand Anse et ses vacoas. La route y traverse les laves de 2007.",
    question: "Le sable des plages du Sud sauvage est souvent…", reponses: ["noir, né de la lave", "rose, né du corail"], bonne: 0 },
  { id: "lagon", nom: "Le lagon de l'Ouest", photo: "/kwelafe/lieux-photos/ouest.webp", couleur: "#0c7169", x: 22, y: 64,
    texte: "Protégé par la barrière de corail, de l'Ermitage à Saint-Leu. On y nage au-dessus des poissons-papillons, et la réserve marine veille sur tout ce petit monde.",
    question: "Qui protège le lagon des vagues ?", reponses: ["la barrière de corail", "une digue de béton"], bonne: 0 },
  { id: "cilaos", nom: "Cilaos", photo: "/kwelafe/lieux-photos/cilaos.webp", couleur: "#e8a200", x: 44, y: 56,
    texte: "Le cirque aux 400 virages, ses lentilles, son vin et ses thermes. Au-dessus veille le Piton des Neiges, le toit de l'océan Indien.",
    question: "Quelle petite graine fait la fierté de Cilaos ?", reponses: ["la lentille", "le pois chiche"], bonne: 0 },
  { id: "mafate", nom: "Mafate", photo: "/kwelafe/lieux-photos/mafate.webp", couleur: "#6949a0", x: 28, y: 38,
    texte: "Le cirque sans routes : on n'y entre qu'à pied ou en hélicoptère. Le facteur y marche encore de îlet en îlet pour livrer le courrier.",
    question: "Comment entre-t-on à Mafate ?", reponses: ["à pied ou en hélicoptère", "en voiture par la route"], bonne: 0 },
];
