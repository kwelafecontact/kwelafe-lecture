// Écailler le poisson : les gestes du pêcheur, dans l'ordre. On tient le poisson par la queue et on passe le doigt vers la tête :
// les écailles tombent une à une. Puis on coupe les nageoires, on ouvre le ventre en suivant le trait (sans toucher à la poche de fiel)
// et on rince. Aucune punition : un geste dans le mauvais sens ne fait que glisser sans rien enlever.
import { defAtelier, Racler, Trancher, type Etape } from "../commun/atelier";
import { emoji, montagnes } from "../commun/action-pei";

type Geo = { cx: number; cy: number; a: number; b: number };
function geo(z: { x: number; y: number; w: number; h: number }): Geo {
  const a = Math.min((z.w - 110) / 2, (z.h - 60) * 0.95), b = a * 0.42;
  return { cx: z.x + z.w / 2 - 6, cy: z.y + z.h / 2 - 6, a, b };
}
// tête à gauche, queue à droite
function corps(ctx: CanvasRenderingContext2D, g: Geo, opts: { ecailles?: boolean; nageoires?: boolean[]; ouvert?: number; propre?: number }) {
  const { cx, cy, a, b } = g;
  ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.beginPath(); ctx.ellipse(cx, cy + b + 12, a * 0.9, b * 0.22, 0, 0, 7); ctx.fill();
  // planche
  ctx.fillStyle = "#c79a62"; ctx.beginPath(); ctx.roundRect(cx - a - 40, cy - b - 30, 2 * a + 80, 2 * b + 60, 22); ctx.fill(); ctx.strokeStyle = "#9a7040"; ctx.lineWidth = 3; ctx.stroke();
  const fins = opts.nageoires ?? [true, true, true];
  ctx.fillStyle = "#e0816b";
  // queue
  ctx.beginPath(); ctx.moveTo(cx + a * 0.85, cy); ctx.lineTo(cx + a * 1.22, cy - b * 0.85); ctx.lineTo(cx + a * 1.1, cy); ctx.lineTo(cx + a * 1.22, cy + b * 0.85); ctx.closePath(); ctx.fill();
  if (fins[0]) { ctx.beginPath(); ctx.moveTo(cx - a * 0.1, cy - b * 0.85); ctx.quadraticCurveTo(cx + a * 0.2, cy - b * 1.6, cx + a * 0.55, cy - b * 0.8); ctx.closePath(); ctx.fill(); }
  if (fins[1]) { ctx.beginPath(); ctx.moveTo(cx + a * 0.1, cy + b * 0.85); ctx.quadraticCurveTo(cx + a * 0.3, cy + b * 1.55, cx + a * 0.6, cy + b * 0.8); ctx.closePath(); ctx.fill(); }
  if (fins[2]) { ctx.beginPath(); ctx.moveTo(cx - a * 0.45, cy + b * 0.3); ctx.quadraticCurveTo(cx - a * 0.55, cy + b * 1.1, cx - a * 0.25, cy + b * 0.95); ctx.closePath(); ctx.fill(); }
  const gr = ctx.createLinearGradient(0, cy - b, 0, cy + b); gr.addColorStop(0, "#6a8ea8"); gr.addColorStop(0.55, "#c4d4de"); gr.addColorStop(1, "#f1f5f7");
  ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, cy, a, b, 0, 0, 7); ctx.fill();
  if (opts.ecailles) { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, a, b, 0, 0, 7); ctx.clip(); ctx.fillStyle = "rgba(120,150,170,0.45)"; ctx.fillRect(cx - a, cy - b, 2 * a, 2 * b); ctx.restore(); }
  // œil et branchie
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx - a * 0.72, cy - b * 0.18, b * 0.17, 0, 7); ctx.fill(); ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(cx - a * 0.74, cy - b * 0.18, b * 0.09, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(80,60,60,0.5)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx - a * 0.5, cy, b * 0.7, -0.9, 0.9); ctx.stroke();
  if ((opts.ouvert ?? 0) > 0) { ctx.strokeStyle = "#a33"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(cx - a * 0.45, cy + b * 0.55); ctx.lineTo(cx - a * 0.45 + (a * 0.8) * (opts.ouvert ?? 0), cy + b * 0.55); ctx.stroke(); }
}

const ETAPES: Etape[] = [
  {
    nom: "Écailler", icone: "🐟", consigne: "Tiens le poisson par la queue : passe le doigt de la queue vers la tête.",
    savoir: "On écaille toujours à contre-sens, de la queue vers la tête. C'est dans ce sens que les écailles se soulèvent.",
    creer: (z, a) => {
      const g = geo(z), pts: { x: number; y: number }[] = [];
      const cols = 11, rows = 6;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const u = -0.88 + (c / (cols - 1)) * 1.62, v = -0.78 + (r / (rows - 1)) * 1.56;
        if (u * u + v * v < 0.8) pts.push({ x: g.cx + u * g.a, y: g.cy + v * g.b + (c % 2 ? g.b * 0.07 : 0) });
      }
      return new Racler(z, {
        c: a.c, pts, rayon: Math.max(16, g.b * 0.3), cible: 0.94, par: 14, sens: { x: -1, y: 0 },
        fond: (ctx) => corps(ctx, g, { ecailles: false }),
        item: (ctx, it) => {
          const s = Math.max(9, g.b * 0.26); ctx.save(); ctx.translate(it.x, it.y);
          if (it.mort >= 0) { ctx.globalAlpha = Math.max(0, 1 - it.mort / 0.9); ctx.rotate(it.rot * it.mort); }
          ctx.fillStyle = "rgba(235,245,250,0.92)"; ctx.strokeStyle = "rgba(110,150,170,0.9)"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(0, 0, s, -Math.PI / 2, Math.PI / 2); ctx.quadraticCurveTo(-s * 0.6, 0, 0, -s); ctx.fill(); ctx.stroke(); ctx.restore();
        },
        outil: (ctx, x, y) => { ctx.save(); ctx.fillStyle = "#fff"; emoji(ctx, "☝️", x + 4, y + 20, 36); ctx.restore(); },
        son: (_it, n) => { a.c.sons.ecaille(); if (n % 12 === 0) a.c.sons.cling(n / 12); },
        rate: () => a.dire("Dans l'autre sens : de la queue vers la tête.", 2.5),
      });
    },
  },
  {
    nom: "Ébarber", icone: "✂️", consigne: "Coupe les trois nageoires avec les ciseaux : passe le doigt en travers de chacune.",
    savoir: "Les nageoires sont piquantes. On les coupe aux ciseaux avant de vider le poisson, pour ne pas se piquer.",
    creer: (z, a) => {
      const g = geo(z);
      return new Trancher(z, {
        c: a.c,
        lignes: [
          { x0: g.cx + g.a * 0.12, y0: g.cy - g.b * 1.5, x1: g.cx + g.a * 0.12, y1: g.cy - g.b * 0.7, larg: 30, mode: "croise" },
          { x0: g.cx + g.a * 0.3, y0: g.cy + g.b * 0.75, x1: g.cx + g.a * 0.3, y1: g.cy + g.b * 1.5, larg: 30, mode: "croise" },
          { x0: g.cx - g.a * 0.55, y0: g.cy + g.b * 0.7, x1: g.cx - g.a * 0.3, y1: g.cy + g.b * 1.05, larg: 30, mode: "croise" },
        ],
        fond: (ctx, t) => {
          corps(ctx, g, { nageoires: t.lignes.map((l) => l.fait < 0) });
          ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3;
          for (const l of t.lignes) if (l.fait < 0) { ctx.beginPath(); ctx.moveTo(l.x0, l.y0); ctx.lineTo(l.x1, l.y1); ctx.stroke(); }
          ctx.restore();
        },
        coupe: () => { a.c.sons.snip(); },
        outil: (ctx, x, y) => { ctx.fillStyle = "#fff"; emoji(ctx, "✂️", x, y - 18, 36); },
      });
    },
  },
  {
    nom: "Vider", icone: "🔪", consigne: "Suis le trait pour ouvrir le ventre, de la queue vers les ouïes, tout doucement.",
    savoir: "On ouvre le ventre de l'anus jusqu'aux ouïes, sans trop enfoncer la lame, pour ne pas percer la poche de fiel qui rend la chair amère.",
    creer: (z, a) => {
      const g = geo(z), y = g.cy + g.b * 0.55;
      return new Trancher(z, {
        c: a.c, lignes: [{ x0: g.cx + g.a * 0.35, y0: y, x1: g.cx - g.a * 0.45, y1: y, larg: 20, mode: "suivre" }],
        fond: (ctx, t) => {
          const l = t.lignes[0], u = l.u; corps(ctx, g, { nageoires: [false, false, false], ouvert: 0 });
          ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.setLineDash([8, 6]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(l.x0, l.y0); ctx.lineTo(l.x1, l.y1); ctx.stroke(); ctx.restore();
          if (u > 0) { ctx.strokeStyle = "#b3453a"; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(l.x0, l.y0); ctx.lineTo(l.x0 + (l.x1 - l.x0) * u, l.y0); ctx.stroke(); }
        },
        suit: () => a.c.sons.snip(),
        outil: (ctx, x, y) => { ctx.fillStyle = "#fff"; emoji(ctx, "🔪", x + 4, y - 18, 34); },
      });
    },
  },
  {
    nom: "Rincer", icone: "💧", consigne: "Passe le doigt sur le poisson pour le rincer sous l'eau du robinet.",
    savoir: "On rince le poisson à l'eau claire, dedans comme dehors, et on le sèche avec un linge propre avant de le cuisiner.",
    creer: (z, a) => {
      const g = geo(z), pts: { x: number; y: number }[] = [];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { const u = -0.8 + (c / 7) * 1.6, v = -0.6 + (r / 3) * 1.2; pts.push({ x: g.cx + u * g.a, y: g.cy + v * g.b }); }
      return new Racler(z, {
        c: a.c, pts, rayon: Math.max(18, g.b * 0.34), cible: 0.9, par: 12,
        fond: (ctx) => corps(ctx, g, { nageoires: [false, false, false] }),
        item: (ctx, it) => {
          ctx.save(); ctx.translate(it.x, it.y); if (it.mort >= 0) ctx.globalAlpha = Math.max(0, 1 - it.mort / 0.7);
          ctx.fillStyle = "rgba(170,60,50,0.55)"; ctx.beginPath(); ctx.ellipse(0, 0, 13, 9, it.w * 3, 0, 7); ctx.fill(); ctx.restore();
        },
        outil: (ctx, x, y) => { ctx.fillStyle = "#fff"; emoji(ctx, "💧", x, y - 14, 32); },
        son: (_it, n) => { a.c.sons.eau(); if (n % 8 === 0) a.c.sons.cling(n / 8); },
      });
    },
  },
];

const def = defAtelier({
  id: "ecailler-poisson", titre: "Écailler le poisson", accroche: "Écaille, ébarbe, vide et rince le poisson du pêcheur.",
  regles: ["Passe le doigt de la queue vers la tête : les écailles tombent une à une.", "Coupe les nageoires, suis le trait du ventre, puis rince.", "Chaque geste soigné donne plus de points."],
  modes: {
    trankil: ["Suis les gestes du pêcheur, un par un.", "Une main te montre le geste si tu hésites.", "Aucun temps limité."],
    probleme: ["Suis les gestes du pêcheur, un par un.", "Reste bien sur le trait pour gagner plus de points.", "Prépare deux poissons pour trois étoiles."],
  },
  etapes: ETAPES, tours: 2, produit: (t) => ({ emoji: "🐟", nom: t % 2 ? "Le vivaneau est prêt" : "La dorade est prête" }),
  ciel: ["#a8dcf5", "#e6f6fb"], sol: ["#7bb8c9", "#3f8199"],
  decor: (ctx, L, H) => { montagnes(ctx, L, H * 0.44, H * 0.18, "#5e9aa8", 5, 0, 5); },
  carnet: "Carnet du pêcheur", symbole: "🐟",
  faits: [
    { titre: "Écailler à contre-sens", texte: "On écaille de la queue vers la tête : c'est dans ce sens que les écailles se soulèvent le mieux." },
    { titre: "Les nageoires piquent", texte: "Les nageoires ont des piquants. On les coupe aux ciseaux avant de vider le poisson." },
    { titre: "La poche de fiel", texte: "Dans le ventre, la poche de fiel est très amère. On ouvre sans trop enfoncer la lame pour ne pas la percer." },
    { titre: "Rincer et sécher", texte: "On rince le poisson à l'eau claire, dedans comme dehors, puis on le sèche avant de le cuisiner." },
    { titre: "Un poisson frais", texte: "Un poisson bien frais a l'œil brillant, les ouïes rouges et la chair ferme." },
  ],
  defis: [{ txt: "Prépare 2 poissons", cle: "pots", cible: 2 }, { txt: "Gagne 900 points", cle: "total", cible: 900 }, { txt: "Atteins 85 de soin", cle: "soin", cible: 85 }],
});
export default def;
