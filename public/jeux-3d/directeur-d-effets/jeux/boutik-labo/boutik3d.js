/* Une boutik sinwa en 3D : bâtiment, volets et rideaux de fer qui s'ouvrent le matin et se ferment à la nuit, intérieur garni, ampoules. Un jeu three.js l'appelle comme le labo.
   const B = await creerBoutik({ THREE, GLTFLoader, id, racine }); scene.add(B.groupe); B.heure(h, true); B.maj(dt); B.environnement(texture, jour) */
let stock = null; const memo = {};
const lire = (L, u) => memo[u] || (memo[u] = L.loadAsync(u));
export async function creerBoutik({ THREE, GLTFLoader, id, racine = 'modeles/', horaires = globalThis.KwBoutiks, dedans = true }) {
  const L = new GLTFLoader(), groupe = new THREE.Group(), [bat, obj, pl] = await Promise.all([lire(L, racine + id + '.glb'), dedans ? lire(L, racine + 'objets.glb') : null, stock || (stock = fetch(racine + 'places.json').then(r => r.json()))]);
  const D = pl[id], sc = bat.scene.clone(true), volets = [], MI = [], ME = [], VE = [], LU = [], mc = new Map();
  /* matières : le dedans a sa propre part de lumière du ciel, le dehors la sienne */
  const mat = (m, int) => { const k = m.name + int; if (mc.has(k)) return mc.get(k); const n = m.clone(); n.name = m.name; if (m.name === 'VERRE') { n.transparent = true; n.opacity = .16; n.depthWrite = false; n.roughness = .04; n.side = THREE.DoubleSide; VE.push(n); } else if (m.name === 'LUEUR') { n.emissive.set(0xffc878); LU.push(n); } if (n.map) n.map.anisotropy = 8; (int ? MI : ME).push(n); mc.set(k, n); return n; };
  sc.traverse(o => { if (o.isMesh) { let int = false; for (let p = o; p; p = p.parent) if (/dedans/.test(p.name)) int = true; o.material = mat(o.material, int); o.castShadow = o.receiveShadow = o.material.name !== 'VERRE'; } if (o.userData && o.userData.ouvre !== undefined) volets.push({ o, a: o.userData.ouvre * Math.PI / 180, p: 0 }); else if (o.userData && o.userData.monte) volets.push({ o, a: 0, monte: 1, p: 0 }); });
  groupe.add(sc); let n = 0;
  if (obj) { const par = {}; for (const p of D.places) (par[p[0]] || (par[p[0]] = [])).push(p); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3();
    for (const k in par) { const src = obj.scene.getObjectByName('o-' + k); if (!src) continue; src.updateWorldMatrix(true, true); src.traverse(o => { if (!o.isMesh) return; const I = new THREE.InstancedMesh(o.geometry, mat(o.material, true), par[k].length); par[k].forEach((p, i) => I.setMatrixAt(i, M.compose(new THREE.Vector3(p[1], p[3], -p[2]), Q.setFromAxisAngle(Y, p[4]), S.setScalar(p[5] || 1)))); I.castShadow = /sac|frigo|table|tabouret|casier|marmite|panier|bac/.test(k); I.receiveShadow = true; if (o.material.name === 'VERRE') { I.castShadow = false; I.renderOrder = 2; } groupe.add(I); n++; }); } }
  /* ampoules et jour qui entre par les ouvertures */
  const lampes = D.lampes.map(p => { const l = new THREE.PointLight(0xffc074, 0, 7, 1.9); l.position.set(p[0], p[2] - .1, -p[1]); groupe.add(l); return l; });
  const [x0, x1, y0, y1, z0, z1] = D.boite, w = x1 - x0, nj = w > 6 ? 2 : 1, jours = Array.from({ length: nj }, (_, i) => { const l = new THREE.PointLight(0xe8f0ff, 0, 9, 1.5); l.position.set(x0 + w * (i + .5) / nj, z0 + 1.7, -(y0 + .5)); groupe.add(l); return l; });
  let ouverte = false, jour = 1, allume = 0, veille = 0;
  const poser = () => { let s = 0; for (const v of volets) { const k = v.p * v.p * (3 - 2 * v.p); if (v.monte) v.o.scale.y = 1 - .94 * k; else v.o.rotation.y = v.a * k; s += k; } return volets.length ? s / volets.length : 1; };
  const eclairer = part => { allume = part; lampes.forEach(l => { l.intensity = 5.2 * part * (1.15 - .45 * jour); }); jours.forEach(l => { l.intensity = 7.5 * part * jour + 2.6 * veille * (1 - part); l.color.setHex(part > .02 ? 0xe8f0ff : 0x9db8f0); }); LU.forEach(m => { m.emissiveIntensity = .02 + 3.2 * part; }); const f = .16 * (1 - jour) + .035 + .30 * part * jour; MI.forEach(m => { m.envMapIntensity = m.name === 'VERRE' ? .25 * jour + .02 : m.name === 'METAL' ? f * 2.4 : f; }); ME.forEach(m => { m.envMapIntensity = 1; }); };
  const B = { groupe, id, donnees: D, volets, get ouverte() { return ouverte; }, get part() { return allume; },
    heure(h, net) { ouverte = horaires.ouverte(h); volets.forEach((v, i) => { v.r = net ? 0 : (i >> 1) * .22; if (net) v.p = ouverte ? 1 : 0; }); eclairer(poser()); },
    maj(dt) { let b = false; const t = ouverte ? 1 : 0; for (const v of volets) { if (v.r > 0) { v.r -= dt; b = true; continue; } if (v.p !== t) { v.p = Math.max(0, Math.min(1, v.p + Math.sign(t - v.p) * dt / (v.monte ? 2.4 : 1.5))); b = true; } } if (b) eclairer(poser()); return b; },
    environnement(tex, j) { jour = j; for (const m of [...MI, ...ME]) { if (!m.envMap !== !tex) m.needsUpdate = true; m.envMap = tex; } eclairer(allume); }, veiller(k) { veille = k; eclairer(allume); }, etat: () => ({ id, ouverte, part: allume, volets: volets.length, objets: D.places.length, lots: n }) };
  return B;
}
