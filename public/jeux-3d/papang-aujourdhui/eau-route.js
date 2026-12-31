// L'eau sur la route par forte pluie (26 décembre 2026, demande de KWélafé : « l'ingénieur routier s'occupe aussi de l'eau sur les routes lors
// de forte pluie, sans rien inventer »). Rien n'est posé au hasard : l'eau va là où le relief de la chaussée la mène.
// 1. Le profil en long de chaque rue est relu sur la chaussée dessinée (relief laser lissé par KwFX Routier) tous les 2 m.
// 2. Un point bas (creux de 3 cm au moins, plus haut des deux côtés sur 15 m) recueille l'eau de la pente qui y descend : une flaque s'y forme,
//    du côté le plus bas du dévers, plus longue quand la pente qui l'alimente est longue.
// 3. Dans le caniveau du côté bas, un filet d'eau descend vers ce point bas (ruissellement) ; il ne monte jamais une pente.
// L'eau n'apparaît que par la pluie (Pluie, Averse, Cyclone) et sèche quand le beau temps revient. Les avaloirs ne sont pas posés :
// aucune donnée libre ne dit où ils sont à Saint-Denis (seuls ceux des zones relevées de Voirie péi le sont).
// ?eau=0 la retire. Longueurs en km.
import * as T from 'three';
const M = .001; // un mètre en km

export function creerEauRoute({ sc, sol, RU, U, chaussee }) {
  if (new URLSearchParams(location.search).get('eau') === '0') return null;
  const PAS = 2 * M, pos = [], fil = [], flaques = [], vus = [];
  const quad = (A, B, C, D, t) => { pos.push(...A, ...B, ...C, ...A, ...C, ...D); for (let i = 0; i < 6; i++) fil.push(t); };
  const pt = (x, z, e) => [x, sol(x, z) + e, z];
  for (const L of RU) for (const r of L) {
    if (r.pos !== 0 || r.t > 4 || r.w < .0035 || r.L < .03) continue;
    // stations tous les 2 m le long de l'axe
    const S = []; let j = 1;
    for (let s = 0; s <= r.L; s += PAS) {
      while (j < r.S.length - 1 && r.S[j] < s) j++;
      const f = (s - r.S[j - 1]) / Math.max(1e-9, r.S[j] - r.S[j - 1]), x = r.X[j - 1] + (r.X[j] - r.X[j - 1]) * f, z = r.Z[j - 1] + (r.Z[j] - r.Z[j - 1]) * f;
      const dx = r.X[j] - r.X[j - 1], dz = r.Z[j] - r.Z[j - 1], l = Math.hypot(dx, dz) || 1;
      S.push({ x, z, dx: dx / l, dz: dz / l, h: sol(x, z) });
    }
    const n = S.length; if (n < 12) continue;
    const H = S.map((p, i) => (S[Math.max(0, i - 1)].h + p.h + S[Math.min(n - 1, i + 1)].h) / 3);
    for (let i = 3; i < n - 3; i++) {
      let creux = true; for (let k = 1; k <= 6 && creux; k++) { if (i - k >= 0 && H[i - k] < H[i]) creux = false; if (i + k < n && H[i + k] < H[i]) creux = false; }
      if (!creux) continue;
      // il doit vraiment remonter des deux côtés (3 cm) ; on compte la pente qui alimente le creux de chaque côté
      let a = i, b = i; while (a > 0 && H[a - 1] >= H[a] - 2e-7) a--; while (b < n - 1 && H[b + 1] >= H[b] - 2e-7) b++;
      if (H[a] - H[i] < .03 * M || H[b] - H[i] < .03 * M) continue;
      const p = S[i]; if (vus.some(v => Math.hypot(v[0] - p.x, v[1] - p.z) < 8 * M)) continue; vus.push([p.x, p.z]);
      // le côté bas du dévers
      const nx = -p.dz, nz = p.dx, e = r.w / 2 - .5 * M, hg = sol(p.x - nx * e, p.z - nz * e), hd = sol(p.x + nx * e, p.z + nz * e);
      const cote = Math.abs(hg - hd) < .01 * M ? 0 : hd < hg ? 1 : -1;
      const amont = (b - a) * 2, Lf = Math.min(7, 2 + .06 * amont) * M, lf = Math.min(1.6 * M, r.w * .35), dc = cote * (r.w / 2 - lf / 2 - .25 * M);
      const cx = p.x + nx * dc, cz = p.z + nz * dc;
      // la flaque : une ellipse posée sur la chaussée, 8 secteurs
      const ex = [], N = 10; for (let k = 0; k < N; k++) { const t = k / N * Math.PI * 2, u = Math.cos(t) * Lf / 2, v = Math.sin(t) * lf / 2; ex.push(pt(cx + p.dx * u + nx * v, cz + p.dz * u + nz * v, .02 * M)); }
      const c = pt(cx, cz, .02 * M); for (let k = 0; k < N; k++) quad(c, ex[k], ex[(k + 1) % N], c, 0);
      flaques.push([cx, cz]);
      // le filet d'eau dans le caniveau bas, qui descend vers la flaque (jusqu'à 30 m de chaque côté)
      if (cote) for (const [d0, d1] of [[a, i], [b, i]]) {
        const st = d0 < d1 ? 1 : -1, deb = d1 - st * Math.min(15, Math.abs(d1 - d0)); let prev = null;
        for (let k = deb; k !== d1 + st; k += st) {
          const q = S[k], gx = -q.dz, gz = q.dx, o = cote * (r.w / 2 - .3 * M), w2 = .17 * M;
          const A = pt(q.x + gx * (o - w2), q.z + gz * (o - w2), .015 * M), B = pt(q.x + gx * (o + w2), q.z + gz * (o + w2), .015 * M);
          if (prev) quad(prev[0], prev[1], B, A, 1); prev = [A, B];
        }
      }
    }
  }
  if (!pos.length) return null;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aFil', new T.Float32BufferAttribute(fil, 1)); g.computeBoundingSphere(); pos.length = fil.length = 0;
  const uM = { value: 0 }, mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -10,
    uniforms: { uT: U.uT, uNuit: U.uNuit, uM },
    vertexShader: 'attribute float aFil;varying float vF;varying vec3 vP;void main(){vF=aFil;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,uNuit,uM;varying float vF;varying vec3 vP;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec3 V=normalize(cameraPosition-vP);vec2 q=vP.xz*1000.;
        // gouttes : anneaux qui s'ouvrent, une par case de 30 cm (pluie) ; le filet du caniveau coule
        vec2 c=floor(q/.3);float t=fract(uT*1.3+h(c)),r=length(fract(q/.3)-.5)*.3,an=exp(-abs(r-t*.13)*90.)*(1.-t);
        float fl=vF*.5*sin(q.x*6.+q.y*6.-uT*9.);
        float fr=.15+.85*pow(1.-max(V.y,0.),4.);
        vec3 ciel=mix(vec3(.7,.75,.82),vec3(.06,.07,.1),uNuit),fond=mix(vec3(.08,.09,.1),vec3(.02),uNuit);
        vec3 col=mix(fond,ciel,fr)+(an*.18+fl*.06)*(1.-uNuit*.7);
        float d=length(cameraPosition-vP);
        gl_FragColor=vec4(col,uM*mix(.8,.6,vF)*clamp(1.-(d-.5)/.4,0.,1.));
      }`
  });
  const m = new T.Mesh(g, mat); m.renderOrder = 4; m.frustumCulled = false; m.visible = false; sc.add(m);
  return {
    flaques, compte: flaques.length,
    // mouille : 0 (beau temps) à 1 (averse) ; l'eau monte et sèche doucement
    pluie(f) { uM.value = f; m.visible = f > .01; }
  };
}
