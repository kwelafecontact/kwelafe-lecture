/* Les habitants décident des meubles : chacun achète surtout entre 20 et 45 ans, et garde des pièces de famille. */
export const AN = 2026;
export const CATALOGUE = [ // de, a : années où l'on s'équipe volontiers ainsi (repères à valider) ; famille : meuble qui se transmet
  { role: 'siege', id: 'fauteuil-creole', de: 1700, a: 1985, famille: 1 }, { role: 'siege', id: 'canape', de: 1978, a: 2040 },
  { role: 'chaise', id: 'chaise-gol', de: 1700, a: 1978, famille: 1 }, { role: 'chaise', id: 'chaise', de: 1955, a: 2040 },
  { role: 'lit', id: 'lit-creole', de: 1700, a: 1978, famille: 1 }, { role: 'lit', id: 'lit', de: 1960, a: 2040 },
  { role: 'rangement', id: 'armoire-natte', de: 1700, a: 1982, famille: 1 }, { role: 'rangement', id: 'etagere-livres', de: 1975, a: 2040 },
  { role: 'table-salon', id: 'gueridon', de: 1700, a: 1985, famille: 1 }, { role: 'table-salon', id: 'table-basse', de: 1975, a: 2040 },
  { role: 'cuisson', id: 'potager', de: 1700, a: 1984 }, { role: 'cuisson', id: 'cuisiniere', de: 1978, a: 2040 },
  { role: 'poste', id: 'radio', de: 1940, a: 1988 }, { role: 'poste', id: 'tele', de: 1972, a: 2040 } ];
const commun = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));
export function choisir(age) { const n = AN - age, r = { heritages: [] }; for (const o of CATALOGUE) { const sien = commun(n + 20, n + 45, o.de, o.a), parents = o.famille ? .6 * commun(n - 10, n + 15, o.de, o.a) : 0, vieux = o.famille ? .3 * commun(n - 38, n - 13, o.de, o.a) : 0, s = sien + parents + vieux * .5; (r.scores = r.scores || {})[o.id] = +s.toFixed(1); if (!r[o.role] || s > r[o.role].s) r[o.role] = { id: o.id, s }; if (o.famille && !sien && parents + vieux > 4) r.heritages.push(o.id); } for (const k in r) if (r[k].id) r[k] = r[k].id; return r; }
export const FOYERS = { gramoun: { nom: 'Gramoun, 82 ans', ages: [82] }, famille: { nom: 'Famille, 46, 44, 12 et 8 ans', ages: [46, 44, 12, 8] }, jeune: { nom: 'Jeune, 24 ans', ages: [24] } };

/* Les places ont été réglées sur la case à lambrequins (10 x 7,5 m) ; repere() les porte sur le plan de n'importe quelle kaz, sans étirer les meubles ni les plantes. */
const REF = { sx: 2.35, X: 4.86, W: 5, ar: -3.61, mi: -.6, av: 3.61, D: 3.75, F: 6.15, H: 3.4, fh: .8 };
const suite = (v, a, b) => { for (let i = 1; i < a.length; i++) if (v <= a[i]) return a[i] === a[i - 1] ? b[i] : b[i - 1] + (v - a[i - 1]) / (a[i] - a[i - 1]) * (b[i] - b[i - 1]); return b[b.length - 1] + v - a[a.length - 1]; };
export function repere(P) { const s = P.pieces.find(p => p.n === 'salon') || P.pieces[0], six = P.pieces.some(p => p.n === 'salle') && Math.abs(s.x0 + s.x1) < .1, X = P.W / 2 - P.e, sx = six ? s.x1 : X * .48, Z = P.D / 2 - P.e, mi = six ? s.z0 : -.166 * Z;
  const x = v => Math.sign(v) * suite(Math.abs(v), [0, REF.sx, REF.X, REF.W], [0, sx, X, P.W / 2]), z = v => v < REF.ar ? v - REF.ar - Z : suite(v, [REF.ar, REF.mi, REF.av, REF.D, REF.F], [-Z, mi, Z, P.D / 2, P.D / 2 + P.vd]), y = v => v < .5 ? v : v - REF.fh <= 1 ? P.fh + v - REF.fh : P.fh + 1 + (v - REF.fh - 1) * (P.H - 1) / (REF.H - 1);
  return { x, y, z, six, varangue: P.vd > 1, salon: s }; }

export function amenager(foyer) { const f = FOYERS[foyer], age = Math.max(...f.ages), c = choisir(age), vieux = age > 65; let nCh = 0; const heritage = c.heritages.includes('fauteuil-creole');
  return function (p, A, h) { const { copie, lampe, labo, pose, poser, plan } = h, n = p.n, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, y = A.y; let m, t;
    const hw = (p.x1 - p.x0) / 2, s = n === 'salon', bas = plan.H < 2.8 ? plan.H - 2.8 : 0, /* un meuble près d'un mur garde sa distance au mur */ px = x => !s ? x : Math.abs(x) > 1.2 ? cx + Math.sign(x) * (hw - (2.35 - Math.abs(x))) : cx + x * hw / 2.35, pz = z => !s ? z : z > 1.5 ? p.z1 - (3.61 - z) : p.z0 + (z + .6) * Math.min(1, (p.z1 - p.z0) / 4.21);
    const la = (nom, x, z, ry, o) => A.libreAu(nom, px(x), pz(z), ry || 0, o), photo = (i, x, hh, z, ry) => { const u = px(x), w = Math.abs(z - p.z0) < .1 ? z : pz(z), cote = Math.abs(ry || 0) > 1 ? 'g' : 'ar', mur = cote === 'g' ? [p.x0, -(plan.W / 2 - plan.e)] : [p.z0, -(plan.D / 2 - plan.e)]; if (Math.abs(mur[0] - mur[1]) < .05 && plan.ouvertures.some(q => q.f === cote && q.l === p.l && Math.abs((cote === 'g' ? q.z - w : q.x - u)) < q.w / 2 + .25)) return; if (plan.cloisons.some(c => c.l === p.l && c.porte != null && c.axe === (cote === 'g' ? 'x' : 'z') && Math.abs(c.p - mur[0]) < .05 && Math.abs(c.porte - (cote === 'g' ? w : u)) < .65)) return; return poser(copie('photo' + i), u, y + hh + bas, w, ry); };
    if (n === 'salon') { const mur = p.z0 + .07;
      if (c.siege === 'fauteuil-creole') {
        m = la('armoire-natte', -1.68, -.27, 0); if (m) { m.userData.plateau = 1.315; A.dessus(m, copie('napperon'), 0, .02); A.dessus(m, copie('radio'), -.22, 0); pose(A, m, 'pot:begonia', .3, 0, .9); }
        la('fauteuil-creole', -.55, -.12, .18); la('fauteuil-creole', 1.78, 2.05, -Math.PI / 2 + .2); la('bascule', -1.72, 2.35, Math.PI / 2 - .3); la('tapis', .1, 1.35, 0, { tapis: true });
        t = la('gueridon', .05, 1.4, 0); if (t) { t.userData.plateau = .752; A.dessus(t, copie('napperon'), 0, 0); A.dessus(t, copie('vase-fleurs'), 0, 0); }
        m = la('console', 1.95, .02, -Math.PI / 2); if (m) { A.dessus(m, copie('napperon'), 0, 0); const l = A.dessus(m, copie('lampe'), -.33, 0); lampe(n, l, .26, 1.4, 3.5); A.dessus(m, copie('photo2'), .3, .02).position.y += .0; }
        la('ventilateur', -2.02, 3.25, 2.5); photo(1, -1.95, 1.75, mur); photo(2, -1.5, 1.82, mur); photo(1, -.62, 1.62, mur); if (!plan.ouvertures.some(q => q.f === 'ar' && Math.abs(p.z0 + plan.D / 2 - plan.e) < .05 && Math.abs(q.x - px(-1.05)) < q.w / 2 + .2)) poser(copie('horloge'), px(-1.05), y + 1.86 + bas, mur - .02, 0);
      } else { const n3 = f.ages.length > 2; la('tapis', -1.05, 2.5, Math.PI / 2, { tapis: true });
        la(n3 ? 'canape3' : 'canape2', -1.88, n3 ? 2.5 : 2.6, Math.PI / 2); t = la('table-basse', -1.12, 2.5, Math.PI / 2); if (t) { t.userData.plateau = .402; if (vieux || n3) A.dessus(t, copie('vase-fleurs'), .2, 0); else A.dessus(t, copie('ordinateur'), .05, .02); }
        m = la('meuble-tele', 2.1, 2.5, -Math.PI / 2); if (m) { m.userData.plateau = .455; A.dessus(m, copie('tele'), 0, 0); }
        if (heritage || n3) la('fauteuil-creole', -1.55, -.15, .3); la('etagere-livres', .1, -.4, 0); la('ventilateur', -2.05, .1, .6);
        if (n3) { photo(3, -2.33, 1.72, 2.1, Math.PI / 2); photo(4, -2.33, 1.75, 2.6, Math.PI / 2); photo(1, -2.33, 1.62, 3.05, Math.PI / 2); } else { poser(copie('kayamb'), p.x0 + .02, y + 1.72 + bas, pz(2.6), Math.PI / 2); photo(4, -1.0, 1.68, p.z0 + .07); } }
      return true; }
    if (n === 'salle') { t = la('table', cx, cz, 0); if (t) { t.userData.plateau = .797; if (vieux) { A.dessus(t, copie('napperon'), 0, 0); A.dessus(t, copie('vase-fleurs'), 0, 0); } else pose(A, t, 'pot:begonia', 0, 0, .9); }
      const ch = c.chaise; for (const [dx, dz, r] of [[-.36, .74, Math.PI], [.36, .74, Math.PI], [-.36, -.74, 0], [.36, -.74, 0]]) la(ch, cx + dx, cz + dz, r); m = A.contre('buffet', ['g', 'd', 'ar'], { haut: true }); if (vieux) A.contre('coffre', ['g', 'd']); return true; }
    if (n === 'chambre' || n === 'chambre2') { nCh++; const parents = nCh === 1;
      if (parents) { m = A.contre(c.lit, ['g', 'd', 'ar'], { fixe: true }); A.contre(c.lit === 'lit-creole' ? 'armoire-natte' : 'armoire', ['ar', 'd', 'g', 'av'], { haut: c.lit !== 'lit-creole' }); A.contre(c.chaise, ['av', 'd', 'g']); A.libreAu('natte', cx + .5, cz + .2, 0, { tapis: true }); if (vieux) A.contre('coffre', ['av', 'd', 'ar']); }
      else if (n === 'chambre2') { A.contre('lit1', ['ar', 'g'], { fixe: true }); if (f.ages.length > 3) A.contre('lit1', ['g', 'd', 'av']); A.contre(vieux ? 'coffre' : 'etagere-livres', ['d', 'av', 'g'], { haut: !vieux }); }
      else { A.contre('lit1', ['d', 'g'], { fixe: true }); m = A.contre('console', ['ar', 'g', 'd', 'av']); if (m && !vieux) A.dessus(m, copie('ordinateur'), .1, .02); A.contre(c.chaise, ['g', 'd', 'av']); A.libreAu('natte', cx, cz, 0, { tapis: true }); }
      return true; }
    if (n === 'cuisine') { m = A.contre(c.cuisson, ['ar', 'd'], { dos: .02, fixe: false }); if (m && c.cuisson === 'potager') { m.userData.plateau = .88; pose(A, m, 'marmite', -.45, 0); lampe(n + '-feu', m, .95, 1.2, 2.8, 0xff7a2a, true); } if (m && c.cuisson === 'cuisiniere') { m.userData.plateau = .93; pose(A, m, 'marmite', -.14, -.1, .9); }
      A.contre('refrigerateur', ['g', 'ar', 'd'], { haut: true }); if (vieux) for (const i of ['pilon-bois', 'moulin-mayi', 'jarre']) { const o = labo(i); if (o) A.contre(i, ['ar', 'g', 'd', 'av'], { objet: o }); } else { const o = labo('pilon-bois', .8); if (o) A.contre('p', ['g', 'av', 'd'], { objet: o }); la('table', cx, cz + .3, Math.PI / 2); } A.mur('etagere', 1.55); return true; }
    return false; }; }

/* Les plantes. Le jardin suit ce que décrivent les sources sur le « devant la porte » réunionnais : allée centrale dallée, deux côtés en miroir,
   fouillis très organisé, bordure de galets, du plus bas au bord de l'allée au plus haut vers la clôture ; pots partout sous la varangue. */
const V = .872, S = .824, OR = 2.39996323;
const PAR = { gramoun: { garni: 1, hors: [], recup: 1 }, famille: { garni: .8, hors: [], recup: .4 }, jeune: { garni: .5, hors: ['rose-edouard', 'begonia'], recup: 0 } };
export function planter(foyer, plan) { const K = repere(plan), L = [], G = PAR[foyer], a = (p, pot, x, y, z, e = 1, r = 0, loin = 0) => { if (!p || !G.hors.includes(p)) L.push({ p, pot, x, y, z, e, r, loin }); };
  let g = { gramoun: 5, famille: 9, jeune: 14 }[foyer]; const h = () => (g = (g * 16807 + 11) % 2147483647) / 2147483647; for (let i = 0; i < 6; i++) h();
  /* la varangue : une rangée serrée derrière la balustrade, une autre contre le mur, des cocos et des fougères suspendus */
  const FAM = { gramoun: ['begonia', 'anthurium', 'geranium-rosat', 'sanseviere', 'rose-edouard', 'begonia', 'hortensia', 'anthurium'], famille: ['anthurium', 'begonia', 'bougainvillier', 'sanseviere', 'agapanthe', 'hortensia'], jeune: ['sanseviere', 'latanier-rouge', 'anthurium'] }[foyer];
  const EP = { begonia: 1, anthurium: .95, 'geranium-rosat': .45, sanseviere: 1, 'rose-edouard': .42, hortensia: .4, bougainvillier: .24, agapanthe: .75, 'latanier-rouge': .2, 'oiseau-de-paradis': .62 }, POT = { begonia: ['coco-sec', 'pot-fanjan', 'boite-ferblanc'], anthurium: ['pot-fanjan', 'grand-fanjan', 'pot-verni'], 'geranium-rosat': ['boite-ferblanc', 'pot-terre'], sanseviere: ['pot-terre', 'pot-verni'] };
  const pot = p => { const l = (POT[p] || ['pot-terre', 'pot-verni']).filter(q => G.recup || q !== 'boite-ferblanc'); return l[h() * l.length | 0]; };
  let i = 0; for (const c of [-1, 1]) { for (let x = 1.45; x < 4.75; x += .4 / G.garni * (.85 + h() * .4)) { const p = FAM[i++ % FAM.length]; a(p, pot(p), c * x, V, 5.78 - h() * .1, EP[p] * (.9 + h() * .2), h() * 6.3); }
    for (const x of [1.02, 2.72, 4.62]) if (h() < G.garni) { const p = FAM[i++ % FAM.length]; a(p, x === 4.62 ? 'grand-fanjan' : pot(p), c * x, V, x === 4.62 ? 4.15 : 3.98, EP[p], h() * 6.3); } 
    for (const [x, q] of [[1.9, 'coco-suspendu'], [3.05, 'suspension'], [4.2, 'coco-suspendu']]) if (h() < G.garni + .25) a(q === 'suspension' ? 'fougere' : ['begonia', 'anthurium', 'begonia'][i++ % 3], q, c * x, 3.36, 5.45, q === 'suspension' ? .9 : .8, h() * 6.3);
    if (h() < G.garni + .2) a('plaque-orchidee', null, c * 2.72, 2.5, 3.8, 1.1, 0); }
  /* dedans : là où il y a de la lumière */
  if (foyer === 'gramoun') { a('anthurium', 'pot-fanjan', 1.95, S, 3.2, 1, 1); a('begonia', 'coco-sec', -4.1, 1.7 - .06, 3.52, .8, 0); a('begonia', 'coco-sec', 1.45, 1.93, 3.6, .62, 1); }
  if (foyer === 'famille') { a('latanier-rouge', 'cachepot-vacoa', 1.9, S, 1.52, .24, 2); a('anthurium', 'pot-fanjan', -2.05, S, .02, .85, 1); a('begonia', 'coco-sec', 1.45, 1.93, 3.6, .62, 1); }
  if (foyer === 'jeune') { a('latanier-rouge', 'cachepot-vacoa', 1.85, S, 1.5, .27, 2); a('sanseviere', 'pot-fanjan', -2.05, S, .02, 1.05, 1); a('sanseviere', 'coco-sec', 1.45, 1.93, 3.6, .6, 1); }
  /* le jardin de devant */
  for (let z = 7.45; z < 14.2; z += 1.2) a(null, 'dalles', 0, .012, z, 1, 0); for (const c of [-1, 1]) { for (let z = 7.45; z < 14; z += .97) a(null, 'galets', c * .86, .01, z, 1, Math.PI / 2); for (let x = 1.35; x < 5.6; x += .97) a(null, 'galets', c * x, .01, 6.72, 1, 0); }
  const RANGS = [ // distance à l'allée, écart, plantes, taille, étage lointain
    [1.12, .4, ['begonia', 'agapanthe', 'geranium-rosat', 'anthurium', 'begonia', 'agapanthe'], [1.15, .85, .55, 1.05], 0], [1.72, .62, ['hortensia', 'rose-edouard', 'agapanthe', 'hortensia', 'oiseau-de-paradis'], [.5, .55, .95, .55, .7], 0],
    [2.6, .8, ['rose-edouard', 'hortensia', 'oiseau-de-paradis', 'hortensia', 'geranium-rosat'], [.7, .7, .9, .75, .85], 1], [3.6, 1.05, ['hortensia', 'oiseau-de-paradis', 'fanjan', 'rose-edouard', 'hortensia'], [.85, 1.05, 1, .9, .9], 1], [5.0, 1.7, ['bougainvillier', 'oiseau-de-paradis', 'fanjan', 'hortensia'], [.55, 1.1, 1.25, 1], 1]];
  RANGS.forEach(([x, pas, noms, tail, loin], r) => { let n = r; for (let z = 7.3 + (r % 2) * .3; z < 13.9; z += pas / Math.sqrt(G.garni)) { const p = noms[n % noms.length], e = tail[n % tail.length], jx = (h() - .5) * pas * .35, jz = (h() - .5) * pas * .35, an = h() * 6.3; n++; for (const c of [-1, 1]) if (h() < G.garni + .12) poserAuSol(p, c * (x + jx), z + jz, e * (.9 + h() * .2), an + c, loin); } });
  function poserAuSol(p, x, z, e, r, loin) { if (p === 'fanjan') a('fanjan-male', null, x, 0, z, e, r); else a(p, null, x, .0, z, e, r, loin); }
  for (const c of [-1, 1]) for (let x = 1.5; x < 5.4; x += .52 / G.garni) { const p = ['begonia', 'geranium-rosat', 'anthurium', 'agapanthe'][i++ % 4]; a(p, null, c * x, .0, 6.55, { begonia: 1.1, 'geranium-rosat': .5, anthurium: 1.05, agapanthe: .8 }[p], h() * 6.3); }
  /* la kour sur les côtés */
  for (const [p, x, z, e] of [['bananier', 8.4, -2.2, 1.1], ['bananier', 9.3, -.8, .95], ['bananier', 8.9, -3.7, 1.2], ['vacoa', 9.8, 6.4, .95], ['latanier-rouge', -9.2, 5.2, 1], ['bougainvillier', -7.6, 8.0, .75], ['bougainvillier', 7.5, 8.8, .7], ['latanier-rouge', 8.6, 11.8, .9], ['fanjan', -8.3, 10.8, 1.3], ['fanjan', 6.6, 6.7, 1.1]]) poserAuSol(p, x, z, e, x * 3 + z, 1);
  /* portées sur le plan de la kaz : pas de varangue, pas de pots suspendus ; dedans, seulement là où le salon le permet */
  const X = plan.W / 2, sortie = []; for (const p of L) { const dehors = p.y < .5, haut = p.y > .8 && p.z > 3.75, dedans = !dehors && !haut; if (haut && !K.varangue) continue; if (dedans && !K.six) continue; const z = K.z(p.z), x = dehors ? p.x + Math.sign(p.x) * (Math.abs(p.x) > 6 ? Math.max(0, X - 5) : 0) : K.x(p.x); if (haut && Math.abs(x) > X - .15) continue; sortie.push({ ...p, x, y: K.y(p.y), z }); }
  return sortie; }