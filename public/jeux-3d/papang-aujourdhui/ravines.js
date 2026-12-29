// Les ravines et rivières de Saint-Denis dans Papang, d'après la BD Topage Réunion 2026 (OFB, IGN, Licence Ouverte 2.0) : 26 décembre 2026, demande de KWélafé.
// Fabriqué par outils/papang-aujourdhui/ravines.py (ravines.png). L'eau ne coule que sur les tronçons que la BD Topage dit permanents ;
// les ravines sèches gardent leur lit de galets, posé par la carte des sols (sols-carte.png, KwFX_SOLS 1.1). Un tronçon souterrain ou busé n'est pas dessiné.
// Relevé : le tracé (± 2,5 m) et la persistance ; supposé : la largeur exacte de l'eau (classe de largeur de la BD Topage) et sa hauteur (relief laser + 12 cm). ?ravines=0 les retire.
import { donnees } from './lib/octets.js';
import * as T from 'three';
const LARG = [2.6, 8, 20];  // largeur de l'eau en mètres selon la classe de la BD Topage (0 à 5 m, 5 à 15 m, 15 à 50 m) : milieu de classe, repère
export async function chargerRavines(cad, base = 'donnees/', plans = false) {
  if (new URLSearchParams(location.search).get('ravines') === '0') return null;
  const b = await donnees(base + 'ravines.png'), v = new DataView(b.buffer, b.byteOffset, b.byteLength); let p = 0;
  const nn = v.getUint32(p, true); p += 4; const noms = JSON.parse(new TextDecoder().decode(b.subarray(p, p + nn))); p += nn;
  const n = v.getUint32(p, true); p += 4; const X = cad.X0 - .05, Z = cad.Z0 - .05, R = [];
  for (let k = 0; k < n; k++) { const f = v.getUint8(p), ni = v.getUint16(p + 1, true), m = v.getUint16(p + 3, true); p += 5; const P = new Float32Array(m * 2);
    for (let i = 0; i < m; i++) { P[i * 2] = X + v.getUint16(p, true) / 4000; P[i * 2 + 1] = Z + v.getUint16(p + 2, true) / 4000; p += 4; }
    R.push({ perm: !!(f & 1), classe: f >> 1 & 3, canal: !!(f & 8), nom: noms[ni], P }); }
  const l = { R, noms };
  if (plans) l.eaux = await fetch(base + 'eaux.json').then(r => r.json()).then(j => j.eaux).catch(() => null);
  // un lieu par cours d'eau permanent et nommé : le milieu de son plus long tronçon dans la ville
  const par = new Map(); for (const r of R) if (r.perm && r.nom) { const L = r.P.length / 2; const q = par.get(r.nom); if (!q || L > q.L) par.set(r.nom, { L, r }); }
  l.lieux = [...par].map(([nom, { r }]) => { const i = (r.P.length / 4 | 0) * 2; return { nom: nom.replace(/^./, c => c.toUpperCase()), x: r.P[i], z: r.P[i + 1] }; })
    .filter(q => q.x > cad.X0 && q.x < cad.X1 && q.z > cad.Z0 && q.z < cad.Z1);
  l.fait = nom => nom + ' : cours d\'eau permanent, tracé relevé par ' + (!base.includes('communes/') && (base === 'donnees/' || !plans) ? 'la BD Topage (OFB, IGN)' : 'l\'IGN (BD TOPO)') + '. Largeur de l\'eau d\'après sa classe, supposée au mètre près.';
  // ---- l'eau : un ruban par tronçon permanent, posé sur le relief, qui ne remonte jamais vers l'aval
  l.monter = ({ scene, ville, K }) => {
    const ET = ville.V.etangs || [], dedans = (e, x, z) => { let d = false; for (let i = 0, j = e.p.length - 1; i < e.p.length; j = i++) { const [a, b] = e.p[i], [c, f] = e.p[j]; if ((b > z) !== (f > z) && x < (c - a) * (z - b) / (f - b) + a) d = !d; } return d; };
    const plan = (x, z) => ET.some(e => dedans(e, x, z)) || ville.terreA(x, z) < 128;  // un étang ou la mer : le ruban de la rivière s'y efface
    if (ET.length && K) etangs(scene, ET, K, l);
    const I = ville.interne, solD = I.solDecor, solN = I.solNu;
    const h = (x, z) => { const a = solD(x, z), c = solN(x, z); return a - c > .0015 ? c : a; }; // sous un pont, le relief et non le tablier
    const pos = [], uv = [], pen = [], fin = [], ind = []; let nv = 0;
    // un bout qui ne rejoint aucun autre tronçon permanent s'efface sur 6 m au lieu de finir carré
    const PR = R.filter(r => r.perm && r.P.length >= 4), grille = new Map(), cle = (x, z) => Math.floor(x / .01) + ',' + Math.floor(z / .01);
    PR.forEach((r, k) => { for (let i = 0; i < r.P.length; i += 2) { const c = cle(r.P[i], r.P[i + 1]); if (!grille.has(c)) grille.set(c, []); grille.get(c).push(k, i); } });
    const relie = (k, x, z) => { const gx = Math.floor(x / .01), gz = Math.floor(z / .01); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = grille.get((gx + a) + ',' + (gz + b)); if (L) for (let j = 0; j < L.length; j += 2) if (L[j] !== k && Math.hypot(PR[L[j]].P[L[j + 1]] - x, PR[L[j]].P[L[j + 1] + 1] - z) < .006) return true; } return false; };
    for (const r of PR) { const k = PR.indexOf(r), P = r.P, m = P.length / 2, w = LARG[r.classe] / 2000; let yPrec = Infinity, s = 0;
      const d0 = relie(k, P[0], P[1]), d1 = relie(k, P[m * 2 - 2], P[m * 2 - 1]); let tot = 0; for (let i = 1; i < m; i++) tot += Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]) * 1000;
      for (let i = 0; i < m; i++) { const a = Math.max(0, i - 1), c = Math.min(m - 1, i + 1); let dx = P[c * 2] - P[a * 2], dz = P[c * 2 + 1] - P[a * 2 + 1]; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
        const x = P[i * 2], z = P[i * 2 + 1], nx = -dz * w, nz = dx * w;
        const g0 = h(x, z); let y = Math.max(Math.min(g0, yPrec), g0 - .0001); yPrec = Math.min(yPrec, g0); y += .00015;  // l'eau ne remonte pas vers l'aval, sans passer plus de 10 cm sous le relief ; 15 cm au-dessus
        if (i) s += Math.hypot(x - P[i * 2 - 2], z - P[i * 2 - 1]) * 1000;
        const pente = i ? Math.abs(y - (pos[pos.length - 2] ?? y)) * 1000 / Math.max(.5, Math.hypot(x - P[i * 2 - 2], z - P[i * 2 - 1]) * 1000) : 0;
        pos.push(x + nx, y, z + nz, x - nx, y, z - nz); uv.push(0, s, 1, s); pen.push(pente, pente); const f = plan(x, z) ? 0 : Math.min(d0 ? 1 : Math.min(1, s / 6), d1 ? 1 : Math.min(1, (tot - s) / 6)) * (base.includes('saint-benoit') ? Math.min(1, Math.max(0, (g0 - .0004) / .0012)) : 1); fin.push(f, f);  // à l'embouchure, la mer entre dans le lit : le ruban s'efface
        if (i) ind.push(nv - 2, nv - 1, nv, nv - 1, nv + 1, nv); nv += 2; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('aPente', new T.Float32BufferAttribute(pen, 1)); g.setAttribute('aFin', new T.Float32BufferAttribute(fin, 1)); g.setIndex(ind); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(nv * 3).map((_, i) => i % 3 === 1 ? 1 : 0), 3));  // l'eau est plane : normale vers le ciel
    const U = { uT: { value: 0 } };
    const M = new T.MeshLambertMaterial({ color: 0x3b6c6a, transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    M.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute float aPente,aFin;varying float vPente,vFin;varying vec2 vRv;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvPente=aPente;vFin=aFin;vRv=uv;');
      s.fragmentShader = 'uniform float uT;varying float vPente,vFin;varying vec2 vRv;\nfloat rvH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float rvN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rvH(i),rvH(i+vec2(1,0)),f.x),mix(rvH(i+vec2(0,1)),rvH(i+1.),f.x),f.y);}\n' +
        s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        {float bb=.16+.22*rvN(vec2(vRv.y*.12,vRv.x*.5)),bord=smoothstep(0.,bb,vRv.x)*smoothstep(1.,1.-bb,vRv.x),v=.6+vPente*6.,f=rvN(vec2(vRv.x*3.,vRv.y*.35-uT*v))*.6+rvN(vec2(vRv.x*7.,vRv.y*.9-uT*v*1.7))*.4;
         float ecume=smoothstep(.62,.9,f)*clamp(vPente*9.,0.,1.)+ (1.-bord)*.35*smoothstep(.4,.8,f);
         diffuseColor.rgb=mix(diffuseColor.rgb*(.72+.6*f),vec3(.86,.9,.88),clamp(ecume,0.,.85));diffuseColor.a*=bord*vFin;}`); };
    const mesh = new T.Mesh(g, M); mesh.name = 'ravines'; mesh.renderOrder = 2; mesh.frustumCulled = false; scene.add(mesh);
    l.mesh = mesh; l.maj = dt => { U.uT.value += dt; if (l.tEtang) l.tEtang.value += dt; }; l.sommets = nv;
    return mesh;
  };
  return l;
}
// Étangs et retenues d'eau douce (ville.json, « etangs », outils/papang-aujourdhui/etangs.py) : contour et niveau relevés par l'IGN, eau calme qui renvoie le ciel ; la couleur du fond est supposée.
function etangs(scene, ET, K, l) {
  const pos = [], ind = [];
  for (const e of ET) { const v2 = q => q.map(([x, z]) => new T.Vector2(x, z)), c = v2(e.p), t = e.t.map(v2), b = pos.length / 3, F = T.ShapeUtils.triangulateShape(c, t); for (const q of [c, ...t]) for (const v of q) pos.push(v.x, e.y, v.y); for (const f of F) ind.push(b + f[0], b + f[1], b + f[2]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ind);
  const U = { uT: { value: 0 }, kHor: K.kHor, kZen: K.kZen, kLum: K.kLum, kSol: K.kSol };
  const M = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec3 vP;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: `uniform float uT;uniform vec3 kHor,kZen,kLum,kSol;varying vec3 vP;
#include <common>
#include <logdepthbuf_pars_fragment>
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
void main(){
#include <logdepthbuf_fragment>
 vec3 V=normalize(cameraPosition-vP);float d=distance(cameraPosition,vP)*1000.;vec2 p=mod(vP.xz*1000.,2048.);float a=.05*smoothstep(400.,10.,d)+.006;
 vec2 q=p*1.7+vec2(uT*.35,uT*.2),r=p*.6-vec2(uT*.18,-uT*.12);vec3 N=normalize(vec3((n1(q)-n1(q+vec2(.35,0.))+n1(r)-n1(r+vec2(.5,0.)))*a*2.,1.,(n1(q)-n1(q+vec2(0.,.35))+n1(r)-n1(r+vec2(0.,.5)))*a*2.));
 float F=.03+.97*pow(1.-max(0.,dot(N,V)),5.);vec3 R=reflect(-V,N);vec3 ciel=mix(kHor,kZen,pow(clamp(R.y,0.,1.),.45));
 vec3 fond=vec3(.028,.052,.038)*(kLum*.8+.12)*(.8+.4*n1(p*.02));vec3 c=mix(fond,ciel,F)+kLum*pow(max(0.,dot(R,normalize(kSol))),600.)*.8;
 gl_FragColor=vec4(c,.94);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const m = new T.Mesh(g, M); m.name = 'etangs'; m.renderOrder = 2; m.frustumCulled = false; scene.add(m);
    if (l.eaux) for (const e of l.eaux) { // l'eau calme d'un étang (Saint-Paul) : un plan à la hauteur relevée, plusieurs fois découpé pour que la brume le suive
      const S = new T.Shape(e.c.map(q => new T.Vector2(q[0], -q[1]))), ge = new T.ShapeGeometry(S); ge.rotateX(-Math.PI / 2); ge.translate(0, e.y / 1000 + .00012, 0);
      const me = new T.MeshLambertMaterial({ color: 0x33504a, transparent: true, opacity: .9, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      me.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vEw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEw=position;');
        s.fragmentShader = 'uniform float uT;varying vec3 vEw;\nfloat eN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);\n#define eH(q) fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453)\nreturn mix(mix(eH(i),eH(i+vec2(1,0)),f.x),mix(eH(i+vec2(0,1)),eH(i+1.),f.x),f.y);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          {vec3 v=normalize(cameraPosition-vEw);vec2 q=vEw.xz*1000.;float pr=1.-smoothstep(.05,.5,distance(cameraPosition,vEw)),o=(eN(q*.9+vec2(uT*.25,uT*.13))+eN(q*2.3-vec2(uT*.3,-uT*.2)))*.5-.5;
           float f=.03+.97*pow(1.-clamp(v.y+o*.12*pr,0.,1.),4.);diffuseColor.rgb=mix(diffuseColor.rgb*(.9+.25*o*pr),vec3(.62,.72,.80),f*.75);diffuseColor.a=mix(.82,.97,f);}`); };
      const m2 = new T.Mesh(ge, me); m2.name = 'etang'; m2.renderOrder = 2; scene.add(m2); }
    l.etang = m; l.tEtang = U.uT;
}
