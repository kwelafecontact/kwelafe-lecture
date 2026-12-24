// Ma fèrm péi · Kwélafé Production : le monde 3D (terrain, bâtiments, parcelles, animaux, météo, jour et nuit)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Champ, recolte, actif } from './cultures.js';
import { Lot, modeleCulture, modeleObjet, modeleAnimal, modelePaille, alea, textureLueur,
  decorKaz, decorCase, decorMagasin, decorUsine, decorMarche, fruitsEtal, decorGrenier, decorCloture, decorChemin, decorLampadaire,
  decorPalmier, decorBananier, decorArbreFeuillu, decorBuisson, decorRocher, decorPont, decorCheminee, decorMontagne, decorVoilier, modeleLampeLueur } from './modeles.js';
import { NB_PARCELLES } from './donnees.js';
import { Flore } from './flore.js';
import { Betes } from './betes.js';
import { Decor, FUMEE } from './decor.js';

export const PAS = 2.5, TAILLE = 2.0;
export const POS_PARCELLE = i => ({ x: ((i % 5) - 2) * PAS + 0.5, z: (Math.floor(i / 5) - 1.5) * PAS + 1.0 });
export const ENCLOS = { x1: -12.6, x2: -7.2, z1: -6.0, z2: 2.5 };
export const MARE = { x: 10.8, z: 5.2, r: 2.5 };

const hauteurTerrain = (x, z) => {
  const u = (-x - z) / Math.SQRT2, v = (x - z) / Math.SQRT2;       // u : vers le fond (montagnes) ; v : vers la droite de l'écran
  let h = 0;
  if (u > 15) h += Math.pow((u - 15) / 8, 1.6) * 2.4;
  if (u < -13) h -= Math.pow((-13 - u) / 5, 1.5) * 0.9;
  const dv = Math.abs(v) - 22; if (dv > 0) h -= dv * 0.35;
  h += (Math.sin(x * 0.31) * Math.cos(z * 0.27) + Math.sin(x * 0.13 + z * 0.17)) * 0.08 * Math.min(1, Math.max(0, (Math.hypot(x, z) - 14) / 6));
  return h;
};

export class Monde {
  constructor(canvas) {
    this.canvas = canvas;
    this.R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.R.outputColorSpace = THREE.SRGBColorSpace;
    this.R.toneMapping = THREE.ACESFilmicToneMapping; this.R.toneMappingExposure = 1.05;
    this.R.shadowMap.enabled = true; this.R.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(30, 1, 1, 400);
    this.cible = new THREE.Vector3(0.5, 0, 0.5); this.zoom = 1.12; this.aff = { x: 0, z: 0 };
    this.az = Math.PI / 4; this.el = 0.93;
    this.t = 0; this.heureJeu = 9; this.meteoNom = 'beau'; this.vent = 0.3;
    this.parcelles = []; this.animaux = []; this.pick = []; this.fx = [];
    this.raycaster = new THREE.Raycaster(); this.raycaster.layers.set(1);
    this.v = new THREE.Vector3();
  }

  // ---------------------------------------------------------------- construction
  construire() {
    const sc = this.scene;
    sc.fog = new THREE.Fog(0xcfe8f4, 70, 230);
    // ciel
    const ciel = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { haut: { value: new THREE.Color('#4aa8ec') }, bas: { value: new THREE.Color('#dff1f8') } },
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 haut; uniform vec3 bas; varying float h; void main(){ gl_FragColor = vec4(mix(bas, haut, smoothstep(-0.05, 0.55, h)), 1.);\n#include <colorspace_fragment>\n}',
    }));
    ciel.renderOrder = -10; sc.add(ciel); this.ciel = ciel;
    // lumières
    this.hemi = new THREE.HemisphereLight(0xdcefff, 0x8a7a50, 1.5); sc.add(this.hemi);
    this.soleil = new THREE.DirectionalLight(0xfff0d0, 2.4);
    this.soleil.position.set(-14, 22, 10);
    this.soleil.castShadow = true; this.soleil.shadow.mapSize.set(1536, 1536);
    const sh = this.soleil.shadow.camera; sh.left = -20; sh.right = 20; sh.top = 20; sh.bottom = -20; sh.near = 5; sh.far = 70;
    this.soleil.shadow.bias = -0.0006; this.soleil.shadow.normalBias = 0.04;
    sc.add(this.soleil); sc.add(this.soleil.target);

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.mat = mat;
    const ajout = (g, ombre = true, recoit = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = ombre; m.receiveShadow = recoit; sc.add(m); return m; };

    // terrain
    const N = 110, taille = 150, tg = new THREE.PlaneGeometry(taille, taille, N, N); tg.rotateX(-Math.PI / 2);
    const p = tg.attributes.position, cs = new Float32Array(p.count * 3), R = alea(4), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = hauteurTerrain(x, z); p.setY(i, h);
      const u = (-x - z) / Math.SQRT2, n = (Math.sin(x * 0.7) * Math.cos(z * 0.6) + Math.sin(x * 0.21 + z * 0.33)) * 0.5;
      if (h < -0.12) c.set('#e8d9a8'); else if (h < 0.05 && (u < -12 || Math.abs((x - z) / Math.SQRT2) > 21)) c.set('#d8c890');
      else { c.set(n > 0.2 ? '#6fb246' : n > -0.2 ? '#62a83c' : '#79bc4c'); if (u > 14) c.lerp(new THREE.Color('#3f8a3a'), Math.min(1, (u - 14) / 12)); if (u > 24) c.lerp(new THREE.Color('#6a7a48'), Math.min(0.6, (u - 24) / 30)); }
      const v = 0.94 + R() * 0.1; cs[i * 3] = c.r * v; cs[i * 3 + 1] = c.g * v; cs[i * 3 + 2] = c.b * v;
    }
    tg.setAttribute('color', new THREE.BufferAttribute(cs, 3)); tg.computeVertexNormals();
    const terrain = new THREE.Mesh(tg, mat); terrain.receiveShadow = true; sc.add(terrain);
    // mer
    const mer = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2fa6d6, transparent: true, opacity: 0.92 }));
    mer.position.y = -0.4; sc.add(mer); this.mer = mer;

    // décor fixe, fusionné par familles
    const D = new Lot(); // D.l reçoit des géométries déjà fusionnées
    // chemins
    decorChemin(D, [
      [-1, -4.65, 21, 1.3], [-0.55, 6.85, 17.9, 1.2], [-6.9, 1.1, 1.2, 12.4], [7.9, 1.1, 1.2, 12.4],
      [-1, -7.2, 1.5, 3.6], [-8.8, 7.6, 1.3, 1.4], [9.4, -2.3, 3.0, 1.2],
    ]);
    const kazSimple = new Lot(); decorKaz(kazSimple, -1, -9.2, 0, 1.15); this.kazSimple = kazSimple;
    decorCheminee(D, -34, -30);
    // clôtures : enclos des animaux, bord des champs
    decorCloture(D, [[ENCLOS.x1, ENCLOS.z1, ENCLOS.x2, ENCLOS.z1], [ENCLOS.x2, ENCLOS.z1, ENCLOS.x2, -1.6], [ENCLOS.x2, 0.2, ENCLOS.x2, ENCLOS.z2 + 0], [ENCLOS.x1, ENCLOS.z2, ENCLOS.x2, ENCLOS.z2]]);
    decorCloture(D, [[-5.9, -3.95, 7.0, -3.95], [-5.9, 6.0, 7.0, 6.0], [-5.9, -3.95, -5.9, 6.0], [7.0, -3.95, 7.0, 6.0]], '#b08048');
    // lampadaires
    this.lampes = [[-6.9, -4.6], [7.9, -4.6], [-6.9, 6.8], [7.9, 6.8], [-2.2, -6.2], [0.2, -6.2], [-6.9, 1.2], [7.9, 1.2], [3.2, 6.8], [-3, 6.8]];
    this.lampes.forEach(([x, z]) => decorLampadaire(D, x, z));
    // montagnes lointaines, volcan et sommets
    decorMontagne(D, -46, -48, 30, 20, '#4f7a48'); decorMontagne(D, -72, -22, 38, 24, '#5a7f56'); decorMontagne(D, -20, -78, 34, 24, '#4a7448', false, true);
    decorMontagne(D, -85, -70, 46, 28, '#6a8a62'); decorMontagne(D, 26, -74, 28, 22, '#527c4c'); decorMontagne(D, -96, 6, 30, 20, '#5a8052');
    const g = D.fin();
    this.decor = ajout(g, true, true);

    // pick mare
    const pm = new THREE.Mesh(new THREE.CylinderGeometry(MARE.r + 0.6, MARE.r + 0.6, 0.4, 16), new THREE.MeshBasicMaterial()); pm.position.set(MARE.x, 0.1, MARE.z); pm.layers.set(1); pm.userData.cible = { type: 'mare' }; sc.add(pm); this.pick.push(pm);
    // voilier au loin
    const vl = new Lot(); decorVoilier(vl, 0, 0, 0); this.voilier = ajout(vl.l[0], false, false); this.voilier.position.set(36, -0.3, 34); this.voilier.scale.setScalar(2.2);

    // lueurs des lampes (nuit)
    const tex = textureLueur(THREE, 64);
    this.lueurs = this.lampes.map(([x, z]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffd070, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x - 0.06, 1.32, z - 0.06); s.scale.setScalar(2.2); sc.add(s); return s; });
    // fumée de l'atelier
    this.fumee = []; const tf = textureLueur(THREE, 32);
    for (let k = 0; k < 8; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tf, color: 0xe8e8e8, transparent: true, opacity: 0.5, depthWrite: false })); s.userData.k = k / 8; sc.add(s); this.fumee.push(s); }
    this.texLueur = tex;

    // flore, fleurs et kaz des labos du Directeur d'effets
    this.decorVrai = new Decor(this, hauteurTerrain, MARE); this.fumeeEn = [-8.1, 3.6, 8.5];
    this.flore = new Flore(this, hauteurTerrain, alea); this.flore.construire();
    this.chargerLabos();
    this.construireParcelles(); this.construireAnneau(); this.construirePluie(); this.construireParticules(); this.construirePaille();
    this.iconeR = null;
  }

  /** Bâtiments, mare et galets dessinés par le code : seulement si modeles/ferme.glb ne se charge pas, ou avec ?photos=0. */
  ancienDecor() {
    const sc = this.scene, D = new Lot(), ajout = (g, ombre = true) => { const m = new THREE.Mesh(g, this.mat); m.castShadow = ombre; m.receiveShadow = true; sc.add(m); return m; };
    decorCase(D, -13.3, -3.0, Math.PI / 2, 1.0); decorMagasin(D, 11.5, -5.5, 0); decorMarche(D, 10.4, -1.0, Math.PI / 2); decorUsine(D, -9.6, 9.0, 0); decorGrenier(D, 5.6, -8.3);
    [[8.4, 8.1, 1.2], [13.5, 8.8, 0.9], [-8.2, -7.4, 0.8], [14.2, 3.8, 1], [8.5, 2.7, 0.8]].forEach(([x, z, s], k) => decorRocher(D, x, z, s, k)); ajout(D.fin());
    const eau = new THREE.MeshLambertMaterial({ color: 0x3fb4e8, transparent: true, opacity: 0.9 });
    const mare = new THREE.Mesh(new THREE.CircleGeometry(MARE.r, 28).rotateX(-Math.PI / 2), eau); mare.position.set(MARE.x, 0.03, MARE.z); sc.add(mare);
    const ruisseau = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 9).rotateX(-Math.PI / 2), eau); ruisseau.position.set(MARE.x, 0.03, MARE.z + 6.2); sc.add(ruisseau);
    const bord = new Lot();
    for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2; bord.add('sph0', k % 2 ? '#9a9aa2' : '#80808a', MARE.x + Math.cos(a) * (MARE.r + 0.15), 0.05, MARE.z + Math.sin(a) * (MARE.r + 0.15), { sx: 0.24, sy: 0.14, sz: 0.24, ry: k }); }
    for (let k = 0; k < 5; k++) bord.add('cyl12', '#4a9a3a', MARE.x + Math.cos(k * 2) * 1.2, 0.05, MARE.z + Math.sin(k * 2) * 1.2, { sx: 0.28, sy: 0.02, sz: 0.28 });
    ajout(bord.fin(), false);
    const pontLot = new Lot(); decorPont(pontLot, MARE.x, MARE.z + 6.8, Math.PI / 2); ajout(pontLot.l[0]);
  }

  chargerLabos() {
    const base = new URL('.', document.baseURI).href;
    this.flore.charger(base, ok => { if (!ok) { const g = this.kazSimple.fin(); const m = new THREE.Mesh(g, this.mat); m.castShadow = true; m.receiveShadow = true; this.scene.add(m); } }).catch(() => {});
  }

  /** Les cultures en photos du Directeur ; sans elles (?photos=0 ou image absente), les anciennes plantes dessinées. */
  chargerCultures() {
    this.champ = new Champ(this.scene);
    const vrai = actif && window.KwFX_RESERVE && window.KwReserveCatalogue, R = vrai && KwFX_RESERVE.creer({ THREE, GLTFLoader, base: '../commun/reserve/' });
    this.arbresPrets = Promise.all([this.flore.vraisArbres(R || null), this.etal(R || null), this.oiseau(R || null), this.vraiDecor()]).then(l => { this.frichesVraies = !!(this.flore.photos && this.decorVrai.pret); if (this.decorVrai.friches) this.decorVrai.friches.visible = this.frichesVraies; this.parcelles.forEach((o, i) => this.friche(i, o.etat === 'verrou')); return l; });
    return this.champ.charger().catch(e => console.warn('Cultures dessinées (repli) : ' + (e && e.message))).then(() => { this.champLu = true; if (this.champ.pret) { this._ic = {}; this._bc = {}; } this.parcelles.forEach((o, i) => { if (o.culture) this.poserCulture(i, o.culture, o.stade); }); return this.champ.pret; });
  }
  async vraiDecor() {
    try { await this.decorVrai.charger(new URL('.', document.baseURI).href); this.decorVrai.galetsFriche(this.parcelles); this.fumeeEn = FUMEE; return true; }
    catch (e) { if (actif) console.warn('Décor dessiné (repli) : ' + (e && e.message)); this.ancienDecor(); return false; }
  }
  /** Les herbes et les galets d'une parcelle à défricher. */
  friche(i, la) {
    const o = this.parcelles[i], F = this.flore && this.flore.photos; o.friche.visible = la && this.frichesVraies === false;
    if (!this.frichesVraies) return; this.decorVrai.friche(i, la); this.flore.herbes(F, i, o, la);
  }
  /** Les fruits de l'étal du marché : ceux de la réserve commune, en tas ; des boules si elle manque. */
  async etal(R) {
    const G = new THREE.Group(); G.rotation.y = Math.PI / 2; this.scene.add(G);
    try {
      if (!R) throw new Error('réserve absente');
      G.position.set(10.75, 0, -1.0); const T = [['tomate', 0.12, 1], ['mangue', 0.15, 1], ['chouchou', 0.15, 1], ['letchi', 0.09, 1]], O = new THREE.Object3D(), P = await Promise.all(T.map(t => R.piece(t[0])));
      T.forEach(([nom, taille, mur], k) => {
        const p = P[k], g = p.geometrie({ mur, leger: true }); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()), e = taille / Math.max(...p.info.taille), h = (g.boundingBox.max.y - g.boundingBox.min.y) * e / 2, n = 9, im = new THREE.InstancedMesh(g, p.matiere, n);
        for (let i = 0; i < n; i++) { const haut = i > 5, a = i * 2.39996, r = haut ? taille * 0.35 : taille * (i ? 0.85 : 0); O.rotation.set((i % 3 - 1) * 0.25, a, 0); O.scale.setScalar(e); O.position.copy(c).multiplyScalar(-e).applyEuler(O.rotation).add(new THREE.Vector3(-0.7 + k * 0.46 + Math.cos(a) * r, 0.66 + h + (haut ? h * 1.4 : 0), 0.1 + Math.sin(a) * r * 1.2)); O.updateMatrix(); im.setMatrixAt(i, O.matrix); }
        im.castShadow = true; im.name = 'etal ' + nom; im.computeBoundingSphere(); G.add(im);
      }); return true;
    } catch (e) { G.clear(); G.position.set(10.4, 0, -1.0); const l = new Lot(); fruitsEtal(l); G.add(new THREE.Mesh(l.fin(), this.mat)); return false; }
  }
  construireParcelles() {
    const sc = this.scene, sol = new THREE.BoxGeometry(TAILLE, 0.14, TAILLE).translate(0, 0.02, 0);
    this.sols = new THREE.InstancedMesh(sol, new THREE.MeshLambertMaterial({ color: 0xffffff }), NB_PARCELLES);
    this.sols.receiveShadow = true; this.sols.castShadow = false; sc.add(this.sols);
    // friche (parcelle verrouillée)
    const f = new Lot(), R = alea(3);
    for (let k = 0; k < 24; k++) f.add('cone', k % 2 ? '#5aa03a' : '#7ab94a', (R() - 0.5) * 1.8, 0, (R() - 0.5) * 1.8, { sx: 0.08, sy: 0.35 + R() * 0.35, sz: 0.08 });
    for (let k = 0; k < 5; k++) f.add('sph0', '#8a8a90', (R() - 0.5) * 1.6, 0.05, (R() - 0.5) * 1.6, { sx: 0.18, sy: 0.12, sz: 0.16, ry: k });
    f.add('sph1', '#3f8a3a', 0.5, 0.2, -0.4, { sx: 0.4, sy: 0.25, sz: 0.4 });
    const gfriche = f.fin(), mfriche = new THREE.MeshLambertMaterial({ vertexColors: true });
    const pg = new THREE.BoxGeometry(TAILLE, 0.6, TAILLE);
    for (let i = 0; i < NB_PARCELLES; i++) {
      const { x, z } = POS_PARCELLE(i);
      const o = { i, x, z, etat: 'verrou', culture: null, stade: 0 };
      o.friche = new THREE.Mesh(gfriche, mfriche); o.friche.position.set(x, 0.1, z); o.friche.rotation.y = i * 1.3; o.friche.castShadow = true; sc.add(o.friche);
      o.plante = new THREE.Mesh(modeleCulture('mais', 0), this.mat); o.plante.position.set(x, 0.1, z); o.plante.castShadow = true; o.plante.visible = false; sc.add(o.plante);
      const pk = new THREE.Mesh(pg, new THREE.MeshBasicMaterial()); pk.position.set(x, 0.3, z); pk.layers.set(1); pk.userData.cible = { type: 'parcelle', i }; sc.add(pk); this.pick.push(pk);
      this.parcelles.push(o); this.colorerSol(i, 'verrou');
    }
    this.sols.instanceMatrix.needsUpdate = true;
    this.parcelles.forEach((o, i) => { const m = new THREE.Matrix4().makeTranslation(o.x, 0, o.z); this.sols.setMatrixAt(i, m); });
  }
  colorerSol(i, etat) {
    const o = this.parcelles[i]; o.etat = etat;
    const c = new THREE.Color(etat === 'verrou' ? '#69a840' : etat === 'humide' ? '#5a3a20' : '#9a6a3c');
    this.sols.setColorAt(i, c); this.sols.instanceColor.needsUpdate = true;
    this.friche(i, etat === 'verrou');
  }
  poserCulture(i, id, stade, enterre = false) {
    const o = this.parcelles[i]; o.culture = id; o.stade = stade;
    if (!this.champLu) { o.plante.visible = false; return; }          // les photos arrivent : elles seront posées à la fin du chargement
    if (this.champ.pret) { this.champ.poser(i, id, stade, o.x, 0.09, o.z); return; }
    if (!id) { o.plante.visible = false; return; }
    o.plante.geometry = modeleCulture(id, stade); o.plante.visible = true; o.plante.scale.setScalar(1);
    o.plante.userData.pop = 0.35;
  }

  construireAnneau() {
    const g = new THREE.RingGeometry(1.0, 1.18, 32).rotateX(-Math.PI / 2);
    this.anneau = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.9, depthTest: false })); this.anneau.renderOrder = 5; this.anneau.visible = false; this.scene.add(this.anneau);
  }
  survol(cible, couleur = 0xfff0a0, rayon = 1.15) {
    if (!cible) { this.anneau.visible = false; return; }
    this.anneau.visible = true; this.anneau.position.set(cible.x, 0.2, cible.z); this.anneau.scale.setScalar(rayon); this.anneau.material.color.set(couleur);
  }

  // ---------------------------------------------------------------- animaux
  // Les bêtes sont celles de la Basse-cour (réserve commune) ; l'ancien dessin ne sert que si un fichier ne se charge pas.
  ajouterAnimal(slot, type) {
    const a = { slot, type, mesh: null, cx: 0, cz: 0, tx: 0, tz: 0, v: 0, pause: Math.random() * 2 };
    const pk = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), new THREE.MeshBasicMaterial()); pk.layers.set(1); pk.userData.cible = { type: 'animal', slot }; this.scene.add(pk); a.pick = pk; this.pick.push(pk);
    a.cx = ENCLOS.x2 - 1.5; a.cz = ENCLOS.z2 - 1.5; this.animaux.push(a);
    if (!this.betes) { this.betes = new Betes(ENCLOS); this.betesPretes = this.betes.charger(); }
    a.lecture = this.betesPretes.then(() => this.betes.poser(a, this.animaux, this.scene)).catch(e => { console.warn('Bête dessinée (repli) : ' + type, e && e.message); a.S = null; a.cap = undefined; this.dessiner(a); });
    this.betes.pret = false; a.lecture.then(() => { this.betes.pret = this.animaux.every(b => b.S || b.mesh); });
    return a;
  }
  dessiner(a) {
    const m = new THREE.Mesh(modeleAnimal(a.type), this.mat); m.castShadow = true; m.scale.setScalar(a.type === 'vache' ? 1.25 : a.type === 'cabri' ? 1.2 : 1.55);
    a.cx = ENCLOS.x1 + 0.8 + Math.random() * (ENCLOS.x2 - ENCLOS.x1 - 1.6); a.cz = ENCLOS.z1 + 0.8 + Math.random() * (ENCLOS.z2 - ENCLOS.z1 - 1.6);
    a.tx = a.cx; a.tz = a.cz; m.position.set(a.cx, 0, a.cz); this.scene.add(m); a.mesh = m;
  }
  animal(slot) { return this.animaux.find(a => a.slot === slot); }

  // ---------------------------------------------------------------- bulles (au-dessus des parcelles et des animaux)
  bulle(cle, canvas, x, y, z, echelle = 0.95) {
    let s = this.bulles && this.bulles[cle];
    this.bulles = this.bulles || {};
    if (!canvas) { if (s) s.visible = false; return; }
    if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); s.renderOrder = 6; this.scene.add(s); this.bulles[cle] = s; }
    if (s.userData.k !== canvas.dataset.k) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; if (s.material.map) s.material.map.dispose(); s.material.map = t; s.material.needsUpdate = true; s.userData.k = canvas.dataset.k; }
    s.position.set(x, y, z); s.scale.set(echelle * canvas.width / canvas.height, echelle, 1); s.visible = true; s.userData.y0 = y;
  }

  // ---------------------------------------------------------------- icônes rendues en 3D (barre, sac, bulles)
  icone(id, px = 96) {
    this._ic = this._ic || {};
    const k = id + px; if (this._ic[k]) return this._ic[k];
    const photo = recolte(id, px); if (photo) { photo.dataset.k = k + 'p'; photo.url = photo.toDataURL('image/png'); return (this._ic[k] = photo); }
    if (!this.iconeR) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      this.iconeR = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
      this.iconeR.outputColorSpace = THREE.SRGBColorSpace; this.iconeR.toneMapping = THREE.ACESFilmicToneMapping;
      this.iconeS = new THREE.Scene(); this.iconeS.add(new THREE.HemisphereLight(0xffffff, 0x887766, 2.2)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(-2, 3, 3); this.iconeS.add(d);
      this.iconeC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
    }
    const g = modeleObjet(id), m = new THREE.Mesh(g, this.mat); m.rotation.set(0.35, -0.6, 0);
    g.computeBoundingSphere(); const r = g.boundingSphere.radius * 1.05, c = g.boundingSphere.center;
    m.position.copy(c).multiplyScalar(-1).applyEuler(m.rotation);
    this.iconeC.left = -r; this.iconeC.right = r; this.iconeC.top = r; this.iconeC.bottom = -r; this.iconeC.updateProjectionMatrix(); this.iconeC.position.set(0, 0, 5); this.iconeC.lookAt(0, 0, 0);
    this.iconeS.add(m); this.iconeR.setSize(px, px, false); this.iconeR.render(this.iconeS, this.iconeC); this.iconeS.remove(m);
    const out = document.createElement('canvas'); out.width = out.height = px; out.getContext('2d').drawImage(this.iconeR.domElement, 0, 0, px, px);
    out.dataset.k = k; out.url = out.toDataURL('image/png');
    return (this._ic[k] = out);
  }
  canvasBulle(id, type = 'objet') {
    const k = 'b-' + type + '-' + id; this._bc = this._bc || {}; if (this._bc[k]) return this._bc[k];
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = 'rgba(255,250,236,.96)'; x.strokeStyle = type === 'eau' ? '#3a8ad0' : '#e0a020'; x.lineWidth = 7;
    x.beginPath(); x.arc(64, 60, 50, 0, 7); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(50, 104); x.lineTo(64, 124); x.lineTo(78, 104); x.fill(); x.beginPath(); x.moveTo(50, 104); x.lineTo(64, 124); x.lineTo(78, 104); x.stroke();
    x.fillStyle = 'rgba(255,250,236,.96)'; x.fillRect(52, 98, 24, 8);
    if (type === 'eau') { x.fillStyle = '#3a9ae6'; x.beginPath(); x.moveTo(64, 26); x.bezierCurveTo(90, 58, 92, 84, 64, 90); x.bezierCurveTo(36, 84, 38, 58, 64, 26); x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(54, 66, 7, 0, 7); x.fill(); }
    else if (type === 'nourrir') { x.drawImage(this.icone(id, 128), 24, 20, 80, 80); }
    else x.drawImage(this.icone(id, 128), 22, 18, 84, 84);
    c.dataset.k = k + (this.champ && this.champ.pret ? 'p' : ''); return (this._bc[k] = c);
  }
  etiquette(texte, couleur = '#fff6e0') {
    const k = 'e-' + texte; this._ec = this._ec || {}; if (this._ec[k]) return this._ec[k];
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
    x.fillStyle = 'rgba(70,42,20,.9)'; x.strokeStyle = '#f2d89a'; x.lineWidth = 5; x.beginPath(); x.roundRect(8, 8, 240, 80, 24); x.fill(); x.stroke();
    x.fillStyle = couleur; x.font = '800 40px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texte, 128, 50);
    c.dataset.k = k; return (this._ec[k] = c);
  }

  // ---------------------------------------------------------------- paille-en-queue, assistant
  construirePaille() {
    this.paille = new THREE.Group(); this.paille.visible = false; this.scene.add(this.paille);
    this.paille.userData = { phase: 0, cible: null, attente: 0, a: 0 };
  }
  /** Papang : le paille-en-queue du Bestiaire, pris dans la réserve commune ; l'ancien dessin s'il manque. */
  async oiseau(R) {
    try { if (!R) throw new Error('réserve absente'); const S = this.vol = await R.animal('paille-en-queue', { rythme: 0.8 }); S.objet.scale.setScalar(2.3); this.paille.add(S.objet); return true; }          // montré plus grand que nature : on le suit des yeux au-dessus des parcelles
    catch (e) { const m = new THREE.Mesh(modelePaille(), this.mat); m.scale.setScalar(1.6); m.castShadow = true; this.paille.add(m); return false; }
  }

  // ---------------------------------------------------------------- météo et particules
  construirePluie() {
    const n = 900, g = new THREE.BufferGeometry(), p = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 36, y = Math.random() * 20, z = (Math.random() - 0.5) * 36; p.set([x, y, z, x - 0.1, y - 0.9, z - 0.05], i * 6); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.pluie = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.55 })); this.pluie.visible = false; this.pluie.frustumCulled = false; this.scene.add(this.pluie);
  }
  construireParticules() {
    const n = 220; this.pn = n;
    const g = new THREE.BufferGeometry(); this.pp = new Float32Array(n * 3); this.pc = new Float32Array(n * 3); this.pv = new Float32Array(n * 4); // vx vy vz vie
    g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.pc, 3));
    this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.28, vertexColors: true, map: this.texLueur, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    this.pts.frustumCulled = false; this.scene.add(this.pts); this.pi = 0;
    for (let i = 0; i < n; i++) this.pp[i * 3 + 1] = -50;
  }
  etincelles(x, y, z, hex = '#ffe08a', nb = 14, vit = 2.2) {
    const c = new THREE.Color(hex);
    for (let k = 0; k < nb; k++) {
      const i = this.pi++ % this.pn, a = Math.random() * 6.283, s = (0.4 + Math.random()) * vit;
      this.pp[i * 3] = x; this.pp[i * 3 + 1] = y; this.pp[i * 3 + 2] = z;
      this.pv[i * 4] = Math.cos(a) * s; this.pv[i * 4 + 1] = 1.5 + Math.random() * 2.5; this.pv[i * 4 + 2] = Math.sin(a) * s; this.pv[i * 4 + 3] = 0.7 + Math.random() * 0.5;
      this.pc[i * 3] = c.r; this.pc[i * 3 + 1] = c.g; this.pc[i * 3 + 2] = c.b;
    }
  }
  meteo(nom) { this.meteoNom = nom; this.pluie.visible = nom === 'pluie' || nom === 'cyclone'; this.vent = nom === 'cyclone' ? 1.6 : nom === 'pluie' ? 0.6 : 0.3; }
  heure(h) { this.heureJeu = h; }

  appliquerLumiere() {
    const h = this.heureJeu, j = Math.max(0, Math.sin((h - 6) / 12 * Math.PI)), nuit = 1 - Math.min(1, j * 3.2);
    const orage = this.meteoNom === 'cyclone' ? 1 : this.meteoNom === 'pluie' ? 0.5 : 0;
    const ang = (h - 6) / 12 * Math.PI;
    this.soleil.position.set(-14 + Math.cos(ang) * 14, 8 + Math.sin(Math.max(0, ang < Math.PI ? ang : 0)) * 20, 10);
    this.soleil.intensity = (0.25 + j * 2.4) * (1 - orage * 0.6);
    this.soleil.color.set(j < 0.35 ? '#ffb070' : '#fff0d0');
    this.hemi.intensity = (0.5 + j * 1.0) * (1 - orage * 0.35) + 0.25;
    const ch = new THREE.Color('#4aa8ec').lerp(new THREE.Color('#0e1c44'), nuit).lerp(new THREE.Color('#6a7888'), orage);
    const cb = new THREE.Color('#dff1f8').lerp(new THREE.Color('#3a2a58'), nuit * 0.85).lerp(new THREE.Color('#9aa4ae'), orage);
    if (j < 0.35 && j > 0) cb.lerp(new THREE.Color('#ffb078'), 0.5 * (1 - j / 0.35));
    this.ciel.material.uniforms.haut.value.copy(ch); this.ciel.material.uniforms.bas.value.copy(cb);
    this.scene.fog.color.copy(cb); this.mer.material.color.set('#2fa6d6').lerp(new THREE.Color('#13305a'), nuit * 0.8).lerp(new THREE.Color('#4a6a80'), orage);
    this.lueurs.forEach(s => { s.material.opacity = Math.min(1, nuit * 1.4 + orage * 0.3) * 0.85; });
    this.R.toneMappingExposure = 1.05 - nuit * 0.12;
  }

  // ---------------------------------------------------------------- caméra
  ajuster(w, h) {
    this.W = w; this.H = h; this.R.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const vf = this.cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * this.cam.aspect);
    const large = w / h < 1 ? 18.5 : 25;
    this.dist = Math.max(large / 2 / Math.tan(hf / 2), (w / h < 1 ? 15 : 12) / Math.tan(vf / 2) / 1.0) * 1.0;
  }
  poserCamera() {
    const d = this.dist * this.zoom, el = this.el, az = this.az;
    const lim = 7 * this.zoom; this.aff.x = Math.max(-lim, Math.min(lim, this.aff.x)); this.aff.z = Math.max(-lim, Math.min(lim, this.aff.z));
    const cx = this.cible.x + this.aff.x, cz = this.cible.z + this.aff.z;
    this.cam.position.set(cx + Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, cz + Math.cos(az) * Math.cos(el) * d);
    this.cam.lookAt(cx, 0, cz); this.cam.updateMatrixWorld();
  }
  deplacer(dx, dy) { const k = 0.0345 * this.zoom * (this.H > this.W ? 1.05 : 1.0), s = Math.sin(this.az), c = Math.cos(this.az); this.aff.x += (-dx * c + dy * s * 1.2) * k * 0.55; this.aff.z += (dx * s + dy * c * 1.2) * k * 0.55; }
  zoomer(f) { this.zoom = Math.max(0.55, Math.min(1.35, this.zoom * f)); }

  choisir(cx, cy, couches = null) {
    const r = this.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.cam);
    const hit = this.raycaster.intersectObjects(this.pick, false)[0];
    return hit ? hit.object.userData.cible : null;
  }
  ecran(x, y, z) { this.v.set(x, y, z).project(this.cam); const r = this.canvas.getBoundingClientRect(); return { x: r.left + (this.v.x * 0.5 + 0.5) * r.width, y: r.top + (-this.v.y * 0.5 + 0.5) * r.height }; }

  // ---------------------------------------------------------------- boucle
  maj(dt) {
    this.t += dt; const t = this.t;
    if (this.flore.reserve) this.flore.reserve.vent(t * (0.5 + this.vent));
    if (this.champ && this.champ.pret) this.champ.maj(dt, t, this.az, this.el, this.vent);
    if (this.flore.photos) this.flore.photos.maj(dt, t, this.az, this.el, this.vent);
    // parcelles : léger balancement, pop à la pousse
    for (const o of this.parcelles) if (o.plante.visible) {
      const m = o.plante; let pop = m.userData.pop || 0;
      if (pop > 0) { pop = Math.max(0, pop - dt); m.userData.pop = pop; const k = 1 + Math.sin(pop / 0.35 * Math.PI) * 0.18; m.scale.set(k, k * (1 + 0.1 * Math.sin(pop / 0.35 * 6)), k); }
      m.rotation.z = Math.sin(t * 1.7 + o.i) * 0.012 * (0.4 + this.vent); m.rotation.x = Math.cos(t * 1.3 + o.i * 2) * 0.01 * (0.4 + this.vent);
    }
    // bulles qui flottent
    if (this.bulles) for (const k in this.bulles) { const s = this.bulles[k]; if (s.visible) s.position.y = s.userData.y0 + Math.sin(t * 3 + k.length) * 0.07; }
    // animaux
    for (const a of this.animaux) {
      if (a.S) { this.betes.maj(a, Math.min(dt, 0.05), this.animaux, this.zoom < 0.9 && this.R.shadowMap.enabled); a.pick.position.set(a.cx, 0.6, a.cz); continue; }
      if (!a.mesh) continue;
      a.pause -= dt;
      if (a.pause <= 0 && Math.hypot(a.tx - a.cx, a.tz - a.cz) < 0.1) { a.tx = ENCLOS.x1 + 0.7 + Math.random() * (ENCLOS.x2 - ENCLOS.x1 - 1.4); a.tz = ENCLOS.z1 + 0.7 + Math.random() * (ENCLOS.z2 - ENCLOS.z1 - 1.4); a.pause = 1.5 + Math.random() * 3.5; }
      const dx = a.tx - a.cx, dz = a.tz - a.cz, d = Math.hypot(dx, dz);
      if (d > 0.08) { const v = (a.type === 'vache' ? 0.35 : 0.6) * dt; a.cx += dx / d * v; a.cz += dz / d * v; const ang = Math.atan2(dx, dz); let da = ang - a.mesh.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); a.mesh.rotation.y += da * Math.min(1, dt * 6); a.mesh.position.y = Math.abs(Math.sin(t * 9 + a.slot)) * 0.05; }
      else a.mesh.position.y = (a.type === 'poule' && Math.sin(t * 2 + a.slot) > 0.8) ? Math.abs(Math.sin(t * 14)) * 0.03 : 0;
      a.mesh.position.x = a.cx; a.mesh.position.z = a.cz; a.pick.position.set(a.cx, 0.6, a.cz);
    }
    // paille-en-queue
    const p = this.paille;
    if (p.visible) {
      const u = p.userData; u.a += dt * 0.5;
      if (u.cible) {
        const tx = u.cible.x, tz = u.cible.z, dx = tx - p.position.x, dz = tz - p.position.z, d = Math.hypot(dx, dz);
        if (d > 0.4) { const v = Math.min(d, 5.5 * dt); p.position.x += dx / d * v; p.position.z += dz / d * v; p.position.y += (2.1 - p.position.y) * dt * 3; p.rotation.y = Math.atan2(dx, dz); }
        else { p.position.y += (1.2 - p.position.y) * dt * 4; u.attente -= dt; if (u.attente <= 0) { const f = u.fini; u.cible = null; if (f) f(); } }
      } else { const r = 7; const nx = Math.cos(u.a) * r + 0.5, nz = Math.sin(u.a) * r * 0.7 + 0.5; p.rotation.y = Math.atan2(nx - p.position.x, nz - p.position.z); p.position.x += (nx - p.position.x) * Math.min(1, dt * 1.5); p.position.z += (nz - p.position.z) * Math.min(1, dt * 1.5); p.position.y += (5 + Math.sin(t) * 0.5 - p.position.y) * dt * 2; }
      if (!this.vol) p.rotation.z = Math.sin(t * 6) * 0.1;
      else {          // il bat des ailes pour avancer, plane en rond, freine au-dessus de la parcelle ; il se penche dans le virage
        const sur = u.cible && Math.hypot(u.cible.x - p.position.x, u.cible.z - p.position.z) <= 0.6; this.vol.geste(sur ? 'freinage' : u.cible || Math.sin(t * 0.55) < 0.2 ? 'battement' : 'plane', 0.4); this.vol.maj(dt);
        const c = p.rotation.y, d = u.cap === undefined ? 0 : Math.atan2(Math.sin(c - u.cap), Math.cos(c - u.cap)); u.cap = c; p.rotation.z += (Math.max(-0.5, Math.min(0.5, -d / Math.max(dt, 1e-3) * 0.35)) - p.rotation.z) * Math.min(1, dt * 3);
      }
    }
    // particules
    for (let i = 0; i < this.pn; i++) {
      const o = i * 4; if (this.pv[o + 3] <= 0) { this.pp[i * 3 + 1] = -50; continue; }
      this.pv[o + 3] -= dt; this.pv[o + 1] -= 9 * dt;
      this.pp[i * 3] += this.pv[o] * dt; this.pp[i * 3 + 1] += this.pv[o + 1] * dt; this.pp[i * 3 + 2] += this.pv[o + 2] * dt;
      if (this.pp[i * 3 + 1] < 0.05) { this.pp[i * 3 + 1] = 0.05; this.pv[o + 1] *= -0.3; }
    }
    this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.color.needsUpdate = true;
    // pluie
    if (this.pluie.visible) {
      const pa = this.pluie.geometry.attributes.position, a = pa.array, sp = (this.meteoNom === 'cyclone' ? 26 : 18) * dt, vx = this.vent * 0.4 * dt * 20;
      for (let i = 0; i < a.length; i += 6) { a[i + 1] -= sp; a[i + 4] -= sp; a[i] -= vx; a[i + 3] -= vx; if (a[i + 1] < 0) { const y = 18 + Math.random() * 4; a[i + 1] = y; a[i + 4] = y - 0.9; } }
      pa.needsUpdate = true; this.pluie.position.set(this.cible.x + this.aff.x, 0, this.cible.z + this.aff.z);
    }
    // fumée de l'atelier
    this.fumee.forEach(s => { s.userData.k = (s.userData.k + dt * 0.18) % 1; const k = s.userData.k; const [fx, fy, fz] = this.fumeeEn; s.position.set(fx + k * 1.2 * this.vent, fy + k * 3.2, fz - k * 0.6); s.scale.setScalar(0.5 + k * 1.8); s.material.opacity = (1 - k) * 0.45; });
    this.decorVrai.maj(t);
    this.voilier.position.x = 36 + Math.sin(t * 0.05) * 4; this.voilier.position.y = -0.3 + Math.sin(t) * 0.05; this.voilier.rotation.z = Math.sin(t * 0.8) * 0.04;
    if (this.anneau.visible) this.anneau.material.opacity = 0.55 + 0.35 * Math.sin(t * 8);
    this.appliquerLumiere();
  }
  rendre() { this.poserCamera(); this.R.render(this.scene, this.cam); }
}
