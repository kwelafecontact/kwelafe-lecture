/* Les insectes et les chasses de la carte vue de haut (« Toute la vie »), calcul pur : quel insecte vole à cette heure et en cette saison, qui chasse qui, et comment la chasse se passe.
 * Se teste sous Node, sans image. Chaque lien « qui mange qui » est un lien sourcé de KwFX_ECOSYSTEME (ou de la fiche du Bestiaire des insectes quand le chasseur est un insecte).
 * Sources : heures, saisons et milieux des fiches du Bestiaire des insectes ; papangue et sa proie par KwFX_ECOSYSTEME.chasseRase ; chat haret par KwFX_ECOSYSTEME.AFFUT (mesuré en Australie).
 * Repères : nombres, distances, vitesses, altitudes, une chasse sur deux réussie pour tous les autres. Jamais une proie menacée, jamais un animal au lieu secret. Une prise ne se montre pas : la proie disparaît dans quelques feuilles. */
import { hasard } from './vie.js';
import { dehors, FACONS } from './vie-mouvement.js';
const trap = (x, a, b, c, d) => x <= a || x >= d ? 0 : x < b ? (x - a) / (b - a) : x > c ? (d - x) / (d - c) : 1, alt = (a, b, c, d) => q => q.mer ? 0 : trap(q.alt, a, b, c, d), TAU = Math.PI * 2;
export const doux = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); const rampe = (h, a, b) => doux((h - a) / (b - a)), mel = (a, b, t) => a + (b - a) * t;
export const ORDRE_I = ['monarque-africain', 'rhadama', 'papilio-demodocus', 'sphinx-liseron', 'abeille', 'guepe-jaune', 'mouche-fleurs', 'coccinelle', 'bebete-largent', 'hanneton', 'anax-imperator', 'pantale', 'criquet', 'sauterelle', 'grillon', 'petit-insecte', 'petit-poisson', 'brin'];
/* groupe : le vivant de la chaîne dont il suit le milieu ; n : combien ; h : [sortie, dehors, rentre, rentré] en heures ; mois : quand on le voit ; vole : hauteur (km) ; dit : ce qu'il fait */
const JOUR = [6.4, 7.4, 16.8, 17.8], NUIT = [18.6, 19.4, 28.6, 29.4];
export const INSECTES = {
  'monarque-africain': { nom: 'Monarque africain', groupe: 'papillons', hab: alt(-1, 5, 700, 1300), n: 6, h: JOUR, vole: .1, dit: 'Il va de fleur en fleur et transporte le pollen.' },
  rhadama: { nom: 'Rhadama', groupe: 'papillons', hab: alt(-1, 5, 500, 1000), n: 6, h: JOUR, vole: .1, dit: 'Il aime le plein soleil des jardins et des friches.' },
  'papilio-demodocus': { nom: 'Voilier des citronniers', groupe: 'papillons', hab: alt(-1, 5, 800, 1400), n: 6, h: JOUR, vole: .12, dit: 'Il pond sur les citronniers, que sa chenille mange.' },
  'sphinx-liseron': { nom: 'Sphinx du liseron', groupe: 'papillons', hab: alt(-1, 5, 800, 1500), n: 6, h: [18, 18.7, 28.8, 29.5], vole: .1, dit: 'Il boit le nectar des longues fleurs, la nuit.' },
  abeille: { nom: 'Abeille de l\'île', groupe: 'abeilles', hab: alt(-1, 20, 1500, 2200), n: 9, h: JOUR, vole: .06, dit: 'Elle récolte le nectar et le pollen des fleurs.' },
  'guepe-jaune': { nom: 'Guêpe jaune', groupe: 'guepes', hab: alt(-1, 5, 900, 1500), n: 6, h: JOUR, vole: .06, dit: 'Elle chasse des chenilles pour ses larves.' },
  'mouche-fleurs': { nom: 'Mouche des fleurs', groupe: 'mouches', hab: alt(200, 500, 1300, 1800), n: 6, h: JOUR, vole: .05, dit: 'Elle ressemble à une guêpe, mais elle ne pique pas.' },
  coccinelle: { nom: 'Coccinelle à sept points', groupe: 'coleopteres', hab: alt(-1, 5, 1000, 1600), n: 6, h: JOUR, vole: .03, dit: 'Elle mange les pucerons des herbes et des cultures.' },
  'bebete-largent': { nom: 'Bébête l\'argent', groupe: 'coleopteres', hab: alt(-1, 5, 600, 800), n: 6, h: JOUR, mois: [12, 2], vole: .05, dit: 'Elle vient manger les fruits trop mûrs, à la fin des letchis.' },
  hanneton: { nom: 'Hanneton de la canne', groupe: 'coleopteres', hab: alt(-1, 5, 600, 900), n: 9, h: [18, 18.4, 19.2, 20], mois: [10, 12], vole: .06, dit: 'Il ne vole qu\'au crépuscule, d\'octobre à décembre.' },
  'anax-imperator': { nom: 'Anax empereur', groupe: 'libellules', hab: q => q.etang, n: 4, h: JOUR, vole: .06, dit: 'Elle attrape des insectes en vol, au-dessus de l\'eau.' },
  pantale: { nom: 'Pantale globe-trotteuse', groupe: 'libellules', hab: alt(-1, 5, 900, 1600), n: 6, h: JOUR, vole: .1, dit: 'Elle chasse les moustiques et les moucherons.' },
  criquet: { nom: 'Criquet migrateur', groupe: 'sauteurs', hab: q => alt(-1, 5, 400, 900)(q) * (q.x < 0 ? 1 : .3), n: 6, h: JOUR, vole: 0, dit: 'Il mange l\'herbe des terrains secs et nourrit les oiseaux.' },
  sauterelle: { nom: 'Sauterelle à tête en pointe', groupe: 'sauteurs', hab: alt(-1, 5, 900, 1500), n: 6, h: NUIT, vole: 0, dit: 'Elle grignote les épis encore verts, la nuit.' },
  grillon: { nom: 'Grillon', groupe: 'sauteurs', hab: alt(-1, 5, 700, 1300), n: 6, h: NUIT, vole: 0, dit: 'Il chante le soir, au sol, dans l\'herbe sèche.' }
};
export const saison = (id, mois) => { const m = INSECTES[id].mois; return !m || (m[0] <= m[1] ? mois >= m[0] && mois <= m[1] : mois >= m[0] || mois <= m[1]); };
/* de 0 (posé, à l'abri) à 1 (il vole) ; e : son petit retard, de -1 à 1 */
export function sorti(id, h, e) { const [a, b, c, d] = INSECTES[id].h, k = .12 * (e || 0), un = x => Math.min(rampe(x, a + k, b + k), 1 - rampe(x, c + k, d + k)); h = ((h % 24) + 24) % 24; return Math.max(un(h), un(h + 24)); }

/* place de quoi peupler la carte : par petits groupes de trois, dans leur milieu. Mêmes champs et même réponse que peupler() de vie-mouvement.js */
export function peuplerInsectes(V, haut, graine) {
  const G = V.G, q = hasard(graine || 29), liste = [], bon = (id, i) => V.milieu(INSECTES[id].groupe, i) * INSECTES[id].hab(G[i]), terre = (x, z) => haut(x, z) >= .002, tous = [];
  Object.keys(INSECTES).forEach(id => {
    const I = INSECTES[id], poids = []; let s = 0, m = 0; for (let i = 0; i < G.length; i++) m = Math.max(m, bon(id, i)); for (let i = 0; i < G.length; i++) { const v = bon(id, i); s += v < m * .3 ? 0 : v; poids.push(s); } if (!s) return; let chef = null;
    for (let k = 0; k < I.n; k++) {
      const o = { ins: true, id, col: ORDRE_I.indexOf(id), k, I, f: { h: I.vole }, e: q() * 2 - 1, ph: q() * TAU, sens: q() < .5 ? -1 : 1, u: q(), v: 9 + 8 * q() };
      if (k % 3 && chef) { const a = chef.ph + k * 2.4; let r = .9; while (r > .05 && !terre(chef.x + Math.cos(a) * r * 1.4, chef.z + Math.sin(a) * r * 1.4)) r *= .6; Object.assign(o, { i: chef.i, u: chef.u, x: chef.x + Math.cos(a) * r, z: chef.z + Math.sin(a) * r }); }
      else { let ok = false; for (let essai = 0; essai < 80 && !ok; essai++) { const t = q() * s; let a = 0, b = poids.length - 1; while (a < b) { const w = (a + b) >> 1; if (poids[w] < t) a = w + 1; else b = w; } const c = G[a], x = c.x + (q() - .5) * G.pas * .8, z = c.z + (q() - .5) * G.pas * .8; if (!terre(x, z) || tous.some(w => Math.hypot(w[0] - x, w[1] - z) < (essai < 50 ? 4 : 1.5))) continue; Object.assign(o, { i: a, x, z }); ok = true; } if (!ok) continue; tous.push([o.x, o.z]); chef = o; }
      let r = I.vole ? .45 : .12; while (r > .01) { let bord = false; for (let a = 0; a < 10; a++) if (!terre(o.x + Math.cos(a * TAU / 10) * r, o.z + Math.sin(a * TAU / 10) * r)) bord = true; if (!bord) break; r *= .6; } o.r = r; liste.push(o);
    }
  });
  const P = {}; function en(o, t, h, jour, abri) { const I = o.I; P.vu = V.occupe(I.groupe, o.i) > o.u * .75 && saison(o.id, V.moisDe(jour)); const a = sorti(o.id, h, o.e) * (1 - (abri === true ? 1 : abri || 0)), w = o.sens * t * TAU / o.v + o.ph, r = o.r * a; P.x = o.x + (Math.cos(w) * .75 + Math.cos(w * 3 + o.ph) * .25) * r; P.z = o.z + (Math.sin(w) * .75 + Math.sin(w * 2 + 1) * .25) * r; P.h = I.vole * a; P.part = a; P.dort = a < .12; P.cache = false; P.route = false; P.dx = -Math.sin(w) * o.sens; P.dz = Math.cos(w) * o.sens; P.vif = I.vole ? 1 : .5; return P; }
  return { liste, en, bon };
}
export function recitInsectes(h, mois) {
  h = ((h % 24) + 24) % 24; if (h < 5.4) return 'La nuit, les sphinx visitent les fleurs, les grillons chantent.'; if (h < 7.4) return 'Le jour se lève : les insectes du soleil sortent un à un.'; if (h < 17) return 'Au soleil, abeilles et papillons vont de fleur en fleur, les libellules chassent.'; if (h < 18) return 'Le soir vient : les insectes du jour se posent.'; if (h < 20 && mois >= 10) return 'Au crépuscule, les hannetons de la canne volent pendant une heure ou deux.'; return 'La nuit, les sphinx visitent les fleurs, les grillons chantent.';
}

/* ---------------------------------------------------------------- les chasses
 * qui : le chasseur (ORDRE ou ORDRE_I) ; lien : la proie dans la chaîne ; proie : l'image montrée ; style : comment ça se passe ; mer : la scène reste en mer ; fois : combien de fois plus souvent on la propose */
export const CHASSES = [
  { id: 'papangue-rat', qui: 'papangue', lien: 'rat', proie: 'rat', style: 'pique', le: 'Le papangue', la: 'le rat', debut: 'Il tourne au-dessus des herbes. Un rat est sorti en plein jour.', prise: 'Il l\'a pris. Le papangue mange surtout des rats.', sauve: 'Le rat file sous les herbes hautes : raté.', jourProie: true, src: 'plaquette' },
  { id: 'papangue-agame', qui: 'papangue', lien: 'agame', proie: 'agame', style: 'pique', le: 'Le papangue', la: 'l\'agame', debut: 'Il a vu un agame qui se chauffe au soleil.', prise: 'L\'agame était trop loin des buissons.', sauve: 'L\'agame plonge dans un buisson : raté.' },
  { id: 'papangue-criquet', qui: 'papangue', lien: 'sauteurs', proie: 'criquet', style: 'pique', le: 'Le papangue', la: 'le criquet', debut: 'Il vole bas au-dessus de la savane.', prise: 'Il l\'a pris dans l\'herbe.', sauve: 'Le criquet saute plus loin : raté.' },
  { id: 'vierge', qui: 'vierge', lien: 'mouches', proie: 'mouche-fleurs', style: 'vol', le: 'Le zoizo la vierge', la: 'la mouche', debut: 'Il guette sur sa branche.', prise: 'Il l\'a prise au vol et revient à sa branche.', sauve: 'La mouche fait un crochet : raté.' },
  { id: 'oiseau-blanc', qui: 'oiseau-blanc', lien: 'mouches', proie: 'petit-insecte', style: 'vol', le: 'Le zoizo blanc', la: 'le petit insecte', debut: 'Il fouille les feuilles avec sa bande.', prise: 'Il l\'a pris, et la bande repart.', sauve: 'L\'insecte s\'envole : raté.' },
  { id: 'hirondelle', qui: 'hirondelle', lien: 'mouches', proie: 'petit-insecte', style: 'vol', le: 'L\'hirondelle', la: 'le petit insecte', debut: 'Elle vole le bec ouvert.', prise: 'Pris au vol, sans se poser.', sauve: 'L\'insecte passe à côté : raté.' },
  { id: 'salangane', qui: 'salangane', lien: 'mouches', proie: 'petit-insecte', style: 'vol', le: 'La salangane', la: 'le petit insecte', debut: 'Elle file au-dessus des ravines.', prise: 'Pris au vol, et elle continue.', sauve: 'L\'insecte passe à côté : raté.' },
  { id: 'endormi', qui: 'endormi', lien: 'sauteurs', proie: 'criquet', style: 'langue', le: 'L\'endormi', la: 'le criquet', debut: 'Il avance tout doucement, un œil sur le criquet.', prise: 'La langue est partie, le criquet n\'est plus là.', sauve: 'Le criquet a sauté avant : raté.' },
  { id: 'agame', qui: 'agame', lien: 'coleopteres', proie: 'coccinelle', style: 'langue', le: 'L\'agame', la: 'la coccinelle', debut: 'Il s\'approche par à-coups.', prise: 'Il s\'est jeté dessus.', sauve: 'La coccinelle s\'envole : raté.' },
  { id: 'grenouille', qui: 'grenouille', lien: 'coleopteres', proie: 'hanneton', style: 'langue', le: 'La grenouille', la: 'le hanneton', debut: 'Elle attend assise, sans bouger.', prise: 'La langue colle, et c\'est fini.', sauve: 'Le hanneton est reparti : raté.' },
  { id: 'butor', qui: 'butor', lien: 'petits-poissons', proie: 'petit-poisson', style: 'guet', le: 'Le butor', la: 'le poisson', debut: 'Immobile au bord de l\'eau, il attend.', prise: 'Un coup de bec, et il l\'a.', sauve: 'Le poisson a plongé : raté.' },
  { id: 'paille-en-queue', qui: 'paille-en-queue', lien: 'petits-poissons', proie: 'petit-poisson', style: 'plonge', mer: true, le: 'Le paille-en-queue', la: 'le poisson', debut: 'Il a vu un poisson, tout en bas.', prise: 'Il ressort avec son poisson.', sauve: 'Le poisson a plongé plus profond : raté.' },
  { id: 'anax-imperator', qui: 'anax-imperator', fiche: 'Fiche du Bestiaire des insectes', proie: 'petit-insecte', style: 'vol', le: 'L\'anax empereur', la: 'le petit insecte', debut: 'La grande libellule patrouille au-dessus de l\'eau.', prise: 'Elle l\'a attrapé en plein vol.', sauve: 'L\'insecte s\'échappe : raté.' },
  { id: 'chat-rat', qui: 'chat', lien: 'rat', proie: 'rat', style: 'affut', fois: 1, le: 'Le chat haret', la: 'le rat', debut: 'Il approche, ventre à terre.', prise: 'Il a bondi au bon moment.', sauve: 'Le rat file sous les feuilles : raté.' },
  { id: 'chat-souris', qui: 'chat', lien: 'souris', proie: 'souris', style: 'affut', le: 'Le chat haret', la: 'la souris', debut: 'Il approche, ventre à terre.', prise: 'Il a bondi au bon moment.', sauve: 'La souris file sous les feuilles : raté.' },
  { id: 'petit-molosse', qui: 'petit-molosse', lien: 'papillons', proie: 'petit-insecte', style: 'vol', le: 'Le petit molosse', la: 'l\'insecte de nuit', debut: 'Il crie trop aigu pour nous, et l\'écho lui dit où est l\'insecte.', prise: 'Pris dans le noir, au vol.', sauve: 'L\'insecte se laisse tomber : raté.' },
  { id: 'taphien', qui: 'taphien', lien: 'papillons', proie: 'petit-insecte', style: 'vol', le: 'Le taphien', la: 'l\'insecte de nuit', debut: 'Il chasse au-dessus des arbres.', prise: 'Pris dans le noir, au vol.', sauve: 'L\'insecte se laisse tomber : raté.' }
];
const DUREES = { pique: 9, vol: 7, affut: 10, langue: 9, guet: 9, plonge: 9 };
export const duree = C => DUREES[C.style];
/* d'où l'on sait que l'un mange l'autre */
export function preuve(E, C) { if (C.fiche) return C.fiche; if (C.src) return E.SRC[C.src]; const l = E.proies(C.qui).find(x => x.mange === C.lien && !x.oeufs && x.p === 'source'); return l ? l.src : null; }
/* la proie est-elle dehors, ici, maintenant ? i : la case ; V : vie.js */
export function proieLa(V, C, i, h, mois) {
  const p = C.proie; if (/^petit-/.test(p)) return true; if (INSECTES[p]) return saison(p, mois) && sorti(p, h, 0) > .6 && V.milieu(INSECTES[p].groupe, i) * INSECTES[p].hab(V.G[i]) > .1 && V.occupe(INSECTES[p].groupe, i) > .1;
  return (C.jourProie || dehors(p, h, 0) > .6) && V.milieu(p, i) > .1 && V.occupe(p, i) > .1;
}
/* réussie ou ratée. Le papangue : deux temps comparés, l'abri est tiré au sort. Le chat : à découvert ou sous couvert. Les autres : une sur deux. */
export function issue(E, C, q) {
  if (C.qui === 'papangue' && E.PROIES_RASE[C.proie]) { const abri = 1 + 7 * q(), r = E.chasseRase(C.proie, abri); return { reussie: !r.echappe, abri, pourquoi: 'calcul' }; }
  if (C.qui === 'chat') { const couvert = q() < .5; return { reussie: q() < (couvert ? E.AFFUT.couvert : E.AFFUT.decouvert), couvert, pourquoi: 'mesure' }; } return { reussie: q() < .5, pourquoi: 'repère' };
}
/* Où en est la chasse. t de 0 à 1. a : le long de la ligne d'attaque (la proie est en 0, le chasseur arrive du côté positif), b : sur le côté, h : hauteur, tout en « longueurs de scène ».
 * cv et pv : le chasseur et la proie se voient (0 à 1) ; dort : le geste s'arrête ; remous : un rond dans l'eau ; feuilles : ce qui retombe après une prise (0 à 1). */
export const INSTANT = { pique: .66, vol: .6, affut: .68, langue: .66, guet: .68, plonge: .56 };
export function derouler(style, t, ok) {
  const T = INSTANT[style], S = { ca: 0, cb: 0, ch: 0, pa: 0, pb: 0, ph: 0, cv: 1, pv: 1, dort: false, remous: 0, feuilles: 0, phase: 'debut' }, ap = doux((t - T) / (1 - T)), fuite = ok ? 0 : doux((t - T + .12) / .24); t = Math.max(0, Math.min(1, t));
  if (style === 'pique') { const w = t / .4 * TAU * .75, tour = 1 - doux((t - .34) / .1), d = doux((t - .4) / (T - .4)), x0 = .55 * Math.cos(w), y0 = .4 * Math.sin(w), ch = [mel(.62, 0, d), mel(-.28, 0, d)]; S.ca = mel(ch[0], x0, tour); S.cb = mel(ch[1], y0, tour); S.ch = mel(mel(.55, .02, d), .55, tour); S.pa = -.62 * fuite; S.pb = .2 * fuite; if (t > T) { S.ca = -.75 * ap; S.cb = .35 * ap; S.ch = .02 + .6 * ap; } if (!ok) S.pv = 1 - doux((t - T - .1) / .08); }
  if (style === 'vol') { const d = doux((t - .3) / (T - .3)), w = t * TAU * 1.5, z = 1 - doux((t - T + .06) / .06) * (ok ? 1 : 0); S.pa = .16 * Math.cos(w) * z; S.pb = .16 * Math.sin(w * 1.3) * z; S.ph = .22 + .05 * Math.sin(w * 2) * z; S.ca = mel(.8, 0, d); S.cb = mel(.12, 0, d); S.ch = mel(.12, .22, d) + .12 * Math.sin(Math.PI * d); if (t > T) { S.ca = ok ? .8 * ap : -.7 * ap; S.cb = ok ? .12 * ap + .25 * Math.sin(Math.PI * ap) : .2 * ap; S.ch = mel(.22, ok ? .12 : .35, ap); } if (!ok) { S.pa -= .1 * fuite; S.pb += .5 * fuite; S.ph += .15 * fuite; } }
  if (style === 'affut') { const d = doux(t / .48), b = doux((t - .6) / (T - .6)); S.ca = mel(mel(.95, .36, d), 0, b); S.ch = .1 * Math.sin(Math.PI * b); S.dort = t > .48 && t < .58; S.pa = -.95 * fuite; S.pb = .22 * fuite; if (t > T) { S.ca = ok ? .3 * ap : -.18 * ap; S.cb = ok ? -.35 * ap : 0; S.ch = 0; } if (!ok) S.pv = 1 - doux((t - T - .12) / .1); }
  if (style === 'langue') { const p = t / .54, pas = Math.min(1, (Math.floor(p * 4) + doux((p * 4) % 1 * 1.6)) / 4), b = doux((t - .6) / (T - .6)); S.ca = mel(.62, .27, pas) - .1 * b; S.dort = t > .54 && t < .6; if (t > T) S.ca = .17 + .1 * ap; S.pa = -.6 * fuite; S.pb = .3 * fuite; S.ph = .25 * Math.sin(Math.PI * Math.min(1, fuite)) * (ok ? 0 : 1); }
  if (style === 'guet') { const d = doux(t / .62), b = doux((t - .62) / (T - .62)); S.ca = .3 - .2 * b; if (t > T) S.ca = .1 + .2 * ap; S.dort = t < .6; S.pa = mel(-.7, 0, d) - .8 * fuite; S.pb = .12 * Math.sin(d * 9) * (1 - d) + .1 * fuite; if (!ok) S.pv = 1 - doux((t - T) / .14); S.remous = t > T ? 1 - ap : 0; }
  if (style === 'plonge') { const w = t / .4 * TAU * .7, tour = 1 - doux((t - .3) / .1), d = Math.pow(Math.max(0, Math.min(1, (t - .42) / (T - .42))), 2); S.ca = mel(0, .4 * Math.cos(w), tour); S.cb = mel(0, .32 * Math.sin(w), tour); S.ch = mel(.75, 0, d); S.pa = -.55 * fuite; S.pb = .15 * Math.sin(t * 12) * (1 - doux((t - .4) / .1)); if (!ok) S.pv = 1 - doux((t - T) / .12); const s = doux((t - .7) / .3); if (t > T) { S.ca = .55 * s; S.ch = .55 * s; } S.cv = 1 - doux((t - T) / .02) * (1 - doux((t - .69) / .03)); S.remous = t > T ? Math.max(0, 1 - (t - T) / .3) : 0; if (ok && t > T) { S.pa = S.ca + .11 * s; S.pb = S.cb; S.ph = Math.max(0, S.ch - .06 * s); S.pv = S.cv; } }
  if (ok && style !== 'plonge') { S.pv = 1 - doux((t - T) / .03); S.feuilles = t > T ? Math.max(0, 1 - (t - T) / .28) : 0; } S.phase = t < T - .16 ? 'debut' : t < T + .06 ? 'attaque' : 'fin'; return S;
}
/* une scène qui tient : autour du point (x, z), dans quel sens et de quelle longueur (km) pour que tout reste à terre, ou en mer. Rend null si rien ne va. */
export function placer(C, x, z, L, haut, q) {
  const pts = []; for (const ok of [true, false]) for (let t = 0; t <= 1.001; t += .1) { const s = derouler(C.style, t, ok); pts.push([s.ca, s.cb], [s.pa, s.pb]); } const a0 = (q ? q() : 0) * TAU, bon = (a, l) => pts.every(p => { const X = x + (p[0] * Math.cos(a) - p[1] * Math.sin(a)) * l, Z = z + (p[0] * Math.sin(a) + p[1] * Math.cos(a)) * l; return (haut(X, Z) < .002) === !!C.mer; });
  /* de préférence de gauche à droite de l'écran (le nord est en haut) : on voit mieux l'un et l'autre */
  const sens = a0 < Math.PI ? 0 : Math.PI; for (let l = L; l > L * .45; l *= .8) for (const e of [0, .2, -.2, .4, -.4]) for (const a of [sens + e, sens + Math.PI + e]) if (bon(a, l)) return { a, L: l };
  for (let l = L; l > L * .22; l *= .8) for (let k = 0; k < 16; k++) { const a = a0 + k * TAU / 16; if (bon(a, l)) return { a, L: l }; } return null;
}
/* qui peut chasser en ce moment : [{ C, o }], o étant le chasseur. ani et ins : ce que rendent peupler() et peuplerInsectes() */
export function possibles(E, V, ani, ins, t, h, jour, abri) {
  if (abri) return []; const mois = V.moisDe(jour), l = []; CHASSES.forEach(C => { const P = INSECTES[C.qui] ? ins : ani; if (!P || !preuve(E, C)) return; P.liste.forEach(o => { if (o.id !== C.qui) return; const s = P.en(o, t, h, jour, abri); if (!s.vu || s.dort || s.part < .8 || !proieLa(V, C, o.i, h, mois)) return; l.push({ C, o }); }); }); return l;
}
