// Le trésor de La Buse : le monde 3D (plage, mer, végétation, personnages). Tout est dessiné par le code.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './donnees.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// bruit de valeur lisse, déterministe
function faireBruit(graine) {
  const r = rng(graine), T = new Float32Array(256); for (let i = 0; i < 256; i++) T[i] = r();
  const P = new Uint8Array(512); const perm = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; } for (let i = 0; i < 512; i++) P[i] = perm[i & 255];
  const h = (x, y) => T[P[(P[x & 255] + y) & 255]];
  const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); };
  const fbm = (x, y) => n(x, y) * 0.55 + n(x * 2.1 + 5.3, y * 2.1 - 2.7) * 0.3 + n(x * 4.3 - 1.9, y * 4.3 + 8.1) * 0.15;
  return { n, fbm };
}

// ------------------------------------------------------------------ le relief d'une plage (le même calcul sert à tout : sol, mer, objets)
export function creerRelief(L) {
  const B = faireBruit(L.graine), hw = L.W / 2, hh = L.H / 2, profil = L.chap.profil;
  const dunes = L.twists.includes('dunes') ? 2.2 : 1;
  const zs = x => -hh * 0.3 + 1.7 * (B.n(x * 0.12 + 3.1, 1.7) - 0.5) * 2 + 0.9 * Math.sin(x * 0.33 + L.n) + (profil === 'falaise' ? 3 * sm(hw * 0.35, hw, Math.abs(x)) : 0) + (profil === 'lagon' ? -2 : 0);
  const H = (x, z) => {
    const d = z - zs(x); let h;
    if (d < 0) { const sl = profil === 'lagon' ? 0.06 : 0.2; h = d * sl; if (profil === 'lagon' && d < -9) h = -0.54 + (d + 9) * 0.45; }
    else h = d * 0.11 + B.fbm(x * 0.21, z * 0.21) * 0.34 * sm(0, 3, d) * dunes + (profil === 'galets' ? B.n(x * 1.7, z * 1.7) * 0.07 : 0);
    h += sm(11.5, 16, d) * (2.6 + 0.9 * B.n(x * 0.3, z * 0.3));
    h += sm(hw - 2.2, hw + 3.5, Math.abs(x)) * 2.4;
    h += sm(hh - 2.3, hh + 0.6, z) * 3;
    return h;
  };
  return { H, zs, hw, hh, B, profil, X0: -hw - 10, X1: hw + 10, Z0: -hh - 16, Z1: hh + 9 };
}

// ------------------------------------------------------------------ le sol
const VS_SOL = `varying vec3 vW; varying vec3 vN; varying float vH; varying float vD;
void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vH = position.y; vec4 mv = viewMatrix * w; vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }`;
const FS_SOL = `precision highp float; varying vec3 vW; varying vec3 vN; varying float vH; varying float vD;
uniform float uTide, uTime, uNuit, uFogDen, uLantI, uPluie; uniform vec3 uSand1, uSand2, uHerbe, uRoche, uSunDir, uSunCol, uAmb, uFogCol, uLantCol, uMerS; uniform vec3 uLant;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noi(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  float n = noi(vW.xz*3.0)*0.5 + noi(vW.xz*9.0)*0.3 + noi(vW.xz*31.0)*0.2;
  vec3 N = normalize(vN);
  vec3 col = mix(uSand1, uSand2, n);
  col *= 0.94 + 0.08 * sin(vW.x*1.6 + vW.z*0.7 + n*6.0);
  float grain = noi(vW.xz*90.0); col *= 0.95 + 0.1*grain;
  float vegk = smoothstep(1.15, 1.9, vH + (n-0.5)*0.5);
  col = mix(col, uHerbe * (0.65 + 0.7*noi(vW.xz*5.0)), vegk);
  float slope = 1.0 - N.y;
  col = mix(col, uRoche * (0.75 + 0.5*n), smoothstep(0.5, 0.8, slope));
  float depth = uTide - vH;
  float wet = smoothstep(-0.3, 0.0, depth);
  col *= 1.0 - 0.42 * wet * (1.0 - vegk);
  col = mix(col, uMerS, smoothstep(0.0, 0.7, depth) * 0.55);
  float f = smoothstep(0.075, 0.0, abs(depth - 0.015 + 0.04*sin(uTime*1.3 + vW.x*2.1 + vW.z*1.3))) * (1.0 - vegk);
  col = mix(col, vec3(1.0), f * 0.8);
  float nd = max(dot(N, uSunDir), 0.0);
  vec3 lit = col * (uAmb + uSunCol * nd);
  float ld = length(vW.xz - uLant.xy);
  float lk = smoothstep(uLant.z, uLant.z * 0.2, ld);
  lit += col * uLantCol * lk * uLantI;
  lit *= 1.0 - 0.25 * uPluie;
  float fog = 1.0 - exp(-uFogDen * uFogDen * vD * vD);
  gl_FragColor = vec4(mix(lit, uFogCol, clamp(fog, 0.0, 1.0)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const VS_MER = `varying vec3 vW; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }`;
const FS_MER = `precision highp float; varying vec3 vW; varying float vD;
uniform sampler2D uHt; uniform vec4 uBox; uniform float uTide, uTime, uFogDen, uNuit, uPluie; uniform vec3 uMerS, uMerD, uSunDir, uSunCol, uFogCol, uCiel, uAmb; uniform vec3 uLant; uniform float uLantI; uniform vec3 uLantCol;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noi(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec2 uv = (vW.xz - uBox.xy) / uBox.zw;
  float h = -3.0;
  if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) h = texture2D(uHt, uv).r * 8.0 - 4.0;
  float depth = uTide - h;
  if (depth <= 0.0) discard;
  float t = uTime;
  vec3 nrm = normalize(vec3(sin(vW.x*1.1 + t*1.1)*0.09 + noi(vW.xz*2.0 + t*0.3)*0.07 - 0.035, 1.0, cos(vW.z*0.9 + t*1.3)*0.09 + noi(vW.xz*2.3 - t*0.25)*0.07 - 0.035));
  vec3 V = normalize(cameraPosition - vW);
  vec3 col = mix(uMerS, uMerD, smoothstep(0.0, 1.5, depth));
  float fres = pow(1.0 - max(dot(nrm, V), 0.0), 3.0);
  col = mix(col, uCiel, fres * 0.55);
  vec3 R = reflect(-uSunDir, nrm);
  col += uSunCol * pow(max(dot(R, V), 0.0), 60.0) * 0.9;
  float c1 = noi(vW.xz*3.2 + vec2(t*0.35, -t*0.2)), c2 = noi(vW.xz*3.6 - vec2(t*0.3, t*0.25));
  float caust = pow(1.0 - abs(c1 - c2), 6.0) * (1.0 - smoothstep(0.0, 0.9, depth));
  col += vec3(0.6, 0.9, 0.9) * caust * 0.5 * (1.0 - uNuit * 0.7);
  float lines = sin(depth * 22.0 - t * 1.8 + noi(vW.xz*1.5)*4.0);
  float foam = smoothstep(0.1, 0.0, depth) + smoothstep(0.92, 1.0, lines) * smoothstep(0.55, 0.0, depth) * 0.55;
  col = mix(col, vec3(1.0), clamp(foam, 0.0, 1.0) * 0.85);
  col *= (uAmb * 1.1 + 0.15);
  float lk = smoothstep(uLant.z, uLant.z*0.2, length(vW.xz - uLant.xy)); col += uMerS * uLantCol * lk * uLantI * 0.6;
  col *= 1.0 - 0.2 * uPluie;
  float a = smoothstep(0.0, 0.08, depth) * (0.62 + 0.36 * smoothstep(0.0, 1.1, depth));
  float dC = length(vW - cameraPosition); float fog = 1.0 - exp(-uFogDen * uFogDen * dC * dC);
  gl_FragColor = vec4(mix(col, uFogCol, clamp(fog, 0.0, 1.0)), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function creerSol(L, relief, scene) {
  const { H, X0, X1, Z0, Z1 } = relief, NX = 150, NZ = 190;
  const pos = new Float32Array((NX + 1) * (NZ + 1) * 3), idx = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = X0 + (X1 - X0) * i / NX, z = Z0 + (Z1 - Z0) * j / NZ, k = (j * (NX + 1) + i) * 3; pos[k] = x; pos[k + 1] = H(x, z); pos[k + 2] = z; }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // texture des hauteurs pour la mer (8 bits : (h + 4) / 8)
  const TW = 160, TH = 200, data = new Uint8Array(TW * TH * 4);
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const x = X0 + (X1 - X0) * (i + 0.5) / TW, z = Z0 + (Z1 - Z0) * (j + 0.5) / TH, v = clamp((H(x, z) + 4) / 8, 0, 1), k = (j * TW + i) * 4; data[k] = Math.round(v * 255); data[k + 3] = 255; }
  const tex = new THREE.DataTexture(data, TW, TH, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; tex.colorSpace = THREE.NoColorSpace;
  const c = s => new THREE.Color(s);
  const U = {
    uTide: { value: 0.1 }, uTime: { value: 0 }, uNuit: { value: 0 }, uFogDen: { value: 0.012 }, uLantI: { value: 0 }, uPluie: { value: 0 },
    uSand1: { value: c(L.chap.sable[0]) }, uSand2: { value: c(L.chap.sable[1]) }, uHerbe: { value: c(L.chap.herbe) }, uRoche: { value: c(L.chap.roche) },
    uSunDir: { value: new THREE.Vector3(-0.4, 0.8, 0.45).normalize() }, uSunCol: { value: c('#fff0d0') }, uAmb: { value: c('#9fb4c8') },
    uFogCol: { value: c('#cfe6ee') }, uLantCol: { value: c('#ffb768') }, uMerS: { value: c(L.chap.mer[0]) }, uMerD: { value: c(L.chap.mer[1]) },
    uLant: { value: new THREE.Vector3(0, 0, 6) }, uHt: { value: tex }, uBox: { value: new THREE.Vector4(X0, Z0, X1 - X0, Z1 - Z0) }, uCiel: { value: c('#bfe3f4') },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS_SOL, fragmentShader: FS_SOL });
  const sol = new THREE.Mesh(g, mat); sol.frustumCulled = false; scene.add(sol);
  const matM = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS_MER, fragmentShader: FS_MER, transparent: true, depthWrite: false });
  const mer = new THREE.Mesh(new THREE.PlaneGeometry(520, 520, 1, 1).rotateX(-Math.PI / 2), matM); mer.position.set(0, 0.1, -150); mer.renderOrder = 2; mer.frustumCulled = false; scene.add(mer);
  return { sol, mer, U, liberer() { scene.remove(sol, mer); g.dispose(); mat.dispose(); matM.dispose(); tex.dispose(); } };
}

// ------------------------------------------------------------------ la végétation et les rochers, en un seul dessin par espèce
function colorer(geo, hex) { const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; }
function geoFilao() {
  const t = colorer(new THREE.CylinderGeometry(0.07, 0.13, 3.2, 6).translate(0, 1.6, 0), '#6b4a30'), parts = [t];
  for (let i = 0; i < 5; i++) { const s = new THREE.IcosahedronGeometry(0.9 - i * 0.1, 0); s.scale(1.3, 0.35, 1.3); s.translate(Math.sin(i * 2.4) * 0.35, 1.9 + i * 0.4, Math.cos(i * 2.4) * 0.35); parts.push(colorer(s, i % 2 ? '#5f8a5a' : '#6c9a62')); }
  return mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p));
}
function geoCocotier() {
  const parts = [];
  for (let i = 0; i < 6; i++) { const s = new THREE.CylinderGeometry(0.1 - i * 0.008, 0.12 - i * 0.008, 0.62, 6); s.translate(0, 0.31, 0); s.rotateZ(0.05 * i); s.translate(0.07 * i * i * 0.5, i * 0.58, 0); parts.push(colorer(s, '#8a6a46')); }
  const top = new THREE.Vector3(0.07 * 25 * 0.5, 3.4, 0);
  for (let k = 0; k < 8; k++) { const f = new THREE.ConeGeometry(0.2, 2.1, 4); f.scale(1, 1, 0.2); f.translate(0, 1.05, 0); f.rotateZ(-1.15); f.rotateY(k * Math.PI / 4); f.translate(top.x, top.y, top.z); parts.push(colorer(f, k % 2 ? '#3e8a3c' : '#4d9a45')); }
  for (let k = 0; k < 3; k++) { const c = new THREE.SphereGeometry(0.17, 6, 5); c.translate(top.x + Math.cos(k * 2.1) * 0.22, top.y - 0.2, Math.sin(k * 2.1) * 0.22); parts.push(colorer(c, '#6a8a2a')); }
  return mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p));
}
function geoVacoa() {
  const parts = [colorer(new THREE.CylinderGeometry(0.1, 0.16, 2.0, 6).translate(0, 1.0, 0), '#7a5a3a')];
  for (let k = 0; k < 4; k++) { const r = new THREE.CylinderGeometry(0.02, 0.05, 1.1, 4); r.translate(0, 0.55, 0); r.rotateZ(0.5); r.rotateY(k * 1.57); parts.push(colorer(r, '#6a4a2a')); }
  for (let k = 0; k < 11; k++) { const f = new THREE.ConeGeometry(0.1, 1.6, 4); f.scale(1, 1, 0.25); f.translate(0, 0.8, 0); f.rotateZ(-0.9 - (k % 3) * 0.18); f.rotateY(k * 0.571); f.translate(0, 2.0, 0); parts.push(colorer(f, k % 2 ? '#4a8a3a' : '#5b9a46')); }
  return mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p));
}
function geoRoche(hex) { hex = new THREE.Color(hex).lerp(new THREE.Color('#8a8076'), 0.45); const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, r = rng(7); for (let i = 0; i < p.count; i++) { const k = 0.82 + r() * 0.36; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.75, p.getZ(i) * k); } g.computeVertexNormals(); return colorer(g, hex); }

export function creerVegetation(L, relief, scene, obstacles) {
  const r = rng(L.graine + 31), { H, zs, hw, hh } = relief, groupe = new THREE.Group(), tous = [];
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, flatShading: true });
  const temps = { value: 0 }, coupe = { value: 12 };
  mat.onBeforeCompile = s => { s.uniforms.uTemps = temps; s.uniforms.uCoupe = coupe; s.fragmentShader = 'uniform float uCoupe;\n' + s.fragmentShader.replace('void main() {', 'void main() {\n if (length(vViewPosition) < uCoupe) discard;'); s.vertexShader = 'uniform float uTemps;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x += sin(uTemps*1.4 + instanceMatrix[3].x*0.7 + instanceMatrix[3].z*0.5) * 0.05 * max(position.y, 0.0) * (1.0 + position.y*0.15);'); };
  const geos = { filao: geoFilao(), cocotier: geoCocotier(), vacoa: geoVacoa(), roche: geoRoche(L.chap.roche) };
  const lots = { filao: [], cocotier: [], vacoa: [], roche: [] };
  const principal = L.chap.veg;
  const essayer = (type, x, z, s, rayon) => { const h = H(x, z); lots[type].push({ x, y: h - 0.05, z, s, ry: r() * 6.28 }); if (rayon) obstacles.push({ x, z, r: rayon }); };
  // arbres : bande de végétation au fond et sur les côtés
  const nArb = Math.round(34 + L.W);
  for (let k = 0; k < nArb; k++) {
    const x = (r() * 2 - 1) * (hw + 8), z = zs(x) + 8.5 + r() * 9; if (z > hh + 6) continue;
    const h = H(x, z); if (h < 0.7) continue;
    const t = r() < 0.7 ? principal : ['filao', 'cocotier', 'vacoa'][Math.floor(r() * 3)];
    essayer(t, x, z, 0.8 + r() * 0.8, h < 1.55 ? 0.42 : 0);
  }
  // quelques palmiers isolés sur la plage (obstacles)
  for (let k = 0; k < 4 + Math.round(L.n / 25); k++) {
    const x = (r() * 2 - 1) * (hw - 3), z = zs(x) + 3.5 + r() * 6; if (Math.abs(x) < 1.8 && z > zs(0) + 6 && z < zs(0) + 11) continue;
    essayer(principal === 'filao' ? 'cocotier' : principal, x, z, 0.75 + r() * 0.35, 0.42);
  }
  // rochers : sur la plage et dans l'eau
  const nRoc = L.chap.profil === 'granite' ? 16 : L.chap.profil === 'lave' || L.chap.profil === 'falaise' ? 13 : 8;
  for (let k = 0; k < nRoc; k++) {
    const x = (r() * 2 - 1) * (hw - 1), z = zs(x) + (r() * 2 - 0.5) * 7; if (Math.abs(x) < 2.2 && Math.abs(z - zs(0) - 9) < 2) continue;
    const s = L.chap.profil === 'granite' ? 0.9 + r() * 1.6 : 0.4 + r() * 0.9; essayer('roche', x, z, s, s * 0.85);
  }
  for (const [type, items] of Object.entries(lots)) {
    if (!items.length) continue;
    const m = new THREE.InstancedMesh(geos[type], mat, items.length), d = new THREE.Object3D();
    items.forEach((p, i) => { d.position.set(p.x, p.y, p.z); d.rotation.set(0, p.ry, 0); d.scale.setScalar(p.s * (type === 'roche' ? 1 : 0.8)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.frustumCulled = false; groupe.add(m); tous.push(m);
  }
  scene.add(groupe);
  return { groupe, temps, coupe, liberer() { scene.remove(groupe); Object.values(geos).forEach(g => g.dispose()); mat.dispose(); tous.forEach(m => m.dispose()); } };
}

// ------------------------------------------------------------------ des petites choses : ombre douce, trou, anneau du détecteur
export function texDoux(rond = '255,255,255') { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, `rgba(${rond},1)`); g.addColorStop(0.4, `rgba(${rond},.5)`); g.addColorStop(1, `rgba(${rond},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function texTrou() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); let g = x.createRadialGradient(64, 64, 14, 64, 64, 62); g.addColorStop(0, 'rgba(70,48,28,1)'); g.addColorStop(0.55, 'rgba(96,70,44,.95)'); g.addColorStop(0.72, 'rgba(190,160,110,.9)'); g.addColorStop(1, 'rgba(190,160,110,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function texAnneau() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 14; x.beginPath(); x.arc(128, 128, 110, 0, 6.2832); x.stroke(); x.lineWidth = 4; x.setLineDash([6, 12]); x.beginPath(); x.arc(128, 128, 84, 0, 6.2832); x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function texX() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#7a1c14'; x.lineCap = 'round'; x.lineWidth = 16; x.beginPath(); x.moveTo(24, 24); x.lineTo(104, 104); x.moveTo(104, 24); x.lineTo(24, 104); x.stroke(); x.strokeStyle = '#e83a2a'; x.lineWidth = 9; x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ------------------------------------------------------------------ les personnages et objets (formes simples, couleurs franches)
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0, ...o });
export const ENFANTS = [
  { id: 'maeva', nom: 'Maëva', peau: '#a9703f', cheveux: '#2a1a12', haut: '#f3d23a', short: '#2f6fa8', accessoire: 'hibiscus' },
  { id: 'noe', nom: 'Noé', peau: '#c98a58', cheveux: '#241812', haut: '#d62f2a', short: '#2a3f6a', accessoire: 'rien' },
  { id: 'loic', nom: 'Loïc', peau: '#8a5a34', cheveux: '#1b120e', haut: '#3a9a5a', short: '#6a4a2a', accessoire: 'casquette' },
];
export function creerHeros(enfant) {
  const g = new THREE.Group(), corps = new THREE.Group(); g.add(corps);
  const peau = M(enfant.peau), haut = M(enfant.haut), short = M(enfant.short), cheveux = M(enfant.cheveux);
  const jambeG = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 3, 8), peau), jambeD = jambeG.clone(); jambeG.position.set(-0.11, 0.26, 0); jambeD.position.set(0.11, 0.26, 0); corps.add(jambeG, jambeD);
  const bas = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.2, 10), short); bas.position.y = 0.5; corps.add(bas);
  const buste = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.28, 4, 10), haut); buste.position.y = 0.82; corps.add(buste);
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), peau); tete.position.y = 1.28; corps.add(tete);
  const yeux = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), M('#1a1210')), yeuxD = yeux.clone(); yeux.position.set(-0.08, 1.3, 0.19); yeuxD.position.set(0.08, 1.3, 0.19); corps.add(yeux, yeuxD);
  const cheveu = new THREE.Mesh(new THREE.SphereGeometry(0.235, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), cheveux); cheveu.position.y = 1.31; cheveu.rotation.x = -0.25; corps.add(cheveu);
  if (enfant.accessoire === 'hibiscus') { const f = new THREE.Group(); for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), M('#e8283a', { emissive: '#600a10', emissiveIntensity: 0.4 })); p.scale.set(1, 0.4, 1); p.position.set(Math.cos(k * 1.256) * 0.07, 0, Math.sin(k * 1.256) * 0.07); f.add(p); } f.position.set(0.17, 1.46, 0.05); corps.add(f); }
  if (enfant.accessoire === 'casquette') { const c = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), M('#d8d8d0')); c.position.y = 1.34; const v = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 12, 1, false, 0, Math.PI), M('#d8d8d0')); v.position.set(0, 1.36, 0.2); v.rotation.y = 0; corps.add(c, v); }
  const bandeau = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.03, 6, 14), M('#e8d23a')); bandeau.position.y = 1.36; bandeau.rotation.x = Math.PI / 2 - 0.25; if (enfant.accessoire !== 'casquette') corps.add(bandeau);
  // bras avec la pelle
  const brasG = new THREE.Group(), brasD = new THREE.Group(); brasG.position.set(-0.26, 0.96, 0); brasD.position.set(0.26, 0.96, 0);
  const b1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.3, 3, 8), peau); b1.position.y = -0.17; brasG.add(b1); brasD.add(b1.clone()); corps.add(brasG, brasD);
  const pelle = new THREE.Group(); const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), M('#8a5a2a')); manche.position.y = 0.5; const lame = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.03), M('#9aa6b0', { metalness: 0.7, roughness: 0.35 })); lame.position.y = -0.02; pelle.add(manche, lame); pelle.position.set(0.3, 0.55, 0.12); pelle.rotation.x = 0.25; corps.add(pelle);
  // la coquille-boussole à la main gauche
  const coquille = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), M('#f1d8c4', { emissive: '#ffb878', emissiveIntensity: 0.5 })); coquille.scale.set(1.2, 0.8, 1); coquille.position.set(-0.3, 0.64, 0.2); corps.add(coquille);
  g.userData = { corps, jambeG, jambeD, brasG, brasD, pelle, coquille, tete };
  g.traverse(o => { o.castShadow = false; });
  return g;
}
export function creerCrabe(taille = 1, geant = false) {
  const g = new THREE.Group(), rouge = M(geant ? '#a82a1c' : '#e0472a', { roughness: 0.55 }), sombre = M(geant ? '#7a1c14' : '#b3321c');
  const corps = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), rouge); corps.scale.set(1.35, 0.55, 1); corps.position.y = 0.2; g.add(corps);
  for (const s of [-1, 1]) {
    const bras = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 5), sombre); bras.position.set(s * 0.34, 0.26, 0.2); bras.rotation.z = s * 0.9; bras.rotation.x = 0.5; g.add(bras);
    const pince = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), rouge); pince.scale.set(1.1, 0.7, 1); pince.position.set(s * 0.5, 0.34, 0.36); pince.name = s < 0 ? 'pinceG' : 'pinceD'; g.add(pince);
    for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 4), sombre); p.position.set(s * 0.34, 0.1, -0.1 + k * 0.12); p.rotation.z = s * 1.0; g.add(p); }
    const oeil = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), M('#fff')); oeil.position.set(s * 0.11, 0.38, 0.22); g.add(oeil); const pu = new THREE.Mesh(new THREE.SphereGeometry(0.025, 5, 4), M('#111')); pu.position.set(s * 0.11, 0.39, 0.26); g.add(pu);
  }
  g.scale.setScalar(taille); return g;
}
export function creerFantome() {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.5, depthWrite: false });
  const corps = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.8, 4, 10), mat); corps.position.y = 1.0; g.add(corps);
  const bas = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.7, 7), mat); bas.position.y = 0.35; bas.rotation.x = Math.PI; g.add(bas);
  const noir = new THREE.MeshBasicMaterial({ color: '#0a1a28' });
  const yg = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), noir), yd = yg.clone(); yg.position.set(-0.14, 1.35, 0.36); yd.position.set(0.14, 1.35, 0.36); g.add(yg, yd);
  const bouche = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), noir); bouche.scale.set(1, 1.3, 0.5); bouche.position.set(0, 1.1, 0.4); g.add(bouche);
  const chapeau = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.28, 3), MBasic('#1a1a28')); chapeau.position.y = 1.78; chapeau.rotation.y = Math.PI / 2; g.add(chapeau);
  g.userData.mat = mat; return g;
}
function MBasic(c) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8 }); }
export function creerPerroquet() {
  const g = new THREE.Group(); const v = M('#2fb34a'), r = M('#e8372a'), j = M('#f2c43a');
  const corps = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), v); corps.scale.set(0.9, 1.1, 1.3); g.add(corps);
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), r); tete.position.set(0, 0.16, 0.2); g.add(tete);
  const bec = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 5), j); bec.position.set(0, 0.14, 0.34); bec.rotation.x = Math.PI / 2; g.add(bec);
  const queue = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 5), r); queue.position.set(0, -0.05, -0.38); queue.rotation.x = -Math.PI / 2 - 0.2; g.add(queue);
  const aileG = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.22), v), aileD = aileG.clone(); aileG.position.set(-0.28, 0.05, 0); aileD.position.set(0.28, 0.05, 0); aileG.name = 'aileG'; aileD.name = 'aileD'; g.add(aileG, aileD);
  return g;
}
const MAT_OR = () => M('#ffc93a', { metalness: 0.9, roughness: 0.25, emissive: '#6a4400', emissiveIntensity: 0.55 });
export function creerObjet(type, couleur) {
  const g = new THREE.Group();
  if (type === 'or' || type === 'argent') { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 14), type === 'or' ? MAT_OR() : M('#dfe6ea', { metalness: 0.85, roughness: 0.3, emissive: '#303a40', emissiveIntensity: 0.4 })); m.rotation.x = Math.PI / 2; g.add(m); }
  else if (type === 'gemme') { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), M(couleur || '#4ac8ff', { metalness: 0.2, roughness: 0.1, emissive: couleur || '#4ac8ff', emissiveIntensity: 0.7 })); m.scale.y = 1.25; g.add(m); }
  else if (type === 'bouteille') { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.3, 8), M('#3a8a4a', { transparent: true, opacity: 0.85 })), c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.16, 8), M('#3a8a4a', { transparent: true, opacity: 0.85 })); c.position.y = 0.22; g.add(m, c); }
  else if (type === 'parchemin') { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 10), M('#f2e2b2', { emissive: '#8a6a30', emissiveIntensity: 0.35 })); m.rotation.z = Math.PI / 2; const r = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.02, 5, 10), M('#c92a2a')); r.rotation.y = Math.PI / 2; g.add(m, r); }
  else if (type === 'cle') { const t = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12), M('#bfc6cc', { metalness: 0.8, roughness: 0.4 })), tige = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.4, 6), M('#bfc6cc', { metalness: 0.8 })); tige.position.y = -0.24; const d = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.03), M('#bfc6cc', { metalness: 0.8 })); d.position.set(0.06, -0.38, 0); t.position.y = 0.0; g.add(t, tige, d); }
  else if (type === 'ferraille') { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.05, 10), M('#8a7a6a', { metalness: 0.5, roughness: 0.8 })); m.rotation.z = 0.3; g.add(m); }
  else if (type === 'boulet') { const m = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), M('#3a2a24', { metalness: 0.5, roughness: 0.7 })); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 4), M('#d8c49a')); f.position.y = 0.28; g.add(m, f); }
  else if (type === 'coffre') {
    const bois = M('#8a5226'), boisF = M('#6a3c1a'), or = MAT_OR();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 0.55), bois); base.position.y = 0.21;
    const tresor = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.45), M('#ffcf40', { metalness: 0.8, roughness: 0.3, emissive: '#b07a10', emissiveIntensity: 0.9 })); tresor.position.y = 0.4;
    const couvercle = new THREE.Group(); couvercle.position.set(0, 0.42, -0.275);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.2, 0.57), boisF); lid.position.set(0, 0.1, 0.275); couvercle.add(lid);
    const dessus = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.45), bois); dessus.position.set(0, 0.22, 0.275); couvercle.add(dessus);
    for (const x of [-0.3, 0.3]) { const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.6), or); b1.position.set(x, 0.12, 0.275); couvercle.add(b1); const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.43, 0.58), or); b2.position.set(x, 0.21, 0); g.add(b2); }
    const serrure = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.05), or); serrure.position.set(0, 0.36, 0.28);
    const lumiere = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff2a0', transparent: true, opacity: 0, depthWrite: false })); lumiere.position.y = 0.5;
    g.add(base, tresor, couvercle, serrure, lumiere); g.userData = { couvercle, lumiere };
  }
  else if (type === 'precieux') { /* le letchi précieux est fourni par letchi-precieux.js */ }
  return g;
}
export function creerMarque(num) {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = 'rgba(20,8,4,.0)'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#6a1a10'; x.lineWidth = 14; x.lineCap = 'round'; x.beginPath(); x.moveTo(26, 26); x.lineTo(102, 102); x.moveTo(102, 26); x.lineTo(26, 102); x.stroke(); x.strokeStyle = '#ff5a3a'; x.lineWidth = 8; x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.y = 0.05; g.add(m);
  const n = document.createElement('canvas'); n.width = n.height = 128; const y = n.getContext('2d'); y.fillStyle = 'rgba(255,248,220,.95)'; y.beginPath(); y.arc(64, 64, 52, 0, 6.2832); y.fill(); y.strokeStyle = '#6a1a10'; y.lineWidth = 8; y.stroke(); y.fillStyle = '#6a1a10'; y.font = '800 74px system-ui,sans-serif'; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText(String(num), 64, 70);
  const nt = new THREE.CanvasTexture(n); nt.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: nt, transparent: true, depthTest: false })); sp.scale.set(0.9, 0.9, 1); sp.position.y = 1.5; sp.renderOrder = 6; g.add(sp); g.userData.sprite = sp;
  return g;
}

// ------------------------------------------------------------------ particules (sable, étincelles, embruns) : un seul dessin
export function creerParticules(scene, N = 700) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), tai = new Float32Array(N), alp = new Float32Array(N), P = [];
  for (let i = 0; i < N; i++) P.push({ vie: 1, max: 1, c: new THREE.Color('#fff'), a: 1, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, g: 0, s0: 0.2, s1: 0.1, add: 0 });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('taille', new THREE.BufferAttribute(tai, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(alp, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uEchelle: { value: 600 } },
    vertexShader: `attribute float taille; attribute float alpha; attribute vec3 color; varying float vA; varying vec3 vC; uniform float uEchelle; void main(){ vA = alpha; vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = taille * uEchelle / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `precision mediump float; varying float vA; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0) discard; float a = vA * smoothstep(1.0, 0.35, r); gl_FragColor = vec4(vC, a);
#include <colorspace_fragment>
 }` });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  let cur = 0;
  const api = {
    emettre(o) { const p = P[cur]; cur = (cur + 1) % N; Object.assign(p, { vie: 0, max: o.vie || 0.8, x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g == null ? 6 : o.g, s0: o.s0 || 0.16, s1: o.s1 == null ? 0.05 : o.s1, c: new THREE.Color(o.c || '#fff'), a: o.a == null ? 1 : o.a }); },
    gerbe(x, y, z, n, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (o.v || 2.2) * (0.4 + Math.random() * 0.8); api.emettre({ x, y, z, vx: Math.cos(a) * v, vy: (o.haut || 3) * (0.5 + Math.random()), vz: Math.sin(a) * v, vie: (o.vie || 0.8) * (0.6 + Math.random() * 0.6), g: o.g == null ? 9 : o.g, s0: o.s0 || 0.16, s1: o.s1 == null ? 0.04 : o.s1, c: Array.isArray(o.c) ? o.c[Math.floor(Math.random() * o.c.length)] : o.c, a: o.a }); } },
    maj(dt) {
      for (let i = 0; i < N; i++) { const p = P[i]; if (p.vie >= p.max) { alp[i] = 0; continue; } p.vie += dt; const k = p.vie / p.max; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; col[i * 3] = p.c.r; col[i * 3 + 1] = p.c.g; col[i * 3 + 2] = p.c.b; tai[i] = lerp(p.s0, p.s1, k); alp[i] = p.a * (1 - k * k); }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.taille.needsUpdate = g.attributes.alpha.needsUpdate = true;
    },
    echelle(h) { mat.uniforms.uEchelle.value = h; },
    liberer() { scene.remove(pts); g.dispose(); mat.dispose(); },
  };
  return api;
}
