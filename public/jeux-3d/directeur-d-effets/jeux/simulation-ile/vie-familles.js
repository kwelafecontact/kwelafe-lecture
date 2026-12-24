/* Les familles de la carte vue de haut (« Toute la vie »), calcul pur : qui a des petits, en quels mois, combien, et où ils se tiennent par rapport au parent. Se teste sous Node, sans image.
 * N'entrent ici que les espèces dont une source dit que le petit suit un parent. Les autres petits sont au nid (déjà montrés par « Voir les nids ») ou vivent seuls dès la naissance (lézards, agame, endormi, tortues) : on ne les montre pas en famille.
 * Repères : la part des parents qui ont des petits, les distances, la croissance, et les mois marqués « repère ». Aucun lieu réel : les parents sont ceux de vie-mouvement.js. */
import { doux } from './vie-chasses.js';
export const ORDRE_P = ['papangue', 'poule-d-eau', 'tangue', 'chat', 'dauphin-long-bec', 'grand-dauphin', 'baleine-a-bosse'];          // vie-petits.webp : une colonne par petit, quatre images du geste puis le repos
/* mois : du premier au dernier ; n : combien de petits [au moins, au plus] ; sur, dont : un parent sur « sur » en a, le « dont »-ième ; k : taille de l'image face au parent, au début puis à la fin de la saison ; style : comment ils suivent */
export const FAMILLES = {
  papangue: { mois: [5, 11], n: [1, 2], sur: 3, dont: 0, k: [.82, .92], style: 'vol', le: 'Le papangue et son jeune', dit: 'Le jeune vole déjà, mais ses parents le nourrissent encore : ils lâchent la proie, il la rattrape en l\'air.', src: ['Clouet 1978, repris dans un article sur ses proies (core.ac.uk 268143761) : nourris au moins deux mois après le nid, au sol ou en vol', 'SEOR, fiches des oiseaux de La Réunion'], p: 'calcul', pourquoi: 'mois calculés depuis la ponte, la couvaison et le nid' },
  'poule-d-eau': { mois: [11, 5], n: [3, 5], sur: 2, dont: 0, k: [.42, .72], style: 'grappe', le: 'La poule d\'eau et ses petits', dit: 'Ils nagent presque aussitôt nés et restent tout près d\'elle pendant six à dix semaines.', src: ['Animal Diversity Web, Gallinula chloropus (même espèce, hors de La Réunion)'], p: 'calcul', pourquoi: 'mois calculés depuis la ponte (SEOR)' },
  tangue: { mois: [1, 3], n: [5, 7], sur: 2, dont: 0, k: [.42, .66], style: 'file', le: 'La mère tangue et ses petits', dit: 'Rayés de clair, ils la suivent en file en frottant leurs piquants, pour ne pas se perdre.', src: ['Handbook of the Mammals of the World, vol. 8 (2018)', 'Animal Diversity Web : naissances en décembre et janvier à Madagascar'], p: 'repère', pourquoi: 'mois de Madagascar, non trouvés pour La Réunion ; une portée en compte souvent une quinzaine, on en montre moins' },
  chat: { mois: [1, 12], n: [2, 3], sur: 4, dont: 1, k: [.5, .6], style: 'file', le: 'La chatte haret et ses chatons', dit: 'Elle leur apprend à chasser. Stériliser son chat, c\'est éviter des chatons perdus dans la forêt.', src: ['Animal Diversity Web, Felis catus (même espèce, hors de La Réunion)'], p: 'repère', pourquoi: 'saison non dite par les sources lues' },
  'dauphin-long-bec': { mois: [1, 12], n: [1, 1], sur: 5, dont: 1, k: [.62, .62], style: 'flanc', le: 'Le dauphin long bec et son petit', dit: 'Le petit nage contre sa mère. Le jour, le groupe se repose près de la côte : on le laisse tranquille.', src: ['Fiche du Bestiaire de La Réunion', 'Globice, habitat du dauphin long bec : repos et reproduction devant Saint-Gilles'], p: 'repère', pourquoi: 'saison des naissances non trouvée pour La Réunion' },
  'grand-dauphin': { mois: [1, 12], n: [1, 1], sur: 6, dont: 1, k: [.66, .66], style: 'flanc', le: 'Le grand dauphin et son petit', dit: 'Une femelle n\'a qu\'un petit tous les quatre à six ans. Il en naît à toute saison.', src: ['IRD, Atlas des mammifères marins (horizon.documentation.ird.fr 010071797) : aucune période bien marquée à La Réunion'], p: 'source' },
  'baleine-a-bosse': { mois: [7, 9], n: [1, 1], sur: 2, dont: 0, k: [.46, .56], style: 'flanc', le: 'La baleine et son baleineau', dit: 'Il est né dans l\'année et tète encore. En mer, on ne passe jamais entre une mère et son petit.', src: ['Plan directeur de conservation de la baleine à bosse à La Réunion 2018-2023', 'DEAL et Globice, suivi des mères avec baleineau, juillet à septembre 2025'], p: 'source' }
};
export const saisonF = (id, mois) => { const m = FAMILLES[id] && FAMILLES[id].mois; return !!m && (m[0] <= m[1] ? mois >= m[0] && mois <= m[1] : mois >= m[0] || mois <= m[1]); };
/* où en est la saison, de 0 à 1 : les petits grandissent un peu */
export function avance(id, jour) { const m = FAMILLES[id].mois; if (m[1] - m[0] === 11) return .5; const l = ((m[1] - m[0] + 12) % 12 + 1) * 30.42, d = ((jour - (m[0] - 1) * 30.42) % 365 + 365) % 365; return Math.min(1, d / l); }
/* combien de petits avec ce parent aujourd'hui ; toujours la même réponse pour le même parent. Rend 0 hors saison. */
export function portee(o, mois) { const F = FAMILLES[o.id]; if (!F || o.k % F.sur !== F.dont || !saisonF(o.id, mois)) return 0; return F.n[0] + Math.floor((o.ph / 6.2832 * 7 % 1) * (F.n[1] - F.n[0] + 1)); }
export const taille = (id, jour) => { const k = FAMILLES[id].k; return k[0] + (k[1] - k[0]) * avance(id, jour); };
/* le jeune papangue reçoit sa proie : un passage toutes les douze secondes. Rend null hors du passage, sinon l'avancement de 0 à 1 */
export const passage = (t, ph) => { const u = ((t + ph * 3) % 12) / 3.4; return u < 1 ? u : null; };
/* place des petits autour du parent, en largeurs de l'image du parent : x vers l'avant de sa marche, y vers le haut de l'écran. proie : où est la proie lâchée (papangue). k : taille du petit */
export function places(o, n, t, k, avecProie) {
  const s = FAMILLES[o.id].style, l = []; let proie = null;
  for (let i = 0; i < n; i++) {
    const e = Math.sin(t * 1.3 + o.ph + i * 2.4), g = Math.cos(t * .9 + i * 1.7 + o.ph);
    if (s === 'file') l.push({ x: -.5 - k * .1 - i * k * .62 + .03 * e, y: .05 * Math.sin(t * 2 - i * .9), f: 1 });
    else if (s === 'grappe') { const a = i * 2.39996 + 2.2; l.push({ x: -.3 + Math.cos(a) * (.42 + .05 * e) , y: -.12 + Math.sin(a) * (.32 + .04 * g), f: 1 }); }
    else if (s === 'flanc') l.push({ x: -.16 + .08 * g, y: -.30 + .05 * e, f: 1 });
    else { /* vol : derrière et plus bas ; au passage de la proie, le premier vient dessous */
      const u = avecProie && !i ? passage(t, o.ph) : null, loin = { x: -.95 - i * .75 + .14 * e, y: (i ? .55 : -.42) + .12 * g }, d = u === null ? 0 : doux(u / .45) * (1 - doux((u - .78) / .22)); l.push({ x: loin.x + (.02 - loin.x) * d, y: loin.y + (-.78 - loin.y) * d, f: 1 });
      if (u !== null && u > .3 && u < .74) { const c = (u - .3) / .32; proie = { x: .04, y: c < 1 ? -.18 - .5 * c * c : -.70, tenue: c >= 1 }; }
    }
  }
  return { l, proie };
}
