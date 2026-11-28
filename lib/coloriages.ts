// Dessins à colorier. Deux sortes :
//  - dessins « tracés » : des <path> SVG (zones + traits), les premiers dessins faits à la main ;
//  - dessins « image » : un PNG de traits noirs sur fond blanc (public/coloriages/*.png), créé avec ChatGPT,
//    que l'atelier remplit au seau (remplissage par zone fermée).
// Dans les deux cas l'atelier travaille sur une image : les dessins tracés sont convertis en SVG à la volée.
export type Dessin = {
  id: string; titre: string; emoji: string;
  /** Dessin image : chemin du PNG (traits noirs, fond blanc, zones fermées). */
  image?: string;
  /** Petit mot pour les parents : ce que représente le dessin. */
  legende?: string;
  // Dessin tracé
  vb?: string; zones?: string[]; traits?: string[];
};

/** Adresse de l'image à charger dans l'atelier (PNG, ou SVG construit depuis les tracés). */
export function sourceDessin(d: Dessin): string {
  if (d.image) return d.image;
  const [, , w, h] = (d.vb || "0 0 400 300").split(/\s+/).map(Number);
  const zones = (d.zones || []).map((z) => `<path d="${z}" fill="#fff" stroke="#2b2b2b" stroke-width="4" stroke-linejoin="round" fill-rule="evenodd"/>`).join("");
  const traits = (d.traits || []).map((t) => `<path d="${t}" fill="none" stroke="#2b2b2b" stroke-width="4" stroke-linecap="round"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${d.vb}" width="${w * 3}" height="${h * 3}"><rect width="100%" height="100%" fill="#fff"/>${zones}${traits}</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

export const DESSINS: Dessin[] = [
  {
    id: "kaz", titre: "La kaz créole", emoji: "🏠", vb: "0 0 400 320",
    zones: [
      "M0 250 H400 V320 H0Z",                       // sol
      "M60 60 L200 10 L340 60 L320 110 H80Z",       // toit
      "M80 110 H320 V250 H80Z",                     // façade
      "M110 140 H160 V200 H110Z",                   // fenêtre gauche
      "M240 140 H290 V200 H240Z",                   // fenêtre droite
      "M180 160 H220 V250 H180Z",                   // porte
      "M60 230 H340 V250 H60Z",                     // varangue
      "M20 250 Q30 170 50 250Z",                    // plante
      "M350 250 C340 200 390 200 380 250Z",         // buisson
    ],
    traits: ["M80 110 Q90 122 100 110 Q110 122 120 110 Q130 122 140 110 Q150 122 160 110 Q170 122 180 110 Q190 122 200 110 Q210 122 220 110 Q230 122 240 110 Q250 122 260 110 Q270 122 280 110 Q290 122 300 110 Q310 122 320 110", "M135 140 V200 M110 170 H160 M265 140 V200 M240 170 H290"],
  },
  {
    id: "hibiscus", titre: "La fleur d'hibiscus", emoji: "🌺", vb: "0 0 300 300",
    zones: [
      "M150 150 C120 60 180 40 170 120Z",
      "M150 150 C230 90 260 160 180 170Z",
      "M150 150 C210 230 140 260 140 180Z",
      "M150 150 C80 230 40 160 120 160Z",
      "M150 150 C60 120 90 60 135 125Z",
      "M150 150 C145 165 155 175 150 150Z M140 150 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0",
      "M150 160 L160 290 L170 290 L158 160Z",
      "M162 230 C200 210 230 230 200 250 C185 255 170 245 162 230Z",
    ],
  },
  {
    id: "tortue", titre: "La tortue verte", emoji: "🐢", vb: "0 0 340 260",
    zones: [
      "M0 0 H340 V260 H0Z",
      "M90 130 C90 60 250 60 250 130 C250 180 90 180 90 130Z",
      "M250 120 C280 100 310 120 300 140 C290 160 260 150 250 140Z",
      "M110 90 C80 50 50 60 60 80 C70 95 95 100 110 100Z",
      "M110 170 C80 210 50 200 60 180 C70 165 95 160 110 160Z",
      "M220 95 C240 60 265 70 258 88Z",
      "M220 165 C240 200 265 190 258 172Z",
      "M150 95 L190 95 L205 130 L190 165 L150 165 L135 130Z",
    ],
  },
  {
    id: "volcan", titre: "Le volcan", emoji: "🌋", vb: "0 0 360 280",
    zones: [
      "M0 0 H360 V280 H0Z",
      "M20 280 L150 90 H210 L340 280Z",
      "M150 90 C160 60 200 60 210 90Z",
      "M172 92 C168 140 190 170 175 230 C200 200 205 150 190 92Z",
      "M120 40 C130 15 165 20 160 45 C175 40 185 60 165 65 H120 C105 62 108 42 120 40Z",
      "M0 250 H360 V280 H0Z",
      "M290 40 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0",
    ],
  },
  {
    id: "pailleenqueue", titre: "Le paille-en-queue", emoji: "🕊️", vb: "0 0 360 260",
    zones: [
      "M0 0 H360 V260 H0Z",
      "M120 130 C150 100 220 100 240 125 C220 150 150 155 120 130Z",
      "M240 125 C255 112 275 115 278 128 C270 138 252 138 240 125Z",
      "M278 128 L300 125 L280 133Z",
      "M160 115 C140 60 110 40 90 50 C120 80 140 105 150 120Z",
      "M180 140 C180 190 160 220 140 225 C160 190 165 165 170 140Z",
      "M120 130 C80 150 40 200 20 240 L30 242 C55 205 90 160 125 136Z",
      "M118 132 C90 160 70 210 62 250 L72 250 C82 212 100 168 124 138Z",
    ],
  },
];

// Palette de l'atelier : couleurs vives, quelques tons de peau et de terre, blanc pour corriger.
export const PALETTE = [
  "#e63946", "#f77f00", "#ffb703", "#fff35c", "#8ac926", "#2a9d5c", "#0a9396", "#4cc9f0", "#1e5aa8",
  "#7b2cbf", "#ff6fa5", "#f4a58a", "#c68642", "#8d5524", "#6b4226", "#9e9e9e", "#2b2b2b", "#ffffff",
];
