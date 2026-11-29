// Dessins à colorier. Deux sortes :
//  - dessins « tracés » : des <path> SVG (zones + traits), les premiers dessins faits à la main ;
//  - dessins « image » : un PNG de traits noirs sur fond blanc (public/coloriages/*.png), créé avec ChatGPT,
//    que l'atelier remplit au seau (remplissage par zone fermée).
// Dans les deux cas l'atelier travaille sur une image : les dessins tracés sont convertis en SVG à la volée.
export type Niveau = "petits" | "grands";
export type Dessin = {
  id: string; titre: string; emoji: string;
  /** « petits » : peu de zones, faciles à remplir au doigt. « grands » : dessin fouillé, beaucoup de petites zones. */
  niveau?: Niveau;
  /** Petite image légère pour la galerie (le dessin complet n'est chargé que dans l'atelier). */
  vignette?: string;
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
  { id: "paille-en-queue", titre: "Le paille-en-queue", emoji: "🕊️", niveau: "petits",
    image: "/coloriages/paille-en-queue.png", vignette: "/coloriages/vignettes/paille-en-queue.webp",
    legende: "L'oiseau aux deux longues plumes blanches, celui du logo Kwélafé." },
  { id: "tortue", titre: "La tortue marine", emoji: "🐢", niveau: "petits",
    image: "/coloriages/tortue.png", vignette: "/coloriages/vignettes/tortue.webp",
    legende: "Une tortue verte qui nage au-dessus des coraux du lagon." },
  { id: "baleine", titre: "La baleine à bosse", emoji: "🐋", niveau: "petits",
    image: "/coloriages/baleine.png", vignette: "/coloriages/vignettes/baleine.webp",
    legende: "Elle saute hors de l'eau. On les voit passer de juin à octobre." },
  { id: "margouillat", titre: "Le margouillat", emoji: "🦎", niveau: "petits",
    image: "/coloriages/margouillat.png", vignette: "/coloriages/vignettes/margouillat.webp",
    legende: "Le petit lézard de la kaz, celui qui court sur les murs le soir." },
  { id: "vanille", titre: "La vanille", emoji: "🌼", niveau: "petits",
    image: "/coloriages/vanille.png", vignette: "/coloriages/vignettes/vanille.webp",
    legende: "La fleur, les gousses et une abeille. Il faut marier la fleur à la main." },
  { id: "letchi", titre: "Les letchis", emoji: "🍒", niveau: "grands",
    image: "/coloriages/letchi.png", vignette: "/coloriages/vignettes/letchi.webp",
    legende: "La grappe de letchis, le fruit de Noël à La Réunion." },
  { id: "volcan", titre: "Le Piton de la Fournaise", emoji: "🌋", niveau: "grands",
    image: "/coloriages/volcan.png", vignette: "/coloriages/vignettes/volcan.webp",
    legende: "Le volcan et ses coulées qui descendent jusqu'à la mer." },
  { id: "marche-forain", titre: "Le marché forain", emoji: "🍍", niveau: "grands",
    image: "/coloriages/marche-forain.png", vignette: "/coloriages/vignettes/marche-forain.webp",
    legende: "L'étal du marché : ananas, mangues, bananes et le panier en vacoa." },
  { id: "kaz-creole", titre: "La kaz créole", emoji: "🏠", niveau: "grands",
    image: "/coloriages/kaz-creole.png", vignette: "/coloriages/vignettes/kaz-creole.webp",
    legende: "La varangue, les lambrequins et les barreaux : la maison créole." },
  { id: "case-mafate", titre: "La case à Mafate", emoji: "⛰️", niveau: "grands",
    image: "/coloriages/case-mafate.png", vignette: "/coloriages/vignettes/case-mafate.webp",
    legende: "Une petite case dans le cirque, avec le sentier et les remparts." },
  { id: "cameleon", titre: "Le caméléon", emoji: "🐲", niveau: "grands",
    image: "/coloriages/cameleon.png", vignette: "/coloriages/vignettes/cameleon.webp",
    legende: "L'endormi, perché sur sa branche, la queue enroulée." },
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
];

// Palette de l'atelier : couleurs vives, quelques tons de peau et de terre, blanc pour corriger.
export const PALETTE = [
  "#e63946", "#f77f00", "#ffb703", "#fff35c", "#8ac926", "#2a9d5c", "#0a9396", "#4cc9f0", "#1e5aa8",
  "#7b2cbf", "#ff6fa5", "#f4a58a", "#c68642", "#8d5524", "#6b4226", "#9e9e9e", "#2b2b2b", "#ffffff",
];
