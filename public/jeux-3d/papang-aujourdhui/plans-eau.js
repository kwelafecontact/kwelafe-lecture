// Les eaux calmes d'une ville de villes.js (cite.plans) : embouchure fermée par la plage, étang (29 décembre 2026).
// Relevé : le contour (BD ORTHO de l'IGN) et le niveau (relief laser). Supposé : la profondeur et la teinte de l'eau.
import * as T from 'three';
const dans = (p, x, z) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; };
// le relief passe sous l'eau : le laser rend la surface, pas le fond
export function creuserPlans(plans, { FH, VX, VZ, X0, Z0, PX, PZ }) {
  for (const e of plans) { const X = e.p.map(q => q[0]), Z = e.p.map(q => q[1]);
    for (let j = Math.max(0, Math.floor((Math.min(...Z) - Z0) / PZ)); j <= Math.min(VZ - 1, Math.ceil((Math.max(...Z) - Z0) / PZ)); j++)
      for (let i = Math.max(0, Math.floor((Math.min(...X) - X0) / PX)); i <= Math.min(VX - 1, Math.ceil((Math.max(...X) - X0) / PX)); i++) { const k = j * VX + i; if (FH[k] > e.fond && dans(e.p, X0 + i * PX, Z0 + j * PZ)) FH[k] = e.fond; } }
}
export function monterPlans(plans, scene) {
  const U = { uT: { value: 0 } }, M = new T.MeshLambertMaterial({ color: 0x35523f, transparent: true, opacity: .9, depthWrite: false });
  M.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vPe;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvPe=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = 'uniform float uT;varying vec3 vPe;\nfloat peH(vec2 p){p=mod(p,512.);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float peN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(peH(i),peH(i+vec2(1,0)),f.x),mix(peH(i+vec2(0,1)),peH(i+1.),f.x),f.y);}\n' +
      s.fragmentShader.replace('#include <opaque_fragment>', `vec3 vu=normalize(cameraPosition-vPe);float d=distance(cameraPosition,vPe)*1000.;vec2 q=fract(vPe.xz*.5)*2000.;float r=(peN(q*1.3+uT*.5)-.5)+(peN(q*3.1-uT*.8)-.5)*.5;r*=exp(-d*.012);
      float fr=.03+.97*pow(1.-clamp(vu.y+r*.12,0.,1.),4.);outgoingLight=mix(outgoingLight,vec3(.36,.5,.62),clamp(fr*.8,0.,.75));\n#include <opaque_fragment>`); };
  const G = new T.Group(); G.name = 'plans-eau';
  for (const e of plans) { const g = new T.ShapeGeometry(new T.Shape(e.p.map(q => new T.Vector2(q[0], -q[1])))); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, M); m.position.y = e.y; m.renderOrder = 2; m.receiveShadow = true; G.add(m); }
  scene.add(G); return { groupe: G, maj: dt => { U.uT.value += dt; } };
}
