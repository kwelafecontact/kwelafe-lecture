// Bâtiments péi de KwFX : kaz créoles et lieux de culte de La Réunion, dessinés en code.
// Chaque dessin déclare les éléments qu'il a réellement tracés ; iakwfx les compare aux règles de conformité
// (une kaz sans varangue ni lambrequins n'est pas une kaz créole) et signale ce qui manque.

export type GenreBat = "kaz" | "eglise" | "mosquee" | "tamoul" | "pagode" | "pavillon";
export type Batiment = { cv: HTMLCanvasElement; w: number; h: number; elements: string[] };

/** Ce qu'il faut voir sur chaque bâtiment pour qu'il soit fidèle à La Réunion. */
export const REGLES_BATIMENT: Record<GenreBat, string[]> = {
  kaz: ["bardage-bois", "soubassement", "varangue", "poteaux", "lambrequins", "volets-persiennes", "toit-tole", "toit-pentes", "marches"],
  eglise: ["clocher", "croix", "porte-ogive", "vitraux", "toit-tole", "facade-coloree"],
  mosquee: ["minaret", "dome", "croissant", "arcades", "facade-blanche"],
  tamoul: ["gopuram", "etages-statues", "porte", "drapeaux", "couleurs-vives"],
  pagode: ["toits-releves", "colonnes-rouges", "lanternes", "ornements-or"],
  pavillon: ["facade-symetrique", "porte-centrale", "perron", "varangue", "poteaux", "lambrequins", "volets-persiennes", "toit-tole", "toit-pentes-eleve", "guetali"],
};

/** Liste ce qui manque à un dessin (vide = conforme). */
export const verifierBatiment = (genre: GenreBat, elements: readonly string[]): string[] => REGLES_BATIMENT[genre].filter((e) => !elements.includes(e));

export const FICHE_BATIMENT: Record<GenreBat, { id: string; titre: string; texte: string }> = {
  kaz: { id: "kaz-creole", titre: "La kaz créole", texte: "Elle a une varangue, des persiennes et des lambrequins : ces dentelles de bois ou de tôle ornent le bord du toit." },
  eglise: { id: "eglise", titre: "L'église", texte: "L'église marque le cœur des villages. À Saint-Denis, Notre-Dame-de-la-Délivrance, bâtie entre 1893 et 1897, a une façade colorée." },
  mosquee: { id: "mosquee", titre: "La mosquée", texte: "La mosquée Noor-e-Islam, à Saint-Denis, a été inaugurée en 1905 : c'est la plus ancienne mosquée de France." },
  tamoul: { id: "temple-tamoul", titre: "Le temple tamoul", texte: "Son haut portail, le gopuram, est couvert de statues colorées. Il rappelle l'Inde, d'où sont venus des ancêtres de beaucoup de Réunionnais." },
  pagode: { id: "pagode", titre: "La pagode", texte: "Les pagodes chinoises de Saint-Denis et de Saint-Pierre honorent notamment Guan Di, aux toits relevés et aux lanternes rouges." },
  pavillon: { id: "case-pavillon", titre: "La case pavillon", texte: "Grande case créole au toit à quatre pentes assez élevé, souvent celle de gens aisés. Dans le jardin, le petit kiosque ouvert est le guétali : on y regardait dehors sans être vu." },
};

/** Quels bâtiments on croise dans chaque commune (poids relatifs). */
export const BATIMENTS_PAR_ETAPE: Record<string, [GenreBat, number][]> = {
  "saint-denis": [["pavillon", 2], ["mosquee", 3], ["eglise", 3], ["tamoul", 2], ["pagode", 1], ["kaz", 4]],
  "sainte-marie": [["eglise", 3], ["kaz", 4]],
  "sainte-suzanne": [["pavillon", 2], ["eglise", 3], ["kaz", 4]],
  "saint-andre": [["tamoul", 5], ["kaz", 3], ["eglise", 1]],
  "bras-panon": [["kaz", 4], ["eglise", 2], ["tamoul", 1]],
  "saint-benoit": [["pavillon", 2], ["eglise", 3], ["kaz", 4], ["tamoul", 1]],
  "sainte-rose": [["eglise", 3], ["kaz", 4]],
  "saint-philippe": [["kaz", 5], ["eglise", 1]],
  "saint-joseph": [["pavillon", 2], ["kaz", 4], ["eglise", 2], ["tamoul", 1]],
  "petite-ile": [["kaz", 4], ["eglise", 2]],
  "saint-pierre": [["pavillon", 2], ["mosquee", 3], ["tamoul", 3], ["pagode", 3], ["eglise", 2], ["kaz", 3]],
  "etang-sale": [["kaz", 4], ["eglise", 2]],
  "saint-leu": [["pavillon", 2], ["eglise", 2], ["kaz", 4], ["tamoul", 1]],
  "saint-paul": [["pavillon", 2], ["eglise", 3], ["kaz", 3], ["tamoul", 1], ["mosquee", 1]],
  "le-port": [["pavillon", 2], ["eglise", 2], ["kaz", 3], ["mosquee", 1]],
  "la-possession": [["eglise", 2], ["kaz", 4]],
  arrivee: [["pavillon", 2], ["mosquee", 3], ["eglise", 3], ["tamoul", 2], ["pagode", 1], ["kaz", 4]],
  salazie: [["kaz", 6], ["eglise", 2]],
  palmistes: [["kaz", 5], ["eglise", 2]],
  volcan: [["kaz", 2]],
  maido: [["kaz", 3]],
};
export function genreAuHasard(etape: string, rnd: () => number): GenreBat {
  const t = BATIMENTS_PAR_ETAPE[etape] || [["kaz", 1]], tot = t.reduce((a, [, p]) => a + p, 0);
  let x = rnd() * tot; for (const [g, p] of t) { x -= p; if (x <= 0) return g; }
  return t[0][0];
}
export const VARIANTES: Record<GenreBat, number> = { kaz: 6, eglise: 3, mosquee: 1, tamoul: 2, pagode: 1, pavillon: 2 };

type C = CanvasRenderingContext2D;
const rect = (c: C, x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const poly = (c: C, pts: [number, number][], f: string) => { c.fillStyle = f; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const disque = (c: C, x: number, y: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
const ligne = (c: C, x1: number, y1: number, x2: number, y2: number, col: string, w = 1) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
const ogive = (c: C, x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.quadraticCurveTo(x, y, x + w / 2, y - h * 0.0); c.quadraticCurveTo(x + w, y, x + w, y + w / 2); c.lineTo(x + w, y + h); c.closePath(); c.fill(); };

// Couleurs de kaz : jaune, bleu ciel, rose, blanc, vert menthe, ocre
const KAZ = [
  { mur: "#f2d28a", toit: "#b84a3a", persienne: "#3f7a4a", trim: "#fff6e0" },
  { mur: "#9fcfe2", toit: "#a8402f", persienne: "#2f5f8a", trim: "#ffffff" },
  { mur: "#f0a9b4", toit: "#4f8a58", persienne: "#7a3a4a", trim: "#fff2f0" },
  { mur: "#f7f3ea", toit: "#b84a3a", persienne: "#2f7a5a", trim: "#d8b46a" },
  { mur: "#b7e0c3", toit: "#9a3f2c", persienne: "#c8553a", trim: "#fffaf0" },
  { mur: "#d9a860", toit: "#3f7a58", persienne: "#7a4a2a", trim: "#fff0c8" },
];

function kaz(c: C, v: number, el: string[]) {
  const p = KAZ[v % KAZ.length], sol = 196;
  // soubassement en pierre
  rect(c, 36, 172, 228, 22, "#8c857c"); for (let i = 0; i < 8; i++) ligne(c, 36 + i * 29, 172, 36 + i * 29, 194, "rgba(0,0,0,0.18)", 1); ligne(c, 36, 183, 264, 183, "rgba(0,0,0,0.15)", 1); el.push("soubassement");
  // façade en planches (clins de bois)
  rect(c, 40, 104, 220, 70, p.mur); for (let y = 108; y < 172; y += 7) ligne(c, 40, y, 260, y, "rgba(60,40,20,0.18)", 1); el.push("bardage-bois");
  // persiennes (jalousies) et porte
  for (const x of [58, 196]) { rect(c, x, 118, 46, 40, p.persienne); for (let y = 122; y < 156; y += 5) ligne(c, x + 2, y, x + 44, y, "rgba(255,255,255,0.35)", 1); rect(c, x - 3, 115, 52, 3, p.trim); }
  rect(c, 132, 112, 36, 62, "#6a4a30"); rect(c, 136, 116, 28, 54, "#8a6240"); disque(c, 158, 146, 2, "#e8c070"); el.push("volets-persiennes");
  // varangue : plancher, poteaux, balustrade
  rect(c, 30, 172, 240, 6, "#7a5a3a");
  for (const x of [34, 86, 214, 262]) rect(c, x - 3, 106, 6, 68, p.trim);
  el.push("varangue", "poteaux");
  for (let x = 40; x < 130; x += 10) rect(c, x, 150, 3, 22, p.trim); for (let x = 176; x < 262; x += 10) rect(c, x, 150, 3, 22, p.trim); rect(c, 36, 148, 94, 3, p.trim); rect(c, 172, 148, 94, 3, p.trim);
  // marches
  rect(c, 124, 178, 52, 6, "#a49a8e"); rect(c, 118, 184, 64, 6, "#b2a89b"); rect(c, 112, 190, 76, 6, "#c0b6a8"); el.push("marches");
  // auvent de la varangue et lambrequins (dentelle de bois)
  poly(c, [[24, 106], [276, 106], [266, 92], [34, 92]], p.toit);
  for (let x = 34; x <= 262; x += 8) { c.fillStyle = p.trim; c.beginPath(); c.moveTo(x, 106); c.lineTo(x + 8, 106); c.lineTo(x + 4, 117 + ((x / 8) % 2) * 3); c.closePath(); c.fill(); disque(c, x + 4, 108, 1.3, p.mur); }
  rect(c, 24, 104, 252, 3, p.trim); el.push("lambrequins");
  // grand toit à quatre pentes, en tôle ondulée, avec bonnets de poinçon
  poly(c, [[20, 94], [76, 28], [224, 28], [280, 94]], p.toit);
  for (let x = 30; x < 272; x += 9) { const t = (x - 20) / 260, y0 = 94 - 66 * Math.min(1, Math.max(0, Math.min(t, 1 - t) * 4.6)); ligne(c, x, 93, x + (x < 150 ? 4 : -4) , y0 + 2, "rgba(0,0,0,0.16)", 1); }
  poly(c, [[76, 28], [224, 28], [232, 36], [68, 36]], "rgba(255,255,255,0.12)");
  for (const x of [80, 220]) { ligne(c, x, 28, x, 14, "#3a2c20", 2); disque(c, x, 13, 2.6, "#3a2c20"); }
  el.push("toit-tole", "toit-pentes");
  // jardin
  for (let i = 0; i < 6; i++) { disque(c, 18 + i * 52 + (i % 2) * 8, sol - 6, 8 + (i % 3) * 2, i % 2 ? "#2f7a3a" : "#3f8a45"); }
  for (const [x, col] of [[22, "#e5322d"], [66, "#ffd21f"], [246, "#f26a21"], [284, "#c23a7a"]] as const) disque(c, x, sol - 12, 3, col);
}

function eglise(c: C, v: number, el: string[]) {
  const pal = [{ mur: "#e8a6b4", toit: "#a8402f", trim: "#fff0f0" }, { mur: "#f3e6c8", toit: "#4a6a8a", trim: "#ffffff" }, { mur: "#f0c98a", toit: "#8a3a2a", trim: "#fff6e4" }][v % 3];
  rect(c, 70, 100, 160, 90, pal.mur); rect(c, 70, 186, 160, 8, "#9a948a"); el.push("facade-coloree");
  poly(c, [[60, 102], [150, 56], [240, 102]], pal.toit); for (let x = 74; x < 230; x += 10) ligne(c, x, 101, x < 150 ? 150 - (150 - x) * 0.05 : 150 + (x - 150) * 0.05, 58 + Math.abs(x - 150) * 0.1, "rgba(0,0,0,0.15)", 1); el.push("toit-tole");
  // clocher carré et flèche
  rect(c, 128, 38, 44, 70, pal.mur); rect(c, 126, 36, 48, 5, pal.trim); poly(c, [[124, 38], [150, 0], [176, 38]], pal.toit); ogive(c, 140, 52, 20, 22, "#4a3a30"); el.push("clocher");
  ligne(c, 150, 0, 150, -14, "#3a2c20", 2); ligne(c, 144, -8, 156, -8, "#3a2c20", 2); el.push("croix");
  // porte ogive et vitraux
  ogive(c, 130, 138, 40, 52, "#6a4a30"); ogive(c, 135, 144, 30, 46, "#8a6240"); el.push("porte-ogive");
  for (const x of [84, 106, 182, 204]) { ogive(c, x, 126, 14, 30, "#3a4a7a"); rect(c, x + 3, 134, 3, 14, "#e5322d"); rect(c, x + 8, 134, 3, 14, "#ffd21f"); }
  el.push("vitraux");
  for (let i = 0; i < 4; i++) disque(c, 20 + i * 86, 190, 8 + (i % 2) * 3, i % 2 ? "#2f7a3a" : "#3f8a45");
}

function mosquee(c: C, _v: number, el: string[]) {
  rect(c, 60, 118, 190, 76, "#f7f5ee"); rect(c, 60, 188, 190, 6, "#9a948a"); rect(c, 60, 114, 190, 6, "#2f8a5a"); el.push("facade-blanche");
  // arcades
  for (let i = 0; i < 5; i++) { ogive(c, 74 + i * 34, 132, 22, 56, "#2f8a5a"); ogive(c, 78 + i * 34, 138, 14, 50, "#fdfbf4"); }
  el.push("arcades");
  // dôme et croissant
  c.fillStyle = "#e9f0e8"; c.beginPath(); c.arc(150, 114, 46, Math.PI, 0); c.fill(); c.fillStyle = "#2f8a5a"; c.beginPath(); c.arc(150, 114, 46, Math.PI * 1.05, Math.PI * 1.2); c.lineTo(150, 114); c.fill();
  rect(c, 148, 56, 4, 14, "#d8b46a"); c.strokeStyle = "#d8b46a"; c.lineWidth = 3; c.beginPath(); c.arc(150, 50, 7, 0.6, Math.PI * 2 - 0.6); c.stroke(); disque(c, 154, 50, 2.4, "#d8b46a"); el.push("dome", "croissant");
  // minaret à rayures vertes et blanches
  rect(c, 240, 30, 22, 164, "#f7f5ee"); for (let y = 36; y < 190; y += 22) rect(c, 240, y, 22, 8, "#2f8a5a"); rect(c, 236, 24, 30, 8, "#2f8a5a");
  c.fillStyle = "#e9f0e8"; c.beginPath(); c.arc(251, 24, 14, Math.PI, 0); c.fill(); ligne(c, 251, 10, 251, 2, "#d8b46a", 2); c.strokeStyle = "#d8b46a"; c.lineWidth = 2.4; c.beginPath(); c.arc(251, -2, 5, 0.6, Math.PI * 2 - 0.6); c.stroke(); el.push("minaret");
  for (let i = 0; i < 3; i++) disque(c, 20 + i * 100, 190, 8, "#3f8a45");
}

function tamoul(c: C, v: number, el: string[]) {
  const coul = v % 2 ? ["#ef6aa0", "#3aa6d6", "#ffd21f", "#4cbf6a", "#f08a2a"] : ["#d93a3a", "#ffd21f", "#2f7ac8", "#f08a2a", "#8a4fc8"];
  // base et porte
  rect(c, 74, 150, 152, 44, coul[0]); rect(c, 74, 146, 152, 6, "#ffffff"); rect(c, 130, 152, 40, 42, "#4a2c20"); ogive(c, 130, 150, 40, 44, "#4a2c20"); rect(c, 138, 162, 24, 32, "#e8a040"); el.push("porte");
  // étages du gopuram : plus étroits en montant, chargés de statues colorées
  const etages = 5;
  for (let i = 0; i < etages; i++) {
    const w = 140 - i * 22, h = 22, y = 128 - i * 24;
    rect(c, 150 - w / 2, y, w, h, coul[i % coul.length]); rect(c, 150 - w / 2 - 4, y - 3, w + 8, 4, "#ffffff"); rect(c, 150 - w / 2, y + h - 2, w, 3, "rgba(0,0,0,0.18)");
    const n = Math.max(3, Math.round(w / 16)); for (let k = 0; k < n; k++) { const x = 150 - w / 2 + 8 + (k * (w - 16)) / (n - 1); disque(c, x, y + 8, 3.2, "#ffe9c0"); rect(c, x - 2.5, y + 11, 5, 8, coul[(i + k + 2) % coul.length]); }
  }
  el.push("gopuram", "etages-statues", "couleurs-vives");
  // sommet : kalash dorés
  for (const dx of [-20, 0, 20]) { rect(c, 150 + dx - 3, 6, 6, 8, "#e8c070"); disque(c, 150 + dx, 5, 4, "#e8c070"); }
  // drapeaux sur mâts
  for (const [x, col] of [[60, "#e5322d"], [240, "#ffd21f"]] as const) { ligne(c, x, 190, x, 100, "#6a4a30", 3); poly(c, [[x, 100], [x + 26, 106], [x, 114]], col); }
  el.push("drapeaux");
  for (let i = 0; i < 3; i++) disque(c, 26 + i * 120, 190, 8, "#3f8a45");
}

function pagode(c: C, _v: number, el: string[]) {
  rect(c, 70, 150, 160, 44, "#fff2d8"); rect(c, 70, 190, 160, 5, "#9a948a");
  for (const x of [76, 116, 176, 216]) rect(c, x, 108, 10, 84, "#c81f2a"); el.push("colonnes-rouges");
  rect(c, 126, 150, 48, 42, "#c81f2a"); rect(c, 130, 154, 40, 38, "#7a1218");
  // deux toits relevés aux angles
  const toit = (y: number, w: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(150 - w / 2 - 12, y - 14); c.quadraticCurveTo(150 - w / 2 + 6, y + 6, 150 - w / 2 + 24, y); c.lineTo(150 + w / 2 - 24, y); c.quadraticCurveTo(150 + w / 2 - 6, y + 6, 150 + w / 2 + 12, y - 14); c.lineTo(150 + w / 2, y + 8); c.lineTo(150 - w / 2, y + 8); c.closePath(); c.fill(); rect(c, 150 - w / 2 + 6, y + 6, w - 12, 5, "#e8b030"); };
  toit(112, 190, "#2f8a6a"); rect(c, 100, 76, 100, 30, "#fff2d8"); for (const x of [104, 140, 184]) rect(c, x, 78, 8, 28, "#c81f2a"); toit(78, 140, "#2f8a6a"); el.push("toits-releves");
  poly(c, [[142, 52], [150, 30], [158, 52]], "#e8b030"); disque(c, 150, 28, 4, "#e8b030"); el.push("ornements-or");
  // lanternes rouges
  for (const x of [88, 150, 212]) { ligne(c, x, 118, x, 126, "#6a4a30", 1.6); disque(c, x, 132, 7, "#e5322d"); rect(c, x - 3, 124, 6, 3, "#e8b030"); rect(c, x - 3, 138, 6, 3, "#e8b030"); }
  el.push("lanternes");
  for (let i = 0; i < 3; i++) disque(c, 22 + i * 118, 190, 8, "#3f8a45");
}


const PAV = [
  { mur: "#f5efe0", toit: "#a8402f", persienne: "#2f6a4a", trim: "#d9b45a" },
  { mur: "#cfe6ef", toit: "#8a3a2c", persienne: "#7a3a4a", trim: "#ffffff" },
];
/** Case pavillon : façade symétrique, perron central, haut toit à quatre pentes ; à droite, le guétali, petit kiosque ouvert du jardin. */
function pavillon(c: C, v: number, el: string[]) {
  const p = PAV[v % PAV.length], sol = 196;
  rect(c, 30, 172, 188, 22, "#8c857c"); for (let i = 0; i < 7; i++) ligne(c, 30 + i * 29, 172, 30 + i * 29, 194, "rgba(0,0,0,0.18)", 1); el.push("soubassement");
  rect(c, 34, 100, 180, 74, p.mur); for (let y = 104; y < 172; y += 7) ligne(c, 34, y, 214, y, "rgba(60,40,20,0.16)", 1);
  // fenêtres à persiennes, deux de chaque côté de la porte centrale
  for (const x of [44, 80, 150, 186]) { rect(c, x, 116, 24, 38, p.persienne); for (let y = 120; y < 152; y += 5) ligne(c, x + 1, y, x + 23, y, "rgba(255,255,255,0.35)", 1); rect(c, x - 2, 113, 28, 3, p.trim); }
  el.push("volets-persiennes", "facade-symetrique");
  rect(c, 112, 110, 24, 64, "#6a4a30"); rect(c, 115, 114, 18, 56, "#8a6240"); disque(c, 130, 144, 1.8, "#e8c070"); el.push("porte-centrale");
  // varangue sur toute la façade
  rect(c, 24, 172, 200, 6, "#7a5a3a"); for (const x of [30, 70, 178, 218]) rect(c, x - 3, 104, 6, 70, p.trim); el.push("varangue", "poteaux");
  rect(c, 104, 178, 40, 6, "#a49a8e"); rect(c, 98, 184, 52, 6, "#b2a89b"); rect(c, 92, 190, 64, 6, "#c0b6a8"); el.push("perron");
  poly(c, [[20, 104], [228, 104], [218, 92], [30, 92]], p.toit);
  for (let x = 30; x <= 216; x += 8) { c.fillStyle = p.trim; c.beginPath(); c.moveTo(x, 104); c.lineTo(x + 8, 104); c.lineTo(x + 4, 114 + ((x / 8) % 2) * 3); c.closePath(); c.fill(); }
  rect(c, 20, 102, 208, 3, p.trim); el.push("lambrequins");
  // haut toit à quatre pentes (plus élevé que celui d'une kaz ordinaire), avec lucarne centrale
  poly(c, [[18, 94], [84, 6], [164, 6], [230, 94]], p.toit);
  for (let x = 28; x < 222; x += 9) { const t = (x - 18) / 212, y0 = 94 - 88 * Math.min(1, Math.max(0, Math.min(t, 1 - t) * 4.2)); ligne(c, x, 93, x + (x < 124 ? 4 : -4), y0 + 2, "rgba(0,0,0,0.16)", 1); }
  poly(c, [[84, 6], [164, 6], [172, 14], [76, 14]], "rgba(255,255,255,0.12)");
  rect(c, 112, 40, 24, 22, p.mur); poly(c, [[108, 40], [124, 26], [140, 40]], "#7a3a2c"); rect(c, 118, 46, 12, 14, p.persienne); ligne(c, 124, 6, 124, -6, "#3a2c20", 2);
  el.push("toit-tole", "toit-pentes-eleve");
  // guétali : kiosque ouvert, quatre poteaux, toit pointu, banc
  rect(c, 244, 150, 44, 4, "#7a5a3a"); for (const x of [247, 283]) rect(c, x - 2, 112, 4, 40, p.trim); rect(c, 250, 140, 32, 3, p.trim); rect(c, 252, 143, 28, 9, "#6a4a30");
  poly(c, [[238, 114], [266, 88], [294, 114]], p.toit); for (let x = 244; x <= 288; x += 6) ligne(c, x, 114, 266 + (x - 266) * 0.2, 94, "rgba(0,0,0,0.18)", 1); disque(c, 266, 87, 2.4, "#3a2c20");
  rect(c, 238, 112, 56, 3, p.trim); el.push("guetali");
  for (let i = 0; i < 5; i++) disque(c, 14 + i * 56 + (i % 2) * 8, sol - 6, 8 + (i % 3) * 2, i % 2 ? "#2f7a3a" : "#3f8a45");
  for (const [x, col] of [[18, "#e5322d"], [64, "#ffd21f"], [236, "#f26a21"], [292, "#c23a7a"]] as const) disque(c, x, sol - 12, 3, col);
}

const DESSINS: Record<GenreBat, (c: C, v: number, el: string[]) => void> = { kaz, eglise, mosquee, tamoul, pagode, pavillon };
const CACHE = new Map<string, Batiment>();

/** Dessine (une fois) le bâtiment demandé ; `elements` liste ce qui a été tracé. */
export function batimentSprite(genre: GenreBat, variante = 0): Batiment {
  const cle = `${genre}-${variante}`, dej = CACHE.get(cle); if (dej) return dej;
  const W = 300, H = 226, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d") as C, el: string[] = [];
  c.translate(0, 28); DESSINS[genre](c, variante, el);
  const b: Batiment = { cv, w: W, h: H, elements: el }; CACHE.set(cle, b); return b;
}

/** iakwfx contrôle chaque bâtiment : renvoie {genre-variante: éléments manquants} (objet vide si tout est conforme). */
export function controleConformite(): Record<string, string[]> {
  const manque: Record<string, string[]> = {};
  (Object.keys(DESSINS) as GenreBat[]).forEach((g) => { for (let v = 0; v < VARIANTES[g]; v++) { const m = verifierBatiment(g, batimentSprite(g, v).elements); if (m.length) manque[`${g}-${v}`] = m; } });
  return manque;
}
