// Icônes en couleur dessinées à la main, pour remplacer les emojis de l'interface.
// Un emoji ne se dessine pas pareil d'un téléphone à l'autre et n'est pas aux couleurs de Kwélafé.
// Usage : <Ico n="livres" t={28} />   t = taille en pixels, 24 par défaut.

const P = {
  bleu: "#1f6fb2", nuit: "#1b2a4a", lave: "#c8361d", vert: "#2e9d4f",
  bourbon: "#254b3d", jaune: "#f2b705", lagon: "#0f7c99", ivoire: "#f7f5ee",
  orange: "#f08a24", blanc: "#ffffff", sable: "#eadfcb", brun: "#8a5a32",
};

const D: Record<string, React.ReactNode> = {
  // Bibliothèque : trois livres empilés
  livres: (<>
    <rect x="2" y="16" width="20" height="5" rx="1.4" fill={P.vert} />
    <rect x="3.5" y="10.5" width="17" height="5" rx="1.4" fill={P.lave} />
    <rect x="5" y="5" width="14" height="5" rx="1.4" fill={P.bleu} />
    <rect x="6.5" y="6.6" width="2" height="1.8" rx=".9" fill={P.ivoire} opacity=".85" />
  </>),
  // Mes lectures : un livre ouvert
  lire: (<>
    <path d="M12 6c-2.6-1.6-5.2-1.9-8-1.3v12.6c2.8-.6 5.4-.3 8 1.3V6Z" fill={P.bleu} />
    <path d="M12 6c2.6-1.6 5.2-1.9 8-1.3v12.6c-2.8-.6-5.4-.3-8 1.3V6Z" fill={P.lagon} />
    <path d="M12 6v12.6" stroke={P.nuit} strokeWidth="1.3" />
  </>),
  // Coin des enfants : un cerf-volant
  enfants: (<>
    <path d="M12 2.5 19 9l-7 6.5L5 9l7-6.5Z" fill={P.jaune} />
    <path d="M12 2.5 19 9l-7 6.5V2.5Z" fill={P.lagon} />
    <path d="M12 15.5c0 2.5-1.6 3.5-1.6 5" stroke={P.lave} strokeWidth="1.5" fill="none" strokeLinecap="round" />
    <circle cx="9.7" cy="19" r="1.5" fill={P.lave} />
  </>),
  // Créole : un paille-en-queue dans une bulle de parole
  creole: (<>
    <path d="M3 11.5a8.5 7 0 0 1 17 0 8.5 7 0 0 1-8.5 7c-1 0-2-.1-2.9-.4L4 20l1.3-3.3A6.7 6.7 0 0 1 3 11.5Z" fill={P.lagon} />
    <path d="M7 12.6c1.9-2.6 4.6-3.7 7.4-3.4-.9 1.1-2 1.7-2.9 1.9.6.4.9 1 1 1.6-1.4-.2-2.9.2-3.7.9L7 12.6Z" fill={P.ivoire} />
    <path d="M9.6 13.4c-1 .8-2.1 1.3-3.3 1.6" stroke={P.ivoire} strokeWidth="1.1" fill="none" strokeLinecap="round" />
    <path d="M15.2 9 17.6 8" stroke={P.lave} strokeWidth="1.5" strokeLinecap="round" />
  </>),
  // Jeux : une manette
  jeux: (<>
    <rect x="2" y="7" width="20" height="11" rx="5.5" fill={P.lave} />
    <rect x="5.4" y="11.4" width="4.4" height="1.7" rx=".85" fill={P.ivoire} />
    <rect x="6.75" y="10.05" width="1.7" height="4.4" rx=".85" fill={P.ivoire} />
    <circle cx="16.4" cy="11.3" r="1.3" fill={P.jaune} />
    <circle cx="18.6" cy="14" r="1.3" fill={P.lagon} />
  </>),
  // Vidéos : une pastille de lecture
  videos: (<>
    <rect x="2.5" y="4.5" width="19" height="15" rx="3.5" fill={P.lagon} />
    <path d="M10 9.2 15.4 12 10 14.8V9.2Z" fill={P.ivoire} />
  </>),
  // Alertes : une cloche
  cloche: (<>
    <path d="M12 3a5.5 5.5 0 0 0-5.5 5.5c0 4-1.5 5.5-1.5 5.5h14s-1.5-1.5-1.5-5.5A5.5 5.5 0 0 0 12 3Z" fill={P.jaune} />
    <path d="M10 17a2 2 0 0 0 4 0h-4Z" fill={P.orange} />
  </>),
  // Mystère : une loupe
  loupe: (<>
    <circle cx="10.5" cy="10.5" r="6" fill={P.lagon} opacity=".3" />
    <circle cx="10.5" cy="10.5" r="6" fill="none" stroke={P.nuit} strokeWidth="2" />
    <path d="m15 15 5 5" stroke={P.lave} strokeWidth="2.6" strokeLinecap="round" />
  </>),
  // Coups de cœur
  coeur: (<path d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 8a4.1 4.1 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" fill={P.lave} />),
  // Série de jours : une flamme
  feu: (<>
    <path d="M12 2c3 3.6 5.5 6 5.5 10a5.5 5.5 0 0 1-11 0C6.5 9 8 7.6 9.2 6c.4 1.4 1 2.3 1.8 2.8C11.6 6.6 11.8 4.3 12 2Z" fill={P.orange} />
    <path d="M12 12c1.4 1.6 2.2 2.6 2.2 4a2.2 2.2 0 1 1-4.4 0c0-1.4.8-2.4 2.2-4Z" fill={P.jaune} />
  </>),
  // XP : une étoile
  etoile: (<path d="m12 3 2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.3l6-.8L12 3Z" fill={P.jaune} />),
  // Réglages
  reglages: (<>
    <circle cx="12" cy="12" r="3.2" fill="none" stroke={P.nuit} strokeWidth="2" />
    <path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4 5.3 5.3" stroke={P.bleu} strokeWidth="2" strokeLinecap="round" />
  </>),
  // Verrouillé
  cadenas: (<>
    <rect x="4.5" y="10" width="15" height="10.5" rx="2.5" fill={P.nuit} />
    <path d="M8 10V7.5a4 4 0 0 1 8 0V10" fill="none" stroke={P.nuit} strokeWidth="2.2" />
    <circle cx="12" cy="15" r="1.7" fill={P.jaune} />
  </>),
  // Tout-petits : un biberon
  bebe: (<>
    <rect x="8" y="7" width="8" height="13.5" rx="2.6" fill={P.lagon} opacity=".35" />
    <rect x="8" y="7" width="8" height="13.5" rx="2.6" fill="none" stroke={P.lagon} strokeWidth="1.6" />
    <path d="M9.5 11.5h5M9.5 14.5h5" stroke={P.lagon} strokeWidth="1.2" strokeLinecap="round" />
    <rect x="9.3" y="4.4" width="5.4" height="2.8" rx="1.1" fill={P.jaune} />
    <path d="M12 1.8c1 .7 1.4 1.5 1.4 2.6h-2.8c0-1.1.4-1.9 1.4-2.6Z" fill={P.orange} />
  </>),
  // 6-11 ans : un enfant
  enfant: (<>
    <circle cx="12" cy="7.5" r="4" fill={P.jaune} />
    <path d="M4.8 20.5a7.2 7.2 0 0 1 14.4 0H4.8Z" fill={P.vert} />
  </>),
  // Ligue : une coupe
  trophee: (<>
    <path d="M7 3.5h10v5a5 5 0 0 1-10 0v-5Z" fill={P.jaune} />
    <path d="M7 5H4.5v1.5A3 3 0 0 0 7.5 9.5M17 5h2.5v1.5a3 3 0 0 1-3 3" fill="none" stroke={P.orange} strokeWidth="1.5" />
    <path d="M10.5 13.5h3V17h-3z" fill={P.orange} />
    <rect x="7.5" y="17" width="9" height="2.8" rx="1.2" fill={P.brun} />
  </>),
  // Classement
  or: (<circle cx="12" cy="12" r="8" fill={P.jaune} stroke={P.orange} strokeWidth="2" />),
  argent: (<circle cx="12" cy="12" r="8" fill="#cfd6dc" stroke="#9aa6b1" strokeWidth="2" />),
  bronze: (<circle cx="12" cy="12" r="8" fill="#d9a06a" stroke="#a9713c" strokeWidth="2" />),
  // Compte individuel
  compte: (<>
    <circle cx="12" cy="7.8" r="4.1" fill={P.bleu} />
    <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0h-15Z" fill={P.bleu} opacity=".55" />
  </>),
  // Compte famille
  famille: (<>
    <circle cx="7.2" cy="8.4" r="3.1" fill={P.lave} />
    <circle cx="16.8" cy="8.4" r="3.1" fill={P.bleu} />
    <circle cx="12" cy="13.6" r="2.6" fill={P.jaune} />
    <path d="M1.8 17.6a5.4 5.4 0 0 1 10.8 0H1.8ZM11.4 17.6a5.4 5.4 0 0 1 10.8 0H11.4Z" fill={P.nuit} opacity=".2" />
    <path d="M7.4 21a4.6 4.6 0 0 1 9.2 0H7.4Z" fill={P.orange} />
  </>),
  // École
  ecole: (<>
    <path d="M12 3 2.5 8h19L12 3Z" fill={P.lave} />
    <rect x="4.5" y="8" width="15" height="11.5" fill={P.ivoire} stroke={P.vert} strokeWidth="1.4" />
    <rect x="10.3" y="13" width="3.4" height="6.5" fill={P.vert} />
    <rect x="6.5" y="10.5" width="2.6" height="2.6" fill={P.lagon} />
    <rect x="14.9" y="10.5" width="2.6" height="2.6" fill={P.lagon} />
  </>),
  // Ma classe : un sac à dos
  classe: (<>
    <path d="M9.6 3.2h4.8a1.2 1.2 0 0 1 1.2 1.2v1.4H8.4V4.4a1.2 1.2 0 0 1 1.2-1.2Z" fill={P.bourbon} />
    <rect x="4" y="5.6" width="16" height="15" rx="4.2" fill={P.vert} />
    <path d="M4 12.8h16v3.6a4.2 4.2 0 0 1-4.2 4.2H8.2A4.2 4.2 0 0 1 4 16.4v-3.6Z" fill={P.bourbon} opacity=".35" />
    <rect x="8.6" y="14" width="6.8" height="4" rx="1.4" fill={P.ivoire} />
    <rect x="11" y="15.2" width="2" height="1.6" rx=".8" fill={P.orange} />
  </>),
  // Apprendre : un crayon
  crayon: (<>
    <path d="m5 19 1-4 9.4-9.4 3 3L9 18l-4 1Z" fill={P.jaune} />
    <path d="m15.4 5.6 1.6-1.6a1.6 1.6 0 0 1 2.3 0l.7.7a1.6 1.6 0 0 1 0 2.3l-1.6 1.6-3-3Z" fill={P.lave} />
    <path d="m5 19 1-4 1.4 1.4L9 18l-4 1Z" fill={P.nuit} />
  </>),
  // En famille : un dé
  de: (<>
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" fill={P.ivoire} stroke={P.nuit} strokeWidth="1.4" />
    <circle cx="8.3" cy="8.3" r="1.5" fill={P.lave} />
    <circle cx="15.7" cy="8.3" r="1.5" fill={P.bleu} />
    <circle cx="12" cy="12" r="1.5" fill={P.jaune} />
    <circle cx="8.3" cy="15.7" r="1.5" fill={P.vert} />
    <circle cx="15.7" cy="15.7" r="1.5" fill={P.lagon} />
  </>),
  // Quiz
  question: (<>
    <circle cx="12" cy="12" r="9" fill={P.lagon} />
    <path d="M9.3 9.2a2.8 2.8 0 0 1 5.5.8c0 1.8-2.3 2.1-2.3 3.8" fill="none" stroke={P.ivoire} strokeWidth="2" strokeLinecap="round" />
    <circle cx="12.4" cy="17.2" r="1.3" fill={P.ivoire} />
  </>),
  // Bravo
  fete: (<>
    <path d="m3 21 5-12 8 8-13 4Z" fill={P.jaune} />
    <path d="m8 9 8 8 2.5-2.5-8-8L8 9Z" fill={P.lave} />
    <circle cx="18.5" cy="5.5" r="1.4" fill={P.vert} />
    <circle cx="21" cy="10" r="1.1" fill={P.lagon} />
    <circle cx="14" cy="3.5" r="1.1" fill={P.bleu} />
  </>),
  // Supprimer
  poubelle: (<>
    <path d="M5.5 7h13l-1 13.5a1.5 1.5 0 0 1-1.5 1.4H8a1.5 1.5 0 0 1-1.5-1.4L5.5 7Z" fill={P.lave} opacity=".85" />
    <rect x="4" y="4.5" width="16" height="2.5" rx="1.25" fill={P.nuit} />
    <path d="M9.5 2.5h5v2h-5z" fill={P.nuit} />
    <path d="M10 10.5v8M14 10.5v8" stroke={P.ivoire} strokeWidth="1.5" strokeLinecap="round" />
  </>),
  // Espace parents
  parents: (<>
    <rect x="4.5" y="10" width="15" height="10.5" rx="2.5" fill={P.bourbon} />
    <path d="M8 10V7.5a4 4 0 0 1 8 0V10" fill="none" stroke={P.bourbon} strokeWidth="2.2" />
    <circle cx="12" cy="15" r="1.7" fill={P.jaune} />
  </>),

  // --- Lot 2 : les jeux péi (remplace les emojis des cartes de jeu) ---
  mangue: (<>
    <ellipse cx="11.5" cy="14.5" rx="6.8" ry="6.5" fill={P.orange} />
    <path d="M7 11.5c1.2-2 3-3 5-3.2" stroke="#ffd9a8" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    <path d="M12 8.2V5" stroke={P.brun} strokeWidth="1.5" strokeLinecap="round" />
    <path d="M12.2 7.2c.2-2.2 1.8-3.6 4.3-3.9.1 2.6-1.8 4-4.3 3.9Z" fill="#4fae55" stroke={P.bourbon} strokeWidth=".7" />
  </>),
  marmite: (<>
    <path d="M9.2 7.2c0-1.3 1.6-1.3 1.6-2.7M14 7.2c0-1.3 1.6-1.3 1.6-2.7" stroke={P.sable} strokeWidth="1.4" strokeLinecap="round" fill="none" />
    <path d="M4.5 11.5h15v3.6A5 5 0 0 1 14.5 20h-5a5 5 0 0 1-5-4.9v-3.6Z" fill={P.nuit} />
    <rect x="2.8" y="9.4" width="18.4" height="2.4" rx="1.2" fill={P.lave} />
    <path d="M6.6 13.6h10.8" stroke="#3b4e73" strokeWidth="1.3" strokeLinecap="round" />
  </>),
  ananas: (<>
    <path d="M12 2.6 9.8 7.6h4.4L12 2.6Z" fill={P.vert} />
    <path d="M8.6 4.4 7.6 7.8h3.1L8.6 4.4Z" fill="#3fbe63" />
    <path d="M15.4 4.4l1 3.4h-3.1l2.1-3.4Z" fill="#3fbe63" />
    <rect x="6.4" y="7.6" width="11.2" height="13.4" rx="5.6" fill={P.jaune} />
    <path d="M7.4 11.2 16.6 17M16.6 11.2 7.4 17" stroke={P.orange} strokeWidth="1.1" />
  </>),
  feuartifice: (<>
    <circle cx="12" cy="12" r="2" fill={P.jaune} />
    <path d="M12 3.2v4" stroke={P.lave} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M12 16.8v4" stroke={P.lagon} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M3.2 12h4" stroke={P.vert} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M16.8 12h4" stroke={P.orange} strokeWidth="1.8" strokeLinecap="round" />
    <path d="m5.8 5.8 2.8 2.8" stroke={P.bleu} strokeWidth="1.6" strokeLinecap="round" />
    <path d="m15.4 15.4 2.8 2.8" stroke={P.lave} strokeWidth="1.6" strokeLinecap="round" />
    <path d="m18.2 5.8-2.8 2.8" stroke={P.jaune} strokeWidth="1.6" strokeLinecap="round" />
    <path d="m8.6 15.4-2.8 2.8" stroke={P.vert} strokeWidth="1.6" strokeLinecap="round" />
  </>),
  vanille: (<>
    <g fill={P.ivoire} stroke="#d8cfb4" strokeWidth=".7">
      <ellipse cx="12" cy="6.6" rx="2.6" ry="3.6" />
      <ellipse cx="16.8" cy="10.6" rx="3.6" ry="2.6" />
      <ellipse cx="7.2" cy="10.6" rx="3.6" ry="2.6" />
      <ellipse cx="14.6" cy="16.4" rx="2.6" ry="3.4" transform="rotate(26 14.6 16.4)" />
      <ellipse cx="9.4" cy="16.4" rx="2.6" ry="3.4" transform="rotate(-26 9.4 16.4)" />
    </g>
    <circle cx="12" cy="12" r="2.4" fill={P.jaune} />
  </>),
  canne: (<>
    <path d="M7.5 21V7.5M12 21V5.5M16.5 21V8.5" stroke="#4fae55" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M6.2 12h2.6M6.2 16h2.6M10.7 10h2.6M10.7 14.5h2.6M15.2 13h2.6M15.2 17h2.6" stroke={P.bourbon} strokeWidth="1.1" strokeLinecap="round" />
    <path d="M12 5.5c1.8-1.6 3.4-2 5-1.8-1 1.8-2.6 2.6-5 2.6Z" fill="#8fd08a" />
    <path d="M7.5 7.5C6 6 4.6 5.6 3 5.8c1 1.7 2.3 2.4 4.5 2.4Z" fill="#8fd08a" />
  </>),
  moustique: (<>
    <ellipse cx="7.6" cy="9.4" rx="4.8" ry="2" transform="rotate(-32 7.6 9.4)" fill="#cfe2ef" stroke="#9db9cc" strokeWidth=".7" />
    <ellipse cx="14.4" cy="9.4" rx="4.8" ry="2" transform="rotate(32 14.4 9.4)" fill="#cfe2ef" stroke="#9db9cc" strokeWidth=".7" />
    <path d="M8.6 14.6 5 19.2M13.4 14.6 17 19.2M7.4 13.2 3.4 14.6M16.6 13.2l4 1.4" stroke="#3b4e73" strokeWidth="1.1" strokeLinecap="round" />
    <ellipse cx="12" cy="14.6" rx="2.1" ry="5" fill={P.nuit} />
    <circle cx="12" cy="8.4" r="2.4" fill="#3b4e73" />
    <path d="M12 10.4v4" stroke={P.lave} strokeWidth="1.4" strokeLinecap="round" />
    <path d="m10.6 6.6-1.4-2.4M13.4 6.6l1.4-2.4" stroke={P.nuit} strokeWidth="1.1" strokeLinecap="round" />
  </>),
  poisson: (<>
    <path d="M3.6 12c3-4 6.6-5.4 10.2-5.4 3 0 5.4 2.2 6.6 5.4-1.2 3.2-3.6 5.4-6.6 5.4-3.6 0-7.2-1.4-10.2-5.4Z" fill={P.lagon} />
    <path d="M3.6 12 1.4 8.4v7.2L3.6 12Z" fill="#0b5f75" />
    <circle cx="16.4" cy="10.8" r="1.2" fill={P.blanc} />
    <circle cx="16.6" cy="10.8" r=".6" fill={P.nuit} />
    <path d="M11 9.6c1.2 1.6 1.2 3.2 0 4.8" stroke="#7fd4e6" strokeWidth="1.2" strokeLinecap="round" fill="none" />
  </>),
  jus: (<>
    <path d="M6.8 7h10.4l-1.5 12.2a1.6 1.6 0 0 1-1.6 1.4h-4.2a1.6 1.6 0 0 1-1.6-1.4L6.8 7Z" fill={P.orange} />
    <path d="M6.4 6h11.2v1.6H6.4z" fill={P.sable} />
    <path d="M14.6 6 17 2.4" stroke={P.lave} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M9 11.5h6" stroke="#ffd9a8" strokeWidth="1.3" strokeLinecap="round" />
  </>),
  volcan: (<>
    <path d="M2.6 20 9 8.6h6L21.4 20H2.6Z" fill={P.brun} />
    <path d="M9 8.6h6l2 3.6H7l2-3.6Z" fill="#6b4525" />
    <path d="M12 8.2V3.4M9.4 7.4 7.6 4.2M14.6 7.4l1.8-3.2" stroke={P.lave} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M10.6 9h2.8l-1.2 4.4 2.2-.4-3.4 6 1-4.4-2 .4L10.6 9Z" fill={P.jaune} />
  </>),
  coco: (<>
    <circle cx="12" cy="12.6" r="8" fill={P.brun} />
    <circle cx="12" cy="12.6" r="5.4" fill="#6b4525" />
    <circle cx="10" cy="10.4" r="1.1" fill="#3f2a16" />
    <circle cx="13.6" cy="10.2" r="1.1" fill="#3f2a16" />
    <circle cx="11.8" cy="13.6" r="1.1" fill="#3f2a16" />
    
  </>),
  voiture: (<>
    <path d="M3 15.4l1.4-4.2A2.6 2.6 0 0 1 6.9 9.4h10.2a2.6 2.6 0 0 1 2.5 1.8l1.4 4.2v2.4a1 1 0 0 1-1 1h-1.4a1 1 0 0 1-1-1v-.8H6.4v.8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.4Z" fill={P.lave} />
    <path d="M6.6 11.2h10.8l.9 2.8H5.7l.9-2.8Z" fill="#ffd9c4" />
    <circle cx="7" cy="16" r="1.3" fill={P.nuit} />
    <circle cx="17" cy="16" r="1.3" fill={P.nuit} />
  </>),
  bus: (<>
    <rect x="3.6" y="4.6" width="16.8" height="13" rx="2.6" fill={P.jaune} />
    <rect x="5.4" y="6.6" width="13.2" height="5" rx="1.2" fill="#cfe9f5" />
    <path d="M12 6.6v5" stroke={P.jaune} strokeWidth="1.2" />
    <rect x="5.4" y="13.4" width="4" height="2" rx="1" fill={P.nuit} opacity=".3" />
    <circle cx="7.4" cy="18.4" r="1.8" fill={P.nuit} />
    <circle cx="16.6" cy="18.4" r="1.8" fill={P.nuit} />
  </>),
  kaz: (<>
    <path d="M12 3 2.6 10.4h18.8L12 3Z" fill={P.lave} />
    <path d="M4.6 10.4h14.8V20H4.6z" fill={P.ivoire} stroke="#d8cfb4" strokeWidth=".8" />
    <rect x="10.2" y="14" width="3.6" height="6" rx=".6" fill={P.bleu} />
    <rect x="6.2" y="12.6" width="2.8" height="2.8" rx=".5" fill={P.lagon} />
    <rect x="15" y="12.6" width="2.8" height="2.8" rx=".5" fill={P.lagon} />
    <path d="M3.4 10.4h17.2" stroke={P.vert} strokeWidth="1.2" strokeLinecap="round" />
  </>),
  palette: (<>
    <path d="M12 3.4c5 0 9 3.4 9 7.6 0 2.4-2 3.3-3.6 3.3h-1.5c-1.2 0-2 .8-2 1.8 0 .5.2.9.4 1.3.3.4.5.8.5 1.3 0 1-.9 1.7-2.2 1.7-5 0-9.6-3.6-9.6-8.5S7 3.4 12 3.4Z" fill={P.ivoire} stroke="#d8cfb4" strokeWidth=".8" />
    <circle cx="8" cy="8.4" r="1.4" fill={P.lave} />
    <circle cx="12.4" cy="6.8" r="1.4" fill={P.jaune} />
    <circle cx="16.4" cy="9" r="1.4" fill={P.vert} />
    <circle cx="7.4" cy="13.4" r="1.4" fill={P.bleu} />
  </>),
  lampion: (<>
    <path d="M12 2.4v2M12 19.6v2" stroke={P.brun} strokeWidth="1.3" strokeLinecap="round" />
    <ellipse cx="12" cy="12" rx="7.4" ry="7.6" fill={P.lave} />
    <ellipse cx="12" cy="12" rx="2.8" ry="7.6" fill="#e05a42" />
    <path d="M6.2 4.4h11.6M6.2 19.6h11.6" stroke={P.jaune} strokeWidth="1.6" strokeLinecap="round" />
  </>),
  oiseau: (<>
    <path d="M14.6 7.4c2.4 0 4.4 1.8 4.4 4 0 2.6-2.4 5-5.6 5-2 0-3.4-.6-4.6-1.6L3 18l4.4-5.6c.4-3 3.2-5 7.2-5Z" fill={P.blanc} stroke="#c9d3dc" strokeWidth=".8" />
    <path d="M18.4 9.6 22 8.2l-3 2.6" fill={P.orange} />
    <circle cx="16.2" cy="9.4" r=".9" fill={P.nuit} />
    <path d="M9 15 3.6 21" stroke={P.blanc} strokeWidth="2.2" strokeLinecap="round" />
  </>),
  lettres: (<>
    <rect x="2.6" y="6.6" width="8.4" height="8.4" rx="1.8" fill={P.bleu} />
    <rect x="13" y="6.6" width="8.4" height="8.4" rx="1.8" fill={P.jaune} />
    <rect x="7.8" y="13.4" width="8.4" height="8.4" rx="1.8" fill={P.vert} />
    <text x="6.8" y="13.4" textAnchor="middle" fontSize="7" fontWeight="700" fill={P.blanc} fontFamily="system-ui">A</text>
    <text x="17.2" y="13.4" textAnchor="middle" fontSize="7" fontWeight="700" fill={P.nuit} fontFamily="system-ui">B</text>
    <text x="12" y="20.2" textAnchor="middle" fontSize="7" fontWeight="700" fill={P.blanc} fontFamily="system-ui">C</text>
  </>),
  tangue: (<>
    <path d="M3.4 14.8c0-1.9 1.8-3.2 4-3.2h5.2c3.6 0 6.4 1.6 6.4 4s-2.8 3.8-6.4 3.8H7.4c-2.2 0-4-1.3-4-3.2v-1.4Z" fill="#c79a6a" />
    <path d="M12.6 11.6c3.6 0 6.4 1.6 6.4 4s-2.8 3.8-6.4 3.8V11.6Z" fill={P.brun} />
    <path d="M9.6 11.2 8.6 7.6M12 11.1 12 7.2M14.4 11.3l1.2-3.6M16.6 12.1l2.2-3M7.4 11.8 5.4 9" stroke="#5e3c1f" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M3.4 15.4c-1.2.2-2.2.9-2.6 1.9 1.1.5 2 .4 2.8-.2" fill="#c79a6a" />
    <circle cx="4.4" cy="15.6" r=".85" fill={P.nuit} />
  </>),
  arcenciel: (<>
    <path d="M3 19a9 9 0 0 1 18 0" stroke={P.lave} strokeWidth="2.4" fill="none" strokeLinecap="round" />
    <path d="M5.4 19a6.6 6.6 0 0 1 13.2 0" stroke={P.jaune} strokeWidth="2.4" fill="none" strokeLinecap="round" />
    <path d="M7.8 19a4.2 4.2 0 0 1 8.4 0" stroke={P.vert} strokeWidth="2.4" fill="none" strokeLinecap="round" />
    <path d="M10.2 19a1.8 1.8 0 0 1 3.6 0" stroke={P.bleu} strokeWidth="2.4" fill="none" strokeLinecap="round" />
  </>),
  carte: (<>
    <path d="M2.8 6.2 9 3.8v14L2.8 20.2V6.2Z" fill="#cfe4c9" stroke={P.vert} strokeWidth=".8" />
    <path d="M9 3.8 15 6.2v14L9 17.8v-14Z" fill={P.ivoire} stroke={P.vert} strokeWidth=".8" />
    <path d="M15 6.2 21.2 3.8v14L15 20.2v-14Z" fill="#cfe4c9" stroke={P.vert} strokeWidth=".8" />
    <path d="M17.6 8.6c1.5 0 2.6 1.1 2.6 2.5 0 1.9-2.6 4.3-2.6 4.3s-2.6-2.4-2.6-4.3c0-1.4 1.1-2.5 2.6-2.5Z" fill={P.lave} />
    <circle cx="17.6" cy="11.1" r=".9" fill={P.blanc} />
  </>),
  gecko: (<>
    <path d="M13.6 6.4c2.6 0 4.6 1.8 4.6 4.2 0 2.6-2 4.4-4.4 4.6-1.8.2-2.6 1-2.6 2.4 0 1.6 1.4 2.4 3 2.4" stroke="#4fae55" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    <ellipse cx="9" cy="9.2" rx="4" ry="3" fill="#4fae55" />
    <circle cx="6.6" cy="8.2" r="1.1" fill={P.jaune} />
    <circle cx="6.5" cy="8.2" r=".5" fill={P.nuit} />
    <path d="M11.4 12.2 9 14.6M15.4 12.6l2.4 2M11.8 6.6 9.8 4.6M16 7.4l2.2-1.8" stroke="#3b8f44" strokeWidth="1.5" strokeLinecap="round" />
  </>),
  bulles: (<>
    <path d="M2.6 5.6h12.2a1.8 1.8 0 0 1 1.8 1.8v5a1.8 1.8 0 0 1-1.8 1.8H7.4l-3.6 2.8v-2.8h-1.2A1.8 1.8 0 0 1 .8 12.4v-5a1.8 1.8 0 0 1 1.8-1.8Z" fill={P.jaune} transform="translate(1 0)" />
    <path d="M10.4 10.6h10.8a1.8 1.8 0 0 1 1.8 1.8v4.6a1.8 1.8 0 0 1-1.8 1.8h-1v2.6l-3.4-2.6h-6.4a1.8 1.8 0 0 1-1.8-1.8v-4.6a1.8 1.8 0 0 1 1.8-1.8Z" fill={P.bleu} />
    <path d="M5.4 8.6h7M5.4 11h4.6" stroke="#8a6a00" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M12.6 13.8h7M12.6 16.2h4.6" stroke="#cfe4f5" strokeWidth="1.2" strokeLinecap="round" />
  </>),
  cle: (<>
    <circle cx="7.6" cy="8.4" r="4.6" fill="none" stroke={P.jaune} strokeWidth="2.6" />
    <circle cx="7.6" cy="8.4" r="1.5" fill={P.sable} />
    <path d="m10.8 11.6 8.4 8.4" stroke={P.jaune} strokeWidth="2.6" strokeLinecap="round" />
    <path d="m15.6 16.4 2-2M18 18.8l2-2" stroke={P.jaune} strokeWidth="2.4" strokeLinecap="round" />
  </>),
  montagne: (<>
    <path d="M1.6 20 9 7.2 13.4 14l2-3 7 9H1.6Z" fill={P.bourbon} />
    <path d="M9 7.2 5.6 13l1.8-.6 1.4 1.2 1.6-1.4 1 .8L9 7.2Z" fill={P.ivoire} />
    <circle cx="18.4" cy="5.6" r="2.6" fill={P.jaune} />
  </>),
  tambour: (<>
    <path d="M5 8.4h14l-1 9.4a2 2 0 0 1-2 1.8H8a2 2 0 0 1-2-1.8L5 8.4Z" fill={P.brun} />
    <path d="M12 8.4h7l-1 9.4a2 2 0 0 1-2 1.8h-4V8.4Z" fill="#6b4525" opacity=".45" />
    <ellipse cx="12" cy="8.2" rx="7" ry="2.8" fill={P.sable} stroke="#c0a67e" strokeWidth=".9" />
    <ellipse cx="12" cy="8.2" rx="4.4" ry="1.6" fill="#f3e6cc" />
    <path d="M6 11.2 10 16M10.4 11.4 7 16.2M13.6 11.4 17 16.2M18 11.2 14 16" stroke={P.ivoire} strokeWidth="1.1" strokeLinecap="round" />
  </>),
  horloge: (<>
    <circle cx="12" cy="12" r="8.6" fill={P.blanc} stroke={P.bleu} strokeWidth="1.8" />
    <path d="M12 7.2V12l3.2 2" stroke={P.nuit} strokeWidth="1.8" strokeLinecap="round" fill="none" />
  </>),
  grille: (<>
    <rect x="3" y="3" width="7.6" height="7.6" rx="2" fill={P.bleu} />
    <rect x="13.4" y="3" width="7.6" height="7.6" rx="2" fill={P.jaune} />
    <rect x="3" y="13.4" width="7.6" height="7.6" rx="2" fill={P.lave} />
    <rect x="13.4" y="13.4" width="7.6" height="7.6" rx="2" fill={P.vert} />
  </>),
  jouer: (<>
    <circle cx="12" cy="12" r="9" fill={P.vert} />
    <path d="M10 8.2 16 12l-6 3.8V8.2Z" fill={P.blanc} />
  </>),
  cartes: (<>
    <rect x="2.6" y="6.4" width="10" height="14" rx="2" transform="rotate(-13 7.6 13.4)" fill={P.blanc} stroke="#c9d3dc" strokeWidth="1" />
    <rect x="11" y="4.4" width="10.4" height="14.6" rx="2" transform="rotate(10 16.2 11.7)" fill={P.blanc} stroke="#c9d3dc" strokeWidth="1" />
    <path d="M16.4 8.4c1.5-1.5 3.8-.3 3.8 1.5 0 1.9-2.4 3.8-3.8 5-1.4-1.2-3.8-3.1-3.8-5 0-1.8 2.3-3 3.8-1.5Z" fill={P.lave} transform="rotate(10 16.2 11.7)" />
    <circle cx="7" cy="12.6" r="2.4" fill={P.bleu} transform="rotate(-13 7.6 13.4)" />
  </>),
  chaine: (<>
    <path d="M9.6 14.4 14.4 9.6" stroke={P.nuit} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M8.6 10.4 6.4 12.6a3.4 3.4 0 0 0 4.8 4.8l2.2-2.2" stroke={P.jaune} strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <path d="M15.4 13.6l2.2-2.2a3.4 3.4 0 0 0-4.8-4.8l-2.2 2.2" stroke={P.lagon} strokeWidth="2.4" strokeLinecap="round" fill="none" />
  </>),
  coche: (<>
    <circle cx="12" cy="12" r="9" fill={P.vert} />
    <path d="m7.6 12.4 3 3 5.8-6.4" stroke={P.blanc} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </>),
  feuille: (<>
    <path d="M20.4 3.6c0 9.4-4.4 14-10 14-2 0-3.4-.6-4.4-1.4C7.6 9 12.6 5.4 20.4 3.6Z" fill="#4fae55" />
    <path d="M18.4 5.6C12.6 8 8.2 11.8 4.6 20.4" stroke={P.bourbon} strokeWidth="1.5" strokeLinecap="round" fill="none" />
    <path d="M13.2 8.6c-.4 1.8-.6 3.2-.4 4.8M9.4 12.4c-.2 1.8-.2 3 .2 4.4" stroke={P.bourbon} strokeWidth="1.1" strokeLinecap="round" fill="none" opacity=".7" />
  </>),
  sacados: (<>
    <path d="M9.4 6.4a2.6 2.6 0 0 1 5.2 0" stroke={P.nuit} strokeWidth="1.5" fill="none" strokeLinecap="round" />
    <rect x="2.6" y="8.6" width="2.6" height="9.4" rx="1.3" fill="#15527f" />
    <rect x="18.8" y="8.6" width="2.6" height="9.4" rx="1.3" fill="#15527f" />
    <rect x="4.6" y="6.8" width="14.8" height="14" rx="4" fill={P.bleu} />
    <path d="M4.6 10.8a4 4 0 0 1 4-4h6.8a4 4 0 0 1 4 4v2.6a1.4 1.4 0 0 1-1.4 1.4H6a1.4 1.4 0 0 1-1.4-1.4v-2.6Z" fill="#4ea3e0" />
    <rect x="10.6" y="12.6" width="2.8" height="3" rx=".8" fill={P.jaune} />
    <rect x="7.6" y="16.4" width="8.8" height="3.6" rx="1.4" fill="#cfe4f5" />
    <path d="M9.4 18.2h5.2" stroke="#15527f" strokeWidth="1.1" strokeLinecap="round" />
  </>),
  // Coloriage : seau de peinture qui verse une goutte
  seau: (<>
    <path d="M4 9.5h12l-1.4 10.2a1.6 1.6 0 0 1-1.6 1.3H7a1.6 1.6 0 0 1-1.6-1.3L4 9.5Z" fill={P.bleu} />
    <ellipse cx="10" cy="9.5" rx="6" ry="2" fill="#4ea3e0" />
    <ellipse cx="10" cy="9.5" rx="4.4" ry="1.2" fill={P.lave} />
    <path d="M5 9.4C5 5 15 5 15 9.4" stroke={P.nuit} strokeWidth="1.3" fill="none" strokeLinecap="round" />
    <path d="M16 9.6c2.4.2 3.4 1.6 3.4 3.4 0 1.6-.9 3.6-.9 3.6s-.9-2-.9-3.2c0-1-.6-1.8-1.6-2.1" fill={P.lave} />
    <circle cx="18.5" cy="18.8" r="1.4" fill={P.lave} />
  </>),
  // Coloriage : pinceau
  pinceau: (<>
    <path d="M19.6 2.8a1.6 1.6 0 0 1 2.2 2.3l-8.6 9-2.2-2.2 8.6-9.1Z" fill={P.brun} />
    <path d="M10.4 12.4l2.2 2.2-1.1 1.1-2.2-2.2 1.1-1.1Z" fill="#b8bcc4" />
    <path d="M9.1 13.7l2.2 2.2c-.6 2.8-2.6 5-6.9 5.4-.6 0-.9-.6-.5-1 1.5-1.4.8-3.2 2-4.9.8-1.1 2-1.6 3.2-1.7Z" fill={P.lave} />
  </>),
  // Coloriage : gomme
  gomme: (<>
    <path d="M13.6 3.6a2 2 0 0 1 2.8 0l4 4a2 2 0 0 1 0 2.8l-8.8 8.8H6.8l-3.4-3.4a2 2 0 0 1 0-2.8L13.6 3.6Z" fill="#ff8fb1" />
    <path d="M8.4 8.8l6.8 6.8-4 4H6.8l-3.4-3.4a2 2 0 0 1 0-2.8l5-4.6Z" fill="#cfe4f5" />
    <path d="M6.8 19.6h13" stroke={P.nuit} strokeWidth="1.4" strokeLinecap="round" />
  </>),
  // Annuler : flèche qui revient
  annuler: (<>
    <path d="M8 6 3.5 10.5 8 15" stroke={P.bleu} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4 10.5h10a6 6 0 0 1 0 12H9" stroke={P.bleu} strokeWidth="2.4" fill="none" strokeLinecap="round" transform="translate(0 -3)" />
  </>),
  // Enregistrer / télécharger : flèche vers le bas dans un plateau
  telecharger: (<>
    <path d="M12 3v11" stroke={P.vert} strokeWidth="2.4" strokeLinecap="round" />
    <path d="M7.5 10 12 14.5 16.5 10" stroke={P.vert} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4 15.5v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" stroke={P.nuit} strokeWidth="2" fill="none" strokeLinecap="round" />
  </>),
};

export type NomIco = keyof typeof D;

export default function Ico({ n, t = 24, className }: { n: string; t?: number; className?: string }) {
  const d = D[n];
  if (!d) return null;
  return (
    <svg className={className} width={t} height={t} viewBox="0 0 24 24" aria-hidden focusable="false" style={{ flex: "none", display: "inline-block", verticalAlign: "-0.18em" }}>
      {d}
    </svg>
  );
}
