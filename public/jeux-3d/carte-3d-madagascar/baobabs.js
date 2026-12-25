/* Entrer dans l'allée des Baobabs, à taille réelle.
   Vrai : la piste (RN8), la place des baobabs et des mares, l'emprise des maisons (OpenStreetMap, par Overture Maps), le relief (Copernicus),
   la couleur du sol et la verdure (Sentinel-2), la course du soleil.
   Imaginé : la forme de chaque arbre, des maisons et des plantes, modelées dans Blender. 1 unité = 1 mètre ; x est, y haut, z sud. */
import { clone } from 'three/addons/utils/SkeletonUtils.js';
const borne = (v, a, b) => Math.min(b, Math.max(a, v)), doux = t => t * t * (3 - 2 * t), PHI = 1.618034, OR = Math.PI * 2 / PHI ** 2;
const frac = v => v - Math.floor(v), alea2 = (i, j) => frac(Math.sin(i * 127.1 + j * 311.7) * 43758.5453);
const dSeg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = borne(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const dLigne = (x, z, L) => { let m = 1e9; for (let i = 1; i < L.length; i++) m = Math.min(m, dSeg(x, z, L[i - 1], L[i])); return m; };
const dedansPoly = (x, z, P) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; };

export async function creer({ T, ren, U, GLTFLoader, base = '' }) {
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .25, 30000);
  const tex = (n, srgb, serre) => new Promise((ok, ko) => new T.TextureLoader().load(base + 'baobabs-' + n + '.webp', t => { t.wrapS = t.wrapT = serre ? T.ClampToEdgeWrapping : T.RepeatWrapping; if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, ko));
  const json = n => fetch(base + n).then(r => { if (!r.ok) throw new Error(n); return r.json(); });
  const [g, P, tE, tEn, tF, tL, tLn, tH, tC, tPa, tSol, tMas, tLoin] = await Promise.all([new Promise((ok, ko) => new GLTFLoader().load(base + 'baobabs.glb', ok, undefined, ko)), json('baobabs-plan.json'),
    tex('ecorce', 1), tex('ecorce-n'), tex('feuille', 1, 1), tex('laterite', 1), tex('laterite-n'), tex('herbe', 1), tex('chaume', 1), tex('paroi', 1), tex('sol', 1, 1), tex('masque', 0, 1), tex('loin', 1, 1)]);
  tF.flipY = tE.flipY = tEn.flipY = false;
  g.scene.updateMatrixWorld(true); const M = {}; g.scene.traverse(o => { if (!o.isMesh) return; const q = o.geometry, a = q.attributes.position, p = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { p[i * 3] = a.getX(i); p[i * 3 + 1] = a.getY(i); p[i * 3 + 2] = a.getZ(i); } q.setAttribute('position', new T.BufferAttribute(p, 3)); q.applyMatrix4(o.matrixWorld); M[o.name] = q; });

  // ---- le terrain : relief lissé, creusé sous les mares
  const R = 97, H = P.relief, relief = (x, z) => { const u = borne((x + 768) / 16, 0, R - 1.001), v = borne((z + 768) / 16, 0, R - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j; return (H[j * R + i] * (1 - a) + H[j * R + i + 1] * a) * (1 - b) + (H[(j + 1) * R + i] * (1 - a) + H[(j + 1) * R + i + 1] * a) * b; };
  const mares = P.mares.map(p => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, cx = 0, cz = 0; for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); cx += x / p.length; cz += z / p.length; } return { p, x0, x1, z0, z1, cx, cz, y: relief(cx, cz) - .35, aire: (x1 - x0) * (z1 - z0) }; });
  const dansMare = (x, z, marge = 0) => { for (const m of mares) if (x > m.x0 - marge && x < m.x1 + marge && z > m.z0 - marge && z < m.z1 + marge) { if (dedansPoly(x, z, m.p)) return { m, d: dLigne(x, z, [...m.p, m.p[0]]) }; if (marge && dLigne(x, z, [...m.p, m.p[0]]) < marge) return { m, d: -1 }; } return null; };
  const NS = 385, PAS = 1536 / (NS - 1), alt = new Float32Array(NS * NS);
  for (let j = 0; j < NS; j++) for (let i = 0; i < NS; i++) alt[j * NS + i] = relief(-768 + i * PAS, -768 + j * PAS);
  for (const m of mares) for (let j = Math.max(0, Math.floor((m.z0 + 768 - 8) / PAS)); j <= Math.min(NS - 1, Math.ceil((m.z1 + 768 + 8) / PAS)); j++) for (let i = Math.max(0, Math.floor((m.x0 + 768 - 8) / PAS)); i <= Math.min(NS - 1, Math.ceil((m.x1 + 768 + 8) / PAS)); i++) {
    const x = -768 + i * PAS, z = -768 + j * PAS, d = dLigne(x, z, [...m.p, m.p[0]]), k = j * NS + i; if (dedansPoly(x, z, m.p)) alt[k] = Math.min(alt[k], m.y - Math.min(1.3, .12 + d * .14)); else if (d < 8) alt[k] = alt[k] * doux(d / 8) + Math.max(m.y + .1, Math.min(alt[k], m.y + .25)) * (1 - doux(d / 8)); }
  const sol = (x, z) => { const u = borne((x + 768) / PAS, 0, NS - 1.001), v = borne((z + 768) / PAS, 0, NS - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NS + i; return (alt[k] * (1 - a) + alt[k + 1] * a) * (1 - b) + (alt[k + NS] * (1 - a) + alt[k + NS + 1] * a) * b; };
  // le masque (piste, eau, verdure) relu pour semer
  const lireImage = t => { const c = document.createElement('canvas'); c.width = t.image.width; c.height = t.image.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(t.image, 0, 0); return { d: x.getImageData(0, 0, c.width, c.height).data, n: c.width }; };
  const IM = lireImage(tMas), IL = lireImage(tLoin);
  const masque = (x, z, c) => { const i = borne(((x + 768) / 1536 * IM.n) | 0, 0, IM.n - 1), j = borne(((z + 768) / 1536 * IM.n) | 0, 0, IM.n - 1); return IM.d[(j * IM.n + i) * 4 + c] / 255; };

  // ---- uniformes partagés
  const u = { kt: U.t, uSol: { value: new T.Vector3(0, 1, 0) }, uLum: { value: new T.Color() }, uSec: { value: new Date().getMonth() > 3 && new Date().getMonth() < 10 ? 1 : 0 }, uCiel: { value: new T.Color() }, uHaut: { value: new T.Color() }, uHor: { value: new T.Color() }, uNuit: { value: 0 } };
  sc.fog = new T.FogExp2(0xffffff, .00022);
  const LUX = new T.DirectionalLight(0xffffff, 3), HEM = new T.HemisphereLight(0xffffff, 0x8a5a38, 1); sc.add(LUX, LUX.target, HEM); LUX.castShadow = true; LUX.shadow.mapSize.set(4096, 4096); LUX.shadow.bias = -.00025; LUX.shadow.normalBias = .12;
  const BRUIT = 'float al(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(al(i),al(i+vec2(1,0)),f.x),mix(al(i+vec2(0,1)),al(i+1.),f.x),f.y);}float fb(vec2 p){return br(p)*.5+br(p*2.03+3.1)*.26+br(p*4.11)*.14+br(p*8.3)*.07+br(p*16.7)*.03;}\n';
  const monde = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 kP;').replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_INSTANCING\nkP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nkP=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 kP;'); Object.assign(s.uniforms, u); };
  const mater = (m, cle, f) => { m.onBeforeCompile = s => { monde(s); if (f) f(s); }; m.customProgramCacheKey = () => cle; return m; };

  // ---- le sol
  const solMat = mater(new T.MeshStandardMaterial({ roughness: .97, metalness: 0 }), 'bao-sol', s => {
    Object.assign(s.uniforms, { tS: { value: tSol }, tM: { value: tMas }, tL: { value: tL }, tLn: { value: tLn }, tH: { value: tH }, tLo: { value: tLoin } }); tSol.flipY = tMas.flipY = tLoin.flipY = false; tSol.needsUpdate = tMas.needsUpdate = tLoin.needsUpdate = true;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tS,tM,tL,tLn,tH,tLo;uniform float uSec,kt;float kR,kE,kV;\n' + BRUIT)
      .replace('#include <color_fragment>', `vec2 kuv=(kP.xz+768.)/1536.;float dv=length(kP-cameraPosition);
vec3 mk=texture2D(tM,kuv).rgb;float n1=fb(kP.xz*.11),n2=fb(kP.xz*.9);
kR=smoothstep(.18,.62,mk.r+(n2-.5)*.45);kE=mk.g;kV=clamp(mk.b+(n1-.5)*.7,0.,1.);
vec3 sat=texture2D(tS,kuv).rgb;float dedansC=step(abs(kP.x),768.)*step(abs(kP.z),768.);
vec3 loin=texture2D(tLo,(kP.xz+2048.)/4096.).rgb;sat=mix(mix(vec3(.23,.15,.075),loin,step(abs(kP.x),2040.)*step(abs(kP.z),2040.)),sat,dedansC);
vec3 lat=texture2D(tL,kP.xz*.24).rgb*(.8+.45*texture2D(tL,kP.zx*.031).r);vec3 he=texture2D(tH,kP.xz*.31).rgb*(.75+.6*texture2D(tH,kP.zx*.043).g);
vec3 vertf=he*vec3(.55,1.15,.38);vec3 secf=he*vec3(1.35,1.10,.72);vec3 couvre=mix(mix(secf,vertf,smoothstep(.25,.75,kV)),secf,uSec);
vec3 pres=mix(lat*vec3(.92,.86,.80),couvre,smoothstep(.34,.62,n1*.55+n2*.25+kV*.45-uSec*.08));
vec3 teinte=sat/max(.05,dot(sat,vec3(.33)));pres*=mix(vec3(1.),teinte,.22);
vec3 c=mix(pres,sat*(.85+.3*n2),smoothstep(60.,420.,dv));
{vec2 pa=vec2(dot(kP.xz,vec2(.80,.60)),dot(kP.xz,vec2(-.60,.80)))+vec2(fb(kP.xz*.021),fb(kP.zx*.021))*14.;vec2 id=floor(pa/vec2(26.,19.));vec2 f=abs(fract(pa/vec2(26.,19.))-.5)*vec2(26.,19.);float bord=max(f.x-11.8,f.y-8.3);
float champ=smoothstep(.28,.55,mk.b)*dedansC*smoothstep(50.,160.,dv);float teint=al(id+3.);c*=1.+champ*(teint-.5)*.42;c=mix(c,vec3(.30,.20,.10),champ*smoothstep(0.,1.1,bord)*.55*(1.-smoothstep(500.,900.,dv)));
c*=1.+(fb(kP.xz*.047)-.5)*.30*smoothstep(80.,300.,dv);}
float orn=smoothstep(.55,.95,mk.r)*(1.-smoothstep(120.,300.,dv));
vec3 piste=lat*vec3(1.12,.98,.82)*(.86+.28*fb(kP.xz*vec2(.35,.35)));
float creux=smoothstep(.45,.62,fb(vec2(dot(kP.xz,vec2(.62,-.78))*.05,dot(kP.xz,vec2(.78,.62))*.9)));piste*=1.-creux*.16*orn;
c=mix(c,piste,kR);
float mouille=smoothstep(.02,.35,kE);c=mix(c,vec3(.085,.055,.030)*(.7+.6*n2),mouille*.85*dedansC);
diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.45,smoothstep(.1,.5,kE));')
      .replace('#include <normal_fragment_maps>', `{vec3 tn=texture2D(tLn,kP.xz*.24).xyz*2.-1.;float f=1.-smoothstep(15.,90.,dv);vec3 nm=normalize(vec3(tn.x*.9*f,1.,-tn.y*.9*f));normal=normalize(normal+(viewMatrix*vec4(nm-vec3(0.,1.,0.),0.)).xyz);}`);
  });
  { const q = new T.PlaneGeometry(1536, 1536, NS - 1, NS - 1); q.rotateX(-Math.PI / 2); const p = q.attributes.position; for (let j = 0; j < NS; j++) for (let i = 0; i < NS; i++) p.setY(j * NS + i, alt[j * NS + i]); q.computeVertexNormals(); const o = new T.Mesh(q, solMat); o.receiveShadow = true; sc.add(o); }
  { const na = 192, nr = 48, pos = [], idx = [], L = P.loin, loin = (x, z) => { const a = borne((x + 8000) / 125, 0, 127.999), b = borne((z + 8000) / 125, 0, 127.999), i = a | 0, j = b | 0, f = a - i, h = b - j; return (L[j * 129 + i] * (1 - f) + L[j * 129 + i + 1] * f) * (1 - h) + (L[(j + 1) * 129 + i] * (1 - f) + L[(j + 1) * 129 + i + 1] * f) * h; };
    for (let j = 0; j < nr; j++) for (let i = 0; i <= na; i++) { const a = i / na * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), bord = 766 / Math.max(Math.abs(c), Math.abs(s)), d = bord * (11000 / bord) ** (j / (nr - 1)); const x = c * d, z = s * d, k = doux(borne((d - bord) / 250, 0, 1)); pos.push(x, sol(x, z) * (1 - k) + Math.max(0, loin(x, z)) * k - (j ? .1 : .02), z); }
    for (let j = 0; j < nr - 1; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i; idx.push(a, a + 1, a + na + 1, a + 1, a + na + 2, a + na + 1); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); const o = new T.Mesh(q, solMat); o.receiveShadow = true; o.frustumCulled = false; sc.add(o); }

  // ---- matières des modèles
  const vent = (force, h0) => s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float kt;').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n{float q=instanceMatrix[3].x*.37+instanceMatrix[3].z*.21;float hh=max(0.,position.y-${h0});transformed.x+=sin(kt*1.1+q+position.y*.7+position.z)*hh*${force};transformed.z+=sin(kt*1.5+q*1.7+position.x)*hh*${force};}\n#endif`); };
  const translucide = (s, f) => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSol,uLum;uniform float uSec;').replace('#include <opaque_fragment>', `{vec3 vv=normalize(kP-cameraPosition);outgoingLight+=diffuseColor.rgb*uLum*(pow(max(0.,dot(vv,uSol)),3.)*${f}+.04);}\n#include <opaque_fragment>`); };
  const ecorce = mater(new T.MeshStandardMaterial({ map: tE, normalMap: tEn, normalScale: new T.Vector2(1.1, 1.1), roughness: .86, vertexColors: true }), 'bao-ecorce', s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSec;\n' + BRUIT).replace('#include <color_fragment>', `#include <color_fragment>\n{float a=atan(kP.x*.0+kP.z,kP.x);float n=fb(vec2((kP.x+kP.z)*.45,kP.y*.16));float m=fb(vec2((kP.x-kP.z)*1.7,kP.y*2.2));
diffuseColor.rgb*=.92+.30*n;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.14,1.0,.90),.30);float bas=1.-smoothstep(.3,3.6,kP.y-2.+n*2.4-1.2);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.58,.48),bas*.6);
float coul=smoothstep(.62,.82,fb(vec2((kP.x+kP.z)*1.3,kP.y*.07)));diffuseColor.rgb*=1.-coul*.13;diffuseColor.rgb*=.93+.14*m;}`); });
  const bois = new T.MeshLambertMaterial({ vertexColors: true, color: '#b9a48a', side: T.DoubleSide });
  const feuille = mater(new T.MeshLambertMaterial({ map: tF, alphaTest: .42, side: T.DoubleSide, vertexColors: true, color: '#d5e6d8' }), 'bao-feuille', s => { vent('.0022', '14.')(s); translucide(s, '1.3'); });
  const brin = (cle, force, h0, sec) => mater(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), cle, s => { vent(force, h0)(s); translucide(s, '1.6'); if (sec) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,l*vec3(1.75,1.25,.62),uSec);}`); });
  const herbeM = brin('bao-herbe', '.11', '.05', 1), rizM = brin('bao-riz', '.09', '.05', 1), calme = brin('bao-calme', '.0', '0.', 0);
  const maisonM = (map, cle) => new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide });

  // ---- les baobabs, à leur vraie place
  const INFO = await json('baobabs-info.json'), allee = P.allee.filter(l => l.length > 2 && Math.abs(l[l.length - 1][1]) < 1500);
  // la partie célèbre : de la jonction sud-ouest vers le nord-est
  const troncon = [[-171.6, 135], [-136.5, 97], ...(P.allee.find(l => Math.hypot(l[l.length - 1][0] + 136.5, l[l.length - 1][1] - 97) < 2) || []).slice(0, -1).reverse()];
  const routes = P.routes.map(r => r[1]);
  const ARBRES = P.arbres.map(([x, z], i) => { const prox = dLigne(x, z, troncon), v = (i * 5 + Math.floor(frac(i * PHI) * 3)) % 8, e = prox < 45 ? .96 + .16 * frac(i * PHI * 3) : .72 + .34 * frac(i * PHI * 3);
    // la place relevée est gardée ; seul un tronc posé sur la piste (précision du relevé) est poussé sur le bord
    const r = INFO[v].D / 2 * e * 1.2 + 3.6; for (const L of [troncon, ...routes]) { let d = dLigne(x, z, L); if (d < r) { let meil = null; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, nx = x + Math.cos(a) * (r - d + .3), nz = z + Math.sin(a) * (r - d + .3), nd = dLigne(nx, nz, L); if (!meil || nd > meil[2]) meil = [nx, nz, nd]; } x = meil[0]; z = meil[1]; } }
    return { x, z, y: sol(x, z) - .15, v, e, t: i * OR, r: INFO[v].D / 2 * e, h: INFO[v].H * e, prox }; });
  const pose = o => new T.Matrix4().compose(new T.Vector3(o.x, o.y, o.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), o.t), new T.Vector3(o.e, o.e, o.e));
  ARBRES.forEach(o => o.m = pose(o));
  const lot = (q, m, n, ombre = true) => { const i = new T.InstancedMesh(q, m, Math.max(1, n)); i.count = 0; i.frustumCulled = false; i.receiveShadow = true; i.castShadow = ombre; sc.add(i); return i; };
  const BAO = []; for (let v = 0; v < 8; v++) { const n = ARBRES.filter(o => o.v === v).length; BAO.push([0, 1, 2].map(l => [lot(M[`bao${v}_${l}_ecorce`], ecorce, n), lot(M[`bao${v}_${l}_feuille`], feuille, n, l < 2)])); }
  let leger = 1;
  function trierArbres() { for (const a of BAO) for (const l of a) for (const i of l) i.count = 0; const c = cam.position; for (const o of ARBRES) { const d = Math.hypot(o.x - c.x, o.z - c.z) * leger, l = d < 170 ? 0 : d < 480 ? 1 : 2; for (const i of BAO[o.v][l]) i.setMatrixAt(i.count++, o.m); }
    for (const a of BAO) for (const l of a) for (let k = 0; k < 2; k++) { const i = l[k]; i.instanceMatrix.needsUpdate = true; i.visible = i.count > 0 && (k === 0 || !u.uSec.value); } }

  // ---- ce qui pousse : autour de l'œil, là où le satellite voit du vert
  const loinArbre = (x, z) => ARBRES.every(o => Math.hypot(o.x - x, o.z - z) > o.r + .5);
  const maisons = P.maisons.map(([x, z, w, h, a]) => ({ x, z, r: Math.hypot(Math.min(w, 14), Math.min(Math.max(h, 2.2), 7)) / 2 + .4 }));
  const loinMaison = (x, z) => maisons.every(o => Math.abs(o.x - x) > o.r || Math.abs(o.z - z) > o.r || Math.hypot(o.x - x, o.z - z) > o.r);
  const SEMIS = [ { noms: ['herbe0', 'herbe1'], mat: herbeM, pas: 1.08, ray: 42, max: 5200 }, { noms: ['riz'], mat: rizM, pas: .72, ray: 29, max: 5200 } ];
  for (const s of SEMIS) s.lots = s.noms.map(n => lot(M[n], s.mat, s.max, false));
  const mt = new T.Matrix4(), qt = new T.Quaternion(), axeY = new T.Vector3(0, 1, 0), vp = new T.Vector3(), vs = new T.Vector3(); let semeA = '';
  function semer() { const c = cam.position, haut = c.y - sol(c.x, c.z), k = [Math.round(c.x / 4), Math.round(c.z / 4), haut > 60, leger, u.uSec.value].join(); if (k === semeA) return; semeA = k;
    for (const s of SEMIS) for (const l of s.lots) l.count = 0; if (haut <= 60) for (let n = 0; n < SEMIS.length; n++) { const s = SEMIS[n], riz = n === 1; if (riz && u.uSec.value) continue; const ray = s.ray / Math.sqrt(leger), p = s.pas, i0 = Math.floor((c.x - ray) / p), i1 = Math.ceil((c.x + ray) / p), j0 = Math.floor((c.z - ray) / p), j1 = Math.ceil((c.z + ray) / p);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h = alea2(i, j), h2 = alea2(j + 31, i + 7); const x = (i + (riz ? (h - .5) * .35 : h - .5)) * p, z = (j + (riz ? (h2 - .5) * .35 : h2 - .5)) * p, d = Math.hypot(x - c.x, z - c.z); if (d > ray || d < 1.1) continue;
          const v = masque(x, z, 2) + (alea2(i >> 4, j >> 4) - .5) * .5, champ = v > .55 && masque(x, z, 0) < .1; if (riz !== champ) continue; if (masque(x, z, 0) > .06 || masque(x, z, 1) > .2) continue; if (!riz && h2 > .42 + v * .5) continue; if (dLigne(x, z, troncon) < 4.6 || !loinArbre(x, z) || !loinMaison(x, z) || (dansMare(x, z, 1.2))) continue;
          const l = s.lots[s.lots.length > 1 ? (h2 > .5 ? 1 : 0) : 0]; if (l.count >= s.max) continue; const e = (.7 + .65 * h) * (1 - doux(borne((d - ray * .75) / (ray * .25), 0, 1)) * .8);
          l.setMatrixAt(l.count++, mt.compose(vp.set(x, sol(x, z), z), qt.setFromAxisAngle(axeY, h2 * 17), vs.setScalar(e))); } }
    for (const s of SEMIS) for (const l of s.lots) { l.instanceMatrix.needsUpdate = true; l.visible = l.count > 0; } }
  // roseaux au bord des mares, nénuphars, buissons, touffes au bord de la piste
  { const ros = [], nen = [], bu0 = [], bu1 = [], bord = [];
    mares.forEach((m, k) => { for (let i = 1; i < m.p.length; i++) { const a = m.p[i - 1], b = m.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < L; d += 1.3) { const h = alea2(k * 97 + i, d | 0); if (h > .55 || frac(h * 37 + (d / 9)) > .6) continue; const x = a[0] + (b[0] - a[0]) * d / L + (alea2(i, d) - .5) * 2.4, z = a[1] + (b[1] - a[1]) * d / L + (alea2(d, i) - .5) * 2.4; if (dLigne(x, z, troncon) > 6) ros.push([x, m.y - .25, z, .55 + h]); } }
      for (let i = 0; i < m.aire / 22 && i < 260; i++) { const x = m.x0 + alea2(k, i) * (m.x1 - m.x0), z = m.z0 + alea2(i, k + 5) * (m.z1 - m.z0); if (dedansPoly(x, z, m.p) && alea2(Math.round(x / 14), Math.round(z / 14)) > .45) { const d = dLigne(x, z, [...m.p, m.p[0]]); if (d > 1.2 && d < 16) nen.push([x, m.y + .004, z, .8 + .5 * alea2(i, 3)]); } } });
    for (let i = 0; i < 3200; i++) { const r = 14 + 1100 * Math.sqrt(i / 3200), a = i * OR, x = Math.cos(a) * r - 40, z = Math.sin(a) * r - 50; if (masque(x, z, 0) > .05 || masque(x, z, 1) > .1 || dLigne(x, z, troncon) < 8 || !loinArbre(x, z) || !loinMaison(x, z) || dansMare(x, z, 2)) continue; const v = Math.abs(x) < 768 && Math.abs(z) < 768 ? masque(x, z, 2) : .5; if (alea2(i, 9) > v * .8 + .05) continue; (alea2(i, 2) > .45 ? bu1 : bu0).push([x, sol(x, z) - .1, z, .6 + 1.5 * alea2(i, 4) * (r > 200 ? 1.7 : 1)]); }
    for (let i = 0; i < 1600; i++) { const h = alea2(i, 71), t = frac(i * PHI), s = sur(troncon, t), c = (i & 1 ? 1 : -1) * (4.2 + 4.5 * h * h); const x = s[0] + s[3] * c, z = s[1] - s[2] * c; if (loinArbre(x, z) && loinMaison(x, z) && !dansMare(x, z, .5)) bord.push([x, sol(x, z) - .03, z, .45 + .6 * alea2(i, 5)]); }
    const poser = (nom, m, L, ombre) => { const i = lot(M[nom], m, L.length, ombre); L.forEach(([x, y, z, e], k) => i.setMatrixAt(i.count++, mt.compose(vp.set(x, y, z), qt.setFromAxisAngle(axeY, k * OR), vs.setScalar(e)))); i.visible = i.count > 0; return i; };
    poser('roseau', brin('bao-roseau', '.05', '.2', 0), ros, false); poser('nenuphar', calme, nen, false); poser('fleur', calme, nen.filter((_, i) => i % 3 === 0), false); poser('herbe1', herbeM, bord, false);
    const fb = mater(new T.MeshLambertMaterial({ map: tF, alphaTest: .42, side: T.DoubleSide, vertexColors: true, color: '#a6b48a' }), 'bao-buisson', s => { vent('.012', '.3')(s); translucide(s, '.9'); });
    poser('buisson0_bois', bois, bu0, true); poser('buisson0_feuille', fb, bu0, true); poser('buisson1_bois', bois, bu1, true); poser('buisson1_feuille', fb, bu1, true); }
  // le point et la direction d'une ligne à la fraction t
  function sur(L, t) { let tot = 0; const d = []; for (let i = 1; i < L.length; i++) { const l = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); d.push(l); tot += l; } let s = borne(t, 0, 1) * tot, i = 0; while (i < d.length - 1 && s > d[i]) s -= d[i++]; const a = L[i], b = L[i + 1], f = d[i] ? s / d[i] : 0, dx = (b[0] - a[0]) / (d[i] || 1), dz = (b[1] - a[1]) / (d[i] || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, dx, dz, tot]; }
  // ---- quelques zébus au pré (zébu malgache : bosse et cornes en lyre, tiré du bœuf moka de la basse-cour), à l'écart de la piste
  const zg = await new Promise((ok, ko) => new GLTFLoader().load(base + 'baobabs-zebu.glb', ok, undefined, ko)), ZEBUS = [];
  { let k = 0; for (let i = 0; i < 900 && ZEBUS.length < 9; i++) { const s = sur(troncon, frac(i * PHI)), c = (i & 1 ? 1 : -1) * (11 + 34 * alea2(i, 11)), x = s[0] + s[3] * c, z = s[1] - s[2] * c; if (!loinArbre(x - 1.5, z) || !loinArbre(x + 1.5, z) || !maisons.every(o => Math.hypot(o.x - x, o.z - z) > o.r + 2.5) || dansMare(x, z, 2) || ZEBUS.some(o => Math.hypot(o.position.x - x, o.position.z - z) < 6)) continue;
      const o = clone(zg.scene); o.position.set(x, sol(x, z) - .02, z); o.rotation.y = i * OR; o.scale.setScalar(.86 + .12 * alea2(i, 3)); const niv = {}; o.traverse(q => { if (q.name === 'haut' || q.name === 'moyen' || q.name === 'loin') niv[q.name] = q; if (q.isMesh) { q.castShadow = q.receiveShadow = true; q.frustumCulled = false; } }); o.userData = { niv, mix: new T.AnimationMixer(o), t: alea2(i, 5) * 9 }; if (zg.animations[0]) o.userData.mix.clipAction(zg.animations[0], o).play(); sc.add(o); ZEBUS.push(o); k++; } }
  function zebus() { for (const o of ZEBUS) { const d = o.position.distanceTo(cam.position), n = o.userData.niv, l = d < 22 ? 'haut' : d < 90 ? 'moyen' : 'loin'; for (const k in n) n[k].visible = k === l; o.visible = d < 500; o.userData.mix.setTime((o.userData.t + U.t.value * .5) % (zg.animations[0] ? zg.animations[0].duration : 1)); } }

  // ---- la piste de latérite : deux ornières, un bombé clair entre elles, les bords qui se perdent
  { const pos = [], uv = [], idx = [], L = troncon, tot = sur(L, 0)[4], n = Math.ceil((tot + 500) / 2), large = [-4.4, -3, -1.5, 0, 1.5, 3, 4.4];
    const A = sur(L, 0), B = sur(L, 1), point = d => d < 0 ? [A[0] + A[2] * d, A[1] + A[3] * d, A[2], A[3]] : d > tot ? [B[0] + B[2] * (d - tot), B[1] + B[3] * (d - tot), B[2], B[3]] : sur(L, d / tot);
    for (let i = 0; i <= n; i++) { const d = -250 + i * 2, p = point(d); for (const c of large) { const x = p[0] + p[3] * c, z = p[1] - p[2] * c; pos.push(x, sol(x, z) + .03 + (1 - Math.abs(c) / 4.4) * .02, z); uv.push(c, d); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const a = i * 7 + k; idx.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); if (q.attributes.normal.getY(20) < 0) { q.index.array.reverse(); q.computeVertexNormals(); }
    const m = mater(new T.MeshStandardMaterial({ map: tL, normalMap: tLn, roughness: .95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 'bao-piste', s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 kU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nkU=uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 kU;\n' + BRUIT).replace('#include <map_fragment>', `{float a=abs(kU.x),n1=fb(kU*vec2(.9,.16)),n2=fb(kU*3.1);vec3 c=texture2D(map,kP.xz*.21).rgb*vec3(1.16,.99,.82)*(.8+.4*fb(kP.xz*.06));
float orn=1.-smoothstep(.22,.62,abs(a-1.55+(n1-.5)*.55));c*=1.-orn*.20;c=mix(c,c*vec3(1.18,1.14,1.08),1.-smoothstep(.2,1.0,a+(n2-.5)*.6));
float flaque=smoothstep(.70,.80,fb(vec2(kU.x*.55,kU.y*.085)))*orn;c=mix(c,vec3(.13,.07,.035),flaque*.75);
diffuseColor.rgb=c;diffuseColor.a=smoothstep(4.4,2.9,a+(n1-.5)*1.7+(n2-.5)*.8);}`); });
    const o = new T.Mesh(q, m); o.receiveShadow = true; o.renderOrder = 1; o.frustumCulled = false; sc.add(o); }

  // ---- les maisons, posées sur le sol
  for (const [n, m] of [['village_paroi', maisonM(tPa)], ['village_chaume', maisonM(tC)], ['village_bois', bois], ['village_noir', new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })]]) { const q = M[n]; if (!q) continue; if (m.map) { m.map.flipY = false; m.map.needsUpdate = true; } const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + sol(p.getX(i), p.getZ(i)) - .08); const o = new T.Mesh(q, m); o.castShadow = o.receiveShadow = true; sc.add(o); }

  // ---- l'eau : elle reflète le ciel et les arbres
  const miroir = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 2 }), camM = new T.PerspectiveCamera(), MT = new T.Matrix4();
  const eau = new T.ShaderMaterial({ transparent: true, fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {}]), vertexShader: '#include <common>\n#include <fog_pars_vertex>\nuniform mat4 mt;varying vec4 vm;varying vec3 kP;void main(){kP=(modelMatrix*vec4(position,1.)).xyz;vm=mt*vec4(kP,1.);vec4 mvPosition=viewMatrix*vec4(kP,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: '#include <common>\n#include <fog_pars_fragment>\nuniform sampler2D tR;uniform float kt;uniform vec3 uSol,uLum;varying vec4 vm;varying vec3 kP;\n' + BRUIT + `void main(){vec3 v=normalize(cameraPosition-kP);float d=length(cameraPosition-kP);vec2 q=kP.xz;
float e=.06;vec2 w=vec2(kt*.09,kt*.05);float h=fb(q*.55+w),hx=fb((q+vec2(e,0.))*.55+w),hz=fb((q+vec2(0.,e))*.55+w);float vent=smoothstep(.35,.75,fb(q*.035+kt*.01));vec3 n=normalize(vec3((h-hx)*.9*(.25+vent),1.,(h-hz)*.9*(.25+vent)));
vec2 uv=vm.xy/vm.w+n.xz*(.55/(1.+d*.05))*.12;vec3 ref=texture2D(tR,uv).rgb;float F=.06+.94*pow(1.-max(0.,dot(n,v)),3.5);
vec3 fond=vec3(.040,.030,.014)*(uLum*.5+.15);vec3 c=mix(fond,ref*.92,clamp(F*1.35,0.,1.));
c+=uLum*pow(max(0.,dot(reflect(-v,n),uSol)),420.)*1.6;float alg=smoothstep(.60,.74,fb(q*.16+7.))*smoothstep(.45,.7,fb(q*2.6));c=mix(c,vec3(.09,.13,.02)*(uLum*.6+.2),alg*.75);
gl_FragColor=vec4(c,.97);
#include <fog_fragment>
}` });
  Object.assign(eau.uniforms, { tR: { value: miroir.texture }, mt: { value: MT }, kt: U.t, uSol: u.uSol, uLum: u.uLum });
  const EAUX = mares.map(m => { const q = new T.ShapeGeometry(new T.Shape(m.p.map(p => new T.Vector2(p[0], -p[1])))); q.rotateX(-Math.PI / 2); const o = new T.Mesh(q, eau); o.position.y = m.y; o.renderOrder = 2; sc.add(o); return o; });

  // ---- le ciel
  const dome = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({ uniforms: { kt: U.t, uSol: u.uSol, uLum: u.uLum, uHaut: u.uHaut, uHor: u.uHor, uCiel: u.uCiel, uNuit: u.uNuit, uSec: u.uSec }, side: T.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',
    fragmentShader: 'uniform vec3 uSol,uLum,uHaut,uHor,uCiel;uniform float kt,uNuit,uSec;varying vec3 v;\n' + BRUIT + `void main(){vec3 d=normalize(v);float h=max(d.y,0.);float s=max(0.,dot(d,uSol));
vec3 c=mix(uHor,uCiel,smoothstep(0.,.20,h));c=mix(c,uHaut,smoothstep(.12,.75,h));
float soir=1.-smoothstep(.03,.40,uSol.y);vec3 feu=vec3(1.25,.34,.06);c=mix(c,feu,soir*(1.-uNuit)*pow(s,3.)*(1.-smoothstep(0.,.45,h)));c+=vec3(.55,.10,.16)*soir*(1.-uNuit)*(1.-smoothstep(.04,.30,h))*.35;
c+=uLum*(pow(s,9.)*.16+pow(s,90.)*.45)+uLum*smoothstep(.99985,.99993,s)*9.*(1.-uNuit*.8);
if(d.y>0.){vec2 p=d.xz/(d.y+.11);
 float n=fb(p*1.15+kt*.003+fb(p*2.6)*.55);float couv=mix(.55,.66,uSec);float k=smoothstep(couv,couv+.24,n)*smoothstep(.015,.14,d.y);
 float n2=fb(p*1.15+kt*.003+fb(p*2.6)*.55+uSol.xz*.09);float eclair=clamp(.55+(n-n2)*3.,0.,1.);
 vec3 omb=mix(uCiel*.72,vec3(.20,.08,.13),soir);vec3 lumn=mix(uLum*.52+uCiel*.25,vec3(1.5,.55,.16),soir*(.35+.65*s));vec3 cn=mix(omb,lumn,eclair+pow(s,5.)*.3);cn=mix(cn,vec3(.02,.03,.06),uNuit);
 c=mix(c,cn,k*.92);
 float ci=smoothstep(.52,.86,fb(p*vec2(.34,1.9)+3.+kt*.001))*smoothstep(.06,.3,d.y);c=mix(c,mix(uLum*.4+uCiel*.6,vec3(1.3,.40,.30),soir),ci*.38*(1.-uNuit));
 if(uNuit>.01){vec2 g=p*260.;float st=step(.9975,al(floor(g)))*smoothstep(.45,.1,length(fract(g)-.5));c+=vec3(st*(.4+.6*al(floor(g)+7.)))*uNuit*(1.-k);}}
if(d.y<0.)c=mix(uHor,uHor*.55,min(1.,-d.y*6.));gl_FragColor=vec4(c,1.);}` })); dome.renderOrder = -9; dome.frustumCulled = false; sc.add(dome);
  // ---- la poussière de latérite, qui s'allume à contre-jour
  { const n = 1400, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = alea2(i, 1) * 40 - 20; pos[i * 3 + 1] = alea2(i, 2) ** 2 * 5; pos[i * 3 + 2] = alea2(i, 3) * 40 - 20; }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(pos, 3)); const m = new T.ShaderMaterial({ uniforms: { kt: U.t, uSol: u.uSol, uLum: u.uLum, uSec: u.uSec }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'uniform float kt,uSec;uniform vec3 uSol;varying float a;void main(){vec3 p=position;p.x+=sin(kt*.13+position.z)*1.2+kt*.18;p.z+=cos(kt*.11+position.x)*1.2;p.xz=mod(p.xz-cameraPosition.xz+20.,40.)-20.+cameraPosition.xz;p.y=position.y+cameraPosition.y-1.6+sin(kt*.3+position.x*3.)*.15;vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float d=length(mv.xyz);gl_PointSize=clamp(14./d,1.,5.);a=(.10+uSec*.12)*pow(max(0.,dot(normalize(p-cameraPosition),uSol)),4.)*smoothstep(1.,4.,d)*smoothstep(24.,8.,d);}',
      fragmentShader: 'uniform vec3 uLum;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.||a<.004)discard;gl_FragColor=vec4(uLum*vec3(1.,.66,.36)*a*(1.-r),1.);}' }); const o = new T.Points(q, m); o.frustumCulled = false; o.renderOrder = 6; sc.add(o); }

  // ---- la lumière suit l'heure
  const C = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  function lumiere() { const s = U.sol.value, nuit = U.nuit.value, sy = s.y, jour = doux(borne((sy - .005) / .10, 0, 1)) * .55 + .45, soir = 1 - doux(borne((sy - .02) / .42, 0, 1));
    u.uSol.value.copy(s); u.uNuit.value = nuit;
    u.uLum.value.copy(nuit > .5 ? new T.Color('#5b74b8') : C('#fff1d8', '#ff9a4a', soir ** 1.6)).multiplyScalar(nuit > .5 ? .55 : jour);
    u.uHaut.value.copy(C('#2f74b8', '#26406e', soir)).lerp(new T.Color('#03060f'), nuit); u.uCiel.value.copy(C('#82b4d8', '#8a7590', soir)).lerp(new T.Color('#081020'), nuit); u.uHor.value.copy(C('#cfdfe4', '#f3955a', soir)).lerp(new T.Color('#0d1626'), nuit);
    LUX.color.copy(u.uLum.value); LUX.intensity = nuit > .5 ? 2.2 : 3.1; HEM.color.copy(u.uCiel.value).lerp(new T.Color('#ffffff'), .12); HEM.groundColor.set('#6e5240').multiplyScalar(1 - nuit * .85); HEM.intensity = nuit > .5 ? 3.2 : 1.05 + soir * .35;
    sc.fog.color.copy(u.uHor.value).lerp(u.uCiel.value, .25); sc.fog.density = .00018 + soir * .00012; }

  // ---- image : rendu large gamme, éblouissement doux, courbe de film
  const scene1 = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }), qa = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }), qb = qa.clone(), plein = new T.Mesh(new T.PlaneGeometry(2, 2)), scP = new T.Scene(), camP = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); scP.add(plein); plein.frustumCulled = false;
  const VP = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const flou = new T.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new T.Vector2() }, s: { value: 0 } }, depthTest: false, depthWrite: false, vertexShader: VP, fragmentShader: 'uniform sampler2D t;uniform vec2 d;uniform float s;varying vec2 v;void main(){vec3 c=vec3(0.);float w[5]=float[](.227,.195,.122,.054,.016);for(int i=-4;i<=4;i++){vec3 k=texture2D(t,v+d*float(i)).rgb;c+=max(vec3(0.),k-s)*w[abs(i)];}gl_FragColor=vec4(c,1.);}' });
  const fin = new T.ShaderMaterial({ uniforms: { t: { value: scene1.texture }, b: { value: qa.texture }, expo: { value: 1 } }, depthTest: false, depthWrite: false, vertexShader: VP, fragmentShader: `uniform sampler2D t,b;uniform float expo;varying vec2 v;
void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*.55;c*=expo;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);float l=dot(c,vec3(.213,.715,.072));c=mix(vec3(l),c,1.10);vec2 q=v-.5;c*=1.-dot(q,q)*.34;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
  const passe = (m, cible) => { plein.material = m; ren.setRenderTarget(cible); ren.render(scP, camP); };

  // ---- les points de vue
  const VRAI = 'La piste, la place des baobabs, les mares et les maisons sont relevées (OpenStreetMap) ; la forme de chaque arbre et de chaque maison est imaginée.';
  const grande = mares.filter(m => m.aire > 900).map(m => ({ m, n: ARBRES.filter(o => Math.hypot(o.x - m.cx, o.z - m.cz) < 260).length })).sort((a, b) => b.n / (1 + Math.hypot(b.m.cx + 40, b.m.cz + 50) / 120) - a.n / (1 + Math.hypot(a.m.cx + 40, a.m.cz + 50) / 120))[0].m;
  const VUES = { piste: { nom: 'Sur la piste', geste: 'Marcher', p: .22, mot: VRAI + ' Glisse pour regarder autour de toi.' }, mare: { nom: 'Au bord de la mare', geste: 'Longer l’eau', p: .5, mot: 'Les arbres se reflètent dans une mare relevée près de l’allée. ' + VRAI },
    soir: { nom: 'Coucher de soleil', geste: 'Se déplacer', p: .5, h: 18.3, mot: 'Le soleil se couche à sa vraie place pour aujourd’hui. Change l’heure avec le curseur.' }, zebus: { nom: 'Les zébus', geste: 'Tourner autour', p: .5, h: 16.6, mot: 'Des zébus au pré, près de la piste. Leur place est imaginée.' }, haut: { nom: 'Vue d’en haut', geste: 'Descendre', p: .2, mot: 'Toute la place des baobabs autour de l’allée. ' + VRAI } };
  let soirCle = '', soirQ = null, vue = 'piste', av = .22, lac = 0, tan = 0; const foyer = new T.Vector3();
  const regard = (x, y, z, cx, cy, cz) => { cam.position.set(x, y, z); const dx = cx - x, dy = cy - y, dz = cz - z; let cap = Math.atan2(dx, -dz) + lac, inc = borne(Math.atan2(dy, Math.hypot(dx, dz)) + tan, -1.3, 1.4); cam.lookAt(x + Math.sin(cap) * Math.cos(inc), y + Math.sin(inc), z - Math.cos(cap) * Math.cos(inc)); cam.updateMatrixWorld(); };
  function placer() {
    if (libre) { libre.regarder(cam, foyer); return; }
    if (vue === 'piste') { const s = sur(troncon, .06 + av * .9), x = s[0] + s[3] * 1.1, z = s[1] - s[2] * 1.1, y = sol(x, z) + 1.65; regard(x, y, z, x + s[2] * 20, y + (cam.aspect < 1 ? 6.2 : 4), z + s[3] * 20); foyer.set(x + s[2] * 45, sol(x, z), z + s[3] * 45); }
    else if (vue === 'zebus') { let o = ZEBUS[0], meil = -1e9; for (const z of ZEBUS) { const n = -dLigne(z.position.x, z.position.z, troncon) - Math.hypot(z.position.x + 40, z.position.z + 50) * .1; if (n > meil) { meil = n; o = z; } } const q = o.position, s = u.uSol.value, a = Math.atan2(s.z, s.x) + .5 + (av - .5) * 4, x = q.x + Math.cos(a) * 7, z = q.z + Math.sin(a) * 7; regard(x, sol(x, z) + 1.75, z, q.x, sol(q.x, q.z) + (cam.aspect < 1 ? .9 : .35), q.z); foyer.copy(q); }
    else if (vue === 'haut') { const d = 520 - 360 * doux(av), a = .7; regard(-10 + Math.sin(a) * d * .25, 40 + d * .48, -80 + d * .80, -10, 6, -100); foyer.set(-10, 8, -80); }
    else { const m = grande; let cx = 0, cz = 0, n = 0; for (const o of ARBRES) { const d = Math.hypot(o.x - m.cx, o.z - m.cz); if (d < 260 && o.prox < 60) { const w = 1 / (40 + d); cx += o.x * w; cz += o.z * w; n += w; } } cx /= n; cz /= n;
      // un endroit dégagé : ni maison ni tronc sur place, et la vue libre devant ; au coucher, le soleil est derrière les arbres
      const libre = (x, z, tx, tz) => { const L = Math.hypot(tx - x, tz - z), dx = (tx - x) / L, dz = (tz - z) / L; return maisons.every(o => Math.hypot(o.x - x, o.z - z) > o.r + 6 && dSeg(o.x, o.z, [x, z], [x + dx * 45, z + dz * 45]) > o.r + 1.5) && ARBRES.every(o => Math.hypot(o.x - x, o.z - z) > o.r + 9 && (Math.hypot(o.x - tx, o.z - tz) < 1 || dSeg(o.x, o.z, [x, z], [x + dx * 30, z + dz * 30]) > o.r + 3)); };
      const essayer = (base, pt) => { for (let k = 0; k < 60; k++) { const e = (k + 1 >> 1) * (k & 1 ? .1 : -.1), q = pt(base + e); if (libre(...q)) return q; } return pt(base); };
      const t = (av - .5) * 1.3, rx = (m.x1 - m.x0) / 2 + 9, rz = (m.z1 - m.z0) / 2 + 9; let q;
      if (vue === 'mare') q = essayer(Math.atan2(m.cz - cz, m.cx - cx), a => [m.cx + Math.cos(a + t) * rx, m.cz + Math.sin(a + t) * rz, m.cx * .35 + cx * .65, m.cz * .35 + cz * .65]);
      else { const sx = u.uSol.value.x, sz = u.uSol.value.z, L = Math.hypot(sx, sz) || 1, dx = sx / L, dz = sz / L, cle = [Math.round(dx * 25), Math.round(dz * 25)].join();
        if (cle !== soirCle) { soirCle = cle; let meil = null; for (const k of mares) { if (k.aire < 500) continue; for (const recul of [7, 16, 30]) for (const cote of [0, -10, 10, -22, 22]) { const r = Math.hypot(k.x1 - k.x0, k.z1 - k.z0) * .36 + recul, x = k.cx - dx * r - dz * cote, z = k.cz - dz * r + dx * cote; if (dansMare(x, z, 1) || !libre(x, z, x + dx * 100, z + dz * 100)) continue;
              let n = 0; for (const o of ARBRES) { const ox = o.x - x, oz = o.z - z, d = Math.hypot(ox, oz), c = (ox * dx + oz * dz) / d; if (c > .80 && d > 35 && d < 420) n += (o.prox < 60 ? 2 : 1) * 90 / (60 + d); } const note = n - recul * .02 - Math.abs(cote) * .01; if (!meil || note > meil[0]) meil = [note, x, z]; } } soirQ = meil ? [meil[1], meil[2]] : [m.cx - dx * rx, m.cz - dz * rz]; }
        const x = soirQ[0] - dz * (av - .5) * 30, z = soirQ[1] + dx * (av - .5) * 30; q = [x, z, x + dx * 120, z + dz * 120]; }
      const [x, z, tx, tz] = q;
      let y = Math.max(sol(x, z), dansMare(x, z) ? grande.y : -99) + 1.7; const d = Math.hypot(tx - x, tz - z); regard(x, y, z, tx, y + d * (cam.aspect < 1 ? .13 : .085), tz); foyer.set((x + tx) / 2, sol(tx, tz), (z + tz) / 2); }
  }
  let ombreA = '';
  function ombres() { const haut = vue === 'haut', r = haut ? 420 : 110, k = [haut, Math.round(foyer.x / 12), Math.round(foyer.z / 12), u.uSol.value.x.toFixed(3), u.uSol.value.y.toFixed(3), u.uSec.value].join(); if (k === ombreA) return; ombreA = k; const c = LUX.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 1400; c.updateProjectionMatrix(); LUX.shadow.normalBias = haut ? .7 : .14; LUX.target.position.copy(foyer); LUX.target.updateMatrixWorld(); const s = u.uSol.value; LUX.position.set(s.x, Math.max(s.y, .045), s.z).normalize().multiplyScalar(620).add(foyer); ren.shadowMap.needsUpdate = true; }
  const taille2 = new T.Vector2();
  function image() {
    ren.getDrawingBufferSize(taille2); const W = taille2.x, H2 = taille2.y; if (scene1.width !== W || scene1.height !== H2) { scene1.setSize(W, H2); qa.setSize(W >> 2, H2 >> 2); qb.setSize(W >> 2, H2 >> 2); miroir.setSize(W >> 1, H2 >> 1); }
    ren.shadowMap.enabled = true; ren.shadowMap.autoUpdate = false;
    // le reflet : la même scène vue de sous l'eau, pour la mare la plus proche de l'œil
    let m = null, md = 1e9; for (const k of mares) { const d = Math.hypot(k.cx - cam.position.x, k.cz - cam.position.z) - Math.sqrt(k.aire) / 2; if (d < md) { md = d; m = k; } }
    if (m && md < 260) { const hh = m.y; camM.copy(cam); camM.position.y = 2 * hh - cam.position.y; const dir = cam.getWorldDirection(vp); camM.up.set(0, 1, 0); camM.lookAt(camM.position.x + dir.x, camM.position.y - dir.y, camM.position.z + dir.z); camM.updateMatrixWorld();
      MT.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(camM.projectionMatrix).multiply(camM.matrixWorldInverse);
      for (const e of EAUX) e.visible = false; const verts = SEMIS.flatMap(s => s.lots).map(l => [l, l.visible]); verts.forEach(([l]) => l.visible = false); ren.clippingPlanes = [new T.Plane(new T.Vector3(0, 1, 0), -hh + .03)]; ren.setRenderTarget(miroir); ren.clear(); ren.render(sc, camM); ren.clippingPlanes = []; for (const e of EAUX) e.visible = true; verts.forEach(([l, v]) => l.visible = v); }
    ren.setRenderTarget(scene1); ren.clear(); ren.render(sc, cam); const t = ren.info.render.triangles, a = ren.info.render.calls;
    flou.uniforms.t.value = scene1.texture; flou.uniforms.s.value = 1.05; flou.uniforms.d.value.set(2.4 / W * 2, 0); passe(flou, qb); flou.uniforms.t.value = qb.texture; flou.uniforms.s.value = 0; flou.uniforms.d.value.set(0, 2.4 / H2 * 2); passe(flou, qa);
    fin.uniforms.expo.value = U.nuit.value > .5 ? 1.7 : 1.02 + (1 - doux(borne(u.uSol.value.y / .4, 0, 1))) * .1; passe(fin, null); return [t, a];
  }
  let dern = '', dernier = [0, 0];
  // se balader dans l'allée : ni dans l'eau, ni à travers un tronc, une maison ou un zébu
  let libre = null;
  const marche = { base: { haut: 'piste' }, vitesse: 4.5, sol(x, z) { if (Math.abs(x) > 700 || Math.abs(z) > 700 || dansMare(x, z)) return null; if (ARBRES.some(o => Math.hypot(x - o.x, z - o.z) < o.r + .35) || maisons.some(o => Math.hypot(x - o.x, z - o.z) < o.r - .3) || ZEBUS.some(o => Math.hypot(x - o.position.x, z - o.position.z) < 1.3)) return null; return sol(x, z); } };
  return { marche, promener(b) { libre = b; dern = semeA = ''; }, VUES, scene: sc, camera: cam, vif: true, bas: true, heure: true,
    choisir(n) { libre = null; vue = n; av = VUES[n].p; lac = tan = 0; dern = ombreA = semeA = ''; lumiere(); placer(); },
    vue: () => vue, avancer: v => { av = borne(v, 0, 1); }, ou: () => av, tourner(dx, dy) { const k = cam.fov / 58 * .0042; lac -= dx * k; tan = borne(tan + dy * k, -1.2, 1.2); },
    taille(W, H) { cam.aspect = W / H; cam.fov = W / H < 1 ? 74 : 56; cam.setViewOffset(W, H, 0, Math.round(H * (W / H < 1 ? .17 : .14)), W, H); dern = ''; }, alleger(v) { leger = v; dern = semeA = ''; },
    saison(v) { if (v !== undefined) { u.uSec.value = v ? 1 : 0; dern = ombreA = semeA = ''; } return u.uSec.value; },
    dessiner() { lumiere(); placer(); const k = [vue, Math.round(cam.position.x / 6), Math.round(cam.position.z / 6), u.uSec.value, leger].join(); if (k !== dern) { trierArbres(); dern = k; ombreA = ''; } semer(); zebus(); ombres(); dernier = image(); },
    etat: () => ({ vue, av, triangles: dernier[0], appels: dernier[1], arbres: ARBRES.length, sec: u.uSec.value, y: cam.position.y, zebus: ZEBUS.length, pres: Math.min(...ARBRES.map(o => Math.hypot(o.x - cam.position.x, o.z - cam.position.z) - o.r)), maison: maisons.some(o => Math.hypot(o.x - cam.position.x, o.z - cam.position.z) < o.r - .8) }) };
}
