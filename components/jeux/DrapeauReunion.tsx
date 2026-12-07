/** Lo Mahavéli, drapeau de La Réunion (usage local non officiel) : posé au-dessus du titre du menu de chaque jeu.
 *  Dessin fidèle à l'image fournie (3:2, ciel bleu, rayons jaunes, triangle rouge), décoratif : aucun toucher, aucune image à charger.
 *  Même dessin que KwFX_DRAPEAU (public/jeux-3d/commun/kwelafe-fx-drapeau.js). */
export default function DrapeauReunion({ largeur = 56 }: { largeur?: number }) {
  const hauteur = Math.round((largeur * 2) / 3);
  return (
    <div
      data-kw-drapeau="reunion"
      role="img"
      aria-label="Lo Mahavéli, drapeau de La Réunion"
      style={{ display: "block", flex: "none", alignSelf: "center", boxSizing: "border-box", width: largeur, height: hauteur, margin: "0 auto 10px", borderRadius: 5, overflow: "hidden", pointerEvents: "none", userSelect: "none", boxShadow: "0 1px 5px rgba(0,0,0,.4), 0 0 0 1.5px rgba(255,255,255,.85)", position: "relative", zIndex: 1 }}
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 1024" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" style={{ display: "block" }}>
        <polygon fill="#0014b8" points="0,0 1536,0 1536,1024 0,1024" />
        <polygon fill="#ffe100" points="704,0 832,0 767,516" />
        <polygon fill="#ffe100" points="96,0 0,0 0,74 767,516" />
        <polygon fill="#ffe100" points="1440,0 1536,0 1536,74 767,516" />
        <polygon fill="#ffe100" points="0,431 0,561 767,516" />
        <polygon fill="#ffe100" points="1536,431 1536,561 767,516" />
        <polygon fill="#f80000" points="0,990 767,516 1536,990 1536,1024 0,1024" />
      </svg>
    </div>
  );
}
