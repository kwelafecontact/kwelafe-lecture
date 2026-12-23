/* Le vrai sol sous un décor du Bestiaire : la pente et les creux de la carte de l'île, en mètres, autour de l'animal.
 * Calcul pur (aucune image, testé par tests/vrai-sol.test.cjs). Le décor garde un replat sous l'animal, là où ses arbres et ses roches sont posés ;
 * au-delà, le sol rejoint le relief affiché par la carte, à la même hauteur, et s'efface : la montagne qu'on voit derrière est la vraie. */
const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* o : { haut(x, z) le relief fin en mètres, maille(x, z) la hauteur affichée en mètres (x, z en km), x, z le centre en km }.
 * En option : cap (radians) tourne le décor pour que son devant (+z) regarde de ce côté de la carte ; base (mètres) est l'altitude du zéro du décor (la mer pour une falaise).
 * Rend r(x, z) : hauteur en mètres par rapport au centre, x et z en mètres. Près du centre le relief fin, au loin exactement la surface affichée. */
export function reliefAutour(o) {
  const m0 = o.base === undefined ? o.maille(o.x, o.z) : o.base, f0 = o.base === undefined ? o.haut(o.x, o.z) : o.base, S = Math.sin(o.cap || 0), K = Math.cos(o.cap || 0);
  const r = (x, z) => { const u = o.x + (x * K + z * S) / 1000, v = o.z + (z * K - x * S) / 1000, k = lisse(22, 52, Math.hypot(x, z)); return k >= 1 ? o.maille(u, v) - m0 : (o.haut(u, v) - f0) * (1 - k) + (o.maille(u, v) - m0) * k; };
  /* la pente autour de l'animal : combien ça monte en un mètre, et de quel côté */
  const d = 30, gx = (r(d, 0) - r(-d, 0)) / 2 / d, gz = (r(0, d) - r(0, -d)) / 2 / d; r.pente = Math.hypot(gx, gz); r.alt = m0; r.lieu = (x, z) => [o.x + (x * K + z * S) / 1000, o.z + (z * K - x * S) / 1000]; return r;
}
/* le sol du décor posé sur ce relief : « local » est le sol inventé (bosses, mare, terrier), gardé jusqu'à « a » mètres et oublié à « b » ; le replat fait « plat » mètres */
export function relier(relief, local, plat, a, b) {
  if (!relief) return local;
  return (x, z) => { const d = Math.hypot(x, z), k = 1 - lisse(a, b, d); return (k ? local(x, z) * k : 0) + relief(x, z) * lisse(plat, plat + 24, d); };
}
/* transparence du bord : le sol du décor laisse la place à celui de la carte entre r0 et r1 */
export const bord = (x, z, r0, r1) => 1 - lisse(r0, r1, Math.hypot(x, z));

/* Les falaises de la côte, cherchées sur le relief affiché : la mer devant, un à-pic derrière. o : { maille(x, z) en m, W, H (km), pas (km) }.
 * Rend [{ x, z (km), cap (vers le large), h (hauteur en m à 70 m du bord) }]. Lieux calculés, pas des lieux de nids. */
export function falaisesCote(o) {
  const l = [], pas = o.pas || .08, M = o.maille; for (let z = -o.H / 2 + .3; z < o.H / 2 - .3; z += pas) for (let x = -o.W / 2 + .3; x < o.W / 2 - .3; x += pas) {
    const m = M(x, z); if (m < .5 || m > 60) continue; const e = .05, gx = M(x + e, z) - M(x - e, z), gz = M(x, z + e) - M(x, z - e), g = Math.hypot(gx, gz); if (g < 22) continue; const s = -gx / g, k = -gz / g;
    let d = 0; while (d < .13 && M(x + s * d, z + k * d) > 3) d += .006; if (d >= .13) continue; const X = x + s * d, Z = z + k * d, h = M(X - s * .07, Z - k * .07); if (h < 24) continue;          // le pied de l'à-pic
    let ok = true; for (const [a, b] of [[0, .06], [0, .15], [0, .4], [0, .9], [-.05, .09], [.05, .09], [-.2, .35], [.2, .35]]) if (M(X + s * b + k * a, Z + k * b - s * a) > .5) { ok = false; break; } if (ok && [-.045, .045].some(a => M(X - s * .06 + k * a, Z - k * .06 - s * a) < 14)) ok = false; if (ok) l.push({ x: X, z: Z, cap: Math.atan2(s, k), h });
  } return l;
}
/* En mer, à bonne distance de la côte la plus proche. o : { maille(x, z) en m, x, z (km), min, max (km) } ; rend { x, z, d (km), vers (radians, la direction de la côte) } ou null */
export function enMer(o) {
  const M = o.maille; if (M(o.x, o.z) > .5) return null; let b = null; for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, s = Math.sin(a), k = Math.cos(a); for (let d = .04; d < (b ? b.d : 16); d += .04) if (M(o.x + s * d, o.z + k * d) > .5) { b = { d, a, s, k }; break; } }
  if (!b) return null; const d = Math.min(o.max, Math.max(o.min, b.d)), g = b.d - d, x = o.x + b.s * g, z = o.z + b.k * g; return M(x, z) > .5 ? null : { x, z, d, vers: b.a };
}
/* Le point d'une rivière le plus proche. seg : [[x1, z1, x2, z2]...] en km, de l'amont vers l'aval ; bon(x, z, dx, dz) refuse un endroit ; rend { x, z, d (km), cap (vers l'aval) } ou null au-delà de rMax km */
export function surRiviere(seg, x, z, rMax, bon) {
  let b = null, m = rMax * rMax; for (const s of seg) { const a = s[2] - s[0], c = s[3] - s[1], n = a * a + c * c; if (!n) continue; const t = Math.max(0, Math.min(1, ((x - s[0]) * a + (z - s[1]) * c) / n)), u = s[0] + a * t, v = s[1] + c * t, d = (u - x) * (u - x) + (v - z) * (v - z); if (d < m && (!bon || bon(u, v, a / Math.sqrt(n), c / Math.sqrt(n)))) { m = d; b = { x: u, z: v, d: Math.sqrt(d), cap: Math.atan2(a, c) }; } }
  return b;
}

/* La forêt continue au-delà du décor : les arbres de Blender du Bestiaire, photographiés une fois, plantés sur le vrai relief jusqu'à 420 m.
 * lieux() est du calcul pur (testé par tests/vrai-sol.test.cjs) ; foretLoin() dessine une nappe d'images qui se tournent vers la caméra, une par espèce d'arbre. */
const hasard = g => () => { g = (g + 0x6D2B79F5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/* décor -> [nombre d'arbres, premier mètre, espèces, part de sol laissée nue] ; les noms sont ceux des modèles */
const BOIS = ['decor/foret:tamarin', 'decor/foret:changeecorce', 'decor/foret:fanjan', 'decor/foret:fleurjaune'], VERGER = ['decor/terre:manguier', 'decor/foret:changeecorce'];
export const PEUPLES = { foret: [5200, 40, BOIS, .10], sousbois: [5200, 27, BOIS.slice(0, 3), .10], tronc: [5200, 26, BOIS.slice(0, 3), .10], vol: [900, 60, [BOIS[1], BOIS[3]], .55], jardin: [1100, 38, VERGER, .5], verger: [1100, 38, VERGER, .5], branche: [1100, 24, VERGER, .5], etang: [900, 70, [BOIS[1]], .5], falaise: [700, 45, [BOIS[1]], .5], riviere: [2600, 11, [BOIS[1], BOIS[0], BOIS[2]], .22], gites: [1100, 38, [BOIS[1]], .5] };
/* o : { n, r0, r1, nu, especes, relief(x, z) en m, alt du centre, route(x, z) en m -> vrai s'il y a une route, graine } */
export function lieux(o) {
  const r = hasard(o.graine || 1), l = [], r0 = o.r0, r1 = o.r1 || 420; for (let i = 0; i < o.n; i++) {
    const a = r() * 6.28318, d = Math.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * Math.pow(r(), 1.25)), x = Math.sin(a) * d, z = Math.cos(a) * d, k = Math.floor(r() * o.especes), s = r(), m = .5 + .3 * Math.sin(x * .031 + 2 * Math.sin(z * .017)) + .2 * Math.sin(z * .043 + x * .021);
    if (m < o.nu) continue; const y = o.relief(x, z); if (y + o.alt < (o.bas || 2)) continue; const p = Math.hypot(o.relief(x + 6, z) - o.relief(x - 6, z), o.relief(x, z + 6) - o.relief(x, z - 6)) / 12; if (p > 1.5 || o.route && o.route(x, z)) continue; l.push({ x, z, y: y - .15 - Math.min(1.4, p * .9), k, s });
  } return l;
}
export async function foretLoin(T, o) {          // o : { scene, renderer, charger, mot, relief, alt, route }
  const P = PEUPLES[o.mot]; if (!P || !o.relief) return null; const G = new T.Group(), tx = [], mats = []; const pts = lieux({ n: P[0], r0: P[1], nu: P[3], especes: P[2].length, relief: o.relief, alt: o.alt, route: o.route, bas: o.mot === 'falaise' ? 14 : 2, graine: 97 });
  for (let k = 0; k < P[2].length; k++) {
    const [f, nom] = P[2][k].split(':'), gl = await o.charger(f), g = new T.Group(); gl.scene.updateMatrixWorld(true); let m = null; gl.scene.traverse(x => { if (!m && x.name === nom) m = x; }); if (!m) continue; const c = m.clone(true); c.traverse(x => { if (x.isMesh && /feuille|petale|aile/.test(x.material.name)) { x.material.alphaTest = .45; x.material.transparent = false; x.material.side = T.DoubleSide; } }); m.matrixWorld.decompose(c.position, c.quaternion, c.scale); g.add(c); g.updateMatrixWorld(true);
    const B = new T.Box3().setFromObject(g), H = B.max.y, L = Math.max(B.max.x, -B.min.x, B.max.z, -B.min.z), im = photo(T, o.renderer, g, L, H); tx.push(im); const q = pts.filter(p => p.k === k), geo = new T.PlaneGeometry(2 * L, H + .3).translate(0, (H + .3) / 2 - .3, 0), mat = new T.MeshBasicMaterial({ map: im.texture, alphaTest: .42, side: T.DoubleSide }); mats.push(mat);
    mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec3 kp = instanceMatrix[3].xyz, ke = vec3(length(instanceMatrix[0].xyz) * sign(instanceMatrix[0].x), length(instanceMatrix[1].xyz), 1.); vec2 kd = normalize(cameraPosition.xz - kp.xz); vec4 mvPosition = viewMatrix * vec4(kp + vec3(kd.y, 0., -kd.x) * position.x * ke.x + vec3(0., position.y * ke.y, 0.), 1.); gl_Position = projectionMatrix * mvPosition;'); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '{ vec2 kx = dFdx(vMapUv) * ' + im.width.toFixed(1) + ', ky = dFdy(vMapUv) * ' + im.height.toFixed(1) + '; diffuseColor.rgb /= max(.08, sampledDiffuseColor.a); /* le fond transparent est noir : au loin il salirait les feuilles */ diffuseColor.a *= 1. + .55 * max(0., .5 * log2(max(dot(kx, kx), dot(ky, ky)))); }\n#include <alphatest_fragment>'); }; mat.customProgramCacheKey = () => 'kwforetloin' + im.width + 'x' + im.height;
    const I = new T.InstancedMesh(geo, mat, Math.max(1, q.length)), M = new T.Matrix4(), co = new T.Color(); I.count = q.length; q.forEach((p, i) => { const e = (nom === 'manguier' ? .8 : 1.35) + .85 * p.s; M.makeScale(e * (i % 2 ? 1 : -1), e, e).setPosition(p.x, p.y, p.z); I.setMatrixAt(i, M); const v = .68 + .42 * ((p.s * 7.3) % 1); I.setColorAt(i, co.setRGB(v * (.92 + .16 * p.s), v, v * .9)); }); I.frustumCulled = false; I.name = 'foret-loin'; G.add(I);
  }
  o.scene.add(G); return { G, n: pts.length, eclairer: (r, v, b) => mats.forEach(m => m.color.setRGB(r, v, b)), liberer() { o.scene.remove(G); G.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); m.dispose && m.dispose(); } }); tx.forEach(t => t.dispose()); } };
}
/* la photo d'un arbre : vu de côté, fond transparent */
function photo(T, R, g, L, H) {
  const sc = new T.Scene(), cam = new T.OrthographicCamera(-L, L, H, -.3, .1, L * 6), so = new T.DirectionalLight(0xfff0d4, 2.4); cam.position.set(0, 0, L * 3); so.position.set(.8, 1.6, 1.1); sc.add(g, new T.HemisphereLight(0xdcebff, 0x5c5a3a, 1.7), so); cam.updateMatrixWorld();
  const t = new T.WebGLRenderTarget(256, Math.max(128, Math.min(512, Math.round(256 * H / 2 / L / 64) * 64)), { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples: 4 }), cc = R.getClearColor(new T.Color()), ca = R.getClearAlpha(), av = R.getRenderTarget(), sm = R.shadowMap.enabled, ac = R.autoClear; t.texture.anisotropy = 4;
  R.autoClear = true; R.shadowMap.enabled = false; R.setClearColor(0x24331a, 0); R.setRenderTarget(t); R.clear(); R.render(sc, cam); R.setRenderTarget(av); R.setClearColor(cc, ca); R.shadowMap.enabled = sm; R.autoClear = ac; return t;
}
