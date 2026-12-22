/* Verre et liquide des ateliers de l'établi · Labos péi · Kwélafé Production.
   volume() : un liquide dans un bocal. La couleur vient de l'épaisseur traversée (loi de Beer-Lambert) : clair au bord, profond au milieu. La surface reste à plat quand le bocal penche.
   verre()  : un verre mince, plus visible sur les bords. Rien n'est grossi ni dévié : c'est une simplification. */
const VS = 'varying vec3 vO; varying vec3 vW; varying vec3 vD; uniform mat4 uInv; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vO = position; vD = (uInv * vec4(w.xyz - cameraPosition, 0.)).xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const FS = (add) => `varying vec3 vO; varying vec3 vW; varying vec3 vD; uniform vec3 uA; uniform vec3 uB; uniform float uY; uniform float uL; uniform float uT; uniform vec3 uCiel; uniform float uR;
void main(){ vec3 dW = normalize(vW - cameraPosition); vec3 d = normalize(vD); vec3 s = sign(d + 1e-6); vec3 e = (s * uB - vO) / (d + s * 1e-5); float t1 = max(0., min(e.x, min(e.y, e.z))), t0 = 0.; if (uR > 0.) { float a = dot(d.xz, d.xz), b = dot(vO.xz, d.xz), k = dot(vO.xz, vO.xz) - uR * uR, D = max(0., b * b - a * k); t1 = max(0., min(e.y, a > 1e-6 ? (-b + sqrt(D)) / a : 1e3)); } float h = vW.y - uY; bool sur = false;
  if (h > 0.) { if (dW.y > -1e-4) discard; float p = -h / dW.y; if (p > t1) discard; t0 = p; sur = true; } else if (dW.y > 1e-4) t1 = min(t1, -h / dW.y);
  float L = max(0., t1 - t0); vec3 T = exp(-uA * L);
  ${add ? 'vec3 c = exp(-uA * L * .55) * (1. - exp(-.5 * L)) * uL; if (sur) { vec3 q = vW + dW * t0; float w = sin(q.x * 21. + uT * 3.) * sin(q.z * 23. - uT * 2.3) * .02; float f = pow(1. - clamp(-dW.y + w, 0., 1.), 4.); c += uCiel * (.03 + .55 * f); } gl_FragColor = vec4(c, 1.);' : 'gl_FragColor = vec4(T, 1.);'}
  ${add ? '' : '#include <colorspace_fragment>'}
}`; /* la lueur s'ajoute telle quelle : convertie, elle devient laiteuse quand la page dessine sans la chaîne de rendu */
export function volume(T, { l, h, p, absorbe = [.2, .7, 2.2], lueur = .5, rond = false }) {
  const u = { uA: { value: new T.Vector3(...absorbe) }, uB: { value: new T.Vector3(l / 2, h / 2, (p || l) / 2) }, uY: { value: 0 }, uL: { value: lueur }, uT: { value: 0 }, uInv: { value: new T.Matrix4() }, uCiel: { value: new T.Color(.62, .7, .74) }, uR: { value: rond ? l / 2 : 0 } };
  const mat = add => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS(add), transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: add ? T.OneFactor : T.ZeroFactor, blendDst: add ? T.OneFactor : T.SrcColorFactor });
  /* un prisme aux coins ronds, ou un cylindre (rond : bouteille, carafe), plein : c'est le calcul qui trouve la surface */
  const f = new T.Shape(); if (rond) f.absarc(0, 0, l / 2, 0, Math.PI * 2, false); else { const a = l / 2, b = (p || l) / 2, r = Math.min(a, b) * .34; f.moveTo(-a + r, -b); f.lineTo(a - r, -b); f.quadraticCurveTo(a, -b, a, -b + r); f.lineTo(a, b - r); f.quadraticCurveTo(a, b, a - r, b); f.lineTo(-a + r, b); f.quadraticCurveTo(-a, b, -a, b - r); f.lineTo(-a, -b + r); f.quadraticCurveTo(-a, -b, -a + r, -b); }
  const g = new T.ExtrudeGeometry(f, { depth: h, bevelEnabled: false, curveSegments: rond ? 20 : 7 }); g.rotateX(-Math.PI / 2); g.translate(0, -h / 2, 0);
  const G = new T.Group(); G.matrixAutoUpdate = false; [false, true].forEach((add, i) => { const m = new T.Mesh(g, mat(add)); m.renderOrder = 4 + i; m.castShadow = m.receiveShadow = false; m.frustumCulled = false; G.add(m); });
  /* poser(matrice du bocal dans le groupe, hauteur du fond, niveau de la surface dans le monde) */
  const D = new T.Matrix4(); return { groupe: G, uniformes: u, h, absorbe(v) { u.uA.value.set(v[0], v[1], v[2]); }, poser(M, fond, niveau) { G.matrix.copy(M).multiply(D.makeTranslation(0, fond + h / 2, 0)); G.updateMatrixWorld(true); u.uInv.value.copy(G.matrixWorld).invert(); u.uY.value = niveau; }, maj(t) { u.uT.value = t; } };
}
export function verre(T, { teinte = '#0c1613', force = 1 } = {}) {
  const m = new T.MeshStandardMaterial({ color: teinte, roughness: .06, metalness: 0, transparent: true, opacity: .035, depthWrite: false, envMapIntensity: .8 });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float kb = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 3.); vec3 kr = reflectedLight.directSpecular + reflectedLight.indirectSpecular * ${(1.5 * force).toFixed(2)}; diffuseColor.a = clamp(diffuseColor.a + kb * .42 + dot(kr, vec3(.42)), 0., 1.); outgoingLight = (kr + vec3(.16, .22, .2) * kb * .42) / max(diffuseColor.a, .02);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'kw-verre-' + force; return m;
}
