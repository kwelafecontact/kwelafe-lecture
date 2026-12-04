// Maïdo Run : course sans fin sur les sentiers du Maïdo, vue de derrière, en perspective.
// On change de voie d'un toucher, on évite les rochers et les tec-tec, on ramasse les fleurs jaunes (le mille-pertuis des Hauts).
// La brume des Hauts descend de temps en temps : fleurs doublées. Un letchi précieux apparaît parfois : il rejoint ton total de letchis.
// Rien n'est tiré d'une image inventée : décor et personnages sont dessinés ici, les fruits viennent de la bibliothèque (letchi-or).
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, borne, coupe } from "../commun/action-pei";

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
];
const P = creerProgression("maido-run", "Carnet du Maïdo", DEFIS, FAITS, "⛰️");

// ---------------------------------------------------------------------------
// Géométrie : projection simple en perspective. d = distance devant le coureur (unités du monde), 0 au niveau du coureur.
// ---------------------------------------------------------------------------
const F = 520, D_SPAWN = 2500, SEG = 120, METRE = 110;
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
  LUTINS = { roches: [roche(120, 90, 1), roche(100, 84, 2), roche(130, 96, 3)], fleur: fleurJaune(), tec: [oiseau(-1), oiseau(1)], lueur, nuage, deco: [buissonDeco(0), buissonDeco(1), buissonDeco(2), buissonDeco(3)] };
  return LUTINS;
}

// ---------------------------------------------------------------------------
// Le jeu
// ---------------------------------------------------------------------------
type Ent = { type: "roche" | "tectec" | "fleur" | "letchi"; voie: number; d: number; ph: number; v: number; pris?: boolean; passe?: boolean; envol?: number; vu?: boolean };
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
  bandeau: Bandeau | null = null; cheminHud = ""; phrase = 0;
  // géométrie recalculée à chaque redimensionnement
  hy = 0; py = 0; lw = 0;

  constructor(private c: Contexte, _n: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.coeursMax = this.pb ? 3 : 5; this.coeurs = this.coeursMax;
    this.vit = this.pb ? 760 : 600; this.vitMax = this.pb ? 1500 : 1050; this.accel = this.pb ? 9 : 6.4;
    this.brumeDans = this.pb ? 12 : 20; this.prochainLetchi = 14 + c.rnd() * 6;
    this.geo();
    lutins();
    this.remplirDeco();
    this.apparait(1900, false);
    this.dire(undefined, "Touche à gauche ou à droite pour changer de voie", 3.6);
    this.hud(true);
  }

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
    const cles = "🧡".repeat(this.coeurs) + "🤍".repeat(Math.max(0, this.coeursMax - this.coeurs)) + "  " + "★".repeat(this.etoiles) + "☆".repeat(3 - this.etoiles) + (this.brume > 0 ? "  ×2" : "");
    const cle = `${this.score}|${Math.floor(this.dist)}|${cles}`;
    if (!force && cle === this.cheminHud) return;
    this.cheminHud = cle;
    this.c.hud({ score: this.score, objectif: `${Math.floor(this.dist)} m`, info: cles });
  }
  dire(titre: string | undefined, texte: string, duree = 4) { this.bandeau = { titre, texte, vie: duree, max: duree }; }
  down(x: number) {
    if (this.fini) return;
    this.voie = borne(this.voie + (x < this.L / 2 ? -1 : 1), 0, 2);
    this.c.sons.swoosh(); this.appui = 0.15;
    this.c.kw.joue("poussiere", this.L / 2 + (this.pv - 1) * this.lw, this.py + 6, { intensite: 0.3 });
  }

  // ------------------------------------------------------------ apparitions
  remplirDeco() {
    this.deco = []; let d = 120;
    while (d < D_SPAWN + 400) { this.ajouteDeco(d); d += 90 + this.c.rnd() * 110; }
  }
  ajouteDeco(d: number) {
    const cote = this.c.rnd() < 0.5 ? -1 : 1;
    this.deco.push({ cote, ecart: 2.2 + this.c.rnd() * 2.6, d, v: Math.floor(this.c.rnd() * 4) });
    if (this.c.rnd() < 0.45) this.deco.push({ cote: -cote, ecart: 2.4 + this.c.rnd() * 3, d: d + 40, v: Math.floor(this.c.rnd() * 4) });
  }
  apparait(d = D_SPAWN, avecFleurs = true) {
    const rnd = this.c.rnd;
    this.libre = borne(this.libre + Math.floor(rnd() * 3) - 1, 0, 2);
    const typeTec = this.t > 8 && rnd() < (this.pb ? 0.4 : 0.28);
    for (let v = 0; v < 3; v++) {
      if (v === this.libre) continue;
      if (rnd() < (this.pb ? 0.78 : 0.55)) this.ents.push({ type: typeTec && rnd() < 0.7 ? "tectec" : "roche", voie: v, d, ph: rnd() * 6, v: Math.floor(rnd() * 3) });
    }
    if (!avecFleurs) return;
    // le letchi précieux est rare : trois au plus par partie
    if (this.nbLetchis < 3 && this.t >= this.prochainLetchi) {
      this.ents.push({ type: "letchi", voie: this.libre, d, ph: 0, v: 0 }); this.nbLetchis++; this.prochainLetchi = this.t + 22 + rnd() * 8;
    } else if (rnd() < 0.62) {
      this.ents.push({ type: "fleur", voie: this.libre, d, ph: rnd() * 6, v: 0 });
      if (rnd() < 0.3) { this.ents.push({ type: "fleur", voie: this.libre, d: d + 170, ph: rnd() * 6, v: 0 }); this.ents.push({ type: "fleur", voie: this.libre, d: d + 340, ph: rnd() * 6, v: 0 }); }
    }
  }
  intervalle() { return this.pb ? Math.max(0.42, 0.85 - this.t * 0.006) : Math.max(0.62, 1.05 - this.t * 0.006); }

  // ------------------------------------------------------------ fin de partie
  mesure(cle: string) {
    switch (cle) {
      case "fleurs": return this.fleurs; case "metres": return this.dist; case "rochers": return this.rochers;
      case "serie": return this.serieMax; case "brume": return this.brumeFleurs; case "precieux": return this.precieux; default: return 0;
    }
  }
  fin() {
    if (this.fini) return; this.fini = true;
    const sc = this.score, e = etoiles3(sc, PALIERS);
    const b = P.bilan(sc, { fleurs: this.fleurs, metres: this.dist, rochers: this.rochers, serie: this.serieMax, brume: this.brumeFleurs, precieux: this.precieux }, this.c.rnd);
    const lignes = [`${Math.floor(this.dist)} m parcourus, ${this.fleurs} fleur${this.fleurs > 1 ? "s" : ""} jaune${this.fleurs > 1 ? "s" : ""}`];
    if (this.precieux > 0) lignes.push(`${this.precieux} letchi${this.precieux > 1 ? "s" : ""} précieux ramassé${this.precieux > 1 ? "s" : ""}`);
    if (e === 0 && sc < 80) lignes.push("Le sentier est long : retente, tu iras plus loin !");
    else if (e < 3) lignes.push(`Encore ${PALIERS[e as 0 | 1 | 2] - sc} points pour la prochaine étoile !`);
    lignes.push(...b.lignes);
    if (b.neuf) lignes.push(`Nouvelle page dans ton carnet (${b.nbFaits}/${b.total})`);
    this.c.fin({
      gagne: e > 0, score: sc, etoiles: e, lignes,
      savoir: { titre: `Lé vré ! ${b.fait.titre}`, texte: b.fait.texte },
      extra: { ltPartie: Date.now() + "-" + Math.floor(this.c.rnd() * 1e6), ltPrecieux: Math.min(3, this.precieux) },
    });
  }

  // ------------------------------------------------------------ boucle
  maj(dt: number) {
    if (this.fini) return;
    const c = this.c;
    this.t += dt; this.vit = Math.min(this.vitMax, this.vit + dt * this.accel);
    const dv = this.vit * dt; this.monde += dv; this.dist = this.monde / METRE; this.defile += dv;
    this.pv += (this.voie - this.pv) * Math.min(1, dt * 14); this.appui = Math.max(0, this.appui - dt); this.choc = Math.max(0, this.choc - dt);
    if (this.bandeau && (this.bandeau.vie -= dt) <= 0) this.bandeau = null;

    // rangées d'obstacles : l'espacement dépend du temps, donc du rythme du joueur
    if ((this.prochaine -= dt) <= 0) { this.apparait(); this.prochaine = this.intervalle(); }
    // soir qui tombe doucement
    if (this.t > 50 && this.eclairs === 0) { this.eclairs = 1; c.nuit(0.22, 9000); }

    // la brume descend, puis se lève
    if (this.brume > 0) {
      this.brume -= dt; this.brumeAlpha = Math.min(0.5, this.brumeAlpha + dt * 0.6);
      if (this.brume <= 0) { this.brumeAlpha = 0; this.hud(true); }
    } else {
      this.brumeAlpha = Math.max(0, this.brumeAlpha - dt * 0.8);
      if ((this.brumeDans -= dt) <= 0) {
        this.brumeDans = (this.pb ? 14 : 24) + c.rnd() * 6; this.brume = 6;
        c.kw.joue("brumePei", this.L / 2, this.hy + 20, { intensite: 0.8 }); c.kw.son("vent"); c.kw.ev("bonus");
        c.fx.texte("La brume descend : fleurs ×2", this.L / 2, this.hy + 70, "#EAF2F5", 19); this.hud(true);
      }
    }

    // décor latéral
    for (const o of this.deco) o.d -= dv;
    while (this.deco.length && this.deco[0].d < -F * 0.6) this.deco.shift();
    let loin = this.deco.length ? this.deco[this.deco.length - 1].d : 0;
    while (loin < D_SPAWN + 400) { loin += 90 + c.rnd() * 110; this.ajouteDeco(loin); }

    // objets
    const tolerance = (e: Ent) => (e.type === "fleur" || e.type === "letchi" ? 0.62 : 0.5);
    for (const e of this.ents) {
      e.d -= dv;
      if (e.type === "tectec" && !e.vu && e.d < 1100) { e.vu = true; c.kw.son("oiseau"); }
      if (e.envol) { e.envol += dt; continue; }
      if (e.pris) continue;
      if (e.d < 60 && e.d > -60 && Math.abs(this.latence(e) - this.pv) < tolerance(e)) {
        if (e.type === "fleur") this.prendre(e); else if (e.type === "letchi") this.attraper(e); else if (this.choc <= 0) this.heurter(e);
      }
      if (!e.passe && e.d < -60 && !e.pris) { e.passe = true; if (e.type === "roche") this.rochers++; }
    }
    this.ents = this.ents.filter((e) => e.d > -F * 0.65 && !e.pris && (!e.envol || e.envol < 1.2));

    this.score = Math.floor(this.dist) + this.fleurs * 10 + this.precieux * 50;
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
  latence(e: Ent) { return e.type === "tectec" ? e.voie + Math.sin(e.d / 210 + e.ph) * 0.34 : e.voie; }

  prendre(e: Ent) {
    const c = this.c, x = this.L / 2 + (e.voie - 1) * this.lw, y = this.py - this.lw * 0.3;
    e.pris = true; this.serie++; this.serieMax = Math.max(this.serieMax, this.serie); this.fleurs++;
    const dans = this.brumeAlpha > 0.2; if (dans) this.brumeFleurs++;
    const g = 10 * (dans ? 2 : 1);
    c.kw.ev("bonne", x, y, { points: g }); c.sons.pop(Math.min(this.serie, 8));
    c.kw.joue("petales", x, y, { intensite: 0.4 }); c.fx.texte(`+${g}`, x, y - 36, "#ffe066", 22);
    if (this.serie === 8 || this.serie === 16) c.kw.comboMax(x, y - 20, "OTÉ !");
    else if (this.serie % 5 === 0) c.kw.ev("combo", x, y, { n: this.serie });
  }
  attraper(e: Ent) {
    const c = this.c, x = this.L / 2 + (e.voie - 1) * this.lw, y = this.py - this.lw * 0.4;
    e.pris = true; this.precieux++;
    c.kw.ev("letchi", x, y, { n: 1 }); c.kw.ev("pepite", x, y); c.sons.piece(); c.kw.joue("koudminPei", x, y, { intensite: 0.7 });
    c.fx.texte("Letchi précieux ! +50", x, y - 46, "#FFD0D6", 22); c.fx.etoiles(x, y, 16);
  }
  heurter(e: Ent) {
    const c = this.c, x = this.L / 2 + (this.pv - 1) * this.lw, y = this.py - this.lw * 0.4;
    this.coeurs--; this.serie = 0; this.choc = 0.9; this.vit = Math.max(this.pb ? 520 : 420, this.vit * 0.82);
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
      voie: this.voie, coeurs: this.coeurs, brume: this.brume, brumeDans: this.brumeDans, prochaine: this.prochaine, libre: this.libre, nbLetchis: this.nbLetchis, prochainLetchi: this.prochainLetchi,
      etoiles: this.etoiles, prochainMetre: this.prochainMetre, phrase: this.phrase, defiAnnonce: this.defiAnnonce,
      ents: this.ents.filter((e) => !e.pris && !e.envol).slice(0, 40).map((e) => ({ type: e.type, voie: e.voie, d: e.d, ph: e.ph, v: e.v })),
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
    this.brume = Math.max(0, n(s.brume, 0)); this.brumeAlpha = this.brume > 0 ? 0.5 : 0; this.brumeDans = n(s.brumeDans, this.brumeDans);
    this.prochaine = n(s.prochaine, 0.9); this.libre = borne(Math.round(n(s.libre, 1)), 0, 2);
    this.nbLetchis = borne(Math.round(n(s.nbLetchis, 0)), 0, 3); this.prochainLetchi = n(s.prochainLetchi, this.t + 20);
    this.etoiles = borne(Math.round(n(s.etoiles, 0)), 0, 3); this.prochainMetre = n(s.prochainMetre, 100); this.phrase = borne(Math.round(n(s.phrase, 0)), 0, ECLAIRS.length);
    this.defiAnnonce = !!s.defiAnnonce;
    this.ents = Array.isArray(s.ents) ? s.ents.filter((e) => e && ["roche", "tectec", "fleur", "letchi"].includes(e.type)).map((e) => ({ type: e.type, voie: borne(Math.round(n(e.voie, 1)), 0, 2), d: n(e.d, D_SPAWN), ph: n(e.ph, 0), v: Math.floor(n(e.v, 0)) % 3 })) : [];
    this.bandeau = null; this.remplirDeco(); this.score = Math.floor(this.dist) + this.fleurs * 10 + this.precieux * 50;
    this.eclairs = this.t > 50 ? 1 : 0; if (this.eclairs) this.c.nuit(0.22, 1500);
    this.dire(undefined, "On repart ! Touche à gauche ou à droite", 2.6);
    this.hud(true);
  }
  detruire() { this.fini = true; this.ents = []; this.deco = []; }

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
      const sp = S.deco[o.v], k = (lw * 1.15 / sp.w) * s * (o.v === 2 ? 1.2 : o.v === 0 ? 1.35 : 1);
      ctx.globalAlpha = borne((s - 0.1) * 6, 0, 1);
      ctx.drawImage(sp.cv, x - (sp.w * k) / 2, y - sp.h * k * 0.94, sp.w * k, sp.h * k);
    }
    ctx.globalAlpha = 1;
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
    if (ton > 0) { ctx.fillStyle = `rgba(255,140,60,${0.1 * ton})`; ctx.fillRect(0, 0, L, H); }
    if (this.serie >= 3) texteContour(ctx, `Série ×${this.serie}`, L / 2 + (this.pv - 1) * lw, py - lw * 1.45, Math.min(18, lw * 0.18), "#ffe066");
    this.bandeauDessin(ctx);
  }

  ciel(ctx: CanvasRenderingContext2D, ton: number) {
    const { L, hy } = this, S = lutins();
    const g = ctx.createLinearGradient(0, 0, 0, hy + 10);
    g.addColorStop(0, mix("#4fb3e8", "#3a6aa8", ton)); g.addColorStop(0.62, mix("#a7dcf0", "#f0a368", ton)); g.addColorStop(1, mix("#f6f3dc", "#ffd9a2", ton));
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, hy + 12);
    const sx = L * 0.78, sy = hy * (0.42 + ton * 0.3), sr = Math.max(46, hy * 0.5);
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 2.2); sg.addColorStop(0, mix("#fff7cc", "#ffd27a", ton)); sg.addColorStop(0.18, "rgba(255,244,190,0.7)"); sg.addColorStop(1, "rgba(255,230,160,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, 0, L, hy + 12);
    // nuages du ciel
    ctx.globalAlpha = 0.85 - ton * 0.25;
    for (let i = 0; i < 4; i++) { const x = (((i * 0.31 + this.t * (0.004 + i * 0.002)) % 1.3) * (L + 240)) - 200; ctx.drawImage(S.nuage.cv, x, hy * (0.1 + i * 0.1), 150 + i * 30, 54 + i * 10); }
    ctx.globalAlpha = 1;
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
    const voie = e.type === "tectec" ? this.latence(e) : e.voie, x = this.abscisse(voie, e.d, s);
    const a = borne((s - 0.1) * 6, 0, 1); ctx.globalAlpha = a;
    if (e.type === "roche") {
      const sp = S.roches[e.v % 3], k = ((lw * 0.78) / sp.w) * s;
      ctx.drawImage(sp.cv, x - (sp.w * k) / 2, y - sp.h * k * 0.9, sp.w * k, sp.h * k);
    } else if (e.type === "fleur") {
      const sp = S.fleur, k = ((lw * 0.62) / sp.w) * s * (1 + 0.05 * Math.sin(this.t * 4 + e.ph)), h = sp.h * k;
      ctx.drawImage(sp.cv, x - (sp.w * k) / 2, y - h * 0.85, sp.w * k, h);
    } else if (e.type === "letchi") {
      const r = lw * 0.42 * s, bob = Math.sin(this.t * 5) * r * 0.08, cy = y - r * 1.15 + bob;
      ctx.drawImage(S.lueur.cv, x - r * 2, cy - r * 2, r * 4, r * 4);
      const im = this.c.img("letchi-or");
      if (im && im.complete && im.naturalWidth > 0) ctx.drawImage(im, x - r, cy - r, r * 2, r * 2);
      else { ctx.fillStyle = "#E8283A"; ctx.beginPath(); ctx.arc(x, cy, r * 0.8, 0, 7); ctx.fill(); }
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
    const ph = this.t * 12, bob = Math.abs(Math.sin(ph)) * 4, incl = borne((this.voie - this.pv) * 0.22, -0.3, 0.3);
    ctx.fillStyle = "rgba(30,18,10,0.3)"; ctx.beginPath(); ctx.ellipse(px, py + 4, 26 * k, 7 * k, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(px, py - bob * k); ctx.scale(k, k); ctx.rotate(incl);
    ctx.lineCap = "round";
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

  bandeauDessin(ctx: CanvasRenderingContext2D) {
    const b = this.bandeau; if (!b) return;
    const { L } = this, a = Math.min(1, b.vie * 2.5, (b.max - b.vie) * 4);
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.font = `800 15px ${POLICE}`;
    const maxW = Math.min(L - 56, 420), lignes = coupe(ctx, b.texte, maxW - 32), h = (b.titre ? 22 : 0) + lignes.length * 20 + 18;
    const w = Math.min(maxW, Math.max(...lignes.map((l) => ctx.measureText(l).width), b.titre ? 70 : 0) + 34), x = (L - w) / 2, y = Math.max(150, this.hy * 0.5 + 100);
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
  accroche: "Cours sur les sentiers du Maïdo.",
  regles: ["Touche à gauche ou à droite pour changer de voie.", "Évite les rochers et les tec-tec.", "Ramasse les fleurs jaunes."],
  modes: {
    trankil: ["Touche à gauche ou à droite pour changer de voie.", "Cinq cœurs et une course tranquille.", "Ramasse les fleurs jaunes pour gagner des étoiles."],
    probleme: ["Touche à gauche ou à droite pour changer de voie.", "Trois cœurs, et ça accélère vite.", "Dans la brume, les fleurs valent double."],
  },
  themeFx: "reunion",
  niveaux: 0,
  etoilesFin: true,
  theme: THEMES.jardin,
  // photo du Maïdo de la bibliothèque Kwélafé : affiche du menu, recadrée sur l'aiguille rocheuse et la vallée
  images: { "fond:maido-run": "/kwelafe/lieux-carte/maido.webp" },
  fondHaut: (_L, H, h) => -(h - H) * 0.3,
  fondZoom: 1,
  creer: (c, n) => new Maido(c, n),
  progression: P.progression,
};
export default def;
