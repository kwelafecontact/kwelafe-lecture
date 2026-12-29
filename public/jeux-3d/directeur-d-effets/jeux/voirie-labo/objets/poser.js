/* Rue péi : poser les objets du labo dans une autre scène three.js, sans les recopier.
   const O = poseur({ THREE, GLTFLoader, MeshoptDecoder, base: '../voirie-labo/objets/', fin: true });
   const g = await O('chevalet', [[x, z, cap], [x, z, cap, y]]);   g : un groupe, à ajouter à la scène.
   Mètres, origine au sol, l'avant de l'objet vers +z quand cap = 0. fin : modèle détaillé, sinon la version légère. */
export function poseur({ THREE, GLTFLoader, MeshoptDecoder = null, base = '../voirie-labo/objets/', fin = true, ombre = true }) {
  const L = new GLTFLoader(), M = new Map(); if (MeshoptDecoder) L.setMeshoptDecoder(MeshoptDecoder);
  const lire = id => { if (!M.has(id)) M.set(id, L.loadAsync(base + id + '/' + (fin ? 'detail' : 'jeu') + '.glb').then(g => g.scene)); return M.get(id); };
  return async function (id, places) {
    const src = await lire(id), G = new THREE.Group(); G.name = 'rue-pei:' + id;
    for (const [x, z, cap = 0, y = 0] of places) { const o = new THREE.Group(); o.add(src.clone(true)); o.position.set(x, y, z); o.rotation.y = cap; o.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = ombre; }); G.add(o); }
    return G;
  };
}
/* Changer le texte d'un objet (plaque de rue, ardoise) : la matière « nom » du groupe reçoit une image dessinée ici, le modèle ne change pas. */
export function affiche({ THREE, groupe, nom, l, h, dessiner }) {
  const c = document.createElement('canvas'); c.width = l; c.height = h; dessiner(c.getContext('2d'), l, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; let n = 0;
  groupe.traverse(o => { if (!o.isMesh) return; const f = m => { if (m.name.replace(/^km_/, '') !== nom) return m; const k = m.clone(); k.map = t; n++; return k; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); }); return n;
}
const POLICE = 'system-ui, "Segoe UI", Arial, sans-serif';
export const plaqueRue = (haut, bas) => (x, w, h) => {   /* la plaque bleue de Saint-Denis : filet blanc, coins rentrés */
  x.fillStyle = '#1c3f9a'; x.fillRect(0, 0, w, h); const r = 34, e = 20, W = w - 20, H = h - 20; x.beginPath(); [[e + r, e], [W - r, e], [W - r, e + r], [W, e + r], [W, H - r], [W - r, H - r], [W - r, H], [e + r, H], [e + r, H - r], [e, H - r], [e, e + r], [e + r, e + r]].forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.strokeStyle = '#f2f3f4'; x.lineWidth = 8; x.lineJoin = 'round'; x.stroke();
  x.fillStyle = '#f6f7f8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 82px ' + POLICE; x.fillText(haut, w / 2, h * .36); x.font = '700 82px ' + POLICE; x.fillText(bas, w / 2, h * .65, w - 120);
};
export const ardoise = (titre, sous, lignes) => (x, w, h) => {
  x.fillStyle = '#f3efe4'; x.fillRect(0, 0, w, h); x.fillStyle = '#7d2a1f'; x.fillRect(0, 0, w, 270); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f6e7b0'; x.font = '800 104px ' + POLICE; x.fillText(titre, w / 2, 110, w - 60); x.fillStyle = '#f3efe4'; x.font = '500 54px ' + POLICE; x.fillText(sous, w / 2, 210, w - 60);
  x.fillStyle = '#26332c'; x.font = '600 66px ' + POLICE; lignes.forEach((t, i) => x.fillText(t, w / 2, 400 + i * 112, w - 70)); x.strokeStyle = '#7d2a1f'; x.lineWidth = 6; x.strokeRect(24, 294, w - 48, h - 320);
};
