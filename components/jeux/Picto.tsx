// Pictogrammes des jeux Kwélafé : dessinés pour le site (trait arrondi, 24 x 24, couleur du texte).
// Ils remplacent les emojis du système dans l'interface permanente : même style partout, même rendu sur iPhone, Android et ordinateur.
import type { ReactNode } from "react";

export type NomPicto =
  | "retour" | "pause" | "lecture" | "son" | "sonCoupe" | "etoile" | "verrou" | "coche" | "cible" | "panier"
  | "livre" | "reglages" | "vibration" | "vague" | "flamme" | "rejouer" | "mouvement";

const DESSINS: Record<NomPicto, ReactNode> = {
  retour: <path d="M19 12H6.5M11.5 6.5 6 12l5.5 5.5" />,
  pause: <><rect x="6.5" y="5" width="3.6" height="14" rx="1.4" fill="currentColor" stroke="none" /><rect x="13.9" y="5" width="3.6" height="14" rx="1.4" fill="currentColor" stroke="none" /></>,
  lecture: <path d="M8 5.2v13.6a.9.9 0 0 0 1.4.8l10.2-6.8a.9.9 0 0 0 0-1.5L9.4 4.4A.9.9 0 0 0 8 5.200Z" fill="currentColor" stroke="none" />,
  son: <><path d="M4 9.5v5h3.6l4.6 3.8V5.700L7.600 9.500H4Z" fill="currentColor" /><path d="M15.600 9.200a4 4 0 0 1 0 5.600M18.200 6.800a7.500 7.500 0 0 1 0 10.400" /></>,
  sonCoupe: <><path d="M4 9.500v5h3.600l4.600 3.800V5.700L7.600 9.500H4Z" fill="currentColor" /><path d="m16 9.500 5 5m0-5-5 5" /></>,
  etoile: <path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.800L12 16.800l-5.200 2.800 1-5.800-4.300-4.100 5.900-.8Z" fill="currentColor" />,
  verrou: <><rect x="5.500" y="10.500" width="13" height="9.500" rx="2.600" fill="currentColor" /><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500" /></>,
  coche: <path d="m5 12.800 4.200 4.200L19 7.200" />,
  cible: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="1" fill="currentColor" /></>,
  panier: <><path d="M3.500 9.500h17l-1.700 9a2 2 0 0 1-2 1.600H7.200a2 2 0 0 1-2-1.600Z" /><path d="m8 9.500 3-5m5 5-3-5" /></>,
  livre: <><path d="M12 6.500C10.300 5.200 8 4.800 4.500 5v13c3.500-.2 5.800.2 7.500 1.500 1.700-1.300 4-1.700 7.500-1.500V5c-3.500-.2-5.800.2-7.500 1.500Z" /><path d="M12 6.500v13" /></>,
  reglages: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9M4 12h5M13 12h7" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /><circle cx="11" cy="12" r="2" /></>,
  vibration: <><rect x="8.500" y="4" width="7" height="16" rx="1.800" /><path d="M4.800 9v6M19.200 9v6M2.500 10.800v2.400M21.500 10.800v2.400" /></>,
  vague: <path d="M3 9.500c2.300-2 4.500-2 6 0s3.700 2 6 0 3.500-1.500 6 0M3 15c2.300-2 4.500-2 6 0s3.700 2 6 0 3.500-1.500 6 0" />,
  flamme: <path d="M12 3.500c.8 3-1.600 4.200-1.600 6.600 0 .900.400 1.700 1.100 2.200-.100-1.400.700-2.300 1.500-3 1.700 1.700 3.600 3.300 3.600 6a5.100 5.100 0 0 1-10.200 0c0-2.300 1.100-3.700 2.200-5C9.700 8.400 11.700 6.800 12 3.500Z" fill="currentColor" />,
  rejouer: <><path d="M5 12a7 7 0 1 0 2.400-5.300" /><path d="M4.500 4.500v4h4" /></>,
  mouvement: <><path d="M4 12h5l2-5 3 10 2-5h4" /></>,
};

/** Pictogramme décoratif (le bouton qui le contient porte le libellé accessible). `plein` : formes pleines, sinon trait. */
export default function Picto({ nom, taille = 24, className }: { nom: NomPicto; taille?: number; className?: string }) {
  return (
    <svg className={`kw-picto${className ? " " + className : ""}`} width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {DESSINS[nom]}
    </svg>
  );
}
