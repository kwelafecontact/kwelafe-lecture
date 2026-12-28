/* Les bâtiments d'autrefois, en 3D · Petit train lontan · Kwélafé (27 décembre 2026)
   Une ruine, le bâtiment entier, et le chantier entre les deux : chaque pierre a son tour (UV2) et tombe du ciel, tout est calculé par la carte graphique.
   Modèles : outils/ruines-blender/ruines.py ; textures calculées : outils/ruines-blender/textures.py.
   KwRuines3D.ouvrir(boite, id, { etat: 0 ruine | 1 entier, batir: true, fini: f }) ; .aller(e) ; .fermer() */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const ICI = new URL('ruines/', import.meta.url).href;
const FIN = { enduit: [3.2, .92, .8], moellon: [2.7, .95, 1.2], taille: [1.6, .88, .8], tole: [.76, .46, .9], tuile: [1.25, .85, 1.1], bois: [1.1, .8, .7], noir: [1, .35, 0] };   // mètres par carreau, rugosité, force du relief
const DUREE = 7.5, SOLEIL = new THREE.Vector3(-1.5, 1.9, 1.35).normalize().toArray();
let V = null; const TX = {}, chargeur = new THREE.TextureLoader();
const tex = (n, srgb) => TX[n] || (TX[n] = chargeur.load(ICI + 'tex/' + n + '.webp', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const f = FIN[n.replace('-relief', '')]; if (f) t.repeat.set(1 / f[0], 1 / f[0]); t.needsUpdate = true; if (V) V.sale = 3; }));

const CHUTE = 'uniform float kT;uniform float kS;attribute vec2 uv1;\n';
const CALCUL = `
 { float d=uv1.x*.80, p=clamp((kT-d)/.16,0.,1.); float r=1.-p;
   if(kS>.5){ transformed.y += r*r*(26.+22.*uv1.y); float a=uv1.y*40.; transformed.xz += vec2(cos(a),sin(a))*r*r*5.; if(p<=0.) transformed=vec3(0.,-900.,0.); }
   else { if(kT>d+.13) transformed=vec3(0.,-900.,0.); } }`;
function pose(m, u, carreau) {
  m.onBeforeCompile = s => { s.uniforms.kT = u.kT; s.uniforms.kS = u.kS; s.vertexShader = (/uv1;/.test(s.vertexShader) ? CHUTE.replace('attribute vec2 uv1;', '') : CHUTE) + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + CALCUL); };
  m.customProgramCacheKey = () => 'kwruine' + carreau; return m;
}
function matiere(nom, u) {
  const f = FIN[nom] || FIN.enduit, o = { vertexColors: true, roughness: f[1], metalness: nom === 'tole' ? .25 : 0, side: nom === 'tole' || nom === 'tuile' ? THREE.DoubleSide : THREE.FrontSide };
  if (nom !== 'noir') { o.map = tex(nom, true); o.normalMap = tex(nom + '-relief'); o.normalScale = new THREE.Vector2(f[2], f[2]); }
  return pose(new THREE.MeshStandardMaterial(o), u, 0);
}

function ciel(sc) {
  const g = new THREE.SphereGeometry(900, 24, 14), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=clamp(p.y,0.,1.);vec3 c=mix(vec3(.80,.88,.92),vec3(.20,.45,.80),pow(h,.55));c=mix(c,vec3(1.,.93,.78),.35*pow(max(dot(p,normalize(vec3(-.55,.35,.55))),0.),6.));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' });
  sc.add(new THREE.Mesh(g, m));
}
const script = u => new Promise((ok, non) => { const e = document.createElement('script'); e.src = u; e.onload = ok; e.onerror = non; document.head.appendChild(e); });
async function arbres(v, R, graine) {   // les arbres de loin du Directeur d'effets
  try {
    if (!window.KwFX_PLANTES_LOIN) await script(new URL('./voisins/paille-en-queue/lib/commun/kwelafe-fx-plantes-loin.js', import.meta.url).href);
    const P = window.KwFX_PLANTES_LOIN; let s = graine; const h = () => (s = (s * 16807) % 2147483647) / 2147483647; v.forets = [];
    for (const [n, N, t0, t1] of [['filao', 16, .9, 1.35], ['manguier', 8, .7, 1.05], ['cocotier', 7, .8, 1.2]]) {
      const C = await P.charger({ THREE, renderer: v.r, url: new URL('./voisins/commun/arbres-loin/' + n, import.meta.url).href }); if (V !== v) return; const L = [];
      for (let i = 0; i < N; i++) { const a = i * 2.39996 + graine + n.length, d = R * (1.05 + .9 * h()), e = Math.abs(((Math.atan2(Math.cos(a), Math.sin(a)) - v.az) % 6.2832 + 9.4248) % 6.2832 - 3.1416); if (e < 1.05) continue; const me = MER[v.id]; if (me && Math.cos(a) * d * me.dir[0] + Math.sin(a) * d * me.dir[1] > me.bord - 9) continue; L.push([Math.cos(a) * d, 0, Math.sin(a) * d, t0 + (t1 - t0) * h(), h() * 6.28]); }
      v.forets.push(P.foret({ THREE, scene: v.sc, cliche: C, places: L, pres: 0, ombreSol: true })); v.sale = 4;
    }
  } catch (e) { console.warn('arbres', e); }
}

function terrain() {   // la même texture à trois échelles : on ne voit pas de carreaux
  const m = new THREE.MeshStandardMaterial({ map: tex('sol', true), roughness: 1, color: 0xf2ead8 });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 a=texture2D(map,vMapUv),b=texture2D(map,vMapUv.yx*.173+.37),c=texture2D(map,vMapUv*.031+.11); float l=dot(b.rgb,vec3(.6))+dot(c.rgb,vec3(.6)); diffuseColor.rgb*=mix(a.rgb,b.rgb,.5)*(.55+.9*l)*1.25; diffuseColor.rgb=mix(diffuseColor.rgb,c.rgb*1.05,.35);'); }; return m;
}

function mer(sc, m, v) {   // une bande de galets sombres, une ligne d'écume, puis la mer jusqu'à l'horizon
  const g = new THREE.Group(), plan = (a, b, y, mat) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1300, b - a), mat); q.rotation.x = -Math.PI / 2; q.position.set(0, y, -(a + b) / 2); q.receiveShadow = true; g.add(q); };
  const bord = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { c: { value: new THREE.Color(c) } }, vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=vec3(position.xy,length(w.xyz-cameraPosition));gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `uniform vec3 c;varying vec3 p;float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float d=p.y+450.;float e=d+3.*n(vec2(p.x*.09,3.))+1.2*n(p.xy*.6);vec3 k;float a=1.;
if(e<11.){float g=n(p.xy*2.6)*.6+n(p.xy*6.)*.4;k=mix(vec3(.13,.125,.12),vec3(.38,.37,.35),g*g*1.5);a=smoothstep(0.,3.5,e);}
else{float o=n(vec2(p.x*.05,d*.22))*.6+n(vec2(p.x*.17,d*.7))*.4;k=mix(c*.75,c*1.35,o);k=mix(k,vec3(.62,.76,.84),smoothstep(60.,700.,p.z)*.55);float w=smoothstep(3.2,0.,abs(e-12.5))+.8*smoothstep(1.,.0,abs(mod(d+4.*n(vec2(p.x*.04,1.)),13.)-5.))*smoothstep(48.,16.,d);k=mix(k,vec3(.93,.95,.95),clamp(w,0.,1.)*(.55+.45*n(p.xy*1.7)));}
gl_FragColor=vec4(k,a);\n#include <colorspace_fragment>\n}` });
  plan(m.bord, m.bord + 900, .04, bord(0x1d5a78)); g.rotation.y = Math.atan2(-m.dir[0], -m.dir[1]); sc.add(g);
}

async function ouvrir(boite, id, o = {}) {
  fermer(); const r = new THREE.WebGLRenderer({ antialias: true, alpha: !!o.detour, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.photo }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none'; boite.appendChild(r.domElement);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .5, 2000), oc = new OrbitControls(cam, r.domElement); sc.fog = new THREE.Fog(0xcfdfe6, 260, 900); oc.enableDamping = true; oc.maxPolarAngle = 1.5; oc.enablePan = false;
  const uR = { kT: { value: 0 }, kS: { value: 0 } }, uE = { kT: { value: 0 }, kS: { value: 1 } }, uC = { kT: { value: 2 }, kS: { value: 1 } };
  const v = V = { r, sc, cam, oc, boite, id, uR, uE, e: o.etat ? 1 : 0, but: o.etat ? 1 : 0, sale: 3, o, t0: performance.now() }; if (!o.detour) ciel(sc);
  const poser = e => { v.e = e; uE.kT.value = e; uR.kT.value = e; v.sale = 2; }; v.poser = poser; poser(v.e);
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(ICI + id + '.glb'); if (V !== v) return null;
  const B = new THREE.Box3();
  g.scene.traverse(m => {
    if (!m.isMesh) return; let p = m; while (p && !['cheminee', 'ruine', 'entier'].includes(p.name)) p = p.parent; const u = !p || p.name === 'cheminee' ? uC : p.name === 'ruine' ? uR : uE;
    const terre = m.material.name === 'sol'; if (terre) { v.releve = true; m.visible = !o.detour; const uv = m.geometry.attributes.uv, t = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { t[i * 2] = uv.getX(i) / 1400 + .5; t[i * 2 + 1] = uv.getY(i) / 1400 + .5; } m.geometry.setAttribute('uv', new THREE.BufferAttribute(t, 2)); m.material = terrain(); m.receiveShadow = true; m.frustumCulled = false; return; }
    m.material = matiere(m.material.name, u); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.customDepthMaterial = pose(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), u, 1); m.geometry.computeBoundingBox(); m.updateWorldMatrix(true, false); B.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
  });
  const c = B.getCenter(new THREE.Vector3()), s = B.getSize(new THREE.Vector3()), R = Math.hypot(s.x, s.z) / 2; g.scene.position.set(-c.x, 0, -c.z); sc.add(g.scene);
  const RS = Math.max(R * 1.12, 16), sol = new THREE.Mesh(v.releve ? new THREE.RingGeometry(59.6, 700, 96) : new THREE.CircleGeometry(700, 64), terrain()); tex('sol', true).repeat.set(150, 150); sol.rotation.x = -Math.PI / 2; sol.position.y = -.02; sol.receiveShadow = true; if (v.releve) sol.position.set(-c.x, -.02, -c.z); if (!o.detour) sc.add(sol); if (o.detour) sc.fog = null;
  if (MER[id] && !o.detour) mer(sc, MER[id], v);
  const sun = new THREE.DirectionalLight(0xfff0d6, 3.3), P = Math.max(R, s.y * .8, 14) * 1.25; const so = SOL[id] || [-1.5, 1.9, 1.35]; v.soleil = new THREE.Vector3(...so).normalize().toArray(); sun.position.set(P * so[0], P * so[1], P * so[2]); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -P, right: P, top: P, bottom: -P, near: 1, far: P * 6 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; sc.add(sun, new THREE.HemisphereLight(0xbfdcf5, 0x9a8a68, 1.5)); v.az = o.az === undefined ? (AZ[id] ?? .55) : o.az; if (!o.detour) v.arbres = arbres(v, RS + 16, 97 + id.length * 31);
  const D = Math.max(R * 2.0, s.y * 1.85, 22), az = o.az === undefined ? (AZ[id] ?? .55) : o.az; const cd = CADRE[id] || [1, 0]; oc.target.set(cd[1], s.y > R * 3 ? s.y * .5 : Math.min(s.y * .42, R * .24 + 3), cd[2] || 0); v.D = D * cd[0]; v.az = az; v.el = o.el || EL[id] || .25; v.zoom = o.zoom || 1; oc.minDistance = D * .22; oc.maxDistance = D * 4;
  const cadrer = () => { const w = boite.clientWidth || 300, h = boite.clientHeight || 200, a = w / h, d = D * v.zoom * (a < 1.25 ? 1.25 / a * .92 : 1); r.setSize(w, h, false); cam.aspect = a; if (o.marge) cam.setViewOffset(w, h, h < 520 ? w * .17 : 0, h < 520 ? 0 : h * .07, w, h); cam.updateProjectionMatrix(); if (!v.touche) cam.position.set(oc.target.x + d * Math.sin(v.az) * Math.cos(v.el), oc.target.y + d * Math.sin(v.el), oc.target.z + d * Math.cos(v.az) * Math.cos(v.el)); cam.lookAt(oc.target); v.sale = 3; };
  v.dessiner = dt => { for (const f of v.forets || []) f.maj(dt || 0, cam, { soleil: v.soleil || SOLEIL, vent: 2 }); r.render(sc, cam); };
  v.cadrer = cadrer; cadrer(); oc.addEventListener('start', () => { v.touche = true; }); oc.addEventListener('change', () => { v.sale = 2; }); v.ro = new ResizeObserver(cadrer); v.ro.observe(boite);
  let av = performance.now(); v.boucle = t => { if (V !== v) return; if (!o.photo) requestAnimationFrame(v.boucle); const dt = Math.min(.05, (t - av) / 1000); av = t; if (v.e !== v.but) { const k = Math.sign(v.but - v.e) * dt / DUREE; const e = v.e + k; poser(k > 0 ? Math.min(v.but, e) : Math.max(v.but, e)); if (v.e === v.but && o.fini) o.fini(v.e); } oc.update(); if (v.sale > 0) { v.sale--; v.dessiner(dt); } };
  if (!o.photo) requestAnimationFrame(v.boucle); if (o.batir) aller(1); if (o.pret) o.pret(); return v;
}
const MER = { champborne: { dir: [.676, -.737], bord: 34 } };   // vers le nord-est, à une trentaine de mètres du mur : le rivage de galets de Champ-Borne
const EL = { ravinecreuse: .13, villele: .13, saintthomas: .16, jeannedarc: .15, champborne: .15 };
const SOL = { ravinecreuse: [1.7, 1.5, .75], villele: [1.7, 1.6, -.7], saintthomas: [.9, 1.5, 1.35], jeannedarc: [1.75, 1.5, -.3], champborne: [-1.75, 1.75, -.35] };   // le soleil du nord éclaire la façade de l'église
const CADRE = { ravinecreuse: [.95, 3, -6], villele: [.84, 0, 3.6], saintthomas: [1.25, 0], champborne: [1.0, 0], jeannedarc: [1.7, 0], lazaret2: [.60, 24], meralikan: [1.12, 0] };   // recul et décalage : le cimetière clos du lazaret reste hors du premier regard
const AZ = { ravinecreuse: 1.5, villele: 1.32, saintthomas: .22, jeannedarc: 1.6, pierrefonds: -.62, lazaret2: .25, vuebelle: .5, bruniquel: -.5, baril: .35, meralikan: -2.15, quartierfrancais: .2, beaufonds: .5, lamare: -.35, champborne: -1.86 };
function aller(e, tout) { if (!V) return; V.but = e; if (tout) V.poser(e); V.sale = 3; }
function fermer() { if (!V) return; const v = V; V = null; v.ro && v.ro.disconnect(); v.oc.dispose(); v.sc.traverse(m => { m.geometry && m.geometry.dispose(); if (m.material) { for (const k of ['map', 'normalMap']) m.material[k] && !Object.values(TX).includes(m.material[k]) && m.material[k].dispose(); m.material.dispose(); } }); for (const f of v.forets || []) { try { f.liberer(); } catch (e) { } } v.r.dispose(); v.r.forceContextLoss && v.r.forceContextLoss(); v.r.domElement.remove(); }
window.KwRuines3D = { ouvrir, aller, fermer, get vue() { return V; }, DUREE };
