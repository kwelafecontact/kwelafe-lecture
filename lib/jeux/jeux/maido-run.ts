// Maïdo Run : course sans fin sur les sentiers du Maïdo, vue de derrière, en perspective.
// On change de voie d'un glissé, on évite les tec-tec, on ramasse les fleurs jaunes (le mille-pertuis des Hauts).
// La brume des Hauts descend de temps en temps : fleurs doublées. Un letchi précieux apparaît parfois : il rejoint ton total de letchis.
// Rien n'est tiré d'une image inventée : décor et personnages sont dessinés ici, les fruits viennent de la bibliothèque (letchi-or).
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, borne, coupe } from "../commun/action-pei";
import { imageFiche, echelleAnimal, ficheAuHasard, ficheParId, lireCollection, ecrireCollection, N_BIBLIOTHEQUE, CAT_NOM, CAT_COULEUR, type Fiche } from "../commun/bibliotheque-pei";
import { batimentSprite, genreAuHasard, FICHE_BATIMENT, VARIANTES, controleConformite, type GenreBat } from "../commun/batiments-pei";
import { lireVoix, arreterVoix, preparerVoix } from "../commun/voix-jeu";
import { Tuteur, BANQUE, THEMES as THEMES_SAVOIR, type Question } from "./maido-savoir";
import { ordonneTour, N_COMMUNES, ETAPES, N_ETAPES, LONG, FIN_M, ETOILE_A, HAUTS, CARREFOURS, CAR_M, CAR_LONG, MON_M, type Etape, type Mon } from "./tour-ile-communes";
import { cadencePrecieux } from "../commun/cadence-precieux";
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
const ECLAIRS: { m: number; texte: string }[] = [];
const DEFIS = [
  { txt: "Ramasse 12 fleurs jaunes", cle: "fleurs", cible: 12 },
  { txt: "Cours 400 mètres", cle: "metres", cible: 400 },
  { txt: "Fais 8 fleurs d'affilée", cle: "serie", cible: 8 },
  { txt: "Ramasse 8 fleurs dans la brume", cle: "brume", cible: 8 },
  { txt: "Attrape 1 letchi précieux", cle: "precieux", cible: 1 },
  { txt: "Réponds juste à 3 questions", cle: "savoir", cible: 3 },
  { txt: "Ramasse 6 fleurs sous la pluie", cle: "pluie", cible: 6 },
  { txt: "Frôle 6 obstacles", cle: "frole", cible: 6 },
  { txt: "Saute 5 obstacles", cle: "sauts", cible: 5 },
  { txt: "Réveille 6 zoizo blan", cle: "zoizo", cible: 6 },
  { txt: "Arrive à Saint-Benoît", cle: "communes", cible: 6 },
  { txt: "Arrive à Saint-Pierre", cle: "communes", cible: 11 },
  { txt: "Boucle le tour de l'île", cle: "communes", cible: N_ETAPES },
];
const NOMS_FAUNE: Record<string, string> = { paille: "paille-en-queue", papangue: "papangue", petrel: "pétrel de Barau", "zoizo blan": "zoizo blan", "paille-plume": "plume du paille-en-queue", tangue: "tangue", martin: "martin", cardinal: "cardinal", tuittuit: "tuit-tuit", gecko: "gecko vert", papiyon: "papillon" };
const P = creerProgression("maido-run", "Carnet du tour de l'île", DEFIS, [...FAITS, ...ETAPES.slice(0, N_ETAPES - 1).map((e) => ({ titre: `${e.nom} : ${e.lieu}`, texte: e.fait }))], "🏝️");

// ---------------------------------------------------------------------------
// Géométrie : projection simple en perspective. d = distance devant le coureur (unités du monde), 0 au niveau du coureur.
// ---------------------------------------------------------------------------
const F = 520, D_DECO = 6200, D_SPAWN = 2500, SEG = 120, METRE = 110, DUREE_SAUT = 0.62;
const POLICE = "Nunito, system-ui, sans-serif";

// Pont KwFX V7.5 : lumière, brume, eau, vent et pulsations du noyau moderne. Sans lui, le jeu se dessine comme avant.
/* eslint-disable @typescript-eslint/no-explicit-any */
const kw75 = (): any => (globalThis as any).Kw75;
const VENT_MS: Record<string, number> = { soleil: 2.5, vent: 9, brume: 1.5, pluie: 5, orage: 14 };
function chargePont() {
  if (typeof document === "undefined") return;
  if (kw75()) { kw75().charger(); return; }
  if (document.getElementById("kw75-pont")) return;
  const sc = document.createElement("script"); sc.id = "kw75-pont"; sc.src = "/jeux-3d/commun/kwfx-v75/kw75-pont.js?v=75"; sc.async = true;
  sc.onload = () => kw75()?.charger(); document.head.appendChild(sc);
}

// Bruit de valeur fractal (0 à 1) pour des reliefs lointains naturels, sans arêtes régulières
const lisse = (t: number) => t * t * (3 - 2 * t);
function bruit1(x: number, g: number): number { const i = Math.floor(x), f = lisse(x - i); return graineBruit(i, g) * (1 - f) + graineBruit(i + 1, g) * f; }
function fbm1(x: number, g: number, oct = 4): number { let a = 0.5, t = 0, f = 1, n = 0; for (let o = 0; o < oct; o++) { t += bruit1(x * f, g + o * 17) * a; n += a; a *= 0.5; f *= 2.1; } return t / n; }
const rgbDe = (c: string): number[] => { const m = c.match(/rgba?\(([^)]+)\)/); return m ? m[1].split(",").slice(0, 3).map((v) => parseFloat(v)) : hex(c); };
const mixRgb = (c: string, rgb: number[], k: number) => { const x = rgbDe(c); return `rgb(${Math.round(x[0] + (rgb[0] * 255 - x[0]) * k)},${Math.round(x[1] + (rgb[1] * 255 - x[1]) * k)},${Math.round(x[2] + (rgb[2] * 255 - x[2]) * k)})`; };
const mix2 = (c: string, h2: string, k: number) => { const x = rgbDe(c), y = hex(h2); return `rgb(${Math.round(x[0] + (y[0] - x[0]) * k)},${Math.round(x[1] + (y[1] - x[1]) * k)},${Math.round(x[2] + (y[2] - x[2]) * k)})`; };
const css255 = (c: number[]) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b); return `rgb(${Math.round(x[0] + (y[0] - x[0]) * k)},${Math.round(x[1] + (y[1] - x[1]) * k)},${Math.round(x[2] + (y[2] - x[2]) * k)})`; };
const graineBruit = (i: number, g: number) => { const s = Math.sin(i * 127.1 + g * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------------------
// Sprites dessinés une seule fois (rochers, fleur jaune, tec-tec, végétation des Hauts)
// ---------------------------------------------------------------------------
type Lutin = { cv: HTMLCanvasElement; w: number; h: number };
type Lutins = { fleur: Lutin; tec: [Lutin, Lutin]; lueur: Lutin; nuage: Lutin; deco: Lutin[] };
let LUTINS: Lutins | null = null;

function fabrique(w: number, h: number, dessin: (c: CanvasRenderingContext2D) => void): Lutin {
  const cv = document.createElement("canvas"); const k = 2;
  cv.width = w * k; cv.height = h * k;
  const c = cv.getContext("2d")!; c.scale(k, k); dessin(c);
  return { cv, w, h };
}
const cercle = (c: CanvasRenderingContext2D, x: number, y: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const ovale = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, f: string, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };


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
    } else if (variante === 6) { // cocotier
      palme(c, 70, 138, 118, 16);
    } else if (variante === 7) { // canne à sucre : tiges, longues feuilles, flèche pâle
      for (let i = 0; i < 8; i++) {
        const x0 = 34 + i * 12, xt = x0 + (i - 3.5) * 4, yt = 40 + (i % 3) * 9;
        c.strokeStyle = i % 2 ? "#9bb43e" : "#86a238"; c.lineWidth = 4.6; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, 138); c.lineTo(xt, yt); c.stroke();
        c.strokeStyle = "rgba(60,80,20,0.4)"; c.lineWidth = 1; for (let k = 1; k < 6; k++) { const y = 138 - k * ((138 - yt) / 6); c.beginPath(); c.moveTo(x0 - 3 + (xt - x0) * (k / 6), y); c.lineTo(x0 + 3 + (xt - x0) * (k / 6), y); c.stroke(); }
        for (let k = 0; k < 3; k++) { const d = k % 2 ? 1 : -1; c.strokeStyle = k % 2 ? "#4f9a38" : "#5fae44"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(xt, yt + k * 6); c.quadraticCurveTo(xt + d * 24, yt - 12 + k * 6, xt + d * 38, yt + 22 + k * 8); c.stroke(); }
      }
      ovale(c, 78, 38, 8, 14, "rgba(214,200,236,0.9)", 0.2);
    } else if (variante === 8) { // filao
      filao(c, 75, 138, 128);
    } else if (variante === 10) { // ravenale (arbre du voyageur) : éventail de grandes palmes
      c.strokeStyle = "#6a5236"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(75, 138); c.lineTo(75, 70); c.stroke();
      for (let i = 0; i < 11; i++) {
        const a = -Math.PI * 0.94 + (i / 10) * Math.PI * 0.88, ex = 75 + Math.cos(a) * 64, ey = 70 + Math.sin(a) * 62;
        c.strokeStyle = "#3f7d3a"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(75, 72); c.lineTo(75 + (ex - 75) * 0.62, 72 + (ey - 72) * 0.62); c.stroke();
        c.save(); c.translate(75 + (ex - 75) * 0.62, 72 + (ey - 72) * 0.62); c.rotate(a + Math.PI / 2); ovale(c, 0, -(14 + (i % 3) * 2), 7.5, 26, i % 2 ? "#4f9d48" : "#46903f"); c.restore();
      }
    } else if (variante === 11) { // hibiscus : buisson dense semé de fleurs rouges
      for (let i = 0; i < 12; i++) cercle(c, 38 + graineBruit(i, 31) * 74, 82 + graineBruit(i, 32) * 34 - (i % 3) * 14, 20 + graineBruit(i, 33) * 12, i % 2 ? "#2f7a40" : "#2a6a38");
      for (let i = 0; i < 16; i++) { const x = 30 + graineBruit(i, 34) * 90, y = 50 + graineBruit(i, 35) * 72; cercle(c, x, y, 7.5, "#d92b3a"); cercle(c, x, y, 4.2, "#ff5a5a"); cercle(c, x, y, 1.6, "#ffe066"); }
    } else if (variante === 12) { // anthuriums : larges feuilles en cœur et spathes rouges
      for (let i = 0; i < 7; i++) { const x = 28 + i * 16, y = 96 - (i % 3) * 8; c.strokeStyle = "#3a7d3c"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, 138); c.lineTo(x + (i - 3) * 3, y); c.stroke(); ovale(c, x + (i - 3) * 3, y - 10, 12, 16, i % 2 ? "#3f8a44" : "#357a3c", (i - 3) * 0.12); }
      for (let i = 0; i < 4; i++) { const x = 44 + i * 22, y = 72 + (i % 2) * 8; c.strokeStyle = "#4b8a3c"; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, 130); c.lineTo(x, y + 8); c.stroke(); ovale(c, x, y, 7, 10, "#d4202d", 0.2); ovale(c, x + 1, y + 6, 1.8, 7, "#f6d66a"); }
    } else if (variante === 13) { // herbe haute : touffe de lames
      for (let i = 0; i < 22; i++) { const x0 = 30 + graineBruit(i, 41) * 90, h = 30 + graineBruit(i, 42) * 42, d = (graineBruit(i, 43) - 0.5) * 34; c.strokeStyle = i % 3 ? "#5fae44" : "#4a9a3c"; c.lineWidth = 2.2; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, 138); c.quadraticCurveTo(x0 + d * 0.3, 138 - h * 0.6, x0 + d, 138 - h); c.stroke(); }
      for (let i = 0; i < 5; i++) cercle(c, 40 + graineBruit(i, 44) * 70, 96 + graineBruit(i, 45) * 24, 2.4, i % 2 ? "#ffd84a" : "#fff");
    } else if (variante === 9) { // basalte, lichen et touffe verte
      poly(c, [[20, 138], [34, 100], [70, 84], [96, 104], [104, 138]], "#3a3436"); poly(c, [[70, 138], [86, 108], [118, 96], [140, 124], [142, 138]], "#2f2a2c"); poly(c, [[34, 100], [70, 84], [62, 106]], "rgba(255,255,255,0.14)");
      ovale(c, 56, 90, 12, 4, "#7aa05a"); ovale(c, 120, 100, 10, 3.4, "#6f9650");
      for (let i = 0; i < 8; i++) { const a = -Math.PI + (i / 7) * Math.PI; c.strokeStyle = i % 2 ? "#4f9b4a" : "#3f8641"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(100, 136); c.quadraticCurveTo(100 + Math.cos(a) * 12, 136 + Math.sin(a) * 18, 100 + Math.cos(a) * 24, 136 + Math.sin(a) * 20 + 6); c.stroke(); }
    } else { // buisson de fleurs jaunes
      for (let i = 0; i < 9; i++) cercle(c, 36 + graineBruit(i, 12) * 78, 96 + graineBruit(i, 13) * 24 - (i % 3) * 14, 20 + graineBruit(i, 14) * 10, i % 2 ? "#3a7a42" : "#2f6b3a");
      for (let i = 0; i < 18; i++) { const x = 30 + graineBruit(i, 15) * 90, y = 56 + graineBruit(i, 16) * 60; cercle(c, x, y, 5, "#FFD21F"); cercle(c, x, y, 2, "#F6A800"); }
    }
  });
}

// ---------------------------------------------------------------------------
// Monuments du tour de l'île : un par commune, dessinés une seule fois (300 x 220, le sol est à y = 210)
// ---------------------------------------------------------------------------
const poly = (c: CanvasRenderingContext2D, pts: [number, number][], f: string) => { c.fillStyle = f; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
function palme(c: CanvasRenderingContext2D, x: number, y: number, h: number, pen: number) {
  c.strokeStyle = "#6b4a30"; c.lineWidth = h * 0.06; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + pen * 0.2, y - h * 0.55, x + pen, y - h); c.stroke();
  const tx = x + pen, ty = y - h;
  for (let i = 0; i < 9; i++) { const a = -Math.PI + (i / 8) * Math.PI; c.strokeStyle = i % 2 ? "#3f8f3f" : "#2f7a35"; c.lineWidth = h * 0.05; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * h * 0.3, ty + Math.sin(a) * h * 0.3 - h * 0.1, tx + Math.cos(a) * h * 0.52, ty + Math.sin(a) * h * 0.3 + h * 0.2); c.stroke(); }
  cercle(c, tx - 3, ty + 4, h * 0.035, "#6b4a30"); cercle(c, tx + 3, ty + 5, h * 0.035, "#7a5638");
}
function filao(c: CanvasRenderingContext2D, x: number, y: number, h: number) {
  c.strokeStyle = "#5a4636"; c.lineWidth = h * 0.05; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3, y - h * 0.6); c.stroke();
  for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + (graineBruit(i, 31) - 0.5) * 2.6, r = h * (0.18 + graineBruit(i, 32) * 0.3); c.strokeStyle = i % 3 ? "#5f9a60" : "#477f4e"; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x + 3, y - h * (0.35 + graineBruit(i, 33) * 0.4)); c.lineTo(x + 3 + Math.cos(a) * r, y - h * 0.65 + Math.sin(a) * r * 0.9); c.stroke(); }
}
function monumentLutin(m: Mon): Lutin {
  return fabrique(300, 220, (c) => {
    c.fillStyle = "rgba(20,14,8,0.25)"; c.beginPath(); c.ellipse(150, 210, 138, 9, 0, 0, 7); c.fill();
    if (m === "canons") { // le Barachois : mur de pierre, deux canons tournés vers la mer, un palmier
      poly(c, [[22, 205], [22, 150], [278, 150], [278, 205]], "#8f8a80"); poly(c, [[16, 150], [16, 140], [284, 140], [284, 150]], "#aaa396");
      for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? "#7d7870" : "#85807a"; c.fillRect(34 + i * 36, 156, 22, 14); }
      for (const cx of [105, 215]) {
        c.save(); c.translate(cx, 128); c.rotate(-0.1); c.fillStyle = "#6e3f2f"; arrondi(c, -38, -9, 84, 18, 8); c.fill(); c.fillStyle = "#8a4e38"; c.fillRect(34, -11, 8, 22); c.fillStyle = "rgba(255,255,255,0.25)"; c.fillRect(-30, -7, 70, 3); c.restore();
        cercle(c, cx - 8, 140, 15, "#5d4128"); cercle(c, cx - 8, 140, 7, "#7a5736"); cercle(c, cx - 8, 140, 2.5, "#2c1e12");
      }
      palme(c, 38, 205, 150, 24);
    } else if (m === "tour") { // l'aéroport : tour de contrôle et avion
      poly(c, [[196, 205], [204, 70], [236, 70], [244, 205]], "#c9ced2"); c.fillStyle = "#9aa2a8"; c.fillRect(205, 100, 30, 3); c.fillRect(205, 140, 30, 3);
      poly(c, [[192, 70], [248, 70], [240, 42], [200, 42]], "#3c4a56"); poly(c, [[198, 66], [242, 66], [237, 48], [203, 48]], "#8fd1ea"); c.fillStyle = "#c33"; c.fillRect(218, 26, 3, 16);
      ovale(c, 90, 178, 74, 14, "#f4f5f6"); poly(c, [[24, 176], [8, 138], [34, 138], [52, 170]], "#f4f5f6"); poly(c, [[20, 150], [10, 138], [30, 138]], "#d63a3a");
      poly(c, [[70, 180], [128, 204], [138, 204], [104, 176]], "#d9dcde"); for (let i = 0; i < 9; i++) cercle(c, 56 + i * 10, 174, 2.4, "#6a8fa6"); c.fillStyle = "#3a6ea5"; c.fillRect(40, 183, 98, 3);
    } else if (m === "phare") { // le phare de Bel-Air
      poly(c, [[112, 206], [188, 206], [172, 58], [128, 58]], "#f2efe6"); poly(c, [[150, 58], [172, 58], [188, 206], [150, 206]], "rgba(150,140,125,0.35)");
      c.fillStyle = "#7d7468"; c.fillRect(106, 192, 88, 14); c.fillStyle = "#d9d3c4"; c.fillRect(124, 54, 52, 7);
      c.fillStyle = "#2b2f36"; c.fillRect(128, 28, 44, 28); c.fillStyle = "#ffe27a"; c.fillRect(133, 33, 34, 18); poly(c, [[122, 28], [178, 28], [150, 8]], "#3b3f46");
      const g = c.createRadialGradient(150, 42, 2, 150, 42, 70); g.addColorStop(0, "rgba(255,240,150,0.7)"); g.addColorStop(1, "rgba(255,240,150,0)"); c.fillStyle = g; c.fillRect(70, 0, 160, 110);
      c.fillStyle = "#6b5f52"; arrondi(c, 140, 172, 20, 34, 9); c.fill();
    } else if (m === "temple") { // le temple tamoul : gopuram en étages colorés
      c.fillStyle = "#e9d7aa"; c.fillRect(60, 160, 180, 46); c.fillStyle = "#9b5a2d"; c.fillRect(60, 160, 180, 6); c.fillStyle = "#4a2a1a"; arrondi(c, 134, 172, 32, 34, 14); c.fill();
      const cols = ["#d94a6a", "#f2c14e", "#3aa6b9", "#7ac36a", "#e8743b", "#8e5ac8"];
      for (let i = 0; i < 6; i++) { const w = 150 - i * 22, y = 160 - (i + 1) * 21; c.fillStyle = cols[i]; c.fillRect(150 - w / 2, y, w, 20); c.fillStyle = "rgba(255,255,255,0.45)"; for (let k = 0; k < w / 16; k++) c.fillRect(150 - w / 2 + 5 + k * 16, y + 6, 6, 9); c.fillStyle = "rgba(60,30,10,0.35)"; c.fillRect(150 - w / 2, y + 18, w, 2); }
      poly(c, [[138, 34], [162, 34], [150, 8]], "#f2c14e"); cercle(c, 150, 6, 3, "#fff1b0");
    } else if (m === "vanille") { // Bras-Panon : treille de vanille, gousses vertes qui pendent
      c.strokeStyle = "#6b4a30"; c.lineWidth = 7; c.beginPath(); c.moveTo(40, 208); c.lineTo(40, 40); c.moveTo(260, 208); c.lineTo(260, 40); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(40, 52); c.quadraticCurveTo(150, 70, 260, 52); c.stroke();
      for (let i = 0; i < 22; i++) ovale(c, 50 + graineBruit(i, 41) * 200, 50 + graineBruit(i, 42) * 28, 15, 6, i % 2 ? "#3f8a40" : "#2f7035", graineBruit(i, 43) - 0.5);
      for (let i = 0; i < 14; i++) { const x = 56 + i * 14 + graineBruit(i, 44) * 6; c.strokeStyle = i % 2 ? "#587a2c" : "#4a6a26"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(x, 68); c.quadraticCurveTo(x + 4, 100, x + 1, 120 + graineBruit(i, 45) * 22); c.stroke(); }
      for (const [x, y] of [[88, 60], [190, 62], [232, 58]]) { for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; ovale(c, x + Math.cos(a) * 6, y + Math.sin(a) * 6, 6, 2.6, "#f1e6a0", a); } cercle(c, x, y, 2.6, "#e0a73a"); }
      c.fillStyle = "#7a5233"; c.fillRect(100, 176, 100, 8); c.fillRect(106, 184, 5, 24); c.fillRect(189, 184, 5, 24);
      for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? "#2b1a10" : "#3a2418"; arrondi(c, 106 + i * 10, 166, 7, 10, 3); c.fill(); }
    } else if (m === "cascade") { // Saint-Benoît : cascade des pluies de l'est
      poly(c, [[34, 206], [52, 70], [118, 44], [182, 52], [250, 84], [270, 206]], "#4a4540"); poly(c, [[52, 70], [118, 44], [118, 120], [60, 140]], "rgba(255,255,255,0.1)");
      for (const [x, w, a] of [[120, 14, 0.9], [146, 22, 0.95], [178, 12, 0.85]] as const) { const g = c.createLinearGradient(0, 48, 0, 190); g.addColorStop(0, `rgba(240,250,255,${a})`); g.addColorStop(1, `rgba(220,240,250,${a * 0.6})`); c.fillStyle = g; c.fillRect(x, 48, w, 145); }
      ovale(c, 150, 200, 96, 12, "rgba(120,190,215,0.85)"); ovale(c, 150, 190, 40, 8, "rgba(255,255,255,0.7)");
      for (let i = 0; i < 12; i++) ovale(c, 30 + graineBruit(i, 51) * 240, 150 + graineBruit(i, 52) * 55, 20, 8, i % 2 ? "#2f7a3a" : "#3d8a45", graineBruit(i, 53) - 0.5);
    } else if (m === "eglise") { // Notre-Dame-des-Laves, cernée de lave noire
      c.fillStyle = "#f0c4ac"; c.fillRect(88, 110, 124, 96); c.fillStyle = "#e3a98e"; c.fillRect(88, 110, 124, 8); c.fillRect(88, 134, 124, 6); poly(c, [[80, 112], [150, 66], [220, 112]], "#b5523f"); c.fillStyle = "#f0c4ac"; c.fillRect(128, 28, 44, 56); poly(c, [[122, 30], [150, 4], [178, 30]], "#b5523f"); for (const x of [100, 188]) { c.fillStyle = "#fff"; arrondi(c, x, 150, 14, 30, 7); c.fill(); } c.fillStyle = "#6a5444"; c.fillRect(140, 38, 20, 22); cercle(c, 150, 90, 10, "#3a2c24"); cercle(c, 150, 90, 6, "#8fd1ea");
      c.fillStyle = "#4a3224"; arrondi(c, 134, 152, 32, 54, 14); c.fill(); c.fillStyle = "#cdbfa5"; for (let i = 0; i < 4; i++) c.fillRect(124 - i * 3, 200 + i * 2 - 8, 52 + i * 6, 3);
      for (let i = 0; i < 9; i++) { const x = 20 + i * 32 + graineBruit(i, 61) * 14, r = 24 + graineBruit(i, 62) * 18; poly(c, [[x - r, 208], [x - r * 0.6, 178 - r * 0.4], [x + r * 0.3, 170 - r * 0.5], [x + r, 208]], i % 2 ? "#2a2523" : "#352e2b"); }
      c.strokeStyle = "rgba(255,120,40,0.65)"; c.lineWidth = 2; c.beginPath(); c.moveTo(40, 204); c.lineTo(70, 198); c.moveTo(220, 205); c.lineTo(262, 199); c.stroke();
    } else if (m === "falaise") { // Cap Méchant : falaises de basalte, vacoa, écume
      poly(c, [[10, 206], [30, 80], [80, 60], [130, 74], [190, 40], [250, 66], [290, 206]], "#3a3436");
      c.strokeStyle = "rgba(255,255,255,0.12)"; c.lineWidth = 2; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(34 + i * 21, 70 + graineBruit(i, 71) * 20); c.lineTo(30 + i * 21, 200); c.stroke(); }
      poly(c, [[30, 80], [80, 60], [130, 74], [110, 92], [60, 96]], "#3f6a3a"); poly(c, [[190, 40], [250, 66], [236, 84], [196, 70]], "#3f6a3a");
      c.strokeStyle = "#5a4231"; c.lineWidth = 3; for (const dx of [-12, 12]) { c.beginPath(); c.moveTo(210 + dx * 0.3, 42); c.lineTo(210 + dx, 66); c.stroke(); }
      for (let i = 0; i < 9; i++) { const a = -Math.PI + (i / 8) * Math.PI; c.strokeStyle = "#4f9b4a"; c.lineWidth = 3; c.beginPath(); c.moveTo(210, 40); c.quadraticCurveTo(210 + Math.cos(a) * 20, 40 + Math.sin(a) * 20 - 4, 210 + Math.cos(a) * 36, 40 + Math.sin(a) * 16 + 10); c.stroke(); }
      c.fillStyle = "rgba(255,255,255,0.8)"; for (let i = 0; i < 12; i++) cercle(c, 20 + i * 24, 204 - (i % 3) * 3, 9 + (i % 2) * 3, "rgba(255,255,255,0.8)");
    } else if (m === "bassin") { // Manapany : bassin de basalte, gecko vert
      for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, x = 150 + Math.cos(a) * 112, y = 178 + Math.sin(a) * 22; ovale(c, x, y, 28 + graineBruit(i, 81) * 12, 17, i % 2 ? "#2c2828" : "#38322f"); }
      ovale(c, 150, 180, 100, 17, "#2f9fc0"); ovale(c, 150, 178, 84, 12, "#5fd0d8"); ovale(c, 120, 176, 22, 3, "rgba(255,255,255,0.55)"); ovale(c, 190, 183, 16, 2.5, "rgba(255,255,255,0.45)");
      ovale(c, 236, 150, 10, 5, "#78d34a"); cercle(c, 246, 148, 4.4, "#8de05a"); cercle(c, 247.5, 147, 1.1, "#143"); c.strokeStyle = "#78d34a"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(228, 150); c.quadraticCurveTo(214, 154, 210, 146); c.stroke();
      c.strokeStyle = "#5a4231"; c.lineWidth = 8; c.beginPath(); c.moveTo(60, 160); c.lineTo(60, 70); c.stroke(); for (let i = 0; i < 10; i++) { const a = -Math.PI + (i / 9) * Math.PI; c.strokeStyle = i % 2 ? "#4f9b4a" : "#3f8641"; c.lineWidth = 5; c.beginPath(); c.moveTo(60, 68); c.quadraticCurveTo(60 + Math.cos(a) * 34, 68 + Math.sin(a) * 30 - 4, 60 + Math.cos(a) * 58, 68 + Math.sin(a) * 26 + 20); c.stroke(); }
    } else if (m === "palmes") { // Grande Anse : cocotiers sur sable blanc
      c.fillStyle = "#efe6c4"; c.beginPath(); c.ellipse(150, 204, 146, 22, 0, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,0.5)"; c.beginPath(); c.ellipse(150, 200, 120, 12, 0, 0, 7); c.fill();
      palme(c, 70, 204, 170, -22); palme(c, 150, 206, 195, 18); palme(c, 232, 204, 150, 26);
      cercle(c, 190, 192, 6, "#d94a6a"); cercle(c, 100, 194, 5, "#f2c14e");
    } else if (m === "marche") { // Saint-Pierre : étals sous les parasols
      const cols = [["#d63a3a", "#fff"], ["#f2b418", "#fff"], ["#2f9a4a", "#fff"]] as const;
      for (let s = 0; s < 3; s++) { const x = 18 + s * 90; c.fillStyle = "#7a5233"; c.fillRect(x + 6, 120, 5, 86); c.fillRect(x + 66, 120, 5, 86); for (let k = 0; k < 6; k++) poly(c, [[x + k * 13, 120], [x + k * 13 + 13, 120], [x + k * 13 + 11, 90], [x + k * 13 + 2, 90]], k % 2 ? cols[s][1] : cols[s][0]); poly(c, [[x - 4, 120], [x + 80, 120], [x + 76, 108], [x, 108]], cols[s][0]); c.fillStyle = "#9a6a3a"; c.fillRect(x, 168, 78, 10); c.fillStyle = "#8a5c32"; c.fillRect(x + 2, 178, 74, 28); for (let i = 0; i < 7; i++) cercle(c, x + 8 + i * 10, 164, 5.4, ["#e8741b", "#c8283a", "#78b83c", "#f2c14e"][(i + s) % 4]); }
    } else if (m === "dune") { // Étang-Salé : dune de sable noir et filaos
      const g = c.createLinearGradient(0, 120, 0, 210); g.addColorStop(0, "#4a4543"); g.addColorStop(1, "#1f1c1b"); c.fillStyle = g; c.beginPath(); c.moveTo(0, 210); c.quadraticCurveTo(80, 100, 170, 140); c.quadraticCurveTo(240, 168, 300, 150); c.lineTo(300, 210); c.fill();
      c.fillStyle = "rgba(255,255,255,0.12)"; c.beginPath(); c.ellipse(110, 134, 50, 5, -0.3, 0, 7); c.fill();
      filao(c, 54, 160, 130); filao(c, 112, 140, 118); filao(c, 236, 170, 118); cercle(c, 30, 196, 4, "#7d776f"); cercle(c, 260, 198, 5, "#6e6760");
    } else if (m === "salines") { // Pointe au Sel : bassins, tas de sel blanc, basalte noir, parapente
      for (let i = 0; i < 7; i++) poly(c, [[10 + i * 42, 206], [24 + i * 42, 182], [58 + i * 42, 182], [70 + i * 42, 206]], i % 2 ? "#e7edf0" : "#d7dfe3");
      poly(c, [[60, 182], [120, 120], [186, 182]], "#f4f7f8"); poly(c, [[120, 120], [186, 182], [140, 182]], "rgba(150,170,185,0.4)"); poly(c, [[170, 182], [214, 138], [262, 182]], "#eaf0f2");
      for (let i = 0; i < 8; i++) poly(c, [[6 + i * 38, 210], [14 + i * 38, 198], [38 + i * 38, 198], [46 + i * 38, 210]], "#26211f");
      ovale(c, 150, 200, 70, 5, "rgba(120,170,200,0.7)");
      c.strokeStyle = "rgba(60,60,60,0.5)"; c.lineWidth = 1; for (const dx of [-30, -10, 10, 30]) { c.beginPath(); c.moveTo(212 + dx, 44); c.lineTo(212, 70); c.stroke(); }
      c.fillStyle = "#e8423a"; c.beginPath(); c.moveTo(176, 46); c.quadraticCurveTo(212, 14, 248, 46); c.lineTo(176, 46); c.fill(); c.fillStyle = "#ffd23f"; c.beginPath(); c.moveTo(194, 40); c.quadraticCurveTo(212, 22, 230, 40); c.lineTo(194, 40); c.fill(); cercle(c, 212, 72, 4, "#2b2f36");
    } else if (m === "usine") { // Saint-Louis : sucrerie du Gol, grande cheminée, fumée blanche, champ de canne
      c.fillStyle = "#b9724f"; c.fillRect(44, 112, 190, 94); poly(c, [[36, 114], [138, 78], [242, 114]], "#8a4f3a");
      c.fillStyle = "#e9d2b0"; for (let i = 0; i < 5; i++) c.fillRect(60 + i * 36, 134, 16, 22);
      c.fillStyle = "#9a9088"; c.fillRect(232, 36, 22, 170); c.fillStyle = "#d8cfc4"; c.fillRect(232, 36, 22, 6); c.fillStyle = "#c33"; c.fillRect(232, 66, 22, 6); c.fillRect(232, 96, 22, 6);
      c.fillStyle = "#7d746c"; c.fillRect(190, 56, 16, 150);
      for (let i = 0; i < 7; i++) cercle(c, 244 + i * 5 - (i % 2) * 8, 30 - i * 11, 11 + i * 3.4, `rgba(255,255,255,${0.85 - i * 0.09})`);
      for (let i = 0; i < 8; i++) { const x = 20 + i * 10; c.strokeStyle = "#3f8a3c"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, 208); c.lineTo(x + (i - 4) * 2, 166); c.stroke(); ovale(c, x + (i - 4) * 2, 164, 11, 3, "#4f9b4a", (i - 4) * 0.2); }
    } else if (m === "foret") { // Les Avirons : grande forêt du Tévelave, tamarins des Hauts et fougères arborescentes
      for (let i = 0; i < 4; i++) { const x = 52 + i * 62, h = 130 + (i % 2) * 36; c.strokeStyle = "#5a4636"; c.lineWidth = 9; c.beginPath(); c.moveTo(x, 208); c.lineTo(x + (i - 1.5) * 4, 208 - h); c.stroke(); ovale(c, x + (i - 1.5) * 4, 200 - h, 54, 17, i % 2 ? "#3f8a44" : "#357c3e"); ovale(c, x + (i - 1.5) * 4 + 18, 208 - h, 34, 11, "#4f9b4a"); }
      for (const fx of [26, 262]) { c.strokeStyle = "#6a5240"; c.lineWidth = 6; c.beginPath(); c.moveTo(fx, 208); c.lineTo(fx, 150); c.stroke(); for (let i = 0; i < 9; i++) { const a = -Math.PI + (i / 8) * Math.PI; c.strokeStyle = "#4f9b4a"; c.lineWidth = 3; c.beginPath(); c.moveTo(fx, 150); c.quadraticCurveTo(fx + Math.cos(a) * 20, 150 + Math.sin(a) * 18 - 4, fx + Math.cos(a) * 34, 150 + Math.sin(a) * 14 + 10); c.stroke(); } }
    } else if (m === "surf") { // Trois-Bassins : vague qui déroule, planche de surf plantée dans le sable
      const g = c.createLinearGradient(0, 100, 0, 210); g.addColorStop(0, "#47c3d6"); g.addColorStop(1, "#1f7fa8"); c.fillStyle = g; c.beginPath(); c.moveTo(0, 210); c.lineTo(0, 150);
      c.quadraticCurveTo(70, 96, 150, 104); c.quadraticCurveTo(200, 110, 214, 150); c.quadraticCurveTo(190, 128, 150, 132); c.quadraticCurveTo(80, 130, 40, 190); c.lineTo(300, 210); c.fill();
      c.fillStyle = "rgba(255,255,255,0.9)"; for (let i = 0; i < 9; i++) cercle(c, 70 + i * 16, 108 + (i % 3) * 5 - Math.abs(i - 4) * 3, 7, "rgba(255,255,255,0.9)");
      ovale(c, 150, 196, 128, 8, "rgba(255,255,255,0.55)");
      c.save(); c.translate(236, 190); c.rotate(-0.12); ovale(c, 0, -50, 17, 62, "#f2c418"); c.fillStyle = "#d63a3a"; c.fillRect(-2, -108, 4, 116); c.restore();
      palme(c, 40, 206, 150, -18);
    } else if (m === "cimetiere") { // cimetière marin : murets blancs, croix, frangipanier
      c.fillStyle = "#f1eee6"; c.fillRect(30, 170, 240, 36); c.fillStyle = "#cfc8b8"; c.fillRect(30, 170, 240, 4);
      for (const x of [56, 112, 214]) { c.fillStyle = "#fbfaf5"; arrondi(c, x, 132, 46, 38, 5); c.fill(); c.fillStyle = "#cfc8b8"; c.fillRect(x + 21, 112, 4, 22); c.fillRect(x + 14, 118, 18, 4); }
      c.fillStyle = "#fbfaf5"; c.fillRect(146, 42, 8, 128); c.fillRect(130, 62, 40, 8);
      c.strokeStyle = "#8a7d70"; c.lineWidth = 7; c.beginPath(); c.moveTo(262, 200); c.quadraticCurveTo(250, 140, 266, 108); c.stroke(); ovale(c, 262, 96, 40, 22, "#4f9b4a");
      for (let i = 0; i < 16; i++) cercle(c, 232 + graineBruit(i, 91) * 60, 82 + graineBruit(i, 92) * 30, 3.6, i % 3 ? "#fffbe8" : "#f8d8e0");
    } else if (m === "grue") { // le Port : portique, conteneurs
      const cs = ["#d94a3a", "#2f7ab5", "#e8a21a", "#3a9a5a", "#8a5ac8"];
      for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) { c.fillStyle = cs[(r * 3 + k) % 5]; c.fillRect(150 + k * 32 + r * 16, 190 - r * 20, 30, 18); c.fillStyle = "rgba(0,0,0,0.25)"; for (let l = 0; l < 5; l++) c.fillRect(153 + k * 32 + r * 16 + l * 5.5, 192 - r * 20, 1.4, 14); }
      c.fillStyle = "#e8742a"; c.fillRect(40, 70, 8, 138); c.fillRect(104, 70, 8, 138); c.fillRect(30, 62, 250, 12); c.fillRect(40, 130, 72, 5); poly(c, [[30, 62], [110, 10], [112, 62]], "#d96420");
      c.strokeStyle = "#333"; c.lineWidth = 2; c.beginPath(); c.moveTo(236, 74); c.lineTo(236, 150); c.stroke(); c.fillStyle = "#2b2f36"; c.fillRect(226, 150, 20, 8); c.fillStyle = "#cfd6db"; c.fillRect(20, 202, 260, 6);
    } else if (m === "lazaret") { // la Grande Chaloupe : long bâtiment bas, volets verts
      c.fillStyle = "#e0c996"; c.fillRect(24, 120, 252, 86); poly(c, [[14, 124], [150, 82], [286, 124]], "#7b6a5a"); c.fillStyle = "rgba(255,255,255,0.12)"; for (let k = 0; k < 14; k++) c.fillRect(30 + k * 18, 100, 3, 24);
      for (let i = 0; i < 6; i++) { const x = 38 + i * 40; c.fillStyle = "#5b8f5a"; c.fillRect(x, 140, 20, 34); c.fillStyle = "#3d6a40"; c.fillRect(x + 9, 140, 2, 34); }
      c.fillStyle = "#6a5240"; c.fillRect(24, 176, 252, 6); for (let i = 0; i < 12; i++) c.fillRect(30 + i * 22, 182, 3, 24); c.fillStyle = "#8a6c52"; c.fillRect(256, 40, 14, 60); poly(c, [[252, 42], [274, 42], [263, 28]], "#6a5240");
    } else { // arche d'arrivée : le Barachois retrouvé
      c.fillStyle = "#e8e2d4"; c.fillRect(30, 70, 20, 138); c.fillRect(250, 70, 20, 138);
      for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#fff" : "#1d1d1d"; c.fillRect(30 + i * 15, 40, 15, 14); c.fillStyle = i % 2 ? "#1d1d1d" : "#fff"; c.fillRect(30 + i * 15, 54, 15, 14); }
      const g = c.createLinearGradient(30, 0, 270, 0); ["#2f86c8", "#f2c418", "#d63a3a", "#2f9a4a"].forEach((col, i) => g.addColorStop(i / 3, col)); c.fillStyle = g; c.fillRect(30, 76, 240, 22);
      c.fillStyle = "#fff"; c.font = "800 17px Nunito, system-ui, sans-serif"; c.textAlign = "center"; c.fillText("TOUR DE L'ÎLE", 150, 93);
      for (const cx of [110, 190]) { c.save(); c.translate(cx, 190); c.rotate(-0.1); c.fillStyle = "#23262a"; arrondi(c, -22, -6, 50, 12, 6); c.fill(); c.restore(); cercle(c, cx - 4, 198, 9, "#5d4128"); }
    }
  });
}
let MONS: Partial<Record<Mon, Lutin>> = {};
const monument = (m: Mon) => (MONS[m] ||= monumentLutin(m));

function lutins(): Lutins {
  if (LUTINS) return LUTINS;
  const lueur = fabrique(96, 96, (c) => { const g = c.createRadialGradient(48, 48, 2, 48, 48, 46); g.addColorStop(0, "rgba(255,230,120,0.8)"); g.addColorStop(0.5, "rgba(255,210,80,0.3)"); g.addColorStop(1, "rgba(255,210,80,0)"); c.fillStyle = g; c.fillRect(0, 0, 96, 96); });
  const nuage = fabrique(220, 80, (c) => {
    for (let i = 0; i < 9; i++) { const x = 30 + graineBruit(i, 21) * 160, r = 18 + graineBruit(i, 22) * 16; cercle(c, x, 52 - graineBruit(i, 23) * 14, r, "rgba(255,255,255,0.96)"); }
    ovale(c, 110, 62, 100, 14, "rgba(255,255,255,0.96)");
  });
  LUTINS = { fleur: fleurJaune(), tec: [oiseau(-1), oiseau(1)], lueur, nuage, deco: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((v) => buissonDeco(v)) };
  return LUTINS;
}

// ---------------------------------------------------------------------------
// Le jeu
// ---------------------------------------------------------------------------
type Genre = "lettre" | "tectec" | "fleur" | "letchi" | "tronc" | "tangue" | "portique" | "plume" | "fiche";
type Ent = { indice?: { slogan: string; texte: string }; fiche?: Fiche; type: Genre; voie: number; larg?: number; d: number; ph: number; v: number; pris?: boolean; passe?: boolean; envol?: number; vu?: boolean; saute?: boolean; gap?: number; portique?: { q: Question; rep: string[]; bon: number; fait?: boolean } };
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
const CM_BETE: Record<string, number> = { martin: 25, cardinal: 13, tuittuit: 23, gecko: 15, papiyon: 9 };
const AIRE: Record<string, number> = { martin: 0.62, cardinal: 0.62, tuittuit: 0.62, gecko: 0.5, papiyon: 0.46 };
// souplesse au vent de chaque sprite de décor (0 : rigide)
const ECH_VENT = [0.8, 0.5, 0.7, 0.4, 1, 0.8, 1, 0.5, 1, 0.4, 0.9, 0.5, 0.8, 1];
const ECH_DECO = [1.35, 1, 1.2, 1, 1.5, 1.3, 1.5, 1.1, 1.5, 1, 1.25, 0.95, 0.9, 0.8];
type Deco = { cote: number; ecart: number; d: number; v: number; k?: number };
type Pal = { ciel: [string, string, string]; herbe: [string, string]; sentier: [string, string]; relief: [string, string]; mer: number; volcan: number; soir: number; pa: string; pb: string; kp: number };
const hx2 = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b), f = (i: number) => Math.round(x[i] + (y[i] - x[i]) * k).toString(16).padStart(2, "0"); return `#${f(0)}${f(1)}${f(2)}`; };
const etapeIdx = (m: number) => Math.max(0, Math.min(N_ETAPES - 1, Math.floor(m / LONG)));
/** Couleurs et climat du moment : on glisse d'une commune à la suivante sur le dernier tiers de la commune. */
function palette(dist: number): Pal {
  const i = etapeIdx(dist), f = (dist - i * LONG) / LONG, a = ETAPES[i], b = ETAPES[Math.min(N_ETAPES - 1, i + 1)];
  const t = Math.min(1, Math.max(0, (f - 0.68) / 0.32)), k = t * t * (3 - 2 * t);
  const mm = <T extends string[]>(x: T, y: T): T => x.map((h, n) => hx2(h, y[n], k)) as T;
  const nb = (x: number, y: number) => x + (y - x) * k;
  return { ciel: mm(a.ciel, b.ciel), herbe: mm(a.herbe, b.herbe), sentier: mm(a.sentier, b.sentier), relief: mm(a.relief, b.relief), mer: nb(a.mer, b.mer), volcan: nb(a.volcan, b.volcan), soir: nb(a.soir, b.soir), pa: a.photo, pb: b.photo, kp: a.photo === b.photo ? 0 : k };
}
function mixPal(p: Pal, h: Etape, k: number): Pal {
  if (k <= 0) return p;
  const m = <T extends string[]>(x: T, y: T): T => x.map((c, n) => hx2(c, y[n], k)) as T, nb = (x: number, y: number) => x + (y - x) * k;
  return { ...p, ciel: m(p.ciel, h.ciel), herbe: m(p.herbe, h.herbe), sentier: m(p.sentier, h.sentier), relief: m(p.relief, h.relief), mer: nb(p.mer, h.mer), volcan: nb(p.volcan, h.volcan), pa: p.kp > 0.5 ? p.pb : p.pa, pb: h.photo, kp: k };
}
const sombre = (h: string, k: number) => mix(h, "#2c2c42", k * 0.4);
type Pub = { abs: number; cote: number; theme: Question["theme"]; slogan: string; texte: string; lu: boolean };
const sansArticle = (r: string) => r.replace(/^(le |la |les |l'|un |une |du |de la |des )/i, "");
const echappe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Texte des panneaux : réponse claire, phrase à trous ou simple initiale. */
function texteAide(q: Question, mode: "clair" | "aide" | "lettre"): { slogan: string; texte: string } {
  const bonne = q.r[0], coeur = sansArticle(bonne);
  if (mode === "clair") return { slogan: `★ ${bonne} ★`, texte: `La réponse est « ${bonne} ». ${q.ex}` };
  if (mode === "lettre") { const l = coeur.charAt(0).toUpperCase(); return { slogan: `Ça commence par « ${l} »`, texte: `Indice de la lettre : la réponse commence par « ${l} ».` }; }
  let trou = q.ex; try { trou = q.ex.replace(new RegExp(`(?<![\\p{L}])${echappe(coeur)}(?![\\p{L}])`, "giu"), "…"); } catch { /* rien */ }
  const court = trou.length > 74 ? trou.slice(0, 72).replace(/\s+\S*$/, "") + "…" : trou;
  return { slogan: court, texte: trou };
}
type Carrefour = { k: number; abs: number; haut: Etape; fait: boolean; annonce: boolean };
type Mono = { mon: Mon; cote: number; abs: number };
type Bandeau = { titre?: string; texte: string; vie: number; max: number };

class Maido implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; vit: number; vitMax: number; accel: number; monde = 0; dist = 0;
  fleurs = 0; serie = 0; serieMax = 0; rochers = 0; brumeFleurs = 0; precieux = 0; score = 0;
  voie = 1; pv = 1; coeurs: number; coeursMax: number; choc = 0; fini = false;
  ents: Ent[] = []; deco: Deco[] = []; prochaine = 0.9; libre = 1; defile = 0;
  brume = 0; brumeDans: number; brumeAlpha = 0; rayonsAlpha = 0;
  appui = 0; etoiles = 0; prochainMetre = 25; eclairs = 0; defiAnnonce = false; defiCheck = 0; prochainLetchi: number; nbLetchis = 0;
  marche = false; lettreBas = 0; lettreOuv: { slogan: string; texte: string; t: number } | null = null; ponts: { titre?: string; texte: string; d: number }[] = []; fileBande: Bandeau[] = []; cheminHud = ""; phrase = 0;
  // gameplay avancé : saut, frôlements, allures, motifs de rangées, souffle de l'IA (iakwfx)
  air = 0; coolSaut = 0; sauts = 0; frole = 0; zoizo = 0; bonus = 0; niv = 1; file: Rang[] = []; dernierMotif = ""; vuTronc = false; vuTangue = false;
  flux: "flow" | "frustration" | "ennui" = "flow"; fluxJusque = 0; fluxCheck = 2; aideDonnee = false; chocs: number[] = []; ecouteFlux: ((e: Event) => void) | null = null;
  // météo dynamique (KwFX) : soleil, alizé, brume, pluie, orage ; iakwfx garde le ciel cohérent avec l'état du joueur
  temps: Temps = "soleil"; tempsReste = 10; annonce = false; pluieAlpha = 0; rafale = 5; avert = 0; avertDir = 1; arc = 0; pluieFleurs = 0; vecu = new Set<Temps>(["soleil"]); rafales = 0;
  // savoir : portiques de questions, choisies par le tuteur iakwfx selon le niveau, l'état du joueur et ce qui est déjà acquis
  tuteur: Tuteur; prochainPortique = 11; question: Ent | null = null;
  // déplacement au glissé, envol du paille-en-queue, bestiaire, décor qui change à chaque partie
  ordre: [number, 1 | -1] = [0, 1]; gr = 1; lampes: { abs: number; cote: number }[] = []; prochaineLampe = 0; lumieres: { x: number; y: number; s: number; cote: number }[] = []; bats: { abs: number; cote: number; genre: GenreBat; v: number }[] = []; prochainBat = 0; vusBat = new Set<string>(); fiche: { f: Fiche; neuf: boolean; t: number } | null = null; collection = new Set<string>(); prochaineFiche = 5; fichesPartie = 0; frein = 1; sonLuc = 0; glisse = false; gx0 = 0; gy0 = 0; gv0 = 1; gsaut = false; envol = 0; haut = 0; prochainePlume = 24; betes: Bete[] = []; biome = 0; idx = 0; pal: Pal = palette(0); mons: Mono[] = []; prochainMon = 0; pubs: Pub[] = []; qSuivante: Question | null = null; pubVu = false; modeAide: "clair" | "aide" | "lettre" = "aide"; carrefours: Carrefour[] = []; prochainCar = 0; detour: { a: number; b: number; h: Etape } | null = null; mQ = 28; celebre = 0; boucle = false; fonds = new Map<string, HTMLCanvasElement>(); fondsDim = ""; magie = 0; luciole = 0;
  // faune
  oiseaux: Oiseau[] = []; zoizos: Zoizo[] = []; prochainCiel = 8; vus = new Set<string>(); sonZoizo = 0;
  // géométrie recalculée à chaque redimensionnement
  hy = 0; py = 0; lw = 0;

  constructor(private c: Contexte, _n: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.coeursMax = this.pb ? 3 : 5; this.coeurs = this.coeursMax;
    this.vit = this.pb ? 520 : 400; this.vitMax = this.pb ? 1050 : 720; this.accel = this.pb ? 6 : 4;
    this.ordre = [Math.floor(c.rnd() * N_COMMUNES), c.rnd() < 0.5 ? 1 : -1]; ordonneTour(this.ordre[0], this.ordre[1]);
    this.tuteur = new Tuteur(c.rnd);
    this.brumeDans = 0; this.tempsReste = this.pb ? 9 : 13; this.prochainLetchi = 14 + c.rnd() * 6; this.gr = Math.floor(c.rnd() * 9000) + 1; this.collection = lireCollection(); this.prochaineLampe = 300; this.prochainBat = 1200 + c.rnd() * 1500; try { const m = controleConformite(); (window as unknown as { __kwConformite?: unknown }).__kwConformite = m; if (Object.keys(m).length) console.warn("iakwfx : bâtiments non conformes", m); } catch { /* rien */ } this.prochaineFiche = 4 + c.rnd() * 4;;
    this.geo();
    lutins();
    this.remplirDeco();
    this.apparait(1900, false);
    this.dire(undefined, "Glisse pour changer de voie. Touche pour sauter.", 3.6);
    this.dire(`1/${N_ETAPES} · ${ETAPES[0].nom}`, `${ETAPES[0].fait} Aujourd'hui, le tour part dans le sens ${this.ordre[1] > 0 ? "des aiguilles d'une montre" : "inverse des aiguilles d'une montre"}.`, 5);
    this.majMons();
    // iakwfx (le Maître de jeu de KwFX) mesure si le joueur est en difficulté ou s'ennuie, et le jeu s'adapte en douceur
    this.ecouteFlux = (e: Event) => { const d = (e as CustomEvent).detail as { etat?: string } | undefined; if (d && (d.etat === "frustration" || d.etat === "ennui")) this.changeFlux(d.etat); };
    window.addEventListener("kwfx:flux", this.ecouteFlux);
    preparerVoix();
    this.hud(true);
  }
  nettoie() { arreterVoix(); try { this.c.kw.meteo(null); } catch { /* rien */ } if (this.ecouteFlux) { window.removeEventListener("kwfx:flux", this.ecouteFlux); this.ecouteFlux = null; } }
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
    const et = ETAPES[this.idx]; if (this.c.rnd() < et.ptemps) t = et.temps === this.temps ? SUITE[et.temps] : et.temps;   // le climat de la commune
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
  coefFleur() { if (this.detour) return 2; return this.temps === "brume" || this.temps === "orage" ? 2 : this.temps === "pluie" ? 1.5 : 1; }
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
    if (this.question && !this.question.portique?.fait) return;   // le ciel attend la réponse : rien ne se superpose à la question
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
    // faisceaux de soleil : pleins par beau temps, plus doux dans la brume, éteints sous la pluie et l'orage
    { const cible = this.temps === "soleil" ? 1 : this.temps === "vent" ? 0.8 : this.temps === "brume" ? 0.6 : 0; this.rayonsAlpha += (cible - this.rayonsAlpha) * Math.min(1, dt * 1.2); }
    this.pluieAlpha = this.glissant() ? Math.min(1, this.pluieAlpha + dt * 0.7) : Math.max(0, this.pluieAlpha - dt * 0.6);
    // rafales : annoncées 0,9 s avant ; effet visuel et sonore seulement
    if ((this.temps === "vent" || this.temps === "orage") && this.flux !== "frustration") {
      if (this.avert > 0) {
        if ((this.avert -= dt) <= 0) {
          this.avert = 0; this.rafales++; c.sons.swoosh(); // la rafale se voit et s'entend, mais ne pousse plus le coureur : il ne change de voie que sous le doigt du joueur
          c.kw.joue("petales", this.L / 2 + (this.pv - 1) * this.lw, this.py - this.lw * 0.5, { intensite: 0.5 });
        }
      } else if ((this.rafale -= dt) <= 0) {
        this.rafale = (this.pb ? 3.6 : 5.2) + c.rnd() * 2.4;
        this.avertDir = this.voie === 0 ? 1 : this.voie === 2 ? -1 : c.rnd() < 0.5 ? -1 : 1; this.avert = 0.9;
        c.kw.son("vent"); c.fx.texte(this.avertDir > 0 ? "Une rafale souffle à droite" : "Une rafale souffle à gauche", this.L / 2, this.hy + 140, "#DDF3FF", 18);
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
  courbe(_d: number, _s: number) { return 0; }   // la route est droite
  abscisse(voie: number, d: number, s: number) { return this.L / 2 + this.courbe(d, s) + (voie - 1) * this.lw * s; }
  redim(L: number, H: number) { this.L = L; this.H = H; this.geo(); }

  // ------------------------------------------------------------ interface
  hud(force = false) {
    const cles = "🧡".repeat(this.coeurs) + "🤍".repeat(Math.max(0, this.coeursMax - this.coeurs)) + "  " + "★".repeat(this.etoiles) + "☆".repeat(3 - this.etoiles) + (this.multiplicateur() > 1 ? `  ×${this.multiplicateur()}` : "") + (ICONE[this.temps] ? "  " + ICONE[this.temps] : "");
    const cle = `${this.score}|${this.idx}|${cles}`;
    if (!force && cle === this.cheminHud) return;
    this.cheminHud = cle;
    this.c.hud({ score: this.score, objectif: this.boucle ? (this.L < 600 ? "Bouclé !" : "Tour bouclé !") : this.L < 600 ? `${this.idx + 1}/${N_ETAPES}` : `${this.idx + 1}/${N_ETAPES} ${ETAPES[this.idx].nom}`, info: cles });
  }
  /** Un message passe sur un portique de signalisation posé au-dessus de la route (comme sur l'autoroute). */
  dire(titre: string | undefined, texte: string, duree = 4) { if (this.fileBande.length < 3) this.fileBande.push({ titre, texte, vie: duree, max: duree }); }
  pontOccupe() { return this.fileBande.length > 0 || this.ponts.some((p) => p.d > 600); }
  pontsMaj(dv: number) {
    for (const p of this.ponts) p.d -= dv;
    this.ponts = this.ponts.filter((p) => p.d > -300);
    if (this.fileBande.length && this.espaceLibre(2000)) { const b = this.fileBande.shift()!; this.ponts.push({ titre: b.titre, texte: b.texte, d: 2000 }); }
  }
  /** Un panneau ne se pose que s'il y a de la place : jamais collé à un autre portique, à un carrefour ou à la question. */
  espaceLibre(d: number) {
    if (this.lettreOuv) return false;
    const sep = 1900;
    if (this.ponts.some((p) => Math.abs(p.d - d) < sep)) return false;
    const q = this.question; if (q && q.portique && Math.abs(q.d - d) < sep) return false;
    for (const cr of this.carrefours) if (Math.abs(cr.abs - this.monde - d) < sep) return false;
    return true;
  }
  /** Panneau d'autoroute : deux montants, un grand panneau vert au-dessus des trois voies, texte horizontal entier. */
  panneauHaut(ctx: CanvasRenderingContext2D, d: number, titre: string | undefined, texte: string, fort = false) {
    const s = this.echelle(d); if (s < 0.1 || d < -80) return;
    const lw = this.lw, y = this.ordonnee(s), cx = this.L / 2 + this.courbe(d, s), fs = lw * (fort ? 0.23 : 0.26), W = lw * 3.5, bas = lw * (fort ? 1.95 : 1.4);
    ctx.save(); ctx.globalAlpha = borne((s - 0.1) * 7, 0, 1) * borne((d + 80) / 220, 0, 1); ctx.translate(cx, y); ctx.scale(Math.min(s, 0.88), Math.min(s, 0.88)); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `800 ${fs}px ${POLICE}`;
    const lignes = coupe(ctx, texte, W - fs * 1.4), h = fs * 0.7 + (titre ? fs * 1.35 : 0) + lignes.length * fs * 1.15;
    // le score est affiché en haut de l'écran : si le panneau monte trop haut, il rétrécit au lieu de passer dessous
    const mini = this.lettreOuv ? Math.max(112, this.lettreBas + 8) : 112;
    const f = y - (bas + h) * Math.min(s, 0.88) < mini ? borne((y - bas * Math.min(s, 0.88) - mini) / (h * Math.min(s, 0.88)), 0.4, 1) : 1, hf = h * f;
    ctx.fillStyle = "rgba(30,18,10,0.22)"; ctx.fillRect(-W * 0.46, -lw * 0.03, W * 0.92, lw * 0.06);
    ctx.fillStyle = "#8d949b"; const pw = lw * 0.13;
    for (const sg of [-1, 1]) { ctx.fillRect(sg * lw * 1.66 - pw / 2, -bas - hf, pw, bas + hf); ctx.fillRect(sg * lw * 1.66 - pw * 0.9, -lw * 0.1, pw * 1.8, lw * 0.1); }
    ctx.translate(0, -bas); ctx.scale(f, f);
    ctx.fillStyle = "#6f777f"; ctx.fillRect(-W / 2, -h - lw * 0.07, W, lw * 0.07);
    ctx.fillStyle = "#14613d"; arrondi(ctx, -W / 2, -h, W, h, lw * 0.1); ctx.fill();
    ctx.strokeStyle = "#f4f7f2"; ctx.lineWidth = lw * 0.04; arrondi(ctx, -W / 2 + lw * 0.05, -h + lw * 0.05, W - lw * 0.1, h - lw * 0.1, lw * 0.07); ctx.stroke();
    let ty = -h + fs * 0.4;
    if (titre) { ctx.fillStyle = "#FFD23F"; ctx.fillText(titre, 0, ty + fs * 0.6); ty += fs * 1.35; }
    ctx.fillStyle = "#fff"; lignes.forEach((l, i) => ctx.fillText(l, 0, ty + fs * 0.6 + i * fs * 1.15));
    ctx.restore();
  }
  zoneMarche() { const w = 92, h = 46; return { x: this.L - 12 - w, y: this.H - 76 - h, w, h }; }
  dansMarche(x: number, y: number) { const z = this.zoneMarche(); return x >= z.x - 10 && x <= z.x + z.w + 10 && y >= z.y - 10 && y <= z.y + z.h + 10; }
  marcheDessin(ctx: CanvasRenderingContext2D) {
    const z = this.zoneMarche(); ctx.save();
    ctx.fillStyle = this.marche ? "rgba(46,125,79,0.92)" : "rgba(20,34,46,0.62)"; arrondi(ctx, z.x, z.y, z.w, z.h, 23); ctx.fill();
    ctx.strokeStyle = this.marche ? "#CFF8A8" : "rgba(255,255,255,0.55)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 14px ${POLICE}`;
    ctx.fillText(this.marche ? "🏃 Courir" : "🚶 Marche", z.x + z.w / 2, z.y + z.h / 2 + 1);
    ctx.restore();
  }
  sauter() {
    if (this.air > 0 || this.coolSaut > 0) return;
    this.air = DUREE_SAUT; this.c.sons.swoosh(); this.c.kw.joue("poussiere", this.L / 2 + (this.pv - 1) * this.lw, this.py + 6, { intensite: 0.35 });
  }
  /** Glisser le doigt change de voie (le coureur suit), un geste vers le haut ou un simple toucher fait sauter. */
  down(x: number, y?: number) {
    if (this.fini) return;
    if (this.fiche) { if (this.fiche.t > 0.6) this.fermerFiche(); return; }
    if (y !== undefined && this.dansMarche(x, y)) { this.marche = !this.marche; this.c.sons.swoosh(); this.c.fx.texte(this.marche ? "Marche : profite du décor" : "On court !", this.L / 2, this.hy + 70, "#EAF7FF", 18); return; }
    if (y !== undefined && this.lv && Math.hypot(x - this.lv.px, y - this.lv.py) < this.lv.r) { this.ouvrirLettreVent(); return; }
    this.glisse = true; this.gx0 = x; this.gy0 = y ?? 0; this.gv0 = this.voie; this.gsaut = false;
  }
  move(x: number, y?: number) {
    if (!this.glisse || this.fini || this.fiche) return;
    const dx = x - this.gx0, dy = (y ?? this.gy0) - this.gy0, pas = Math.max(34, this.lw * 0.62);
    if (!this.gsaut && dy < -Math.max(40, this.lw * 0.45) && Math.abs(dy) > Math.abs(dx) * 1.2) { this.gsaut = true; this.sauter(); return; }
    const v = borne(this.gv0 + Math.round(dx / pas), 0, 2);
    if (v !== this.voie) { this.voie = v; this.c.sons.swoosh(); this.appui = 0.15; this.c.kw.joue("poussiere", this.L / 2 + (this.pv - 1) * this.lw, this.py + 6, { intensite: 0.3 }); this.gsaut = this.gsaut || false; }
  }
  up(x: number, y?: number) {
    if (this.fiche) { this.glisse = false; return; }
    if (!this.glisse) return; this.glisse = false;
    if (this.fini) return;
    const dx = x - this.gx0, dy = (y ?? this.gy0) - this.gy0;
    if (this.gsaut || Math.abs(dx) > 14 || Math.abs(dy) > 14) return;
    // simple toucher : on saute. Pour changer de voie, on glisse le doigt (jamais de changement de voie involontaire)
    this.sauter();
  }

  // ------------------------------------------------------------ apparitions
  /** Chaque commune a sa flore : cocotiers au sud, canne à l'est, filaos et basalte sur la côte ouest et le volcan... */
  varDeco(e: Etape) { const w = e.deco, rnd = this.c.rnd; let x = rnd() * w.reduce((a, b) => a + b, 0), i = 0; for (; i < w.length - 1; i++) { x -= w[i]; if (x <= 0) break; } return i; }
  etapeA(d: number) { const m = this.monde / METRE + d / METRE, de = this.detour; return de && m >= de.a && m <= de.b ? de.h : ETAPES[etapeIdx(m)]; }
  /** Les monuments entrent en scène quelques secondes avant la commune. */
  majMons() {
    while (this.prochainMon < N_ETAPES && (this.prochainMon * LONG + MON_M(this.prochainMon)) * METRE - this.monde < D_SPAWN + 400) { const k = this.prochainMon++; this.mons.push({ mon: ETAPES[k].mon, cote: k % 2 ? -1 : 1, abs: (k * LONG + MON_M(k)) * METRE }); }
    while (this.prochainCar < N_ETAPES) {
      const k = this.prochainCar; if (!(k in CARREFOURS)) { this.prochainCar++; continue; }
      const abs = (k * LONG + CAR_M) * METRE; if (abs - this.monde >= D_SPAWN + 300) break;
      this.carrefours.push({ k, abs, haut: HAUTS[CARREFOURS[k]], fait: false, annonce: false }); this.prochainCar++;
    }
    if (this.mons.length > 3) this.mons = this.mons.filter((m) => m.abs - this.monde > -F);
  }
  remplirDeco() {
    this.deco = []; this.zoizos = []; this.betes = []; let d = 60;
    while (d < D_DECO) { this.ajouteDeco(d); d += this.pasDeco(d); }
  }
  /** Dans la commune des champs de canne (Saint-André), la canne occupe presque toute la flore. */
  champCanne(e: Etape) { const w = e.deco, t = w.reduce((a, b) => a + b, 0); return t > 0 && w[7] / t >= 0.4; }
  pasDeco(d: number) { if (d > D_SPAWN + 400) return 30 + this.c.rnd() * 20; return this.champCanne(this.etapeA(d)) ? 62 + this.c.rnd() * 18 : 17 + this.c.rnd() * 20; }
  ajouteDeco(d: number) {
    const cote = this.c.rnd() < 0.5 ? -1 : 1, rnd = this.c.rnd;
    const et = this.etapeA(d);
    if (d > D_SPAWN + 400) { // très loin : une forêt continue, peu de sprites (ils sont minuscules à cette distance)
      for (const cc of [-1, 1]) { this.deco.push({ cote: cc, ecart: 2.4 + rnd() * 2, d, v: this.varDeco(et), k: 1.1 }); this.deco.push({ cote: cc, ecart: 5 + rnd() * 9, d: d + 10 + rnd() * 16, v: this.varDeco(et), k: 1.3 }); if (rnd() < 0.6) this.deco.push({ cote: cc, ecart: 1.8 + rnd(), d: d + 18, v: 11 + Math.floor(rnd() * 3), k: 0.9 }); }
      this.deco.sort((a, b) => a.d - b.d); return;
    }
    if (this.champCanne(et)) {
      // champs de canne serrés : des rangées continues des deux côtés, de la route jusqu'au fond
      for (const c of [-1, 1]) for (let k = 0; k < 5; k++) this.deco.push({ cote: c, ecart: 2.15 + k * 1.15 + rnd() * 0.3, d: d + rnd() * 24, v: rnd() < 0.9 ? 7 : this.varDeco(et) });
    } else {
      // trois bandes : le bord du sentier, le milieu et le fond, pour ne laisser aucun grand vide sur les côtés
      this.deco.push({ cote, ecart: 2.2 + rnd() * 1.1, d, v: this.varDeco(et) });
      if (rnd() < 0.7) this.deco.push({ cote: -cote, ecart: 2.3 + rnd() * 1.2, d: d + 22, v: this.varDeco(this.etapeA(d + 22)) });
      if (rnd() < 0.85) this.deco.push({ cote, ecart: 3.5 + rnd() * 2, d: d + 12, v: this.varDeco(et) });
      if (rnd() < 0.85) this.deco.push({ cote: -cote, ecart: 3.7 + rnd() * 2, d: d + 34, v: this.varDeco(et) });
      if (rnd() < 0.8) this.deco.push({ cote: rnd() < 0.5 ? -1 : 1, ecart: 6.1 + rnd() * 3.6, d: d + 6, v: this.varDeco(et) });
      if (rnd() < 0.6) this.deco.push({ cote: rnd() < 0.5 ? -1 : 1, ecart: 7.4 + rnd() * 4, d: d + 28, v: this.varDeco(et) });
      // végétation luxuriante : sous-bois de fougères et de branles au ras du sentier, grands arbres en fond
      for (const cc of [-1, 1]) {
        if (rnd() < 0.85) this.deco.push({ cote: cc, ecart: 1.72 + rnd() * 0.4, d: d + 4 + rnd() * 20, v: rnd() < 0.5 ? 1 : rnd() < 0.7 ? 2 : 3, k: 0.5 + rnd() * 0.3 });
        if (rnd() < 0.7) this.deco.push({ cote: cc, ecart: 2.6 + rnd() * 1.4, d: d + 14 + rnd() * 20, v: rnd() < 0.6 ? 2 : 1, k: 0.7 + rnd() * 0.3 });
        if (rnd() < 0.6) this.deco.push({ cote: cc, ecart: 12 + rnd() * 6, d: d + rnd() * 30, v: this.varDeco(et), k: 1.1 + rnd() * 0.3 });
      }
      // jardin luxuriant : touffes d'herbe, hibiscus, anthuriums et ravenales de chaque côté, jusqu'au fond
      for (const cc of [-1, 1]) {
        if (rnd() < 0.9) this.deco.push({ cote: cc, ecart: 1.66 + rnd() * 0.3, d: d + rnd() * 14, v: 13, k: 0.55 + rnd() * 0.35 });
        if (rnd() < 0.75) this.deco.push({ cote: cc, ecart: 1.9 + rnd() * 0.9, d: d + 8 + rnd() * 12, v: rnd() < 0.5 ? 12 : 11, k: 0.6 + rnd() * 0.3 });
        if (rnd() < 0.55) this.deco.push({ cote: cc, ecart: 3.4 + rnd() * 2.6, d: d + rnd() * 20, v: rnd() < 0.5 ? 10 : rnd() < 0.5 ? 2 : 11, k: 0.9 + rnd() * 0.3 });
        if (rnd() < 0.5) this.deco.push({ cote: cc, ecart: 4.4 + rnd() * 3.6, d: d + rnd() * 20, v: this.varDeco(et), k: 0.9 + rnd() * 0.3 });
      }
    }
    this.deco.sort((a, b) => a.d - b.d);
    // un animal du bestiaire au bord du sentier, une fois sur quatre
    if (this.c.rnd() < 0.26) {
      const esp = (et.faune.filter((k) => k in BETES) as EspBete[]).sort((x, y) => (this.vus.has(x) ? 1 : 0) - (this.vus.has(y) ? 1 : 0) + (this.c.rnd() - 0.5) * 0.9)[0];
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
    switch (m) {
      case "couloir": for (let k = 0; k < 4; k++) R.push([{ voie: lib, type: "fleur" }]); break;
      case "chicane": { let v0 = lib; for (let k = 0; k < 3; k++) { v0 = borne(v0 + (rnd() < 0.5 ? -1 : 1), 0, 2); R.push([{ voie: v0, type: "fleur" }]); } this.libre = v0; break; }
      case "slalom": { let cur = lib; for (let k = 0; k < 4; k++) { cur = cur === 1 ? (rnd() < 0.5 ? 0 : 2) : 1; R.push([{ voie: cur, type: "fleur" as Genre }]); } this.libre = cur; break; }
      case "barrage": R.push([{ voie: 0, type: "tronc", larg: 3 }]); R.push([{ voie: lib, type: "fleur" }, { voie: autres[0], type: "fleur" }]); break;
      case "double": { const g = rnd() < 0.5; R.push([{ voie: g ? 0 : 1, type: "tronc", larg: 2 }, { voie: g ? 2 : 0, type: "fleur" }]); R.push([{ voie: lib, type: "fleur" }]); break; }
      case "volee": R.push([...autres.map((v) => ({ voie: v, type: "tectec" as Genre })), { voie: lib, type: "fleur" }]); R.push([{ voie: lib, type: "fleur" }, ...autres.filter(() => rnd() < 0.5).map((v) => ({ voie: v, type: "tectec" as Genre }))]); break;
      default: {
        const vide = this.t < 5 || rnd() < 0.3, genre = (): Genre => (this.t > 12 && rnd() < 0.3 ? "tangue" : this.t > 8 && rnd() < 0.22 ? "tectec" : "tronc");
        const voies = vide ? [] : autres.filter((_, k) => k === 0 || rnd() < (this.pb ? 0.5 : 0.25));
        R.push([...voies.map((v) => ({ voie: v, type: genre() })), ...(rnd() < 0.7 ? [{ voie: lib, type: "fleur" as Genre }] : [])]);
      }
    }
    // plume du paille-en-queue : de temps en temps, une plume dorée apparaît dans la voie libre
    if (this.t >= this.prochainePlume && this.envol <= 0 && R.length) { R[R.length - 1] = [...R[R.length - 1].filter((r) => r.voie !== lib), { voie: lib, type: "plume" as Genre }]; this.prochainePlume = this.t + 38 + rnd() * 16; }
    // plus d'obstacles sur la route : troncs, tangues et tectecs deviennent des fleurs à ramasser (rien ne fait plus perdre de cœur)
    for (const rg of R) for (const sp of rg) if (sp.type === "tronc" || sp.type === "tangue" || sp.type === "tectec") { sp.type = "fleur"; delete sp.larg; }
    this.file.push(...R);
  }
  apparait(d = D_SPAWN, avecFleurs = true) {
    const rnd = this.c.rnd;
    if (!this.file.length) this.remplirFile();
    // portique du savoir : une question, trois voies, la bonne réponse est choisie par le tuteur (iakwfx)
    if (avecFleurs && !this.question && this.dist >= this.mQ) {
      const q = this.qSuivante || this.tuteur.suivante(this.niv, (this.flux as "flow" | "frustration" | "ennui") || "flow", this.etapeA(d).id); this.qSuivante = null;
      const rep = [...q.r], ordre = [0, 1, 2].sort(() => rnd() - 0.5), mel = ordre.map((i) => rep[i]), bon = mel.indexOf(q.r[0]);
      const e: Ent = { type: "portique", voie: 0, larg: 3, d, ph: 0, v: 0, portique: { q, rep: mel, bon } };
      this.ents.push(e); this.question = e;
      { const nk = etapeIdx(this.dist) + 1; this.mQ = nk * LONG + (nk in CARREFOURS ? 4 : 26); }   // un portique par commune
      this.prochaine = Math.max(this.prochaine, 0.8);
      return;
    }
    const rang = this.file.shift() as Rang;
    for (const sp of rang) {
      if (sp.type === "fleur") {
        if (!avecFleurs) continue;
        // le letchi précieux est rare : trois au plus par partie
        if (this.nbLetchis < 3 && this.t >= this.prochainLetchi && cadencePrecieux.demander()) { this.ents.push({ type: "letchi", voie: sp.voie, d, ph: 0, v: 0 }); this.nbLetchis++; this.prochainLetchi = this.t + 22 + rnd() * 8; continue; }
      }
      if (sp.type === "fleur" && avecFleurs && this.t >= this.prochaineFiche && !this.question) {
        const fi = ficheAuHasard(rnd, this.collection);
        this.ents.push({ type: "fiche", voie: sp.voie, d, ph: rnd() * 6, v: 0, fiche: fi }); this.prochaineFiche = this.t + 7 + rnd() * 7; continue;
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
      case "savoir": return this.tuteur.juste; case "pluie": return this.pluieFleurs; case "frole": return this.frole; case "sauts": return this.sauts; case "zoizo": return this.zoizo; case "communes": return this.boucle ? N_ETAPES : this.idx + 1; default: return 0;
    }
  }
  /** Obscurité du moment : le soir des dernières communes, et la nuit qui tombe peu à peu au fil de la partie. */
  obscur() { return borne(Math.max(this.pal.soir * 0.85, (this.t - 50) / 70), 0, 1); }
  /** Lampadaires au bord de la route, un de chaque côté tous les 6 mètres, sauf sur les routes sauvages du volcan. */
  lampesMaj() {
    while (this.prochaineLampe < this.monde + D_SPAWN + 300) {
      const posM = this.prochaineLampe / METRE, de = this.detour, e = de && posM >= de.a && posM <= de.b ? de.h : ETAPES[etapeIdx(posM)];
      if (e.photo !== "ph-laves" && e.photo !== "ph-volcan") this.lampes.push({ abs: this.prochaineLampe, cote: this.lampes.length % 2 ? -1 : 1 });
      this.prochaineLampe += 6 * METRE;
    }
    if (this.lampes.length > 14) this.lampes = this.lampes.filter((l) => l.abs - this.monde > -F);
  }
  /** Les poteaux (visibles de jour) ; les halos sont dessinés plus tard, par-dessus la pénombre. */
  lampesDessin(ctx: CanvasRenderingContext2D) {
    const { L, lw } = this; this.lumieres = [];
    const on = borne((this.obscur() - 0.18) / 0.3, 0, 1);
    for (let i = this.lampes.length - 1; i >= 0; i--) {
      const l = this.lampes[i], d = l.abs - this.monde; if (d > D_SPAWN + 300 || d < -F * 0.5) continue;
      const s = this.echelle(d), y = this.ordonnee(s), x = L / 2 + this.courbe(d, s) + l.cote * 1.78 * lw * s, h = lw * 2.15 * s;
      const a = borne((s - 0.08) * 6, 0, 1); if (a <= 0.02) continue;
      ctx.globalAlpha = a; ctx.lineCap = "round";
      ctx.strokeStyle = "#2f3438"; ctx.lineWidth = Math.max(1.2, lw * 0.07 * s);
      const bx = x - l.cote * lw * 0.55 * s;   // la tête se penche au-dessus de la route
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h * 0.9); ctx.quadraticCurveTo(x, y - h * 1.06, bx, y - h * 1.04); ctx.stroke();
      ctx.fillStyle = "#454c52"; ctx.fillRect(x - lw * 0.07 * s, y - lw * 0.08 * s, lw * 0.14 * s, lw * 0.08 * s);
      const tw = lw * 0.3 * s, th = lw * 0.11 * s;
      ctx.fillStyle = "#3a4046"; ctx.beginPath(); ctx.ellipse(bx, y - h * 1.05, tw / 2, th / 2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = on > 0 ? mix("#f3e9c8", "#fff3b0", on) : "#d9dde0"; ctx.beginPath(); ctx.ellipse(bx, y - h * 1.05 + th * 0.3, tw * 0.36, th * 0.4, 0, 0, 7); ctx.fill();
      if (on > 0.01) this.lumieres.push({ x: bx, y: y - h * 1.03, s, cote: l.cote });
    }
    ctx.globalAlpha = 1;
  }
  /** Nuit : pénombre bleutée, puis la lumière chaude des lampadaires sur la route et les bas-côtés. */
  nuitDessin(ctx: CanvasRenderingContext2D) {
    const ob = this.obscur(); if (ob <= 0.05) return;
    const { L, H, hy, lw } = this, on = borne((ob - 0.18) / 0.3, 0, 1);
    ctx.fillStyle = `rgba(10,16,52,${0.4 * ob})`; ctx.fillRect(0, 0, L, H);
    if (on <= 0.01) return;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const m of this.lumieres) {
      const r = lw * 1.0 * m.s, base = this.ordonnee(m.s);
      // cône de lumière du lampadaire vers la route
      const cone = ctx.createLinearGradient(0, m.y, 0, base); cone.addColorStop(0, `rgba(255,226,140,${0.2 * on})`); cone.addColorStop(1, `rgba(255,214,120,${0.05 * on})`);
      ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(m.x - r * 0.1, m.y); ctx.lineTo(m.x + r * 0.1, m.y); ctx.lineTo(m.x - m.cote * r * 0.4 + r * 1.35, base); ctx.lineTo(m.x - m.cote * r * 0.4 - r * 1.35, base); ctx.fill();
      // flaque de lumière sur le sol
      const px = m.x, py = base, rx = lw * 2.1 * m.s, ry = rx * 0.3;
      ctx.save(); ctx.translate(px, py); ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(255,214,120,${0.55 * on})`); g.addColorStop(0.55, `rgba(255,190,90,${0.22 * on})`); g.addColorStop(1, "rgba(255,170,70,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill(); ctx.restore();
      // halo de l'ampoule
      const h = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, r * 0.8); h.addColorStop(0, `rgba(255,244,190,${0.95 * on})`); h.addColorStop(0.3, `rgba(255,214,120,${0.4 * on})`); h.addColorStop(1, "rgba(255,190,90,0)");
      ctx.fillStyle = h; ctx.beginPath(); ctx.arc(m.x, m.y, r * 0.8, 0, 7); ctx.fill();
    }
    ctx.restore();
    void hy;
  }

  /** Kaz créoles et lieux de culte au bord de la route, choisis selon la commune ; la première rencontre de chaque type est expliquée. */
  batsMaj() {
    const rnd = this.c.rnd;
    while (this.prochainBat < this.monde + D_SPAWN) {
      const posM = this.prochainBat / METRE, de = this.detour, e = de && posM >= de.a && posM <= de.b ? de.h : ETAPES[etapeIdx(posM)];
      const genre = genreAuHasard(e.id, rnd), prec = this.bats[this.bats.length - 1];
      this.bats.push({ abs: this.prochainBat, cote: prec && rnd() < 0.62 ? -prec.cote : rnd() < 0.5 ? -1 : 1, genre, v: Math.floor(rnd() * VARIANTES[genre]) });
      this.prochainBat += (13 + rnd() * 15) * METRE;
    }
    for (const b of this.bats) {
      const d = b.abs - this.monde;
      if (d < 700 && d > 150 && !this.vusBat.has(b.genre) && !this.pontOccupe() && !this.questionVisible()) { this.vusBat.add(b.genre); const f = FICHE_BATIMENT[b.genre]; this.dire(f.titre, f.texte, 4.4); }
    }
    if (this.bats.length > 8) this.bats = this.bats.filter((b) => b.abs - this.monde > -F);
  }
  /** Bâtiments du bord de route, derrière les arbres. */
  batsDessin(ctx: CanvasRenderingContext2D) {
    const { L, lw } = this, w = 3 * lw, off = 2.15 * lw + w / 2;
    for (const b of this.bats) {
      const d = b.abs - this.monde; if (d > D_SPAWN + 300 || d < -F * 0.5) continue;
      const s = this.echelle(d), y = this.ordonnee(s), sp = batimentSprite(b.genre, b.v), k = (w / sp.w) * s, x = L / 2 + b.cote * off * s;
      ctx.globalAlpha = borne((s - 0.1) * 6, 0, 1); if (ctx.globalAlpha <= 0.02) continue;
      ctx.drawImage(sp.cv, x - (sp.w * k) / 2, y - (sp.h - 30) * k, sp.w * k, sp.h * k);
    }
    ctx.globalAlpha = 1;
  }
  /** Panneaux publicitaires au bord de la route : ils annoncent la question d'après, de façon adaptée au joueur (iakwfx). */
  panneauxMaj() {
    const flux = (this.flux as "flow" | "frustration" | "ennui") || "flow";
    if (!this.qSuivante && !this.question && this.dist >= this.mQ - 34) {
      const posM = this.mQ + D_SPAWN / METRE, q = this.tuteur.suivante(this.niv, flux, ETAPES[etapeIdx(posM)].id), mode = this.tuteur.modeAide(q, flux), t = texteAide(q, mode);
      this.qSuivante = q; this.modeAide = mode;
      // l'indice voyage dans une enveloppe posée sur la route, juste avant le portique de la question
      const abs = this.mQ * METRE + D_SPAWN - 1150;
      void abs;
      // la lettre flotte à l'arrière-plan, loin de la route : il faut la toucher avant que le vent ne l'emporte
      const dir: 1 | -1 = this.c.rnd() < 0.5 ? -1 : 1, x = this.L * (dir < 0 ? 0.27 + this.c.rnd() * 0.11 : 0.62 + this.c.rnd() * 0.11), y = this.hy * (0.74 + this.c.rnd() * 0.1);
      this.lv = { x, y, t: 0, vie: 11, dir, px: x, py: y, r: 40, indice: { slogan: t.slogan, texte: t.texte } };
      { const c = this.c; c.fx.texte("Une lettre flotte au loin : touche-la vite !", this.L / 2, this.hy + 112, "#FFE3A8", 17); c.kw.son("vent"); }
    }
  }
  /** Carrefour : annonce, puis la voie franchie décide (à gauche, la route des Hauts). Le détour garde le tour intact. */
  carrefourMaj() {
    const c = this.c;
    for (const cr of this.carrefours) {
      const d = cr.abs - this.monde;
      if (!cr.annonce && d < 2000 && d > 0) cr.annonce = true;
      if (!cr.fait && d < 40) {
        cr.fait = true; const x = this.L / 2 + (this.pv - 1) * this.lw, y = this.py - this.lw * 1.1;
        if (Math.round(this.pv) === 0) {
          const a = this.dist, h = cr.haut; this.detour = { a, b: a + CAR_LONG, h }; this.bonus += 20;
          c.kw.ev("bonus", x, y, { points: 20 }); c.sons.piece(); c.fx.texte("Route des Hauts !", x, y - 30, "#CFF8A8", 22); c.kw.joue("petales", x, y, { intensite: 0.8 });
          this.dire(`↖ ${h.nom}`, h.fait, 4.2); this.refaitDeco();
        } else c.fx.texte(`Tout droit : ${ETAPES[Math.min(N_ETAPES - 1, cr.k + 1)].nom}`, x, y - 30, "#EAF7FF", 18);
      }
    }
    if (this.carrefours.length > 2) this.carrefours = this.carrefours.filter((cr) => cr.abs - this.monde > -F);
    const de = this.detour;
    if (de) {
      const k = Math.max(0, Math.min(1, (this.dist - de.a) / 6, (de.b - this.dist) / 6));
      this.pal = mixPal(this.pal, de.h, k);
      if (this.dist >= de.b) { this.detour = null; this.bonus += 20; c.fx.texte("Retour sur la route du tour", this.L / 2, this.hy + 96, "#EAF7FF", 18); c.kw.ev("bonus", this.L / 2, this.py, { points: 20 }); }
    }
  }
  /** Après le choix, le décor lointain est refait avec la flore des Hauts ; le proche reste en place. */
  refaitDeco() {
    this.deco = this.deco.filter((o) => o.d < 600); let d = this.deco.reduce((m, o) => Math.max(m, o.d), 120);
    while (d < D_DECO) { d += this.pasDeco(d); this.ajouteDeco(d); }
  }
  etoilesTour() { return this.boucle ? 3 : this.idx >= ETOILE_A[1] ? 2 : this.idx >= ETOILE_A[0] ? 1 : 0; }
  /** Arrivée dans une commune : bandeau avec la commune et son fait, petit bonus, étincelles. */
  entreeCommune() {
    const e = ETAPES[this.idx], c = this.c; kw75()?.pulse("commune", 1);
    this.bonus += 25; c.kw.ev("niveau", this.L / 2, this.py - this.lw * 0.9, { points: 25 }); c.kw.ev("objectif", undefined, undefined, { etat: "avance" }); c.fx.etoiles(this.L / 2, this.py - this.lw * 0.9, 12);
    this.dire(`${this.idx + 1}/${N_ETAPES} · ${e.nom}`, e.fait, 3.9);
    this.hud(true);
  }
  /** Boucle bouclée : on ralentit, feu d'artifice, puis le bilan. */
  bouclee() {
    const c = this.c; this.boucle = true; this.celebre = 4.6; this.bonus += 300; this.question = null; this.ents = []; this.ponts = []; this.fileBande = [];
    c.kw.ev("objectif", undefined, undefined, { etat: "atteint" }); c.sons.piece(); c.fx.etoiles(this.L / 2, this.py - this.lw, 40);
    this.dire("Tour de l'île bouclé !", `Tu as fait le tour des ${N_ETAPES - 1} communes : de retour à ${ETAPES[0].nom}.`, 4.4);
    this.etoiles = 3; this.score = Math.floor(this.dist) + this.bonus + this.precieux * 50; this.hud(true);
  }
  fete(dt: number) {
    const c = this.c; this.t += dt; this.monde += 340 * dt; this.dist = this.monde / METRE; this.pal = palette(this.dist);
    this.pv += (this.voie - this.pv) * Math.min(1, dt * 10);
    this.pontsMaj(340 * dt);
    for (const o of this.deco) o.d -= 340 * dt;
    this.celebre -= dt; this.luciole -= dt;
    if (this.luciole <= 0) { this.luciole = 0.3; const x = this.L * (0.15 + c.rnd() * 0.7), y = this.hy * (0.2 + c.rnd() * 0.6); c.fx.etoiles(x, y, 18); c.kw.joue("lusiolPei", x, y, { intensite: 0.9 }); c.sons.piece(); }
    if (this.celebre <= 0) this.fin();
  }
  fin() {
    if (this.fini) return; this.fini = true; this.nettoie();
    const sc = this.score, e = this.etoilesTour();
    const b = P.bilan(sc, { fleurs: this.fleurs, metres: this.dist, communes: this.boucle ? N_ETAPES : this.idx + 1, rochers: this.rochers, serie: this.serieMax, brume: this.brumeFleurs, precieux: this.precieux, frole: this.frole, sauts: this.sauts, zoizo: this.zoizo, pluie: this.pluieFleurs }, this.c.rnd);
    const lignes = [this.boucle ? `Tour de l'île bouclé : les ${N_ETAPES - 1} communes, ${this.fleurs} fleur${this.fleurs > 1 ? "s" : ""} jaune${this.fleurs > 1 ? "s" : ""}` : `${ETAPES[this.idx].nom} atteinte (${this.idx + 1}/${N_ETAPES}), ${Math.floor(this.dist)} m, ${this.fleurs} fleur${this.fleurs > 1 ? "s" : ""} jaune${this.fleurs > 1 ? "s" : ""}`];
    if (this.precieux > 0) lignes.push(`${this.precieux} letchi${this.precieux > 1 ? "s" : ""} précieux ramassé${this.precieux > 1 ? "s" : ""}`);
    if (!this.boucle && e < 3) lignes.push(`Prochaine étoile : arrive à ${ETAPES[ETOILE_A[e]].nom} !`);
    const exploits = [this.sauts > 0 ? `${this.sauts} saut${this.sauts > 1 ? "s" : ""}` : "", this.frole > 0 ? `${this.frole} frôlement${this.frole > 1 ? "s" : ""}` : "", this.vecu.size > 2 ? `${this.vecu.size - 1} météos traversées` : "", this.vus.size > 0 ? [...this.vus].map((v) => NOMS_FAUNE[v] || v).join(", ") : ""].filter(Boolean);
    if (exploits.length) lignes.push(exploits.join(" · "));
    const tot = this.tuteur.juste + this.tuteur.faux, rate = this.tuteur.rate[0];
    if (tot > 0) lignes.push(`Savoir : ${this.tuteur.juste} bonne${this.tuteur.juste > 1 ? "s" : ""} réponse${this.tuteur.juste > 1 ? "s" : ""} sur ${tot} · carnet ${this.tuteur.maitrise()}/${BANQUE_N}`);
    lignes.push(...b.lignes);
    try { window.dispatchEvent(new CustomEvent("kwfx:savoir", { detail: { jeu: "maido-run", fin: true, juste: this.tuteur.juste, faux: this.tuteur.faux, parTheme: this.tuteur.parTheme } })); } catch { /* rien */ }
    this.c.fin({
      gagne: this.boucle || e > 0, score: sc, etoiles: e, lignes,
      savoir: rate ? { titre: "À retenir : " + rate.r[0], texte: rate.ex } : { titre: b.neuf ? `${b.fait.titre} (nouvelle page du carnet, ${b.nbFaits}/${b.total})` : b.fait.titre, texte: b.fait.texte },
      extra: { ltPartie: Date.now() + "-" + Math.floor(this.c.rnd() * 1e6), ltPrecieux: Math.min(3, this.precieux) },
    });
  }

  // ------------------------------------------------------------ boucle
  lv: { x: number; y: number; t: number; vie: number; dir: 1 | -1; px: number; py: number; r: number; indice: { slogan: string; texte: string } } | null = null;
  qual = 1; fv = 1; // fv : allure réglée par iakwfx (0,8 quand le joueur peine, 1,12 quand c'est trop facile)
  maj(dt: number) {
    if (this.fini) return;
    this.qual = kw75()?.qualite(dt) ?? 1;
    const c = this.c;
    if (this.fiche) { this.fiche.t += dt; if (this.fiche.t > 11) this.fermerFiche(); return; }
    if (this.celebre > 0) { this.fete(dt); return; }
    this.t += dt; this.vit = Math.min(this.vitMax, this.vit + dt * this.accel);
    this.frein += ((this.question && this.question.d < 2500 && !this.question.portique?.fait ? 0.3 : this.ponts.some((p) => p.d < 1700 && p.d > 200) ? 0.62 : 1) * (this.marche ? 0.45 : 1) - this.frein) * Math.min(1, dt * 2);
    this.fv += ((this.flux === "frustration" ? 0.8 : this.flux === "ennui" ? 1.12 : 1) - this.fv) * Math.min(1, dt * 1.5);
    const dv = this.vit * dt * this.frein * this.fv; this.monde += dv; this.dist = this.monde / METRE; this.defile += dv;
    this.pv += (this.voie - this.pv) * Math.min(1, dt * (this.glissant() ? 7 : 14)); this.appui = Math.max(0, this.appui - dt); this.choc = Math.max(0, this.choc - dt);
    this.pontsMaj(dv);
    if (this.lv) { this.lv.t += dt; if (this.lv.t >= this.lv.vie) { this.lv = null; this.c.fx.texte("La lettre s'est envolée dans le vent", this.L / 2, this.hy + 112, "#EAF2F5", 16); } }
    if (this.lettreOuv && (this.lettreOuv.t += dt) > this.dureeLettre(this.lettreOuv) + 2.6) this.lettreOuv = null;
    this.coolSaut = Math.max(0, this.coolSaut - dt);
    if (this.air > 0 && (this.air -= dt) <= 0) { this.air = 0; this.coolSaut = 0.1; c.kw.joue("poussiere", this.L / 2 + (this.pv - 1) * this.lw, this.py + 6, { intensite: 0.45 }); }
    // tour de l'île : la commune change, le décor et le ciel suivent
    const ni = etapeIdx(this.dist);
    if (ni > this.idx) { this.idx = ni; this.entreeCommune(); }
    this.voixQuestion();
    this.pal = palette(this.dist); this.majMons(); this.carrefourMaj(); this.panneauxMaj(); this.batsMaj(); this.lampesMaj();
    if (this.dist >= FIN_M && !this.boucle) { this.bouclee(); return; }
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
    if ((this.prochaine -= dt * Math.max(0.35, this.frein)) <= 0) { if (!this.question) this.apparait(); this.prochaine = this.intervalle(); }
    // soir qui tombe doucement (s'ajoute à la météo)
    if (this.t > 50 && this.eclairs === 0) { this.eclairs = 1; this.appliqueTemps(false); }

    // météo dynamique
    this.meteo(dt);

    // décor latéral
    for (const o of this.deco) o.d -= dv;
    while (this.deco.length && this.deco[0].d < -F * 0.6) this.deco.shift();
    let loin = this.deco.length ? this.deco[this.deco.length - 1].d : 0;
    while (loin < D_DECO) { loin += this.pasDeco(loin); this.ajouteDeco(loin); }

    // objets
    for (const e of this.ents) {
      e.d -= dv;
      if (e.type === "tectec" && !e.vu && e.d < 1100) { e.vu = true; c.kw.son("oiseau"); }
      if (e.envol) { e.envol += dt; continue; }
      if (e.pris) continue;
      const obst = e.type === "tectec" || e.type === "tronc" || e.type === "tangue";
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
          else if (e.type === "fiche") this.ouvrirFiche(e);
          else if (e.type === "lettre") this.ouvrirLettre(e);
          else if (e.saute) { /* déjà franchi en sautant */ }
          else if (this.envol > 0) { e.saute = true; this.bonus += 3; c.fx.texte("+3", this.L / 2 + (this.pv - 1) * this.lw, this.py - this.lw * 1.6, "#FFF3B0", 16); }
          else if ((e.type === "tronc" || e.type === "tectec" || e.type === "tangue") && this.enAir()) this.sautReussi(e);
          else if (this.choc <= 0) this.heurter(e);
        } else if (obst) e.gap = Math.min(e.gap === undefined ? 9 : e.gap, ecart - demi);
      }
      if (!e.passe && e.d < -60 && !e.pris) {
        e.passe = true;
        if (obst && !e.saute && e.gap !== undefined && e.gap < 0.28) this.frolement(e);
      }
    }
    this.ents = this.ents.filter((e) => e.d > -F * 0.65 && !e.pris && (!e.envol || e.envol < 1.2));

    this.score = Math.floor(this.dist) + this.bonus + this.precieux * 50;
    // jalons : étoiles, mètres, défi du jour
    const etoiles = this.etoilesTour();
    if (etoiles > this.etoiles) {
      this.etoiles = etoiles; c.kw.ev("niveau", this.L / 2, this.py - this.lw * 0.9); c.kw.ev("objectif", undefined, undefined, { etat: "atteint" });
      c.fx.etoiles(this.L / 2, this.py - this.lw * 0.9, 18); c.fx.texte(`★ Étoile ${etoiles} !`, this.L / 2, this.hy + 56, "#FFE066", 24); this.hud(true);
    }
    if (this.dist >= this.prochainMetre) { this.prochainMetre += 50; c.kw.ev("trouve", this.L / 2, this.hy + 56, { points: 5 }); if (Math.round(this.prochainMetre / 50) % 2 === 1) { c.kw.ev("objectif", undefined, undefined, { etat: "avance" }); c.fx.texte(`${Math.floor(this.dist)} m`, this.L / 2, this.hy + 56, "#EAF7FF", 20); } }
    const prochainEclair = ECLAIRS[this.phrase];
    if (prochainEclair && this.dist >= prochainEclair.m && !this.pontOccupe()) { this.dire("Lé vré !", prochainEclair.texte, 4.2); this.phrase++; }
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
  demi(e: Ent) { return e.type === "fleur" ? (this.envol > 0 ? 1.4 : 0.62) : e.type === "letchi" || e.type === "plume" || e.type === "fiche" ? 0.62 : e.type === "tangue" ? 0.4 : (e.larg || 1) / 2; }

  /** iakwfx lit la question du panneau dès qu'il devient lisible, puis les trois réponses de gauche à droite. */
  qLue: Ent | null = null;
  voixQuestion() {
    const q = this.questionVisible() && this.question && this.question.d < 1500 ? this.question : null;
    if (q === this.qLue) return;
    this.qLue = q;
    if (!q || !q.portique) { arreterVoix(); return; }
    const P2 = q.portique;
    lireVoix(`${P2.q.q} À gauche : ${P2.rep[0]}. Au milieu : ${P2.rep[1]}. À droite : ${P2.rep[2]}.`, `maido-${P2.q.id}`);
  }
  questionVisible() { const q = this.question; return !!q && !!q.portique && !q.portique.fait && q.d < 1800 && q.d > -40; }
  /** Le coureur franchit le portique : la voie où il se trouve est sa réponse. */
  repond(e: Ent) {
    const c = this.c, P2 = e.portique; if (!P2) return;
    P2.fait = true;
    const voie = borne(Math.round(this.pv), 0, 2), ok = voie === P2.bon, x = this.L / 2 + (this.pv - 1) * this.lw, y = this.py - this.lw * 1.1;
    this.tuteur.repondre(P2.q, ok);
    if (ok && this.pubVu) { this.bonus += 6; c.fx.texte("Bien lu, la lettre aide ! +6", x, y - 56, "#FFE3A8", 16); }
    this.pubVu = false;
    const th = THEMES_SAVOIR[P2.q.theme];
    try { window.dispatchEvent(new CustomEvent("kwfx:savoir", { detail: { jeu: "maido-run", ok, theme: P2.q.theme, niveau: P2.q.niv, aide: this.modeAide } })); } catch { /* rien */ }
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
  ouvrirLettreVent() {
    const l = this.lv; if (!l) return; const c = this.c;
    this.lv = null; this.pubVu = true; this.bonus += 5;
    this.lettreOuv = { slogan: l.indice.slogan, texte: l.indice.texte, t: 0 };
    c.kw.ev("trouve", l.px, l.py, { points: 5 }); c.fx.etoiles(l.px, l.py, 14); c.kw.joue("lusiolPei", l.px, l.py, { intensite: 0.7 });
  }
  ouvrirLettre(e: Ent) {
    const c = this.c, x = this.L / 2 + (e.voie - 1) * this.lw, y = this.py - this.lw * 0.8;
    e.pris = true; this.pubVu = true; this.bonus += 5;
    if (e.indice) this.lettreOuv = { slogan: e.indice.slogan, texte: e.indice.texte, t: 0 };
    c.kw.ev("trouve", x, y, { points: 5 }); c.fx.etoiles(x, y, 14); c.kw.joue("lusiolPei", x, y, { intensite: 0.7 });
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
    e.pris = true; this.serie++; this.serieMax = Math.max(this.serieMax, this.serie); this.fleurs++; kw75()?.pulse("prise", 0.6);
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
    this.frole++; this.bonus += 5; c.kw.ev("trouve", x, y, { points: 5 }); c.kw.eclat(x, y, "#BFF3FF", 100, 340); c.sons.swoosh(); c.fx.texte("Frôlé ! +5", x, y - 34, "#BFF3FF", 19);
    void e;
  }
  /** Une trouvaille de la bibliothèque péi : la route s'arrête, une fenêtre dit ce que c'est. */
  ouvrirFiche(e: Ent) {
    const c = this.c, f = e.fiche; if (!f) return;
    e.pris = true; const x = this.L / 2 + (e.voie - 1) * this.lw, y = this.py - this.lw * 0.4, neuf = !this.collection.has(f.id);
    if (neuf) { this.collection.add(f.id); ecrireCollection(this.collection); this.bonus += 8; } else this.bonus += 2;
    this.fichesPartie++; this.glisse = false;
    c.kw.ev("pepite", x, y); c.sons.piece(); c.fx.etoiles(x, y, 12);
    this.fiche = { f, neuf, t: 0 };
    try { window.dispatchEvent(new CustomEvent("kwfx:savoir", { detail: { jeu: "maido-run", ok: true, theme: "bibliotheque", niveau: 1, aide: "fiche", id: f.id } })); } catch { /* rien */ }
  }
  fermerFiche() { this.fiche = null; this.hud(true); }
  fenetreFicheDessin(ctx: CanvasRenderingContext2D) {
    const fi = this.fiche; if (!fi) return;
    const { L, H } = this, f = fi.f, ap = borne(fi.t * 5, 0, 1), couleur = CAT_COULEUR[f.cat];
    ctx.save(); ctx.fillStyle = `rgba(10,18,28,${0.5 * ap})`; ctx.fillRect(0, 0, L, H);
    const w = Math.min(L - 28, 520), px = (L - w) / 2, fs = Math.max(12, Math.min(19, w * 0.044, H * 0.042));
    ctx.font = `600 ${fs}px ${POLICE}`; const lig = coupe(ctx, f.texte, w - 36);
    const h = 66 + lig.length * fs * 1.3 + 46, py = Math.max(136, Math.min((H - h) / 2, H - 56 - h)) - (1 - ap) * 24;
    ctx.globalAlpha = ap; ctx.fillStyle = "rgba(0,0,0,0.3)"; arrondi(ctx, px + 4, py + 6, w, h, 20); ctx.fill();
    ctx.fillStyle = "#fffaf0"; arrondi(ctx, px, py, w, h, 20); ctx.fill();
    ctx.fillStyle = couleur; arrondi(ctx, px, py, w, 56, 20); ctx.fill(); ctx.fillRect(px, py + 36, w, 20);
    ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.font = `38px ${POLICE}`; ctx.fillStyle = "#fff"; { const im = imageFiche(f);
      if (im) { ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.arc(px + 34, py + 28, 24, 0, 7); ctx.fill(); const k = Math.min(40 / im.w, 40 / im.h); ctx.drawImage(im.src, px + 34 - (im.w * k) / 2, py + 28 - (im.h * k) / 2, im.w * k, im.h * k); }
      else ctx.fillText(f.emoji, px + 16, py + 30); }
    ctx.font = `800 ${Math.max(16, fs + 4)}px ${POLICE}`; ctx.fillText(f.nom, px + 70, py + 22);
    ctx.font = `700 ${Math.max(11, fs - 4)}px ${POLICE}`; ctx.fillStyle = "rgba(255,255,255,0.92)"; ctx.fillText(`${CAT_NOM[f.cat]}${f.cm ? ` · environ ${f.cm >= 100 ? (f.cm / 100).toString().replace(".", ",") + " m" : f.cm + " cm"}` : ""}`, px + 70, py + 43);
    ctx.fillStyle = "#26323f"; ctx.font = `600 ${fs}px ${POLICE}`; ctx.textBaseline = "top"; lig.forEach((l, i) => ctx.fillText(l, px + 18, py + 66 + i * fs * 1.3));
    ctx.textBaseline = "middle"; ctx.font = `800 ${Math.max(11, fs - 3)}px ${POLICE}`; ctx.fillStyle = fi.neuf ? "#c2460a" : "#6a7a88";
    ctx.fillText(fi.neuf ? `Nouvelle fiche ! ${this.collection.size}/${N_BIBLIOTHEQUE} dans ta bibliothèque péi` : `Déjà dans ta bibliothèque · ${this.collection.size}/${N_BIBLIOTHEQUE}`, px + 18, py + h - 32);
    ctx.textAlign = "center"; ctx.fillStyle = "#4a6a8a"; ctx.font = `700 ${Math.max(11, fs - 4)}px ${POLICE}`; if (fi.t > 0.6) ctx.fillText("Touche pour continuer", L / 2, py + h - 14);
    ctx.restore();
  }
  attraper(e: Ent) {
    const c = this.c, x = this.L / 2 + (e.voie - 1) * this.lw, y = this.py - this.lw * 0.4;
    e.pris = true; this.precieux++; kw75()?.pulse("precieux", 1);
    c.kw.ev("letchi", x, y, { n: 1 }); c.kw.ev("pepite", x, y); c.sons.piece(); c.kw.joue("koudminPei", x, y, { intensite: 0.7 });
    c.fx.texte("Letchi précieux ! +50", x, y - 46, "#FFD0D6", 22); c.fx.etoiles(x, y, 16);
  }
  heurter(e: Ent) {
    const c = this.c, x = this.L / 2 + (this.pv - 1) * this.lw, y = this.py - this.lw * 0.4;
    kw75()?.pulse("choc", 1); this.coeurs--; this.serie = 0; this.choc = 0.9; this.chocs.push(this.t); this.vit = Math.max(this.pb ? 520 : 420, this.vit * 0.82);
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
      ordre: this.ordre, t: this.t, vit: this.vit, monde: this.monde, fleurs: this.fleurs, serie: this.serie, serieMax: this.serieMax, rochers: this.rochers, brumeFleurs: this.brumeFleurs, precieux: this.precieux,
      biome: this.biome, voie: this.voie, coeurs: this.coeurs, brume: this.brume, brumeDans: this.brumeDans, prochaine: this.prochaine, libre: this.libre, nbLetchis: this.nbLetchis, prochainLetchi: this.prochainLetchi,
      etoiles: this.etoiles, prochainMetre: this.prochainMetre, phrase: this.phrase, defiAnnonce: this.defiAnnonce,
      bonus: this.bonus, sauts: this.sauts, frole: this.frole, zoizo: this.zoizo, niv: this.niv, aideDonnee: this.aideDonnee, vus: [...this.vus], temps: this.temps, tempsReste: this.tempsReste, vecu: [...this.vecu], pluieFleurs: this.pluieFleurs,
      ents: this.ents.filter((e) => !e.pris && !e.envol).slice(0, 40).map((e) => ({ type: e.type, voie: e.voie, larg: e.larg || 1, d: e.d, ph: e.ph, v: e.v })),
    };
  }
  restaurer(etat: unknown) {
    const s = etat as ReturnType<Maido["instantane"]>;
    if (!s || typeof s !== "object") return;
    if (Array.isArray(s.ordre) && s.ordre.length === 2) { this.ordre = [Math.round(Number(s.ordre[0])) || 0, s.ordre[1] === -1 ? -1 : 1]; ordonneTour(this.ordre[0], this.ordre[1]); } else { this.ordre = [0, 1]; ordonneTour(0, 1); }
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
    this.ents = Array.isArray(s.ents) ? s.ents.filter((e) => e && ["fleur", "letchi", "plume"].includes(e.type)).map((e) => ({ type: e.type, voie: borne(Math.round(n(e.voie, 1)), 0, 2), larg: borne(Math.round(n((e as { larg?: number }).larg, 1)), 1, 3), d: n(e.d, D_SPAWN), ph: n(e.ph, 0), v: Math.floor(n(e.v, 0)) % 3 })) : [];
    this.bonus = Math.max(0, n(s.bonus, this.fleurs * 10)); this.sauts = Math.max(0, n(s.sauts, 0)); this.frole = Math.max(0, n(s.frole, 0)); this.zoizo = Math.max(0, n(s.zoizo, 0));
    this.niv = borne(Math.round(n(s.niv, 1)), 1, 9); this.aideDonnee = !!s.aideDonnee; this.file = []; this.fileBande = []; this.flux = "flow"; this.air = 0;
    this.vus = new Set(Array.isArray(s.vus) ? s.vus.filter((v) => typeof v === "string").slice(0, 8) : []); this.oiseaux = []; this.prochainCiel = 6;
    this.idx = etapeIdx(this.dist); this.boucle = false; this.celebre = 0; this.pal = palette(this.dist); this.carrefours = []; this.detour = null; this.bats = []; this.lampes = []; this.prochaineLampe = this.monde + 300; this.prochainBat = this.monde + 1500; this.pubs = []; this.qSuivante = null; this.pubVu = false; this.prochainCar = Object.keys(CARREFOURS).map(Number).find((k) => (k * LONG + CAR_M) > this.dist) ?? N_ETAPES; this.mons = []; this.prochainMon = this.idx; this.mQ = this.dist + 10; this.majMons(); this.ponts = []; this.question = null; this.envol = 0; this.haut = 0; this.betes = []; this.prochainePlume = this.t + 20; this.remplirDeco(); this.score = Math.floor(this.dist) + this.bonus + this.precieux * 50;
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
  /** Faisceaux de soleil (version 2D des rayons de lumière du socle 3D) : quelques bandes douces qui partent du soleil, en lumière additive. */
  faisceaux(ctx: CanvasRenderingContext2D) {
    if (this.rayonsAlpha < 0.02 || this.qual < 0.7) return;
    const { L, H, hy } = this, sx = L * 0.8, sy = hy * 0.12, a = this.rayonsAlpha * (1 - 0.6 * this.pal.soir) * (1 + this.brumeAlpha);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i++) {
      const ang = 1.95 + i * 0.2 + Math.sin(this.t * 0.35 + i * 1.7) * 0.025, larg = 0.045 + (i % 3) * 0.015, long = Math.max(L, H) * 1.3;
      const x1 = sx + Math.cos(ang - larg) * long, y1 = sy + Math.sin(ang - larg) * long, x2 = sx + Math.cos(ang + larg) * long, y2 = sy + Math.sin(ang + larg) * long;
      const g = ctx.createLinearGradient(sx, sy, sx + Math.cos(ang) * long * 0.8, sy + Math.sin(ang) * long * 0.8);
      const pulse = 0.75 + 0.25 * Math.sin(this.t * 0.6 + i * 2.1);
      g.addColorStop(0, `rgba(255,236,190,${0.2 * a * pulse})`); g.addColorStop(1, "rgba(255,236,190,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H, hy, py, lw } = this, S = lutins();
    const ton = this.pal.soir, K = kw75(), amb: string = K?.pret ? K.ambiance(ton, this.temps) : "jour", vent = VENT_MS[this.temps] ?? 2.5;
    let budget = 1; // une copie éclairée calculée par image au plus : pas d'à-coup
    this.ciel(ctx, ton);
    this.sol(ctx, ton);
    this.carrefourSol(ctx, ton);
    this.batsDessin(ctx);
    // décor latéral, du plus loin au plus proche
    for (let i = this.deco.length - 1; i >= 0; i--) {
      const o = this.deco[i], s = this.echelle(o.d); if (o.d > D_DECO) continue;
      const y = this.ordonnee(s), x = L / 2 + this.courbe(o.d, s) + o.cote * o.ecart * lw * s;
      const sp = S.deco[o.v], k = (lw * 1.15 / sp.w) * s * ECH_DECO[o.v] * (o.k ?? 1);
      if (x < -sp.w * k || x > L + sp.w * k || sp.w * k < 3) continue;
      if (this.qual < 0.7 && o.d > 900 && (i & 1)) continue; // appareil qui peine : on allège le lointain
      ctx.globalAlpha = borne((s - 0.1) * 6, 0, 1);
      const w = sp.w * k, h = sp.h * k;
      if (K?.pret && this.qual >= 0.7) {
        // ombre au sol, du côté opposé au soleil ; relief éclairé par le noyau ; perspective aérienne ; balancement au vent
        const A = K.lumieres[amb], oy = y + h * 0.02;
        ctx.save(); ctx.globalAlpha *= A.ombre * 1.6; ctx.fillStyle = "#1c2a1a";
        ctx.beginPath(); ctx.ellipse(x - w * 0.12 * A.allonge, oy, w * (0.28 + 0.1 * A.allonge), Math.max(2, h * 0.04), 0, 0, 7); ctx.fill(); ctx.restore();
        let img: HTMLCanvasElement = K.relief(sp.cv, amb, 0.75, true);
        if (!img) { if (budget > 0) { budget--; img = K.relief(sp.cv, amb, 0.75); } else img = sp.cv; }
        const bm = Math.min(0.55, K.brume(o.d / METRE, 0.03) * (1 + this.brumeAlpha));
        if (bm > 0.04) img = K.voile(img, bm, amb);
        const sw = ECH_VENT[o.v] ? K.vent(vent, this.t * 1.3 + o.d * 0.0007 + o.v, ECH_VENT[o.v]) * 0.5 : 0;
        if (Math.abs(sw) > 0.002) { ctx.save(); ctx.translate(x, y - h * 0.06); ctx.transform(1, 0, sw, 1, 0, 0); ctx.drawImage(img, -w / 2, -h * 0.88, w, h); ctx.restore(); }
        else ctx.drawImage(img, x - w / 2, y - h * 0.94, w, h);
      } else ctx.drawImage(sp.cv, x - w / 2, y - h * 0.94, w, h);
    }
    ctx.globalAlpha = 1;
    this.lampesDessin(ctx);
    this.monumentsDessin(ctx);
    this.lettreVentDessin(ctx);
    this.carrefourDessin(ctx);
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
    // poussière de lumière, pétales et pollen qui flottent dans le sentier, portés par le vent de la météo
    if (K?.pret && this.qual >= 0.7) {
      const A = K.lumieres[amb], n = this.glissant() ? 0 : 26;
      for (let i = 0; i < n; i++) {
        const u = graineBruit(i, 71), v = graineBruit(i, 72), ph = graineBruit(i, 73) * 6.28;
        const x = ((u * (L + 80) + this.t * (8 + vent * 3) * (0.6 + v)) % (L + 80)) - 40, y = hy + (H - hy) * (0.12 + 0.78 * ((v + this.t * 0.012 * (0.5 + u)) % 1)) + Math.sin(this.t * 1.4 + ph) * 6;
        ctx.globalAlpha = 0.28 + 0.3 * Math.sin(this.t * 2 + ph) ** 2; ctx.fillStyle = i % 5 === 0 ? "#ffd6dc" : css255(A.chaud);
        ctx.beginPath(); ctx.arc(x, y, 1.1 + v * 1.8, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // vignette douce : le regard reste sur le sentier
      const vg = ctx.createRadialGradient(L / 2, py, Math.min(L, H) * 0.45, L / 2, py, Math.max(L, H) * 0.85); vg.addColorStop(0, "rgba(10,24,10,0)"); vg.addColorStop(1, "rgba(10,24,10,0.28)");
      ctx.fillStyle = vg; ctx.fillRect(0, 0, L, H);
    }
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
    this.faisceaux(ctx);
    if (this.pluieAlpha > 0.01) { ctx.fillStyle = `rgba(48,68,86,${0.2 * this.pluieAlpha})`; ctx.fillRect(0, 0, L, H); }
    if (this.avert > 0) { const a = 0.35 * Math.min(1, this.avert / 0.3); ctx.fillStyle = `rgba(221,243,255,${a})`; ctx.fillRect(this.avertDir > 0 ? L - 6 : 0, hy, 6, H - hy); }
    if (ton > 0) { ctx.fillStyle = `rgba(255,140,60,${0.1 * ton})`; ctx.fillRect(0, 0, L, H); }
    this.nuitDessin(ctx);
    if (this.serie >= 3) texteContour(ctx, `Série ×${this.serie}`, L / 2 + (this.pv - 1) * lw, py - lw * 1.45, Math.min(18, lw * 0.18), "#ffe066");
    this.parcoursDessin(ctx);
    for (const p of this.ponts.slice().sort((a, b) => b.d - a.d)) this.panneauHaut(ctx, p.d, p.titre, p.texte);
    this.marcheDessin(ctx);
    this.lettreOuverteDessin(ctx);
    this.fenetreFicheDessin(ctx);
  }

  ciel(ctx: CanvasRenderingContext2D, ton: number) {
    const { L, hy } = this, S = lutins();
    const g = ctx.createLinearGradient(0, 0, 0, hy + 10);
    const gr = this.pluieAlpha * 0.65;
    const ciel3 = (a: string, b: string, k: number) => { const m = hex(a), n = hex(b), g = hex("#7d8f9c"); const f = (i: number) => Math.round((m[i] + (n[i] - m[i]) * k) * (1 - gr) + g[i] * gr); return `rgb(${f(0)},${f(1)},${f(2)})`; };
    const pc = this.pal.ciel; g.addColorStop(0, ciel3(pc[0], "#3a5b9a", ton)); g.addColorStop(0.62, ciel3(pc[1], "#f0a368", ton)); g.addColorStop(1, ciel3(pc[2], "#ffd9a2", ton));
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, hy + 12);
    const sx = L * 0.78, sy = hy * (0.42 + ton * 0.3), sr = Math.max(46, hy * 0.5);
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 2.2); sg.addColorStop(0, mix("#fff7cc", "#ffd27a", ton)); sg.addColorStop(0.18, "rgba(255,244,190,0.7)"); sg.addColorStop(1, "rgba(255,230,160,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, 0, L, hy + 12);
    this.rayons(ctx, sx, sy, gr);
    // nuages du ciel
    ctx.globalAlpha = 0.85 - ton * 0.25;
    for (let i = 0; i < 4; i++) { const x = (((i * 0.31 + this.t * (0.004 + i * 0.002)) % 1.3) * (L + 240)) - 200; ctx.drawImage(S.nuage.cv, x, hy * (0.1 + i * 0.1), 150 + i * 30, 54 + i * 10); }
    ctx.globalAlpha = 1;
    this.arcEnCiel(ctx);
    for (const o of this.oiseaux) this.oiseauCiel(ctx, o);
    // remparts lointains puis forêt des Hauts, avec la mer de nuages au pied du belvédère
    this.merDessin(ctx, ton);
    this.crete(ctx, hy + 4, hy * 0.34, mix(this.pal.relief[0], "#a58bb5", ton), 1.7 + this.gr * 0.0013, 0.0006, 4 + (this.gr % 3));
    this.volcanDessin(ctx, ton);
    this.fondPhotoDessin(ctx, ton, gr);
    ctx.globalAlpha = 0.95 * (1 - this.pal.mer * 0.75);
    for (let i = 0; i < 7; i++) { const x = (((i * 0.19 + this.t * 0.003) % 1.15) * (L + 320)) - 220; ctx.drawImage(S.nuage.cv, x, hy - 20 - (i % 2) * 6, 220, 74); }
    ctx.globalAlpha = 1;
    this.crete(ctx, hy + 8, hy * 0.2, mix(this.pal.relief[1], "#4a4a52", ton * 0.6), 3.1 + this.gr * 0.0007, 0.0011, 6 + (this.gr % 4));
    // brume d'horizon : l'air se charge d'humidité et fond le relief dans le ciel, sans bande nette
    { const K = kw75(), hz: number[] = K?.pret ? K.lumieres[K.ambiance(ton, this.temps)].haze : [0.95, 0.94, 0.86], c = `${Math.round(hz[0] * 255)},${Math.round(hz[1] * 255)},${Math.round(hz[2] * 255)}`;
      const hb = ctx.createLinearGradient(0, hy - hy * 0.42, 0, hy + 12); hb.addColorStop(0, `rgba(${c},0)`); hb.addColorStop(0.7, `rgba(${c},${0.32 + ton * 0.1})`); hb.addColorStop(1, `rgba(${c},0.55)`); ctx.fillStyle = hb; ctx.fillRect(0, hy - hy * 0.42, L, hy * 0.42 + 12); }
  }
  crete(ctx: CanvasRenderingContext2D, y: number, h: number, couleur: string, graine: number, vitesse: number, pic: number) {
    // relief lointain : crête fractale, ombrée du haut (éclairé, voilé de brume) vers le bas (sombre), liseré de lumière et lisière de forêt
    const L = this.L, dec = this.monde * vitesse * L, K = kw75(), hz = K?.pret ? K.lumieres[K.ambiance(this.pal.soir, this.temps)].haze : [0.86, 0.94, 0.96];
    const top = (x: number) => y - h * (0.18 + 0.82 * fbm1((x + dec) / L * pic * 0.9 + graine * 3.7, Math.floor(graine * 10)));
    const g = ctx.createLinearGradient(0, y - h, 0, y + 4);
    g.addColorStop(0, mixRgb(couleur, hz, 0.38)); g.addColorStop(0.55, couleur); g.addColorStop(1, mix2(couleur, "#1f3a2a", 0.28));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-10, y + 4);
    for (let x = -10; x <= L + 10; x += 6) ctx.lineTo(x, top(x));
    ctx.lineTo(L + 10, y + 4); ctx.closePath(); ctx.fill();
    // liseré de lumière côté soleil et dentelle de cimes d'arbres
    ctx.save(); ctx.strokeStyle = `rgba(${hz.map((v: number) => Math.round(v * 255)).join(",")},0.35)`; ctx.lineWidth = 1.4; ctx.beginPath();
    for (let x = -10; x <= L + 10; x += 6) { const t = top(x) + 1; x < 0 ? ctx.moveTo(x, t) : ctx.lineTo(x, t); } ctx.stroke();
    ctx.fillStyle = mix2(couleur, "#18301f", 0.22); const r = Math.min(4.5, Math.max(2, h * 0.045));
    for (let x = -6; x <= L + 6; x += r * 1.7) { const t = top(x); ctx.beginPath(); ctx.arc(x, t + r * 0.7, r * (0.8 + 0.5 * graineBruit(Math.floor((x + dec) / (r * 1.7)), 5)), 0, 7); ctx.fill(); }
    ctx.restore();
  }

  sol(ctx: CanvasRenderingContext2D, ton: number) {
    const { L, H, hy, lw } = this;
    ctx.fillStyle = sombre(this.pal.herbe[0], ton); ctx.fillRect(0, hy, L, H - hy);
    const k0 = Math.floor(this.monde / SEG) - 2, kMax = k0 + Math.ceil((D_DECO + 200) / SEG) + 3;
    const herbe = [sombre(this.pal.herbe[0], ton), sombre(this.pal.herbe[1], ton)];
    const terre = [sombre(this.pal.sentier[0], ton), sombre(this.pal.sentier[1], ton)];
    for (let k = kMax; k >= k0; k--) {
      const d0 = k * SEG - this.monde, d1 = d0 + SEG;
      if (d0 > D_DECO + 300) continue;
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
    // lisière de forêt à l'horizon : le sentier se perd derrière les arbres, plus de bandeau vert vide
    { const base = sombre(this.pal.herbe[0], ton), hh = Math.max(5, (this.py - hy) * 0.05), dec = this.monde * 0.0004 * L;
      const top = (x: number) => hy + 3 - hh * (0.35 + 0.65 * fbm1((x + dec) / 26, 61));
      ctx.fillStyle = mix2(base, "#16301d", 0.35); ctx.beginPath(); ctx.moveTo(-5, hy + 6); for (let x = -5; x <= L + 5; x += 4) ctx.lineTo(x, top(x)); ctx.lineTo(L + 5, hy + 6); ctx.closePath(); ctx.fill(); }
    // sentier mouillé : la brillance vient du noyau (sol moins rugueux quand il est humide) et reflète le ciel
    const K = kw75();
    if (K?.pret && this.pluieAlpha > 0.02) {
      const br = (0.8 - K.mat(0.8, 1)) * this.pluieAlpha * 1.4, pc = this.pal.ciel[2];
      const gl = ctx.createLinearGradient(0, hy, 0, H); gl.addColorStop(0, "rgba(255,255,255,0)"); gl.addColorStop(0.5, `rgba(${hex(pc).join(",")},${0.5 * br})`); gl.addColorStop(1, `rgba(${hex(pc).join(",")},${0.18 * br})`);
      ctx.fillStyle = gl; ctx.beginPath(); ctx.moveTo(L / 2 - 1.75 * lw * this.echelle(0), this.ordonnee(this.echelle(0))); ctx.lineTo(L / 2 - 1.75 * lw * this.echelle(D_SPAWN), hy); ctx.lineTo(L / 2 + 1.75 * lw * this.echelle(D_SPAWN), hy); ctx.lineTo(L / 2 + 1.75 * lw * this.echelle(0), this.ordonnee(this.echelle(0))); ctx.lineTo(L, H); ctx.lineTo(0, H); ctx.closePath(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    }
    // flaques : taches de ciel sur le sentier mouillé, avec les ronds des gouttes. Leur reflet vient de Fresnel (noyau) : plus on regarde loin, plus la flaque renvoie le ciel.
    if (this.pluieAlpha > 0.05) {
      const fr: number = K?.pret ? (K.eau(0.22, 0.3, 0.6)?.reflection ?? 0.5) : 0.5, ciel = hex(this.pal.ciel[2]), cielH = hex(this.pal.ciel[0]);
      const kf0 = Math.floor(this.monde / SEG), nb = Math.round(D_SPAWN / SEG);
      for (let k = kf0 + nb; k >= kf0 - 1; k--) {
        if (graineBruit(k, 91) > 0.46) continue;
        const d = k * SEG + SEG * (0.15 + 0.7 * graineBruit(k, 93)) - this.monde, s2 = this.echelle(d);
        if (d < -F * 0.5 || s2 < 0.07) continue;
        const v = (graineBruit(k, 92) - 0.5) * 2.5, y = this.ordonnee(s2), x = this.abscisse(1, d, s2) + v * lw * s2;
        const rx = lw * s2 * (0.38 + 0.5 * graineBruit(k, 94)), ry = Math.max(1.2, rx * 0.2 * (1 + 0.8 * s2)), fond = Math.min(1, (s2 - 0.07) * 5);
        const a = Math.min(0.85, (0.28 + 0.6 * fr) * this.pluieAlpha) * fond;
        ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a;
        const g = ctx.createLinearGradient(0, -ry, 0, ry); g.addColorStop(0, `rgb(${cielH.join(",")})`); g.addColorStop(1, `rgb(${ciel.join(",")})`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 7); ctx.fill();
        ctx.globalAlpha = a * 0.7; ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = Math.max(1, 2 * s2);
        for (let r = 0; r < 2; r++) { const ph = (this.t * 0.9 + graineBruit(k, 95 + r) * 3 + r * 0.5) % 1; ctx.globalAlpha = a * 0.75 * (1 - ph); ctx.beginPath(); ctx.ellipse((graineBruit(k, 97 + r) - 0.5) * rx, (graineBruit(k, 99 + r) - 0.5) * ry, rx * 0.32 * ph + 1, ry * 0.32 * ph + 0.5, 0, 0, 7); ctx.stroke(); }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    // brume de distance : le sentier se perd dans l'air des Hauts
    const f = ctx.createLinearGradient(0, hy, 0, hy + (this.py - hy) * 0.55);
    { const hz2: number[] = K?.pret ? K.lumieres[K.ambiance(ton, this.temps)].haze : [0.95, 0.94, 0.86], cr = hz2.map((v: number) => Math.round(v * 255)).join(","); f.addColorStop(0, `rgba(${cr},0.6)`); f.addColorStop(0.35, `rgba(${cr},0.18)`); f.addColorStop(1, `rgba(${cr},0)`); }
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
    } else if (e.type === "lettre") {
      const w = lw * 0.66 * s, h = w * 0.66, bob = Math.sin(this.t * 4 + e.ph) * h * 0.1, cy = y - h * 1.1 + bob;
      ctx.drawImage(S.lueur.cv, x - w * 1.3, cy - w * 1.1, w * 2.6, w * 2.2);
      ctx.fillStyle = "rgba(30,18,10,0.22)"; ctx.beginPath(); ctx.ellipse(x, y, w * 0.5, h * 0.12, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(x, cy); ctx.rotate(-0.06);
      ctx.fillStyle = "#f7ecd0"; arrondi(ctx, -w / 2, -h / 2, w, h, w * 0.06); ctx.fill();
      ctx.strokeStyle = "#b8955c"; ctx.lineWidth = Math.max(1, w * 0.025); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(0, h * 0.08); ctx.lineTo(w / 2, -h / 2); ctx.stroke();
      ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.arc(0, h * 0.08, w * 0.11, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.beginPath(); ctx.arc(-w * 0.03, h * 0.04, w * 0.035, 0, 7); ctx.fill();
      ctx.restore();
    } else if (e.type === "fleur") {
      const sp = S.fleur, k = ((lw * 0.62) / sp.w) * s * (1 + 0.05 * Math.sin(this.t * 4 + e.ph)), h = sp.h * k;
      ctx.drawImage(sp.cv, x - (sp.w * k) / 2, y - h * 0.85, sp.w * k, h);
    } else if (e.type === "letchi") {
      const r = lw * 0.42 * s, bob = Math.sin(this.t * 5) * r * 0.08, cy = y - r * 1.15 + bob;
      ctx.drawImage(S.lueur.cv, x - r * 2, cy - r * 2, r * 4, r * 4);
      const im = this.c.img("letchi-reel");
      if (im && im.complete && im.naturalWidth > 0) ctx.drawImage(im, x - r, cy - r, r * 2, r * 2);
      else { ctx.fillStyle = "#E8283A"; ctx.beginPath(); ctx.arc(x, cy, r * 0.8, 0, 7); ctx.fill(); }
    } else if (e.type === "fiche" && e.fiche) {
      const r = lw * 0.4 * s, cy = y - r * 1.5 + Math.sin(this.t * 4 + e.ph) * r * 0.1, col = CAT_COULEUR[e.fiche.cat];
      ctx.drawImage(S.lueur.cv, x - r * 2.3, cy - r * 2.3, r * 4.6, r * 4.6);
      ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.arc(x, cy, r, 0, 7); ctx.fill(); ctx.lineWidth = Math.max(2, r * 0.18); ctx.strokeStyle = col; ctx.stroke();
      ctx.font = `${Math.max(8, r * 1.15)}px ${POLICE}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000"; { const im = imageFiche(e.fiche); if (im) { const k = Math.min((r * 1.7) / im.w, (r * 1.7) / im.h); ctx.drawImage(im.src, x - (im.w * k) / 2, cy - (im.h * k) / 2, im.w * k, im.h * k); } else ctx.fillText(e.fiche.emoji, x, cy + r * 0.05); }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + r * 0.78, cy - r * 0.78, r * 0.3, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = `800 ${Math.max(6, r * 0.42)}px ${POLICE}`; ctx.fillText("?", x + r * 0.78, cy - r * 0.76);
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
      const aile = Math.sin(this.t * 22 + e.ph) > 0 ? 1 : 0, sp = S.tec[aile], k = ((lw * 0.5) / sp.w) * s;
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
    ctx.save(); ctx.translate(px, py - bob * k - haut); ctx.scale(k, k); { const pu = kw75()?.pulses(); if (pu?.active) ctx.scale(pu.scale, pu.scale); } ctx.rotate(incl);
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
      // savates : semelle plate de couleur, deux brides, pied nu
      const fx = cote * 8 + sw * 3, fy = -4 - lift;
      ctx.fillStyle = "#b9784f"; ctx.beginPath(); ctx.ellipse(fx, fy - 3, 6, 4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = cote > 0 ? "#2fa6c9" : "#e8742a"; ctx.beginPath(); ctx.ellipse(fx, fy, 8.5, 3.6, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = cote > 0 ? "#f6c431" : "#fff2d6"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, fy - 1); ctx.lineTo(fx - 4, fy - 5); ctx.moveTo(fx, fy - 1); ctx.lineTo(fx + 4, fy - 5); ctx.stroke();
    }
    // bras qui balancent
    for (const cote of [-1, 1]) {
      const sw = Math.sin(ph + (cote > 0 ? 0 : Math.PI));
      ctx.strokeStyle = "#b9784f"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cote * 16, -62); ctx.lineTo(cote * 22, -44 + sw * 6); ctx.stroke();
    }
    // t-shirt et sac à dos
    ctx.fillStyle = "#d83a2b"; arrondi(ctx, -16, -70, 32, 38, 10); ctx.fill();
    // le bertel (sac) sur le dos : rabat, poche et sangles sur les épaules
    ctx.fillStyle = "#2b6cb0"; arrondi(ctx, -15, -72, 30, 40, 9); ctx.fill();
    ctx.fillStyle = "#1f4f86"; arrondi(ctx, -15, -72, 30, 13, 8); ctx.fill();
    ctx.fillStyle = "#3a82cc"; arrondi(ctx, -9, -50, 18, 14, 4); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.25)"; arrondi(ctx, -12, -68, 6, 28, 3); ctx.fill();
    ctx.strokeStyle = "#16406e"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-9, -72); ctx.lineTo(-11, -58); ctx.moveTo(9, -72); ctx.lineTo(11, -58); ctx.stroke();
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
    const k = Math.max(0.5, Math.min(0.95, this.hy / 230)), vit = o.esp === "papangue" ? 2.2 : o.esp === "petrel" ? 4 : 5.5;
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
    if (!P2.fait) this.panneauHaut(ctx, e.d, undefined, `${THEMES_SAVOIR[P2.q.theme].icone} ${P2.q.q}`, true);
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
  /** La lettre-indice flotte dans l'air, à l'arrière-plan ; dans ses dernières secondes le vent l'emporte. */
  lettreVentDessin(ctx: CanvasRenderingContext2D) {
    const l = this.lv; if (!l) return;
    const S = lutins(), fuite = borne((l.t - (l.vie - 2.6)) / 2.6, 0, 1), w = borne(this.lw * 0.62, 34, 70) * (1 + 0.1 * (l.t / l.vie)), h = w * 0.66;
    const x = l.x + Math.sin(l.t * 1.3) * 12 + fuite * fuite * this.L * 0.9 * l.dir, y = l.y + Math.sin(l.t * 2.1) * 6 - fuite * this.hy * 0.45;
    l.px = x; l.py = y; l.r = Math.max(40, w * 0.95);
    ctx.save(); ctx.globalAlpha = 1 - fuite * 0.4;
    const pulse = 0.5 + 0.5 * Math.sin(l.t * 5);
    ctx.drawImage(S.lueur.cv, x - w * 1.6, y - w * 1.3, w * 3.2, w * 2.6);
    ctx.strokeStyle = `rgba(255,236,170,${0.25 + 0.4 * pulse})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, w * (0.8 + 0.25 * pulse), 0, 7); ctx.stroke();
    if (fuite > 0) { ctx.strokeStyle = "rgba(235,245,250,0.55)"; ctx.lineWidth = 1.6; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - l.dir * (w * 0.7 + i * 14), y - h * 0.4 + i * 7); ctx.lineTo(x - l.dir * (w * 1.6 + i * 22), y - h * 0.4 + i * 7); ctx.stroke(); } }
    ctx.translate(x, y); ctx.rotate(Math.sin(l.t * 1.7) * 0.12 + fuite * fuite * l.dir * 3.5);
    ctx.fillStyle = "#f7ecd0"; arrondi(ctx, -w / 2, -h / 2, w, h, w * 0.06); ctx.fill();
    ctx.strokeStyle = "#b8955c"; ctx.lineWidth = Math.max(1, w * 0.025); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(0, h * 0.08); ctx.lineTo(w / 2, -h / 2); ctx.stroke();
    ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.arc(0, h * 0.08, w * 0.11, 0, 7); ctx.fill();
    ctx.restore();
    if (l.t < 5 && fuite === 0) texteContour(ctx, "Touche !", x, y - h * 1.1, 14, "#fff7d6");
  }
  dureeLettre(l: { texte: string }) { return Math.min(11, Math.max(6, 4.5 + l.texte.length * 0.05)); }
  /** La lettre s'ouvre en haut de l'écran avec l'indice, puis elle se consume. */
  lettreOuverteDessin(ctx: CanvasRenderingContext2D) {
    const l = this.lettreOuv; if (!l) return;
    const { L, H } = this, lec = this.dureeLettre(l), brule = borne((l.t - lec) / 2.6, 0, 1), ouvre = borne(l.t / 0.45, 0, 1);
    const w = Math.min(L - 24, 440), x0 = (L - w) / 2, y0 = H > L && L < 520 ? 172 : 126, fs = 14; // en portrait étroit, sous la pastille des cœurs
    ctx.save(); ctx.font = `700 ${fs}px ${POLICE}`;
    const lignes = coupe(ctx, l.texte, w - 28), lt: string[] = [], h = 34 + lt.length * 19 + lignes.length * 18 + 14;
    const hv = h * (1 - brule), ease = 1 - Math.pow(1 - ouvre, 3); this.lettreBas = y0 + h;
    ctx.translate(0, -(1 - ease) * (y0 + h + 30));
    ctx.beginPath(); ctx.rect(x0 - 8, y0 - 30, w + 16, 30 + hv); ctx.clip();
    ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 10; ctx.fillStyle = "#f7ecd0"; arrondi(ctx, x0, y0, w, h, 8); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = "#b8955c"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#e9d9b0"; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + w / 2, y0 - 22); ctx.lineTo(x0 + w, y0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.arc(x0 + w / 2, y0 - 6, 7, 0, 7); ctx.fill();
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    let ty = y0 + 14; ctx.fillStyle = "#8a4b12"; ctx.font = `800 ${fs}px ${POLICE}`; lt.forEach((t, i) => ctx.fillText(t, x0 + 14, ty + i * 19)); ty += lt.length * 19 + 6;
    ctx.fillStyle = "#3a2410"; ctx.font = `700 ${fs}px ${POLICE}`; lignes.forEach((t, i) => ctx.fillText(t, x0 + 14, ty + i * 18));
    ctx.restore();
    if (brule > 0 && brule < 1) {
      const yf = y0 + hv, n = Math.max(6, Math.floor(w / 14));
      ctx.save(); ctx.fillStyle = "#2b1a0e"; ctx.beginPath(); ctx.moveTo(x0, yf - 7);
      for (let i = 0; i <= n; i++) ctx.lineTo(x0 + (i / n) * w, yf - 3 - Math.abs(Math.sin(i * 12.9 + 1)) * 8); ctx.lineTo(x0 + w, yf + 2); ctx.lineTo(x0, yf + 2); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < n; i++) {
        const fx = x0 + ((i + 0.5) / n) * w, fh = (10 + Math.abs(Math.sin(i * 7.3)) * 16) * (1 + 0.45 * Math.sin(this.t * 13 + i * 2.1)), fw = w / n * 0.6;
        const g = ctx.createLinearGradient(0, yf, 0, yf - fh); g.addColorStop(0, "rgba(255,190,60,0.95)"); g.addColorStop(0.6, "rgba(255,110,30,0.7)"); g.addColorStop(1, "rgba(255,60,20,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(fx - fw, yf); ctx.quadraticCurveTo(fx - fw * 0.2, yf - fh * 0.5, fx, yf - fh); ctx.quadraticCurveTo(fx + fw * 0.2, yf - fh * 0.5, fx + fw, yf); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      if (Math.random() < 0.35) this.c.fx.etoiles(x0 + Math.random() * w, yf - 6, 1);
    }
  }
  beteDessin(ctx: CanvasRenderingContext2D, b: Bete) {
    if (b.d > D_SPAWN + 200) return;
    const d = BETES[b.esp], im = this.c.img(d.img); if (!im || !im.complete || im.naturalWidth <= 0) return;
    const s = this.echelle(b.d), y0 = this.ordonnee(s), a = borne((s - 0.1) * 6, 0, 1) * (b.parti > 0 ? Math.max(0, 1 - b.parti * 0.6) : 1);
    if (a <= 0.02) return;
    const w = this.lw * echelleAnimal(CM_BETE[b.esp], 1.25) * s, h = (w * im.naturalHeight) / im.naturalWidth, p = b.parti, vol = p > 0;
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
  /** Décors dessinés d'après La Réunion (remparts, cascades, laves, lagon, canne...) : plus aucune photo, et chaque partie a sa graine. */
  fondPhotoDessin(ctx: CanvasRenderingContext2D, ton: number, gr: number) {
    const { pa, pb, kp } = this.pal, base = (0.95 - ton * 0.25) * (1 - gr * 0.45);
    this.sceneReunion(ctx, pa, base * (pb !== pa ? 1 - kp : 1), ton);
    if (pb !== pa && kp > 0) this.sceneReunion(ctx, pb, base * kp, ton);
  }
  sceneReunion(ctx: CanvasRenderingContext2D, cle: string, a: number, ton: number) {
    if (a <= 0.02 || !cle) return;
    const L = this.L, hy = this.hy * 1.5, b = this.hy + 6, R = (i: number, g: number) => graineBruit(i, this.gr + g), dx = Math.sin(this.t * 0.04) * L * 0.02 - this.monde * 0.0003 % L;
    const nuit = (c1: string, c2: string) => mix(c1, c2, ton);
    const K = kw75(), hz: number[] = K?.pret ? K.lumieres[K.ambiance(this.pal.soir, this.temps)].haze : [0.86, 0.94, 0.96];
    const rempart = (h: number, c1: string, c2: string, g: number, n = 9) => {
      // rempart naturel : crête fractale, ombrée et voilée de brume vers le haut, fines coulées d'érosion et lisière de forêt
      const base = nuit(c1, c2), top = (x: number) => b - h * (0.3 + 0.7 * fbm1(x / L * n * 0.55 + g * 1.3 + dx / L, g));
      const gr = ctx.createLinearGradient(0, b - h, 0, b); gr.addColorStop(0, mixRgb(base, hz, 0.4)); gr.addColorStop(0.55, base); gr.addColorStop(1, mix2(base, "#1f3a2a", 0.3));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-10, b);
      for (let x = -10; x <= L + 10; x += 6) ctx.lineTo(x, top(x));
      ctx.lineTo(L + 10, b); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.lineCap = "round";
      for (let i = 0; i < n * 5; i++) { const x = R(i, g + 3) * L, t = top(x); ctx.strokeStyle = i % 3 ? "rgba(20,44,30,0.13)" : "rgba(255,255,255,0.07)"; ctx.lineWidth = 1.6 + R(i, g + 4) * 2.6; ctx.beginPath(); ctx.moveTo(x, t + 3); ctx.lineTo(x + (R(i, g + 5) - 0.5) * 6, t + h * (0.18 + R(i, g + 6) * 0.4)); ctx.stroke(); }
      ctx.fillStyle = mix2(base, "#16301d", 0.25); const r = Math.min(4, Math.max(1.6, h * 0.035));
      for (let x = -6; x <= L + 6; x += r * 1.6) { const t = top(x); ctx.beginPath(); ctx.arc(x, t + r * 0.8, r * (0.8 + 0.5 * R(Math.floor(x / (r * 1.6)), g + 7)), 0, 7); ctx.fill(); }
      ctx.restore();
    };
    const cascade = (x: number, haut: number, bas: number, w: number) => {
      const g = ctx.createLinearGradient(0, haut, 0, bas); g.addColorStop(0, "rgba(255,255,255,0.15)"); g.addColorStop(1, "rgba(255,255,255,0.85)");
      ctx.strokeStyle = g; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, haut); ctx.quadraticCurveTo(x + w, (haut + bas) / 2, x - w * 0.4, bas); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.ellipse(x - w * 0.4, bas, w * 3.2, w * 1.1, 0, 0, 7); ctx.fill();
    };
    const arbre = (x: number, y: number, h: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y - h * 0.65, h * 0.38, h * 0.38, 0, 0, 7); ctx.fill(); ctx.fillRect(x - h * 0.03, y - h * 0.3, h * 0.06, h * 0.3); };
    const palme = (x: number, y: number, h: number, col: string) => { ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, h * 0.06); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + h * 0.08, y - h * 0.5, x + h * 0.02, y - h); ctx.stroke(); for (let k = 0; k < 6; k++) { const an = -Math.PI / 2 + (k - 2.5) * 0.55; ctx.beginPath(); ctx.moveTo(x + h * 0.02, y - h); ctx.quadraticCurveTo(x + Math.cos(an) * h * 0.4, y - h + Math.sin(an) * h * 0.3, x + Math.cos(an) * h * 0.55, y - h + Math.sin(an) * h * 0.4 + h * 0.18); ctx.stroke(); } };
    ctx.save(); ctx.globalAlpha = a;
    const vert = nuit("#3f6a45", "#2b3a4a"), vertC = nuit("#5b8a4c", "#3c4a5a"), roche = nuit("#4d4650", "#2c2836");
    switch (cle) {
      case "ph-nord": {   // Saint-Denis : la Montagne, les canons du Barachois
        rempart(hy * 0.55, "#5f7f58", "#3a4658", 11, 7);
        ctx.fillStyle = nuit("#6a6258", "#3c3642"); ctx.fillRect(0, b - 10, L, 10);
        for (let i = 0; i < 6; i++) { const x = L * (0.1 + i * 0.16) + dx * 0.3, y = b - 12; ctx.fillStyle = nuit("#8a4a28", "#4a2a20"); ctx.save(); ctx.translate(x, y); ctx.rotate(-0.22); ctx.fillRect(-14, -4, 30, 7); ctx.restore(); ctx.fillStyle = nuit("#3a342e", "#26222a"); ctx.beginPath(); ctx.arc(x - 6, y + 2, 5, 0, 7); ctx.fill(); }
        break; }
      case "ph-niagara": case "ph-salazie": {   // remparts couverts de cascades
        rempart(hy * 0.78, "#476a4a", "#2c3a4c", 21, 8);
        const n = 2 + Math.floor(R(1, 3) * 3); for (let i = 0; i < n; i++) cascade(L * (0.12 + R(i, 4) * 0.76) + dx * 0.4, b - hy * (0.5 + R(i, 5) * 0.2), b - 6, 2.4 + R(i, 6) * 2);
        break; }
      case "ph-colosse": {   // champs de canne, cheminée d'usine
        rempart(hy * 0.5, "#6a8a56", "#3a4a58", 31, 6);
        for (let k = 0; k < 3; k++) { ctx.fillStyle = nuit(["#7fae4a", "#6c9c3e", "#5a8a36"][k], "#3a5a46"); ctx.beginPath(); ctx.moveTo(-10, b); for (let x = -10; x <= L + 10; x += 22) ctx.lineTo(x, b - 10 - k * 7 - Math.sin(x * 0.011 + k * 2 + R(k, 9) * 6) * 8); ctx.lineTo(L + 10, b); ctx.fill(); }
        const cx = L * (0.2 + R(0, 12) * 0.5) + dx * 0.3; ctx.fillStyle = nuit("#9a7a64", "#4a4048"); ctx.fillRect(cx, b - hy * 0.36, 7, hy * 0.36); ctx.globalAlpha = a * 0.35; ctx.fillStyle = "#fff"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(cx + 4 + i * 6 + Math.sin(this.t + i) * 3, b - hy * 0.4 - i * 9, 5 + i * 2, 0, 7); ctx.fill(); } ctx.globalAlpha = a;
        ctx.strokeStyle = "rgba(232,240,236,0.8)"; ctx.lineWidth = 1.2; for (let i = 0; i < 26; i++) { const x = R(i, 13) * L, y = b - 8 - R(i, 14) * 22; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y - 7); ctx.stroke(); }
        break; }
      case "ph-etang": {   // forêt humide de l'est
        rempart(hy * 0.62, "#3a6a48", "#243a4a", 41, 10);
        for (let i = 0; i < 16; i++) arbre(R(i, 15) * L + dx * 0.3, b - 2, hy * (0.18 + R(i, 16) * 0.22), vert);
        ctx.globalAlpha = a * 0.28; ctx.fillStyle = "#fff"; ctx.fillRect(0, b - hy * 0.2, L, hy * 0.2); ctx.globalAlpha = a;
        break; }
      case "ph-laves": {   // coulée récente et église intacte
        rempart(hy * 0.4, "#3a3238", "#26222c", 51, 9);
        for (let i = 0; i < 7; i++) { ctx.strokeStyle = `rgba(255,${110 + Math.floor(R(i, 17) * 70)},40,${0.55 + 0.25 * Math.sin(this.t * 2 + i)})`; ctx.lineWidth = 1.6; const x = R(i, 18) * L; ctx.beginPath(); ctx.moveTo(x, b - hy * 0.3 * R(i, 19)); ctx.lineTo(x + 8 + R(i, 20) * 24, b - 2); ctx.stroke(); }
        const ex = L * (0.55 + R(0, 21) * 0.3) + dx * 0.2; ctx.fillStyle = nuit("#e8a8b4", "#7a5a70"); ctx.fillRect(ex, b - 24, 22, 20); ctx.fillStyle = nuit("#c86a72", "#5a3a52"); ctx.beginPath(); ctx.moveTo(ex - 2, b - 24); ctx.lineTo(ex + 11, b - 38); ctx.lineTo(ex + 24, b - 24); ctx.fill(); ctx.fillRect(ex + 8, b - 46, 6, 10);
        break; }
      case "ph-cap": case "ph-sud": case "ph-souffleur": case "ph-lazarets": {   // côte sauvage : basalte et embruns
        rempart(hy * 0.34, "#4a4450", "#2a2634", 61, 8);
        ctx.fillStyle = roche; for (let i = 0; i < 9; i++) { const x = R(i, 22) * L, w = 20 + R(i, 23) * 38; ctx.beginPath(); ctx.moveTo(x - w, b); ctx.lineTo(x - w * 0.4, b - 10 - R(i, 24) * 20); ctx.lineTo(x + w * 0.3, b - 8 - R(i, 25) * 16); ctx.lineTo(x + w, b); ctx.fill(); }
        const embruns = cle === "ph-souffleur" ? 3 : 2; for (let k = 0; k < embruns; k++) { const x = L * (0.15 + R(k, 26) * 0.7), ph = (this.t * 0.5 + k * 0.37) % 1, h = hy * 0.22 * Math.sin(ph * Math.PI); ctx.globalAlpha = a * 0.5; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(x, b - 10 - h, 6 + h * 0.18, h + 2, 0, 0, 7); ctx.fill(); ctx.globalAlpha = a; }
        if (cle === "ph-sud") for (let i = 0; i < 4; i++) palme(R(i, 27) * L, b - 6, hy * 0.28, vert);
        break; }
      case "ph-ouest": case "ph-cimetiere": {   // lagon, récif et filaos
        ctx.fillStyle = nuit("#5fd0d0", "#4a6a9a"); ctx.globalAlpha = a * 0.55; ctx.fillRect(0, b - hy * 0.2, L, hy * 0.2); ctx.globalAlpha = a;
        ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 1.6; ctx.beginPath(); for (let x = 0; x <= L; x += 12) { const y = b - hy * 0.2 + Math.sin(x * 0.2 + this.t * 2) * 1.2; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
        rempart(hy * 0.5, "#5b8a60", "#344a5a", 71, 6);
        for (let i = 0; i < 9; i++) { // filaos : tronc fin et touffes d'aiguilles légères, qui ondulent au vent
          const x = R(i, 28) * L + dx * 0.3, h = hy * (0.15 + R(i, 29) * 0.14), col = nuit("#3f6a4a", "#26364a");
          ctx.strokeStyle = nuit("#4a3a30", "#2a2630"); ctx.lineWidth = Math.max(1, h * 0.035); ctx.beginPath(); ctx.moveTo(x, b - 2); ctx.lineTo(x + Math.sin(this.t * 0.8 + i) * h * 0.02, b - h * 0.8); ctx.stroke();
          for (let j = 0; j < 6; j++) { const yy = b - h * (0.3 + 0.13 * j), rx = h * (0.2 - j * 0.022) * (0.8 + 0.4 * R(i * 7 + j, 31)); ctx.fillStyle = col; ctx.globalAlpha = a * (0.78 + 0.2 * R(j, i)); ctx.beginPath(); ctx.ellipse(x + (R(i * 7 + j, 32) - 0.5) * h * 0.12 + Math.sin(this.t * 0.8 + i + j * 0.5) * h * 0.015, yy, rx, h * 0.055, 0, 0, 7); ctx.fill(); }
          ctx.globalAlpha = a; }
        if (cle === "ph-cimetiere") for (let i = 0; i < 8; i++) { const x = L * 0.1 + i * L * 0.11 + R(i, 30) * 10; ctx.fillStyle = nuit("#f2eee4", "#8a8a9a"); ctx.fillRect(x, b - 12, 14, 9); ctx.fillStyle = nuit("#3a3a40", "#1e1e28"); ctx.fillRect(x + 6, b - 20, 2, 9); ctx.fillRect(x + 3, b - 17, 8, 2); }
        break; }
      case "ph-volcan": {   // rempart de l'Enclos et fumerolles
        rempart(hy * 0.62, "#5e4e4c", "#32283a", 81, 7);
        for (let i = 0; i < 4; i++) { ctx.globalAlpha = a * 0.3; ctx.fillStyle = "#f0e8e0"; const x = R(i, 31) * L; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + Math.sin(this.t * 0.6 + k) * 6, b - hy * 0.3 - k * 9, 5 + k * 2.4, 0, 7); ctx.fill(); } ctx.globalAlpha = a; }
        break; }
      case "ph-maido": {   // belvédère : remparts et mer de nuages
        rempart(hy * 0.72, "#5a7a58", "#2e3a4c", 91, 8);
        ctx.fillStyle = "rgba(255,255,255,0.8)"; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.ellipse(R(i, 32) * L + dx * 0.6, b - hy * 0.1 - R(i, 33) * hy * 0.12, 60 + R(i, 34) * 60, 10 + R(i, 35) * 8, 0, 0, 7); ctx.fill(); }
        break; }
      default: {   // plaine, brume douce
        rempart(hy * 0.4, "#6b8a5a", "#3a4658", 101, 8);
        for (let i = 0; i < 8; i++) palme(R(i, 36) * L, b - 2, hy * 0.2, vertC);
      }
    }
    ctx.restore();
  }
  /** Mer au pied des montagnes : plus ou moins présente selon la commune, rose et or le soir. */
  merDessin(ctx: CanvasRenderingContext2D, ton: number) {
    const { L, hy } = this, m = this.pal.mer; if (m < 0.03) return;
    const y0 = hy * 0.74, y1 = hy + 8, g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, mix("#58b3d9", "#9a78a8", ton)); g.addColorStop(1, mix("#2f86b8", "#5a4a8a", ton));
    ctx.save(); ctx.globalAlpha = Math.min(1, m * 1.2); ctx.fillStyle = g; ctx.fillRect(0, y0, L, y1 - y0);
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1.3;
    for (let i = 0; i < 12; i++) { const x = ((i * 0.097 + this.t * 0.011 * (1 + (i % 3) * 0.3)) % 1.1) * L - 20, y = y0 + 4 + ((i * 37) % 100) / 100 * (y1 - y0 - 8); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 12 + (i % 4) * 4, y); ctx.stroke(); }
    const K = kw75(), eau = K?.pret ? K.eau(0.25, 1, 0.4) : null;
    if (eau) {
      // reflet de Fresnel : plus la mer est loin du regard, plus elle renvoie le ciel ; la colonne dorée du soleil s'y étire
      const sx = L * 0.78, r = ctx.createLinearGradient(0, y0, 0, y1); r.addColorStop(0, `rgba(255,248,224,${eau.reflection * 1.8})`); r.addColorStop(1, `rgba(255,248,224,${eau.reflection * 0.3})`);
      ctx.fillStyle = r; ctx.fillRect(0, y0, L, y1 - y0);
      const col = ctx.createLinearGradient(sx - 40, 0, sx + 40, 0); col.addColorStop(0, "rgba(255,230,160,0)"); col.addColorStop(0.5, `rgba(255,236,170,${0.5 * (1 - this.pluieAlpha) * (0.6 + 0.4 * ton)})`); col.addColorStop(1, "rgba(255,230,160,0)");
      ctx.fillStyle = col; ctx.fillRect(sx - 40, y0, 80, y1 - y0);
    }
    if (ton > 0.25) { const r = ctx.createLinearGradient(0, y0, 0, y1); r.addColorStop(0, `rgba(255,205,130,${0.55 * ton})`); r.addColorStop(1, "rgba(255,205,130,0)"); ctx.fillStyle = r; ctx.fillRect(L * 0.62, y0, L * 0.32, y1 - y0); }
    ctx.restore();
  }
  /** Piton de la Fournaise : cône sombre, lueur et panache, pour Sainte-Rose et Saint-Philippe. */
  volcanDessin(ctx: CanvasRenderingContext2D, ton: number) {
    const v = this.pal.volcan; if (v < 0.03) return;
    const { L, hy } = this, cx = L * 0.3 + Math.sin(this.monde * 0.0002) * L * 0.04, H = hy * 0.52, b = hy + 6;
    ctx.save(); ctx.globalAlpha = Math.min(1, v * 1.3);
    ctx.fillStyle = mix("#5b4b52", "#3e3446", ton); ctx.beginPath(); ctx.moveTo(cx - L * 0.75, b);
    const pts = [[-0.75, 0], [-0.3, 0.42], [-0.16, 0.7], [-0.07, 0.88], [-0.035, 1], [0.03, 0.97], [0.075, 0.86], [0.17, 0.62], [0.32, 0.38], [0.8, 0]] as const;
    for (let q = 1; q < pts.length; q++) { const [x0, y0] = pts[q - 1], [x1, y1] = pts[q]; for (let k = 1; k <= 6; k++) { const u = k / 6, bx = x0 + (x1 - x0) * u, by = y0 + (y1 - y0) * u; ctx.lineTo(cx + L * bx, b - H * by * (1 + (fbm1(bx * 9 + 2, 41) - 0.5) * 0.08 * (by > 0.05 ? 1 : 0))); } }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.beginPath(); ctx.moveTo(cx - L * 0.07, b - H * 0.88); ctx.lineTo(cx - L * 0.035, b - H); ctx.lineTo(cx - L * 0.14, b - H * 0.55); ctx.closePath(); ctx.fill();
    const g = ctx.createRadialGradient(cx, b - H, 2, cx, b - H, L * 0.13); g.addColorStop(0, `rgba(255,140,50,${0.75 * v})`); g.addColorStop(1, "rgba(255,90,20,0)"); ctx.fillStyle = g; ctx.fillRect(cx - L * 0.15, b - H - L * 0.15, L * 0.3, L * 0.3);
    for (let i = 0; i < 9; i++) { // panache : bouffées douces qui grossissent, s'éclaircissent et dérivent avec le vent
      const u = ((this.t * 0.09 + i / 9) % 1), x = cx + 6 + u * L * 0.16 + Math.sin(i * 2 + this.t * 0.7) * 5, y = b - H - u * hy * 0.55, r = 8 + u * 30;
      const gg = ctx.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, "rgba(150,140,150,0.55)"); gg.addColorStop(1, "rgba(150,140,150,0)");
      ctx.globalAlpha = Math.min(1, v * 1.3) * (1 - u) * 0.8; ctx.fillStyle = gg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  }
  /** Monument de la commune : sur le bord du sentier, assez loin des voies pour ne rien cacher. */
  monumentsDessin(ctx: CanvasRenderingContext2D) {
    const { L, lw } = this, cote = L / 2 - 1.95 * lw, w = borne(cote * 1.9, 1.6 * lw, 5 * lw), off = 1.95 * lw + w / 2;
    for (const mo of this.mons) {
      const d = mo.abs - this.monde; if (d > D_SPAWN + 300 || d < -F * 0.6) continue;
      const s = this.echelle(d), y = this.ordonnee(s), x = L / 2 + this.courbe(d, s) + mo.cote * off * s, sp = monument(mo.mon), k = (w / sp.w) * s;
      ctx.globalAlpha = borne((s - 0.1) * 6, 0, 1);
      ctx.drawImage(sp.cv, x - (sp.w * k) / 2, y - sp.h * k * 0.95, sp.w * k, sp.h * k);
    }
    ctx.globalAlpha = 1;
  }
  /** Panneaux publicitaires du bord de route : la question d'après, en indice. */
  /** Route latérale à gauche du carrefour. */
  carrefourSol(ctx: CanvasRenderingContext2D, ton: number) {
    const { lw } = this;
    for (const cr of this.carrefours) {
      const d = cr.abs - this.monde; if (d > D_SPAWN + 500 || d < -F * 0.6) continue;
      const s0 = this.echelle(d + 280), s1 = this.echelle(d - 280), y0 = this.ordonnee(s0), y1 = this.ordonnee(s1), xa = this.L / 2 - 1.75 * lw * s0, xb = this.L / 2 - 1.75 * lw * s1;
      if (y1 <= this.hy) continue;
      ctx.fillStyle = "rgba(30,60,26,0.5)"; ctx.beginPath(); ctx.moveTo(xa, y0 - 3 * s0); ctx.lineTo(-30, y0 - 3 * s0 - 4); ctx.lineTo(-30, y1 + 6); ctx.lineTo(xb, y1 + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = sombre(this.pal.sentier[1], ton); ctx.beginPath(); ctx.moveTo(xa, y0); ctx.lineTo(-30, y0 - 2); ctx.lineTo(-30, y1); ctx.lineTo(xb, y1); ctx.closePath(); ctx.fill();
    }
  }
  /** Portique de panneaux : à gauche la route des Hauts, au centre et à droite la suite du tour. */
  carrefourDessin(ctx: CanvasRenderingContext2D) {
    const { L, lw } = this;
    for (const cr of this.carrefours) {
      const d = cr.abs - this.monde; if (d > D_SPAWN + 300 || d < -F * 0.6) continue;
      const s = this.echelle(d), y = this.ordonnee(s), u = lw * s, a = borne((s - 0.1) * 6, 0, 1); if (a <= 0.02) continue;
      const cx = L / 2, haut = u * 2.5, bh = u * 0.95, by = y - haut + u * 0.1;
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = "#5a4a3a"; for (const x of [cx - 2.7 * u, cx - 0.47 * u, cx + 1.75 * u]) ctx.fillRect(x - Math.max(1.5, u * 0.05), y - haut, Math.max(3, u * 0.1), haut);
      const planche = (x0: number, w: number, fond: string, l1: string, l2: string) => {
        ctx.fillStyle = "rgba(0,0,0,0.25)"; arrondi(ctx, x0 + 2, by + 3, w, bh, u * 0.12); ctx.fill();
        ctx.fillStyle = fond; arrondi(ctx, x0, by, w, bh, u * 0.12); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1, u * 0.04); arrondi(ctx, x0 + u * 0.05, by + u * 0.05, w - u * 0.1, bh - u * 0.1, u * 0.08); ctx.stroke();
        ctx.font = `800 20px ${POLICE}`; const w20 = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width), fs = Math.min(u * 0.3, (w * 0.86) / w20 * 20);
        if (fs < 6.5) return;
        ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 ${fs}px ${POLICE}`; ctx.fillText(l1, x0 + w / 2, by + bh * 0.32); ctx.fillText(l2, x0 + w / 2, by + bh * 0.7);
      };
      planche(cx - 2.6 * u, 2.05 * u, "#2f7d4a", "← ROUTE DES HAUTS", cr.haut.nom);
      planche(cx - 0.4 * u, 2.05 * u, "#2b6cb0", "↑ TOUT DROIT", ETAPES[Math.min(N_ETAPES - 1, cr.k + 1)].nom);
      ctx.restore();
    }
  }
  /** Le circuit : une pastille par commune, la commune en cours est cerclée. */
  parcoursDessin(ctx: CanvasRenderingContext2D) {
    const { L } = this, w = Math.min(L - 120, 320), x0 = (L - w) / 2, y = 138, pas = w / (N_ETAPES - 1);
    ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); ctx.stroke();
    ctx.strokeStyle = "#FFD23F"; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + Math.min(1, this.dist / FIN_M) * w, y); ctx.stroke();
    for (let i = 0; i < N_ETAPES; i++) { const x = x0 + i * pas, fait = i < this.idx || this.boucle; cercle(ctx, x, y, i === this.idx && !this.boucle ? 4.6 : 2.8, fait ? "#FFD23F" : i === this.idx ? "#fff" : "rgba(255,255,255,0.5)"); }
    ctx.restore();
  }

  /** Zoizo blan au sol (gris et brun, croupion blanc) ; à l'envol, ils partent en diagonale vers le haut. */
  zoizoDessin(ctx: CanvasRenderingContext2D, z: Zoizo) {
    if (z.d > D_SPAWN + 200) return;
    const s = this.echelle(z.d), y0 = this.ordonnee(s), a = borne((s - 0.1) * 6, 0, 1) * (z.parti > 0 ? Math.max(0, 1 - z.parti * 0.75) : 1);
    if (a <= 0.02) return;
    const x0 = this.abscisse(1, z.d, s) + z.cote * z.ecart * this.lw * s, u = Math.max(0.3, this.lw * 0.0075) * s * echelleAnimal(11, 1.2) * 4;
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

}

const def: DefJeu = {
  id: "maido-run",
  titre: "Tour de l'île",
  accroche: "Cours le tour de La Réunion, commune après commune, et apprends l'île en chemin.",
  regles: ["Glisse le doigt pour changer de voie. Touche pour sauter.", "Traverse les communes dans l'ordre : le décor et le temps changent.", "Aux portiques, cours dans la voie de la bonne réponse."],
  modes: {
    trankil: ["Glisse le doigt pour changer de voie. Touche pour sauter.", "Cinq cœurs, une allure douce.", "Chaque commune a son climat : pluie à l'est, soleil à l'ouest."],
    probleme: ["Trois cœurs et l'allure monte vite.", "Frôle les obstacles et enchaîne les séries.", "Brume et orage : fleurs doubles, mais rafales et sentier glissant."],
  },
  themeFx: "reunion",
  iakwfx: true, echoToucher: true,
  niveaux: 0,
  etoilesFin: true,
  theme: THEMES.jardin,
  // photo du Maïdo de la bibliothèque Kwélafé : affiche du menu, recadrée sur l'aiguille rocheuse et la vallée
  images: {
    "fond:maido-run": "/kwelafe/lieux-carte/barachois.webp", "letchi-reel": "/jeux/reunion/letchi-reel.webp",
    "b-martin": "/jeux/gardiens/martin.webp", "b-cardinal": "/jeux/gardiens/cardinal.webp", "b-tuittuit": "/jeux/gardiens/tuittuit.webp", "b-gecko": "/jeux/gardiens/geckohauts.webp", "b-papiyon": "/jeux/gardiens/papiyon.webp", "b-tang": "/jeux/gardiens/tang.webp",
    },
  fondHaut: (_L, H, h) => -(h - H) * 0.3,
  fondZoom: 1,
  creer: (c, n) => { chargePont(); return new Maido(c, n); },
  progression: P.progression,
};
export default def;
