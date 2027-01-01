import { chargerLittoral } from './littoral.js';
import { sousSnacks } from './snacks.js';
import { creerLoin, degager } from './littoral-loin.js';
// Les quatre lieux relevés par « Voirie péi » (KwFX Voirie, non modifié) posés sur la carte de Papang : boulevard du Barachois, rond-point
// Jean Jaurès, viaduc des Trois-Bassins, tunnel de Peter Both. Chaque lieu garde sa scène en mètres ; une seconde caméra, image fidèle de
// celle du jeu, le dessine dans la même image (même profondeur), ce qui évite de toucher aux matières du module.
// ?routes=0 rend le jeu d'avant.
import { donnees } from './lib/octets.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { defiltrer } from './lib/defiltrer.js';
import { preparer as preparerRaccord, creerMasque, jonction } from './raccord.js';
import { outilsSerres } from './memoire.js';
const S = 1.001, B = 'routes/';
// o : origine du relevé sur la carte (km) ; th : écart entre le nord du relevé (EPSG 2975) et celui de la carte ; calculés par pyproj
export const LIEUX = [
  { id: 'barachois', nom: 'Boulevard du Barachois', ville: true, o: [-8.039, -28.021], th: .0097, portee: 1.4 },
  { id: 'jaures', nom: 'Rond-point Jean Jaurès', ville: true, o: [-3.895, -24.999], th: .0094, portee: 1.4 },
  { id: 'troisbassins', nom: 'Viaduc des Trois-Bassins', o: [-26.273, -2.215], th: .0109, portee: 9 },
  { id: 'peterboth', nom: 'Tunnel de Peter Both', o: [-6.199, 5.113], th: .0097, portee: 6 }];
const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' : ' + r.status); return r.json(); }), tex = u => new T.TextureLoader().loadAsync(u);
async function modele(n) {
  const d = defiltrer(await donnees(B + 'modeles/' + n + '.png'));
  return (await new GLTFLoader().parseAsync(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength), '')).scene;
}
const dedans = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

export async function chargerRoutes(avecVille = true) { // avecVille : les deux relevés du centre de Saint-Denis
  const Q = new URLSearchParams(location.search), sans = Q.get('routes') === '0'; // version légère : la Route du Littoral allégée reste, seule
  if (sans && !['loin', 'sobre'].includes(Q.get('littoral')) || !window.KwFX_VOIRIE) return null;
  const K = window.KwFX_VOIRIE, L = [];
  for (const l of sans ? [] : LIEUX.filter(l => avecVille || !l.ville)) {
    const D = await json(B + 'zone/' + l.id + '.json');
    const Z = l.id === 'troisbassins' ? K.lireViaduc(D) : l.id === 'peterboth' ? K.lireTunnel(D) : K.lire(D), c = Math.cos(l.th), s = Math.sin(l.th), y0 = (D.base || 0) / 1000;
    const a = { ...l, D, Z, y0, c, s, loc: (X, Z_) => { const u = (X - l.o[0]) * 1000 / S, v = (Z_ - l.o[1]) * 1000 / S; return [u * c + v * s, -u * s + v * c]; }, km: (x, y, z) => [l.o[0] + S * (x * c - z * s) / 1000, y0 + S * y / 1000, l.o[1] + S * (x * s + z * c) / 1000] };
    if (l.id === 'barachois') { const pris = q => sousSnacks(...((k) => [k[0], k[2]])(a.km(q[0], 0, q[1]))), mil = P => P.reduce((m, q) => [m[0] + q[0] / P.length, m[1] + q[1] / P.length], [0, 0]); D.libre = (x, z) => pris([x, z]); D.batiments = D.batiments.filter(b => !pris(mil(b.p))); D.arbres.liste.forEach(b => { if (Math.hypot(b.x - 179.57, b.z + 146.13) < .3) b.oter = true; }); } // les snacks modelés (snacks.js) remplacent ces volumes ; le faux arbre était le mât d'éclairage
    if (l.ville) { // l'emprise : ce que le relevé redessine (chaussées, trottoirs, bâtiments)
      const bat = (D.batiments || []).map(b => { const xs = b.p.map(p => p[0]), zs = b.p.map(p => p[1]); return { p: b.p, b: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }; });
      a.sol = (X, Zz) => { const [x, z] = a.loc(X, Zz), y = a.raccord.hauteur(x, z); return y == null ? null : y0 + S * y / 1000; };
      a.couvert = (X, Zz) => { const [x, z] = a.loc(X, Zz); if (Math.abs(x) > 420 || Math.abs(z) > 420) return false; if (a.raccord.hauteur(x, z) != null) return true; for (const B_ of bat) if (x >= B_.b[0] && x <= B_.b[2] && z >= B_.b[1] && z <= B_.b[3] && dedans(B_.p, x, z)) return true; return false; };
    } else {
      a.sol = (X, Zz, haut) => { const [x, z] = a.loc(X, Zz); if (Math.abs(x) > 1400 || Math.abs(z) > 1400) return null; const q = Z.sonde(x, z);
        if (l.id === 'troisbassins') { if (q && q.surface && q.y != null && (haut == null || haut > y0 + S * (q.y - 6) / 1000)) return y0 + S * q.y / 1000; const y = Z.sol(x, z); return y == null ? null : y0 + S * y / 1000; }
        const roche = Z.sol(x, z); // le tunnel : la route dessous, la montagne dessus ; on prend celle du niveau où l'on est
        if (q && q.dedans) { const h = y0 + S * Z.altitude(q.s) / 1000; if (haut == null || haut < h + .007) return h; } return roche == null ? null : y0 + S * roche / 1000; };
    }
    L.push(a);
  }
  const villes = L.filter(l => l.ville);
  // la Route du Littoral : son propre relevé (littoral.js)
  const lit = await chargerLittoral(S).catch(e => { console.warn('littoral', e); return null; }); if (lit) L.push(lit); else if (sans) return null;
  for (const l of villes) preparerRaccord(l);
  return {
    L,
    trous: L.filter(l => !l.ville && !l.lit).map(l => [l.o[0], l.o[1], (-l.D.lointain.x0 - 60) / 1000]).concat(lit ? lit.trous : []),
    chausseeLittoral: (X, Z) => lit ? lit.chaussee(X, Z) : null,
    surLittoral: (X, Z, haut) => { if (!lit) return null; const y = lit.chaussee(X, Z, haut); return y != null ? y : lit.paroi(X, Z); },
    // conduire sur le viaduc et dans le tunnel : la voie la plus proche, et si l'on y est encore
    piste(X, Z, cap) {
      if (lit && (lit.pret || lit.leger)) { const q = lit.piste(X, Z, cap); if (q) return q; }
      for (const l of L) if (!l.ville && !l.lit && l.pret) {
        const Zr = l.Z, R = l.D.repere, [x, z] = l.loc(X, Z), dx = x - R.o[0], dz = z - R.o[1], s = dx * R.u[0] + dz * R.u[1], via = l.id === 'troisbassins';
        const s0 = via ? l.D.tablier.s0 + 6 : -20, s1 = via ? l.D.tablier.s1 - 6 : l.D.longueur + 20, t = dx * R.v[0] + dz * R.v[1] - (R.axe[0] * s * s + R.axe[1] * s + R.axe[2]);
        if (s < s0 - 60 || s > s1 + 60 || Math.abs(t) > 30) continue;
        const a = Zr.point(s, 0, 0), b = Zr.point(s + 1, 0, 0), ka = l.km(a[0], a[1], a[2]), kb = l.km(b[0], b[1], b[2]), axe = Math.atan2(kb[0] - ka[0], kb[2] - ka[2]), avant = Math.cos(cap - axe) >= 0;
        const sc = Math.min(s1, Math.max(s0, s)), voie = via ? (avant ? -3.9 : 3.9) : 0, p = Zr.point(sc, voie, 0), k = l.km(p[0], p[1], p[2]), ta = Math.abs(t);
        return { id: l.id, x: k[0], y: k[1], z: k[2], cap: avant ? axe : axe + Math.PI, dedans: s >= s0 && s <= s1 && (via ? ta > 1.6 && ta < 9.3 : ta < 1.2) };
      }
      return null;
    },
    couvert: (X, Z) => villes.some(l => l.couvert(X, Z)) || !!(lit && (lit.chaussee(X, Z) != null || lit.dedans(...lit.loc(X, Z)) > 5)),
    masquer: creerMasque(villes, S),
    // à appeler quand la ville connaît son emprise : le masque de la Route du Littoral s'ajoute à ceux des relevés
    masquerAvec(dansVille) { const m = lit && lit.masque(dansVille); return creerMasque(m ? villes.concat(m) : villes, S); },
    villes, S, jonction,
    surVille: (X, Z) => { for (const l of villes) { const y = l.sol(X, Z); if (y != null) return y; } return null; },
    solVille: (X, Z) => { for (const l of villes) { const y = l.sol(X, Z); if (y != null) return y; } return 0; },
    solIle: (X, Z, haut) => { for (const l of L) if (!l.ville && l.pret) { const y = l.sol(X, Z, haut); if (y != null) return y; } return null; },
    monter
  };

  function monter({ ren, sc, cam, ile, soleil, ciel, petit, dansVille, cadre, solNu }) {
    const qualite = petit ? 0 : 1, zc = new T.PerspectiveCamera(), champ = new T.Frustum(), PV = new T.Matrix4(), Y = new T.Vector3(0, 1, 0), qz = new T.Quaternion(), v = new T.Vector3();
    // le ciel que la route renvoie : un dégradé, sans lui l'enrobé reste noir
    const reflet = (() => { const c = document.createElement('canvas'); c.width = 32; c.height = 64; const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 64); d.addColorStop(0, '#7fa9e8'); d.addColorStop(.48, '#e4edf7'); d.addColorStop(.52, '#9a9891'); d.addColorStop(1, '#55544f'); g.fillStyle = d; g.fillRect(0, 0, 32, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.mapping = T.EquirectangularReflectionMapping; return t; })();
    const partages = new Set([reflet]); let commun = null; const textures = () => commun || (commun = (async () => {
      const [planche, rameaux, mob, pal] = await Promise.all([tex(B + 'matieres.jpg'), tex(B + 'modeles/rameaux.webp'), modele('mobilier'), modele('palmiers')]);
      const couper = i => { const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(planche.image, 0, i * 1024, 1024, 1024, 0, 0, 1024, 1024); return new T.CanvasTexture(c); };
      const [enrobe, enrobeN, pavage, pavageN, dalle, dalleN] = [0, 1, 2, 3, 4, 5].map(couper); planche.dispose();
      // communs à deux quartiers : ils restent quand on en rend un
      rameaux.source.garde = true; for (const M of [mob, pal]) M.traverse(o => { if (o.geometry) for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) if (a) a.garde = true; });
      partages.add(rameaux); for (const t of [enrobe, enrobeN, pavage, pavageN, dalle, dalleN]) partages.add(t);
      return { rameaux, mob, pal, enrobe, enrobeN, pavage, pavageN, dalle, dalleN };
    })());
    function degagerVoie(l, scene, F) {
      const v = new T.Vector3(), M = new T.Matrix4(), rien = new T.Matrix4().makeScale(0, 0, 0), pris = () => { const k = l.km(v.x, 0, v.z); return F(k[0], k[2], 2.4); };
      scene.updateMatrixWorld(); scene.traverse(o => {
        if (!o.isMesh || !(o.name === 'troncs' || o.parent.name === 'arbres' || o.parent.name === 'feuillage')) return;
        if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); v.setFromMatrixPosition(M.premultiply(o.matrixWorld)); if (pris()) o.setMatrixAt(i, rien); } o.instanceMatrix.needsUpdate = true; return; }
        const P = o.geometry.attributes.position, J = o.geometry.index; if (!J) return; const N = [];
        for (let i = 0; i < J.count; i += 3) { v.fromBufferAttribute(P, J.getX(i)).applyMatrix4(o.matrixWorld); if (!pris()) N.push(J.getX(i), J.getX(i + 1), J.getX(i + 2)); }
        if (N.length < J.count) o.geometry.setIndex(N);
      });
    }
    async function construire(l) {
      const scene = new T.Scene(), sun = new T.DirectionalLight(), hemi = new T.HemisphereLight(); scene.add(sun, sun.target, hemi); let V;
      if (l.ville) { // le Ti train est revenu : les arbres et palmiers relevés sur son ancienne voie s'effacent tant qu'elle est là
        const F = api.voie, D = l.D, pris = (x, z, r) => { if (!F) return false; const k = l.km(x, 0, z); return F(k[0], k[2], Math.min(6, 1.5 + r)); }; l.avecVoie = !!F;
        if (D.arbres) D.arbres.liste.forEach(a => { if (a.oter0 === undefined) a.oter0 = !!a.oter; a.oter = a.oter0 || pris(a.x, a.z, a.r * .85); });
        if (D.palmiers) { D.palmiers.tout = D.palmiers.tout || D.palmiers.liste; D.palmiers.liste = D.palmiers.tout.filter(p => !pris(p.tx, p.tz, p.r * .85)); }
      }
      if (l.lit) {
        const C = await l.textures();
        // dans Saint-Denis, la ville garde son sol ; on ne pose que la chaussée, ses glissières et ses ouvrages
        // sauf la paroi de l'entrée, prise au relevé (entree.json)
        const domaine = cadre && solNu && l.dedans ? l.domaine(cadre) : null; if (domaine) l.raccorder(cadre, solNu);
        const sansDalle = d => { if (!dansVille) return false; let dehors = true; for (const [a, b] of [[20, 20], [180, 20], [20, 180], [180, 180]]) { const k = l.km(d.x + a, 0, d.z + b); if (dansVille(k[0], k[2])) dehors = false; } if (dehors) return false; if (domaine) for (let b = 0; b <= 200; b += 8) for (let a = 0; a <= 200; a += 8) if (domaine(d.x + a, d.z + b) > 0) return false; return true; };
        V = window.KwFX_LITTORAL.creer({ THREE: T, scene, zone: l.Z, modele: C.gl, planches: C.planches, falaise: C.falaise, roche: C.roche, nature: true, rameaux: C.rameaux, choca: l.choca, qualite: l.sobre ? 0 : qualite, sobre: l.sobre, sansDalle, domaine, mer: false });
      } else if (l.ville) {
        const JA = l.id === 'jaures', C = await textures(), n = x => modele(x);
        const [ortho, loin, fac, pal, arb, clo, plus, nuage] = await Promise.all([tex(B + 'zone/' + (JA ? 'jaures.jpg' : 'ortho.jpg')), JA ? tex(B + 'zone/jaures-loin.jpg') : null, n(JA ? 'facades-jaures' : 'facades'), n(JA ? 'palmiers-jaures' : 'palmiers'), n(JA ? 'arbres-jaures' : 'arbres'), n(JA ? 'murs-jaures' : 'clotures'), JA ? n('mobilier-jaures') : null, json(B + 'zone/' + (JA ? 'jaures-nuage' : 'nuage') + '.json')]);
        const mob = C.mob.clone(true); if (plus) plus.children.slice().forEach(o => mob.add(o));
        if (JA) C.pal.children.forEach(o => { if (o.name !== 'troncs') pal.add(o.clone()); });
        mob.traverse(o => { if (o.isMesh) { const m = o.material = o.material.clone(); if (m.name === 'gris-anthracite') { m.metalness = 0; if (JA) m.color.setRGB(.42, .43, .43); else m.color.multiplyScalar(.62); } if (m.name === 'ocre') m.color.multiplyScalar(.80); } });
        V = K.creer({ THREE: outilsSerres(T), scene, renderer: ren, zone: l.Z, nuage, mobilier: mob, facades: fac, palmiers: pal, arbres: arb, clotures: clo, images: { ortho, loin, rameaux: C.rameaux, enrobe: C.enrobe, enrobeN: C.enrobeN, pavage: C.pavage, pavageN: C.pavageN, dalle: C.dalle, dalleN: C.dalleN }, qualite });
        if (V && V.calques.decor) V.calque('decor', false); // le terrain de la ville reste celui du jeu
      } else {
        const tn = l.id === 'troisbassins' ? 'viaduc-troisbassins' : 'tunnel-peterboth';
        const [gl, ortho, loin] = await Promise.all([modele(tn), tex(B + 'zone/' + l.id + '.jpg'), tex(B + 'zone/' + l.id + '-loin.jpg')]);
        V = (l.id === 'troisbassins' ? K.creerViaduc : K.creerTunnel)({ THREE: T, scene, zone: l.Z, modele: gl, images: { ortho, loin }, qualite });
        if (V && V.calques.mer) V.calque('mer', false); // la mer reste celle du jeu : la nappe du labo perçait la houle devant Saint-Leu
      }
      if (!V) return;
      if (l.ville && api.voie) degagerVoie(l, scene, api.voie); // les troncs, branches et feuilles dessinés en bloc qui restent sur les rails
      if (l.ville) scene.environment = reflet;
      if (l.ville) { l.boite = new T.Box3().setFromObject(scene).expandByScalar(40); if (l.boite.max.x - l.boite.min.x > 4000) l.boite = null; }
      // la mer plate du relevé (9 km, 60 cm au-dessus de zéro) perçait les creux de la vraie mer du jeu : elle reste sous le relevé, plus basse
      if (!l.ville && !l.lit) scene.traverse(o => { const g = o.geometry && o.geometry.parameters; if (g && g.radius === 9000) { o.scale.set(.24, 1, .24); o.position.y -= 2.2; } });
      l.V = V; if (l.lit && mouille) V.regler({ pluie: mouille }); l.scene = scene; l.sun = sun; l.hemi = hemi; l.pret = true; if (l.lit) creuserLit(l); else if (!l.ville) creuser(l);
    }
    // loin de la ville, la carte de l'île (un point tous les 100 m) est abaissée sous le relevé, qui est au mètre
    function creuser(l) {
      const { pos, NX, NY, WK, HK } = ile, Q = l.D.lointain, demi = -Q.x0 - 90; let n = 0;
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, X = pos.getX(k), Z = pos.getZ(k); if (Math.abs(X - l.o[0]) > 2.2 || Math.abs(Z - l.o[1]) > 2.2) continue;
        let bas = 1e9; for (let dz = -110; dz <= 110; dz += 36.6) for (let dx = -110; dx <= 110; dx += 36.6) { const [x, z] = l.loc(X + dx / 1000, Z + dz / 1000); if (Math.abs(x) > demi + 90 || Math.abs(z) > demi + 90) continue; const y = l.Z.sol(x, z); if (y != null) bas = Math.min(bas, y); }
        const [x, z] = l.loc(X, Z); if (bas < 1e9 && Math.abs(x) <= demi && Math.abs(z) <= demi) { const y = l.y0 + (bas - 14) / 1000; if (y < pos.getY(k)) { pos.setY(k, y); n++; } } }
      pos.needsUpdate = true; return n;
    }
    // la carte de l'île (un point tous les 100 m) passe sous le relief du relevé, qui est à 2 m
    function creuserLit(l) {
      const { pos, NX, NY } = ile; creux = [];
      for (let k = 0; k < NX * NY; k++) { const [x, z] = l.loc(pos.getX(k), pos.getZ(k)); if (l.Z.terrain(x, z) == null) continue;
        let bas = 1e9; for (let b = -100; b <= 100; b += 25) for (let a = -100; a <= 100; a += 25) { const y = l.Z.terrain(x + a, z + b); if (y != null) bas = Math.min(bas, y); }
        const y = (bas - 8) * S / 1000; if (y < pos.getY(k)) creux.push([k, pos.getY(k), y]); }
    }
    // la Route du Littoral de loin : là dès le départ, elle s'efface quand la version détaillée est dessinée ; le relief de l'île reprend alors sa vraie forme
    const lit = L.find(l => l.lit); let loin = null, creux = null, creuse = false, mouille = 0;
    if (lit) { degager({ ile, l: lit, S, dansVille }); loin = creerLoin({ sc, l: lit, S }); }
    function relayer() {
      if (!lit) return; if (!lit.vu) lit.net = false; const pres = !!(lit.pret && lit.vu && lit.net); loin.visible = !pres; /* net : plus rien n'attend son shader dans le sas (sas.js) */ if (lit.lignes) lit.lignes.visible = lit.proche(cam.position);
      if (creux && creuse !== pres) { creuse = pres; const { pos } = ile; for (const [k, avant, apres] of creux) pos.setY(k, pres ? apres : avant); pos.needsUpdate = true; }
    }
    // la recherche du bord de la Route du Littoral à 1,8 km coûte 2,5 ms : refaite tous les 15 m de chemin seulement
    const litProche = (l, p) => { if (!l.vuEn || l.vuEn.distanceToSquared(p) > .000225) { (l.vuEn = l.vuEn || new T.Vector3()).copy(p); l.vuLit = l.proche(p); } return l.vuLit; };
    const proche = (l, p) => l.lit ? litProche(l, p) : Math.hypot(p.x - l.o[0], p.z - l.o[1]) < l.portee && p.y - l.y0 < l.portee * .7;
    // comme les secteurs d'un monde ouvert : un quartier relevé quitté est rendu en entier, il sera refait au retour
    function rendre(l) {
      if (l.V.liberer) l.V.liberer(); l.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k] && m[k].isTexture && !partages.has(m[k])) m[k].dispose(); m.dispose(); } if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose(); });
      l.V = l.scene = l.sun = l.hemi = l.demande = null; l.pret = l.vu = false;
    }
    const api = {
      L, rendre, voie: null, // (X, Z, marge en m) sur la voie du Ti train, ou null quand elle n'est pas là
      async preparer(p) { await Promise.all(L.filter(l => !l.leger && !l.demande && proche(l, p)).map(l => (l.demande = construire(l).catch(e => console.warn('route ' + l.id, e))))); },
      loin: () => loin,
      pluie(k) { mouille = k; if (lit && lit.V) lit.V.regler({ pluie: k }); }, // les cascades de la falaise grossissent quand il pleut
      maj(t, nuit) {
        for (const l of L) {
          if (l.leger) continue;
          if (l.ville && l.pret && l.avecVoie !== !!api.voie && l.V.liberer) rendre(l);
          if (!l.demande && proche(l, cam.position)) l.demande = construire(l).catch(e => console.warn('route ' + l.id, e));
          if (!l.pret) continue; l.vu = proche(l, cam.position); if (l.actif) l.actif.value = l.vu ? 1 : 0; if (!l.vu) { if (l.sobre && (l.guet = (l.guet || 0) + 1) % 60 === 0 && !l.proche(cam.position, 1200)) { relayer(); rendre(l); } else if (l.ville && l.V.liberer && Math.hypot(cam.position.x - l.o[0], cam.position.z - l.o[1]) > l.portee + .6) rendre(l); continue; }
          l.sun.color.copy(soleil.color); l.sun.intensity = soleil.intensity; v.copy(soleil.position).sub(soleil.target.position).applyAxisAngle(Y, l.th).multiplyScalar(100); l.sun.position.copy(v);
          l.hemi.color.copy(ciel.color); l.hemi.groundColor.copy(ciel.groundColor); l.hemi.intensity = ciel.intensity; if (l.lit) { l.scene.fog = sc.fog ? (l.scene.fog || sc.fog.clone()) : null; if (l.scene.fog) { l.scene.fog.color.copy(sc.fog.color); if (sc.fog.isFog) { l.scene.fog.near = sc.fog.near * 1000 / S; l.scene.fog.far = sc.fog.far * 1000 / S; } else l.scene.fog.density = sc.fog.density * S / 1000; } continue; } if (l.ville) l.scene.environmentIntensity = nuit === 1 ? .08 : .7;
          if (l.ville) l.V.regler({ nuit: nuit === 1 ? 1 : 0, mouille: 0, eau: 0, pluie: 0, loin: 1 });
          else l.V.regler({ mouille: 0, phares: l.id === 'peterboth', jour: new T.Color().copy(soleil.color).multiplyScalar(nuit === 1 ? .05 : 1) });
        }
        relayer();
      },
      // pendant le chargement : shaders, photos et formes des quartiers relevés partent à la carte graphique (88 ms d'image figée à la première apparition)
      async chauffer() {
        this.maj(0, 0);
        for (const l of L) if (l.pret) { await ren.compileAsync(l.scene, zc); const M = []; l.scene.traverseVisible(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; M.push(o); } });
          const a = ren.autoClear; ren.autoClear = false; ren.setScissorTest(true); ren.setScissor(0, 0, 1, 1); try { (ren.dansFilm || (f => f()))(() => ren.render(l.scene, zc)); } finally { ren.setScissorTest(false); ren.autoClear = a; for (const o of M) o.frustumCulled = true; } }
      },
      dessiner(t, sas) {
        const auto = ren.autoClear; ren.autoClear = false;
        for (const l of L) if (l.pret && l.vu) {
          const [x, z] = l.loc(cam.position.x, cam.position.z); zc.position.set(x, (cam.position.y - l.y0) * 1000 / S, z); qz.setFromAxisAngle(Y, l.th); zc.quaternion.copy(qz).multiply(cam.quaternion);
          zc.fov = cam.fov; zc.aspect = cam.aspect; zc.near = cam.near * 1000 / S; zc.far = cam.far * 1000 / S; zc.updateProjectionMatrix(); zc.updateMatrixWorld();
          if (l.boite && !champ.setFromProjectionMatrix(PV.multiplyMatrices(zc.projectionMatrix, zc.matrixWorldInverse)).intersectsBox(l.boite)) continue; // tout le quartier est hors de l'image
          if (l.V.maj) l.V.maj(zc, t); const retenus = sas ? sas.avant(l.scene, zc) : 0; if (l.lit && !retenus) l.net = true; ren.render(l.scene, zc);
        }
        ren.autoClear = auto;
      }
    };
    return api;
  }
}
