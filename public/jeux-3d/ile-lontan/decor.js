/* « L'île lontan » : ce que le jeu ajoute à la carte du sucre pour qu'elle soit belle de près. Rien n'est dessiné ici : les plantes et le paille-en-queue viennent de KwFX_RESERVE (Blender), les sols de KwFX_SOLS (photos CC0), la poussière est la volute de KwFX_VEHICULES.
   Imaginé : la place des jardins le long de la voie, le chemin de terre et sa pente douce vers le port. */
const OR = 2.399963, lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, frac = x => x - Math.floor(x);

/* avant de dessiner la ville : la marche de trois mètres au-dessus du port devient une pente que des bœufs peuvent descendre */
export function relief(H, C, de) {
  const S = window.KwSucre, P = []; for (let s = 30; s <= 92; s += 1) { const q = de(...S.route.a(s)); P.push([q.x, q.z, -3.05 - 3.5 * lisse(38, 84, s)]); }
  for (let j = 0; j < C.ny; j++) for (let i = 0; i < C.nx; i++) { const e = C.x0 + 4 * i + 2 - C.ce, n = C.y1 - 4 * j - 2 - C.cn, x = e * C.u[0] + n * C.u[1], z = -(e * C.v[0] + n * C.v[1]); if (x < P[62][0] - 30 || x > P[0][0] + 30 || z < P[62][1] - 30 || z > P[0][1] + 30) continue;
    let d = 1e9, h = 0; for (const p of P) { const q = Math.hypot(p[0] - x, p[1] - z); if (q < d) { d = q; h = p[2]; } } const k = 1 - lisse(7, 22, d); if (k > 0) { const q = j * C.nx + i; H[q] = Math.round((H[q] / 50 * (1 - k) + h * k) * 50); } }
}

export async function creerDecor(K, { base, BASE_SOL = null }) {
  const { THREE, scene, S, W, ville, hSol, de, surRoute } = K, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = { objets: [] };
  /* ---- le chemin de terre : tassé, avec les ornières des charrettes ---- */
  { const n = 110, m = 25, p = [], uv = [], id = [], a = V3(), b = V3(), s0 = 14, s1 = 171;
    for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; a.copy(surRoute(Math.min(s + .5, S.route.lon))); b.copy(surRoute(s - .5)); const dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1; for (let j = 0; j < m; j++) { const o = (j / (m - 1) - .5) * 30, x = (a.x + b.x) / 2 - dz / l * o, z = (a.z + b.z) / 2 + dx / l * o; p.push(x, hSol(x, z) + .02, z); uv.push(o, s); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const q = i * m + j; id.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); { const N = g.attributes.normal; if (N.getY(20) < 0) { for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); } }
    const G = K.grain, mt = new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    mt.onBeforeCompile = s => { if (G) Object.assign(s.uniforms, G.uniforms); s.vertexShader = 'varying vec3 w_;varying vec2 c_;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nw_=(modelMatrix*vec4(position,1.)).xyz;c_=uv;');
      s.fragmentShader = 'varying vec3 w_;varying vec2 c_;float h_(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y);}\n' + (G ? G.glsl : '') + s.fragmentShader.replace('#include <color_fragment>', `
{float f=n_(w_.xz*1.3),q=n_(w_.xz*6.),o=c_.x+.35*(n_(vec2(c_.y*.12,3.))-.5);float a=abs(o),r=exp(-pow((a-.92)/.24,2.))+.55*exp(-pow((a-2.05)/.30,2.)),mil=exp(-pow(o/.42,2.));
vec3 te=vec3(.40,.285,.175)*(.80+.30*f+.16*q);te=mix(te,vec3(.29,.20,.12)*(.8+.4*q),clamp(r*(.62+.5*n_(vec2(o*3.,c_.y*.7))),0.,1.)*.75);te=mix(te,vec3(.22,.24,.09)*(.7+.6*q),mil*smoothstep(.42,.66,n_(w_.xz*.9)*.6+q*.4)*.8);
${G ? 'vec3 g_=kwSol(te,w_,distance(w_,cameraPosition),0.);te=mix(te,g_,.8);' : ''}
diffuseColor=vec4(te,smoothstep(4.4,2.4,(a+1.5*(f-.5)+.5*(q-.5))/(1.+2.3*smoothstep(48.,60.,c_.y)*smoothstep(92.,74.,c_.y)))*smoothstep(14.,22.,c_.y)*smoothstep(171.,164.,c_.y)*.94);}`); };
    const me = new THREE.Mesh(g, mt); me.receiveShadow = true; me.renderOrder = 2; scene.add(me); D.chemin = me; }
  /* ---- la poussière, l'eau qui saute : les volutes de KwFX_VEHICULES, teintées ---- */
  const volute = (n, c) => { const v = K.P.vapeur({ n, vent: [.35, 0, .2] }); v.points.material.fragmentShader = v.points.material.fragmentShader.replace('vec3(.93,.94,.96)', c); scene.add(v.points); return v; };
  const TE = volute(110, 'vec3(.78,.62,.44)'), EAU = volute(70, 'vec3(.93,.97,.98)'); let g_ = 0, roue = 0; const h = () => frac(++g_ * .618034) - .5;
  D.poussiere = (p, k = 1) => { for (let i = 0; i < 5 + 5 * k; i++) { const a = i * OR, v = (.35 + .5 * k) * (.7 + .6 * (h() + .5)); TE.souffler(p.x + Math.cos(a) * .32, p.y + .05, p.z + Math.sin(a) * .22, Math.cos(a) * v, .18 + .25 * k, Math.sin(a) * v, { taille: .13 + .08 * k, blanc: .95, force: .30 * k + .08, duree: .9 + .5 * k, grossit: 3 }); } };
  D.gerbe = (p, k = 1) => { for (let i = 0; i < 18; i++) { const a = i * OR, v = .5 + .8 * (h() + .5); EAU.souffler(p.x + Math.cos(a) * .3, p.y + .05, p.z + Math.sin(a) * .3, Math.cos(a) * v, 1.1 + 1.6 * (h() + .5), Math.sin(a) * v, { taille: .08 + .05 * k, blanc: 1, force: .5, duree: .8, grossit: 2.4 }); } };
  /* les roues et les sabots lèvent la terre du chemin */
  D.roues = (g, v, dt, choc) => { roue += dt * v * 3.2; while (roue > 1) { roue--; const c = g_++ % 4, p = V3(c % 2 ? .9 : -.9, .06, c < 2 ? -1.66 : 1.9 + h()).applyMatrix4(g.matrixWorld), a = V3(h() * .5, 0, -.35).transformDirection(g.matrixWorld); TE.souffler(p.x, p.y, p.z, a.x * v * .4, .16 + .1 * (h() + .5), a.z * v * .4, { taille: .15 + .06 * h(), blanc: .95, force: .15 + .06 * v, duree: 1.7, grossit: 4.2 }); } };
  D.maj = (dt, cam) => { TE.maj(dt); EAU.maj(dt); if (D.oiseaux) D.oiseaux(dt); };
  /* ---- les plantes de la réserve ---- */
  const RV = window.KwFX_RESERVE && window.KwReserveCatalogue ? window.KwFX_RESERVE.creer({ THREE, GLTFLoader: K.GLTFLoader, base }) : null; if (!RV) return D;
  const ids = ['manguier', 'letchi', 'bananier', 'vacoa', 'bougainvillier', 'cocotier-jeune', 'citronnelle'], PL = Object.fromEntries((await Promise.all(ids.map(i => RV.plante(i).then(p => [i, p]).catch(e => (console.warn(i, e), null))))).filter(Boolean));
  /* les arbres du port : de vrais arbres, le chemin passe dessous */
  const route = []; for (let s = 0; s < S.route.lon; s += 3) { const p = surRoute(s); route.push([p.x, p.z]); } const loinR = (x, z) => Math.min(...route.map(r => Math.hypot(r[0] - x, r[1] - z)));
  const V_ = (x, y) => [-160 + x * .866 - y * .5, 198 + x * .5 + y * .866], PORT = { manguier: [[-126, 150, 9], [-134, 158, 10], [-121, 142, 7.5], [-142, 150, 10.5], [-150, 162, 9], [-160, 172, 10], [-118, 134, 6.5], [-132, 140, 9], [-112.5, 153, 5]], letchi: [[-109, 160.5, 4.4], [-106.8, 148.5, 4.2]], 'cocotier-jeune': [[...V_(-30, 5), 7], [...V_(-28, 45), 7.6], [-104, 141, 6], [-128, 131, 6.6]] };
  for (const [id, L] of Object.entries(PORT)) { const P = PL[id]; if (!P) continue; L.forEach(([x, y, haut], i) => { const q = de('port', x, y), k = haut / P.info.haut; if (loinR(q.x, q.z) < 6.5) return; const o = P.objet({ echelle: k, loin: 40 }); o.position.set(q.x, hSol(q.x, q.z) - .05, q.z); o.rotation.y = i * OR; scene.add(o); D.objets.push(o); }); }
  /* les jardins le long de la voie : jamais sur la voie, ni dans une maison, ni l'un dans l'autre */
  const mis = [], B = { bananier: [58, 2.3, 1.05], 'cocotier-jeune': [9, 3.4, 1.15], letchi: [15, 3.4, 1.05], bougainvillier: [12, 2.4, .85], vacoa: [13, 1.9, 1], manguier: [8, 4, 1], citronnelle: [120, .55, .8] }, o = {}; let g = 1;
  for (const [id, [n, r, k]] of Object.entries(B)) { const P = PL[id]; if (!P) continue; const L = []; for (let e = 0; e < n * 14 && L.length < n; e++) { g++; const s = K.W1 - 30 + (K.W2 - K.W1 - 25) * frac(g * .7548777), petit = id === 'citronnelle', d = (petit ? 2.9 : 4.6 + r * .6) + (petit ? 9 : 20) * frac(g * .5698403) ** 1.4, c = frac(g * .618034) > .5 ? 1 : -1; W.a(s, o); const x = o.x + Math.cos(o.cap) * d * c, z = o.z - Math.sin(o.cap) * d * c, q = W.proche(x, z), y = hSol(x, z); W.a(q.s, o); if (Math.hypot(o.x - x, o.z - z) < (petit ? 2.6 : 3.4 + r * .5) || y < -7.6 || y > o.y + 4 || ville.gene(x, z, petit ? .5 : r * .55 + .2) || mis.some(m => Math.hypot(m[0] - x, m[1] - z) < (m[2] + r) * .8)) continue; const I = K.G.marine.position; if (Math.hypot(x - I.x, z - I.z) < 60) continue; mis.push([x, z, r]); L.push([x, y - .04, z, k * (.8 + .4 * frac(g * .4142)), g * OR]); }
    if (!L.length) continue; const m = P.rang(L, petit(id)); scene.add(m); D.objets.push(m); }
  D.pris = (x, z) => mis.some(m => Math.hypot(m[0] - x, m[1] - z) < (m[2] || 1) + .5);   /* une plante est-elle déjà là ? */
  function petit(id) { return id === 'vacoa' || id === 'cocotier-jeune' ? 'a' : 'b'; }
  /* deux pailles-en-queue au-dessus du port */
  try { const Z = await Promise.all([0, 1].map(() => RV.animal('paille-en-queue'))), c = de('port', -70, 150); let t = 0; Z.forEach((z, i) => { try { z.geste('battement', 0); } catch (e) {} z.objet.scale.multiplyScalar(1.6); scene.add(z.objet); }); D.oiseaux = dt => { t += dt; RV.vent(t); Z.forEach((z, i) => { const a = t * .16 * (i ? -1 : 1) + i * 2.4, R = 34 + 12 * i; z.objet.position.set(c.x + 26 + Math.cos(a) * R, c.y + 15 + 4 * i + 2 * Math.sin(t * .3 + i), c.z + 14 + Math.sin(a) * R); const s = i ? -1 : 1; z.objet.rotation.set(0, Math.atan2(-Math.sin(a) * s, Math.cos(a) * s), 0); z.maj(dt); }); }; } catch (e) { console.warn('oiseaux', e); D.oiseaux = dt => { D.t = (D.t || 0) + dt; RV.vent(D.t); }; }
  return D;
}
