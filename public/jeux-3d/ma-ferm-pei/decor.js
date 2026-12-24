// Ma fèrm péi : les bâtiments, les galets, la mare et le ponton, modelés dans Blender (outils/plantes-jeux/ma-ferm-decor.py) : ceux du village de Fèrm Péi, en vrai 3D.
// Tout tient dans modeles/ferme.glb ; ce qui partage une texture est réuni en un seul dessin. Si le fichier manque (ou ?photos=0), monde.js remet l'ancien décor dessiné.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { actif } from './cultures.js';

// [x, z, quart de tour, unités du jeu par mètre] : le milieu de la façade
export const BATIMENTS = { etable: [-12.95, -3.0, 1, 0.58], boutique: [11.5, -5.0, 0, 0.54], etal: [10.75, -1.0, 1, 0.55], usine: [-9.45, 9.95, 0, 0.5], grenier: [5.6, -7.55, 0, 0.6] };
export const FUMEE = [BATIMENTS.usine[0] + 3.45 * 0.5, 7.3 * 0.5, BATIMENTS.usine[1] - 2.6 * 0.5];
const OR = Math.PI * (3 - Math.sqrt(5));

export class Decor {
  constructor(monde, hauteur, mare) { this.m = monde; this.h = hauteur; this.mare = mare; this.temps = { value: 0 }; this.pret = false; }
  async charger(base) {
    if (!actif) throw new Error('photos coupées');
    const g = (await new GLTFLoader().loadAsync(base + 'modeles/ferme.glb')).scene, lots = new Map(), M = new THREE.Matrix4(), blanc = new THREE.Color(1, 1, 1); g.updateMatrixWorld(true);
    const pose = (nom, x, y, z, ry, s) => {
      const o = g.getObjectByName(nom); if (!o) throw new Error('modèle absent : ' + nom); M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));
      o.traverse(q => { if (!q.isMesh) return; const k = q.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(M, q.matrixWorld)), n = k.attributes.position.count, c = q.material.color || blanc, t = q.material.map, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
        const e = new THREE.BufferGeometry(); e.setAttribute('position', k.attributes.position); e.setAttribute('normal', k.attributes.normal); e.setAttribute('uv', k.attributes.uv || new THREE.BufferAttribute(new Float32Array(n * 2), 2)); e.setAttribute('color', new THREE.BufferAttribute(a, 3)); e.setIndex(k.index);
        const cle = t ? t.uuid : 'uni'; if (!lots.has(cle)) lots.set(cle, { t, l: [] }); lots.get(cle).l.push(e); });
    };
    for (const nom in BATIMENTS) { const [x, z, q, s] = BATIMENTS[nom]; pose(nom, x, nom === 'etal' ? 0 : -0.01, z, q * Math.PI / 2, s); }
    { const z = this.mare.z + 6.8; pose('pont', this.mare.x, this.h(this.mare.x, z) + 0.02, z, 0, 0.5); }
    this.groupe = new THREE.Group(); this.groupe.name = 'ferme';
    for (const { t, l } of lots.values()) { if (t) { t.anisotropy = 4; } const m = new THREE.Mesh(mergeGeometries(l), new THREE.MeshStandardMaterial({ map: t || null, vertexColors: true, roughness: 0.86, metalness: 0, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; this.groupe.add(m); }
    this.pierres(g); this.eau(g); this.m.scene.add(this.groupe); this.pret = true; return this;
  }
  /** Des objets semblables en un seul dessin : liste de [x, y, z, taille, tour, aplati]. */
  serie(g, nom, liste, ombre = true) {
    let q = null; g.getObjectByName(nom).traverse(o => { if (o.isMesh) q = o; }); const im = new THREE.InstancedMesh(q.geometry, q.material, liste.length), O = new THREE.Object3D();
    liste.forEach(([x, y, z, s, ry, a = 1], i) => { O.position.set(x, y, z); O.rotation.set(0, ry, 0); O.scale.set(s, s * a, s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); }); im.castShadow = ombre; im.receiveShadow = true; im.name = nom; im.computeBoundingSphere(); this.groupe.add(im); return im;
  }
  /** Bord de l'eau : négatif dans la mare et son ruisseau. */
  bord(x, z) { const { x: mx, z: mz, r } = this.mare, dx = x - mx, dz = z - mz, a = Math.atan2(dz, dx), rond = Math.hypot(dx, dz) - r * (1 + 0.045 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5)), lit = Math.max(Math.abs(dx - 0.16 * Math.sin(dz * 0.9)) - 0.82, 1 - dz); return Math.min(rond, lit); }
  pierres(g) {
    const P = [[], [], []], { x: mx, z: mz, r } = this.mare, h = k => { const v = Math.sin(k * 12.9898) * 43758.5453; return v - Math.floor(v); }; let n = 0;
    const pose = (x, z, s) => { P[n % 3].push([x, this.h(x, z) + s * 0.16, z, s, n * OR, 0.85 + 0.3 * h(n + 9)]); n++; };
    // le tour de la mare : gros et petits galets qui se touchent, ouverts là où sort le ruisseau
    for (let a = 0; a < Math.PI * 2; ) { const s = 0.15 + 0.15 * h(n), q = r * (1 + 0.045 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5)) + 0.1; const x = mx + Math.cos(a) * q, z = mz + Math.sin(a) * q; if (!(z > mz + 1 && Math.abs(x - mx) < 1.0)) { pose(x, z, s); if (h(n + 40) > 0.55) pose(mx + Math.cos(a + 0.05) * (q + s * 1.35), mz + Math.sin(a + 0.05) * (q + s * 1.35), s * 0.55); } a += s * 1.75 / q; }
    for (const c of [-1, 1]) for (let z = mz + r + 0.25; z < mz + 8.6; ) { const s = 0.11 + 0.13 * h(n), x = mx + 0.16 * Math.sin((z - mz) * 0.9) + c * (0.92 + 0.08 * h(n + 3)); if (Math.abs(z - mz - 6.8) > 0.7) pose(x, z, s); z += s * (1.7 + 1.4 * h(n + 5)); }
    // rochers du décor
    [[8.4, 8.6, 0.46], [13.5, 8.8, 0.42], [-8.2, -7.4, 0.36], [14.2, 3.4, 0.44], [8.6, 2.2, 0.34]].forEach(([x, z, s]) => { pose(x, z, s); pose(x + s * 1.1, z + s * 0.5, s * 0.5); pose(x - s * 0.9, z + s * 0.8, s * 0.34); });
    P.forEach((l, k) => this.serie(g, 'galet-' + k, l)); this.modele = g;
  }
  /** Quelques galets par parcelle à défricher : ils partent avec elle. */
  galetsFriche(places) {
    const L = []; places.forEach(({ x, z }, i) => { for (let k = 0; k < 4; k++) { const a = i * 1.7 + k * OR, d = 0.35 + 0.16 * k; L.push([x + Math.cos(a) * d, 0.12, z + Math.sin(a) * d, 0.07 + 0.035 * ((i + k * 2) % 4), a * 3, 0.9]); } });
    this.friches = this.serie(this.modele, 'galet-1', L); this.friches.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.gardees = this.friches.instanceMatrix.array.slice();
  }
  friche(i, la) { if (!this.friches) return; const a = this.friches.instanceMatrix.array; if (la) a.set(this.gardees.subarray(i * 64, i * 64 + 64), i * 64); else a.fill(0, i * 64, i * 64 + 64); this.friches.instanceMatrix.needsUpdate = true; }
  eau(g) {
    const { x: mx, z: mz, r } = this.mare, L = r * 2 + 1, H = r + 10, geo = new THREE.PlaneGeometry(L, H, 24, 60).rotateX(-Math.PI / 2).translate(mx, 0, mz - r - 0.5 + H / 2), p = geo.attributes.position, b = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, this.h(x, z) + 0.035); b[i] = this.bord(x, z); }
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); m.onBeforeCompile = s => { s.uniforms.kwT = this.temps; s.uniforms.kwM = { value: new THREE.Vector3(mx, mz, r) };
      s.vertexShader = 'varying vec3 kwP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nkwP = position;');
      s.fragmentShader = 'uniform float kwT; uniform vec3 kwM; varying vec3 kwP;\nfloat kwOnde( vec2 p, float t ) { return sin( p.x * 2.1 + t * .9 + 1.3 * sin( p.y * 1.7 - t * .5 ) ) + sin( p.y * 2.7 - t * 1.1 + 1.1 * sin( p.x * 2.3 + t * .4 ) ) + .6 * sin( ( p.x + p.y ) * 4.3 + t * 1.6 ); }\n' + s.fragmentShader.replace('#include <map_fragment>', `
        vec2 q = kwP.xz - kwM.xy; float a = atan( q.y, q.x ), rond = length( q ) - kwM.z * ( 1. + .045 * sin( a * 3. + 1. ) + .03 * sin( a * 5. ) ), lit = max( abs( q.x - .16 * sin( q.y * .9 ) ) - .82, 1. - q.y ), d = - min( rond, lit );
        if ( d < 0. ) discard;
        float cours = smoothstep( kwM.z - .6, kwM.z + .8, q.y ); vec2 w = kwP.xz * mix( 1., 1.5, cours ) - vec2( 0., kwT * 1.1 * cours ); float o = kwOnde( w * 1.3, kwT ), fin = kwOnde( w * 3.1 + 7., kwT * 1.3 );
        vec3 fond = mix( vec3( .30, .25, .15 ), vec3( .16, .24, .16 ), smoothstep( 0., .5, d ) ); fond *= .92 + .10 * sin( kwP.x * 23. + 3. * sin( kwP.z * 17. ) ) * ( 1. - smoothstep( .2, .8, d ) );
        vec3 eau = mix( vec3( .10, .36, .38 ), vec3( .025, .17, .24 ), smoothstep( .3, 1.8, d ) ); vec3 c = mix( fond, eau, smoothstep( .02, .75, d ) );
        c += vec3( .16, .24, .27 ) * smoothstep( .2, 2.4, o + .35 * fin ) * .55; c += vec3( .85 ) * smoothstep( 2.05, 2.5, o * .62 + fin * .62 ); c += vec3( .25, .30, .30 ) * cours * smoothstep( 1.2, 2.2, fin );
        diffuseColor.rgb = c;`); }; m.customProgramCacheKey = () => 'kw-mare';
    const E = this.nappe = new THREE.Mesh(geo, m); E.receiveShadow = true; E.name = 'mare'; this.groupe.add(E);
    const F = [[-0.9, -0.7, 0.34], [-0.35, -1.15, 0.26], [-1.45, -0.05, 0.28], [0.95, 0.35, 0.33], [1.45, -0.25, 0.25], [0.5, 1.0, 0.24], [-1.0, 1.25, 0.28]], y = 0.045;
    this.feuilles = [this.serie(g, 'nenuphar-feuille', F.map(([x, z, s], i) => [mx + x, y, mz + z, s, i * OR]), false), this.serie(g, 'nenuphar-fleur', [F[0], F[3], F[6]].map(([x, z, s], i) => [mx + x + 0.05, y + 0.01, mz + z, s * 0.95, i]), true)]; this.feuilles.forEach(f => { f.material = f.material.clone(); f.material.side = THREE.DoubleSide; });
  }
  maj(t) { this.temps.value = t; if (this.feuilles) this.feuilles.forEach(f => { f.position.y = Math.sin(t * 1.1) * 0.006; }); }
}
