// Bonbons coco : la recette de grand-mère. On casse la noix et on râpe la chair, on fait chauffer le sucre avec un peu d'eau,
// on ajoute la coco et on remue sans arrêter, puis on dépose de petits tas sur le plateau et on les laisse refroidir.
// Aucun achat, aucune punition : chaque geste raté est simplement recommencé en douceur.
import { defAtelier, Racler, Manivelle, Glisser, Taper, type Etape } from "../commun/atelier";
import { emoji, montagnes } from "../commun/action-pei";

const ETAPES: Etape[] = [
  {
    nom: "Râper", icone: "🥥", consigne: "Passe le doigt sur la noix de coco : la chair se détache en copeaux.",
    savoir: "On casse la noix, on retire la chair blanche et on la râpe en copeaux fins.",
    creer: (z, a) => {
      const cx = z.x + z.w / 2, cy = z.y + z.h / 2 - 6, R = Math.min(z.w * 0.34, z.h * 0.38), pts: { x: number; y: number }[] = [];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { const u = -0.7 + (c / 5) * 1.4, v = -0.7 + (r / 4) * 1.4; if (u * u + v * v < 0.62) pts.push({ x: cx + u * R, y: cy + v * R }); }
      return new Racler(z, {
        c: a.c, pts, rayon: Math.max(18, R * 0.24), cible: 0.93, par: 13,
        fond: (ctx) => {
          ctx.fillStyle = "#6a4a2e"; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.strokeStyle = "#4a321e"; ctx.lineWidth = 5; ctx.stroke();
          ctx.fillStyle = "#fff8ec"; ctx.beginPath(); ctx.arc(cx, cy, R * 0.86, 0, 7); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.ellipse(cx - R * 0.3, cy - R * 0.35, R * 0.28, R * 0.12, -0.5, 0, 7); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.95)"; ctx.beginPath(); ctx.roundRect(cx - R * 1.1, cy + R * 1.0 - 4, R * 2.2, 20, 8); ctx.fill();
        },
        item: (ctx, it) => {
          ctx.save(); ctx.translate(it.x, it.y); if (it.mort >= 0) { ctx.globalAlpha = Math.max(0, 1 - it.mort / 0.9); ctx.rotate(it.rot * it.mort); }
          ctx.fillStyle = "#fffdf6"; ctx.strokeStyle = "#e5d9bd"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-14, -5, 28, 10, 5); ctx.fill(); ctx.stroke(); ctx.restore();
        },
        outil: (ctx, x, y) => { ctx.fillStyle = "#fff"; emoji(ctx, "☝️", x + 4, y + 20, 36); },
        son: (_it, n) => { a.c.sons.rape(); if (n % 8 === 0) a.c.sons.cling(n / 8); },
      });
    },
  },
  {
    nom: "Remuer", icone: "🥄", consigne: "Tourne la cuillère dans la casserole pour mélanger le sucre, l'eau et la coco.",
    savoir: "Le sucre chauffe avec un peu d'eau et de vanille, puis on ajoute la coco. On remue sans s'arrêter pour que rien n'attache au fond.",
    creer: (z, a) => {
      const cx = z.x + z.w / 2, cy = z.y + z.h / 2 + 4, R = Math.min(z.w * 0.32, z.h * 0.34);
      return new Manivelle(z, {
        c: a.c, centre: { x: cx, y: cy }, tours: 6, ideal: 1.0,
        pas: (n) => { a.c.sons.bulle(); if (n % 10 === 0) a.c.sons.cling(n / 10); },
        fond: (ctx, g) => {
          const t = g.t; ctx.fillStyle = "rgba(0,0,0,0.15)"; ctx.beginPath(); ctx.ellipse(cx, cy + R * 0.95, R * 1.1, R * 0.16, 0, 0, 7); ctx.fill();
          ctx.fillStyle = "#5c6670"; ctx.beginPath(); ctx.arc(cx, cy, R * 1.08, 0, 7); ctx.fill();
          const k = g.prog, col = `rgb(${Math.round(238 - 40 * k)},${Math.round(214 - 70 * k)},${Math.round(150 - 80 * k)})`; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, R * 0.94, 0, 7); ctx.fill();
          ctx.fillStyle = "#fffdf6"; for (let i = 0; i < 18; i++) { const an = i * 2.4 + g.angle * 0.4, rr = R * (0.2 + ((i * 37) % 70) / 100); ctx.beginPath(); ctx.ellipse(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr, 7, 3, an, 0, 7); ctx.fill(); }
          ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { const u = (t * 0.9 + i * 0.25) % 1, an = i * 1.7 + 0.5; ctx.beginPath(); ctx.arc(cx + Math.cos(an) * R * 0.55, cy + Math.sin(an) * R * 0.55, 3 + u * 9, 0, 7); ctx.globalAlpha = 1 - u; ctx.stroke(); ctx.globalAlpha = 1; }
          const hx = cx + Math.cos(g.angle) * R * 0.62, hy = cy + Math.sin(g.angle) * R * 0.62; ctx.strokeStyle = "#8a5a2a"; ctx.lineWidth = 12; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(cx + Math.cos(g.angle) * R * 1.35, cy + Math.sin(g.angle) * R * 1.35 - 20); ctx.lineTo(hx, hy); ctx.stroke();
          ctx.fillStyle = "#b07a3c"; ctx.beginPath(); ctx.ellipse(hx, hy, 18, 12, g.angle, 0, 7); ctx.fill();
        },
      });
    },
  },
  {
    nom: "Dresser", icone: "🍬", consigne: "Glisse chaque cuillerée sur le plateau, bien espacées.",
    savoir: "On dépose de petites cuillerées sur un plateau huilé ou du papier, en les espaçant, avant que le mélange ne durcisse.",
    creer: (z, a) => {
      const pz = { x: z.x + z.w * 0.1, y: z.y + z.h * 0.46, w: z.w * 0.8, h: z.h * 0.42 }, n = 6, ob = [];
      for (let i = 0; i < n; i++) ob.push({ x: z.x + z.w * (0.14 + 0.72 * (i / (n - 1))), y: z.y + z.h * 0.2, cible: 0, r: 34 });
      return new Glisser(z, {
        c: a.c, objets: ob, slots: [{ z: pz, cap: 6 }],
        fond: (ctx) => { ctx.fillStyle = "#e9e2d0"; ctx.beginPath(); ctx.roundRect(pz.x, pz.y, pz.w, pz.h, 16); ctx.fill(); ctx.strokeStyle = "#b8a98a"; ctx.lineWidth = 3; ctx.stroke(); },
        objet: (ctx, o, drag) => { ctx.save(); ctx.translate(o.x, o.y); if (drag) { ctx.scale(1.12, 1.12); ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 8; }
          ctx.fillStyle = "#e9d3a0"; ctx.strokeStyle = "#a7843c"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 26, 18, 0, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#fffdf6"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-12 + i * 6, -3 + (i % 2) * 6, 5, 2, i, 0, 7); ctx.fill(); } ctx.restore(); },
        pose: (_o, _s, ok) => { if (ok) a.c.sons.bois(); },
      });
    },
  },
  {
    nom: "Refroidir", icone: "❄️", consigne: "Touche les bonbons quand la bulle de chaleur monte : ils durcissent.",
    savoir: "En refroidissant, les bonbons durcissent et deviennent croquants dehors, fondants dedans.",
    creer: (z, a) => {
      const cx = z.x + z.w / 2;
      return new Taper(z, {
        c: a.c, total: 6, cadence: 0.8, vie: 4.5, r: 34,
        creer: (i) => ({ x: z.x + z.w * (0.16 + 0.68 * ((i * 0.37) % 1)), y: z.y + z.h * (0.3 + 0.35 * ((i * 0.61) % 1)), k: 0, vy: 0 }),
        fond: (ctx) => { ctx.fillStyle = "#e9e2d0"; ctx.beginPath(); ctx.roundRect(z.x + z.w * 0.06, z.y + z.h * 0.2, z.w * 0.88, z.h * 0.6, 16); ctx.fill(); void cx; },
        cible: (ctx, c, t) => { const u = Math.min(1, c.t / 4.5); ctx.save(); ctx.translate(c.x, c.y); ctx.globalAlpha = c.pris >= 0 ? Math.max(0, 1 - c.pris / 0.4) : 1; ctx.fillStyle = `rgb(${Math.round(233 - 20 * u)},${Math.round(211 - 40 * u)},${Math.round(160 - 60 * u)})`; ctx.beginPath(); ctx.ellipse(0, 0, 26, 18, 0, 0, 7); ctx.fill(); ctx.strokeStyle = "#a7843c"; ctx.lineWidth = 2; ctx.stroke(); if (c.pris < 0) { ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.beginPath(); ctx.arc(0, -26 - Math.sin(t * 4 + c.x) * 3, 6, 0, 7); ctx.fill(); } ctx.restore(); },
        ok: (_c, n) => { a.c.sons.cling(n); a.c.sons.bois(); },
      });
    },
  },
];

const def = defAtelier({
  id: "bonbons-coco", titre: "Bonbons coco", accroche: "Râpe, cuis et dresse les bonbons coco croquo-fondants.",
  regles: ["Râpe la noix de coco, puis remue le sucre et la coco dans la casserole.", "Glisse les cuillerées sur le plateau et laisse-les durcir.", "Chaque étape soignée donne plus de points."],
  modes: {
    trankil: ["Suis la recette des bonbons coco, étape par étape.", "Une main te montre le geste si tu hésites.", "Aucun temps limité."],
    probleme: ["Suis la recette des bonbons coco, étape par étape.", "Remue à bon rythme pour gagner plus de points.", "Prépare deux plateaux pour trois étoiles."],
  },
  etapes: ETAPES, tours: 2, produit: (t) => ({ emoji: "🍬", nom: t % 2 ? "Des bonbons coco croquo-fondants" : "Des bonbons coco à la vanille" }),
  ciel: ["#ffe4c4", "#fff3e0"], sol: ["#e8b88a", "#b9824f"],
  decor: (ctx, L, H) => { montagnes(ctx, L, H * 0.44, H * 0.17, "#e0a878", 4, 0, 5); },
  carnet: "Carnet des bonbons coco", symbole: "🥥",
  faits: [
    { titre: "La coco râpée", texte: "On casse la noix, on retire la chair blanche et on la râpe en copeaux fins." },
    { titre: "Le sirop de sucre", texte: "Le sucre chauffe avec un peu d'eau et de la vanille jusqu'à devenir un sirop épais." },
    { titre: "Remuer sans cesse", texte: "On remue tout le temps pour que le mélange n'attache pas au fond de la casserole." },
    { titre: "Les petits tas", texte: "On dépose des cuillerées sur un plateau huilé, en les espaçant, avant que le mélange ne durcisse." },
    { titre: "Croquant et fondant", texte: "En refroidissant, le bonbon coco devient croquant dehors et fondant dedans." },
  ],
  defis: [{ txt: "Prépare 2 plateaux", cle: "pots", cible: 2 }, { txt: "Gagne 1 000 points", cle: "total", cible: 1000 }, { txt: "Atteins 85 de soin", cle: "soin", cible: 85 }],
});
export default def;
