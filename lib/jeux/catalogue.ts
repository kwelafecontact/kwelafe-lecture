// Catalogue des jeux du site : informations légères (aucun code de jeu chargé ici).
import type { DefJeu } from "./commun/moteur2d";

export type FicheJeu = {
  id: string;
  titre: string;
  accroche: string;
  vignette: string;          // id d'une image de fruit
  image?: string;            // chemin d'une autre image de vignette
  emoji?: string;            // ou un pictogramme
  fond: string;              // dégradé de la carte
  serie: "fruits" | "reunion" | "memoire";
  troisD?: boolean;          // jeu 3D avec sa propre page (Koup Koup)
};

export const CATALOGUE: FicheJeu[] = [
  { id: "fusion-pei", titre: "Fusion péi", accroche: "Fusionne les fruits, du goyavier au ti jacque géant.", vignette: "pasteque", image: "/jeux/captures/fusion-pei.webp", fond: "linear-gradient(135deg,#8fe0ff,#2aa6c8)", serie: "fruits" },
  { id: "2048-pei", titre: "2048 péi", accroche: "Fais glisser et grandir les fruits.", vignette: "papaye", image: "/jeux/captures/2048-pei.webp", fond: "linear-gradient(135deg,#ffb08a,#b04a6a)", serie: "fruits" },
  { id: "marche-des-jus", titre: "Le marché des jus", accroche: "Prépare les jus que les clients commandent.", vignette: "ananas-coupe", image: "/jeux/marche-des-jus/fruits/mangue.webp", fond: "linear-gradient(135deg,#ffcf8a,#e9845a)", serie: "fruits" },
  { id: "bazar-krush", titre: "Bazar Krush", accroche: "Aligne trois fruits identiques, enchaîne les cascades.", vignette: "letchi", image: "/jeux/captures/bazar-krush.webp", fond: "linear-gradient(135deg,#bff0a8,#3f8a3a)", serie: "fruits" },
  { id: "memory-pei", titre: "Memory péi", accroche: "Retrouve les paires de fruits et légumes.", vignette: "carambole", fond: "linear-gradient(135deg,#ff9ab0,#d94a6a)", serie: "fruits" },
  { id: "kel-fri-sa", titre: "Kel fri sa ?", accroche: "Devine le fruit qui se dévoile peu à peu.", vignette: "grenadine-coupe", image: "/jeux/captures/kel-fri-sa.webp", fond: "linear-gradient(135deg,#c9a8ff,#6a4ab0)", serie: "fruits" },
  { id: "trie-le-bazar", titre: "Trie le bazar", accroche: "Range fruits, légumes et épices dans le bon panier.", vignette: "chouchou", image: "/jeux/captures/trie-le-bazar.webp", fond: "linear-gradient(135deg,#a8e6e0,#2c8a7a)", serie: "fruits" },
  { id: "rekolt-la", titre: "Rékolt la !", accroche: "Ramasse les bons fruits, évite les guêpes.", vignette: "goyavier", fond: "linear-gradient(135deg,#d8f0a0,#6aa83a)", serie: "fruits" },
  { id: "let-melanze", titre: "Lèt mélanzé", accroche: "Remets les lettres dans l'ordre.", vignette: "bibasse", image: "/jeux/captures/let-melanze.webp", fond: "linear-gradient(135deg,#ffe08a,#e0a020)", serie: "fruits" },
  { id: "marchand-du-bazar", titre: "Marchand du bazar", accroche: "Sers les clients vite pour gagner des pièces.", vignette: "mandarine", image: "/jeux/captures/marchand-du-bazar.webp", fond: "linear-gradient(135deg,#ff9a8a,#7a3a8a)", serie: "fruits" },
  { id: "kosa-in-shoz", titre: "Kosa in shoz ?", accroche: "Les sirandanes de La Réunion, contre la montre.", vignette: "", image: "/jeux/captures/kosa-in-shoz.webp", emoji: "❓", fond: "linear-gradient(135deg,#c9a8ff,#7a2e8f)", serie: "reunion" },
  { id: "zarlor", titre: "Zarlor, le mot caché", accroche: "Devine le mot créole en 6 essais.", vignette: "", image: "/jeux/captures/zarlor.webp", emoji: "🔤", fond: "linear-gradient(135deg,#8fe0ff,#1e6e86)", serie: "reunion" },
  { id: "oussa-i-le", titre: "Oussa i lé ?", accroche: "Retrouve les lieux de l'île, en chaud ou froid.", vignette: "", emoji: "🗺️", fond: "linear-gradient(135deg,#ffb08a,#d9442b)", serie: "reunion" },
  { id: "memory-lontan", titre: "Memory lontan", accroche: "Les paires d'objets d'autrefois.", vignette: "", image: "/jeux/lontan/obj-lanp.webp", fond: "linear-gradient(135deg,#e8c89a,#8a4b1f)", serie: "reunion" },
  { id: "ramasse-les-letchis", titre: "Kas letchi", accroche: "Attrape les letchis, évite les guêpes.", vignette: "", image: "/jeux/captures/ramasse-les-letchis.webp", fond: "linear-gradient(135deg,#bff0a8,#c8202f)", serie: "reunion" },
  { id: "cari-parfait", titre: "Le cari parfait", accroche: "Cuisine sans que ça attache.", vignette: "", image: "/jeux/lontan/obj-marmit.webp", fond: "linear-gradient(135deg,#ffcf8a,#b5482a)", serie: "reunion" },
  { id: "gardiens-de-l-ile", titre: "Les Gardiens de l'île", accroche: "Reconnais les animaux de La Réunion.", vignette: "", image: "/jeux/captures/gardiens-de-l-ile.webp", emoji: "🦎", fond: "linear-gradient(135deg,#bff0a8,#2e7d4f)", serie: "reunion" },
  { id: "expressions-a-recoller", titre: "Expressions à recoller", accroche: "Relie les expressions créoles à leur sens.", vignette: "", image: "/jeux/captures/expressions-a-recoller.webp", emoji: "💬", fond: "linear-gradient(135deg,#ff9ab0,#d9442b)", serie: "reunion" },
  { id: "case-bleue", titre: "L'énigme de la Case Bleue", accroche: "Escape game dans la kaz de Gramoun Zélie.", vignette: "", image: "/jeux/captures/case-bleue.webp", emoji: "🔑", fond: "linear-gradient(135deg,#7ab0f0,#1b2a4a)", serie: "reunion" },
  { id: "traces-des-libres", titre: "Sur les traces des libres", accroche: "La frise de la liberté et les lieux du marronnage.", vignette: "", image: "/jeux/captures/traces-des-libres.webp", emoji: "⛰️", fond: "linear-gradient(135deg,#f4c27a,#7a3a1a)", serie: "memoire" },
  { id: "kabar-marmay", titre: "Kabar Marmay", accroche: "Ose parler : défis en créole et en français.", vignette: "", image: "/jeux/captures/kabar-marmay.webp", emoji: "🥁", fond: "linear-gradient(135deg,#ffb36a,#a8321d)", serie: "memoire" },
  { id: "nout-leritaz", titre: "Nout Léritaz", accroche: "Un carnet par souvenir : un gramoun raconte, tu écris.", vignette: "", image: "/jeux/lontan/obj-lanp.webp", fond: "linear-gradient(135deg,#bfe8d8,#2e7d4f)", serie: "memoire" },
  { id: "puzzle-pei", titre: "Puzzle péi", accroche: "Reconstitue les tableaux de l'île, de 12 à 35 pièces.", vignette: "", image: "/jeux/fonds/marche-des-jus.webp", fond: "linear-gradient(135deg,#9fe0f0,#2a7fa8)", serie: "reunion" },
  { id: "tap-tap-moustik", titre: "Tap tap moustik", accroche: "Écrase les moustiques tigres et vide l'eau des gîtes.", vignette: "", image: "/jeux/captures/tap-tap-moustik.webp", emoji: "🦟", fond: "linear-gradient(135deg,#8fd3ee,#5ea348)", serie: "reunion" },
  { id: "coulee-de-lave", titre: "Volkan la pété", accroche: "Guide la lave du volcan jusqu'à la mer.", vignette: "", image: "/jeux/captures/coulee-de-lave.webp", emoji: "🌋", fond: "linear-gradient(135deg,#ff9a5a,#5a2a1c)", serie: "reunion" },
  { id: "maido-run", titre: "Tour de l'île", accroche: "Cours le tour de La Réunion, commune après commune, dans un sens et depuis un départ différents à chaque partie.", vignette: "", image: "/jeux/captures/maido-run.webp", emoji: "🏝️", fond: "linear-gradient(135deg,#bfe3ee,#4f8a3c)", serie: "reunion" },
  { id: "paille-en-queue-glide", titre: "Paille-en-queue Glide", accroche: "Plane dans les remparts et chaîne les courants d'air.", vignette: "", image: "/jeux/captures/paille-en-queue-glide.webp", emoji: "🪽", fond: "linear-gradient(135deg,#7ec8f0,#f6e2c0)", serie: "reunion" },
  { id: "fournaise-escape", titre: "Fournaise Escape", accroche: "La lave descend dans l'Enclos : guide tout le monde vers la sortie.", vignette: "", image: "/jeux/fonds/fournaise-escape.webp", emoji: "🌋", fond: "linear-gradient(135deg,#ff9a5a,#5a2a1c)", serie: "reunion" },
  { id: "canyoning-trou-de-fer", titre: "Canyoning Trou de Fer", accroche: "Descends en rappel entre les jets d'eau.", vignette: "", emoji: "💧", fond: "linear-gradient(135deg,#7ad0e8,#2e5a4a)", serie: "reunion" },
  { id: "parapente-saint-leu", titre: "Parapente Saint-Leu", accroche: "Plane de thermique en thermique et pose-toi sur la plage.", vignette: "", emoji: "🪂", fond: "linear-gradient(135deg,#5ab4ee,#f2dca0)", serie: "reunion" },
  { id: "moringue-battle", titre: "Moringue Battle", accroche: "Un combat dansé au rythme du maloya.", vignette: "", emoji: "🥁", fond: "linear-gradient(135deg,#7a2a3a,#d8742a)", serie: "reunion" },
  { id: "usine-de-canne", titre: "Usine de canne", accroche: "De la coupe au sucre et au rhum, une campagne sucrière.", vignette: "", emoji: "🍬", fond: "linear-gradient(135deg,#bfe8a0,#4f8a3c)", serie: "reunion" },
  { id: "vanille-de-bourbon", titre: "Vanille de Bourbon", accroche: "Féconde les fleurs à la main et prépare l'export.", vignette: "", emoji: "🌼", fond: "linear-gradient(135deg,#f2f0a0,#5a9a3a)", serie: "reunion" },
  { id: "potager-pei", titre: "Mon potager péi", accroche: "Désherbe, gratte, troue, sème, arrose et récolte les légumes de La Réunion.", vignette: "", image: "/jeux/captures/potager-pei.webp", emoji: "🥕", fond: "linear-gradient(135deg,#bfe8a0,#8a5a2a)", serie: "reunion" },
  { id: "apiculteur-pei", titre: "Apiculteur péi", accroche: "Pose la reine, suis les fleurs de l'île et vends ton miel : la vraie vie d'apiculteur.", vignette: "", image: "/jeux/captures/apiculteur-pei.webp", emoji: "🐝", fond: "linear-gradient(135deg,#ffe29a,#c9780f)", serie: "reunion" },
  { id: "miel-pei", titre: "Miel péi", accroche: "De la fumée au pot : prépare le miel comme un apiculteur.", vignette: "", image: "/jeux/captures/miel-pei.webp", emoji: "🍯", fond: "linear-gradient(135deg,#ffe29a,#d98a12)", serie: "reunion" },
  { id: "ecailler-poisson", titre: "Écailler le poisson", accroche: "Écaille, ébarbe, vide et rince le poisson du pêcheur.", vignette: "", emoji: "🐟", fond: "linear-gradient(135deg,#9fe0f0,#2e7a9a)", serie: "reunion" },
  { id: "jus-de-canne", titre: "Jus de canne", accroche: "Épluche, coupe et presse la canne pour le jus frais.", vignette: "", emoji: "🥤", fond: "linear-gradient(135deg,#d8f0a0,#6aa83a)", serie: "reunion" },
  { id: "bonbons-coco", titre: "Bonbons coco", accroche: "Râpe, cuis et dresse les bonbons coco croquo-fondants.", vignette: "", emoji: "🥥", fond: "linear-gradient(135deg,#fff0d8,#d89a6a)", serie: "reunion" },
  { id: "marche-forain", titre: "Marché forain", accroche: "Tiens un étal au marché de Saint-Paul.", vignette: "", emoji: "🧺", fond: "linear-gradient(135deg,#ffd8a0,#e8503a)", serie: "reunion" },
  { id: "atelier-cuisine-pei", titre: "Atelier cuisine péi", accroche: "Bonbon piment, samoussas, piment farci : cuisine avec les gestes d'origine.", vignette: "", emoji: "👩‍🍳", fond: "linear-gradient(135deg,#ffdca8,#c8682a)", serie: "reunion" },
  { id: "rougail-master", titre: "Rougail Master", accroche: "Rougail, carri, samoussas : cuisine contre la montre.", vignette: "", emoji: "🍛", fond: "linear-gradient(135deg,#ffdca8,#c8682a)", serie: "reunion" },
  { id: "peche-au-gros", titre: "Pêche au gros", accroche: "Ferre, ramène, améliore ta canne et ton bateau.", vignette: "", emoji: "🎣", fond: "linear-gradient(135deg,#7ec8f0,#0a3a6a)", serie: "reunion" },
  { id: "ti-train-lontan", titre: "Ti Train lontan", accroche: "Pose les rails et relie les gares du petit train.", vignette: "", emoji: "🚂", fond: "linear-gradient(135deg,#a8e0f0,#9ad07a)", serie: "reunion" },
  { id: "mo-du-jour", titre: "Mo du jour", accroche: "Un mot créole par jour, à trouver en 6 essais.", vignette: "", emoji: "🔤", fond: "linear-gradient(135deg,#8fe0d0,#1e6e6e)", serie: "reunion" },
  { id: "sirandane-duel", titre: "Sirandane Duel", accroche: "Devinettes créoles en duel contre Ti Zan.", vignette: "", emoji: "🥊", fond: "linear-gradient(135deg,#ffb08a,#7a2e8f)", serie: "reunion" },
  { id: "tisaneur", titre: "Tisaneur", accroche: "Compose la tisane qui convient avec les plantes péi.", vignette: "", emoji: "🍵", fond: "linear-gradient(135deg,#bff0a8,#3f8a3a)", serie: "reunion" },
  { id: "zistoir-dominos", titre: "Zistoir Dominos", accroche: "Relie chaque expression créole à son sens.", vignette: "", emoji: "🁢", fond: "linear-gradient(135deg,#f0d08a,#b8643a)", serie: "reunion" },
  { id: "cyclone-alerte", titre: "Cyclone Alerte", accroche: "Prépare ta case avant l'arrivée du cyclone.", vignette: "", emoji: "🌀", fond: "linear-gradient(135deg,#7a9ab0,#3a3a5a)", serie: "reunion" },
  { id: "traversee-gr-r2", titre: "Traversée GR R2", accroche: "Traverse l'île à pied, de Saint-Denis à Basse-Vallée.", vignette: "", emoji: "🥾", fond: "linear-gradient(135deg,#a8d8e8,#4a8a5a)", serie: "reunion" },
  { id: "safari-endemique", titre: "Safari endémique", accroche: "Photographie les animaux de l'île et complète ton album.", vignette: "", emoji: "📷", fond: "linear-gradient(135deg,#bfe8b0,#3f8a48)", serie: "reunion" },
  { id: "baleines-de-saint-gilles", titre: "Baleines de Saint-Gilles", accroche: "Photographie la saison des baleines depuis ton bateau.", vignette: "", emoji: "🐋", fond: "linear-gradient(135deg,#bfe8f8,#14507a)", serie: "reunion" },
];

export const fiche = (id: string) => CATALOGUE.find((f) => f.id === id);
export const IDS_JEUX = new Set(CATALOGUE.map((f) => f.id));

/** Charge le code d'un jeu 2D à la demande. */
export async function chargerJeu(id: string): Promise<DefJeu | null> {
  switch (id) {
    case "marche-des-jus": return (await import("./jeux/marche-des-jus")).default;
    case "fusion-pei": return (await import("./jeux/fusion-pei")).default;
    case "bazar-krush": return (await import("./jeux/bazar-krush")).default;
    case "2048-pei": return (await import("./jeux/deux-mille")).default;
    case "memory-pei": return (await import("./jeux/memory-pei")).default;
    case "kel-fri-sa": return (await import("./jeux/kel-fri-sa")).default;
    case "trie-le-bazar": return (await import("./jeux/trie-le-bazar")).default;
    case "rekolt-la": return (await import("./jeux/rekolt-la")).default;
    case "let-melanze": return (await import("./jeux/let-melanze")).default;
    case "marchand-du-bazar": return (await import("./jeux/marchand-du-bazar")).default;
    case "kosa-in-shoz": return (await import("./jeux/kosa-in-shoz")).default;
    case "zarlor": return (await import("./jeux/zarlor")).default;
    case "oussa-i-le": return (await import("./jeux/oussa-i-le")).default;
    case "memory-lontan": return (await import("./jeux/memory-lontan")).default;
    case "ramasse-les-letchis": return (await import("./jeux/ramasse-les-letchis")).default;
    case "cari-parfait": return (await import("./jeux/cari-parfait")).default;
    case "gardiens-de-l-ile": return (await import("./jeux/gardiens-de-l-ile")).default;
    case "expressions-a-recoller": return (await import("./jeux/expressions-a-recoller")).default;
    case "case-bleue": return (await import("./jeux/case-bleue")).default;
    case "tap-tap-moustik": return (await import("./jeux/tap-tap-moustik")).default;
    case "coulee-de-lave": return (await import("./jeux/coulee-de-lave")).default;
    case "puzzle-pei": return (await import("./jeux/puzzle-pei")).default;
    case "traces-des-libres": return (await import("./jeux/traces-des-libres")).default;
    case "kabar-marmay": return (await import("./jeux/kabar-marmay")).default;
    case "maido-run": return (await import("./jeux/maido-run")).default;
    case "paille-en-queue-glide": return (await import("./jeux/paille-en-queue-glide")).default;
    case "fournaise-escape": return (await import("./jeux/fournaise-escape")).default;
    case "canyoning-trou-de-fer": return (await import("./jeux/canyoning-trou-de-fer")).default;
    case "parapente-saint-leu": return (await import("./jeux/parapente-saint-leu")).default;
    case "moringue-battle": return (await import("./jeux/moringue-battle")).default;
    case "usine-de-canne": return (await import("./jeux/usine-de-canne")).default;
    case "vanille-de-bourbon": return (await import("./jeux/vanille-de-bourbon")).default;
    case "potager-pei": return (await import("./jeux/potager-pei")).default;
    case "miel-pei": return (await import("./jeux/miel-pei")).default;
    case "apiculteur-pei": return (await import("./jeux/apiculteur-pei")).default;
    case "ecailler-poisson": return (await import("./jeux/ecailler-poisson")).default;
    case "jus-de-canne": return (await import("./jeux/jus-de-canne")).default;
    case "bonbons-coco": return (await import("./jeux/bonbons-coco")).default;
    case "marche-forain": return (await import("./jeux/marche-forain")).default;
    case "atelier-cuisine-pei": return (await import("./jeux/atelier-cuisine-pei")).default;
    case "rougail-master": return (await import("./jeux/rougail-master")).default;
    case "peche-au-gros": return (await import("./jeux/peche-au-gros")).default;
    case "ti-train-lontan": return (await import("./jeux/ti-train-lontan")).default;
    case "mo-du-jour": return (await import("./jeux/mo-du-jour")).default;
    case "sirandane-duel": return (await import("./jeux/sirandane-duel")).default;
    case "tisaneur": return (await import("./jeux/tisaneur")).default;
    case "zistoir-dominos": return (await import("./jeux/zistoir-dominos")).default;
    case "cyclone-alerte": return (await import("./jeux/cyclone-alerte")).default;
    case "traversee-gr-r2": return (await import("./jeux/traversee-gr-r2")).default;
    case "safari-endemique": return (await import("./jeux/safari-endemique")).default;
    case "baleines-de-saint-gilles": return (await import("./jeux/baleines-de-saint-gilles")).default;
    default: return null;
  }
}
