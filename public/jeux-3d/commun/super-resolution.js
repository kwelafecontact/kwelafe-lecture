// Super résolution Kwélafé : l'équivalent, pour le navigateur, du DLSS des jeux PC.
// Le jeu dessine sa scène 3D dans une image plus petite (moins de pixels à calculer),
// puis cette passe l'agrandit à la taille de l'écran en suivant les contours (étape 1)
// et lui rend sa netteté (étape 2).
//
// Le DLSS de NVIDIA lui-même ne fonctionne pas dans un navigateur. Les deux étapes reprennent
// la méthode FidelityFX Super Resolution 1.0 d'AMD (EASU puis RCAS), publiée sous licence MIT :
// voir super-resolution.LICENSE.txt dans ce dossier.
//
// Utilisation, en dernière passe d'un EffectComposer :
//   const sr = new PasseSuperResolution({ nettete: 0.25 });
//   composer.addPass(sr);
//   renderer.setPixelRatio(ratioEcran);            // taille de l'image affichée
//   composer.setPixelRatio(ratioEcran / facteur);  // taille de l'image calculée (facteur 1,5 à 2)
import {
  LinearFilter, NoBlending, RGBAFormat, ShaderMaterial, UnsignedByteType, Vector2, WebGLRenderTarget,
} from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const SOMMET = /* glsl */`
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// Étape 1 : agrandissement qui suit les contours (12 points lus dans l'image d'entrée).
const AGRANDIR = /* glsl */`
precision highp float;
uniform sampler2D tEntree;
uniform vec2 tailleEntree;
uniform vec2 tailleSortie;

float lum(vec4 c) { return c.b * 0.5 + (c.r * 0.5 + c.g); }

vec4 lire(vec2 base, vec2 decal) { return texture2D(tEntree, (base + decal + 0.5) / tailleEntree); }

void contour(inout vec2 dir, inout float len, float w, float lA, float lB, float lC, float lD, float lE) {
  float dc = lD - lC, cb = lC - lB;
  float lenX = 1.0 / max(max(abs(dc), abs(cb)), 1.0e-5);
  float dirX = lD - lB;
  dir.x += dirX * w;
  lenX = clamp(abs(dirX) * lenX, 0.0, 1.0); lenX *= lenX;
  len += lenX * w;
  float ec = lE - lC, ca = lC - lA;
  float lenY = 1.0 / max(max(abs(ec), abs(ca)), 1.0e-5);
  float dirY = lE - lA;
  dir.y += dirY * w;
  lenY = clamp(abs(dirY) * lenY, 0.0, 1.0); lenY *= lenY;
  len += lenY * w;
}

void point(inout vec4 aC, inout float aW, vec2 decal, vec2 dir, vec2 len, float lob, float clp, vec4 c) {
  vec2 v = vec2(decal.x * dir.x + decal.y * dir.y, decal.x * (-dir.y) + decal.y * dir.x) * len;
  float d2 = min(dot(v, v), clp);
  float wB = 0.4 * d2 - 1.0;
  float wA = lob * d2 - 1.0;
  wB *= wB; wA *= wA;
  wB = 1.5625 * wB - 0.5625;
  float w = wB * wA;
  aC += c * w; aW += w;
}

void main() {
  vec2 pp = (gl_FragCoord.xy) * (tailleEntree / tailleSortie) - 0.5;
  vec2 fp = floor(pp);
  pp -= fp;
  //    b c
  //  e f g h
  //  i j k l
  //    n o
  vec4 b = lire(fp, vec2(0.0, -1.0)), c = lire(fp, vec2(1.0, -1.0));
  vec4 e = lire(fp, vec2(-1.0, 0.0)), f = lire(fp, vec2(0.0, 0.0)), g = lire(fp, vec2(1.0, 0.0)), h = lire(fp, vec2(2.0, 0.0));
  vec4 i = lire(fp, vec2(-1.0, 1.0)), j = lire(fp, vec2(0.0, 1.0)), k = lire(fp, vec2(1.0, 1.0)), l = lire(fp, vec2(2.0, 1.0));
  vec4 n = lire(fp, vec2(0.0, 2.0)), o = lire(fp, vec2(1.0, 2.0));
  float bL = lum(b), cL = lum(c), eL = lum(e), fL = lum(f), gL = lum(g), hL = lum(h);
  float iL = lum(i), jL = lum(j), kL = lum(k), lL = lum(l), nL = lum(n), oL = lum(o);

  vec2 dir = vec2(0.0); float len = 0.0;
  contour(dir, len, (1.0 - pp.x) * (1.0 - pp.y), bL, eL, fL, gL, jL);
  contour(dir, len, pp.x * (1.0 - pp.y), cL, fL, gL, hL, kL);
  contour(dir, len, (1.0 - pp.x) * pp.y, fL, iL, jL, kL, nL);
  contour(dir, len, pp.x * pp.y, gL, jL, kL, lL, oL);

  float dirR = dot(dir, dir);
  bool nul = dirR < 1.0 / 32768.0;
  dirR = nul ? 1.0 : inversesqrt(dirR);
  dir.x = nul ? 1.0 : dir.x;
  dir *= dirR;
  len = len * 0.5; len *= len;
  float etire = dot(dir, dir) / max(abs(dir.x), abs(dir.y));
  vec2 len2 = vec2(1.0 + (etire - 1.0) * len, 1.0 - 0.5 * len);
  float lob = 0.5 + ((0.25 - 0.04) - 0.5) * len;
  float clp = 1.0 / lob;

  vec4 mini = min(min(f, g), min(j, k));
  vec4 maxi = max(max(f, g), max(j, k));
  vec4 aC = vec4(0.0); float aW = 0.0;
  point(aC, aW, vec2(0.0, -1.0) - pp, dir, len2, lob, clp, b);
  point(aC, aW, vec2(1.0, -1.0) - pp, dir, len2, lob, clp, c);
  point(aC, aW, vec2(-1.0, 1.0) - pp, dir, len2, lob, clp, i);
  point(aC, aW, vec2(0.0, 1.0) - pp, dir, len2, lob, clp, j);
  point(aC, aW, vec2(0.0, 0.0) - pp, dir, len2, lob, clp, f);
  point(aC, aW, vec2(-1.0, 0.0) - pp, dir, len2, lob, clp, e);
  point(aC, aW, vec2(1.0, 1.0) - pp, dir, len2, lob, clp, k);
  point(aC, aW, vec2(2.0, 1.0) - pp, dir, len2, lob, clp, l);
  point(aC, aW, vec2(2.0, 0.0) - pp, dir, len2, lob, clp, h);
  point(aC, aW, vec2(1.0, 0.0) - pp, dir, len2, lob, clp, g);
  point(aC, aW, vec2(1.0, 2.0) - pp, dir, len2, lob, clp, o);
  point(aC, aW, vec2(0.0, 2.0) - pp, dir, len2, lob, clp, n);
  gl_FragColor = clamp(min(maxi, max(mini, aC / aW)), 0.0, 1.0);
}
`;

// Étape 2 : netteté adaptée au contraste local (5 points), sans halo ni grain renforcé.
const AFFINER = /* glsl */`
precision highp float;
uniform sampler2D tEntree;
uniform vec2 tailleSortie;
uniform float force;

float lum(vec4 c) { return c.b * 0.5 + (c.r * 0.5 + c.g); }

void main() {
  vec2 uv = gl_FragCoord.xy / tailleSortie;
  vec2 px = 1.0 / tailleSortie;
  vec4 b = texture2D(tEntree, uv + vec2(0.0, -px.y));
  vec4 d = texture2D(tEntree, uv + vec2(-px.x, 0.0));
  vec4 e = texture2D(tEntree, uv);
  vec4 f = texture2D(tEntree, uv + vec2(px.x, 0.0));
  vec4 h = texture2D(tEntree, uv + vec2(0.0, px.y));
  float bL = lum(b), dL = lum(d), eL = lum(e), fL = lum(f), hL = lum(h);
  float bruit = 0.25 * (bL + dL + fL + hL) - eL;
  float etendue = max(max(max(bL, dL), max(eL, fL)), hL) - min(min(min(bL, dL), min(eL, fL)), hL);
  bruit = clamp(abs(bruit) / max(etendue, 1.0e-5), 0.0, 1.0);
  bruit = 1.0 - 0.5 * bruit;
  vec3 mn4 = min(min(b.rgb, d.rgb), min(f.rgb, h.rgb));
  vec3 mx4 = max(max(b.rgb, d.rgb), max(f.rgb, h.rgb));
  vec3 toucheMin = min(mn4, e.rgb) / max(4.0 * mx4, vec3(1.0e-5));
  vec3 toucheMax = (1.0 - max(mx4, e.rgb)) / min(4.0 * mn4 - 4.0, vec3(-1.0e-5));
  vec3 lobeRVB = max(-toucheMin, toucheMax);
  float lobe = max(-0.1875, min(max(lobeRVB.r, max(lobeRVB.g, lobeRVB.b)), 0.0)) * force * bruit;
  gl_FragColor = clamp((lobe * (b + d + f + h) + e) / (4.0 * lobe + 1.0), 0.0, 1.0);
}
`;

export class PasseSuperResolution extends Pass {
  // nettete : 0 = très net, 2 = doux (échelle d'AMD, en « stops »). 0,25 convient aux fruits et aux éclats.
  constructor({ nettete = 0.25 } = {}) {
    super();
    this.needsSwap = true;
    const commun = { vertexShader: SOMMET, blending: NoBlending, depthTest: false, depthWrite: false, toneMapped: false };
    this._agrandir = new ShaderMaterial({
      ...commun, fragmentShader: AGRANDIR,
      uniforms: { tEntree: { value: null }, tailleEntree: { value: new Vector2(1, 1) }, tailleSortie: { value: new Vector2(1, 1) } },
    });
    this._affiner = new ShaderMaterial({
      ...commun, fragmentShader: AFFINER,
      uniforms: { tEntree: { value: null }, tailleSortie: { value: new Vector2(1, 1) }, force: { value: Math.pow(2, -nettete) } },
    });
    this._plein = new WebGLRenderTarget(1, 1, { type: UnsignedByteType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
    this._quad = new FullScreenQuad(this._agrandir);
    this._taille = new Vector2();
    // tailles réelles de la dernière image, pour les contrôles (voir kwelafeInfo dans les jeux)
    this.entree = new Vector2(); this.sortie = new Vector2();
  }

  set nettete(v) { this._affiner.uniforms.force.value = Math.pow(2, -v); }

  render(renderer, writeBuffer, readBuffer) {
    const versEcran = this.renderToScreen;
    if (versEcran) renderer.getDrawingBufferSize(this._taille); else this._taille.set(writeBuffer.width, writeBuffer.height);
    const w = Math.max(1, Math.floor(this._taille.x)), h = Math.max(1, Math.floor(this._taille.y));
    if (this._plein.width !== w || this._plein.height !== h) this._plein.setSize(w, h);
    this.entree.set(Math.floor(readBuffer.width), Math.floor(readBuffer.height)); this.sortie.set(w, h);

    // 1. agrandir en suivant les contours
    const a = this._agrandir.uniforms;
    a.tEntree.value = readBuffer.texture; a.tailleEntree.value.copy(this.entree); a.tailleSortie.value.copy(this.sortie);
    this._quad.material = this._agrandir;
    renderer.setRenderTarget(this._plein);
    this._quad.render(renderer);

    // 2. rendre la netteté
    const n = this._affiner.uniforms;
    n.tEntree.value = this._plein.texture; n.tailleSortie.value.copy(this.sortie);
    this._quad.material = this._affiner;
    renderer.setRenderTarget(versEcran ? null : writeBuffer);
    this._quad.render(renderer);
  }

  dispose() {
    this._plein.dispose(); this._agrandir.dispose(); this._affiner.dispose(); this._quad.dispose();
  }
}

// Réglages par palier de qualité du jeu (0 = basse, 1 = moyenne, 2 = haute) : par combien on divise
// la taille de l'image calculée. 1,5 = « qualité », 1,7 = « équilibré », 2 = « performance ».
export const FACTEURS_SUPER_RESOLUTION = [2, 1.7, 1.5];
