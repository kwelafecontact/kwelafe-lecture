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
