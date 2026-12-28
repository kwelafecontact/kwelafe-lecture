// L'intérieur de la gare de Saint-Denis (27 déc. 2026, demande de KWélafé) : on y prend son billet pour le Ti train, puis on sort sur le quai.
// Modèle et lumière : outils/gare-blender/interieur.py. Ce module sert au labo (interieur.html, en mètres) et à Papang (gare-dedans.js, en kilomètres).
// SOURCE (ministère de la Culture) : les cinq pièces, les portes, les escaliers tournants. IMAGINÉ : leur place, les meubles, les couleurs.
// Repère : x le long de la rue, z vers la rue (la mer est du côté des z négatifs), zéro au plancher ; mètres.
export const FICHES = {
  guichet: ['Le guichet', 'La billetterie est l’une des cinq pièces citées par le ministère de la Culture. Sa place et son dessin sont imaginés.'],
  tableau: ['Les départs', 'Il dit où est le Ti train : au dépôt, en route, ou à quai.'],
  plan: ['Le plan de la ligne', 'Le trait est la vraie voie, relevée sur les photos aériennes des années 1950 (IGN) : du tunnel, à gauche, à la ravine du Chaudron, à droite.'],
  horloge: ['L’horloge', 'Elle donne l’heure de La Réunion, en ce moment.'],
  banc: ['Les bancs', 'Des lattes de bois sur des pieds de fonte. Quelqu’un a oublié son bertel, le sac à dos tressé en vacoa.'],
  composteur: ['Le composteur', 'On y perce son billet avant de passer sur le quai.'],
  cloche: ['La cloche du départ', 'Un coup, et le train s’en va. Objet imaginé pour le décor.'],
  bascule: ['La bascule', 'Pour peser les bagages : on fait glisser le poids sur la règle jusqu’à l’équilibre. Objet imaginé pour le décor.'],
  chariot: ['Le diable', 'Deux roues et des planches, pour porter les malles jusqu’au wagon. Objet imaginé pour le décor.'],
  malle: ['La malle', 'La salle des bagages est citée par le ministère de la Culture. Ce qu’on y trouve est imaginé.'],
  escalier: ['L’escalier tournant', 'Le ministère de la Culture parle d’escaliers tournants dans les ailes. L’étage est fermé.'],
  fanal: ['Les fanaux', 'Une lampe que l’on porte à la main, pour faire signe au mécanicien quand il fait nuit.'],
  bureau: ['Le bureau du chef de gare', 'Cette pièce est citée par le ministère de la Culture. Le chef de gare organise les départs, les croisements et la sécurité. Meubles imaginés.'],
  casquette: ['La casquette', 'Elle attend le prochain départ. Objet imaginé pour le décor.'],
  telephone: ['Le téléphone', 'On décroche, on tourne la manivelle, et l’on prévient la gare suivante. Objet imaginé pour le décor.'],
  fauteuil: ['La salle d’attente de 1re classe', 'La gare avait deux salles d’attente, une par classe (ministère de la Culture). Les fauteuils sont imaginés.']
};
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
/** o : { THREE, GLTFLoader, lire(), parent (groupe en mètres), unite (taille d'un mètre dans la scène), cam, ligne, garde, jouer, son } ; lire() rend { glb, jour, nuit, plan } */
export function creerInterieur(o) {
  const T = o.THREE, G = new T.Group(), un = o.unite || 1; G.name = 'interieur-gare'; G.visible = false; o.parent.add(G);
  const J = { a: 0, b: 0, cap: Math.PI, pitch: -.04, pas: 0 }, mats = [], ecrans = {}, objets = new Map(), aig = []; let plan = null, charge = null, LM = [], teinte = new T.Color(1, 1, 1), nuit = false, flash = null;
  const image = async b => { const t = new T.Texture(await createImageBitmap(b instanceof Blob ? b : new Blob([b], { type: 'image/jpeg' }))); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.channel = 1; t.needsUpdate = true; return t; };
  async function charger() {
    const R = await o.lire(); plan = R.plan; G.position.y = plan.sol; LM = [await image(R.jour), await image(R.nuit)]; const g = await new o.GLTFLoader().parseAsync(R.glb, '');
    g.scene.traverse(m => { if (!m.isMesh) return; for (const k in m.geometry.attributes) m.geometry.attributes[k].garde = true; if (m.geometry.index) m.geometry.index.garde = true; /* relues pour toucher un objet : le gardien de mémoire de Papang ne les vide pas */ const v = m.material, n = v.name === 'verre' ? new T.MeshBasicMaterial({ color: 0xbfd4d6, transparent: true, opacity: .13, depthWrite: false, side: T.DoubleSide }) : new T.MeshBasicMaterial({ map: v.map, color: v.color.clone(), lightMap: LM[0], lightMapIntensity: Math.PI * 2, side: T.DoubleSide }); if (n.map) n.map.anisotropy = 4; n.name = v.name; n.fog = false; n.userData.base = n.color.clone(); m.material = n; m.castShadow = m.receiveShadow = false; if (n.lightMap) mats.push(n); });
    G.add(g.scene); for (const c of g.scene.children) if (c.name.startsWith('o_')) { const l = []; c.traverse(m => { if (m.isMesh) l.push(m); }); objets.set(c.name.slice(2), { o: c, l }); }
    // les globes : éteints le jour, allumés la nuit
    for (const [k, [x, y, z, l, h, r]] of Object.entries(plan.ecrans)) { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / l); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(l, h), new T.MeshBasicMaterial({ map: t, fog: false })); m.position.set(x, z + h / 2, -y); m.rotation.y = r * Math.PI / 180; m.userData.id = k; G.add(m); ecrans[k] = { c, t, m }; objets.get(k).l.push(m); }
    const [hx, hy, hz, he] = plan.horloge, noir = new T.MeshBasicMaterial({ color: 0x15130f, fog: false }); for (const s of [-1, 1]) { const f = new T.Group(); f.position.set(hx, hz, -hy + s * (he + .004)); f.rotation.y = s > 0 ? 0 : Math.PI; G.add(f); const h = [[.026, .24], [.017, .34]].map(([w, l]) => { const p = new T.Mesh(new T.PlaneGeometry(w, l), noir); p.geometry.translate(0, l / 2 - .05, 0); f.add(p); return p; }); h[1].position.z = .004; aig.push(h); }
    dessinerPlan(); ecrire('Au dépôt'); eclairer(nuit, teinte); heure(); G.updateMatrixWorld(true);
  }
  // ---------- ce que le jeu écrit : le tableau, le plan, l'heure de La Réunion
  let dit = ''; function ecrire(etat) { if (!ecrans.tableau || dit === etat) return; dit = etat; const { c, t } = ecrans.tableau, g = c.getContext('2d'), W = c.width, H = c.height; g.fillStyle = '#1b2226'; g.fillRect(0, 0, W, H); g.fillStyle = '#f2b632'; g.font = '700 50px system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText('DÉPARTS', 34, 48); g.textAlign = 'right'; g.fillText('TI TRAIN', W - 34, 48);
    [['Le tunnel', etat], ['Le pont de la Jamaïque', etat === 'Au dépôt' ? 'Sur demande' : 'Même train'], ['Retour à Saint-Denis', 'Même train']].forEach(([a, b], i) => { const y = 118 + i * 88; g.fillStyle = i % 2 ? '#1b2226' : '#263137'; g.fillRect(16, y - 38, W - 32, 78); g.fillStyle = '#f6f1e2'; g.font = '600 46px system-ui,sans-serif'; g.textAlign = 'left'; g.fillText(a, 34, y + 2); g.textAlign = 'right'; g.fillStyle = !i && etat === 'À quai' ? '#8fe08a' : '#f2d58a'; g.fillText(b, W - 34, y + 2); }); g.textAlign = 'left'; t.needsUpdate = true; }
  function dessinerPlan() { const { c, t } = ecrans.plan, g = c.getContext('2d'), W = c.width, H = c.height, P = [...[...((o.ligne.est || {}).voie || [])].reverse().map(p => [p[0], p[1]]), ...o.ligne.voie.map(p => [p[0], p[2]])]; g.fillStyle = '#f1e8cf'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8c7a55'; g.lineWidth = 4; g.strokeRect(14, 14, W - 28, H - 28);
    const X = P.map(p => p[0]), a = Math.cos(.30), s = Math.sin(.30), Q = P.map(p => [p[0] * a - p[1] * s, p[0] * s + p[1] * a]), x0 = Math.min(...Q.map(q => q[0])), x1 = Math.max(...Q.map(q => q[0])), z0 = Math.min(...Q.map(q => q[1])), z1 = Math.max(...Q.map(q => q[1])), k = Math.min((W - 170) / (x1 - x0), (H - 330) / (z1 - z0)), ou = ([x, z]) => [W / 2 + (x - (x0 + x1) / 2) * k, H / 2 + 24 + (z - (z0 + z1) / 2) * k], tr = (x, z) => ou([x * a - z * s, x * s + z * a]);
    g.fillStyle = '#c4dde0'; g.beginPath(); Q.forEach((q, i) => { const [u, v] = ou(q); i ? g.lineTo(u, v - 14) : g.moveTo(u, v - 14); }); const e0 = ou(Q[Q.length - 1]), e1 = ou(Q[0]); g.lineTo(18, e0[1] - 14); g.lineTo(18, 18); g.lineTo(W - 18, 18); g.lineTo(W - 18, e1[1] - 14); g.fill();
    g.fillStyle = '#23404a'; g.font = '700 46px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('LA LIGNE DU TI TRAIN', W / 2, 76); g.font = 'italic 34px Georgia,serif'; g.fillText('océan Indien', W / 2, 124);
    for (const [l, d, co] of [[9, [], '#4a2f22'], [5, [10, 9], '#f1e8cf']]) { g.strokeStyle = co; g.lineWidth = l; g.setLineDash(d); g.beginPath(); Q.forEach((q, i) => { const p = ou(q); i ? g.lineTo(...p) : g.moveTo(...p); }); g.stroke(); } g.setLineDash([]);
    const N = [[o.ligne.bouche[0], o.ligne.bouche[2], 'Le tunnel', 1, 'left'], [0, -15, 'Saint-Denis', -1, 'center'], [3466, -2479, 'Pont de la Jamaïque', 1, 'center']]; const f = P[0]; N.push([f[0], f[1], 'Le Chaudron', -1, 'right']);
    N.forEach(([x, z, n, c_, al], i) => { const [u, v] = tr(x, z); g.fillStyle = i === 1 ? '#b8322c' : '#23404a'; g.beginPath(); g.arc(u, v, i === 1 ? 17 : 12, 0, 7); g.fill(); g.font = (i === 1 ? '700 40px' : '600 34px') + ' system-ui,sans-serif'; g.textAlign = al; g.fillText(n, al === 'left' ? Math.max(34, u - 12) : al === 'right' ? Math.min(W - 34, u + 12) : u, v + (c_ > 0 ? 54 : -36)); }); g.fillStyle = '#6b5c3c'; g.font = '26px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('Tracé relevé sur les photos aériennes de l’IGN', W / 2, H - 38); t.needsUpdate = true; }
  function heure(ms = Date.now()) { const d = new Date(ms + 4 * 36e5), m = d.getUTCMinutes() + d.getUTCSeconds() / 60, h = d.getUTCHours() % 12 + m / 60; for (const [a, b] of aig) { a.rotation.z = -h * Math.PI / 6; b.rotation.z = -m * Math.PI / 30; } }
  function eclairer(n, c) { nuit = n; teinte = c; for (const m of mats) { const l = LM[n ? 1 : 0]; if (m.lightMap !== l) { m.lightMap = l; m.needsUpdate = true; } m.color.copy(m.userData.base).multiply(teinte); if (m.name === 'opaline') { m.lightMap = n ? null : l; m.needsUpdate = true; if (n) m.color.setRGB(1, .86, .62); } } for (const k in ecrans) ecrans[k].m.material.color.setScalar(n ? .62 : .86).multiply(teinte); }
  // ---------- marcher
  const libre = (a, b, r = .24) => { if (Math.abs(a) > 20.6) return false; for (const [x0, y0, x1, y1] of plan.murs) { const dx = a - cl(a, x0, x1), dy = -b - cl(-b, y0, y1); if (dx * dx + dy * dy < r * r) return false; } return true; };
  const cote = () => -J.b > 8.5 ? 'quai' : -J.b < .75 && Math.abs(J.a) < 7.6 ? 'rue' : null;
  function avancer(dt, tourne, avant, vite) { J.cap -= tourne * dt * 2.1; const v = (vite ? 3 : 1.7) * cl(avant, -.6, 1); let d = v * dt; const n = Math.max(1, Math.ceil(Math.abs(d) / .08)); d /= n; for (let i = 0; i < n; i++) { const x = Math.sin(J.cap) * d, z = Math.cos(J.cap) * d; if (libre(J.a + x, J.b + z)) { J.a += x; J.b += z; } else if (libre(J.a + x, J.b)) J.a += x; else if (libre(J.a, J.b + z)) J.b += z; else break; }
    J.pas = Math.abs(v) > .1 ? J.pas + dt * 7 : 0; if (flash && (flash.t -= dt) <= 0) eteindre(); return cote(); }
  const eteindre = () => { if (flash) { for (const m of flash.m) if (m.userData.base) m.color.copy(m.userData.base).multiply(teinte); flash = null; } };
  const regarder = (dx, dy) => { J.cap -= dx * .006; J.pitch = cl(J.pitch - dy * .004, -.95, .8); };
  const piece = () => J.a < -16.1 ? 'Le bureau du chef de gare' : J.a < -7.7 ? 'La salle des bagages' : J.a > 16.1 ? 'La salle d’attente, 1re classe' : J.a > 7.7 ? 'La salle d’attente, 2e classe' : 'Le hall de la gare';
  // l'œil et le regard, dans la scène de celui qui appelle
  const v0 = new T.Vector3(), v1 = new T.Vector3(); function camera(cam) { const y = 1.60 + Math.abs(Math.sin(J.pas)) * .02, p = J.pitch; G.updateWorldMatrix(true, false); v0.set(J.a, y, J.b); v1.set(J.a + Math.sin(J.cap) * Math.cos(p), y + Math.sin(p), J.b + Math.cos(J.cap) * Math.cos(p)); G.localToWorld(v0); G.localToWorld(v1); cam.position.copy(v0); cam.up.set(0, 1, 0); cam.lookAt(v1); return { oeil: v0, vers: v1 }; }
  // ---------- toucher
  const ray = new T.Raycaster(), nd = new T.Vector2();
  function toucher(cam, x, y) { nd.set(x * 2 - 1, 1 - y * 2); cam.updateMatrixWorld(); ray.setFromCamera(nd, cam); ray.near = 0; ray.far = 9 * un; const h = ray.intersectObject(G, true).find(i => i.object.material.name !== 'verre'); if (!h) return null; let q = h.object, id = null; for (; q && q !== G; q = q.parent) { if (q.userData.id) { id = q.userData.id; break; } const n = /^o_([a-z]+)/.exec(q.name); if (n) { id = n[1]; break; } } if (!id || !FICHES[id]) return null;
    eteindre(); flash = { t: .5, m: [...new Set(objets.get(id).l.map(m => m.material))] }; for (const m of flash.m) if (m.userData.base) m.color.multiplyScalar(1.45); return id; }
  // en sortant, tout est rendu (carte graphique et page) : l'intérieur se relit si l'on revient. Une tablette n'a pas la place de garder la ville et la gare
  function liberer() { if (!plan) return; eteindre(); const v = new Set(LM); G.traverse(m => { if (!m.isMesh) return; m.geometry.dispose(); if (m.material.map) v.add(m.material.map); m.material.dispose(); }); v.forEach(t => { const d = t.source && t.source.data; t.dispose(); if (d && d.close) d.close(); }); G.clear(); mats.length = aig.length = 0; LM = []; objets.clear(); for (const k in ecrans) delete ecrans[k]; dit = ''; plan = null; charge = null; }
  return { G, J, FICHES, liberer, ecrans, objets, charger: () => charge || (charge = charger().catch(e => { charge = null; throw e; })), get plan() { return plan; }, avancer, regarder, piece, camera, toucher, eclairer, heure, ecrire, libre, cote,
    placer(c) { if (c === 'quai') { J.a = 0; J.b = -7.2; J.cap = 0; } else { J.a = 0; J.b = -1.9; J.cap = Math.PI; } J.pitch = .02; J.pas = 0; },
    pres(n) { const x = J.a, v = -J.b; return n === 'guichet' ? x > -4.8 && x < -2.6 && v > 1.4 && v < 4.4 : n === 'composteur' ? Math.hypot(x - 1.5, v - 7) < 1.5 : n === 'quai' ? Math.abs(x) < 7.6 && v > 5.4 : false; } };
}
