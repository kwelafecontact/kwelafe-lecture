// Miel péi : la miellerie, étape par étape. On enlève les opercules de cire au couteau, on tourne la manivelle de l'extracteur,
// on écume le maturateur, puis on met le miel en pot en lâchant au bon niveau. Les étapes sont celles des apiculteurs
// (désoperculer, extraire, filtrer et laisser maturer, mettre en pot). Aucun achat, aucune punition : seulement du soin.
import { defAtelier, Racler, Manivelle, Taper, Verser, Glisser, Trancher, type Etape } from "../commun/atelier";
import type { Contexte } from "../commun/moteur2d";
import { emoji, montagnes, type Zone } from "../commun/action-pei";

const OR1 = "#f6b92a", OR2 = "#d98a12", CIRE = "#f8ebbd";

// Vrais bruitages ElevenLabs (aucune voix). Les longs fichiers sont joués par petits extraits ; si un fichier n'est pas encore chargé,
// le petit son de synthèse du moteur prend le relais : le jeu ne reste jamais muet et ne bloque jamais.
const SONS = "/jeux/sons/miel-pei/";
const FICHIERS = { opercule: 6, extracteur: 10, bulle: 0.48, "miel-verse": 15, couvercle: 3, enfumoir: 3, abeilles: 6, cadre: 3 } as const;
type NomSon = keyof typeof FICHIERS;
const TOUS = (Object.keys(FICHIERS) as NomSon[]).map((n) => `${SONS}${n}.mp3`);
function jouer(c: Contexte, nom: NomSon, vol = 0.8, vit = 1, debut = 0, duree: number = FICHIERS[nom]): boolean {
  try { c.sons.prechargerFichiers(TOUS); return c.sons.fichierPartiel(`${SONS}${nom}.mp3`, vol, vit, debut, duree); } catch { return false; }
}
/** Un extrait pris au hasard dans un long bruitage. */
function extrait(c: Contexte, nom: NomSon, duree: number, vol = 0.7, vit = 1): boolean {
  return jouer(c, nom, vol, vit, Math.random() * Math.max(0, FICHIERS[nom] - duree - 0.2) + 0.1, duree);
}

function hex(ctx: CanvasRenderingContext2D, x: number, y: number, R: number) {
  ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } ctx.closePath();
}

export const ETAPES: Etape[] = [
  {
    nom: "Enfumer", icone: "💨", consigne: "Touche les abeilles agitées : la fumée de l'enfumoir les calme.",
    savoir: "La fumée calme les abeilles : elles se mettent à manger du miel et deviennent plus douces.",
    creer: (z, a, tour) => {
      const nb = 6 + Math.min(tour, 2);
      return new Taper(z, {
        c: a.c, total: nb, cadence: 0.7, vie: 6.5, r: 32,
        creer: () => ({ x: z.x + 40 + Math.random() * (z.w - 80), y: z.y + 36 + Math.random() * Math.max(10, z.h * 0.42), k: 0, vy: 0 }),
        fond: (ctx) => {
          const t = performance.now() / 1000, bx = z.x + z.w * 0.4, bw = Math.min(z.w * 0.34, 150), bh = Math.min(z.h * 0.13, 40), by = z.y + z.h - 26;
          // la ruche : trois hausses de bois empilées et un toit
          for (let i = 0; i < 3; i++) { ctx.fillStyle = i % 2 ? "#e9c27a" : "#f1d18d"; ctx.strokeStyle = "#8a5a2a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(bx - bw / 2, by - (i + 1) * bh, bw, bh, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#4a2f16"; ctx.beginPath(); ctx.roundRect(bx - bw * 0.12, by - (i + 1) * bh + bh * 0.62, bw * 0.24, bh * 0.14, 3); ctx.fill(); }
          ctx.fillStyle = "#b9bfc6"; ctx.strokeStyle = "#6b7782"; ctx.beginPath(); ctx.roundRect(bx - bw * 0.58, by - 3 * bh - 10, bw * 1.16, 12, 5); ctx.fill(); ctx.stroke();
          // l'enfumoir à droite, avec sa fumée qui monte
          const sx = Math.min(z.x + z.w - 40, bx + bw * 0.95 + 28);
          ctx.fillStyle = "#8d9aa6"; ctx.strokeStyle = "#566069"; ctx.beginPath(); ctx.roundRect(sx - 14, by - 40, 28, 40, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#6a3a1d"; ctx.beginPath(); ctx.roundRect(sx - 22, by - 18, 12, 30, 5); ctx.fill();
          for (let i = 0; i < 4; i++) { const u = (t * 0.5 + i * 0.25) % 1; ctx.fillStyle = `rgba(210,215,220,${0.35 * (1 - u)})`; ctx.beginPath(); ctx.arc(sx + Math.sin(t * 2 + i) * 6, by - 44 - u * 46, 6 + u * 12, 0, 7); ctx.fill(); }
        },
        cible: (ctx, c, t) => {
          const calme = c.pris >= 0, k = calme ? Math.min(1, c.pris / 0.4) : 0;
          ctx.save(); ctx.translate(c.x + Math.sin(t * 5 + c.x) * 6, c.y + Math.cos(t * 4 + c.y) * 5);
          if (!calme) { ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 9 + c.x); ctx.fillStyle = "#e0503a"; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
          else { ctx.globalAlpha = Math.max(0, 1 - k); ctx.fillStyle = "rgba(205,210,215,0.9)"; ctx.beginPath(); ctx.arc(0, 0, 18 + k * 34, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
          ctx.fillStyle = "#fff"; emoji(ctx, "🐝", 0, 0, 34 + Math.sin(t * 40) * 1.5);
          ctx.restore();
        },
        ok: (_c, n) => { if (!jouer(a.c, "enfumoir", 0.7, 0.95 + Math.random() * 0.15, 0, 1.4)) a.c.sons.plouf(); if (n % 3 === 0) extrait(a.c, "abeilles", 1.2, 0.35); if (n % 4 === 0) a.c.sons.cling(n / 4); },
      });
    },
  },
  {
    nom: "Cadres", icone: "🪵", consigne: "Glisse les cadres bien fermés vers la caisse. Remets les autres dans la ruche.",
    savoir: "Un miel est mûr quand les alvéoles sont fermées par la cire. Trop tôt, il contient trop d'eau et il fermente.",
    creer: (z, a, tour) => {
      const plein = tour % 2 === 0 ? 4 : 3, vide = tour % 2 === 0 ? 2 : 3, n = plein + vide, portrait = z.h > z.w * 0.9;
      const cols = portrait ? 3 : n, rows = portrait ? 2 : 1;
      const fw = Math.max(34, Math.min(58, (z.w - 30) / (cols + 0.4), (z.h * (portrait ? 0.46 : 0.5)) / (rows * 1.2))), fh = fw * 1.15;
      const ordre = [...Array(n).keys()].sort(() => Math.random() - 0.5);   // l'ordre des cadres change à chaque partie
      const objets = ordre.map((v, i) => {
        const c = i % cols, r = Math.floor(i / cols), gap = (z.w - 20) / cols;
        return { x: z.x + 10 + gap * (c + 0.5), y: z.y + 18 + fh / 2 + r * (fh + 12), k: v < plein ? 1 : 0, cible: v < plein ? 1 : 0, r: fw * 0.8 };
      });
      const sh = Math.max(64, z.h * (portrait ? 0.3 : 0.38)), sy = z.y + z.h - sh - 26, sw = (z.w - 30) / 2;
      const slots = [{ z: { x: z.x + 10, y: sy, w: sw, h: sh }, cap: n }, { z: { x: z.x + 20 + sw, y: sy, w: sw, h: sh }, cap: n }];
      const cadre = (ctx: CanvasRenderingContext2D, ob: { x: number; y: number; k: number }, drag: boolean, echelle = 1) => {
        ctx.save(); ctx.translate(ob.x, ob.y); ctx.scale(echelle * (drag ? 1.12 : 1), echelle * (drag ? 1.12 : 1));
        if (drag) { ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; }
        ctx.fillStyle = "#9a6a33"; ctx.strokeStyle = "#5c3a18"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-fw / 2, -fh / 2, fw, fh, 5); ctx.fill(); ctx.stroke(); ctx.shadowColor = "transparent";
        const ix = -fw / 2 + 5, iy = -fh / 2 + 5, iw = fw - 10, ih = fh - 10;
        ctx.fillStyle = k1(ob.k); ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 3); ctx.fill();
        const R = Math.max(4, fw / 9);
        for (let r = 0; r < Math.floor(ih / (R * 1.6)); r++) for (let c = 0; c < Math.floor(iw / (R * 1.8)); c++) {
          const px = ix + R + c * R * 1.8 + (r % 2 ? R * 0.9 : 0), py = iy + R + r * R * 1.55; if (px > ix + iw - R * 0.6) continue;
          ctx.fillStyle = ob.k ? "#fff6d0" : "#ffd36a"; ctx.strokeStyle = ob.k ? "#dcc17a" : "#d98a12"; ctx.lineWidth = 1; hex(ctx, px, py, R * 0.95); ctx.fill(); ctx.stroke();
          if (!ob.k) { ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.arc(px - R * 0.25, py - R * 0.25, R * 0.25, 0, 7); ctx.fill(); }
        }
        ctx.restore();
      };
      const k1 = (k: number) => (k ? "#e8d9a0" : "#f0a830");
      return new Glisser(z, {
        c: a.c, objets, slots,
        fond: () => {},
        objet: (ctx, ob, drag) => cadre(ctx, ob, drag, ob.pose >= 0 ? 0.62 : 1),
        slot: (ctx, sz, i, nb) => {
          ctx.fillStyle = i ? "#b07a3c" : "#e9c27a"; ctx.strokeStyle = "#6b4520"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(sz.x, sz.y, sz.w, sz.h, 12); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "rgba(60,36,12,0.9)"; ctx.font = `800 ${Math.max(11, Math.min(15, sz.w / 9))}px Nunito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "top";
          ctx.fillText(i ? "Caisse de récolte" : "Retour à la ruche", sz.x + sz.w / 2, sz.y + 6); if (nb > 0) { ctx.textBaseline = "alphabetic"; ctx.fillText(`${nb}`, sz.x + sz.w - 14, sz.y + sz.h - 8); }
        },
        pose: (ob, _s, ok) => { if (ok) { if (!jouer(a.c, "cadre", 0.8, 0.95 + Math.random() * 0.1, 0, 1.3)) a.c.sons.plouf(); } else a.c.sons.tic(); },
      });
    },
  },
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
        son: (_it, n) => { if (n % 3 !== 1 || !extrait(a.c, "opercule", 0.4, 0.75, 0.9 + Math.random() * 0.3)) a.c.sons.ecaille(); if (n % 10 === 0) a.c.sons.cling(n / 10); },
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
        pas: (n) => { a.c.sons.tic(); if (n % 6 === 0 && !extrait(a.c, "extracteur", 0.9, 0.6, 0.9 + Math.min(0.4, n / 120))) { if (n % 12 === 0) a.c.sons.miel(0.4); } },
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
        ok: (_c, n) => { if (!jouer(a.c, "bulle", 0.8, 0.9 + Math.random() * 0.3)) a.c.sons.bulle(); if (n % 4 === 0) a.c.sons.cling(n / 4); },
      });
    },
  },
  {
    nom: "Découper", icone: "✂️", consigne: "Coupe le rayon en morceaux : passe le couteau en travers de chaque trait.",
    savoir: "Une partie du miel se vend encore dans son rayon : on le découpe en morceaux réguliers, avec un couteau propre.",
    creer: (z, a) => {
      const bx = z.x + z.w * 0.14, bw = z.w * 0.72, by = z.y + 30, bh = Math.max(70, z.h - 78), R = Math.max(8, Math.min(bw / 18, bh / 8));
      const lignes = [1, 2, 3].map((i) => ({ x0: bx + (bw * i) / 4, y0: by - 12, x1: bx + (bw * i) / 4, y1: by + bh + 12, larg: 26, mode: "croise" as const }));
      lignes.push({ x0: bx - 12, y0: by + bh / 2, x1: bx + bw + 12, y1: by + bh / 2, larg: 26, mode: "croise" as const });
      return new Trancher(z, {
        c: a.c, lignes,
        fond: (ctx, g) => {
          ctx.fillStyle = "#8a5a2a"; ctx.beginPath(); ctx.roundRect(bx - 12, by - 12, bw + 24, bh + 24, 14); ctx.fill();
          const gr = ctx.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, OR1); gr.addColorStop(1, OR2); ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 8); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 8); ctx.clip(); ctx.strokeStyle = "rgba(255,246,200,0.55)"; ctx.lineWidth = 1.4;
          for (let r = 0; r * R * 1.5 < bh + R; r++) for (let c = 0; c * R * 1.75 < bw + R; c++) { hex(ctx, bx + R + c * R * 1.75 + (r % 2 ? R * 0.87 : 0), by + R + r * R * 1.5, R * 0.95); ctx.stroke(); }
          ctx.restore();
          g.lignes.forEach((l) => {
            if (l.fait < 0) { ctx.save(); ctx.setLineDash([8, 6]); ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(l.x0, l.y0); ctx.lineTo(l.x1, l.y1); ctx.stroke(); ctx.restore(); }
            else { ctx.strokeStyle = "#6b4520"; ctx.lineWidth = Math.min(9, 2 + l.fait * 30); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(l.x0, l.y0); ctx.lineTo(l.x1, l.y1); ctx.stroke(); }
          });
        },
        coupe: () => { if (!extrait(a.c, "opercule", 0.5, 0.8, 0.9)) a.c.sons.ecaille(); a.c.sons.cling(2); },
        outil: (ctx, x, y) => { ctx.save(); ctx.fillStyle = "#fff"; emoji(ctx, "🔪", x, y - 20, 38); ctx.restore(); },
      });
    },
  },
  {
    nom: "Mettre en pot", icone: "🍯", consigne: "Tiens le doigt appuyé pour ouvrir le robinet. Lâche quand le miel arrive au trait.",
    savoir: "Le miel absorbe l'humidité de l'air : on le met en pot sans tarder et on ferme bien le couvercle.",
    creer: (z, a) => {
      let n_verse = 0, couvercleJoue = false;
      const cx = z.x + z.w / 2, jw = Math.min(z.w * 0.4, 150), jh = Math.min(z.h * 0.56, 190), jy = z.y + z.h - jh - 34, tapY = z.y + 36;
      return new Verser(z, {
        c: a.c, cible: 0.86, tol: 0.07, debit: 0.2, aide: { x: cx, y: tapY + 20 }, verse: () => { n_verse++; if (n_verse % 2 === 0 && !jouer(a.c, "miel-verse", 0.75, 0.95 + Math.min(0.25, n_verse / 90), 0.4 + ((n_verse * 0.37) % 12), 0.5)) a.c.sons.miel(0.3); },
        fond: (ctx, g) => {
          ctx.fillStyle = "#8f9aa5"; ctx.beginPath(); ctx.roundRect(cx - 42, z.y + 12, 84, 30, 10); ctx.fill(); ctx.fillStyle = "#6b7782"; ctx.beginPath(); ctx.roundRect(cx - 12, tapY + 14, 24, 26, 6); ctx.fill();
          ctx.fillStyle = g.tenu ? "#c8402b" : "#d95a42"; ctx.beginPath(); ctx.arc(cx + 34, z.y + 27, 11, 0, 7); ctx.fill();
          const top = jy + jh * (1 - g.niveau);
          if (g.tenu) { ctx.strokeStyle = OR1; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(cx, tapY + 40); ctx.lineTo(cx + Math.sin(g.t * 9) * 1.5, Math.min(top, jy + jh)); ctx.stroke(); }
          ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.beginPath(); ctx.roundRect(cx - jw / 2, jy, jw, jh, 16); ctx.fill();
          if (g.niveau > 0) { const gr = ctx.createLinearGradient(0, top, 0, jy + jh); gr.addColorStop(0, "#fbd052"); gr.addColorStop(1, OR2); ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(cx - jw / 2 + 5, top, jw - 10, jy + jh - top - 5, 12); ctx.fill(); }
          ctx.strokeStyle = "rgba(90,60,20,0.65)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(cx - jw / 2, jy, jw, jh, 16); ctx.stroke();
          const ly = jy + jh * (1 - g.cible); ctx.save(); ctx.setLineDash([8, 6]); ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - jw / 2 - 12, ly); ctx.lineTo(cx + jw / 2 + 12, ly); ctx.stroke(); ctx.restore();
          if (g.fini && !g.surplus) { ctx.fillStyle = "#c8402b"; ctx.beginPath(); ctx.roundRect(cx - jw / 2 - 4, jy - 16, jw + 8, 20, 8); ctx.fill(); if (!couvercleJoue) { couvercleJoue = true; jouer(a.c, "couvercle", 0.85); } }
        },
      });
    },
  },
  {
    nom: "Étiqueter", icone: "🏷️", consigne: "Glisse chaque pot dans la caisse de son miel : letchi ou baies roses.",
    savoir: "Chaque fleur donne son miel. À La Réunion, on trouve par exemple du miel de letchi et du miel de baies roses.",
    creer: (z, a, tour) => etiqueterTypes(z, a, tour),
  },
];
/** Étiquetage de pots : deux caisses (deux sortes de miel). Réutilisé par le jeu Apiculteur péi avec les miels du moment. */
export type TypeEtiq = { nom: string; coul: string; etiq: string };
export function etiqueterTypes(z: Zone, a: { c: Contexte }, tour: number, types: [TypeEtiq, TypeEtiq] = [{ nom: "Miel de letchi", coul: "#f7d27a", etiq: "Letchi" }, { nom: "Miel de baies roses", coul: "#e3a13a", etiq: "Baies" }]) {
  void tour;
  {
    {
      const n = 6, portrait = z.h > z.w * 0.9, cols = portrait ? 3 : n, rows = portrait ? 2 : 1;
      const jw = Math.max(34, Math.min(52, (z.w - 30) / (cols + 0.4), (z.h * (portrait ? 0.42 : 0.5)) / (rows * 1.3))), jh = jw * 1.2;
      const ordre = Array.from({ length: n }, (_, i) => (i < n / 2 ? 0 : 1)).sort(() => Math.random() - 0.5);
      const objets = ordre.map((k, i) => { const c = i % cols, r = Math.floor(i / cols), gap = (z.w - 20) / cols; return { x: z.x + 10 + gap * (c + 0.5), y: z.y + 18 + jh / 2 + r * (jh + 12), k, cible: k, r: jw * 0.8 }; });
      const sh = Math.max(64, z.h * (portrait ? 0.3 : 0.38)), sy = z.y + z.h - sh - 26, sw = (z.w - 30) / 2;
      const slots = [{ z: { x: z.x + 10, y: sy, w: sw, h: sh }, cap: n }, { z: { x: z.x + 20 + sw, y: sy, w: sw, h: sh }, cap: n }];
      const NOMS = types.map((t) => t.nom), COUL = types.map((t) => t.coul), ETIQ = types.map((t) => t.etiq);
      const pot = (ctx: CanvasRenderingContext2D, ob: { x: number; y: number; k: number }, drag: boolean, ech = 1) => {
        ctx.save(); ctx.translate(ob.x, ob.y); ctx.scale(ech * (drag ? 1.12 : 1), ech * (drag ? 1.12 : 1));
        if (drag) { ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; }
        ctx.fillStyle = "#8f9aa5"; ctx.beginPath(); ctx.roundRect(-jw * 0.36, -jh / 2, jw * 0.72, jh * 0.16, 4); ctx.fill(); ctx.shadowColor = "transparent";
        ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.strokeStyle = "rgba(90,60,20,0.7)"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(-jw / 2, -jh * 0.34, jw, jh * 0.84, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = COUL[ob.k]; ctx.beginPath(); ctx.roundRect(-jw / 2 + 3, -jh * 0.22, jw - 6, jh * 0.68, 7); ctx.fill();
        ctx.fillStyle = "#fffdf2"; ctx.beginPath(); ctx.roundRect(-jw * 0.36, -jh * 0.06, jw * 0.72, jh * 0.3, 4); ctx.fill();
        ctx.fillStyle = "#5a3a14"; ctx.font = `800 ${Math.max(9, jw * 0.2)}px Nunito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(ETIQ[ob.k], 0, jh * 0.09);
        ctx.restore();
      };
      return new Glisser(z, {
        c: a.c, objets, slots, fond: () => {},
        objet: (ctx, ob, drag) => pot(ctx, ob, drag, ob.pose >= 0 ? 0.62 : 1),
        slot: (ctx, sz, i, nb) => {
          ctx.fillStyle = i ? "#c98a4a" : "#e9c27a"; ctx.strokeStyle = "#6b4520"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(sz.x, sz.y, sz.w, sz.h, 12); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "rgba(60,36,12,0.9)"; ctx.font = `800 ${Math.max(11, Math.min(15, sz.w / 9))}px Nunito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "top";
          ctx.fillText(NOMS[i], sz.x + sz.w / 2, sz.y + 6); if (nb > 0) { ctx.textBaseline = "alphabetic"; ctx.fillText(`${nb}`, sz.x + sz.w - 14, sz.y + sz.h - 8); }
        },
        pose: (_ob, _s, ok) => { if (ok) { if (!jouer(a.c, "couvercle", 0.8, 1, 0, 1.2)) a.c.sons.plouf(); } else a.c.sons.tic(); },
      });
    }
  }
}

const def = defAtelier({
  id: "miel-pei", titre: "Miel péi", accroche: "De l'opercule au pot : prépare le miel comme un apiculteur de La Réunion.",
  regles: ["Calme les abeilles avec la fumée, puis range les cadres : les bien fermés vont à la caisse.", "Passe le couteau pour enlever la cire, puis tourne la manivelle.", "Touche les bulles de cire, coupe le rayon, puis remplis le pot jusqu'au trait.", "Classe les pots dans la bonne caisse.", "Chaque étape bien faite donne plus de points, et deux étapes parfaites de suite donnent un bonus."],
  modes: {
    trankil: ["Suis les étapes du miel, une par une.", "Une main te montre le geste si tu hésites.", "Aucun temps limité : prends ton temps."],
    probleme: ["Suis les étapes du miel, une par une.", "Plus tu es précis, plus tu gagnes de points.", "Prépare deux pots pour gagner trois étoiles."],
  },
  etapes: ETAPES, tours: 2, serie: true, produit: (t) => ({ emoji: "🍯", nom: t % 2 ? "Le miel de baies roses" : "Le miel de letchi" }),
  ciel: ["#bfe6ff", "#f3f8d8"], sol: ["#9ccf6a", "#5c9a45"],
  decor: (ctx, L, H) => { montagnes(ctx, L, H * 0.44, H * 0.2, "#7fb57a", 3, 0, 5); montagnes(ctx, L, H * 0.46, H * 0.14, "#5f9a5c", 8, 20, 6); },
  carnet: "Carnet du miel", symbole: "🍯",
  faits: [
    { titre: "La fumée calme les abeilles", texte: "Quelques bouffées de l'enfumoir calment la ruche : les abeilles se mettent à manger du miel et deviennent douces. On les protège, on ne les écrase jamais." },
    { titre: "Un miel mûr", texte: "Le miel est mûr quand presque toutes les alvéoles sont fermées par la cire. Trop tôt, il contient trop d'eau et il fermente." },
    { titre: "Le miel en rayon", texte: "Une partie du miel se vend encore dans son rayon de cire, que l'on découpe en morceaux réguliers avec un couteau propre." },
    { titre: "Chaque fleur son miel", texte: "Selon les fleurs butinées, le miel change de goût et de couleur. À La Réunion, on trouve par exemple du miel de letchi et du miel de baies roses." },
    { titre: "Les abeilles ferment les alvéoles", texte: "Quand le miel est prêt, les abeilles ferment chaque alvéole avec une fine couche de cire, l'opercule." },
    { titre: "L'extracteur", texte: "L'extracteur est une centrifugeuse : il fait sortir le miel des rayons en tournant, sans les casser." },
    { titre: "Le maturateur", texte: "Le miel repose quelques jours dans le maturateur. Les petits morceaux de cire remontent à la surface et on les retire." },
    { titre: "Le miel aime l'humidité", texte: "Le miel absorbe l'humidité de l'air. On le met en pot sans tarder et on ferme bien le couvercle." },
    { titre: "Les miels de La Réunion", texte: "À La Réunion, les abeilles donnent des miels très différents selon les fleurs, comme le miel de letchi ou le miel de baies roses." },
  ],
  defis: [{ txt: "Prépare 2 pots de miel", cle: "pots", cible: 2 }, { txt: "Gagne 900 points", cle: "total", cible: 900 }, { txt: "Atteins 85 de soin", cle: "soin", cible: 85 }],
});
export default def;
