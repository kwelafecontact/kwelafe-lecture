/* « Ton banc » : des petits chromis verts que l'on aide (perdu, caché, pris dans un sachet) et qui nagent ensuite avec le joueur, d'une mission à l'autre et d'une vie à l'autre.
   Leur nage vient de KwFX Lagon (L.vie.accompagner). Personne n'est mangé : un petit effrayé peut s'égarer, on le retrouve à la rencontre suivante. */
import { AMIS, POUVOIRS, AIDES } from './donnees.js';
export const ESPECE = 'chromis-viridis', PLEIN = AMIS.length;
const OR = 2.39996, borne = (x, a, b) => Math.max(a, Math.min(b, x));
export function creerBanc(o) {
  const { E, L, lire, ecrire, mpos, toit, oeil } = o, V = L.vie, esp = V.especes.find(e => e.f.id === ESPECE), S = Object.assign({ n: 0, bancs: 0, egare: false, tour: 0 }, lire('kw:grandir:banc', null)), amis = [];
  S.n = borne(S.n | 0, 0, PLEIN); let ronde = 0, dans = 0, serre = 0;
  const garder = () => ecrire('kw:grandir:banc', { n: S.n, bancs: S.bancs, egare: S.egare, tour: S.tour }), idx = k => esp.debut + k;
  /* le petit numéro k : toujours le même poisson, toujours le même nom */
  function prendre(k) { const i = idx(k); if (!(i in taille)) taille[i] = V.longueur[i]; V.longueur[i] = taille[i] * 0.74; return { k, i, ph: k * 1.7, cap: V.cap[i], q: { x: 0, y: 0, z: 0, v: 0.1, cap: null, fond: 0 } }; }
  const taille = {};
  function liberer(a) { V.accompagner(a.i, null); V.longueur[a.i] = taille[a.i]; }
  function poser(a, x, y, z) { V.x[a.i] = x; V.y[a.i] = y; V.z[a.i] = z; V.cache[a.i] = 0; V.etat[a.i] = 0; V.peur[a.i] = 0; }
  /* la place de chacun : à côté et un peu devant, jamais entre l'œil et le joueur */
  function place(a, n, dt) {
    const m = mpos(), i = E.moi, l = V.longueur[i], t = E.t, j = E.jeu, calme = V.vitesse[i] < l * 0.6; let x, y, z, cap, serrer = 1;
    const e = Math.atan2(Math.sin(V.cap[i] - a.cap), Math.cos(V.cap[i] - a.cap)); a.cap += e * (1 - Math.exp(-dt * (4.5 - 0.22 * a.k))); cap = a.cap;  /* le virage passe de l'un à l'autre, comme une vague */
    /* la ronde : une couronne dressée autour du joueur, tournée vers l'œil pour que l'on voie tout le monde */
    if (ronde > 0) { const u = t * 0.95 + a.k / n * Math.PI * 2, w = oeil(), g = Math.atan2(m[0] - w.x, m[2] - w.z), s = Math.sin(g), c = Math.cos(g), r = Math.cos(u) * (0.2 + l * 0.8); x = m[0] + c * r + s * 0.05; z = m[2] - s * r + c * 0.05; y = m[1] + 0.02 + Math.sin(u) * (0.1 + l * 0.45); cap = g + (Math.sin(u) > 0 ? -1 : 1) * Math.PI / 2; }
    else {
      const loge = j && j.cible && (j.k === 'abri' || j.k === 'nuit') && Math.hypot(j.cible[0] - m[0], j.cible[2] - m[2]) < 4.5, guide = a.k === 0 && n >= 3 && j && j.k === 'manger' && j.cible && Math.hypot(j.cible[0] - m[0], j.cible[2] - m[2]) < 2.4;
      const u = a.k * OR + 0.7 + (calme ? t * 0.22 : 0), r = (0.085 + 0.036 * Math.sqrt(a.k + 1) + l * 0.55) * (serre > 0 ? 0.6 : 1), av = (((a.k + 1) * 0.618) % 1 - 0.2) * (0.24 + l);
      if (loge || guide) { const c = j.cible, w = guide ? t * 2.2 : a.k * OR + 0.12 * Math.sin(t * 0.8 + a.ph), d = guide ? 0.09 : 0.07 + 0.03 * Math.sqrt(a.k); x = c[0] + Math.sin(w) * d; z = c[2] + Math.cos(w) * d; y = c[1] + (guide ? 0.02 : -0.03 + 0.05 * ((a.k * 0.618) % 1)); cap = guide ? w + Math.PI / 2 : cap; }
      else { const c = Math.cos(cap), s = Math.sin(cap), cote = Math.cos(u) * r; x = m[0] + c * cote + s * av; z = m[2] - s * cote + c * av; y = m[1] + Math.sin(u) * r * 0.55 + 0.012 * Math.sin(t * 1.3 + a.ph); }
    }
    /* l'œil doit toujours voir le joueur */
    const w = oeil(), X = m[0] - w.x, Y = m[1] - w.y, Z = m[2] - w.z, q = X * X + Y * Y + Z * Z || 1, h = ((x - w.x) * X + (y - w.y) * Y + (z - w.z) * Z) / q; if (h > -0.3 && h < 1.05) { const px = x - w.x - X * h, py = y - w.y - Y * h, pz = z - w.z - Z * h, d = Math.hypot(px, py, pz) || 1e-3, veut = 0.075 + l * 0.45; if (d < veut) { const k = (veut - d) / d; x += px * k; y += py * k * 0.5; z += pz * k; } }
    a.q.x = x; a.q.z = z; a.q.y = borne(Math.max(y, toit(x, z) + 0.05), -9, E.mer - 0.09); a.q.cap = cap; a.q.fond = ronde > 0 ? 0.95 * 0.24 * Math.abs(Math.sin(E.t * 0.95 + a.k / n * Math.PI * 2)) : V.vitesse[i]; a.q.v = Math.max(1.1, V.vitesse[i] * 1.5); return a.q;
  }
  /* autour du joueur, d'un coup : au début d'une vie, ou quand un petit est resté loin derrière */
  function rejoindre(a, n) { a.cap = V.cap[E.moi]; const p = place(a, n, 1); poser(a, p.x, p.y, p.z); V.cap[a.i] = a.cap; V.accompagner(a.i, a.q); }
  const B = {
    get n() { return S.n; }, get bancs() { return S.bancs; }, get egare() { return S.egare; }, amis, nom: k => AMIS[k],
    /* combien ils sont décide de ce qu'ils savent faire */
    peut: q => amis.length >= POUVOIRS[q].n,
    entourer() { while (amis.length > S.n) liberer(amis.pop()); while (amis.length < S.n) amis.push(prendre(amis.length)); amis.forEach(a => rejoindre(a, amis.length)); },
    maj(dt) { if (!dt || E.moi < 0) return; if (ronde > 0) ronde -= dt; if (serre > 0) serre -= dt; const m = mpos(), n = amis.length; for (const a of amis) { const d = Math.hypot(V.x[a.i] - m[0], V.z[a.i] - m[2]); if (d > 6) { rejoindre(a, n); continue; } V.accompagner(a.i, place(a, n, dt)); } },
    serrer() { serre = 3; },
    /* un petit de plus */
    accueillir(a) { S.n++; S.egare = false; a.cap = V.cap[a.i]; amis.push(a); garder(); if (S.n === PLEIN) ronde = 6; return S.n; },
    /* effrayé, le dernier venu s'égare ; il sera le prochain que l'on retrouve */
    egarer() { if (amis.length < 2 || S.egare) return null; const a = amis.pop(); liberer(a); S.n--; S.egare = true; dans = 0; garder(); return AMIS[a.k]; },
    /* le banc est grand : neuf partent vivre dans le corail, les trois premiers restent */
    partir() { if (S.n < PLEIN) return false; S.bancs++; S.n = 3; ronde = 0; while (amis.length > 3) liberer(amis.pop()); garder(); return true; },
    /* est-ce le moment d'une rencontre avec un petit ? après la toute première mission, puis une fois sur deux ou trois */
    temps() { if (S.n >= PLEIN) return false; if (dans-- > 0) return false; dans = 1 + (Math.random() < 0.35 ? 1 : 0); return true; },
    aide(sorte) { const k = S.n, l = Object.keys(AIDES); if (!sorte) { sorte = S.egare ? 'perdu' : l[S.tour % l.length]; if (!S.egare) { S.tour++; garder(); } } return { sorte, a: prendre(k), nom: AMIS[k], retour: S.egare }; },
    poser, liberer
  };
  return B;
}
