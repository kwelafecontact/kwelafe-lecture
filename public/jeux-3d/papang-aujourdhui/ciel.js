// Le ciel animé de Saint-Denis (1er janvier 2027) : deux avions de balade à hélice partent de l'aéroport, vont vers les montagnes et reviennent ;
// l'hélicoptère de la gendarmerie patrouille et celui du SAMU fait des secours. Trajets et missions imaginés : ce ne sont ni des vols ni des interventions réels.
// La scène compte en kilomètres, le vol en mètres.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, tour = a => Math.atan2(Math.sin(a), Math.cos(a));
// [latitude, longitude, altitude voulue en mètres, vitesse en km/h]. Le premier point est le seuil de piste, le dernier le bout de la course à l'atterrissage.
const PISTE = [[-20.8921, 55.5347], [-20.88599, 55.50464]];                  // la piste 12/30, seuils du plan du labo Aéroport ; décollage et atterrissage vers l'ouest-nord-ouest
export const LIGNES = {
  'avion-haut': [[-20.8825, 55.4880, 160, 150], [-20.868, 55.470, 300, 180], [-20.873, 55.447, 420, 180], [-20.897, 55.430, 750, 190], [-20.945, 55.415, 1700, 190], [-21.030, 55.420, 2500, 190], [-21.095, 55.470, 3350, 190], [-21.075, 55.520, 2700, 200], [-21.020, 55.545, 1900, 200], [-20.965, 55.615, 900, 200], [-20.920, 55.610, 500, 180], [-20.900, 55.565, 230, 150]],
  'avion-bas': [[-20.8825, 55.4880, 140, 160], [-20.872, 55.470, 280, 190], [-20.874, 55.448, 300, 170], [-20.884, 55.432, 380, 170], [-20.905, 55.432, 800, 180], [-20.925, 55.455, 1150, 180], [-20.915, 55.485, 800, 180], [-20.892, 55.470, 380, 170], [-20.876, 55.452, 300, 170], [-20.868, 55.480, 380, 180], [-20.878, 55.545, 400, 190], [-20.897, 55.558, 260, 150]],
};
const NOMS = Object.keys(LIGNES);

export function creerCiel(o) {
  const { T, sc, cam, xz, sol } = o, metres = (la, lo) => xz(la, lo).map(v => v * 1000), terre = (x, z) => Math.max(0, sol(x / 1000, z / 1000)) * 1000;
  const [d0, d1] = PISTE.map(p => metres(...p)), axe = Math.atan2(d1[0] - d0[0], d1[1] - d0[1]), longueur = Math.hypot(d1[0] - d0[0], d1[1] - d0[1]);
  const eclat = new T.SpriteMaterial({ color: 0xffffff, depthWrite: false, sizeAttenuation: false, fog: false });
  const avions = NOMS.map((nom, i) => ({ nom, route: LIGNES[nom].map(([la, lo, y, v]) => { const [x, z] = metres(la, lo); return { x, z, y, v: v / 3.6 }; }), groupe: null, x: 0, y: 0, z: 0, cap: axe, v: 0, roulis: 0, tangage: 0, k: 0, phase: 'sol', attente: 0, son: null, i }));
  const sur = a => { a.x = d0[0]; a.z = d0[1]; a.y = terre(a.x, a.z); a.v = 0; a.cap = axe; a.k = 0; a.phase = 'course'; a.attente = 0; };
  // le premier décolle tout de suite ; le second est déjà en l'air au-dessus de la ville : le ciel n'attend personne
  sur(avions[0]); { const a = avions[1], p = a.route[2]; a.x = p.x; a.z = p.z; a.y = p.y; a.k = 3; a.v = p.v; a.phase = 'vol'; a.cap = Math.atan2(a.route[3].x - p.x, a.route[3].z - p.z); }
  let lecture = null;
  function charger() { return lecture || (lecture = Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')]).then(([{ GLTFLoader }, { MeshoptDecoder }]) => { const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
    return Promise.all(avions.map(a => fetch('aeronefs/' + a.nom + '.wav').then(r => { if (!r.ok) throw new Error(a.nom + ' ' + r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, non) => L.parse(b.slice(44), '', ok, non))).then(g => {
      const G = new T.Group(), modele = g.scene; G.scale.setScalar(.001); G.rotation.order = 'YXZ'; const pres = new T.Group(); let loin = null;
      for (const c of [...modele.children]) { if (c.name === 'corps_loin') loin = c; else pres.add(c); }
      G.add(pres); if (loin) { G.add(loin); loin.visible = false; }
      G.traverse(x => { if (x.isMesh) { x.castShadow = false; x.receiveShadow = false; if (/vitre/.test(x.material.name)) { x.material.transparent = true; x.material.opacity = .42; x.material.depthWrite = false; } } });
      const feu = new T.Sprite(eclat); feu.scale.setScalar(.004); feu.position.set(0, 3, -4); feu.visible = false; G.add(feu); sc.add(G);
      Object.assign(a, { groupe: G, pres, loin, helice: pres.getObjectByName('helice'), helice_vitre: null, feu }); }))); }).catch(e => { console.warn('avions', e); lecture = null; })); }

  function voler(a, dt) {
    if (a.phase === 'course') { a.v = Math.min(36, a.v + 3.2 * dt); a.x += Math.sin(axe) * a.v * dt; a.z += Math.cos(axe) * a.v * dt; a.y = terre(a.x, a.z); a.cap = axe; a.roulis = 0; if (a.v > 31 && Math.hypot(a.x - d0[0], a.z - d0[1]) > 420) { a.phase = 'vol'; a.k = 0; } a.tangage = a.v > 28 ? .09 : 0; return; }
    if (a.phase === 'roule') { a.v = Math.max(0, a.v - 3.4 * dt); a.x += Math.sin(axe) * a.v * dt; a.z += Math.cos(axe) * a.v * dt; a.y = terre(a.x, a.z); a.cap = axe; a.roulis = a.tangage = 0; if (a.v === 0) { a.phase = 'attente'; a.attente = 18 + a.i * 9; } return; }
    if (a.phase === 'attente') { if ((a.attente -= dt) < 0) sur(a); return; }
    // en vol : vers le point suivant ; à la fin, l'axe de la piste, une pente douce, puis l'arrondi
    const fin = a.phase === 'finale'; let cx, cz, alt, vit;
    if (fin) { const s = (a.x - d0[0]) * Math.sin(axe) + (a.z - d0[1]) * Math.cos(axe), vise = Math.min(longueur, s + 260); cx = d0[0] + Math.sin(axe) * vise; cz = d0[1] + Math.cos(axe) * vise; alt = terre(d0[0], d0[1]) + Math.max(0, -s) * .075 + 1.5; vit = s > -400 ? 33 : 42; if (s > 60 && a.y - terre(a.x, a.z) < 2.5) { a.phase = 'roule'; return; } }
    else { const p = a.route[a.k]; cx = p.x; cz = p.z; alt = p.y; vit = p.v; const d = Math.hypot(cx - a.x, cz - a.z); if (d < Math.max(260, a.v * 7)) { if (++a.k >= a.route.length) { a.phase = 'finale'; a.k = a.route.length - 1; } } }
    const e = tour(Math.atan2(cx - a.x, cz - a.z) - a.cap), vire = clamp(e * .9, -.16, .16); a.cap += vire * dt; a.roulis += (-vire * 2.6 - a.roulis) * Math.min(1, dt * 1.6);
    // jamais dans la montagne : on regarde le relief devant soi
    let haut = alt; if (!fin && a.k > 0) for (const t of [0, 4, 9, 15]) haut = Math.max(haut, terre(a.x + Math.sin(a.cap) * a.v * t, a.z + Math.cos(a.cap) * a.v * t) + 220);
    const monte = clamp((haut - a.y) * .25, fin ? -6 : -9, a.k > 3 ? 14 : 9); a.v += (vit - a.v) * Math.min(1, dt * .4); a.y += monte * dt; a.x += Math.sin(a.cap) * a.v * dt; a.z += Math.cos(a.cap) * a.v * dt; a.y = Math.max(a.y, terre(a.x, a.z) + (fin ? 0 : 8)); a.tangage += (Math.atan2(monte, Math.max(20, a.v)) - a.tangage) * Math.min(1, dt * 1.5);
  }
  function maj(dt) {
    for (const a of avions) { voler(a, dt); }
    if (!lecture) charger();
    const cx = cam.position.x * 1000, cy = cam.position.y * 1000, cz = cam.position.z * 1000, sons = o.sonOui() && !document.hidden;
    for (const a of avions) { const G = a.groupe; if (!G) continue;
      const D = Math.hypot(cx - a.x, cy - a.y, cz - a.z); G.visible = D < 16000 && a.phase !== 'attente'; if (G.visible) { G.position.set(a.x / 1000, (a.y + .05) / 1000, a.z / 1000); G.rotation.set(-a.tangage, a.cap, a.roulis);
        const pres = D < 260 || !a.loin; a.pres.visible = pres; if (a.loin) a.loin.visible = !pres; if (a.helice) a.helice.rotation.z += dt * (a.phase === 'attente' ? 0 : 47);
        a.feu.visible = D > 350 && (performance.now() / 1000 + a.i * .6) % 1.3 < .09; }
      // le bruit de l'hélice, seulement quand l'avion passe assez près
      if (sons && G.visible && D < 1100 && o.son) { a.son = a.son || o.son({ fichier: 'aeronefs/helice.mp3', marge: .1 }); a.son.demarrer(); }
      if (a.son) a.son.maj(dt, { regime: 1, charge: .3 }, D, false, sons && G.visible && D < 1100 ? .32 : 0);
    }
  }
  return { maj, avions, charger, metres };
}
