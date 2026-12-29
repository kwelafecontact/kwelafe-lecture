// Les boutiks sinwa de Saint-Denis et de Saint-Benoît (29 déc. 2026, demande de KWélafé) : de vraies boutiks à leur vraie place, ouvertes le jour, fermées la nuit, où l'on entre.
// Modèles du labo (jeux/boutik-labo), rangés par outils/papang-aujourdhui/ranger_boutiks.cjs. Façades d'après des photos libres ; les intérieurs sont supposés, l'écran le dit.
// L'intérieur ne se lit que quand on s'approche. Même façon de marcher et mêmes gestes que la kaz. ?boutiks=0 les retire (les bâtiments de l'IGN reviennent).
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { paquet } from './lib/octets.js';
import { defiltrer } from './lib/defiltrer.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, OUVRE = 6, FERME = 18.5; // mêmes heures que le labo (boutiks.js)
// place du milieu de la façade (EPSG:2975, cadastre de l'IGN), angle de la façade, bords et profondeur du modèle, décalage du modèle le long de la façade.
// boites : ce qui dépasse de la pièce principale [gauche, droite, fond, devant] ; coupe : jusqu'où le bâtiment de l'IGN s'efface ; perron : seuil et marches déjà dans le modèle.
const P_ = (id, nom, rue, x, z, r, a0, a1, prof, haut, porte, plus) => ({ id, nom, rue, titre: nom + ', ' + rue, x, z, r, dx: 0, a0, a1, prof, haut, porte, marche: 1, ...plus });
const LIEUX_VILLE = {
  'saint-denis': [
    P_('hasam', 'La boutik olive', 'rue Michel Ha-Sam', -7.11225, -27.3079, 2.6878, -5.65, 5.7, 8, 6.2, 1.05, { titre: 'Boutik olive, rue Michel Ha-Sam' }),
    P_('domenjod', 'La boutik de Domenjod', 'route de Domenjod', -1.88176, -23.66766, 1.885, -5.85, 5.8, 8, 4.2, -.8, { titre: 'Boutik de Domenjod', dx: 1.95, marche: 0, perron: .75 }),
    P_('labour', 'La petite boutik d’angle', 'rue La Bourdonnais', -7.57243, -27.80897, .2793, -4.75, 4.75, 5.35, 4.4, -1.15),
    P_('basriv', 'La boutik au toit pointu', 'Bas de la Rivière', -8.13452, -27.25726, -1.5359, -4.8, .3, 6.2, 5.6, -2.25, { boites: [[.25, 4.8, -9.6, 0]], coupe: 9.7 }),
    P_('sclot', 'La boutik au losange', 'route de Bois-de-Nèfles', -4.68876, -25.94552, 2.7053, -3.3, 3.3, 9, 4.7, 1.85, { marche: 0, perron: .62, boites: [[-3, 3.35, -26.8, -9]], coupe: 27 }),
    P_('rondpt', 'La boutik du rond-point', 'La Bretagne', -3.19238, -22.93655, 1.4835, -6.5, 6.5, 11.5, 4.2, -2.75),
    P_('routiers', 'La petite boutik aux portes bleues', 'chemin des Routiers', -3.08255, -23.11741, 2.7576, -4.75, 4.75, 6.45, 3.2, -1.6),
    P_('reyd', 'La boutik jaune au balcon fleuri', 'route Jules-Reydellet', -3.24056, -21.49638, -1.1519, -6, 6, 11, 6.6, -3.2, { boites: [[-10.95, -5.95, -7.5, -.3]], doute: 1 })],
  'saint-benoit': [
    P_('petitsp', 'La boutik de Petit Saint-Pierre', 'Sainte-Anne', 23.13909, -3.83496, 1.6057, -6.4, 6.4, 7.45, 3.7, 1),
    P_('annang', 'La boutik du carrefour', 'Sainte-Anne', 22.9672, -4.92836, 2.3562, -9.8, 9.8, 8.6, 4.1, -1.45),
    P_('annern', 'La boutik crème et bordeaux', 'Sainte-Anne', 22.98496, -4.93627, -.8552, -9.4, 9.4, 7.6, 3.2, -2.35, { boites: [[9.35, 18.8, -5.2, 5.6]] }),
    P_('bassinb', 'La boutik de Bassin Bleu', 'chemin Bassin Bleu', 23.60193, -4.30413, 2.3911, -5.75, 5.75, 12, 6.4, 1.8),
    P_('liberia', 'La boutik de Libéria', 'Bras-Panon', 15.56659, -13.51156, 2.6704, -2.4, 2.4, 8, 4.1, .15, { dx: 1.95, boites: [[-6.25, -2.35, -6.4, -.6], [-1.75, 2.35, -15.6, -8]], coupe: 15.7 }),
    P_('sainteanne', 'La vieille boutik aux losanges', 'Sainte-Anne', 22.42735, -5.59769, -.9425, -4.35, 4.35, 6.65, 4.5, 0, { doute: 1, facade: 'rue-anne-losanges' })] };
const LIEUX_FAITS = 'Façade refaite d’après des photos libres et la carte de l’IGN. Elle ouvre à 6 heures et ferme à la nuit. Approche-toi de la porte pour entrer : le dedans est imaginé.';
export const boutiksDe = ville => LIEUX_VILLE[ville] || [];
export const faitBoutik = l => LIEUX_FAITS + (l.doute ? ' Aucune source ne prouve que c’était une boutik sinwa.' : '');
// ni plante, ni mur, ni voiture garée dans une boutik, le long de sa façade ou devant sa porte (lu par ville.js avant de planter)
export function videBoutik(ville) { if (/[?&]boutiks=0/.test(globalThis.location ? location.search : '')) return () => false; const Z = boutiksDe(ville).map(l => ({ x: l.x, z: l.z, C: Math.cos(l.r), S: Math.sin(l.r), B: [[l.a0, l.a1, -l.prof, 0], ...(l.boites || [])].map(([a, b, c, d]) => [a + l.dx - .7, b + l.dx + .7, c - .5, d + 1.3]).concat([[l.porte + l.dx - 1.6, l.porte + l.dx + 1.6, 0, 4.5]]) }));
  return (x, z) => { for (const l of Z) { const u = (x - l.x) * 1000, v = (z - l.z) * 1000; if (u > 45 || u < -45 || v > 45 || v < -45) continue; const a = u * l.C - v * l.S, b = u * l.S + v * l.C; for (const q of l.B) if (a > q[0] && a < q[1] && b > q[2] && b < q[3]) return true; } return false; }; }
// ce qu'on trouve sur les étagères ; toutes ces choses sont supposées ici, d'après ce que les livres et les musées disent des boutiks
const FICHES = {
  boulier: ['Le boulier', 'On compte en glissant les boules avec les doigts. Dans les boutiks, il servait à faire l’addition du client.'],
  carnet: ['Le carnet', 'Le client qui n’avait pas l’argent tout de suite prenait à crédit. Tout était noté dans le carnet, et on payait à la fin du mois.'],
  balance: ['La balance', 'Riz, grains, ail, tout se vendait au poids, même en toute petite quantité.'],
  'sac-riz': ['Le sac de riz', 'Le riz est la base du repas réunionnais. À la boutik, on le puisait dans le sac pour le vendre au kilo.'],
  'sac-grain': ['Les grains', 'À La Réunion, « lo grin », ce sont les légumes secs : zarikot, pwa, lantiy.'],
  'sac-lentille': ['Les lentilles', 'Un grain que l’on sert avec le riz, le cari et le rougail.'],
  marmite: ['La marmite', 'En fonte d’aluminium, elle va sur le feu de bois comme sur le gaz.'],
  casier: ['Le casier de bouteilles', 'Les bouteilles vides se rapportaient à la boutik.'],
  bocal: ['Le bocal de bonbons', 'Posé sur le comptoir, à la hauteur des yeux des enfants.'],
  gato: ['La vitrine à gâteaux', 'Des gâteaux du jour, gardés derrière la vitre.'],
  chapeau: ['Le chapeau de paille', 'Pour travailler au soleil, au champ ou au jardin.'],
  savates: ['Les savates', 'Des savates de caoutchouc, toutes les pointures pendues ensemble.'],
  balai: ['Le balai', 'Pour la kaz et pour la kour.'],
  savon: ['Le savon', 'Un gros savon pour le linge, vendu au morceau.'],
  'bac-petrole': ['Le pétrole', 'Il servait pour la lampe et pour le réchaud, avant l’électricité.'],
  lampe: ['La lampe à pétrole', 'Elle ressert les soirs de cyclone, quand le courant est coupé.'],
  ail: ['L’ail', 'Avec l’oignon et le gingembre, il commence presque tous les caris.'],
  panier: ['Le panier tressé', 'Pour porter les commissions jusqu’à la kaz.'],
  conserve: ['Les conserves', 'Tomate, poisson, lait : empilées jusqu’en haut des étagères.'],
  paquet: ['Les paquets', 'Café, sucre, biscuits, allumettes : un peu de tout, toujours.'],
  frigo: ['Le réfrigérateur', 'Boissons fraîches et glaçons, arrivés avec l’électricité.'],
  cuiseur: ['Le cuiseur à riz', 'Il a pris la place de la marmite dans beaucoup de kaz.'],
  tabouret: ['Le tabouret', 'On vient pour une course, on reste pour causer.'] };
const sorte = n => FICHES[n] ? n : n === 'marmite-petite' ? 'marmite' : FICHES[n.replace(/-\d$/, '')] ? n.replace(/-\d$/, '') : null;
async function lire(url) { const d = await paquet(url), n = d.getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(d.buffer, d.byteOffset + 4, n))), R = {}; for (const k in J) R[k] = new Uint8Array(d.buffer, d.byteOffset + 4 + n + J[k][0], J[k][1]).slice(); return R; }
const texte = u => JSON.parse(new TextDecoder().decode(u));

export function creerBoutiks({ lieux, dans, sc, cam, ville, sol, base, E, info, fiche, jouer, garde, ui }) {
  const I = ville.interne, L = lieux.map(l => { const C = Math.cos(l.r), S = Math.sin(l.r); return { ...l, monde: (a, b) => [l.x + (a * C + b * S) / 1000, l.z + (-a * S + b * C) / 1000], local: (x, z) => { const u = (x - l.x) * 1000, v = (z - l.z) * 1000; return [u * C - v * S, u * S + v * C]; }, C, S }; });
  // ---------- la place : le bâtiment de l'IGN garde tout ce qui est derrière la boutik modelée
  for (const l of L) {
    let hd = 0; for (let b = 1; b >= -7.6; b -= .5) for (let a = l.a0 + l.dx; a <= l.a1 + l.dx; a += .5) { const h = sol(...l.monde(a, b)) * 1000; if (b >= 0 || !l.perron) hd = Math.max(hd, h); else hd = Math.max(hd, h - l.perron + .1); }
    l.Y = (l.perron ? hd : hd - .08) / 1000; l.sol = 0;
    I.BAT.forEach((B, k) => { const X = I.X0 + (k % I.DX) * I.LX, Z = I.Z0 + Math.floor(k / I.DX) * I.LZ; if (Math.hypot(X + I.LX / 2 - l.x, Z + I.LZ / 2 - l.z) > 1.2) return; for (const b of B) { const e = b.a[0]; if (!e || e.length < 6 || b.cache) continue; if (Math.hypot(X + (b.bb[0] + b.bb[2]) / 2000 - l.x, Z + (b.bb[1] + b.bb[3]) / 2000 - l.z) > .06) continue;
      const P = []; for (let i = 0; i < e.length; i += 2) P.push(l.local(X + e[i] / 1000, Z + e[i + 1] / 1000)); const m = l.dx; if (!dansPoly(P, m, -2.5)) continue;
      const Q = [], lim = -(l.coupe || l.prof) + .05; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if (p[1] <= lim) Q.push(p); if ((p[1] <= lim) !== (q[1] <= lim)) { const f = (lim - p[1]) / (q[1] - p[1]); Q.push([p[0] + (q[0] - p[0]) * f, lim]); } }
      l.ign = (l.ign || 0) + 1; if (Q.length < 3) { b.cache = true; b.absent = true; continue; }
      const f = new Float32Array(Q.length * 2); let s = 0; Q.forEach(([a, c], i) => { const [x, z] = l.monde(a, c); f[i * 2] = (x - X) * 1000; f[i * 2 + 1] = (z - Z) * 1000; }); for (let t = 0; t < Q.length; t++) { const u = (t + 1) % Q.length; s += f[t * 2] * f[u * 2 + 1] - f[u * 2] * f[t * 2 + 1]; } b.a[0] = f; b.S = s / 2; delete b.toit; b.bb = boite(f); } });
    // une façade modelée plus tôt au même endroit (facades.js) laisse la place à la boutik entière
    for (const w of I.FAC && I.FAC.murs || []) { const [a, b] = l.local((w.A[0] + w.B[0]) / 2, (w.A[1] + w.B[1]) / 2); if (a > l.a0 + l.dx - .8 && a < l.a1 + l.dx + .8 && b < 1 && b > -l.prof - .5) { w.objet.visible = false; l.remplace = (l.remplace || 0) + 1; } }
    // le volume de la boutik rejoint les bâtiments : on ne la traverse ni à pied, ni en véhicule, ni en papangue
    for (const [g0, g1, f0, f1] of [[l.a0, l.a1, -l.prof, .1], ...(l.boites || [])]) { const e = new Float32Array(8), [cx, cz] = l.monde((g0 + g1) / 2 + l.dx, (f0 + f1) / 2), i = Math.floor((cx - I.X0) / I.LX), j = Math.floor((cz - I.Z0) / I.LZ), k = j * I.DX + i; if (!I.BAT[k]) continue; [[g0, f0], [g1, f0], [g1, f1], [g0, f1]].forEach(([a, b], n) => { const [x, z] = l.monde(a + l.dx, b); e[n * 2] = (x - I.X0 - i * I.LX) * 1000; e[n * 2 + 1] = (z - I.Z0 - j * I.LZ) * 1000; }); const bb = boite(e);
      I.BAT[k].push({ cache: true, h: l.haut, y: l.Y * 1000, re: .3, a: [e], bb, S: 1 }); const n = I.BAT[k].length - 1; for (let u = Math.floor(bb[0] / 30); u <= Math.floor(bb[2] / 30); u++) for (let v = Math.floor(bb[1] / 30); v <= Math.floor(bb[3] / 30); v++) { const c = u * 1000 + v; let q = I.GR[k].get(c); if (!q) I.GR[k].set(c, q = []); q.push(n); } }
    // une façade fermée du labo Monuments péi au même endroit : la boutik qui s'ouvre prend sa place
    if (l.facade && I.MONUM) ville.MONU.forEach((m, k) => { if (m.n !== l.facade) return; const o = I.MONUM[k]; for (const q of [o, o.userData.loin, o.userData.ombre]) if (q && q.parent) q.parent.remove(q); l.remplace = 1; });
    l.G = new T.Group(); l.G.name = 'boutik-' + l.id; l.G.position.set(...((p) => [p[0], l.Y, p[1]])(l.monde(l.dx, 0))); l.G.rotation.y = l.r; l.G.scale.setScalar(.001); sc.add(l.G);
  }
  // ---------- les matières, communes aux deux boutiks : dehors éclairé par la ville, dedans aussi par les ampoules
  const gl = new GLTFLoader(), IM = {}, MD = {}, MI = []; let R = null, stock = null, attente = null, part = 1, H = 11.5, nuit = 0;
  const image = async (u, nom, coul) => { const t = new T.Texture(await createImageBitmap(new Blob([u], { type: 'image/webp' }))); t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; t.anisotropy = 4; if (coul) t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; IM[nom] = t; };
  function matiere(m, dedans) { const k = m.name + (dedans ? '-i' : ''); if (MD[k]) return MD[k]; const f = m.name.toLowerCase(), v = m.name === 'VERRE', n = new T.MeshLambertMaterial({ map: IM[f] || null, normalMap: IM[f + '-n'] || null, color: m.color, vertexColors: !v, side: m.side });
    if (v) { n.transparent = true; n.opacity = .2; n.depthWrite = false; n.color.set(0xcfe0e4); n.side = T.DoubleSide; } n.name = k; if (dedans) { n.userData.base = n.color.clone(); if (!v) { n.emissive = new T.Color(0); n.emissiveMap = n.map; } MI.push(n); if (!v) { n.onBeforeCompile = eclairage; n.customProgramCacheKey = () => 'boutik-dedans'; } } return MD[k] = n; }
  // les ampoules et le jour des portes, calculés dans la matière : aucune lampe de plus dans la scène de la ville
  const U = { bkL: { value: Array.from({ length: 4 }, () => new T.Vector3()) }, bkN: { value: 0 }, bkP: { value: [new T.Vector3(), new T.Vector3()] }, bkA: { value: 0 }, bkJ: { value: 0 } };
  function eclairage(sh) { Object.assign(sh.uniforms, U); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 bkL[4];uniform vec3 bkP[2];uniform int bkN;uniform float bkA;uniform float bkJ;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{vec3 q=-vViewPosition,s=vec3(0.);for(int i=0;i<4;i++){if(i>=bkN)break;vec3 l=((viewMatrix*vec4(bkL[i],1.)).xyz-q)*1000.;float d=dot(l,l);s+=vec3(1.,.74,.44)*bkA*(.22+.78*max(0.,dot(normalize(l),normal)))/(1.+.55*d);}for(int i=0;i<2;i++){vec3 l=((viewMatrix*vec4(bkP[i],1.)).xyz-q)*1000.;float d=dot(l,l);s+=vec3(.93,.97,1.)*bkJ*(.25+.75*max(0.,dot(normalize(l),normal)))/(1.+.16*d);}totalEmissiveRadiance+=diffuseColor.rgb*s;}'); }
  let pres_ = null; function lampes(l) { if (!l || pres_ === l || !l.plan) return; pres_ = l; const P = l.plan, [x0, x1, y0, , z0] = P.boite; l.G.updateWorldMatrix(true, false); U.bkN.value = Math.min(4, P.lampes.length); P.lampes.slice(0, 4).forEach((p, i) => U.bkL.value[i].set(p[0], p[2] - .1, -p[1]).applyMatrix4(l.G.matrixWorld)); U.bkP.value.forEach((v, i) => v.set(x0 + (x1 - x0) * (.25 + .5 * i), z0 + 1.6, -y0 - .3).applyMatrix4(l.G.matrixWorld)); }
  function lumiere() { U.bkA.value = part * (.9 + .9 * nuit); U.bkJ.value = part * (1 - nuit) * .85; for (const m of MI) { if (!m.emissive || m.name === 'VERRE-i') continue; const f = part * .05; m.color.copy(m.userData.base).multiplyScalar(.62); if (m.name === 'LUEUR-i') m.emissive.setRGB(1.4 * part + .02, 1.05 * part + .02, .6 * part + .01); else if (m.map) m.emissive.setRGB(f, f * .78, f * .52); } }
  // ---------- les murs et les volets
  const pret = (async () => { R = await lire(base + 'boutiks.png'); await Promise.all(Object.keys(R).filter(k => /^(bois|sol|enduit|tole|jute)(-n)?$/.test(k)).map(k => image(R[k], k, !k.endsWith('-n'))));
    const plan = texte(R.plan); for (const l of L) { l.plan = plan[l.id]; const g = await gl.parseAsync(defiltrer(R[l.id]).slice().buffer, ''); l.volets = []; l.dehors = g.scene; g.scene.traverse(o => { if (o.isMesh) { let d = false; for (let p = o; p; p = p.parent) if (/dedans/.test(p.name)) d = true; o.material = matiere(o.material, d); o.castShadow = o.material.name !== 'VERRE'; o.receiveShadow = true; relisible(o.geometry); } if (o.userData.ouvre !== undefined) l.volets.push({ o, a: o.userData.ouvre * Math.PI / 180, p: 0 }); else if (o.userData.monte) l.volets.push({ o, a: 0, monte: 1, e: o.scale.y, p: 0 }); }); l.G.add(g.scene);
      socle(l); grille(l, [g.scene]); }
    R = null; heure(H, nuit, true); return true; })();
  // le soubassement rejoint le terrain, plus bas d'un côté ; une marche là où le seuil est trop haut
  function socle(l) { const m = MD.ENDUIT.clone(); m.vertexColors = false; m.color.set(0x9a958a);
    for (const [g0, g1, f0, f1] of [[l.a0, l.a1, -l.prof, 0], ...(l.boites || [])]) { const bas = Math.min(...[g0, (g0 + g1) / 2, g1].flatMap(a => [f1, (f0 + f1) / 2, f0].map(b => sol(...l.monde(a + l.dx, b)) - l.Y))) * 1000 - .3; const s = new T.Mesh(new T.BoxGeometry(g1 - g0 - .06, Math.max(.1, -bas), f1 - f0 - .1), m); s.position.set((g0 + g1) / 2, -Math.max(.1, -bas) / 2 - .005, (f0 + f1) / 2 + .02); s.receiveShadow = true; l.G.add(s); }
    // des marches de 17 cm au plus quand le seuil est au-dessus de la rue
    if (l.marche) { const d = l.Y * 1000 - sol(...l.monde(l.porte + l.dx, .6)) * 1000 + .06, n = Math.min(14, Math.ceil(d / .17)); for (let i = 0; i < n; i++) { const h = d - i * d / n + .3, q = new T.Mesh(new T.BoxGeometry(1.5, h, .3), m); q.position.set(l.porte, d - i * d / n - d + .06 - h / 2 - .02, .17 + i * .3); q.castShadow = q.receiveShadow = true; l.G.add(q); } } }
  // ---------- ce qui arrête le marcheur : lu sur le modèle lui-même, tous les 5 cm, entre 35 cm et 1,70 m du sol de la boutik
  const PAS = .05; function grille(l, objets, inst) { const [x0, x1, y0, y1, z0] = l.plan.boite; if (!l.gr) { l.gx = x0 - .2; l.gz = -y1 - .2; l.nx = Math.ceil((x1 - x0 + .4) / PAS); l.nz = Math.ceil((y1 - y0 + .7) / PAS); l.gr = new Uint8Array(l.nx * l.nz); } const inv = new T.Matrix4(), M = new T.Matrix4(), A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3(); l.G.updateWorldMatrix(true, true); inv.copy(l.G.matrixWorld).invert();
    const bas = z0 + .35, haut = z0 + 1.7, tri = (g, m) => { const p = g.attributes.position, ix = g.index; for (let i = 0; i < (ix ? ix.count : p.count); i += 3) { const f = n => ix ? ix.getX(i + n) : i + n; A.fromBufferAttribute(p, f(0)).applyMatrix4(m); B.fromBufferAttribute(p, f(1)).applyMatrix4(m); D.fromBufferAttribute(p, f(2)).applyMatrix4(m); if (Math.min(A.y, B.y, D.y) > haut || Math.max(A.y, B.y, D.y) < bas) continue; const n = Math.max(1, Math.ceil(Math.max(A.distanceTo(B), A.distanceTo(D), B.distanceTo(D)) / (PAS * .8))); for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const s = u / n, t = v / n, y = A.y + (B.y - A.y) * s + (D.y - A.y) * t; if (y < bas || y > haut) continue; const cx = Math.floor((A.x + (B.x - A.x) * s + (D.x - A.x) * t - l.gx) / PAS), cz = Math.floor((A.z + (B.z - A.z) * s + (D.z - A.z) * t - l.gz) / PAS); if (cx >= 0 && cz >= 0 && cx < l.nx && cz < l.nz) l.gr[cz * l.nx + cx] = 1; } } };
    for (const r of objets) r.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; for (let p = o; p; p = p.parent) if (/volet/.test(p.name)) return; tri(o.geometry, M.multiplyMatrices(inv, o.matrixWorld)); }); if (inst) for (const [g, m] of inst) tri(g, m); }
  const libre = (l, a, b, r = .2) => { const c0 = Math.floor((a - r - l.gx) / PAS), c1 = Math.floor((a + r - l.gx) / PAS), d0 = Math.floor((b - r - l.gz) / PAS), d1 = Math.floor((b + r - l.gz) / PAS), [x0, x1, y0, y1] = l.plan.boite; if (a < x0 + r || a > x1 - r || b > -y0 - r * .3 || b < -y1 + r) return false; for (let v = d0; v <= d1; v++) for (let u = c0; u <= c1; u++) { if (u < 0 || v < 0 || u >= l.nx || v >= l.nz || !l.gr[v * l.nx + u]) continue; const x = l.gx + (u + .5) * PAS - a, z = l.gz + (v + .5) * PAS - b; if (x * x + z * z < r * r) return false; } return true; };
  // ---------- les objets, quand on s'approche
  function garnir(l) { const par = {}, S = stock.places[l.id], M = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), s = new T.Vector3(), W = new T.Matrix4(), gros = []; l.dedans = new T.Group(); l.dedans.visible = false; for (const p of S) (par[p[0]] || (par[p[0]] = [])).push(p);
    for (const k in par) { const src = stock.scene.getObjectByName('o-' + k); if (!src) continue; src.updateMatrixWorld(true); const inv = new T.Matrix4().copy(src.matrixWorld).invert(); src.traverse(o => { if (!o.isMesh) return; const local = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld), J = new T.InstancedMesh(o.geometry, matiere(o.material, true), par[k].length); par[k].forEach((p, i) => { M.compose(new T.Vector3(p[1], p[3], -p[2]), Q.setFromAxisAngle(Y, p[4]), s.setScalar(p[5] || 1)); W.multiplyMatrices(M, local); J.setMatrixAt(i, W); if (/^(sac|frigo|table|tabouret|casier|bac)/.test(k) && p[3] < l.plan.boite[4] + .3) gros.push([o.geometry, W.clone()]); }); relisible(o.geometry); J.name = 'o-' + k; J.computeBoundingSphere(); J.receiveShadow = true; if (o.material.name === 'VERRE') J.renderOrder = 2; l.dedans.add(J); }); }
    l.G.add(l.dedans); grille(l, [], gros); lumiere(); }
  const charger = () => attente || (attente = pret.then(() => lire(base + 'boutiks-dedans.png')).then(async P => { const g = await gl.parseAsync(defiltrer(P.objets).slice().buffer, ''); stock = { scene: g.scene, places: texte(P.places) }; }).catch(e => { attente = null; throw e; }));
  // ---------- l'heure : volets ouverts de 6 h à 18 h 30
  const ouverte = () => H >= OUVRE && H < FERME; const poser = () => { let s = 0, n = 0; for (const l of L) if (l.volets) for (const v of l.volets) { const k = v.p * v.p * (3 - 2 * v.p); if (v.monte) v.o.scale.y = v.e * (1 - .94 * k); else v.o.rotation.y = v.a * k; s += k; n++; } part = n ? s / n : 0; lumiere(); };
  function heure(h, nu, net) { H = h; nuit = nu; const o = ouverte() ? 1 : 0; for (const l of L) if (l.volets) l.volets.forEach((v, i) => { v.r = net ? 0 : (i >> 1) * .22; if (net) v.p = o; }); if (!o && J.l) { sortir(); info('La nuit tombe : la boutik ferme ses volets.'); } poser(); }
  // ---------- la visite, à hauteur des yeux
  const J = { l: null, a: 0, b: 0, cap: 0, pitch: -.05, avant: 0, occupe: false }, vus = new Set(garde.lire('papAuj_boutik', []));
  const devant = (x, z) => { if (Math.abs(E.y - sol(x, z)) > .004) return null; for (const l of L) { if (Math.abs(x - l.x) > .03 || Math.abs(z - l.z) > .03) continue; const [a, b] = l.local(x, z); if (a > l.a0 + l.dx - .5 && a < l.a1 + l.dx + .5 && b > -.6 && b < 4.2) return l; } return null; };
  function suivre() { const l = J.l, [x, z] = l.monde(J.a + l.dx, J.b); E.x = x; E.z = z; E.y = l.Y + l.plan.boite[4] / 1000; E.cap = l.r + J.cap; E.tangage = E.roulis = 0; }
  async function entrer() { const l = devant(E.x, E.z); if (!l || J.l || J.occupe) return false; if (!ouverte()) { fiche('La boutik est fermée', 'Les volets sont tirés pour la nuit. Elle ouvre à 6 heures et ferme à 18 h 30. Change l’heure avec le bouton du haut pour revenir de jour.'); return false; }
    J.occupe = true; try { if (!stock) info('On entre…'); await charger(); if (!l.dedans) garnir(l); } catch (e) { J.occupe = false; console.warn('boutiks', e); info('La porte ne s’ouvre pas. Vérifie la connexion et réessaie.'); return false; } J.occupe = false; if (!ouverte()) return false;
    J.l = l; lampes(l); const y0 = -l.plan.boite[2]; let ok = false; for (let b = y0 - .3; b > y0 - 2 && !ok; b -= .1) for (let d = 0; d < 4 && !ok; d += .1) for (const s of [1, -1]) if (libre(l, l.porte + d * s, b)) { J.a = l.porte + d * s; J.b = b; ok = true; break; }
    J.cap = Math.PI; J.pitch = -.06; l.dedans.visible = true; suivre(); ui(true); fiche(l.nom + ', ' + l.rue, 'La façade est faite d’après des photos. Personne n’a photographié l’intérieur pour nous : les étagères, le comptoir et les marchandises sont imaginés. Touche un objet pour le connaître.'); return true; }
  function sortir() { const l = J.l; if (!l) return; J.l = null; const [x, z] = l.monde(l.porte + l.dx, l.perron ? 2.4 : 1.5); E.x = x; E.z = z; E.y = sol(x, z); E.cap = l.r; cam.fov = cam.aspect < 1 ? 72 : 60; cam.near = .00035; cam.updateProjectionMatrix(); ui(false); }
  function avancer(dt, tourne, avant, vite) { const l = J.l; if (!l) return; J.cap -= tourne * dt * 2.1; const v = (vite ? 2.2 : 1.3) * clamp(avant, -.6, 1); let d = v * dt; const n = Math.max(1, Math.ceil(Math.abs(d) / .05)); d /= n; for (let i = 0; i < n; i++) { const x = Math.sin(J.cap) * d, z = Math.cos(J.cap) * d; if (libre(l, J.a + x, J.b + z)) { J.a += x; J.b += z; } else if (libre(l, J.a + x, J.b)) J.a += x; else if (libre(l, J.a, J.b + z)) J.b += z; else break; } J.avant = Math.abs(v) > .1 ? J.avant + dt * 7 : 0; suivre(); }
  const regarder = (dx, dy) => { J.cap -= dx * .006; J.pitch = clamp(J.pitch - dy * .004, -.95, .7); }, o_ = new T.Vector3();
  function camera() { const l = J.l, [x, z] = l.monde(J.a + l.dx, J.b), c = l.r + J.cap, p = J.pitch; cam.position.set(x, l.Y + (l.plan.boite[4] + 1.58 + Math.abs(Math.sin(J.avant)) * .018) * .001, z); cam.up.set(0, 1, 0); o_.set(x + Math.sin(c) * Math.cos(p), cam.position.y + Math.sin(p), z + Math.cos(c) * Math.cos(p)); cam.lookAt(o_); const f = cam.aspect < 1 ? 78 : 64; if (cam.near !== .00008 || cam.fov !== f) { cam.near = .00008; cam.fov = f; cam.updateProjectionMatrix(); } }
  const ray = new T.Raycaster(), nd = new T.Vector2();
  function toucher(px, py) { if (!J.l) return false; nd.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2); ray.setFromCamera(nd, cam); ray.near = 0; ray.far = .006; for (const h of ray.intersectObjects([J.l.dedans, J.l.dehors], true)) { if (h.object.material.name.startsWith('VERRE')) continue; const s = h.object.name.startsWith('o-') && sorte(h.object.name.slice(2)); if (!s) return false; if (!vus.has(s)) { vus.add(s); garde.ecrire('papAuj_boutik', [...vus]); jouer('bonus'); } fiche(...FICHES[s]); return true; } return false; }
  let t = 0; return { L, J, pret, heure, ouverte, entrer, sortir, avancer, regarder, camera, toucher, charger, devant, libre: (a, b) => !!J.l && libre(J.l, a, b), get dedans() { return !!J.l; }, get part() { return part; }, get ferme() { return !ouverte(); }, devantPorte: (x, z) => !!devant(x, z), piece: () => J.l ? J.l.nom : '', compte: () => vus.size, total: () => Object.keys(FICHES).length,
    // volets animés ; de près et de jour, l'intérieur se voit par les portes ouvertes
    maj(dt) { const o = ouverte() ? 1 : 0; let b = false; for (const l of L) if (l.volets) for (const v of l.volets) { if (v.r > 0) { v.r -= dt; continue; } if (v.p !== o) { v.p = clamp(v.p + Math.sign(o - v.p) * dt / 1.5, 0, 1); b = true; } } if (b) poser(); if ((t += dt) < .4) return b; t = 0; lampes(L.reduce((a, l) => Math.hypot(E.x - l.x, E.z - l.z) < Math.hypot(E.x - a.x, E.z - a.z) ? l : a)); for (const l of L) { const d = Math.hypot(E.x - l.x, E.z - l.z), pres = d < .09 && E.y - l.Y < .06; l.G.visible = d < 1.6; if (pres && part > 0 && !l.dedans && l.volets) charger().then(() => { if (!l.dedans) garnir(l); }).catch(() => {}); if (l.dedans) l.dedans.visible = J.l === l || pres && part > .02; } return b; },
    arrivee(id) { const l = L.find(q => q.id === id) || L[0], a = l.porte + l.dx + (l.perron ? -1.5 : .6), B = b => l.monde(a, b); let d = l.boites && l.boites.some(q => q[3] > 1) ? 11 : 8.5; /* rue étroite : on recule moins, jamais dans la maison d'en face */ if (dans) for (let b = 2; b <= d; b += .25) if (dans(...B(b + 1.2)) && b > 2.6) { d = Math.max(2.6, b); break; } const [x, z] = B(d); return { x, z, cap: l.r + Math.PI + (l.perron ? 0 : .05) }; } };
}
// le doigt et les murs relisent ces formes : la mémoire du jeu (memoire.js) les garde
const relisible = g => { g.boundingSphere || g.computeBoundingSphere(); g.boundingBox || g.computeBoundingBox(); g.attributes.position.garde = true; if (g.index) g.index.garde = true; };
const dansPoly = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
const boite = f => { const b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < f.length; i += 2) { b[0] = Math.min(b[0], f[i]); b[1] = Math.min(b[1], f[i + 1]); b[2] = Math.max(b[2], f[i]); b[3] = Math.max(b[3], f[i + 1]); } return b; };
