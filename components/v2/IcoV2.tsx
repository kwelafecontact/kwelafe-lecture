// Pictogrammes de la nouvelle direction : au trait, une seule épaisseur, jamais d'emoji.
// Dessinés pour Kwélafé, ils prennent la couleur du texte autour d'eux.

const D: Record<string, React.ReactNode> = {
  lire: <path d="M3.5 5.5c3-.9 5.7-.5 8.5 1.4 2.8-1.9 5.5-2.3 8.5-1.4v12.8c-3-.8-5.7-.4-8.5 1.4-2.8-1.8-5.5-2.2-8.5-1.4Zm8.5 1.4v12.8" />,
  manette: <path d="M7.5 8.5h9a4.5 4.5 0 0 1 4.4 5.4l-.6 2.6a2.4 2.4 0 0 1-4 1.2L14.7 16H9.3l-1.6 1.7a2.4 2.4 0 0 1-4-1.2l-.6-2.6a4.5 4.5 0 0 1 4.4-5.4ZM8.2 11v3.2M6.6 12.6h3.2m5.8-1h.01m2 1.8h.01" />,
  pousse: <path d="M12 21v-8m0 0c0-4-2.6-6.6-7-6.6 0 4 2.6 6.6 7 6.6Zm0-1.5c0-3.6 2.3-6 6.5-6 0 3.6-2.3 6-6.5 6Z" />,
  visage: <><circle cx="12" cy="12" r="8.6" /><path d="M8.6 14.2c.9 1.3 2 1.9 3.4 1.9s2.5-.6 3.4-1.9M9 9.8h.01M15 9.8h.01" /></>,
  creole: <path d="M4 5.5h16v10H12l-4.5 3.5v-3.5H4zM8 9.5h8M8 12.3h5" />,
  ile: <path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21zM12 12.5a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z" />,
  volcan: <path d="M3 19.5 9.5 9h5L21 19.5H3ZM10.2 8.4c.3-1.6 1-2.6 1.8-3.4M13.8 8.4c.2-1.2.9-2.1 1.7-2.8" />,
  retour: <path d="M15 5 8 12l7 7" />,
  fleche: <path d="m9 5 7 7-7 7" />,
  maison: <path d="M3 11.2 12 4l9 7.2M5.6 9.8V20h12.8V9.8" />,
  livre: <path d="M12 6.6C9.8 5.1 7.4 4.7 4.5 5.2v13c2.9-.5 5.3-.1 7.5 1.4 2.2-1.5 4.6-1.9 7.5-1.4v-13C16.6 4.7 14.2 5.1 12 6.6Zm0 0v13" />,
  des: <><rect x="3" y="8.6" width="11" height="11" rx="2.6" /><rect x="10.4" y="4.4" width="10.6" height="10.6" rx="2.6" /></>,
  letchi: <><path d="M12 7c-4.1 0-7.1 2.8-7.1 6.7 0 3.7 3 6.7 7.1 6.7s7.1-3 7.1-6.7C19.1 9.8 16.1 7 12 7Z" /><path d="M12 7c.5-2.2 2-3.7 4.1-4.1M12 6.6C9.4 3.1 6.8 3.3 5.2 4.3c.4 2.3 2.7 3.4 6.8 2.3Z" /><path d="M7.5 11.6h.1m3.1-1.6h.1m3.2 1.8h.1m2.5 2.1h.1m-7.7.7h.1m3 2.4h.1" /></>,
  montagnes: <path d="M2.5 18.5 9 9l3.8 5.2L15.4 11l6.1 7.5H2.5Z" />,
  oiseau: <path d="M3.5 13.5c4.2 0 6.4-2 8.3-4.3 1.6 2.7 3.8 3.8 7.4 3.8-2.1 3.2-5.3 4.8-8.9 4.8M12.4 17.8 20.5 21" />,
  cadenas: <><rect x="4.5" y="10.5" width="15" height="9.5" rx="2.6" /><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" /></>,
  coeur: <path d="M12 20s-7.2-4.4-7.2-9.3A4 4 0 0 1 12 8.2a4 4 0 0 1 7.2 2.5C19.2 15.6 12 20 12 20Z" />,
  casque: <path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14a2.5 2.5 0 0 0 2.5 2.5H7V14H4Zm16 0a2.5 2.5 0 0 1-2.5 2.5H17V14h3Z" />,
  micro: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></>,
  associer: <><path d="M10.5 4.5h-6v6h6v-6Zm9 9h-6v6h6v-6Zm-9 0h-6v6h6v-6Z" /><path d="M13.5 7.5h6" /></>,
  son: <><path d="M11 5 6.5 9H3v6h3.5L11 19V5Z" /><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.3 6.6a8 8 0 0 1 0 10.8" /></>,
  horloge: <><circle cx="12" cy="12" r="8.4" /><path d="M12 7.3V12l3.2 2.1" /></>,
  personnes: <><circle cx="9" cy="8" r="3.2" /><path d="M3.2 19c.4-3 2.9-4.6 5.8-4.6s5.4 1.6 5.8 4.6M16 6.2a3.1 3.1 0 0 1 0 5.9M17.6 14.8c2 .6 3.3 2.1 3.6 4.2" /></>,
  barres: <path d="M4.5 19v-5M10.5 19V9.5M16.5 19V5.5" />,
  jouer: <><path d="M8.5 7.5v9l7.5-4.5-7.5-4.5Z" /><circle cx="12" cy="12" r="9" /></>,
  medaille: <><circle cx="12" cy="9.6" r="5.4" /><path d="M8.6 14.6 7 21l5-2.4L17 21l-1.6-6.4" /></>,
  crayon: <path d="M4 20h4L19.3 8.7a2.3 2.3 0 0 0-3.2-3.2L4.8 16.8 4 20Z" />,
  palette: <><path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.4 0 2-1 2-1.8s-.8-1.4-.8-2.2.7-1.5 1.6-1.5h1.8A4.4 4.4 0 0 0 21 10.6C21 6.6 16.9 3.5 12 3.5Z" /><circle cx="7.6" cy="11.4" r="1.1" /><circle cx="11" cy="7.8" r="1.1" /><circle cx="15.6" cy="8.6" r="1.1" /></>,
  etoile: <path d="m12 4 2.5 5 5.5.8-4 3.9.9 5.5L12 16.6 7.1 19.2l.9-5.5-4-3.9L9.5 9 12 4Z" />,
  marque: <path d="M7 4h10v16l-5-3.6L7 20V4Z" />,
  reglages: <><circle cx="12" cy="12" r="3.1" /><path d="M12 3.2v2.4M12 18.4v2.4M3.2 12h2.4M18.4 12h2.4M5.8 5.8l1.7 1.7M16.5 16.5l1.7 1.7M18.2 5.8l-1.7 1.7M7.5 16.5l-1.7 1.7" /></>,
  recherche: <><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.4 15.4 4.3 4.3" /></>,
};

export default function IcoV2({ n, t = 22, c }: { n: string; t?: number; c?: string }) {
  const d = D[n];
  if (!d) return null;
  return (
    <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke={c || "currentColor"}
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
  );
}
