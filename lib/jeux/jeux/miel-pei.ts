// Miel péi : la miellerie, étape par étape. On enlève les opercules de cire au couteau, on tourne la manivelle de l'extracteur,
// on écume le maturateur, puis on met le miel en pot en lâchant au bon niveau. Les étapes sont celles des apiculteurs
// (désoperculer, extraire, filtrer et laisser maturer, mettre en pot). Aucun achat, aucune punition : seulement du soin.
import { defAtelier, Racler, Manivelle, Taper, Verser, type Etape } from "../commun/atelier";
import { emoji, montagnes } from "../commun/action-pei";

const OR1 = "#f6b92a", OR2 = "#d98a12", CIRE = "#f8ebbd";

function hex(ctx: CanvasRenderingContext2D, x: number, y: number, R: number) {
  ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } ctx.closePath();
}

const ETAPES: Etape[] = [
  {
    nom: "Désoperculer", icone: "🔪", consigne: "Passe le couteau sur le rayon pour enlever la cire qui ferme les alvéoles.",
    savoir: "Quand les alvéoles sont pleines, les abeilles les ferment avec une fine couche de cire : l'opercule. On l'enlève au couteau.",
    creer: (z, a) => {
      const cols = 8, rows = z.h > z.w ? 8 : 5, fx = z.x + 22, fy = z.y + 20, fw = z.w - 44, fh = z.h - 52;
      const R = Math.min(fw / ((cols + 0.5) * Math.sqrt(3)), fh / (1.5 * rows + 0.5)), gw = (cols + 0.5) * Math.sqrt(3) * R, gh = (1.5 * rows + 0.5) * R;
      const ox = fx + (fw - gw) / 2 + (Math.sqrt(3) * R) / 2, oy = fy + (fh - gh) / 2 + R;
      const pts: { x: number; y: number }[] = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) pts.push({ x: ox + c * Math.sqrt(3) * R + (r % 2 ? (Math.sqrt(3) * R) / 2 : 0), y: oy + r * 1.5 * R });
      return new Racler(z, {
        c: a.c, pts, rayon: R * 1.15, cible: 0.93, par: 16,
        fond: (ctx) => {
          ctx.fillStyle = "#8a5a2a"; ctx.beginPath(); ctx.roundRect(fx - 10, fy - 10, fw + 20, fh + 20, 14); ctx.fill();
          ctx.fillStyle = "#b07a3c"; ctx.beginPath(); ctx.roundRect(fx - 4, fy - 4, fw + 8, fh + 8, 10); ctx.fill();
          const g = ctx.createLinearGradient(0, fy, 0, fy + fh); g.addColorStop(0, OR1); g.addColorStop(1, OR2);
          for (const p of pts) { ctx.fillStyle = g; hex(ctx, p.x, p.y, R * 0.97); ctx.fill(); ctx.fillStyle = "rgba(255,240,170,0.35)"; ctx.beginPath(); ctx.arc(p.x - R * 0.2, p.y - R * 0.25, R * 0.25, 0, 7); ctx.fill(); }
        },
        item: (ctx, it) => {
          ctx.save(); ctx.translate(it.x, it.y);
          if (it.mort >= 0) { ctx.globalAlpha = Math.max(0, 1 - it.mort / 0.9); ctx.rotate(it.rot * it.mort); ctx.scale(0.75, 0.75); }
          ctx.fillStyle = CIRE; ctx.strokeStyle = "#dcc17a"; ctx.lineWidth = 1.5; hex(ctx, 0, 0, R * 0.99); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.ellipse(-R * 0.25, -R * 0.3, R * 0.3, R * 0.14, -0.5, 0, 7); ctx.fill(); ctx.restore();
        },
        outil: (ctx, x, y, d) => { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(d.y, d.x) + 0.6); ctx.fillStyle = "#fff"; emoji(ctx, "🔪", 0, -22, 38); ctx.restore(); },
        son: (_it, n) => { a.c.sons.ecaille(); if (n % 10 === 0) a.c.sons.cling(n / 10); },
      });
    },
  },
  {
    nom: "Extraire", icone: "🌀", consigne: "Tourne la manivelle de l'extracteur : le miel sort des alvéoles.",
    savoir: "L'extracteur est une centrifugeuse à manivelle : en tournant, il chasse le miel hors des alvéoles sans abîmer le rayon.",
    creer: (z, a) => {
      const cx = z.x + z.w * 0.42, cy = z.y + z.h * 0.5, Rm = Math.min(z.w * 0.34, z.h * 0.36);
      return new Manivelle(z, {
        c: a.c, centre: { x: cx, y: cy }, tours: 6, ideal: 1.3,
        pas: (n) => { a.c.sons.tic(); if (n % 12 === 0) a.c.sons.miel(0.4); },
        fond: (ctx, g) => {
          const t = g.t;
          ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(cx, cy + Rm * 1.02, Rm * 0.95, Rm * 0.16, 0, 0, 7); ctx.fill();
          const m = ctx.createRadialGradient(cx - Rm * 0.3, cy - Rm * 0.3, Rm * 0.2, cx, cy, Rm * 1.05); m.addColorStop(0, "#eef2f5"); m.addColorStop(1, "#8d9aa6");
          ctx.fillStyle = m; ctx.beginPath(); ctx.arc(cx, cy, Rm, 0, 7); ctx.fill(); ctx.strokeStyle = "#6b7782"; ctx.lineWidth = 5; ctx.stroke();
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(g.angle * 0.7);
          for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillStyle = OR1; ctx.strokeStyle = "#a8741a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(Rm * 0.18, -Rm * 0.2, Rm * 0.7, Rm * 0.4, 6); ctx.fill(); ctx.stroke(); }
          ctx.restore();
          if (g.vit > 0.25) { ctx.fillStyle = "rgba(246,185,42,0.9)"; for (let i = 0; i < 14; i++) { const u = (t * 2.2 + i * 0.37) % 1, an = i * 0.9 + g.angle; ctx.beginPath(); ctx.arc(cx + Math.cos(an) * Rm * (0.5 + u * 0.55), cy + Math.sin(an) * Rm * (0.5 + u * 0.55), 3 * (1 - u * 0.4), 0, 7); ctx.fill(); } }
          ctx.fillStyle = "#4a5560"; ctx.beginPath(); ctx.arc(cx, cy, Rm * 0.1, 0, 7); ctx.fill();
          // manivelle
          const hx = cx + Math.cos(g.angle) * Rm * 0.62, hy = cy + Math.sin(g.angle) * Rm * 0.62;
          ctx.strokeStyle = "#5c4630"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(hx, hy); ctx.stroke();
          ctx.fillStyle = "#c8402b"; ctx.beginPath(); ctx.arc(hx, hy, 14, 0, 7); ctx.fill(); ctx.strokeStyle = "#7a2418"; ctx.lineWidth = 3; ctx.stroke();
          // le pot qui se remplit
          const jx = z.x + z.w - 52, jw = 54, jh = Math.min(z.h * 0.6, 170), jy = cy - jh / 2;
          ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.beginPath(); ctx.roundRect(jx - jw / 2, jy, jw, jh, 10); ctx.fill();
          const hn = jh * g.prog; ctx.fillStyle = OR1; ctx.beginPath(); ctx.roundRect(jx - jw / 2 + 4, jy + jh - hn - 4, jw - 8, Math.max(2, hn), 6); ctx.fill();
          ctx.strokeStyle = "rgba(90,60,20,0.6)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(jx - jw / 2, jy, jw, jh, 10); ctx.stroke();
        },
      });
    },
  },
  {
    nom: "Écumer", icone: "🫧", consigne: "Le miel repose : touche les petits morceaux de cire et les bulles qui remontent.",
    savoir: "Le miel filtré repose quelques jours dans le maturateur : les petits morceaux de cire remontent et on les retire.",
    creer: (z, a) => {
      const fx = z.x + z.w * 0.12, fw = z.w * 0.76, fy = z.y + 28, fh = z.h - 70;
      return new Taper(z, {
        c: a.c, total: 8, cadence: 0.65, vie: 5, r: 28,
        creer: (i) => ({ x: fx + 30 + Math.random() * (fw - 60), y: fy + fh - 20, k: i % 3 === 0 ? 1 : 0, vy: -(fh - 60) / 4.2 }),
        fond: (ctx) => {
          ctx.fillStyle = "#c9ced3"; ctx.beginPath(); ctx.roundRect(fx - 8, fy - 8, fw + 16, fh + 16, 20); ctx.fill();
          const g = ctx.createLinearGradient(0, fy, 0, fy + fh); g.addColorStop(0, "#f9c640"); g.addColorStop(1, "#d98a12"); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(fx, fy, fw, fh, 14); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.beginPath(); ctx.roundRect(fx + 10, fy + 8, 14, fh - 16, 7); ctx.fill();
        },
        cible: (ctx, c, t) => {
          const s = c.pris >= 0 ? 1 + c.pris * 3 : 1, al = c.pris >= 0 ? Math.max(0, 1 - c.pris / 0.4) : 1; ctx.save(); ctx.globalAlpha = al; ctx.translate(c.x, c.y + Math.sin(t * 4 + c.x) * 2); ctx.scale(s, s);
          if (c.k === 1) { ctx.fillStyle = CIRE; ctx.strokeStyle = "#dcc17a"; ctx.lineWidth = 2; hex(ctx, 0, 0, 20); ctx.fill(); ctx.stroke(); }
          else { ctx.fillStyle = "rgba(255,245,200,0.55)"; ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-6, -6, 5, 0, 7); ctx.fill(); }
          ctx.restore();
        },
        ok: (_c, n) => { a.c.sons.bulle(); if (n % 4 === 0) a.c.sons.cling(n / 4); },
      });
    },
  },
  {
    nom: "Mettre en pot", icone: "🍯", consigne: "Tiens le doigt appuyé pour ouvrir le robinet. Lâche quand le miel arrive au trait.",
    savoir: "Le miel absorbe l'humidité de l'air : on le met en pot sans tarder et on ferme bien le couvercle.",
    creer: (z, a) => {
      const cx = z.x + z.w / 2, jw = Math.min(z.w * 0.4, 150), jh = Math.min(z.h * 0.56, 190), jy = z.y + z.h - jh - 34, tapY = z.y + 36;
      return new Verser(z, {
        c: a.c, cible: 0.86, tol: 0.07, debit: 0.2, aide: { x: cx, y: tapY + 20 }, verse: () => a.c.sons.miel(0.3),
        fond: (ctx, g) => {
          ctx.fillStyle = "#8f9aa5"; ctx.beginPath(); ctx.roundRect(cx - 42, z.y + 12, 84, 30, 10); ctx.fill(); ctx.fillStyle = "#6b7782"; ctx.beginPath(); ctx.roundRect(cx - 12, tapY + 14, 24, 26, 6); ctx.fill();
          ctx.fillStyle = g.tenu ? "#c8402b" : "#d95a42"; ctx.beginPath(); ctx.arc(cx + 34, z.y + 27, 11, 0, 7); ctx.fill();
          const top = jy + jh * (1 - g.niveau);
          if (g.tenu) { ctx.strokeStyle = OR1; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(cx, tapY + 40); ctx.lineTo(cx + Math.sin(g.t * 9) * 1.5, Math.min(top, jy + jh)); ctx.stroke(); }
          ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.beginPath(); ctx.roundRect(cx - jw / 2, jy, jw, jh, 16); ctx.fill();
          if (g.niveau > 0) { const gr = ctx.createLinearGradient(0, top, 0, jy + jh); gr.addColorStop(0, "#fbd052"); gr.addColorStop(1, OR2); ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(cx - jw / 2 + 5, top, jw - 10, jy + jh - top - 5, 12); ctx.fill(); }
          ctx.strokeStyle = "rgba(90,60,20,0.65)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(cx - jw / 2, jy, jw, jh, 16); ctx.stroke();
          const ly = jy + jh * (1 - g.cible); ctx.save(); ctx.setLineDash([8, 6]); ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - jw / 2 - 12, ly); ctx.lineTo(cx + jw / 2 + 12, ly); ctx.stroke(); ctx.restore();
          if (g.fini && !g.surplus) { ctx.fillStyle = "#c8402b"; ctx.beginPath(); ctx.roundRect(cx - jw / 2 - 4, jy - 16, jw + 8, 20, 8); ctx.fill(); }
        },
      });
    },
  },
];

const def = defAtelier({
  id: "miel-pei", titre: "Miel péi", accroche: "De l'opercule au pot : prépare le miel comme un apiculteur de La Réunion.",
  regles: ["Passe le couteau pour enlever la cire, puis tourne la manivelle.", "Touche les bulles de cire, puis remplis le pot jusqu'au trait.", "Chaque étape bien faite donne plus de points."],
  modes: {
    trankil: ["Suis les étapes du miel, une par une.", "Une main te montre le geste si tu hésites.", "Aucun temps limité : prends ton temps."],
    probleme: ["Suis les étapes du miel, une par une.", "Plus tu es précis, plus tu gagnes de points.", "Prépare deux pots pour gagner trois étoiles."],
  },
  etapes: ETAPES, tours: 2, produit: (t) => ({ emoji: "🍯", nom: t % 2 ? "Le miel de baies roses" : "Le miel de letchi" }),
  ciel: ["#bfe6ff", "#f3f8d8"], sol: ["#9ccf6a", "#5c9a45"],
  decor: (ctx, L, H) => { montagnes(ctx, L, H * 0.44, H * 0.2, "#7fb57a", 3, 0, 5); montagnes(ctx, L, H * 0.46, H * 0.14, "#5f9a5c", 8, 20, 6); },
  carnet: "Carnet du miel", symbole: "🍯",
  faits: [
    { titre: "Les abeilles ferment les alvéoles", texte: "Quand le miel est prêt, les abeilles ferment chaque alvéole avec une fine couche de cire, l'opercule." },
    { titre: "L'extracteur", texte: "L'extracteur est une centrifugeuse : il fait sortir le miel des rayons en tournant, sans les casser." },
    { titre: "Le maturateur", texte: "Le miel repose quelques jours dans le maturateur. Les petits morceaux de cire remontent à la surface et on les retire." },
    { titre: "Le miel aime l'humidité", texte: "Le miel absorbe l'humidité de l'air. On le met en pot sans tarder et on ferme bien le couvercle." },
    { titre: "Les miels de La Réunion", texte: "À La Réunion, les abeilles donnent des miels très différents selon les fleurs, comme le miel de letchi ou le miel de baies roses." },
  ],
  defis: [{ txt: "Prépare 2 pots de miel", cle: "pots", cible: 2 }, { txt: "Gagne 900 points", cle: "total", cible: 900 }, { txt: "Atteins 85 de soin", cle: "soin", cible: 85 }],
});
export default def;
