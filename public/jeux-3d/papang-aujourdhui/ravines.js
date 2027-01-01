// Les ravines et rivières de Saint-Denis dans Papang, d'après la BD Topage Réunion 2026 (OFB, IGN, Licence Ouverte 2.0) : 26 décembre 2026, demande de KWélafé.
// Fabriqué par outils/papang-aujourdhui/ravines.py (ravines.png). L'eau ne coule que sur les tronçons que la BD Topage dit permanents ;
// les ravines sèches gardent leur lit de galets, posé par la carte des sols (sols-carte.png, KwFX_SOLS 1.1). Un tronçon souterrain ou busé n'est pas dessiné.
// Relevé : le tracé (± 2,5 m) et la persistance ; supposé : la largeur exacte de l'eau (classe de largeur de la BD Topage) et sa hauteur (relief laser + 12 cm). ?ravines=0 les retire.
import { donnees } from './lib/octets.js';
import * as T from 'three';
const LARG = [2.6, 8, 20];  // largeur de l'eau en mètres selon la classe de la BD Topage (0 à 5 m, 5 à 15 m, 15 à 50 m) : milieu de classe, repère
export async function chargerRavines(cad, base = 'donnees/', o = {}) {
  if (new URLSearchParams(location.search).get('ravines') === '0') return null;
  const villes = base.includes('villes/');
  const b = await donnees(base + 'ravines.png'), v = new DataView(b.buffer, b.byteOffset, b.byteLength); let p = 0;
  const nn = v.getUint32(p, true); p += 4; const noms = JSON.parse(new TextDecoder().decode(b.subarray(p, p + nn))); p += nn;
  const n = v.getUint32(p, true); p += 4; const X = cad.X0 - .05, Z = cad.Z0 - .05, R = [];
  for (let k = 0; k < n; k++) { const f = v.getUint8(p), ni = v.getUint16(p + 1, true), m = v.getUint16(p + 3, true); p += 5; const P = new Float32Array(m * 2);
    for (let i = 0; i < m; i++) { P[i * 2] = X + v.getUint16(p, true) / 4000; P[i * 2 + 1] = Z + v.getUint16(p + 2, true) / 4000; p += 4; }
    R.push({ perm: !!(f & 1), classe: f >> 1 & 3, canal: !!(f & 8), nom: noms[ni], P }); }
  const l = { R, noms }; let EA = null; // surfaces d'eau permanentes (outils/papang-aujourdhui/eaux.py), dans les villes qui en ont
  if (o.nappes) try { const e = await donnees(base + 'eaux.png'), w = new DataView(e.buffer, e.byteOffset, e.byteLength), n = w.getUint32(0, true); EA = { n, i: k => w.getUint16(4 + k * 2, true), j: k => w.getUint16(4 + (n + k) * 2, true), h: k => w.getUint16(4 + (2 * n + k) * 2, true) / 20000 }; } catch (e) { console.warn('eaux', e); }
  let CH = null; if (o.chutes) try { CH = (await (await fetch(base + 'chutes.json')).json()).chutes; l.cascades = CH; } catch (e) { console.warn('chutes', e); }
  const brume = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(.5, 'rgba(228,242,250,.3)'); r.addColorStop(1, 'rgba(228,242,250,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .28 }); };
  if (base.includes('villes/')) l.eaux = await fetch(base + 'eaux.json').then(r => r.json()).then(j => j.eaux).catch(() => null);
  // un lieu par cours d'eau permanent et nommé : le milieu de son plus long tronçon dans la ville
  const par = new Map(); for (const r of R) if (r.perm && r.nom) { const L = r.P.length / 2; const q = par.get(r.nom); if (!q || L > q.L) par.set(r.nom, { L, r }); }
  l.lieux = [...par].map(([nom, { r }]) => { const i = (r.P.length / 4 | 0) * 2; return { nom: nom.replace(/^./, c => c.toUpperCase()), x: r.P[i], z: r.P[i + 1] }; })
    .filter(q => q.x > cad.X0 && q.x < cad.X1 && q.z > cad.Z0 && q.z < cad.Z1);
  l.fait = nom => nom + ' : cours d\'eau permanent, tracé relevé par ' + (base === 'donnees/' || base.includes('saint-benoit') ? 'la BD Topage (OFB, IGN)' : 'l\'IGN (BD TOPO)') + '. Largeur de l\'eau d\'après sa classe, supposée au mètre près.';
  // ---- l'eau : un ruban par tronçon permanent, posé sur le relief, qui ne remonte jamais vers l'aval
  l.monter = ({ scene, ville, K }) => {
    const ET = ville.V && ville.V.etangs || [], dedans = (e, x, z) => { let d = false; for (let i = 0, j = e.p.length - 1; i < e.p.length; j = i++) { const [a, b] = e.p[i], [c, f] = e.p[j]; if ((b > z) !== (f > z) && x < (c - a) * (z - b) / (f - b) + a) d = !d; } return d; };
    const plan = (x, z) => ET.some(e => dedans(e, x, z)) || !!ville.terreA && ville.terreA(x, z) < 128;  // un étang ou la mer : le ruban de la rivière s'y efface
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
        pos.push(x + nx, y, z + nz, x - nx, y, z - nz); uv.push(0, s, 1, s); pen.push(pente, pente); const f = plan(x, z) ? 0 : Math.min(d0 ? 1 : Math.min(1, s / 6), d1 ? 1 : Math.min(1, (tot - s) / 6)) * (villes ? Math.min(1, Math.max(0, (g0 - .0004) / .0012)) : 1); fin.push(f, f);  // à l'embouchure, la mer entre dans le lit : le ruban s'efface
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
    // l'eau fait miroir (KwFX Spectacle) : ciel, soleil, lampes la nuit ; l'écume reste mate ; ?miroir=0 la rend comme avant
    const SPEC = globalThis.KwFX_SPECTACLE, miroir = m => { if (SPEC && ville.outils && ville.outils.U.uLM && new URLSearchParams(location.search).get('miroir') !== '0') SPEC.miroirEau(m, { K, lampes: ville.outils.U.uLM, uT: U.uT, couvert: ville.outils.U.uCouv }); };
    miroir(M);
    const mesh = new T.Mesh(g, M); mesh.name = 'ravines'; mesh.renderOrder = 2; mesh.frustumCulled = false; scene.add(mesh);
    if (l.eaux) for (const e of l.eaux) { // l'eau calme d'un étang (Saint-Paul) : un plan à la hauteur relevée, plusieurs fois découpé pour que la brume le suive
      const S = new T.Shape(e.c.map(q => new T.Vector2(q[0], -q[1]))), ge = new T.ShapeGeometry(S); ge.rotateX(-Math.PI / 2); ge.translate(0, e.y / 1000 + .00012, 0);
      const me = new T.MeshLambertMaterial({ color: 0x33504a, transparent: true, opacity: .9, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      me.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vEw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEw=position;');
        s.fragmentShader = 'uniform float uT;varying vec3 vEw;\nfloat eN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);\n#define eH(q) fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453)\nreturn mix(mix(eH(i),eH(i+vec2(1,0)),f.x),mix(eH(i+vec2(0,1)),eH(i+1.),f.x),f.y);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          {vec3 v=normalize(cameraPosition-vEw);vec2 q=vEw.xz*1000.;float pr=1.-smoothstep(.05,.5,distance(cameraPosition,vEw)),o=(eN(q*.9+vec2(uT*.25,uT*.13))+eN(q*2.3-vec2(uT*.3,-uT*.2)))*.5-.5;
           float f=.03+.97*pow(1.-clamp(v.y+o*.12*pr,0.,1.),4.);diffuseColor.rgb=mix(diffuseColor.rgb*(.9+.25*o*pr),vec3(.62,.72,.80),f*.75);diffuseColor.a=mix(.82,.97,f);}`); };
      miroir(me); me.depthWrite = true; // la surface compte pour le miroir de l'image « film »
      const m2 = new T.Mesh(ge, me); m2.name = 'etang'; m2.renderOrder = 2; scene.add(m2); }
    if (EA) { // l'eau des rivières larges : une nappe de cases de 4 m, coins partagés, bord adouci
      const PAS = .004, C = new Map(), P2 = [], F2 = [], U2 = [], I2 = [], coin = (a, b, y) => { const c = a * 65536 + b; let q = C.get(c); if (!q) { C.set(c, q = { k: C.size, y: 0, n: 0, a, b }); } q.y += y; q.n++; return q.k; };
      for (let k = 0; k < EA.n; k++) { const i = EA.i(k), j = EA.j(k), y = EA.h(k), a = coin(i, j, y), b = coin(i + 1, j, y), c = coin(i, j + 1, y), d = coin(i + 1, j + 1, y); I2.push(a, c, b, b, c, d); }
      for (const q of C.values()) { P2.push(cad.X0 + q.a * PAS, q.y / q.n, cad.Z0 + q.b * PAS); F2.push([0, 0, .3, .75, 1][Math.min(4, q.n)]); U2.push(q.a * .4, q.b * .4); }
      const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(P2, 3)); ge.setAttribute('normal', new T.Float32BufferAttribute(P2.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); ge.setAttribute('aFin', new T.Float32BufferAttribute(F2, 1)); ge.setAttribute('uv', new T.Float32BufferAttribute(U2, 2)); ge.setIndex(I2);
      const mE = new T.MeshPhongMaterial({ color: 0x33503f, transparent: true, opacity: .9, depthWrite: false, shininess: 90, specular: 0x9fb4c0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      mE.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute float aFin;varying float vFin;varying vec3 vE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFin=aFin;vE=position*1000.;');
        s.fragmentShader = 'uniform float uT;varying float vFin;varying vec3 vE;\nfloat eH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float eN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(eH(i),eH(i+vec2(1,0)),f.x),mix(eH(i+vec2(0,1)),eH(i+1.),f.x),f.y);}\n' +
          s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.82+.36*eN(vE.xz*.09);diffuseColor.a*=vFin;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{float pr=1.-smoothstep(30.,260.,length(vViewPosition)*1000.);vec2 q=vE.xz;float a=eN(q*.8+uT*vec2(.35,.2))+.5*eN(q*2.1-uT*vec2(.3,.5))-.75,b=eN(q.yx*.9-uT*vec2(.25,.3))+.5*eN(q.yx*2.3+uT*vec2(.4,.2))-.75;normal=normalize(normal+(viewMatrix*vec4(a,0.,b,0.)).xyz*.16*pr);}'); };
      miroir(mE); mE.depthWrite = true;
      const e = new T.Mesh(ge, mE); e.name = 'eaux'; e.renderOrder = 2; e.receiveShadow = true; scene.add(e); l.nappe = e; }
    // les cascades (outils/papang-aujourdhui/chutes.py) : le voile de KwFX_PAYSAGES posé sur le relief laser, une brume au pied
    const PAYS = globalThis.KwFX_PAYSAGES, VO = [];
    if (CH && PAYS) CH.forEach((c, i) => { const q = c.p.map(a => a.slice()), la = c.l / 1000; let L = 0; for (let k = 1; k < q.length; k++) L += Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1], q[k][2] - q[k - 1][2]);
      const V2 = PAYS.voile(T, { chemin: q.map(a => [a[0], h(a[0], a[1]) + .0005, a[1]]), large: la, brins: 3 + Math.round(la * 260), graine: i * 1.7, petit: true, roche: .62, berge: 1.45, sol: (a, b) => h(a, b) + .0004 });
      const z = new T.Group(), f = q[q.length - 1], t = brume(), m = new T.Sprite(t); m.position.set(f[0], h(f[0], f[1]) + Math.min(.006, L * .12), f[1]); const e = Math.max(.006, Math.min(.03, L * .5)); m.scale.set(e * 1.5, e, 1); m.renderOrder = 4;
      z.add(V2.roche, V2.eau, m); z.name = 'cascade'; scene.add(z); let G = null;
      if (SPEC && new URLSearchParams(location.search).get('gouttes') !== '0') { G = SPEC.cascade({ THREE: T, unite: .001, soleil: K.kSol, large: c.l, gouttes: window.__leger ? 500 : 1400, vapeur: window.__leger ? 60 : 150, chemin: q.map(a => [a[0], h(a[0], a[1]) + .0009, a[1]]) }); z.add(G.mesh); }
      VO.push({ V: V2, G, z, m, x: f[0], zz: f[1] }); });
    l.chutes = VO;
    // où est l'eau douce : ses sommets rangés par cases de 100 m
    const OU = new Map();
    for (const o of [mesh, ...scene.children.filter(o => o.name === 'etang' || o.name === 'eaux')]) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i += 2) { const x = P.getX(i) + o.position.x, y = P.getY(i) + o.position.y, z = P.getZ(i) + o.position.z, k = Math.round(x * 10) + ',' + Math.round(z * 10); let q = OU.get(k); if (!q) OU.set(k, q = []); q.push(x, y, z); } }
    /** la hauteur de l'eau douce la plus proche, à moins de 90 m ; null s'il n'y en a pas */
    l.eauPres = (x, z) => { let best = .0081, y = null; const a = Math.round(x * 10), b = Math.round(z * 10);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = OU.get((a + i) + ',' + (b + j)); if (q) for (let n = 0; n < q.length; n += 3) { const d = (q[n] - x) ** 2 + (q[n + 2] - z) ** 2; if (d < best) { best = d; y = q[n + 1]; } } } return y; };
    l.mesh = mesh; l.maj = (dt, oeil) => { U.uT.value += dt; for (const c of VO) { const v = !oeil || Math.hypot(oeil.x - c.x, oeil.z - c.zz) < 5; c.z.visible = v; if (v) { c.V.maj(U.uT.value, 0); if (c.G) c.G.maj(U.uT.value, K.kLum.value); } } if (l.tEtang) l.tEtang.value += dt; }; l.sommets = nv;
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
  const m = new T.Mesh(g, M); m.name = 'etangs'; m.renderOrder = 2; m.frustumCulled = false; scene.add(m); l.etang = m; l.tEtang = U.uT;
}
