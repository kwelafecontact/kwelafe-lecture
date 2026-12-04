// Maïdo Run : course sans fin sur les sentiers du Maïdo, vue de derrière, en perspective.
// On change de voie d'un toucher, on évite les rochers et les tec-tec, on ramasse les fleurs jaunes (le mille-pertuis des Hauts).
// La brume des Hauts descend de temps en temps : fleurs doublées. Un letchi précieux apparaît parfois : il rejoint ton total de letchis.
// Rien n'est tiré d'une image inventée : décor et personnages sont dessinés ici, les fruits viennent de la bibliothèque (letchi-or).
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, borne, coupe } from "../commun/action-pei";
import { Tuteur, BANQUE, THEMES as THEMES_SAVOIR, type Question } from "./maido-savoir";
const BANQUE_N = BANQUE.length;

// ---------------------------------------------------------------------------
// Culture : chaque information a été vérifiée dans au moins deux sources (Parc national de La Réunion, Département, ONF, SEOR, FFRandonnée, INPN).
// ---------------------------------------------------------------------------
const FAITS = [
  { titre: "Le belvédère du Maïdo", texte: "Le Maïdo domine le cirque de Mafate, à environ 2 200 mètres d'altitude. Par temps clair, on y voit les remparts et les îlets en contrebas." },
  { titre: "Le cirque de Mafate", texte: "On ne peut rejoindre Mafate qu'à pied ou en hélicoptère : aucune route n'y entre. Les habitants y marchent sur les sentiers, comme ceux de la course." },
  { titre: "Le tec-tec", texte: "Le tec-tec, ou tarier de La Réunion, ne vit que sur l'île. Son nom imite son petit cri : tec, tec. C'est un oiseau protégé : on l'admire de loin, sur les sentiers des Hauts." },
  { titre: "La fleur jaune", texte: "La fleur jaune est un mille-pertuis des Hauts. Une de ses variétés ne pousse qu'à La Réunion, jusqu'à plus de 2 300 mètres. Sa cueillette est réglementée : on l'admire sur le sentier, on ne la cueille pas." },
  { titre: "La brume des Hauts", texte: "Dans les Hauts, les nuages montent souvent l'après-midi et enveloppent les sentiers. Mieux vaut partir tôt le matin, quand le ciel est dégagé." },
  { titre: "Le Piton des Neiges", texte: "Avec environ 3 070 mètres, le Piton des Neiges est le point culminant de l'île. C'est un très vieux volcan, endormi depuis des milliers d'années." },
  { titre: "Les sentiers de l'île", texte: "La Réunion compte plus de 1 000 kilomètres de sentiers aménagés. Le GR R2 traverse l'île du nord au sud, de Saint-Denis à Saint-Philippe." },
  { titre: "Le papangue", texte: "Le papangue est le seul rapace qui niche à La Réunion. Il est protégé, et on l'appelle aussi pied jaune. On le voit planer au-dessus des Hauts." },
  { titre: "Le zoizo blan", texte: "Le zoizo blan ne vit qu'à La Réunion. Son plumage est gris ou brun selon l'endroit, et ceux des Hauts sont souvent gris et bruns. C'est le petit oiseau endémique le plus commun de l'île." },
  { titre: "Les alizés", texte: "À La Réunion, les alizés soufflent le plus souvent de l'est. Ils apportent les nuages sur la côte au vent, à l'est, où il pleut beaucoup. La côte sous le vent, à l'ouest, est bien plus sèche." },
  { titre: "Les pluies records", texte: "En janvier 1966, pendant le cyclone Denise, il est tombé 1 825 mm de pluie en 24 heures à Foc-Foc. C'est toujours un record du monde reconnu par l'OMM." },
  { titre: "Le pétrel de Barau", texte: "Le pétrel de Barau, ou taille-vent, est un oiseau de mer qui ne niche qu'à La Réunion, dans les hauts remparts. Il est protégé. Les jeunes se perdent près des lumières : on éteint pour les aider." },
  { titre: "Le paille-en-queue", texte: "Le paille-en-queue à bec jaune plane le long des falaises. On le reconnaît à ses deux très longs brins de queue blancs. C'est l'oiseau emblème de l'île." },
  { titre: "Le tamarin des Hauts", texte: "Au Maïdo, le tamarin des Hauts a un tronc noueux et un feuillage en plateau. Un gros cyclone peut le déraciner : il faut le protéger." },
];
/** Petites infos qui défilent pendant la course (courtes, tirées des mêmes faits). */
const ECLAIRS = [
  { m: 70, texte: "Le tec-tec ne vit qu'à La Réunion. Son nom imite son cri." },
  { m: 200, texte: "La fleur jaune est un mille-pertuis des Hauts : on l'admire, on ne la cueille pas." },
  { m: 380, texte: "Mafate n'a aucune route : on y va à pied ou en hélicoptère." },
  { m: 600, texte: "Le Maïdo culmine à environ 2 200 mètres, face au cirque de Mafate." },
];
const DEFIS = [
  { txt: "Ramasse 12 fleurs jaunes", cle: "fleurs", cible: 12 },
  { txt: "Cours 400 mètres", cle: "metres", cible: 400 },
  { txt: "Évite 15 rochers", cle: "rochers", cible: 15 },
  { txt: "Fais 8 fleurs d'affilée", cle: "serie", cible: 8 },
  { txt: "Ramasse 8 fleurs dans la brume", cle: "brume", cible: 8 },
  { txt: "Attrape 1 letchi précieux", cle: "precieux", cible: 1 },
  { txt: "Réponds juste à 3 questions", cle: "savoir", cible: 3 },
  { txt: "Ramasse 6 fleurs sous la pluie", cle: "pluie", cible: 6 },
  { txt: "Frôle 6 obstacles", cle: "frole", cible: 6 },
  { txt: "Saute 5 obstacles", cle: "sauts", cible: 5 },
  { txt: "Réveille 6 zoizo blan", cle: "zoizo", cible: 6 },
];
const NOMS_FAUNE: Record<string, string> = { paille: "paille-en-queue", papangue: "papangue", petrel: "pétrel de Barau", "zoizo blan": "zoizo blan", "paille-plume": "plume du paille-en-queue", tangue: "tangue", martin: "martin", cardinal: "cardinal", tuittuit: "tuit-tuit", gecko: "gecko vert", papiyon: "papillon" };
const P = creerProgression("maido-run", "Carnet du Maïdo", DEFIS, FAITS, "⛰️");

// ---------------------------------------------------------------------------
// Géométrie : projection simple en perspective. d = distance devant le coureur (unités du monde), 0 au niveau du coureur.
// ---------------------------------------------------------------------------
const F = 520, D_SPAWN = 2500, SEG = 120, METRE = 110, DUREE_SAUT = 0.62;
const PALIERS: [number, number, number] = [250, 600, 1100];
const POLICE = "Nunito, system-ui, sans-serif";

const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b); return `rgb(${Math.round(x[0] + (y[0] - x[0]) * k)},${Math.round(x[1] + (y[1] - x[1]) * k)},${Math.round(x[2] + (y[2] - x[2]) * k)})`; };
const graineBruit = (i: number, g: number) => { const s = Math.sin(i * 127.1 + g * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------------------
// Sprites dessinés une seule fois (rochers, fleur jaune, tec-tec, végétation des Hauts)
// ---------------------------------------------------------------------------
type Lutin = { cv: HTMLCanvasElement; w: number; h: number };
type Lutins = { roches: Lutin[]; fleur: Lutin; tec: [Lutin, Lutin]; lueur: Lutin; nuage: Lutin; deco: Lutin[] };
let LUTINS: Lutins | null = null;

function fabrique(w: number, h: number, dessin: (c: CanvasRenderingContext2D) => void): Lutin {
  const cv = document.createElement("canvas"); const k = 2;
  cv.width = w * k; cv.height = h * k;
  const c = cv.getContext("2d")!; c.scale(k, k); dessin(c);
  return { cv, w, h };
}
const cercle = (c: CanvasRenderingContext2D, x: number, y: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const ovale = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, f: string, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };

function roche(w: number, h: number, g: number): Lutin {
  return fabrique(w, h, (c) => {
    // basalte des Hauts : gris brun, arêtes claires en haut à gauche, un peu de mousse
    const pts: [number, number][] = [];
    const n = 11;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 0.82 + graineBruit(i, g) * 0.18; pts.push([w / 2 + Math.cos(a) * w * 0.46 * r, h * 0.56 + Math.sin(a) * h * 0.4 * r]); }
    c.fillStyle = "rgba(30,18,10,0.28)"; c.beginPath(); c.ellipse(w / 2, h * 0.9, w * 0.46, h * 0.1, 0, 0, 7); c.fill();
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
    const gr = c.createLinearGradient(0, h * 0.15, 0, h * 0.95); gr.addColorStop(0, "#7b6f66"); gr.addColorStop(1, "#3f3631"); c.fillStyle = gr; c.fill();
    c.strokeStyle = "rgba(30,20,14,0.5)"; c.lineWidth = 2; c.stroke();
    c.fillStyle = "rgba(255,240,220,0.22)"; c.beginPath(); c.moveTo(w * 0.2, h * 0.5); c.lineTo(w * 0.36, h * 0.2); c.lineTo(w * 0.62, h * 0.24); c.lineTo(w * 0.46, h * 0.5); c.closePath(); c.fill();
    c.fillStyle = "rgba(20,12,8,0.3)"; c.beginPath(); c.moveTo(w * 0.55, h * 0.55); c.lineTo(w * 0.82, h * 0.5); c.lineTo(w * 0.78, h * 0.82); c.lineTo(w * 0.5, h * 0.86); c.closePath(); c.fill();
    ovale(c, w * 0.34, h * 0.3, w * 0.12, h * 0.05, "#5f8a45", -0.3); ovale(c, w * 0.7, h * 0.72, w * 0.08, h * 0.035, "#557f3d", 0.2);
  });
}

function fleurJaune(): Lutin {
  return fabrique(96, 96, (c) => {
    // mille-pertuis des Hauts : cinq pétales ronds jaune vif, cœur de nombreuses étamines, feuilles étroites
    const g = c.createRadialGradient(48, 52, 4, 48, 52, 46); g.addColorStop(0, "rgba(255,226,90,0.55)"); g.addColorStop(1, "rgba(255,226,90,0)"); c.fillStyle = g; c.fillRect(0, 0, 96, 96);
    ovale(c, 30, 78, 15, 5, "#3f8a3c", -0.5); ovale(c, 66, 78, 15, 5, "#4a9a42", 0.5); ovale(c, 48, 82, 12, 4, "#357a35");
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2, x = 48 + Math.cos(a) * 15, y = 50 + Math.sin(a) * 15;
      ovale(c, x, y, 14, 13, "#FFD21F"); c.strokeStyle = "rgba(214,150,0,0.55)"; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, y, 14, 13, 0, 0, 7); c.stroke();
    }
    cercle(c, 48, 50, 9, "#F6A800");
    for (let i = 0; i < 18; i++) { const a = graineBruit(i, 3) * 6.28, r = 3 + graineBruit(i, 4) * 12; cercle(c, 48 + Math.cos(a) * r, 50 + Math.sin(a) * r, 1.6, i % 2 ? "#FFE98A" : "#FFC21A"); }
    cercle(c, 48, 50, 3, "#B86E00");
  });
}

function oiseau(aile: number): Lutin {
  return fabrique(110, 90, (c) => {
    // tec-tec : petit passereau rond, dos brun, tache orange sur la poitrine, bec fin noir
    c.save(); c.translate(55, 48);
    c.strokeStyle = "#3b2b22"; c.lineWidth = 2.4; c.lineCap = "round"; c.beginPath(); c.moveTo(-6, 22); c.lineTo(-8, 34); c.moveTo(6, 22); c.lineTo(5, 34); c.stroke();
    ovale(c, -26, 4, 20, 5, "#3a2b24", 0.35);
    ovale(c, 0, 6, 26, 21, "#7a5a45");
    ovale(c, 7, 13, 18, 12, "#efe2cc");
    ovale(c, 13, 6, 10, 8, "#E8803A");
    cercle(c, 19, -12, 12, "#4a392f");
    cercle(c, 23, -14, 3.6, "#ffffff"); cercle(c, 24, -14, 1.8, "#14100c");
    c.fillStyle = "#1f1813"; c.beginPath(); c.moveTo(29, -13); c.lineTo(41, -10); c.lineTo(29, -7); c.closePath(); c.fill();
    ovale(c, -8, aile < 0 ? -2 : 8, 17, aile < 0 ? 7 : 10, "#5a4336", aile < 0 ? -0.9 : 0.2);
    c.restore();
  });
}

function buissonDeco(variante: number): Lutin {
  return fabrique(150, 140, (c) => {
    if (variante === 0) { // tamarin des Hauts : tronc noueux, feuillage en plateaux
      c.strokeStyle = "#4b3326"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(72, 138); c.quadraticCurveTo(58, 100, 74, 72); c.stroke();
      c.lineWidth = 5; c.beginPath(); c.moveTo(72, 96); c.quadraticCurveTo(100, 84, 112, 62); c.moveTo(70, 80); c.quadraticCurveTo(44, 70, 36, 52); c.stroke();
      ovale(c, 75, 44, 58, 17, "#2f6b3a"); ovale(c, 38, 56, 30, 11, "#2c6236"); ovale(c, 112, 62, 30, 11, "#357540");
      ovale(c, 75, 38, 46, 10, "#44904c"); ovale(c, 40, 50, 22, 6, "#4c9a52"); ovale(c, 112, 56, 22, 6, "#4c9a52");
    } else if (variante === 1) { // branle : buisson serré de petites feuilles, fleurs blanches
      for (let i = 0; i < 10; i++) cercle(c, 40 + graineBruit(i, 5) * 70, 88 + graineBruit(i, 6) * 28 - (i % 3) * 16, 22 + graineBruit(i, 7) * 12, i % 2 ? "#356f45" : "#2b6040");
      for (let i = 0; i < 26; i++) cercle(c, 28 + graineBruit(i, 8) * 94, 50 + graineBruit(i, 9) * 70, 2.2, "#f6f2e8");
    } else if (variante === 2) { // fougère arborescente
      c.strokeStyle = "#3d2a1e"; c.lineWidth = 11; c.lineCap = "round"; c.beginPath(); c.moveTo(75, 138); c.lineTo(75, 56); c.stroke();
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI + (i / 8) * Math.PI, ex = 75 + Math.cos(a) * 66, ey = 54 + Math.sin(a) * 40 + 22;
        c.strokeStyle = "#4d9b4a"; c.lineWidth = 3.2; c.beginPath(); c.moveTo(75, 54); c.quadraticCurveTo(75 + Math.cos(a) * 36, 54 + Math.sin(a) * 46 - 8, ex, ey); c.stroke();
        c.strokeStyle = "#5fae58"; c.lineWidth = 1.4;
        for (let k = 1; k < 7; k++) { const t = k / 7, px = 75 + (ex - 75) * t, py = 54 + (ey - 54) * t - Math.sin(t * Math.PI) * 14; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 4, py + 9); c.moveTo(px, py); c.lineTo(px - 4, py + 9); c.stroke(); }
      }
    } else if (variante === 4) { // flamboyant : houppier large couvert de fleurs rouges
      c.strokeStyle = "#4b3326"; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(75, 138); c.quadraticCurveTo(70, 104, 76, 78); c.stroke();
      c.lineWidth = 5; c.beginPath(); c.moveTo(76, 92); c.quadraticCurveTo(46, 80, 30, 64); c.moveTo(76, 90); c.quadraticCurveTo(108, 80, 124, 62); c.stroke();
      ovale(c, 75, 52, 66, 30, "#3b8a44"); ovale(c, 34, 66, 30, 15, "#357c3e"); ovale(c, 120, 66, 30, 15, "#357c3e");
      for (let i = 0; i < 46; i++) { const a = graineBruit(i, 21) * 6.28, r = Math.sqrt(graineBruit(i, 22)) * 62; cercle(c, 75 + Math.cos(a) * r, 52 + Math.sin(a) * r * 0.5, 3.6 + graineBruit(i, 23) * 2.6, i % 3 ? "#E5322D" : "#F26A21"); }
    } else if (variante === 5) { // vacoa : tronc sur racines échasses, rosettes de feuilles longues
      c.strokeStyle = "#5a4231"; c.lineWidth = 4; c.lineCap = "round";
      for (const dx of [-22, -9, 9, 22]) { c.beginPath(); c.moveTo(75 + dx * 0.3, 84); c.lineTo(75 + dx, 138); c.stroke(); }
      c.lineWidth = 9; c.beginPath(); c.moveTo(75, 138); c.lineTo(75, 64); c.stroke();
      for (let i = 0; i < 12; i++) { const a = -Math.PI + (i / 11) * Math.PI, ex = 75 + Math.cos(a) * 64, ey = 62 + Math.sin(a) * 38 + 18; c.strokeStyle = i % 2 ? "#4f9b4a" : "#3f8641"; c.lineWidth = 5; c.beginPath(); c.moveTo(75, 60); c.quadraticCurveTo(75 + Math.cos(a) * 34, 60 + Math.sin(a) * 40 - 10, ex, ey); c.stroke(); }
    } else { // buisson de fleurs jaunes
      for (let i = 0; i < 9; i++) cercle(c, 36 + graineBruit(i, 12) * 78, 96 + graineBruit(i, 13) * 24 - (i % 3) * 14, 20 + graineBruit(i, 14) * 10, i % 2 ? "#3a7a42" : "#2f6b3a");
      for (let i = 0; i < 18; i++) { const x = 30 + graineBruit(i, 15) * 90, y = 56 + graineBruit(i, 16) * 60; cercle(c, x, y, 5, "#FFD21F"); cercle(c, x, y, 2, "#F6A800"); }
    }
  });
}

function lutins(): Lutins {
  if (LUTINS) return LUTINS;
  const lueur = fabrique(96, 96, (c) => { const g = c.createRadialGradient(48, 48, 2, 48, 48, 46); g.addColorStop(0, "rgba(255,230,120,0.8)"); g.addColorStop(0.5, "rgba(255,210,80,0.3)"); g.addColorStop(1, "rgba(255,210,80,0)"); c.fillStyle = g; c.fillRect(0, 0, 96, 96); });
  const nuage = fabrique(220, 80, (c) => {
    for (let i = 0; i < 9; i++) { const x = 30 + graineBruit(i, 21) * 160, r = 18 + graineBruit(i, 22) * 16; cercle(c, x, 52 - graineBruit(i, 23) * 14, r, "rgba(255,255,255,0.96)"); }
    ovale(c, 110, 62, 100, 14, "rgba(255,255,255,0.96)");
  });
  LUTINS = { roches: [roche(120, 90, 1), roche(100, 84, 2), roche(130, 96, 3)], fleur: fleurJaune(), tec: [oiseau(-1), oiseau(1)], lueur, nuage, deco: [buissonDeco(0), buissonDeco(1), buissonDeco(2), buissonDeco(3), buissonDeco(4), buissonDeco(5)] };
  return LUTINS;
}

// ---------------------------------------------------------------------------
// Le jeu
// ---------------------------------------------------------------------------
type Genre = "roche" | "tectec" | "fleur" | "letchi" | "tronc" | "tangue" | "portique" | "plume";
type Ent = { type: Genre; voie: number; larg?: number; d: number; ph: number; v: number; pris?: boolean; passe?: boolean; envol?: number; vu?: boolean; saute?: boolean; gap?: number; portique?: { q: Question; rep: string[]; bon: number; fait?: boolean } };
type Rang = { voie: number; type: Genre; larg?: number }[];
type Oiseau = { esp: "paille" | "papangue" | "petrel"; x: number; y: number; vx: number; ph: number; t: number; plumes: boolean };
type Zoizo = { cote: number; ecart: number; d: number; n: number; parti: number; ph: number };
type Temps = "soleil" | "vent" | "brume" | "pluie" | "orage";
const SUITE: Record<Temps, Temps> = { soleil: "vent", vent: "brume", brume: "pluie", pluie: "orage", orage: "soleil" };
const ICONE: Record<Temps, string> = { soleil: "", vent: "💨", brume: "☁×2", pluie: "🌧", orage: "⛈" };
type EspBete = "martin" | "cardinal" | "tuittuit" | "gecko" | "papiyon";
type Bete = { esp: EspBete; cote: number; ecart: number; d: number; parti: number; ph: number };
// Bestiaire : les planches de la bibliothèque Kwélafé. Chaque animal vu de près (en courant sur sa voie) rejoint le carnet.
const BETES: Record<EspBete, { img: string; nom: string; txt: string; w: number; vole: boolean }> = {
  martin: { img: "b-martin", nom: "Le martin", txt: "Le martin vient d'Asie. On le voit souvent près des villes.", w: 0.86, vole: true },
  cardinal: { img: "b-cardinal", nom: "Le cardinal", txt: "Le cardinal est rouge vif. Il aime les fleurs et les fruits du jardin.", w: 0.86, vole: true },
  tuittuit: { img: "b-tuittuit", nom: "Le tuit-tuit", txt: "Très rare, il se cache dans les forêts de montagne. On le protège.", w: 0.9, vole: true },
  gecko: { img: "b-gecko", nom: "Le gecko vert", txt: "Les geckos verts de l'île chassent les insectes le jour, posés sur les feuilles.", w: 0.8, vole: false },
  papiyon: { img: "b-papiyon", nom: "Le papillon", txt: "Les papillons aident les fleurs de l'île à se reproduire.", w: 0.78, vole: true },
};
const AIRE: Record<string, number> = { martin: 0.62, cardinal: 0.62, tuittuit: 0.62, gecko: 0.5, papiyon: 0.46 };
const BIOMES = [
  { nom: "Sentier des Hauts", poids: [3, 2, 3, 1, 0.4, 0.2], photo: "ph-mafate" },
  { nom: "Belvédère fleuri", poids: [1, 2, 0.5, 2, 3, 2], photo: "ph-cilaos" },
  { nom: "Forêt humide", poids: [1, 1, 4, 1.5, 1, 1.5], photo: "ph-mafate" },
];
type Deco = { cote: number; ecart: number; d: number; v: number };
type Bandeau = { titre?: string; texte: string; vie: number; max: number };

class Maido implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; vit: number; vitMax: number; accel: number; monde = 0; dist = 0;
  fleurs = 0; serie = 0; serieMax = 0; rochers = 0; brumeFleurs = 0; precieux = 0; score = 0;
  voie = 1; pv = 1; coeurs: number; coeursMax: number; choc = 0; fini = false;
  ents: Ent[] = []; deco: Deco[] = []; prochaine = 0.9; libre = 1; defile = 0;
  brume = 0; brumeDans: number; brumeAlpha = 0;
  appui = 0; etoiles = 0; prochainMetre = 100; eclairs = 0; defiAnnonce = false; defiCheck = 0; prochainLetchi: number; nbLetchis = 0;
  bandeau: Bandeau | null = null; fileBande: Bandeau[] = []; cheminHud = ""; phrase = 0;
  // gameplay avancé : saut, frôlements, allures, motifs de rangées, souffle de l'IA (iakwfx)
  air = 0; coolSaut = 0; sauts = 0; frole = 0; zoizo = 0; bonus = 0; niv = 1; file: Rang[] = []; dernierMotif = ""; vuTronc = false; vuTangue = false;
  flux: "flow" | "frustration" | "ennui" = "flow"; fluxJusque = 0; fluxCheck = 2; aideDonnee = false; chocs: number[] = []; ecouteFlux: ((e: Event) => void) | null = null;
  // météo dynamique (KwFX) : soleil, alizé, brume, pluie, orage ; iakwfx garde le ciel cohérent avec l'état du joueur
  temps: Temps = "soleil"; tempsReste = 10; annonce = false; pluieAlpha = 0; rafale = 5; avert = 0; avertDir = 1; arc = 0; pluieFleurs = 0; vecu = new Set<Temps>(["soleil"]); rafales = 0;
  // savoir : portiques de questions, choisies par le tuteur iakwfx selon le niveau, l'état du joueur et ce qui est déjà acquis
  tuteur: Tuteur; prochainPortique = 11; question: Ent | null = null;
  // déplacement au glissé, envol du paille-en-queue, bestiaire, décor qui change à chaque partie
  frein = 1; sonLuc = 0; glisse = false; gx0 = 0; gy0 = 0; gv0 = 1; gsaut = false; envol = 0; haut = 0; prochainePlume = 24; betes: Bete[] = []; biome = 0; magie = 0; luciole = 0; fondPhoto: HTMLCanvasElement | null = null; fondPhotoCle = "";
  // faune
  oiseaux: Oiseau[] = []; zoizos: Zoizo[] = []; prochainCiel = 8; vus = new Set<string>(); sonZoizo = 0;
  // géométrie recalculée à chaque redimensionnement
  hy = 0; py = 0; lw = 0;

  constructor(private c: Contexte, _n: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.coeursMax = this.pb ? 3 : 5; this.coeurs = this.coeursMax;
    this.vit = this.pb ? 760 : 600; this.vitMax = this.pb ? 1500 : 1050; this.accel = this.pb ? 9 : 6.4;
    this.tuteur = new Tuteur(c.rnd); this.biome = Math.floor(c.rnd() * BIOMES.length);
    this.brumeDans = 0; this.tempsReste = this.pb ? 9 : 13; this.prochainLetchi = 14 + c.rnd() * 6;
    this.geo();
    lutins();
    this.remplirDeco();
    this.apparait(1900, false);
    this.dire(undefined, "Glisse pour changer de voie. Touche pour sauter.", 4.4);
    // iakwfx (le Maître de jeu de KwFX) mesure si le joueur est en difficulté ou s'ennuie, et le jeu s'adapte en douceur
    this.ecouteFlux = (e: Event) => { const d = (e as CustomEvent).detail as { etat?: string } | undefined; if (d && (d.etat === "frustration" || d.etat === "ennui")) this.changeFlux(d.etat); };
    window.addEventListener("kwfx:flux", this.ecouteFlux);
    this.hud(true);
  }
  nettoie() { try { this.c.kw.meteo(null); } catch { /* rien */ } if (this.ecouteFlux) { window.removeEventListener("kwfx:flux", this.ecouteFlux); this.ecouteFlux = null; } }
  changeFlux(etat: "frustration" | "ennui") {
    this.fluxJusque = this.t + 14;
    if (this.flux === etat) return;
    this.flux = etat;
    const x = this.L / 2, y = this.hy + 120;
    if (etat === "frustration") {
      this.c.fx.texte("Respire, le sentier se calme", x, y, "#CFF3FF", 18);
      // le ciel suit : on laisse passer la pluie et l'orage, une éclaircie arrive
      if (this.temps === "pluie" || this.temps === "orage") { this.tempsReste = Math.min(this.tempsReste, 2.5); this.suivant = "soleil"; }
      if (this.coeurs === 1 && !this.aideDonnee) { this.aideDonnee = true; this.coeurs++; this.c.kw.ev("bonus"); this.dire(undefined, "Un coup de pouce du Maïdo : un cœur de plus", 3.2); this.hud(true); }
    } else {
      this.c.fx.texte("Le sentier se complique", x, y, "#FFE3A8", 18);
      if (this.temps === "soleil") { this.tempsReste = Math.min(this.tempsReste, 3); this.suivant = "vent"; }
    }
  }
  suivant: Temps | null = null;
  // ------------------------------------------------------------ météo : un cycle logique, jamais au hasard, et réglé par l'état du joueur (iakwfx)
  prochainTemps(): Temps {
    if (this.suivant) { const t = this.suivant; this.suivant = null; return t; }
    let t = SUITE[this.temps];
    if (t === "orage" && !(this.pb && this.niv >= 3 && this.flux !== "frustration")) t = "soleil";
    if (this.flux === "frustration" && (t === "pluie" || t === "orage")) t = "soleil";
    if (this.flux === "ennui" && t === "soleil") t = "vent";
    return t;
  }
  dureeTemps(t: Temps) {
    const r = this.c.rnd(), pb = this.pb;
    const b = t === "soleil" ? (pb ? 9 : 14) + r * 4 : t === "vent" ? (pb ? 11 : 13) + r * 3 : t === "brume" ? (pb ? 9 : 10) + r * 2 : t === "pluie" ? (pb ? 12 : 11) + r * 3 : 10 + r * 3;
    return b * (this.flux === "ennui" ? 0.8 : 1);
  }
  glissant() { return this.temps === "pluie" || this.temps === "orage"; }
  coefFleur() { return this.temps === "brume" || this.temps === "orage" ? 2 : this.temps === "pluie" ? 1.5 : 1; }
  appliqueTemps(texte = true) {
    const c = this.c, t = this.temps, x = this.L / 2, y = this.hy + 112;
    try { c.kw.meteo(t === "vent" ? (this.pb ? "ventFort" : "alize") : t === "pluie" ? "pluie" : t === "orage" ? "orage" : null, t === "orage" ? 1 : 0.7); } catch { /* rien */ }
    const base = this.t > 50 ? 0.2 : 0, plus = t === "orage" ? 0.3 : t === "pluie" ? 0.16 : t === "brume" ? 0.07 : 0;
    c.nuit(Math.min(0.5, base + plus), 2400);
    if (!texte) return;
    if (t === "vent") { c.kw.son("vent"); c.fx.texte("L'alizé se lève : des rafales", x, y, "#DDF3FF", 19); this.rafale = 2.5; }
    else if (t === "brume") { c.kw.joue("brumePei", x, this.hy + 20, { intensite: 0.8 }); c.kw.son("vent"); c.kw.ev("bonus"); c.fx.texte("La brume descend : fleurs ×2", x, y, "#EAF2F5", 19); }
    else if (t === "pluie") { c.kw.ev("bonus"); c.fx.texte("La pluie : sentier glissant, fleurs ×1,5", x, y, "#CFE6F5", 18); }
    else if (t === "orage") { c.kw.ev("bonus"); c.fx.texte("L'orage : glissant, rafales, fleurs ×2", x, y, "#E8DDFF", 18); this.rafale = 3; }
    else if (this.vecu.size > 1) {
      c.fx.texte("Le ciel se dégage", x, y, "#FFF3C4", 19);
      if (this.precedent === "pluie" || this.precedent === "orage") { this.arc = 8; this.bonus += 20; c.kw.ev("bonus"); c.kw.joue("petales", x, this.hy, { intensite: 0.7 }); c.fx.texte("Arc-en-ciel ! +20", x, y + 28, "#FFE066", 20); }
    }
    this.hud(true);
  }
  precedent: Temps = "soleil";
  meteo(dt: number) {
    const c = this.c;
    if (this.flux === "frustration" && this.glissant() && this.tempsReste > 2.5) { this.tempsReste = 2.5; this.suivant = "soleil"; }
    this.arc = Math.max(0, this.arc - dt);
    if ((this.tempsReste -= dt) <= 0) {
      const t = this.prochainTemps();
      this.precedent = this.temps; this.temps = t; this.vecu.add(t); this.tempsReste = this.dureeTemps(t); this.annonce = false; this.avert = 0;
      this.appliqueTemps();
    } else if (!this.annonce && this.tempsReste < 3) {
      this.annonce = true;
      const n = this.suivant || this.prochainTemps(); this.suivant = n;
      const m = n === "vent" ? "Les alizés se lèvent…" : n === "brume" ? "Les nuages montent dans les Hauts…" : n === "pluie" ? "Le ciel se couvre : l'averse arrive" : n === "orage" ? "Le ciel gronde au loin" : "Le ciel se dégage";
      c.fx.texte(m, this.L / 2, this.hy + 112, "#EAF2F5", 17); if (n !== "soleil") c.kw.son("vent");
    }
    // visuel : brume et pluie s'installent doucement
    this.brume = this.temps === "brume" ? this.tempsReste : 0;
    this.brumeAlpha = this.temps === "brume" ? Math.min(0.5, this.brumeAlpha + dt * 0.6) : Math.max(0, this.brumeAlpha - dt * 0.8);
    this.pluieAlpha = this.glissant() ? Math.min(1, this.pluieAlpha + dt * 0.7) : Math.max(0, this.pluieAlpha - dt * 0.6);
    // rafales : annoncées 0,9 s avant, jamais pendant un coup de mou du joueur, elles poussent d'une voie
    if ((this.temps === "vent" || this.temps === "orage") && this.flux !== "frustration") {
      if (this.avert > 0) {
        if ((this.avert -= dt) <= 0) {
          this.avert = 0; this.rafales++; this.voie = borne(this.voie + this.avertDir, 0, 2); c.sons.swoosh();
          c.kw.joue("petales", this.L / 2 + (this.pv - 1) * this.lw, this.py - this.lw * 0.5, { intensite: 0.5 });
        }
      } else if ((this.rafale -= dt) <= 0) {
        this.rafale = (this.pb ? 3.6 : 5.2) + c.rnd() * 2.4;
        this.avertDir = this.voie === 0 ? 1 : this.voie === 2 ? -1 : c.rnd() < 0.5 ? -1 : 1; this.avert = 0.9;
        c.kw.son("vent"); c.fx.texte(this.avertDir > 0 ? "Rafale à droite !" : "Rafale à gauche !", this.L / 2, this.hy + 140, "#DDF3FF", 18);
      }
    } else this.avert = 0;
  }
  nivEff() { return this.niv + (this.flux === "ennui" ? 1 : 0); }
  multiplicateur() { return 1 + Math.min(2, Math.floor(this.serie / 6) * 0.5); }
  enAir() { if (this.air <= 0) return false; const p = 1 - this.air / DUREE_SAUT; return p > 0.14 && p < 0.86; }
  hauteurSaut() { return this.air > 0 ? Math.sin(Math.PI * (1 - this.air / DUREE_SAUT)) * this.lw * 0.9 : 0; }

  // ------------------------------------------------------------ géométrie
  geo() {
    const { L, H } = this;
    this.hy = Math.max(H * 0.34, 124); this.py = H * 0.82;
    this.lw = Math.max(48, Math.min(L / 3.1, (this.py - this.hy) * 0.6, 160));
  }
  echelle(d: number) { return F / (F + Math.max(d, -F * 0.7)); }
  ordonnee(s: number) { return this.hy + (this.py - this.hy) * s; }
  courbe(d: number, s: number) { const w = this.monde + d; return this.lw * 1.5 * Math.sin(w / 1500 + 1.3 * Math.sin(w / 4100)) * Math.max(0, 1 - s); }
  abscisse(voie: number, d: number, s: number) { return this.L / 2 + this.courbe(d, s) + (voie - 1) * this.lw * s; }
  redim(L: number, H: number) { this.L = L; this.H = H; this.geo(); }

  // ------------------------------------------------------------ interface
  hud(force = false) {
    const cles = "🧡".repeat(this.coeurs) + "🤍".repeat(Math.max(0, this.coeursMax - this.coeurs)) + "  " + "★".repeat(this.etoiles) + "☆".repeat(3 - this.etoiles) + (this.multiplicateur() > 1 ? `  ×${this.multiplicateur()}` : "") + (ICONE[this.temps] ? "  " + ICONE[this.temps] : "");
    const cle = `${this.score}|${Math.floor(this.dist)}|${cles}`;
    if (!force && cle === this.cheminHud) return;
    this.cheminHud = cle;
    this.c.hud({ score: this.score, objectif: `${Math.floor(this.dist)} m`, info: cles });
  }
  dire(titre: string | undefined, texte: string, duree = 4) { const b = { titre, texte, vie: duree, max: duree }; if (!this.bandeau) this.bandeau = b; else if (this.fileBande.length < 2) this.fileBande.push(b); }
  sauter() {
    if (this.air > 0 || this.coolSaut > 0) return;
    this.air = DUREE_SAUT; this.c.sons.swoosh(); this.c.kw.joue("poussiere", this.L / 2 + (this.pv - 1) * this.lw, this.py + 6, { intensite: 0.35 });
  }
  /** Glisser le doigt change de voie (le coureur suit), un geste vers le haut ou un simple toucher fait sauter. */
  down(x: number, y?: number) {
    if (this.fini) return;
    this.glisse = true; this.gx0 = x; this.gy0 = y ?? 0; this.gv0 = this.voie; this.gsaut = false;
  }
  move(x: number, y?: number) {
    if (!this.glisse || this.fini) return;
    const dx = x - this.gx0, dy = (y ?? this.gy0) - this.gy0, pas = Math.max(34, this.lw * 0.62);
    if (!this.gsaut && dy < -Math.max(40, this.lw * 0.45) && Math.abs(dy) > Math.abs(dx) * 1.2) { this.gsaut = true; this.sauter(); return; }
    const v = borne(this.gv0 + Math.round(dx / pas), 0, 2);
    if (v !== this.voie) { this.voie = v; this.c.sons.swoosh(); this.appui = 0.15; this.c.kw.joue("poussiere", this.L / 2 + (this.pv - 1) * this.lw, this.py + 6, { intensite: 0.3 }); this.gsaut = this.gsaut || false; }
  }
  up(x: number, y?: number) {
    if (!this.glisse) return; this.glisse = false;
    if (this.fini) return;
    const dx = x - this.gx0, dy = (y ?? this.gy0) - this.gy0;
    if (this.gsaut || Math.abs(dx) > 14 || Math.abs(dy) > 14) return;
    // simple toucher : sur les bords on change de voie, au centre on saute
    if (x >= this.L / 3 && x <= (this.L * 2) / 3) { this.sauter(); return; }
    this.voie = borne(this.voie + (x < this.L / 2 ? -1 : 1), 0, 2);
    this.c.sons.swoosh(); this.appui = 0.15;
    this.c.kw.joue("poussiere", this.L / 2 + (this.pv - 1) * this.lw, this.py + 6, { intensite: 0.3 });
  }

  // ------------------------------------------------------------ apparitions
  /** Le décor change à chaque partie : un biome choisit la flore (tamarins, fanjans, flamboyants, vacoas...). */
  varDeco() { const w = BIOMES[this.biome].poids, rnd = this.c.rnd; let x = rnd() * w.reduce((a, b) => a + b, 0), i = 0; for (; i < w.length - 1; i++) { x -= w[i]; if (x <= 0) break; } return i; }
  remplirDeco() {
    this.deco = []; this.zoizos = []; this.betes = []; let d = 120;
    while (d < D_SPAWN + 400) { this.ajouteDeco(d); d += 90 + this.c.rnd() * 110; }
  }
  ajouteDeco(d: number) {
    const cote = this.c.rnd() < 0.5 ? -1 : 1;
    this.deco.push({ cote, ecart: 2.2 + this.c.rnd() * 2.6, d, v: this.varDeco() });
    if (this.c.rnd() < 0.45) this.deco.push({ cote: -cote, ecart: 2.4 + this.c.rnd() * 3, d: d + 40, v: this.varDeco() });
    // un animal du bestiaire au bord du sentier, une fois sur quatre
    if (this.c.rnd() < 0.26) {
      const esp = (Object.keys(BETES) as EspBete[]).sort((x, y) => (this.vus.has(x) ? 1 : 0) - (this.vus.has(y) ? 1 : 0) + (this.c.rnd() - 0.5) * 0.9)[0];
      this.betes.push({ esp, cote: this.c.rnd() < 0.5 ? -1 : 1, ecart: 1.95 + this.c.rnd() * 0.4, d: d + 60, parti: 0, ph: this.c.rnd() * 6 });
    }
    // des zoizo blan posés au bord du sentier : ils s'envolent quand on passe près d'eux
    if (this.c.rnd() < 0.3) this.zoizos.push({ cote: this.c.rnd() < 0.5 ? -1 : 1, ecart: 2 + this.c.rnd() * 0.5, d: d + 25, n: 1 + Math.floor(this.c.rnd() * 3), parti: 0, ph: this.c.rnd() * 6 });
  }
  /** Les motifs : le jeu pose des figures d'obstacles (chicane, slalom, barrage à sauter, couloir de fleurs...) choisies selon l'allure et l'état du joueur. */
  motifsDispo() {
    const n = this.nivEff(), l = ["simple", "couloir"];
    if (n >= 2) l.push("chicane");
    if (n >= (this.pb ? 2 : 3)) l.push("barrage");
    if (n >= 3) l.push("slalom");
    if (n >= 4) l.push("double");
    if (this.t > 8 && (this.pb || n >= 3)) l.push("volee");
    return this.flux === "frustration" ? l.filter((m) => m === "simple" || m === "couloir" || m === "chicane" || m === "barrage") : l;
  }
  remplirFile() {
    const rnd = this.c.rnd, dispo = this.motifsDispo().filter((m) => m !== this.dernierMotif), m = dispo[Math.floor(rnd() * dispo.length)] || "simple";
    this.dernierMotif = m;
    this.libre = borne(this.libre + Math.floor(rnd() * 3) - 1, 0, 2);
    const lib = this.libre, autres = [0, 1, 2].filter((v) => v !== lib), R: Rang[] = [];
    const roches = (sauf: number): Rang => [0, 1, 2].filter((v) => v !== sauf).map((v) => ({ voie: v, type: "roche" as Genre }));
    switch (m) {
      case "couloir": for (let k = 0; k < 4; k++) R.push([{ voie: lib, type: "fleur" }, ...autres.filter(() => rnd() < 0.6).map((v) => ({ voie: v, type: "roche" as Genre }))]); break;
      case "chicane": { let v0 = lib; for (let k = 0; k < 3; k++) { v0 = borne(v0 + (rnd() < 0.5 ? -1 : 1), 0, 2); R.push([...roches(v0), { voie: v0, type: "fleur" }]); } this.libre = v0; break; }
      case "slalom": { let cur = lib; for (let k = 0; k < 4; k++) { cur = cur === 1 ? (rnd() < 0.5 ? 0 : 2) : 1; R.push([...roches(cur), ...(k === 3 ? [{ voie: cur, type: "fleur" as Genre }] : [])]); } this.libre = cur; break; }
      case "barrage": R.push([{ voie: 0, type: "tronc", larg: 3 }]); R.push([{ voie: lib, type: "fleur" }, { voie: autres[0], type: "fleur" }]); break;
      case "double": { const g = rnd() < 0.5; R.push([{ voie: g ? 0 : 1, type: "tronc", larg: 2 }, { voie: g ? 2 : 0, type: "roche" }]); R.push([{ voie: lib, type: "fleur" }]); break; }
      case "volee": R.push([...autres.map((v) => ({ voie: v, type: "tectec" as Genre })), { voie: lib, type: "fleur" }]); R.push([{ voie: lib, type: "fleur" }, ...autres.filter(() => rnd() < 0.5).map((v) => ({ voie: v, type: "tectec" as Genre }))]); break;
      default: R.push([...autres.filter(() => rnd() < (this.pb ? 0.8 : 0.55)).map((v) => ({ voie: v, type: (this.t > 8 && rnd() < 0.2 ? "tectec" : this.t > 12 && rnd() < 0.22 ? "tangue" : "roche") as Genre })), ...(rnd() < 0.6 ? [{ voie: lib, type: "fleur" as Genre }] : [])]);
    }
    // plume du paille-en-queue : de temps en temps, une plume dorée apparaît dans la voie libre
    if (this.t >= this.prochainePlume && this.envol <= 0 && R.length) { R[R.length - 1] = [...R[R.length - 1].filter((r) => r.voie !== lib), { voie: lib, type: "plume" as Genre }]; this.prochainePlume = this.t + 38 + rnd() * 16; }
    this.file.push(...R);
  }
  apparait(d = D_SPAWN, avecFleurs = true) {
    const rnd = this.c.rnd;
    if (!this.file.length) this.remplirFile();
    // portique du savoir : une question, trois voies, la bonne réponse est choisie par le tuteur (iakwfx)
    if (avecFleurs && !this.question && this.t >= this.prochainPortique) {
      const q = this.tuteur.suivante(this.niv, (this.flux as "flow" | "frustration" | "ennui") || "flow");
      const rep = [...q.r], ordre = [0, 1, 2].sort(() => rnd() - 0.5), mel = ordre.map((i) => rep[i]), bon = mel.indexOf(q.r[0]);
      const e: Ent = { type: "portique", voie: 0, larg: 3, d, ph: 0, v: 0, portique: { q, rep: mel, bon } };
      this.ents.push(e); this.question = e;
      if (this.tuteur.juste + this.tuteur.faux === 0) this.dire(undefined, "Portique du savoir : glisse vers la bonne réponse !", 3.4);
      this.prochainPortique = this.t + (this.flux === "frustration" ? 24 : this.flux === "ennui" ? 15 : 19) + rnd() * 6;
      this.prochaine = Math.max(this.prochaine, 0.8);
      return;
    }
    const rang = this.file.shift() as Rang;
    for (const sp of rang) {
      if (sp.type === "fleur") {
        if (!avecFleurs) continue;
        // le letchi précieux est rare : trois au plus par partie
        if (this.nbLetchis < 3 && this.t >= this.prochainLetchi) { this.ents.push({ type: "letchi", voie: sp.voie, d, ph: 0, v: 0 }); this.nbLetchis++; this.prochainLetchi = this.t + 22 + rnd() * 8; continue; }
      }
      if (sp.type === "tangue" && !this.vuTangue) { this.vuTangue = true; this.dire(undefined, "Un tangue : touche pour sauter par-dessus !", 2.6); }
      if (sp.type === "tronc" && !this.vuTronc) { this.vuTronc = true; this.dire(undefined, "Un tronc : touche pour sauter !", 2.6); }
      this.ents.push({ type: sp.type, voie: sp.voie, larg: sp.larg, d, ph: rnd() * 6, v: Math.floor(rnd() * 3) });
    }
  }
  intervalle() {
    const n = this.nivEff() - 1, base = this.pb ? Math.max(0.4, 0.82 - 0.05 * n) : Math.max(0.6, 1.05 - 0.05 * n);
    return base * (this.flux === "frustration" ? 1.25 : this.flux === "ennui" ? 0.9 : 1) * (this.temps === "orage" ? 0.92 : 1);
  }

  // ------------------------------------------------------------ fin de partie
  mesure(cle: string) {
    switch (cle) {
      case "fleurs": return this.fleurs; case "metres": return this.dist; case "rochers": return this.rochers;
      case "serie": return this.serieMax; case "brume": return this.brumeFleurs; case "precieux": return this.precieux;
      case "savoir": return this.tuteur.juste; case "pluie": return this.pluieFleurs; case "frole": return this.frole; case "sauts": return this.sauts; case "zoizo": return this.zoizo; default: return 0;
    }
  }
  fin() {
    if (this.fini) return; this.fini = true; this.nettoie();
    const sc = this.score, e = etoiles3(sc, PALIERS);
    const b = P.bilan(sc, { fleurs: this.fleurs, metres: this.dist, rochers: this.rochers, serie: this.serieMax, brume: this.brumeFleurs, precieux: this.precieux, frole: this.frole, sauts: this.sauts, zoizo: this.zoizo, pluie: this.pluieFleurs }, this.c.rnd);
    const lignes = [`${Math.floor(this.dist)} m parcourus, ${this.fleurs} fleur${this.fleurs > 1 ? "s" : ""} jaune${this.fleurs > 1 ? "s" : ""}`];
    if (this.precieux > 0) lignes.push(`${this.precieux} letchi${this.precieux > 1 ? "s" : ""} précieux ramassé${this.precieux > 1 ? "s" : ""}`);
    if (e === 0 && sc < 80) lignes.push("Le sentier est long : retente, tu iras plus loin !");
    else if (e < 3) lignes.push(`Encore ${PALIERS[e as 0 | 1 | 2] - sc} points pour l'étoile suivante !`);
    const exploits = [this.sauts > 0 ? `${this.sauts} saut${this.sauts > 1 ? "s" : ""}` : "", this.frole > 0 ? `${this.frole} frôlement${this.frole > 1 ? "s" : ""}` : "", this.vecu.size > 2 ? `${this.vecu.size - 1} météos traversées` : "", this.vus.size > 0 ? [...this.vus].map((v) => NOMS_FAUNE[v] || v).join(", ") : ""].filter(Boolean);
    if (exploits.length) lignes.push(exploits.join(" · "));
    const tot = this.tuteur.juste + this.tuteur.faux, rate = this.tuteur.rate[0];
    if (tot > 0) lignes.push(`Savoir : ${this.tuteur.juste} bonne${this.tuteur.juste > 1 ? "s" : ""} réponse${this.tuteur.juste > 1 ? "s" : ""} sur ${tot} · carnet ${this.tuteur.maitrise()}/${BANQUE_N}`);
    lignes.push(...b.lignes);
    try { window.dispatchEvent(new CustomEvent("kwfx:savoir", { detail: { jeu: "maido-run", fin: true, juste: this.tuteur.juste, faux: this.tuteur.faux, parTheme: this.tuteur.parTheme } })); } catch { /* rien */ }
    this.c.fin({
      gagne: e > 0, score: sc, etoiles: e, lignes,
      savoir: rate ? { titre: "À retenir : " + rate.r[0], texte: rate.ex } : { titre: b.neuf ? `${b.fait.titre} (nouvelle page du carnet, ${b.nbFaits}/${b.total})` : b.fait.titre, texte: b.fait.texte },
      extra: { ltPartie: Date.now() + "-" + Math.floor(this.c.rnd() * 1e6), ltPrecieux: Math.min(3, this.precieux) },
    });
  }

  // ------------------------------------------------------------ boucle
  maj(dt: number) {
    if (this.fini) return;
    const c = this.c;
    this.t += dt; this.vit = Math.min(this.vitMax, this.vit + dt * this.accel);
    this.frein += ((this.question && this.question.d < 1900 && !this.question.portique?.fait ? 0.55 : 1) - this.frein) * Math.min(1, dt * 2.5);
    const dv = this.vit * dt * this.frein; this.monde += dv; this.dist = this.monde / METRE; this.defile += dv;
    this.pv += (this.voie - this.pv) * Math.min(1, dt * (this.glissant() ? 7 : 14)); this.appui = Math.max(0, this.appui - dt); this.choc = Math.max(0, this.choc - dt);
    if (this.bandeau && !this.questionVisible() && (this.bandeau.vie -= dt) <= 0) this.bandeau = this.fileBande.shift() || null;
    this.coolSaut = Math.max(0, this.coolSaut - dt);
    if (this.air > 0 && (this.air -= dt) <= 0) { this.air = 0; this.coolSaut = 0.1; c.kw.joue("poussiere", this.L / 2 + (this.pv - 1) * this.lw, this.py + 6, { intensite: 0.45 }); }
    // allure : le sentier devient plus exigeant avec la distance (plus vite et plus tôt en mode « problèm »)
    const nv = Math.min(this.pb ? 9 : 5, 1 + Math.floor(this.dist / (this.pb ? 120 : 180)));
    if (nv > this.niv) { this.niv = nv; c.fx.texte(`Allure ${nv}`, this.L / 2, this.hy + 96, "#FFE3A8", 20); c.kw.son("niveau"); }
    // iakwfx (ou, à défaut, notre propre mesure) : trop de chocs récents, le sentier se calme ; trop facile, il se complique
    if ((this.fluxCheck -= dt) <= 0) {
      this.fluxCheck = 1;
      if (this.flux === "flow") {
        const recents = this.chocs.filter((x) => this.t - x < 25).length;
        if (recents >= 2) this.changeFlux("frustration");
        else if (this.serie >= 10 && this.t - (this.chocs.length ? this.chocs[this.chocs.length - 1] : 0) > 45) this.changeFlux("ennui");
      } else if (this.t > this.fluxJusque) this.flux = "flow";
    }
    this.faune(dt, dv);

    // rangées d'obstacles : l'espacement dépend du temps, donc du rythme du joueur
    if ((this.prochaine -= dt) <= 0) { if (!this.question) this.apparait(); this.prochaine = this.intervalle(); }
    // soir qui tombe doucement (s'ajoute à la météo)
    if (this.t > 50 && this.eclairs === 0) { this.eclairs = 1; this.appliqueTemps(false); }

    // météo dynamique
    this.meteo(dt);

    // décor latéral
    for (const o of this.deco) o.d -= dv;
    while (this.deco.length && this.deco[0].d < -F * 0.6) this.deco.shift();
    let loin = this.deco.length ? this.deco[this.deco.length - 1].d : 0;
    while (loin < D_SPAWN + 400) { loin += 90 + c.rnd() * 110; this.ajouteDeco(loin); }

    // objets
    for (const e of this.ents) {
      e.d -= dv;
      if (e.type === "tectec" && !e.vu && e.d < 1100) { e.vu = true; c.kw.son("oiseau"); }
      if (e.envol) { e.envol += dt; continue; }
      if (e.pris) continue;
      const obst = e.type === "roche" || e.type === "tectec" || e.type === "tronc" || e.type === "tangue";
      if (e.type === "portique") {
        if (e.portique && !e.portique.fait && e.d < 40) this.repond(e);
        if (e.d < -60) { e.passe = true; if (this.question === e) this.question = null; }
        continue;
      }
      if (e.d < 60 && e.d > -60) {
        const ecart = Math.abs(this.latence(e) - this.pv), demi = this.demi(e);
        if (ecart < demi) {
          if (e.type === "fleur") this.prendre(e);
          else if (e.type === "letchi") this.attraper(e);
          else if (e.type === "plume") this.prendrePlume(e);
          else if (e.saute) { /* déjà franchi en sautant */ }
          else if (this.envol > 0) { e.saute = true; this.bonus += 3; c.fx.texte("+3", this.L / 2 + (this.pv - 1) * this.lw, this.py - this.lw * 1.6, "#FFF3B0", 16); }
          else if ((e.type === "tronc" || e.type === "tectec" || e.type === "tangue") && this.enAir()) this.sautReussi(e);
          else if (this.choc <= 0) this.heurter(e);
        } else if (obst) e.gap = Math.min(e.gap === undefined ? 9 : e.gap, ecart - demi);
      }
      if (!e.passe && e.d < -60 && !e.pris) {
        e.passe = true;
        if (e.type === "roche") this.rochers++;
        if (obst && !e.saute && e.gap !== undefined && e.gap < 0.28) this.frolement(e);
      }
    }
    this.ents = this.ents.filter((e) => e.d > -F * 0.65 && !e.pris && (!e.envol || e.envol < 1.2));

    this.score = Math.floor(this.dist) + this.bonus + this.precieux * 50;
    // jalons : étoiles, mètres, défi du jour
    const etoiles = etoiles3(this.score, PALIERS);
    if (etoiles > this.etoiles) {
      this.etoiles = etoiles; c.kw.ev("objectif", undefined, undefined, { etat: "atteint" });
      c.fx.etoiles(this.L / 2, this.py - this.lw * 0.9, 18); c.fx.texte(`★ Étoile ${etoiles} !`, this.L / 2, this.hy + 56, "#FFE066", 24); this.hud(true);
    }
    if (this.dist >= this.prochainMetre) { this.prochainMetre += 100; c.kw.ev("objectif", undefined, undefined, { etat: "avance" }); c.fx.texte(`${Math.floor(this.dist)} m`, this.L / 2, this.hy + 56, "#EAF7FF", 20); }
    const prochainEclair = ECLAIRS[this.phrase];
    if (prochainEclair && this.dist >= prochainEclair.m && !this.bandeau) { this.dire("Lé vré !", prochainEclair.texte, 4.2); this.phrase++; }
    if (!this.defiAnnonce && (this.defiCheck -= dt) <= 0) {
      this.defiCheck = 0.5; const d = P.defiDuJour();
      if (!d.fait && this.mesure(d.cle) >= d.cible) { this.defiAnnonce = true; c.kw.ev("objectif", undefined, undefined, { etat: "atteint" }); c.fx.texte("Défi du jour réussi !", this.L / 2, this.hy + 96, "#BFF3A8", 20); }
    }
    this.hud();
  }
  /** Position latérale réelle de l'objet (en voies) : le tec-tec zigzague, un tronc large est centré sur les voies qu'il couvre. */
  // ------------------------------------------------------------ faune réunionnaise (dessinée ici, effets et sons par KwFX)
  vue(nom: string, titre: string, texte: string) {
    if (this.vus.has(nom)) return;
    this.vus.add(nom); this.dire(`Lé vré ! ${titre}`, texte, 4.6);
  }
  faune(dt: number, dv: number) {
    const c = this.c, { L, hy } = this;
    // oiseaux du ciel : paille-en-queue, papangue, et le soir le pétrel de Barau
    if (this.glissant()) this.prochainCiel = Math.max(this.prochainCiel, 2);   // les oiseaux s'abritent sous la pluie
    if ((this.prochainCiel -= dt * (this.temps === "vent" ? 1.7 : 1)) <= 0 && this.oiseaux.length < 2) {
      const rnd = c.rnd, choix: Oiseau["esp"][] = ["paille", "paille"];
      if (this.t > 22) choix.push("papangue");
      if (this.t > 50) choix.push("petrel", "petrel");
      if (this.temps === "vent") choix.push("petrel", "papangue");   // les grands planeurs aiment l'alizé
      const esp = choix[Math.floor(rnd() * choix.length)], sens = rnd() < 0.5 ? 1 : -1;
      const vx = (esp === "petrel" ? 120 : esp === "papangue" ? 62 : 85) * sens;
      this.oiseaux.push({ esp, x: sens > 0 ? -90 : L + 90, y: hy * (0.52 + rnd() * 0.3), vx, ph: rnd() * 6, t: 0, plumes: false });
      this.prochainCiel = 16 + rnd() * 14;
      c.kw.son("oiseau");
      if (esp === "paille") this.vue(esp, "Le paille-en-queue", "Il plane le long des falaises, avec ses deux longs brins blancs.");
      else if (esp === "papangue") this.vue(esp, "Le papangue", "C'est le seul rapace qui niche à La Réunion. Il est protégé.");
      else this.vue(esp, "Le pétrel de Barau", "Il ne niche qu'à La Réunion. Les jeunes se perdent près des lumières.");
    }
    for (const o of this.oiseaux) {
      o.t += dt; o.x += o.vx * dt; o.y += Math.sin(o.t * 0.9 + o.ph) * 8 * dt;
      if (!o.plumes && Math.abs(o.x - L / 2) < 50) { o.plumes = true; c.kw.joue("plumes", o.x, o.y, { intensite: o.esp === "paille" ? 0.55 : 0.3 }); }
    }
    this.oiseaux = this.oiseaux.filter((o) => o.x > -140 && o.x < L + 140);
    // zoizo blan au bord du sentier : ils s'envolent quand on s'approche, surtout si on court sur la voie du bord
    this.sonZoizo = Math.max(0, this.sonZoizo - dt);
    for (const z of this.zoizos) {
      z.d -= dv;
      if (z.parti > 0) z.parti += dt;
      else if (z.d < 320 && z.d > -50 && !this.glissant()) {
        z.parti = 0.0001;
        const s = this.echelle(z.d), x = this.abscisse(1, z.d, s) + z.cote * z.ecart * this.lw * s, y = this.ordonnee(s) - 8;
        c.kw.joue("envolPei", x, y, { intensite: 0.6 });
        if (this.sonZoizo <= 0) { c.kw.son("oiseau"); this.sonZoizo = 0.6; }
        if ((z.cote < 0 && this.pv < 0.75) || (z.cote > 0 && this.pv > 1.25)) {
          this.zoizo++; this.bonus += 4; c.fx.texte("Zoizo blan ! +4", x, y - 40, "#F4F0E6", 18);
          this.vue("zoizo blan", "Le zoizo blan", "Il ne vit qu'à La Réunion. Il est gris ou brun selon l'endroit.");
        }
      }
    }
    this.zoizos = this.zoizos.filter((z) => z.d > -F * 0.6 && z.parti < 1.4);
    // bestiaire du bord du sentier : martin, cardinal, tuit-tuit, gecko, papillon (planches de la bibliothèque Kwélafé)
    for (const b of this.betes) {
      b.d -= dv;
      if (b.parti > 0) b.parti += dt;
      else if (b.d < 230 && b.d > -40 && !this.glissant()) {
        b.parti = 0.0001; const d = BETES[b.esp], s2 = this.echelle(b.d), bx = this.abscisse(1, b.d, s2) + b.cote * b.ecart * this.lw * s2, by = this.ordonnee(s2) - 14;
        c.kw.joue("envolPei", bx, by, { intensite: 0.5 }); if (d.vole && this.sonZoizo <= 0) { c.kw.son("oiseau"); this.sonZoizo = 0.6; }
        if ((b.cote < 0 && this.pv < 0.8) || (b.cote > 0 && this.pv > 1.2)) { this.bonus += 3; c.fx.texte("+3", bx, by - 40, "#F4F0E6", 17); }
        this.vue(b.esp, d.nom, d.txt);
      }
    }
    this.betes = this.betes.filter((b) => b.d > -F * 0.6 && b.parti < 1.8);
    // magie : lucioles qui dansent, sillage doré pendant l'envol et sur les grandes séries
    this.magie += dt; this.luciole -= dt;
    if (this.luciole <= 0) { this.luciole = this.temps === "pluie" || this.temps === "orage" ? 1.6 : 0.7 + c.rnd() * 0.5; c.kw.joue("lusiolPei", c.rnd() * L, hy + (this.H - hy) * (0.15 + c.rnd() * 0.5), { intensite: 0.35 + this.t / 400 }); }
    if (this.envol > 0) {
      this.envol -= dt; this.sonLuc -= dt;
      if (this.sonLuc <= 0) { this.sonLuc = 0.07; c.kw.joue("lusiolPei", this.L / 2 + (this.pv - 1) * this.lw + (c.rnd() - 0.5) * 30, this.py - this.haut - 20, { intensite: 0.7 }); }
      if (this.envol <= 0) { this.envol = 0; c.fx.texte("Atterrissage en douceur", this.L / 2, this.hy + 76, "#EAF7FF", 18); }
    } else if (this.serie >= 8) { this.sonLuc -= dt; if (this.sonLuc <= 0) { this.sonLuc = 0.18; c.kw.joue("lusiolPei", this.L / 2 + (this.pv - 1) * this.lw, this.py - this.lw * 0.6, { intensite: 0.5 }); } }
    this.haut += ((this.envol > 0 ? this.lw * 0.7 : 0) - this.haut) * Math.min(1, dt * 5);
  }
  latence(e: Ent) { return e.type === "tectec" ? e.voie + Math.sin(e.d / 210 + e.ph) * 0.34 : e.voie + ((e.larg || 1) - 1) / 2; }
  demi(e: Ent) { return e.type === "fleur" ? (this.envol > 0 ? 1.4 : 0.62) : e.type === "letchi" || e.type === "plume" ? 0.62 : e.type === "tangue" ? 0.4 : (e.larg || 1) / 2; }

  questionVisible() { const q = this.question; return !!q && !!q.portique && !q.portique.fait && q.d < 1800 && q.d > -40; }
  /** Le coureur franchit le portique : la voie où il se trouve est sa réponse. */
  repond(e: Ent) {
    const c = this.c, P2 = e.portique; if (!P2) return;
    P2.fait = true;
    const voie = borne(Math.round(this.pv), 0, 2), ok = voie === P2.bon, x = this.L / 2 + (this.pv - 1) * this.lw, y = this.py - this.lw * 1.1;
    this.tuteur.repondre(P2.q, ok);
    const th = THEMES_SAVOIR[P2.q.theme];
    try { window.dispatchEvent(new CustomEvent("kwfx:savoir", { detail: { jeu: "maido-run", ok, theme: P2.q.theme, niveau: P2.q.niv } })); } catch { /* rien */ }
    if (ok) {
      const g = 12 + P2.q.niv * 6; this.bonus += g; c.kw.ev("bonne", x, y, { points: g }); c.sons.piece();
      c.fx.texte(`Bravo ! +${g}`, x, y - 30, "#CFF8A8", 24); c.fx.etoiles(x, y, 26); c.kw.joue("petales", x, y, { intensite: 1 }); c.kw.joue("lusiolPei", x, y, { intensite: 1 });
      this.dire(`${th.icone} ${th.nom}`, P2.q.ex, 5.2);
    } else {
      c.kw.joue("lusiolPei", x, y, { intensite: 0.4 }); c.fx.texte("Presque !", x, y - 30, "#FFE3A8", 22);
      this.dire(`${th.icone} La bonne réponse : ${P2.q.r[0]}`, P2.q.ex, 6.4);
    }
    this.hud(true);
  }
  prendrePlume(e: Ent) {
    const c = this.c, x = this.L / 2 + (e.voie - 1) * this.lw, y = this.py - this.lw * 0.6;
    e.pris = true; this.envol = 5.5; this.bonus += 10;
    c.kw.ev("pepite", x, y); c.sons.piece(); c.fx.etoiles(x, y, 30); c.kw.joue("lusiolPei", x, y, { intensite: 1 }); c.kw.joue("envolPei", x, y, { intensite: 0.8 });
    c.fx.texte("Envol du paille-en-queue !", this.L / 2, this.hy + 76, "#FFF3B0", 22);
    this.vue("paille-plume", "La plume du paille-en-queue", "Le paille-en-queue vole haut le long des falaises. Pendant l'envol, rien ne t'arrête.");
  }
  prendre(e: Ent) {
    const c = this.c, x = this.L / 2 + (e.voie - 1) * this.lw, y = this.py - this.lw * 0.3;
    e.pris = true; this.serie++; this.serieMax = Math.max(this.serieMax, this.serie); this.fleurs++;
    const dans = this.temps === "brume" && this.brumeAlpha > 0.2; if (dans) this.brumeFleurs++;
    if (this.glissant()) this.pluieFleurs++;
    const mult = this.multiplicateur(), g = Math.round(10 * mult * this.coefFleur()); this.bonus += g;
    c.kw.ev("bonne", x, y, { points: g }); c.sons.pop(Math.min(this.serie, 8));
    c.kw.joue("petales", x, y, { intensite: 0.4 }); c.fx.texte(`+${g}`, x, y - 36, "#ffe066", 22);
    if (this.serie === 8 || this.serie === 16) c.kw.comboMax(x, y - 20, "OTÉ !");
    else if (this.serie % 5 === 0) c.kw.ev("combo", x, y, { n: this.serie });
    if (this.serie === 15 && this.coeurs < this.coeursMax) { this.coeurs++; c.fx.texte("+1 cœur !", x, y - 70, "#FFD0C0", 22); this.hud(true); }
  }
  sautReussi(e: Ent) {
    const c = this.c, x = this.L / 2 + (this.pv - 1) * this.lw, y = this.py - this.lw * 0.9;
    e.saute = true; this.sauts++; this.bonus += 8; c.kw.ev("bonne", x, y, { points: 8 }); c.fx.texte("Bien sauté ! +8", x, y - 24, "#CFF3FF", 19);
  }
  frolement(e: Ent) {
    const c = this.c, x = this.L / 2 + (this.pv - 1) * this.lw, y = this.py - this.lw * 0.6;
    this.frole++; this.bonus += 5; c.kw.eclat(x, y, "#BFF3FF", 100, 340); c.sons.swoosh(); c.fx.texte("Frôlé ! +5", x, y - 34, "#BFF3FF", 19);
    void e;
  }
  attraper(e: Ent) {
    const c = this.c, x = this.L / 2 + (e.voie - 1) * this.lw, y = this.py - this.lw * 0.4;
    e.pris = true; this.precieux++;
    c.kw.ev("letchi", x, y, { n: 1 }); c.kw.ev("pepite", x, y); c.sons.piece(); c.kw.joue("koudminPei", x, y, { intensite: 0.7 });
    c.fx.texte("Letchi précieux ! +50", x, y - 46, "#FFD0D6", 22); c.fx.etoiles(x, y, 16);
  }
  heurter(e: Ent) {
    const c = this.c, x = this.L / 2 + (this.pv - 1) * this.lw, y = this.py - this.lw * 0.4;
    this.coeurs--; this.serie = 0; this.choc = 0.9; this.chocs.push(this.t); this.vit = Math.max(this.pb ? 520 : 420, this.vit * 0.82);
    if (e.type === "tectec") e.envol = 0.01; else e.pris = true;
    c.kw.ev("erreur", x, y, { grave: true }); c.fx.secouer(0.3); c.sons.mauvais();
    c.kw.onoma(e.type === "tectec" ? "TEC !" : "PAF !", x, y - 30, 0.6);
    const mots = ["Aïe, courage !", "Doucement !", "Ça va aller !"];
    c.fx.texte(this.coeurs > 0 ? mots[Math.floor(c.rnd() * mots.length)] : "Beau parcours !", x, y - 62, "#ffd0c0", 22);
    this.hud(true);
    if (this.coeurs <= 0) this.fin();
  }

  // ------------------------------------------------------------ reprise d'une partie interrompue
  instantane() {
    return {
      t: this.t, vit: this.vit, monde: this.monde, fleurs: this.fleurs, serie: this.serie, serieMax: this.serieMax, rochers: this.rochers, brumeFleurs: this.brumeFleurs, precieux: this.precieux,
      biome: this.biome, voie: this.voie, coeurs: this.coeurs, brume: this.brume, brumeDans: this.brumeDans, prochaine: this.prochaine, libre: this.libre, nbLetchis: this.nbLetchis, prochainLetchi: this.prochainLetchi,
      etoiles: this.etoiles, prochainMetre: this.prochainMetre, phrase: this.phrase, defiAnnonce: this.defiAnnonce,
      bonus: this.bonus, sauts: this.sauts, frole: this.frole, zoizo: this.zoizo, niv: this.niv, aideDonnee: this.aideDonnee, vus: [...this.vus], temps: this.temps, tempsReste: this.tempsReste, vecu: [...this.vecu], pluieFleurs: this.pluieFleurs,
      ents: this.ents.filter((e) => !e.pris && !e.envol).slice(0, 40).map((e) => ({ type: e.type, voie: e.voie, larg: e.larg || 1, d: e.d, ph: e.ph, v: e.v })),
    };
  }
  restaurer(etat: unknown) {
    const s = etat as ReturnType<Maido["instantane"]>;
    if (!s || typeof s !== "object") return;
    const n = (v: unknown, d: number) => (typeof v === "number" && isFinite(v) ? v : d);
    this.t = n(s.t, 0); this.vit = borne(n(s.vit, this.vit), 200, this.vitMax); this.monde = Math.max(0, n(s.monde, 0)); this.dist = this.monde / METRE;
    this.fleurs = Math.max(0, n(s.fleurs, 0)); this.serie = Math.max(0, n(s.serie, 0)); this.serieMax = Math.max(0, n(s.serieMax, 0)); this.rochers = Math.max(0, n(s.rochers, 0));
    this.brumeFleurs = Math.max(0, n(s.brumeFleurs, 0)); this.precieux = borne(n(s.precieux, 0), 0, 3);
    this.voie = borne(Math.round(n(s.voie, 1)), 0, 2); this.pv = this.voie;
    this.coeurs = borne(Math.round(n(s.coeurs, this.coeursMax)), 1, this.coeursMax);
    this.brumeDans = 0;
    this.prochaine = n(s.prochaine, 0.9); this.libre = borne(Math.round(n(s.libre, 1)), 0, 2);
    this.nbLetchis = borne(Math.round(n(s.nbLetchis, 0)), 0, 3); this.prochainLetchi = n(s.prochainLetchi, this.t + 20);
    this.etoiles = borne(Math.round(n(s.etoiles, 0)), 0, 3); this.prochainMetre = n(s.prochainMetre, 100); this.phrase = borne(Math.round(n(s.phrase, 0)), 0, ECLAIRS.length);
    this.defiAnnonce = !!s.defiAnnonce;
    this.ents = Array.isArray(s.ents) ? s.ents.filter((e) => e && ["roche", "tectec", "fleur", "letchi", "tronc", "tangue", "plume"].includes(e.type)).map((e) => ({ type: e.type, voie: borne(Math.round(n(e.voie, 1)), 0, 2), larg: borne(Math.round(n((e as { larg?: number }).larg, 1)), 1, 3), d: n(e.d, D_SPAWN), ph: n(e.ph, 0), v: Math.floor(n(e.v, 0)) % 3 })) : [];
    this.bonus = Math.max(0, n(s.bonus, this.fleurs * 10)); this.sauts = Math.max(0, n(s.sauts, 0)); this.frole = Math.max(0, n(s.frole, 0)); this.zoizo = Math.max(0, n(s.zoizo, 0));
    this.niv = borne(Math.round(n(s.niv, 1)), 1, 9); this.aideDonnee = !!s.aideDonnee; this.file = []; this.fileBande = []; this.flux = "flow"; this.air = 0;
    this.vus = new Set(Array.isArray(s.vus) ? s.vus.filter((v) => typeof v === "string").slice(0, 8) : []); this.oiseaux = []; this.prochainCiel = 6;
    this.biome = borne(Math.round(n((s as { biome?: number }).biome, 0)), 0, BIOMES.length - 1); this.bandeau = null; this.question = null; this.envol = 0; this.haut = 0; this.betes = []; this.prochainPortique = this.t + 8; this.prochainePlume = this.t + 20; this.remplirDeco(); this.score = Math.floor(this.dist) + this.bonus + this.precieux * 50;
    this.eclairs = this.t > 50 ? 1 : 0;
    const T: Temps[] = ["soleil", "vent", "brume", "pluie", "orage"];
    this.temps = T.includes(s.temps as Temps) ? (s.temps as Temps) : "soleil"; this.tempsReste = Math.max(3, n(s.tempsReste, 8)); this.annonce = false; this.suivant = null; this.avert = 0; this.arc = 0;
    this.vecu = new Set(Array.isArray(s.vecu) ? (s.vecu as unknown[]).filter((v): v is Temps => T.includes(v as Temps)) : ["soleil"]); this.vecu.add(this.temps); this.pluieFleurs = Math.max(0, n(s.pluieFleurs, 0));
    this.brumeAlpha = this.temps === "brume" ? 0.5 : 0; this.pluieAlpha = this.glissant() ? 1 : 0; this.appliqueTemps(false);
    this.dire(undefined, "On repart ! Glisse pour changer de voie, touche pour sauter", 2.6);
    this.hud(true);
  }
  detruire() { this.fini = true; this.nettoie(); this.ents = []; this.deco = []; this.oiseaux = []; this.zoizos = []; this.betes = []; this.file = []; }

  // ------------------------------------------------------------ dessin
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H, hy, py, lw } = this, S = lutins();
    const ton = borne((this.t - 50) / 60, 0, 1);
    this.ciel(ctx, ton);
    this.sol(ctx, ton);
    // décor latéral, du plus loin au plus proche
    for (let i = this.deco.length - 1; i >= 0; i--) {
      const o = this.deco[i], s = this.echelle(o.d); if (o.d > D_SPAWN + 300) continue;
      const y = this.ordonnee(s), x = L / 2 + this.courbe(o.d, s) + o.cote * o.ecart * lw * s;
      const sp = S.deco[o.v], k = (lw * 1.15 / sp.w) * s * (o.v === 2 ? 1.2 : o.v === 0 ? 1.35 : o.v === 4 ? 1.5 : o.v === 5 ? 1.3 : 1);
      ctx.globalAlpha = borne((s - 0.1) * 6, 0, 1);
      ctx.drawImage(sp.cv, x - (sp.w * k) / 2, y - sp.h * k * 0.94, sp.w * k, sp.h * k);
    }
    ctx.globalAlpha = 1;
    for (let i = this.betes.length - 1; i >= 0; i--) this.beteDessin(ctx, this.betes[i]);
    if (!this.glissant()) for (let i = this.zoizos.length - 1; i >= 0; i--) this.zoizoDessin(ctx, this.zoizos[i]);
    // objets (loin puis proche), le coureur au milieu
    const tri = this.ents.slice().sort((a, b) => b.d - a.d);
    let coureurFait = false;
    for (const e of tri) {
      if (!coureurFait && e.d <= 0) { this.coureur(ctx); coureurFait = true; }
      this.objet(ctx, e, S);
    }
    if (!coureurFait) this.coureur(ctx);
    ctx.globalAlpha = 1;
    // brume des Hauts : voile doux et nuages qui traversent
    if (this.brumeAlpha > 0.01) {
      const f = ctx.createRadialGradient(L / 2, py, lw * 0.6, L / 2, py, Math.max(L, H) * 0.75);
      f.addColorStop(0, "rgba(234,242,245,0)"); f.addColorStop(0.4, `rgba(234,242,245,${this.brumeAlpha * 0.55})`); f.addColorStop(1, `rgba(234,242,245,${this.brumeAlpha * 0.9})`);
      ctx.fillStyle = f; ctx.fillRect(0, 0, L, H);
      for (let i = 0; i < 4; i++) {
        const x = ((this.t * (14 + i * 5) + i * 230) % (L + 360)) - 180, y = hy + (H - hy) * (0.2 + i * 0.22);
        ctx.globalAlpha = this.brumeAlpha * 0.7; ctx.drawImage(S.nuage.cv, x, y, 260, 95);
      }
      ctx.globalAlpha = 1;
    }
    if (this.pluieAlpha > 0.01) { ctx.fillStyle = `rgba(48,68,86,${0.2 * this.pluieAlpha})`; ctx.fillRect(0, 0, L, H); }
    if (this.avert > 0) { const a = 0.35 * Math.min(1, this.avert / 0.3); ctx.fillStyle = `rgba(221,243,255,${a})`; ctx.fillRect(this.avertDir > 0 ? L - 6 : 0, hy, 6, H - hy); }
    if (ton > 0) { ctx.fillStyle = `rgba(255,140,60,${0.1 * ton})`; ctx.fillRect(0, 0, L, H); }
    if (this.serie >= 3) texteContour(ctx, `Série ×${this.serie}`, L / 2 + (this.pv - 1) * lw, py - lw * 1.45, Math.min(18, lw * 0.18), "#ffe066");
    this.bandeauDessin(ctx); this.questionDessin(ctx);
  }

  ciel(ctx: CanvasRenderingContext2D, ton: number) {
    const { L, hy } = this, S = lutins();
    const g = ctx.createLinearGradient(0, 0, 0, hy + 10);
    const gr = this.pluieAlpha * 0.65;
    const ciel3 = (a: string, b: string, k: number) => { const m = hex(a), n = hex(b), g = hex("#7d8f9c"); const f = (i: number) => Math.round((m[i] + (n[i] - m[i]) * k) * (1 - gr) + g[i] * gr); return `rgb(${f(0)},${f(1)},${f(2)})`; };
    g.addColorStop(0, ciel3("#4fb3e8", "#3a6aa8", ton)); g.addColorStop(0.62, ciel3("#a7dcf0", "#f0a368", ton)); g.addColorStop(1, ciel3("#f6f3dc", "#ffd9a2", ton));
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, hy + 12);
    const sx = L * 0.78, sy = hy * (0.42 + ton * 0.3), sr = Math.max(46, hy * 0.5);
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 2.2); sg.addColorStop(0, mix("#fff7cc", "#ffd27a", ton)); sg.addColorStop(0.18, "rgba(255,244,190,0.7)"); sg.addColorStop(1, "rgba(255,230,160,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, 0, L, hy + 12);
    this.fondPhotoDessin(ctx, ton, gr);
    this.rayons(ctx, sx, sy, gr);
    // nuages du ciel
    ctx.globalAlpha = 0.85 - ton * 0.25;
    for (let i = 0; i < 4; i++) { const x = (((i * 0.31 + this.t * (0.004 + i * 0.002)) % 1.3) * (L + 240)) - 200; ctx.drawImage(S.nuage.cv, x, hy * (0.1 + i * 0.1), 150 + i * 30, 54 + i * 10); }
    ctx.globalAlpha = 1;
    this.arcEnCiel(ctx);
    for (const o of this.oiseaux) this.oiseauCiel(ctx, o);
    // remparts lointains puis forêt des Hauts, avec la mer de nuages au pied du belvédère
    this.crete(ctx, hy + 4, hy * 0.34, mix("#7c93c9", "#a58bb5", ton), 1.7, 0.0006, 5);
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < 7; i++) { const x = (((i * 0.19 + this.t * 0.003) % 1.15) * (L + 320)) - 220; ctx.drawImage(S.nuage.cv, x, hy - 20 - (i % 2) * 6, 220, 74); }
    ctx.globalAlpha = 1;
    this.crete(ctx, hy + 8, hy * 0.2, mix("#3f8366", "#6a6a6a", ton * 0.6), 3.1, 0.0011, 7);
  }
  crete(ctx: CanvasRenderingContext2D, y: number, h: number, couleur: string, graine: number, vitesse: number, pic: number) {
    const L = this.L, dec = this.monde * vitesse * L + this.courbe(0, 0) * 0;
    ctx.fillStyle = couleur; ctx.beginPath(); ctx.moveTo(0, y + 4);
    for (let x = -20; x <= L + 20; x += 14) { const u = (x + dec) / L; ctx.lineTo(x, y - h * (0.5 + 0.5 * Math.sin(u * pic + graine) * Math.cos(u * pic * 0.37 + graine * 2))); }
    ctx.lineTo(L + 20, y + 4); ctx.closePath(); ctx.fill();
  }

  sol(ctx: CanvasRenderingContext2D, ton: number) {
    const { L, H, hy, lw } = this;
    ctx.fillStyle = mix("#4f9a3f", "#4a7a3a", ton); ctx.fillRect(0, hy, L, H - hy);
    const k0 = Math.floor(this.monde / SEG) - 2, kMax = k0 + Math.ceil((D_SPAWN + 600) / SEG) + 3;
    const herbe = [mix("#58a844", "#547f3d", ton), mix("#4d9a3c", "#4b7437", ton)];
    const terre = [mix("#5d4036", "#56473a", ton), mix("#684a3d", "#5f4e40", ton)];
    for (let k = kMax; k >= k0; k--) {
      const d0 = k * SEG - this.monde, d1 = d0 + SEG;
      if (d0 > D_SPAWN + 800) continue;
      const s0 = this.echelle(d0), s1 = this.echelle(d1), y0 = this.ordonnee(s0), y1 = this.ordonnee(s1);
      if (y0 <= hy - 1 || y1 > H + 80 && y0 > H + 80) continue;
      const c0 = this.courbe(d0, s0), c1 = this.courbe(d1, s1), cx = L / 2, par = ((k % 2) + 2) % 2;
      // bande d'herbe
      ctx.fillStyle = herbe[par]; ctx.fillRect(0, y1, L, Math.max(1, y0 - y1 + 1));
      // sentier de terre volcanique
      const pl0 = cx + c0 - 1.75 * lw * s0, pr0 = cx + c0 + 1.75 * lw * s0, pl1 = cx + c1 - 1.75 * lw * s1, pr1 = cx + c1 + 1.75 * lw * s1;
      ctx.fillStyle = "rgba(30,60,26,0.5)"; ctx.beginPath(); ctx.moveTo(pl0 - 0.22 * lw * s0, y0); ctx.lineTo(pl1 - 0.22 * lw * s1, y1); ctx.lineTo(pr1 + 0.22 * lw * s1, y1); ctx.lineTo(pr0 + 0.22 * lw * s0, y0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = terre[par]; ctx.beginPath(); ctx.moveTo(pl0, y0); ctx.lineTo(pl1, y1); ctx.lineTo(pr1, y1); ctx.lineTo(pr0, y0); ctx.closePath(); ctx.fill();
      // deux pistes plus claires entre les voies, discrètes
      ctx.fillStyle = "rgba(255,226,196,0.1)";
      for (const v of [-0.5, 0.5]) {
        const a0 = cx + c0 + v * lw * s0, a1 = cx + c1 + v * lw * s1, e0 = 0.05 * lw * s0, e1 = 0.05 * lw * s1;
        ctx.beginPath(); ctx.moveTo(a0 - e0, y0); ctx.lineTo(a1 - e1, y1); ctx.lineTo(a1 + e1, y1); ctx.lineTo(a0 + e0, y0); ctx.closePath(); ctx.fill();
      }
    }
    // brume de distance : le sentier se perd dans l'air des Hauts
    const f = ctx.createLinearGradient(0, hy, 0, hy + (this.py - hy) * 0.55);
    f.addColorStop(0, mix("#f1f0dc", "#f4cf9c", ton)); f.addColorStop(1, "rgba(241,240,220,0)");
    ctx.fillStyle = f; ctx.fillRect(0, hy, L, (this.py - hy) * 0.55);
  }

  objet(ctx: CanvasRenderingContext2D, e: Ent, S: Lutins) {
    if (e.d > D_SPAWN + 200) return;
    const s = this.echelle(e.d), y = this.ordonnee(s), lw = this.lw;
    const x = this.abscisse(this.latence(e), e.d, s);
    const a = borne((s - 0.1) * 6, 0, 1); ctx.globalAlpha = a;
    if (e.type === "tronc") {
      const w = lw * (e.larg || 1) * s * 0.98, h = Math.max(6, lw * 0.36 * s), x0 = x - w / 2, y0 = y - h;
      ctx.fillStyle = "rgba(30,18,10,0.28)"; ctx.beginPath(); ctx.ellipse(x, y + 1, w * 0.5, h * 0.22, 0, 0, 7); ctx.fill();
      const g = ctx.createLinearGradient(0, y0, 0, y); g.addColorStop(0, "#8a6548"); g.addColorStop(1, "#4a3224");
      ctx.fillStyle = g; arrondi(ctx, x0, y0, w, h, h * 0.45); ctx.fill();
      ctx.fillStyle = "rgba(95,150,70,0.55)"; arrondi(ctx, x0 + w * 0.12, y0 - h * 0.04, w * 0.4, h * 0.22, h * 0.1); ctx.fill();
      ctx.strokeStyle = "rgba(40,24,14,0.35)"; ctx.lineWidth = Math.max(1, h * 0.05); ctx.beginPath(); ctx.moveTo(x0 + w * 0.2, y0 + h * 0.5); ctx.lineTo(x0 + w * 0.8, y0 + h * 0.42); ctx.stroke();
      ctx.fillStyle = "#d5b088"; ctx.beginPath(); ctx.ellipse(x0 + h * 0.3, y0 + h / 2, h * 0.24, h * 0.42, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x0 + w - h * 0.3, y0 + h / 2, h * 0.24, h * 0.42, 0, 0, 7); ctx.fill();
    } else if (e.type === "roche") {
      const sp = S.roches[e.v % 3], k = ((lw * 0.78) / sp.w) * s;
      ctx.drawImage(sp.cv, x - (sp.w * k) / 2, y - sp.h * k * 0.9, sp.w * k, sp.h * k);
    } else if (e.type === "fleur") {
      const sp = S.fleur, k = ((lw * 0.62) / sp.w) * s * (1 + 0.05 * Math.sin(this.t * 4 + e.ph)), h = sp.h * k;
      ctx.drawImage(sp.cv, x - (sp.w * k) / 2, y - h * 0.85, sp.w * k, h);
    } else if (e.type === "letchi") {
      const r = lw * 0.42 * s, bob = Math.sin(this.t * 5) * r * 0.08, cy = y - r * 1.15 + bob;
      ctx.drawImage(S.lueur.cv, x - r * 2, cy - r * 2, r * 4, r * 4);
      const im = this.c.img("letchi-reel");
      if (im && im.complete && im.naturalWidth > 0) ctx.drawImage(im, x - r, cy - r, r * 2, r * 2);
      else { ctx.fillStyle = "#E8283A"; ctx.beginPath(); ctx.arc(x, cy, r * 0.8, 0, 7); ctx.fill(); }
    } else if (e.type === "portique") {
      this.portiqueDessin(ctx, e);
    } else if (e.type === "tangue") {
      const im = this.c.img("b-tang"), w = lw * 0.78 * s;
      ctx.fillStyle = "rgba(30,20,12,0.25)"; ctx.beginPath(); ctx.ellipse(x, y + 2 * s, w * 0.42, lw * 0.05 * s, 0, 0, 7); ctx.fill();
      if (im && im.complete && im.naturalWidth > 0) { const h = (w * im.naturalHeight) / im.naturalWidth, bob = Math.abs(Math.sin(this.t * 9 + e.ph)) * lw * 0.04 * s; ctx.drawImage(im, x - w / 2, y - h * 0.92 - bob, w, h); }
      else { ctx.fillStyle = "#8b6a4a"; ctx.beginPath(); ctx.ellipse(x, y - w * 0.25, w * 0.4, w * 0.25, 0, 0, 7); ctx.fill(); }
    } else if (e.type === "plume") {
      const r = lw * 0.5 * s, cy = y - r * 1.5 + Math.sin(this.t * 4 + e.ph) * r * 0.12;
      ctx.drawImage(S.lueur.cv, x - r * 2.2, cy - r * 2.2, r * 4.4, r * 4.4);
      ctx.save(); ctx.translate(x, cy); ctx.rotate(-0.5 + Math.sin(this.t * 3) * 0.12); ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = "#FFD86B"; ctx.lineWidth = Math.max(1, r * 0.06);
      ctx.beginPath(); ctx.moveTo(0, r * 1.1); ctx.quadraticCurveTo(r * 0.7, 0, 0, -r * 1.1); ctx.quadraticCurveTo(-r * 0.7, 0, 0, r * 1.1); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, r * 1.2); ctx.lineTo(0, -r * 1.0); ctx.stroke(); ctx.restore();
    } else {
      const aile = Math.sin(this.t * 22 + e.ph) > 0 ? 1 : 0, sp = S.tec[aile], k = ((lw * 0.7) / sp.w) * s;
      const saut = e.envol ? e.envol * 520 * s : Math.abs(Math.sin(this.t * 7 + e.ph)) * lw * 0.12 * s;
      if (!e.envol) { ctx.fillStyle = "rgba(30,20,12,0.22)"; ctx.beginPath(); ctx.ellipse(x, y + 2 * s, lw * 0.2 * s, lw * 0.05 * s, 0, 0, 7); ctx.fill(); }
      ctx.globalAlpha = a * (e.envol ? Math.max(0, 1 - e.envol * 0.85) : 1);
      ctx.drawImage(sp.cv, x - (sp.w * k) / 2, y - sp.h * k * 0.92 - saut, sp.w * k, sp.h * k);
    }
    ctx.globalAlpha = 1;
  }

  /** Le coureur, vu de dos : casquette jaune, t-shirt rouge flamboyant, sac à dos bleu océan. */
  coureur(ctx: CanvasRenderingContext2D) {
    const { py, lw } = this, k = Math.max(0.55, Math.min(lw * 0.0092, 1.1)), px = this.L / 2 + (this.pv - 1) * lw;
    if (this.choc > 0 && Math.floor(this.t * 14) % 2 === 0) return;
    const haut = this.hauteurSaut() + this.haut, ph = this.t * 12, bob = haut > 0 ? 0 : Math.abs(Math.sin(ph)) * 4, incl = borne((this.voie - this.pv) * 0.22, -0.3, 0.3);
    ctx.fillStyle = `rgba(30,18,10,${0.3 * (1 - Math.min(0.6, haut / (this.lw * 1.4)))})`; ctx.beginPath(); ctx.ellipse(px, py + 4, 26 * k * (1 - Math.min(0.4, haut / (this.lw * 2))), 7 * k, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(px, py - bob * k - haut); ctx.scale(k, k); ctx.rotate(incl);
    ctx.lineCap = "round";
    if (this.envol > 0) {   // ailes blanches du paille-en-queue et deux longs brins derrière
      const bat = Math.sin(this.t * 14) * 0.35, clig = this.envol < 1.5 && Math.floor(this.t * 10) % 2 === 0;
      ctx.save(); ctx.globalAlpha = clig ? 0.45 : 1; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-3, -50); ctx.quadraticCurveTo(-8, -20, -14, 18); ctx.moveTo(3, -50); ctx.quadraticCurveTo(10, -16, 18, 22); ctx.stroke();
      for (const cote of [-1, 1]) { ctx.save(); ctx.translate(cote * 12, -58); ctx.rotate(cote * (0.5 + bat)); ctx.fillStyle = "rgba(255,255,255,0.95)"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(cote * 34, -34, cote * 62, -8); ctx.quadraticCurveTo(cote * 36, -6, 0, 6); ctx.closePath(); ctx.fill(); ctx.restore(); }
      ctx.restore();
    }
    // jambes
    for (const cote of [-1, 1]) {
      const sw = Math.sin(ph + (cote > 0 ? Math.PI : 0)), lift = Math.max(0, sw) * 12;
      ctx.strokeStyle = "#2b3a55"; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(cote * 7, -36); ctx.lineTo(cote * 8, -17 - lift * 0.4); ctx.stroke();
      ctx.strokeStyle = "#b9784f"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cote * 8, -17 - lift * 0.4); ctx.lineTo(cote * 8 + sw * 3, -5 - lift); ctx.stroke();
      ctx.fillStyle = "#f1ece2"; ctx.beginPath(); ctx.ellipse(cote * 8 + sw * 3, -3 - lift, 8, 4.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#2a2f3a"; ctx.beginPath(); ctx.ellipse(cote * 8 + sw * 3, -6 - lift, 8, 4, 0, 0, 7); ctx.fill();
    }
    // bras qui balancent
    for (const cote of [-1, 1]) {
      const sw = Math.sin(ph + (cote > 0 ? 0 : Math.PI));
      ctx.strokeStyle = "#b9784f"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cote * 16, -62); ctx.lineTo(cote * 22, -44 + sw * 6); ctx.stroke();
    }
    // t-shirt et sac à dos
    ctx.fillStyle = "#d83a2b"; arrondi(ctx, -16, -70, 32, 38, 10); ctx.fill();
    ctx.fillStyle = "#2b6cb0"; arrondi(ctx, -12, -66, 24, 28, 8); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.22)"; arrondi(ctx, -9, -63, 8, 20, 4); ctx.fill();
    ctx.strokeStyle = "#1f4f86"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-8, -48); ctx.lineTo(8, -48); ctx.stroke();
    // tête : cheveux sombres et casquette
    ctx.fillStyle = "#b9784f"; ctx.beginPath(); ctx.arc(0, -80, 11, 0, 7); ctx.fill();
    ctx.fillStyle = "#2a1a12"; ctx.beginPath(); ctx.arc(0, -79, 11.5, 0.05 * Math.PI, 0.95 * Math.PI); ctx.fill();
    ctx.fillStyle = "#f6c431"; ctx.beginPath(); ctx.arc(0, -83, 11.5, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e2a91c"; ctx.fillRect(-11.5, -84, 23, 2.5);
    ctx.restore();
  }

  /** Oiseaux du ciel, dessinés au trait : le paille-en-queue (brins blancs), le papangue (grandes ailes sombres), le pétrel de Barau (ailes fines, ventre clair). */
  /** Arc-en-ciel après l'averse : il s'efface doucement. */
  arcEnCiel(ctx: CanvasRenderingContext2D) {
    if (this.arc <= 0) return;
    const { L, hy } = this, a = Math.min(1, this.arc / 2) * Math.min(1, (8 - this.arc) / 1.2) * 0.5, cx = L * 0.3, cy = hy * 1.05, r = Math.min(L * 0.5, hy * 1.5);
    const cols = ["#E8564A", "#F2A03D", "#F5DE5A", "#6CC173", "#4FA6D8", "#7A6FD0"];
    ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.lineWidth = Math.max(3, r * 0.045);
    cols.forEach((col, i) => { ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r - i * ctx.lineWidth, Math.PI, 0); ctx.stroke(); });
    ctx.restore();
  }
  oiseauCiel(ctx: CanvasRenderingContext2D, o: Oiseau) {
    const k = Math.max(0.8, Math.min(1.5, this.hy / 150)), vit = o.esp === "papangue" ? 2.2 : o.esp === "petrel" ? 4 : 5.5;
    const bat = o.esp === "papangue" ? 0.25 + 0.12 * Math.sin(o.t * vit + o.ph) : Math.sin(o.t * vit + o.ph) * 0.55;
    const soir = borne((this.t - 50) / 60, 0, 1);
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(Math.sign(o.vx) * k, k); ctx.lineCap = "round";
    const aile = (long: number, large: number, f: string) => {
      for (const cote of [-1, 1]) {
        ctx.save(); ctx.rotate(bat * cote * -1); ctx.fillStyle = f; ctx.beginPath();
        ctx.moveTo(-2, 0); ctx.quadraticCurveTo(-long * 0.4, -large * cote, -long, -large * 0.35 * cote - 2); ctx.quadraticCurveTo(-long * 0.45, large * 0.1 * cote, 8, 0); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    };
    if (o.esp === "paille") {
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-14, 1); ctx.quadraticCurveTo(-48, 5, -78, 9); ctx.moveTo(-14, 2); ctx.quadraticCurveTo(-46, 10, -74, 16); ctx.stroke();
      aile(26, 18, "#FFFFFF"); ctx.fillStyle = "#222"; ctx.beginPath(); ctx.ellipse(-24, -1, 3, 1.4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.ellipse(0, 0, 17, 5.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#F2B91E"; ctx.beginPath(); ctx.moveTo(15, -1.5); ctx.lineTo(24, 0.2); ctx.lineTo(15, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#1c1c1c"; ctx.beginPath(); ctx.ellipse(12, -1.4, 3.4, 1.1, 0, 0, 7); ctx.fill();
    } else if (o.esp === "papangue") {
      aile(44, 22, mix("#4b392b", "#2c241f", soir)); ctx.fillStyle = mix("#5b4636", "#33291f", soir); ctx.beginPath(); ctx.ellipse(0, 0, 18, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = mix("#4b392b", "#2c241f", soir); ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(-40, -1); ctx.lineTo(-40, 5); ctx.lineTo(-14, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#e9dcc6"; ctx.beginPath(); ctx.ellipse(2, 2, 9, 2.4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#3a2e24"; ctx.beginPath(); ctx.arc(17, -1, 4, 0, 7); ctx.fill(); ctx.fillStyle = "#e0b21c"; ctx.fillRect(20, -1, 3.5, 1.6);
    } else {
      aile(36, 16, "#2f3c4a"); ctx.fillStyle = "#2f3c4a"; ctx.beginPath(); ctx.ellipse(0, -1, 14, 4.4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#f3efe6"; ctx.beginPath(); ctx.ellipse(1, 1.4, 11, 2.6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#2f3c4a"; ctx.beginPath(); ctx.arc(14, -1.5, 3.2, 0, 7); ctx.fill(); ctx.fillStyle = "#171c22"; ctx.fillRect(16, -2, 4, 1.3);
    }
    ctx.restore();
  }
  /** Portique du savoir : trois panneaux, un par voie, chacun porte une réponse. */
  portiqueDessin(ctx: CanvasRenderingContext2D, e: Ent) {
    const P2 = e.portique; if (!P2) return;
    const s = this.echelle(e.d), y = this.ordonnee(s), lw = this.lw, cols = ["#1E8FA8", "#D9792B", "#7A56B8"];
    for (let v = 0; v < 3; v++) {
      const x = this.abscisse(v, e.d, s), w = lw * 0.92 * s, h = lw * 0.62 * s, top = y - lw * 1.75 * s, juste = P2.fait && v === P2.bon;
      ctx.fillStyle = "rgba(30,18,10,0.25)"; ctx.beginPath(); ctx.ellipse(x, y + 1, w * 0.5, lw * 0.05 * s, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "#5a4231"; ctx.lineWidth = Math.max(2, lw * 0.07 * s); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x - w * 0.38, y); ctx.lineTo(x - w * 0.38, top + h); ctx.moveTo(x + w * 0.38, y); ctx.lineTo(x + w * 0.38, top + h); ctx.stroke();
      ctx.fillStyle = juste ? "#46B05A" : cols[v]; arrondi(ctx, x - w / 2, top, w, h, Math.max(3, h * 0.2)); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = Math.max(1, lw * 0.025 * s); ctx.stroke();
      const fs = Math.max(7, lw * 0.15 * s); ctx.font = `800 ${fs}px ${POLICE}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const lignes = coupe(ctx, P2.rep[v], w * 0.86).slice(0, 3), lh = fs * 1.12; ctx.fillStyle = "#fff";
      lignes.forEach((l, i) => ctx.fillText(l, x, top + h / 2 + (i - (lignes.length - 1) / 2) * lh));
    }
  }
  /** Boîte de question en haut de l'écran pendant qu'on approche du portique. */
  questionDessin(ctx: CanvasRenderingContext2D) {
    const q = this.question; if (!q || !q.portique || !this.questionVisible()) return;
    const { L, H } = this, P2 = q.portique, th = THEMES_SAVOIR[P2.q.theme];
    const a = Math.min(1, (1800 - q.d) / 250); ctx.save(); ctx.globalAlpha = Math.max(0, a);
    // petit écran en paysage : la question se pose à gauche du sentier pour ne pas cacher les panneaux ; sinon, en haut
    const bord = L / 2 - this.lw * 1.6 - 12, lateral = L > H && H < 520 && bord >= 190;
    const maxW = lateral ? Math.min(300, bord - 28) : Math.min(L - 56, 440), x = lateral ? 28 : (L - maxW) / 2, base = Math.max(140, this.hy + 6);
    ctx.font = `800 15px ${POLICE}`; const lignes = coupe(ctx, `${th.icone} ${P2.q.q}`, maxW - 28), h = 14 + lignes.length * 20;
    ctx.fillStyle = "rgba(20,34,46,0.86)"; arrondi(ctx, x, base, maxW, h, 14); ctx.fill(); ctx.strokeStyle = "rgba(120,220,255,0.9)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff";
    lignes.forEach((l, i) => ctx.fillText(l, x + maxW / 2, base + 17 + i * 20));
    ctx.restore();
  }
  beteDessin(ctx: CanvasRenderingContext2D, b: Bete) {
    if (b.d > D_SPAWN + 200) return;
    const d = BETES[b.esp], im = this.c.img(d.img); if (!im || !im.complete || im.naturalWidth <= 0) return;
    const s = this.echelle(b.d), y0 = this.ordonnee(s), a = borne((s - 0.1) * 6, 0, 1) * (b.parti > 0 ? Math.max(0, 1 - b.parti * 0.6) : 1);
    if (a <= 0.02) return;
    const w = this.lw * AIRE[b.esp] * 1.5 * s, h = (w * im.naturalHeight) / im.naturalWidth, p = b.parti, vol = p > 0;
    const x = this.abscisse(1, b.d, s) + b.cote * b.ecart * this.lw * s + (vol ? b.cote * p * 170 * s : 0), y = y0 - (vol ? (d.vole ? p * 200 * s : 0) : 0) - Math.abs(Math.sin(this.t * 3 + b.ph)) * 2 * s;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(b.cote < 0 ? 1 : -1, 1);
    if (!vol) { ctx.fillStyle = "rgba(30,20,12,0.22)"; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.34, w * 0.06, 0, 0, 7); ctx.fill(); }
    ctx.rotate(vol ? -0.25 : 0); ctx.drawImage(im, -w / 2, -h * 0.94, w, h); ctx.restore();
  }
  /** Rayons de lumière à travers les nuages : un voile doré qui respire. */
  rayons(ctx: CanvasRenderingContext2D, sx: number, sy: number, gr: number) {
    if (gr > 0.5) return; const { L, hy } = this;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      const a0 = 1.75 + i * 0.16 + Math.sin(this.t * 0.2 + i) * 0.03, w = 0.05 + (i % 3) * 0.02, al = (0.05 + 0.03 * Math.sin(this.t * 0.7 + i * 1.7)) * (1 - gr * 2);
      const g = ctx.createLinearGradient(sx, sy, sx + Math.cos(a0) * L, sy + Math.sin(a0) * L); g.addColorStop(0, `rgba(255,240,180,${al})`); g.addColorStop(1, "rgba(255,240,180,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a0 - w) * L * 1.2, sy + Math.sin(a0 - w) * L * 1.2); ctx.lineTo(sx + Math.cos(a0 + w) * L * 1.2, sy + Math.sin(a0 + w) * L * 1.2); ctx.closePath(); ctx.fill();
    }
    ctx.restore(); void hy;
  }
  /** Fond photographique (bibliothèque Kwélafé) retravaillé : ton chaud, fondu vers le ciel, mis en cache. */
  fondPhotoDessin(ctx: CanvasRenderingContext2D, ton: number, gr: number) {
    const im = this.c.img(BIOMES[this.biome].photo); if (!im || !im.complete || im.naturalWidth <= 0) return;
    const { L, hy } = this, cle = `${L}|${hy}|${this.biome}`, hh = Math.round(hy + 12);
    if (!this.fondPhoto || this.fondPhotoCle !== cle) {
      const cv = document.createElement("canvas"); cv.width = Math.round(L * 1.2); cv.height = hh; const g = cv.getContext("2d"); if (!g) return;
      const k = Math.max(cv.width / im.naturalWidth, (hh * 1.1) / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
      g.drawImage(im, (cv.width - w) / 2, hh - h * 0.88, w, h);
      g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(255,196,120,0.16)"; g.fillRect(0, 0, cv.width, hh);   // retouche : lumière chaude
      g.globalCompositeOperation = "destination-in"; const m = g.createLinearGradient(0, 0, 0, hh); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(0.42, "rgba(0,0,0,0.85)"); m.addColorStop(1, "rgba(0,0,0,1)"); g.fillStyle = m; g.fillRect(0, 0, cv.width, hh);
      this.fondPhoto = cv; this.fondPhotoCle = cle;
    }
    ctx.save(); ctx.globalAlpha = (0.62 - ton * 0.22) * (1 - gr * 0.5); ctx.drawImage(this.fondPhoto, -L * 0.1 + Math.sin(this.t * 0.04) * L * 0.04, 0); ctx.restore();
  }
  /** Zoizo blan au sol (gris et brun, croupion blanc) ; à l'envol, ils partent en diagonale vers le haut. */
  zoizoDessin(ctx: CanvasRenderingContext2D, z: Zoizo) {
    if (z.d > D_SPAWN + 200) return;
    const s = this.echelle(z.d), y0 = this.ordonnee(s), a = borne((s - 0.1) * 6, 0, 1) * (z.parti > 0 ? Math.max(0, 1 - z.parti * 0.75) : 1);
    if (a <= 0.02) return;
    const x0 = this.abscisse(1, z.d, s) + z.cote * z.ecart * this.lw * s, u = Math.max(0.35, this.lw * 0.0075) * s * 1.7;
    ctx.save(); ctx.globalAlpha = a;
    for (let i = 0; i < z.n; i++) {
      const dx = (i - (z.n - 1) / 2) * 20 * u + (i % 2) * 6 * u, vol = z.parti > 0, p = z.parti;
      const x = x0 + dx + (vol ? z.cote * p * 190 * s * (0.8 + i * 0.25) : 0), y = y0 - 4 * u - (vol ? p * 150 * s * (0.8 + i * 0.3) : 0) + (!vol && Math.sin(this.t * 6 + z.ph + i) > 0.92 ? -2 * u : 0);
      ctx.save(); ctx.translate(x, y); ctx.scale(u * (z.cote < 0 ? 1 : -1), u);
      ctx.fillStyle = "#8c8279"; ctx.beginPath(); ctx.ellipse(0, -6, 9, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#6f655c"; ctx.beginPath(); ctx.ellipse(-3, -6, 5, 3.4, vol ? -0.7 + Math.sin(this.t * 40 + i) * 0.5 : -0.2, 0, 7); ctx.fill();
      ctx.fillStyle = "#f3efe6"; ctx.beginPath(); ctx.ellipse(-9, -5, 2.6, 2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#a79d93"; ctx.beginPath(); ctx.arc(8, -10, 4.2, 0, 7); ctx.fill();
      ctx.fillStyle = "#1d1814"; ctx.beginPath(); ctx.arc(9.6, -10.6, 0.9, 0, 7); ctx.fill(); ctx.fillRect(11.6, -10.2, 3.4, 1);
      ctx.restore();
    }
    ctx.restore();
  }

  bandeauDessin(ctx: CanvasRenderingContext2D) {
    const b = this.bandeau; if (!b || this.questionVisible()) return;
    const { L } = this, a = Math.min(1, b.vie * 2.5, (b.max - b.vie) * 4);
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.font = `800 15px ${POLICE}`;
    const maxW = Math.min(L - 56, 420), lignes = coupe(ctx, b.texte, maxW - 32), h = (b.titre ? 22 : 0) + lignes.length * 20 + 18;
    const w = Math.min(maxW, Math.max(...lignes.map((l) => ctx.measureText(l).width), b.titre ? 70 : 0) + 34), x = (L - w) / 2, y = Math.max(142, this.hy + 8);
    ctx.fillStyle = "rgba(20,34,46,0.78)"; arrondi(ctx, x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = b.titre ? "rgba(255,210,63,0.85)" : "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    let ty = y + 17;
    if (b.titre) { ctx.fillStyle = "#FFD23F"; ctx.font = `800 15px ${POLICE}`; ctx.fillText(b.titre, L / 2, ty); ty += 22; }
    ctx.fillStyle = "#fff"; ctx.font = `700 15px ${POLICE}`;
    lignes.forEach((l, i) => ctx.fillText(l, L / 2, ty + i * 20));
    ctx.restore();
  }
}

const def: DefJeu = {
  id: "maido-run",
  titre: "Maïdo Run",
  accroche: "Cours sur les sentiers du Maïdo et apprends La Réunion en chemin.",
  regles: ["Glisse le doigt pour changer de voie. Touche pour sauter.", "Évite les rochers, saute les troncs et les tangues.", "Aux portiques, cours dans la voie de la bonne réponse."],
  modes: {
    trankil: ["Glisse le doigt pour changer de voie. Touche pour sauter.", "Cinq cœurs, une allure douce.", "Le ciel change : brume, pluie, alizé."],
    probleme: ["Trois cœurs et l'allure monte vite.", "Frôle les obstacles et enchaîne les séries.", "Brume et orage : fleurs doubles, mais rafales et sentier glissant."],
  },
  themeFx: "reunion",
  iakwfx: true,
  niveaux: 0,
  etoilesFin: true,
  theme: THEMES.jardin,
  // photo du Maïdo de la bibliothèque Kwélafé : affiche du menu, recadrée sur l'aiguille rocheuse et la vallée
  images: {
    "fond:maido-run": "/kwelafe/lieux-carte/maido.webp", "letchi-reel": "/jeux/reunion/letchi-reel.webp",
    "b-martin": "/jeux/gardiens/martin.webp", "b-cardinal": "/jeux/gardiens/cardinal.webp", "b-tuittuit": "/jeux/gardiens/tuittuit.webp", "b-gecko": "/jeux/gardiens/geckohauts.webp", "b-papiyon": "/jeux/gardiens/papiyon.webp", "b-tang": "/jeux/gardiens/tang.webp",
    "ph-mafate": "/kwelafe/lieux-photos/mafate.webp", "ph-cilaos": "/kwelafe/lieux-photos/cilaos.webp",
  },
  fondHaut: (_L, H, h) => -(h - H) * 0.3,
  fondZoom: 1,
  creer: (c, n) => new Maido(c, n),
  progression: P.progression,
};
export default def;
