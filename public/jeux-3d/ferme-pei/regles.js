/* Fèrm Péi : 10 améliorations de gameplay proposées par iakwfx.
 * Elles ajoutent des petites récompenses et des choix, jamais de pénalité, de pression ni d'achat. */

export const GAMEPLAY = [
  '1 Série de récoltes : plusieurs récoltes rapprochées rapportent des pièces en plus',
  '2 Fraîcheur : récolter peu après la maturité rapporte une pièce de plus',
  '3 Sol reposé : changer de culture sur une parcelle donne de l’expérience',
  '4 Récolte généreuse : de temps en temps, un produit de plus dans le panier',
  '5 Semis facile : toucher une parcelle vide sans graine ressème la dernière culture',
  '6 Coup de pouce : toutes les 25 récoltes, les cultures avancent d’un quart',
  '7 Pourboire : un villageois content laisse parfois quelques pièces',
  '8 Visite du voisin : un cadeau de produits arrive de temps en temps',
  '9 Défi du moment : un petit objectif de récolte, sans pénalité',
  '10 Panier varié : trois cultures différentes récoltées en une minute donnent un bonus',
];

export function creerRegles(A) {
  const g = {}, doc = document, $ = id => doc.getElementById(id), S = () => A.S();
  let serie = 0, derniere = 0, vus = [], pretDepuis = {}, livrees = -1, tOui = 0;
  const nom = id => (A.ITEMS[id] && A.ITEMS[id].nom) || id;
  const plein = n => !A.place(n);

  g.init = s => {                                                                  /* appelé au début de chaque partie */
    s.rot = s.rot || {}; const n = A.now();
    s.voisin = s.voisin && s.voisin > n - 1e9 ? s.voisin : n + A.rnd(300, 420) * 1000;
    s.dmProchain = s.dmProchain || n + 90000; serie = 0; vus = []; pretDepuis = {}; livrees = s.stats.livrees;
  };

  g.avant = (i, balayage) => {
    const s = S(), p = s.parcelles[i]; if (!p) return null;
    const sn = { c: p.c, vide: !p.c && !p.zerbaz, pret: !!(p.c && A.prog(p) >= 1), prev: s.rot && s.rot[i], temp: false };
    if (sn.vide && !balayage && !A.graine() && sn.prev && A.CULTURES[sn.prev] && A.CULTURES[sn.prev].niv <= s.niv) { A.setGraine(sn.prev); sn.temp = true; }   /* 5 */
    return sn;
  };

  g.apres = (i, r, sn, balayage) => {
    if (!sn) return r; const s = S(), p = s.parcelles[i], pos = A.parcPos(i), t = performance.now();
    if (sn.temp) A.setGraine(null);
    if (r === 1 && p.c) {                                                          /* un semis vient d'avoir lieu */
      if (sn.prev && sn.prev !== p.c) { A.gagnerXP(2); A.flotte(pos.x, pos.y - 56, 'Sol reposé +2', '#cfe8a8'); }       /* 3 */
      s.rot[i] = p.c; if (sn.temp) A.toast('Même culture que la dernière fois : ' + nom(p.c) + '.', 1600);
    }
    if (r === 2 && sn.c) {
      const id = sn.c;
      serie = t - derniere < 5000 ? serie + 1 : 1; derniere = t;                   /* 1 */
      if (serie >= 3) { const b = Math.min(6, serie - 1); A.gagnerPieces(b); A.flotte(pos.x, pos.y - 56, 'Série x' + serie + ' +' + b, '#ffe27a'); }
      const depuis = pretDepuis[i]; if (depuis && t - depuis < 20000) { A.gagnerPieces(1); A.flotte(pos.x + 18, pos.y - 44, 'Frais +1', '#bfe9ff'); }   /* 2 */
      delete pretDepuis[i];
      if (Math.random() < 1 / 12 && !plein(1)) { A.ajouter(id, 1); A.flotte(pos.x - 18, pos.y - 44, 'Généreuse +1', '#ffd0a0'); }               /* 4 */
      vus.push([id, t]); vus = vus.filter(v => t - v[1] < 60000);                  /* 10 */
      if (new Set(vus.map(v => v[0])).size >= 3) { vus = []; A.gagnerPieces(8); A.gagnerXP(3); A.toast('Panier varié : +8 pièces et un peu d’expérience.', 2600); }
      if (s.stats.recoltes % 25 === 0) {                                           /* 6 */
        const n = A.nbParcelles(s.niv); let k = 0;
        for (let q = 0; q < n; q++) { const x = s.parcelles[q]; if (x.c && A.prog(x) < 1) { const reste = (1 - A.prog(x)) * A.CULTURES[x.c].temps * 1000; x.t0 -= reste * 0.25; k++; } }
        if (k) A.toast('Coup de pouce du soleil : tes cultures avancent d’un quart.', 3000);
      }
      const d = s.dm; if (d && !d.fait && id === d.c) { d.n++; if (d.n >= d.but) g.defiReussi(); g.majPuce(); }                                 /* 9 */
    }
    return r;
  };

  /* 7 pourboire, 8 visite, 9 défi : tour d'horloge */
  const puce = doc.createElement('span'); puce.id = 'puceDefi'; puce.className = 'puce'; puce.style.display = 'none'; puce.setAttribute('role', 'status'); $('puces').appendChild(puce);
  g.majPuce = () => { const d = S().dm; if (!d || d.fait) { puce.style.display = 'none'; return; } puce.style.display = ''; puce.textContent = `Défi : ${nom(d.c)} ${d.n}/${d.but}`; };
  g.defiReussi = () => { const s = S(), d = s.dm, gain = 12 + 3 * d.but; d.fait = true; A.gagnerPieces(gain, null); A.gagnerXP(4); A.toast(`Défi réussi, bravo ! +${gain} pièces.`, 3200); s.dmProchain = A.now() + A.rnd(150, 240) * 1000; A.FX('etoiles', { x: innerWidth / 2, y: innerHeight * 0.35, intensite: 0.6 }); g.majPuce(); };
  g.tour = () => {
    const s = S(), n = A.now(), nb = A.nbParcelles(s.niv);
    for (let i = 0; i < nb; i++) { const p = s.parcelles[i]; if (p.c && A.prog(p) >= 1) { if (!pretDepuis[i]) pretDepuis[i] = performance.now(); } else delete pretDepuis[i]; }
    if (livrees >= 0 && s.stats.livrees > livrees) { if (Math.random() < 0.35) { const b = 3 + s.niv; A.gagnerPieces(b); A.toast(`Pourboire du villageois : +${b} pièces.`, 2600); } }  /* 7 */
    livrees = s.stats.livrees;
    if (s.voisin && n > s.voisin) {                                                /* 8 */
      s.voisin = n + A.rnd(360, 540) * 1000;
      const ids = Object.keys(A.CULTURES).filter(id => A.CULTURES[id].niv <= s.niv && !A.CULTURES[id].zones && A.ITEMS[id].prix <= 16); const id = A.choix(ids);
      if (id && !plein(2)) { A.ajouter(id, 2); A.toast(`Un voisin passe et te laisse 2 ${nom(id).toLowerCase()}. Mèrsi boukou !`, 3600); }
    }
    if (!s.dm || s.dm.fait) {                                                  /* 9 */
      if (n > (s.dmProchain || 0)) {
        const ids = Object.keys(A.CULTURES).filter(id => A.CULTURES[id].niv <= s.niv && !A.CULTURES[id].zones); const id = A.choix(ids), but = 3 + Math.min(5, Math.floor(s.niv / 5));
        if (id) { s.dm = { c: id, but, n: 0, fait: false }; A.toast(`Défi du moment : récolte ${but} ${nom(id).toLowerCase()}. Sans pression, à ton rythme.`, 4200); g.majPuce(); }
      }
    }
  };
  setInterval(() => { if (A.phase() === 'jeu' && !doc.hidden) { try { g.tour(); } catch (x) {} } }, 1000);
  return g;
}
