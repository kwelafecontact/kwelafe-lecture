// Jus de canne : de la tige au verre. On enlève les feuilles sèches, on coupe la canne en tronçons, on la passe dans les rouleaux
// de la presse en tournant la manivelle, on remplit le verre jusqu'au trait puis on ajoute les glaçons. La canne contient environ
// 80 % d'eau et 15 % de sucre ; la bagasse, ce qui reste, sert de combustible à l'usine. Aucun achat, aucune punition.
import { defAtelier, Racler, Trancher, Manivelle, Verser, Taper, type Etape } from "../commun/atelier";
import { emoji, montagnes } from "../commun/action-pei";

const VERT = "#6aa83a", JAUNE = "#d9c44a";

const ETAPES: Etape[] = [
  {
    nom: "Effeuiller", icone: "🍃", consigne: "Passe le doigt de bas en haut sur la canne pour enlever les feuilles sèches.",
    savoir: "On retire les feuilles sèches (la paille) et on lave la tige avant de la presser.",
    creer: (z, a) => {
      const cx = z.x + z.w / 2, top = z.y + 20, bot = z.y + z.h - 36, pts: { x: number; y: number }[] = [];
      for (let i = 0; i < 12; i++) { const y = top + 10 + (i / 11) * (bot - top - 20), s = i % 2 ? 1 : -1; pts.push({ x: cx + s * Math.min(40, z.w * 0.12), y }); }
      return new Racler(z, {
        c: a.c, pts, rayon: 30, cible: 0.92, par: 12, sens: { x: 0, y: -1 },
        fond: (ctx) => {
          const g = ctx.createLinearGradient(cx - 14, 0, cx + 14, 0); g.addColorStop(0, "#7a4a8a"); g.addColorStop(0.5, "#a366b3"); g.addColorStop(1, "#6a3f78");
          ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(cx - 14, top, 28, bot - top, 10); ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2; for (let y = top + 24; y < bot - 10; y += 46) { ctx.beginPath(); ctx.moveTo(cx - 14, y); ctx.lineTo(cx + 14, y); ctx.stroke(); }
        },
        item: (ctx, it) => {
          ctx.save(); ctx.translate(it.x, it.y); const s = it.x < cx ? -1 : 1; if (it.mort >= 0) { ctx.globalAlpha = Math.max(0, 1 - it.mort / 0.9); ctx.rotate(it.rot * it.mort); }
          ctx.fillStyle = JAUNE; ctx.strokeStyle = "#8a7a22"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-s * 12, 0); ctx.quadraticCurveTo(s * 30, -22, s * 56, 6); ctx.quadraticCurveTo(s * 30, 12, -s * 12, 0); ctx.fill(); ctx.stroke(); ctx.restore();
        },
        outil: (ctx, x, y) => { ctx.fillStyle = "#fff"; emoji(ctx, "☝️", x + 4, y + 20, 36); },
        son: (_it, n) => { a.c.sons.herbe(); if (n % 6 === 0) a.c.sons.cling(n / 6); },
        rate: () => a.dire("Dans l'autre sens : de bas en haut.", 2.5),
      });
    },
  },
  {
    nom: "Couper", icone: "🔪", consigne: "Coupe la canne en tronçons : passe le doigt en travers de chaque trait.",
    savoir: "On coupe la canne en morceaux courts pour qu'ils passent facilement entre les rouleaux de la presse.",
    creer: (z, a) => {
      const y = z.y + z.h * 0.5, x0 = z.x + 30, x1 = z.x + z.w - 30, lg = [];
      for (let i = 1; i <= 3; i++) { const x = x0 + (x1 - x0) * (i / 4); lg.push({ x0: x, y0: y - 46, x1: x, y1: y + 46, larg: 26, mode: "croise" as const }); }
      return new Trancher(z, {
        c: a.c, lignes: lg,
        fond: (ctx, t) => {
          const xs = [x0, ...t.lignes.map((l) => l.x0), x1]; const dec = (i: number) => (i > 0 && t.lignes[i - 1].fait >= 0 ? Math.min(12, t.lignes[i - 1].fait * 40) : 0);
          for (let i = 0; i < xs.length - 1; i++) {
            const ax = xs[i] + (i > 0 ? dec(i) * 0.5 : 0), bx = xs[i + 1] - (i < xs.length - 2 && t.lignes[i].fait >= 0 ? Math.min(12, t.lignes[i].fait * 40) * 0.5 : 0);
            const g = ctx.createLinearGradient(0, y - 16, 0, y + 16); g.addColorStop(0, "#a366b3"); g.addColorStop(1, "#6a3f78");
            ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(ax, y - 16, bx - ax, 32, 8); ctx.fill();
          }
          ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3; for (const l of t.lignes) if (l.fait < 0) { ctx.beginPath(); ctx.moveTo(l.x0, l.y0); ctx.lineTo(l.x1, l.y1); ctx.stroke(); } ctx.restore();
        },
        coupe: () => { a.c.sons.coupe(); },
        outil: (ctx, x, y) => { ctx.fillStyle = "#fff"; emoji(ctx, "🔪", x + 4, y - 18, 34); },
      });
    },
  },
  {
    nom: "Presser", icone: "⚙️", consigne: "Tourne la manivelle : les rouleaux écrasent la canne et le jus coule.",
    savoir: "Entre les rouleaux, la canne est écrasée : on obtient le jus, composé d'environ 80 % d'eau et 15 % de sucre.",
    creer: (z, a) => {
      const cx = z.x + z.w * 0.42, cy = z.y + z.h * 0.42, R = Math.min(z.w * 0.2, z.h * 0.2);
      return new Manivelle(z, {
        c: a.c, centre: { x: cx, y: cy }, tours: 6, ideal: 1.2,
        pas: (n) => { a.c.sons.presse(); if (n % 6 === 0) a.c.sons.eau(); },
        fond: (ctx, g) => {
          const t = g.t;
          ctx.fillStyle = "#5a6a74"; ctx.beginPath(); ctx.roundRect(cx - R * 2.2, cy - R * 1.9, R * 4.4, R * 3.8, 14); ctx.fill();
          for (const s of [-1, 1]) { const m = ctx.createRadialGradient(cx + s * R * 0.9 - 6, cy - 6, 4, cx + s * R * 0.9, cy, R); m.addColorStop(0, "#e7edf1"); m.addColorStop(1, "#7f8c96"); ctx.fillStyle = m; ctx.beginPath(); ctx.arc(cx + s * R * 0.92, cy, R, 0, 7); ctx.fill(); ctx.strokeStyle = "#566069"; ctx.lineWidth = 3; ctx.stroke();
            ctx.save(); ctx.translate(cx + s * R * 0.92, cy); ctx.rotate(g.angle * s); ctx.strokeStyle = "#566069"; for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(R * 0.55, 0); ctx.lineTo(R * 0.95, 0); ctx.stroke(); } ctx.restore(); }
          const px = cx - R * 2.6 + ((g.tours * 40) % 36); ctx.fillStyle = "#a366b3"; ctx.beginPath(); ctx.roundRect(cx - R * 2.9, cy - 12, Math.max(10, px - (cx - R * 2.9) + R * 2), 24, 8); ctx.fill();
          const hx = cx + R * 0.92 + Math.cos(g.angle) * R * 1.35, hy = cy + Math.sin(g.angle) * R * 1.35; ctx.strokeStyle = "#5c4630"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(cx + R * 0.92, cy); ctx.lineTo(hx, hy); ctx.stroke();
          ctx.fillStyle = "#c8402b"; ctx.beginPath(); ctx.arc(hx, hy, 14, 0, 7); ctx.fill();
          if (g.vit > 0.25) { ctx.fillStyle = "rgba(190,230,110,0.95)"; for (let i = 0; i < 6; i++) { const u = (t * 2 + i * 0.3) % 1; ctx.beginPath(); ctx.arc(cx + (i - 2.5) * 6, cy + R * 1.3 + u * 40, 3.5, 0, 7); ctx.fill(); } }
          const vy = cy + R * 2.0, vw = 60, vh = Math.max(40, z.y + z.h - vy - 28); ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.beginPath(); ctx.roundRect(cx - vw / 2, vy, vw, vh, 10); ctx.fill();
          const hn = vh * g.prog; ctx.fillStyle = "#cfe97a"; ctx.beginPath(); ctx.roundRect(cx - vw / 2 + 4, vy + vh - hn - 4, vw - 8, Math.max(2, hn), 6); ctx.fill(); ctx.strokeStyle = "rgba(60,80,30,0.6)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(cx - vw / 2, vy, vw, vh, 10); ctx.stroke();
        },
      });
    },
  },
  {
    nom: "Servir", icone: "🥤", consigne: "Tiens le doigt appuyé pour verser le jus. Lâche quand il arrive au trait.",
    savoir: "On sert le jus bien frais, tout de suite, car il brunit vite au contact de l'air. Un trait de citron vert le garde plus vif.",
    creer: (z, a) => {
      const cx = z.x + z.w / 2, gw = Math.min(z.w * 0.36, 130), gh = Math.min(z.h * 0.6, 190), gy = z.y + z.h - gh - 30;
      return new Verser(z, {
        c: a.c, cible: 0.82, tol: 0.08, debit: 0.22, aide: { x: cx, y: z.y + 40 }, verse: () => a.c.sons.eau(),
        fond: (ctx, g) => {
          ctx.fillStyle = "#cfd6db"; ctx.beginPath(); ctx.roundRect(cx - 38, z.y + 14, 76, 40, 12); ctx.fill(); ctx.fillStyle = "#98a4ad"; ctx.beginPath(); ctx.roundRect(cx - 12, z.y + 48, 24, 20, 6); ctx.fill();
          const top = gy + gh * (1 - g.niveau); if (g.tenu) { ctx.strokeStyle = "#cfe97a"; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(cx, z.y + 66); ctx.lineTo(cx, Math.min(top, gy + gh)); ctx.stroke(); }
          ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.beginPath(); ctx.moveTo(cx - gw / 2, gy); ctx.lineTo(cx + gw / 2, gy); ctx.lineTo(cx + gw * 0.38, gy + gh); ctx.lineTo(cx - gw * 0.38, gy + gh); ctx.closePath(); ctx.fill();
          if (g.niveau > 0) { const k = (v: number) => gw * (0.5 - 0.12 * (1 - v)); const fy = (top - gy) / gh; ctx.fillStyle = "#cfe97a"; ctx.beginPath(); ctx.moveTo(cx - k(fy) , top); ctx.lineTo(cx + k(fy), top); ctx.lineTo(cx + gw * 0.38 - 3, gy + gh - 3); ctx.lineTo(cx - gw * 0.38 + 3, gy + gh - 3); ctx.closePath(); ctx.fill(); }
          ctx.strokeStyle = "rgba(60,80,30,0.7)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - gw / 2, gy); ctx.lineTo(cx - gw * 0.38, gy + gh); ctx.lineTo(cx + gw * 0.38, gy + gh); ctx.lineTo(cx + gw / 2, gy); ctx.stroke();
          const ly = gy + gh * (1 - g.cible); ctx.save(); ctx.setLineDash([8, 6]); ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - gw / 2 - 14, ly); ctx.lineTo(cx + gw / 2 + 14, ly); ctx.stroke(); ctx.restore();
        },
      });
    },
  },
  {
    nom: "Glaçons", icone: "🧊", consigne: "Touche les glaçons et les rondelles de citron vert qui tombent dans le verre.",
    savoir: "Les glaçons gardent le jus frais. Le citron vert apporte une pointe d'acidité qui équilibre la douceur du sucre.",
    creer: (z, a) => {
      const cx = z.x + z.w / 2, gw = Math.min(z.w * 0.5, 180);
      return new Taper(z, {
        c: a.c, total: 6, cadence: 0.7, vie: 4.2, r: 30,
        creer: (i) => ({ x: cx - gw * 0.4 + Math.random() * gw * 0.8, y: z.y + 24, k: i % 3 === 2 ? 1 : 0, vy: (z.h - 100) / 3.6 }),
        fond: (ctx) => { ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.moveTo(cx - gw / 2, z.y + z.h * 0.55); ctx.lineTo(cx + gw / 2, z.y + z.h * 0.55); ctx.lineTo(cx + gw * 0.38, z.y + z.h - 24); ctx.lineTo(cx - gw * 0.38, z.y + z.h - 24); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#cfe97a"; ctx.globalAlpha = 0.8; ctx.fillRect(cx - gw * 0.46, z.y + z.h * 0.63, gw * 0.92, z.h * 0.3); ctx.globalAlpha = 1; },
        cible: (ctx, c, t) => { const s = c.pris >= 0 ? 1 + c.pris * 2.5 : 1; ctx.save(); ctx.globalAlpha = c.pris >= 0 ? Math.max(0, 1 - c.pris / 0.4) : 1; ctx.translate(c.x, c.y); ctx.rotate(Math.sin(t * 3 + c.x) * 0.2); ctx.scale(s, s); ctx.fillStyle = "#fff"; emoji(ctx, c.k === 1 ? "🍋‍🟩" : "🧊", 0, 0, 40); ctx.restore(); },
        ok: (_c, n) => { a.c.sons.cling(n); },
      });
    },
  },
];

const def = defAtelier({
  id: "jus-de-canne", titre: "Jus de canne", accroche: "Épluche, coupe et presse la canne pour le jus frais.",
  regles: ["Enlève les feuilles, coupe la canne, puis tourne la manivelle de la presse.", "Remplis le verre jusqu'au trait, puis ajoute les glaçons.", "Chaque étape soignée donne plus de points."],
  modes: {
    trankil: ["Suis les étapes du jus de canne, une par une.", "Une main te montre le geste si tu hésites.", "Aucun temps limité."],
    probleme: ["Suis les étapes du jus de canne, une par une.", "Plus tu es précis, plus tu gagnes de points.", "Prépare deux verres pour trois étoiles."],
  },
  etapes: ETAPES, tours: 2, produit: (t) => ({ emoji: "🥤", nom: t % 2 ? "Un jus de canne bien frais" : "Un jus de canne au citron vert" }),
  ciel: ["#bfe6ff", "#eef8d4"], sol: [VERT, "#4d8a2e"],
  decor: (ctx, L, H) => { montagnes(ctx, L, H * 0.44, H * 0.2, "#86bf72", 4, 0, 5); montagnes(ctx, L, H * 0.46, H * 0.13, "#62a050", 9, 30, 6); },
  carnet: "Carnet du jus de canne", symbole: "🥤",
  faits: [
    { titre: "La paille de canne", texte: "Avant de presser la canne, on retire les feuilles sèches, la paille, et on lave la tige." },
    { titre: "Les rouleaux de la presse", texte: "La canne passe entre des rouleaux qui l'écrasent : le jus coule, la fibre reste." },
    { titre: "Eau et sucre", texte: "Le jus de canne contient environ 80 % d'eau et 15 % de sucre." },
    { titre: "La bagasse", texte: "Ce qui reste après le pressage s'appelle la bagasse. À La Réunion, les usines la brûlent pour produire de l'électricité." },
    { titre: "Servi bien frais", texte: "Le jus brunit vite au contact de l'air. On le sert frais, avec des glaçons et parfois un peu de citron vert." },
  ],
  defis: [{ txt: "Prépare 2 verres", cle: "pots", cible: 2 }, { txt: "Gagne 1 000 points", cle: "total", cible: 1000 }, { txt: "Atteins 85 de soin", cle: "soin", cible: 85 }],
});
export default def;
