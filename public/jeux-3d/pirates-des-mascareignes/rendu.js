/*!
 * Rendu 3D de « Pirates des Mascareignes » (9 décembre 2026) : mer, terre, ciel, sillages et particules, vus du dessus.
 * Tout est fabriqué par le code (aucune image) avec three.js. La mer est un shader de fragments :
 *   houle de Gerstner à 8 trains (filtrés selon la taille du pixel), détail de clapot en texture périodique, absorption de la lumière par la profondeur
 *   (le rouge disparaît en premier : les lagons deviennent turquoise), fond de sable, de corail et d'herbier, caustiques animées, Fresnel, éclats de soleil,
 *   écume de crête, écume de plage et déferlement sur la barrière de corail, ombres de nuages. Le relief et la profondeur viennent d'un atlas de 5 x 5 carrés
 *   (KW_MONDE) rangé dans une texture à demi-précision qui se recycle autour du bateau.
 */
import * as THREE from 'three';

const ATL = 160;                                             // côté de l'atlas en km : 5 carrés de 32 km
const NATL = 960;                                            // pixels de l'atlas (5 x 192)

/* ───────────── texture de bruit périodique : R relief, G et B pente, A second bruit ───────────── */
function fabriquerBruit(taille = 256) {
  const data = new Uint8Array(taille * taille * 4), H = new Float32Array(taille * taille), H2 = new Float32Array(taille * taille);
  function hash(i, j, g) { let h = (Math.imul(i | 0, 0x27d4eb2d) + Math.imul(j | 0, 0x165667b1) + Math.imul(g | 0, 0x9e3779b1)) | 0; h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; }
  function vnoise(x, y, per, g) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(((xi % per) + per) % per, ((yi % per) + per) % per, g), b = hash((((xi + 1) % per) + per) % per, ((yi % per) + per) % per, g), c = hash(((xi % per) + per) % per, (((yi + 1) % per) + per) % per, g), d = hash((((xi + 1) % per) + per) % per, (((yi + 1) % per) + per) % per, g);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  for (let j = 0; j < taille; j++) for (let i = 0; i < taille; i++) {
    let s = 0, s2 = 0, amp = 0.5, per = 4;
    for (let o = 0; o < 5; o++) { s += amp * vnoise(i / taille * per, j / taille * per, per, 3 + o); s2 += amp * vnoise(i / taille * per, j / taille * per, per, 40 + o); amp *= 0.5; per *= 2; }
    H[j * taille + i] = s; H2[j * taille + i] = s2;
  }
  for (let j = 0; j < taille; j++) for (let i = 0; i < taille; i++) {
    const k = j * taille + i, ip = (i + 1) % taille, im = (i + taille - 1) % taille, jp = (j + 1) % taille, jm = (j + taille - 1) % taille;
    const dx = (H[j * taille + ip] - H[j * taille + im]) * 6, dz = (H[jp * taille + i] - H[jm * taille + i]) * 6;
    data[k * 4] = Math.max(0, Math.min(255, H[k] * 255 * 1.35 - 20)); data[k * 4 + 1] = Math.max(0, Math.min(255, 128 + dx * 127)); data[k * 4 + 2] = Math.max(0, Math.min(255, 128 + dz * 127)); data[k * 4 + 3] = Math.max(0, Math.min(255, H2[k] * 255 * 1.35 - 20));
  }
  const t = new THREE.DataTexture(data, taille, taille, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* ───────────── shaders ───────────── */
const COMMUN = /* glsl */`
uniform sampler2D uAtlas; uniform sampler2D uNoise;
uniform float uT; uniform vec3 uCam; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSkyZ; uniform vec3 uSkyH; uniform vec3 uAmb;
uniform float uRough; uniform float uWind; uniform float uRain; uniform float uCloud; uniform float uQ; uniform float uNuit; uniform float uExag;
const float ATL = ${ATL}.0;
vec4 atl(vec2 w){ return texture2D(uAtlas, w / ATL); }
float cloudShade(vec2 p){ float c = texture2D(uNoise, (p + vec2(-0.011, -0.004) * uT) / 43.0).a * 0.65 + texture2D(uNoise, (p + vec2(0.006, 0.002) * uT) / 17.0).r * 0.35; return smoothstep(0.52, 0.86, c) * (0.18 + 0.55 * uCloud); }
`;

const EAU_VERT = /* glsl */`
varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;

const EAU_FRAG = /* glsl */`
precision highp float;
${COMMUN}
varying vec3 vW;
const vec3 ABS = vec3(0.34, 0.052, 0.030);                  // absorption par mètre : le rouge d'abord, puis le vert, le bleu en dernier
float nz(vec2 p, float s, int c){ float px = max(fwidth(p.x), fwidth(p.y)); float se = max(s, px * 450.0); vec4 t = texture2D(uNoise, p / se); float v = c == 0 ? t.r : (c == 3 ? t.a : t.g); return mix(0.5, v, clamp(s / se * 1.6, 0.0, 1.0)); }

/* houle : 8 trains, direction autour du vent d'alizé (de l'ESE vers l'WNO) ; la longueur d'onde est en km */
vec3 houle(vec2 p0, float px, out float crest, out float h0){
  vec2 g = vec2(0.0); crest = 0.0; h0 = 0.0;
  vec2 wp = texture2D(uNoise, p0 / 1.3 + vec2(0.0, uT * 0.004)).gb - 0.5, wq = texture2D(uNoise, p0 / 0.31).gb - 0.5;
  vec2 wr = texture2D(uNoise, p0 / 0.085 + 0.37).gb - 0.5;
  vec2 p = p0 + wp * 0.2 + wq * 0.08 + wr * 0.04 * (1.0 - smoothstep(0.02, 0.08, px));
  const float base = 3.4;                                    // cap de propagation (radians, repère x est, z sud)
  const float L[8] = float[8](0.95, 0.52, 0.27, 0.135, 0.070, 0.036, 0.019, 0.010);
  const float A[8] = float[8](0.0, 0.9, -1.1, 1.7, -2.0, 2.5, -2.9, 3.4);
  const float S[8] = float[8](0.075, 0.085, 0.095, 0.105, 0.110, 0.110, 0.105, 0.095);
  int n = uQ > 1.5 ? 8 : (uQ > 0.5 ? 7 : 5);
  for (int i = 0; i < 8; i++){
    if (i >= n) break;
    float ang = base + A[i] * 0.42; vec2 d = vec2(cos(ang), sin(ang));
    float k = 6.2831853 / L[i], c = 0.001249 * sqrt(L[i] * 1000.0);   // vitesse de phase en eau profonde (km/s), accélérée ci-dessous pour la vie du plan
    float ph = k * dot(d, p) - k * c * uT * 5.0 + float(i) * 1.7;
    float fade = 1.0 - smoothstep(0.035, 0.11, px / L[i]);   // on ne dessine pas ce que le pixel ne peut pas montrer
    float pat = 0.35 + 1.3 * texture2D(uNoise, p0 / (0.9 + float(i) * 0.37) + vec2(float(i) * 0.31, uT * 0.003)).r;
    float s = S[i] * (0.65 + 0.5 * uRough) * fade * pat;
    float co = cos(ph), si = sin(ph);
    g += d * s * co; crest += s * si * 2.2 * (L[i] > 0.05 ? 1.0 : 0.7); if (i < 2) h0 += s * si;
  }
  return vec3(g, 1.0);
}

vec3 fond(vec2 p, vec4 a, float depth){
  vec3 sable = mix(vec3(0.88, 0.82, 0.64), vec3(0.15, 0.135, 0.125), clamp(a.a, 0.0, 1.0));
  float rip = sin(dot(p, vec2(0.74, 0.41)) * 760.0 + nz(p, 0.2, 0) * 7.0) * 0.05;
  sable *= 1.0 + rip * smoothstep(30.0, 2.0, depth) * (1.0 - a.a * 0.7);
  float reef = clamp(a.g, 0.0, 1.0);
  float c1 = smoothstep(0.53, 0.64, nz(p, 0.034, 0)) * reef, c2 = nz(p, 0.019, 3), c3 = nz(p, 0.07, 3);
  vec3 corail = mix(vec3(0.50, 0.34, 0.20), vec3(0.24, 0.46, 0.25), smoothstep(0.35, 0.65, c2));
  corail = mix(corail, vec3(0.62, 0.28, 0.40), step(0.78, c3) * 0.55);
  corail *= 0.85 + 0.3 * nz(p, 0.008, 0);
  sable = mix(sable, corail, c1);
  float g1 = smoothstep(0.52, 0.66, nz(p, 0.11, 0)) * clamp(a.b, 0.0, 1.0);
  sable = mix(sable, vec3(0.07, 0.21, 0.09) * (0.8 + 0.4 * nz(p, 0.012, 3)), g1 * 0.9);
  sable *= mix(1.0, 0.5, reef * (1.0 - c1) * smoothstep(8.0, 40.0, depth));        // rochers sombres sur les pentes du récif
  return sable;
}

float caust(vec2 p){                                         // lignes de lumière du soleil à travers les vagues, deux couches qui glissent
  vec2 q1 = p / 0.012 + vec2(uT * 0.9, uT * 0.6), q2 = p / 0.017 - vec2(uT * 0.7, -uT * 0.8);
  float a = texture2D(uNoise, q1 / 256.0 * 6.0).r, b = texture2D(uNoise, q2 / 256.0 * 6.0).r;
  float l = 1.0 - abs(a - b) * 5.0; return pow(clamp(l, 0.0, 1.0), 4.0);
}

void main(){
  vec2 p = vW.xz; vec3 V = normalize(uCam - vW); float dist = length(uCam - vW);
  vec2 pk = fwidth(p); float px = max(pk.x, pk.y);
  float wob = (nz(p, 0.09, 0) - 0.5) * 0.035 + (nz(p, 0.5, 3) - 0.5) * 0.04;
  vec4 a = atl(p + vec2(wob, -wob));
  float el = a.r;
  if (el > 0.45) discard;                                    // la terre est dessinée par le relief
  float depth = max(-el, 0.0);
  float crest, h0; vec3 hw = houle(p, px, crest, h0);
  /* clapot fin : deux échelles de normales en texture, qui avancent dans des sens différents */
  vec2 dr1 = vec2(0.020, 0.012) * uT, dr2 = vec2(-0.015, 0.018) * uT;
  vec2 t1 = texture2D(uNoise, (p + dr1) / 0.11).gb - 0.5, t2 = texture2D(uNoise, (p + dr2) / 0.043).gb - 0.5, t3 = texture2D(uNoise, (p - dr1 * 1.7) / 0.017).gb - 0.5;
  float fine = (1.0 - smoothstep(0.06, 0.3, px / 0.043)), fine3 = (1.0 - smoothstep(0.05, 0.2, px / 0.017));
  vec2 det = t1 * 0.22 + t2 * 0.30 * fine + t3 * 0.36 * fine3;
  float calme = 1.0 - 0.6 * (1.0 - smoothstep(0.0, 1.5, depth));   // près de la plage la mer s'apaise
  vec2 gr = (hw.xy + det * (0.55 + 0.5 * uRough)) * calme;
  vec3 N = normalize(vec3(-gr.x, 1.0, -gr.y));
  float cs = cloudShade(p);
  vec3 sunC = uSunCol * (1.0 - cs);
  /* lumière sous l'eau : le soleil descend à travers la mer, les caustiques éclairent les fonds peu profonds */
  float sunPath = depth / max(uSun.y, 0.12);
  float ca = uQ > 0.5 ? caust(p + N.xz * depth * 0.0005) : 0.0;
  vec3 lightUnder = sunC * exp(-ABS * sunPath) * (1.0 + ca * 2.6 * exp(-depth * 0.16)) + uAmb * 0.35;
  vec3 floorC = fond(p + N.xz * min(depth, 25.0) * 0.00035, a, depth);
  vec3 viewT = exp(-ABS * depth * (1.0 + 0.5 * (1.0 - V.y)));
  vec3 col = floorC * lightUnder * viewT;
  /* eau elle-même : diffusion bleue (de plus en plus sombre en profondeur) */
  vec3 corps = mix(vec3(0.020, 0.250, 0.300), vec3(0.003, 0.050, 0.150), smoothstep(8.0, 140.0, depth));
  float dif = 1.0 - exp(-depth * 0.060);
  col += corps * (sunC * 0.55 + uAmb) * dif * 1.25;
  /* éclat des crêtes éclairées (diffusion sous la surface) */
  float sss = smoothstep(0.1, 1.3, crest) * smoothstep(0.0, 0.8, uSun.y) * (1.0 - exp(-depth * 0.5));
  col += vec3(0.02, 0.15, 0.14) * sunC * sss * 0.35;
  /* reflets : ciel et soleil */
  vec3 Rf = reflect(-V, N); float cosv = clamp(dot(N, V), 0.0, 1.0);
  float F = 0.028 + 0.972 * pow(1.0 - cosv, 5.0);
  vec3 sky = mix(uSkyH, uSkyZ, pow(clamp(Rf.y, 0.0, 1.0), 0.55));
  float sd = max(dot(Rf, uSun), 0.0);
  float spec = pow(sd, 420.0) * 7.0 + pow(sd, 90.0) * 0.12 + pow(sd, 14.0) * 0.008;
  col = col * (1.0 - F) + sky * F * (1.0 - cs * 0.5) + sunC * spec * (0.55 + F) * (1.0 - smoothstep(0.0, 1.8, depth) * 0.0);
  /* écume : crêtes, plage, récif qui déferle */
  float f1 = nz(p + dr1 * 0.3, 0.052, 3), f2 = nz(p - dr2 * 0.5, 0.017, 0), f3 = nz(p, 0.5, 0);
  float tex = smoothstep(0.42, 0.78, f1 * 0.62 + f2 * 0.52);
  float cap = smoothstep(0.95, 1.6, crest + (f3 - 0.5) * 0.3) * (0.1 + clamp(uWind / 60.0, 0.0, 0.8)) * tex;
  float swash = 0.55 + 0.45 * sin(uT * 0.9 - depth * 5.5 + f3 * 7.0);
  float plage = smoothstep(1.1, 0.0, depth + (f3 - 0.5) * 0.7) * swash * (0.45 + 0.55 * tex) * smoothstep(-0.45, -0.05, -el + 0.001);
  float bande = smoothstep(0.55, 1.0, sin(h0 * 18.0 - uT * 1.6 + f3 * 5.0));
  float recifF = clamp(a.g, 0.0, 1.0) * smoothstep(3.6, 0.5, depth) * (0.3 + 0.7 * bande) * (0.5 + 0.7 * tex) * smoothstep(0.0, 0.4, depth);
  float foam = clamp(cap + plage + recifF * 1.15, 0.0, 1.0);
  vec3 fcol = vec3(0.95, 0.975, 1.0) * (sunC * 0.62 + uAmb * 1.0 + 0.10);
  col = mix(col, fcol, foam * 0.92);
  /* brume lointaine, ombre du soir, éclair d'orage */
  float haze = 1.0 - exp(-dist * 0.0035);
  col = mix(col, uSkyH * 0.8, haze * 0.6);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const TERRE_VERT = /* glsl */`
uniform sampler2D uAtlas; uniform float uExag; uniform float uCamY;
varying vec3 vW;
const float ATL = ${ATL}.0;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0); vec4 a = texture2D(uAtlas, w.xz / ATL);
  float el = a.r; float y = -0.02;
  if (el > 0.0) { float L = max(0.12, 0.42 * uCamY); float yr = el * 0.001 * uExag; y = L * tanh(yr / L); }
  w.y = y; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const TERRE_FRAG = /* glsl */`
precision highp float;
${COMMUN}
uniform float uCamY;
varying vec3 vW;
float nzz(vec2 p, float s, int c){ float px = max(fwidth(p.x), fwidth(p.y)); float se = max(s, px * 450.0); vec4 t = texture2D(uNoise, p / se); float v = c == 0 ? t.r : t.a; return mix(0.5, v, clamp(s / se * 1.6, 0.0, 1.0)); }
void main(){
  vec2 p = vW.xz; vec4 a = atl(p); float el = a.r;
  if (el < 0.02) discard;
  float d = 0.17;                                            // un pixel de l'atlas
  float hE = atl(p + vec2(d, 0.0)).r, hW = atl(p - vec2(d, 0.0)).r, hS = atl(p + vec2(0.0, d)).r, hN = atl(p - vec2(0.0, d)).r;
  float L = max(0.12, 0.42 * uCamY), yr = el * 0.001 * uExag, th = tanh(yr / L), dEff = uExag * (1.0 - th * th);
  vec3 N = normalize(vec3(-(max(hE, 0.0) - max(hW, 0.0)) * 0.001 * dEff, 2.0 * d, -(max(hS, 0.0) - max(hN, 0.0)) * 0.001 * dEff));
  float sec = clamp(a.g, 0.0, 1.0), roche = clamp(a.b, 0.0, 1.0), sombre = clamp(a.a, 0.0, 1.0);
  float f = nzz(p, 0.045, 0), g = nzz(p, 0.013, 3), big = nzz(p, 0.9, 0), mid = nzz(p, 0.22, 3);
  float canopee = smoothstep(0.3, 0.8, f * 0.6 + g * 0.5);
  vec3 vert = mix(vec3(0.045, 0.20, 0.06), vec3(0.14, 0.34, 0.09), canopee);
  vec3 sechC = mix(vec3(0.46, 0.38, 0.18), vec3(0.62, 0.55, 0.28), canopee);
  vec3 veg = mix(vert, sechC, smoothstep(0.35, 0.8, sec));
  float cane = smoothstep(0.52, 0.66, big) * smoothstep(380.0, 40.0, el) * smoothstep(0.1, 0.5, sec) ;     // champs de canne clairs en plaine
  veg = mix(veg, vec3(0.55, 0.68, 0.17) * (0.85 + 0.3 * g), cane * 0.65);
  float alt = smoothstep(900.0, 2200.0, el), mont = smoothstep(450.0, 1500.0, el);
  veg = mix(veg, vec3(0.085, 0.22, 0.075) * (0.8 + 0.4 * canopee), mont * (1.0 - sec) * 0.8);                 // forêt de nuages
  veg = mix(veg, vec3(0.32, 0.27, 0.2) * (0.85 + 0.3 * g), alt * 0.8);                                         // landes et rochers
  vec3 basalte = mix(vec3(0.07, 0.065, 0.065), vec3(0.2, 0.15, 0.12), g * 0.8 + mid * 0.2);
  vec3 col = mix(veg, basalte, roche);
  float slope = clamp(1.0 - N.y, 0.0, 1.0);
  col = mix(col, vec3(0.28, 0.24, 0.2), smoothstep(0.1, 0.38, slope) * 0.8 * (1.0 - roche));                  // pentes raides : roche
  vec3 sand = mix(vec3(0.93, 0.87, 0.68), vec3(0.17, 0.155, 0.14), sombre);
  float bw = smoothstep(7.0, 0.5, el + (big - 0.5) * 5.0);
  float mouille = smoothstep(2.2, 0.0, el);
  sand *= 1.0 - 0.28 * mouille;
  col = mix(col, sand, bw);
  float ravin = smoothstep(0.52, 0.5, abs(nzz(p + vec2(g * 0.04), 0.31, 0) - 0.5) + 0.02) * smoothstep(30.0, 300.0, el) * 0.25;
  col *= 1.0 - ravin;
  /* lumière : soleil, ciel, ombre portée du relief, ombre des nuages */
  float cs = cloudShade(p);
  float ndl = max(dot(N, uSun), 0.0);
  float ombre = 1.0;
  if (uQ > 0.5 && uSun.y < 0.9) {
    vec2 dir = normalize(uSun.xz + 1e-5) * -1.0; float tn = uSun.y / max(length(uSun.xz), 0.02);
    for (int i = 1; i <= 7; i++) { float s = float(i) * 0.75; float hr = el + s * 1000.0 * tn * 0.6; float hh = atl(p + (-uSun.xz / max(length(uSun.xz), 1e-4)) * s).r; ombre *= 1.0 - 0.17 * smoothstep(0.0, 120.0, hh - hr); }
  }
  vec3 lum = uSunCol * ndl * ombre * (1.0 - cs) * 0.95 + uAmb * (0.55 + 0.45 * N.y);
  col *= lum;
  float dist = length(uCam - vW);
  col = mix(col, uSkyH * 0.7, (1.0 - exp(-dist * 0.003)) * 0.5);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const PART_VERT = /* glsl */`
attribute float aSize; attribute vec4 aCol; varying vec4 vC;
void main(){ vC = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * (300.0 / max(-mv.z, 0.05)); }
`;
const PART_FRAG = /* glsl */`
precision mediump float; varying vec4 vC;
void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; float a = smoothstep(1.0, 0.25, d) * vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, a); }
`;

const SILL_VERT = /* glsl */`
attribute vec2 aUv; attribute float aA; varying vec2 vUv; varying float vA; varying vec3 vW;
void main(){ vUv = aUv; vA = aA; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const SILL_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uT; uniform vec3 uTint; varying vec2 vUv; varying float vA; varying vec3 vW;
void main(){
  float n = texture2D(uNoise, vW.xz / 0.03 + vec2(0.0, uT * 0.01)).a, n2 = texture2D(uNoise, vW.xz / 0.011).r;
  float edge = 1.0 - abs(vUv.y * 2.0 - 1.0);
  float f = smoothstep(0.25, 0.75, n * 0.65 + n2 * 0.5) * smoothstep(0.0, 0.5, edge) + smoothstep(0.55, 1.0, edge) * 0.35;
  float a = clamp(f * vA, 0.0, 1.0) * 0.9; if (a < 0.01) discard;
  gl_FragColor = vec4(uTint, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/* ───────────── le moteur de rendu ───────────── */
export function creerRendu(o) {
  const { canvas, M } = o, perf = o.perf;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.setClearColor(0x04203a);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 420);
  const R = { THREE, renderer, scene, camera, M, temps: 0, qualite: o.qualite == null ? 2 : o.qualite, vue: { largeur: 6, tilt: 0.3 }, charges: 0 };

  const noise = fabriquerBruit(256);
  const atlasData = new Uint16Array(NATL * NATL * 4), hDeep = THREE.DataUtils.toHalfFloat(-4000);
  for (let i = 0; i < NATL * NATL; i++) atlasData[i * 4] = hDeep;
  const atlas = new THREE.DataTexture(atlasData, NATL, NATL, THREE.RGBAFormat, THREE.HalfFloatType);
  atlas.wrapS = atlas.wrapT = THREE.RepeatWrapping; atlas.magFilter = atlas.minFilter = THREE.LinearFilter; atlas.generateMipmaps = false; atlas.needsUpdate = true;

  const U = {
    uAtlas: { value: atlas }, uNoise: { value: noise }, uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(0.3, 0.8, 0.2).normalize() },
    uSunCol: { value: new THREE.Color(1, 0.95, 0.85) }, uSkyZ: { value: new THREE.Color(0.2, 0.45, 0.85) }, uSkyH: { value: new THREE.Color(0.7, 0.82, 0.95) }, uAmb: { value: new THREE.Color(0.25, 0.3, 0.4) },
    uRough: { value: 0.4 }, uWind: { value: 20 }, uRain: { value: 0 }, uCloud: { value: 0.3 }, uQ: { value: R.qualite }, uNuit: { value: 0 }, uExag: { value: 3 }, uCamY: { value: 8 }
  };
  R.U = U;

  /* ----- mer ----- */
  const eauMat = new THREE.ShaderMaterial({ vertexShader: EAU_VERT, fragmentShader: EAU_FRAG, uniforms: U, extensions: {} });
  const eau = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2), eauMat); eau.scale.set(170, 1, 170); eau.frustumCulled = false; eau.renderOrder = 0; scene.add(eau);
  R.eau = eau;

  /* ----- terre : une grille partagée, un maillage par carré ----- */
  const terreMat = new THREE.ShaderMaterial({ vertexShader: TERRE_VERT, fragmentShader: TERRE_FRAG, uniforms: U });
  const terreGeo = new THREE.PlaneGeometry(M.CH, M.CH, 128, 128).rotateX(-Math.PI / 2); terreGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);
  const meshs = {}, groupeTerre = new THREE.Group(); scene.add(groupeTerre);

  /* ----- atlas : on écrit les carrés au fur et à mesure ----- */
  const tuile = new THREE.DataTexture(new Uint16Array(192 * 192 * 4), 192, 192, THREE.RGBAFormat, THREE.HalfFloatType); tuile.magFilter = tuile.minFilter = THREE.NearestFilter; tuile.generateMipmaps = false;
  const reg = {};                                            // carrés présents dans l'atlas : cle -> true
  function ecrireChunk(cx, cz) {
    const ck = M.chunk(cx, cz), d = tuile.image.data, toH = THREE.DataUtils.toHalfFloat, n = 192 * 192;
    for (let i = 0; i < n; i++) { d[i * 4] = toH(ck.r[i]); d[i * 4 + 1] = toH(ck.g[i]); d[i * 4 + 2] = toH(ck.b[i]); d[i * 4 + 3] = toH(ck.a[i]); }
    tuile.needsUpdate = true;
    const sx = ((cx % 5) + 5) % 5, sz = ((cz % 5) + 5) % 5;
    renderer.copyTextureToTexture(tuile, atlas, null, new THREE.Vector2(sx * 192, sz * 192));
    // le carré qui occupait cette case n'y est plus
    for (const k in reg) { const [a, b] = k.split(',').map(Number); if (k !== cx + ',' + cz && (((a % 5) + 5) % 5) === sx && (((b % 5) + 5) % 5) === sz) { delete reg[k]; if (meshs[k]) { groupeTerre.remove(meshs[k]); delete meshs[k]; } } }
    reg[cx + ',' + cz] = true;
    const cle = cx + ',' + cz;
    if (ck.terre > 0 && !meshs[cle]) { const m = new THREE.Mesh(terreGeo, terreMat); m.position.set((cx + 0.5) * M.CH, 0, (cz + 0.5) * M.CH); m.frustumCulled = true; groupeTerre.add(m); meshs[cle] = m; }
    R.charges++;
  }
  R.chargerAutour = function (x, z, max) {                   // construit au plus `max` carrés manquants dans la fenêtre 5 x 5, les plus proches d'abord
    const c0 = Math.floor(x / M.CH), c1 = Math.floor(z / M.CH), liste = [];
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const k = (c0 + dx) + ',' + (c1 + dz); if (!reg[k]) liste.push([dx * dx + dz * dz, c0 + dx, c1 + dz]); }
    liste.sort((a, b) => a[0] - b[0]); let n = 0;
    for (const e of liste) { if (n >= max) break; ecrireChunk(e[1], e[2]); n++; }
    return liste.length - n;                                   // reste à faire
  };
  R.pret = (x, z) => R.chargerAutour(x, z, 0) === 0;

  /* ----- particules (écume, éclaboussures, fumée, étincelles) ----- */
  const NP = 900, pPos = new Float32Array(NP * 3), pSize = new Float32Array(NP), pCol = new Float32Array(NP * 4), pV = new Float32Array(NP * 4), pL = new Float32Array(NP * 4), pG = new Float32Array(NP);
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage)); pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage)); pGeo.setAttribute('aCol', new THREE.BufferAttribute(pCol, 4).setUsage(THREE.DynamicDrawUsage));
  const parts = new THREE.Points(pGeo, new THREE.ShaderMaterial({ vertexShader: PART_VERT, fragmentShader: PART_FRAG, transparent: true, depthWrite: false })); parts.frustumCulled = false; parts.renderOrder = 5; scene.add(parts);
  let pNext = 0; const cG = new THREE.Color();
  R.emet = function (x, y, z, vx, vy, vz, vie, taille, couleur, grav, alpha) {
    const i = pNext; pNext = (pNext + 1) % NP; pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z; pV[i * 4] = vx; pV[i * 4 + 1] = vy; pV[i * 4 + 2] = vz; pL[i * 4] = vie; pL[i * 4 + 1] = vie; pL[i * 4 + 2] = taille; pG[i] = grav || 0;
    cG.set(couleur == null ? 0xffffff : couleur); pCol[i * 4] = cG.r; pCol[i * 4 + 1] = cG.g; pCol[i * 4 + 2] = cG.b; pCol[i * 4 + 3] = alpha == null ? 0.9 : alpha; pL[i * 4 + 3] = pCol[i * 4 + 3]; pSize[i] = taille;
  };
  function majParticules(dt) {
    for (let i = 0; i < NP; i++) {
      if (pL[i * 4] <= 0) { pCol[i * 4 + 3] = 0; pSize[i] = 0; continue; }
      pL[i * 4] -= dt; const k = Math.max(0, pL[i * 4] / pL[i * 4 + 1]);
      pV[i * 4 + 1] -= pG[i] * dt; pPos[i * 3] += pV[i * 4] * dt; pPos[i * 3 + 1] += pV[i * 4 + 1] * dt; pPos[i * 3 + 2] += pV[i * 4 + 2] * dt;
      if (pPos[i * 3 + 1] < 0.0004 && pG[i] > 0) { pPos[i * 3 + 1] = 0.0004; pV[i * 4 + 1] = 0; pV[i * 4] *= 0.8; pV[i * 4 + 2] *= 0.8; }
      pCol[i * 4 + 3] = pL[i * 4 + 3] * Math.min(1, k * 2.2); pSize[i] = pL[i * 4 + 2] * (1.4 - 0.6 * k);
    }
    pGeo.attributes.position.needsUpdate = pGeo.attributes.aSize.needsUpdate = pGeo.attributes.aCol.needsUpdate = true;
  }

  /* ----- sillages : ruban d'écume derrière un bateau ----- */
  const sillUniforms = { uNoise: { value: noise }, uT: U.uT, uTint: { value: new THREE.Color(0.95, 0.98, 1) } };
  R.sillage = function (largeur) {
    const NS = 70, pos = new Float32Array(NS * 2 * 3), uv = new Float32Array(NS * 2 * 2), al = new Float32Array(NS * 2), idx = [];
    for (let i = 0; i < NS - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aA', new THREE.BufferAttribute(al, 1).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: SILL_VERT, fragmentShader: SILL_FRAG, uniforms: sillUniforms, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 2; scene.add(m);
    const pts = []; let acc = 0;
    return {
      mesh: m, maj(x, z, vitesse, cap, dt, larg, visible) {                        // vitesse en km/s ; larg = largeur du ruban en km
        m.visible = visible !== false;
        const sp = Math.max(0.02, larg * 1.2);                                      // distance entre deux points : proportionnelle à la largeur
        if (!pts.length || Math.hypot(x - pts[0].x, z - pts[0].z) > sp) { pts.unshift({ x, z, age: 0, cap }); if (pts.length > NS) pts.pop(); }
        else { pts[0].x = x; pts[0].z = z; pts[0].cap = cap; }
        for (const q of pts) q.age += dt;
        for (let i = 0; i < NS; i++) {
          const q = pts[Math.min(i, pts.length - 1)], tail = i < pts.length ? 1 : 0, age = q.age, w = larg * (0.35 + Math.min(age, 14) * 0.2);
          const px = -Math.sin(q.cap), pz = Math.cos(q.cap) * 1;                    // perpendiculaire au cap (x est, z sud) : (-sin, cos)
          pos[(i * 2) * 3] = q.x + px * w; pos[(i * 2) * 3 + 1] = 0.0007; pos[(i * 2) * 3 + 2] = q.z + pz * w;
          pos[(i * 2 + 1) * 3] = q.x - px * w; pos[(i * 2 + 1) * 3 + 1] = 0.0007; pos[(i * 2 + 1) * 3 + 2] = q.z - pz * w;
          uv[(i * 2) * 2] = i; uv[(i * 2) * 2 + 1] = 1; uv[(i * 2 + 1) * 2] = i; uv[(i * 2 + 1) * 2 + 1] = 0;
          const a = tail * Math.max(0, 1 - age / 16) * Math.min(1, vitesse * 6 + (i === 0 ? 0 : 0.2)) * (i < 2 ? i * 0.5 : 1);
          al[i * 2] = a; al[i * 2 + 1] = a;
        }
        g.attributes.position.needsUpdate = true; g.attributes.aA.needsUpdate = true; g.attributes.aUv.needsUpdate = true;
      }, liberer() { scene.remove(m); g.dispose(); }
    };
  };

  /* ----- lumière du jour : le soleil de décembre passe presque au zénith à La Réunion ----- */
  R.ciel = function (heure, nuages, orage) {
    const t = ((heure % 24) + 24) % 24, jour = t >= 5.7 && t <= 18.3, k = jour ? Math.sin((t - 5.7) / 12.6 * Math.PI) : 0;
    const alt = jour ? Math.max(0.03, Math.asin(Math.min(1, 0.04 + k * 0.96))) : 0.0, az = (100 + (t - 5.7) / 12.6 * 160) * Math.PI / 180;
    if (jour) U.uSun.value.set(Math.cos(alt) * Math.sin(az), Math.sin(alt), -Math.cos(alt) * Math.cos(az)).normalize();
    else { const lt = (t < 5.7 ? t + 24 : t) - 18.3; const la = 0.25 + 0.9 * Math.sin(Math.min(1, lt / 11.4) * Math.PI), laz = (80 + lt / 11.4 * 200) * Math.PI / 180; U.uSun.value.set(Math.cos(la) * Math.sin(laz), Math.sin(la), -Math.cos(la) * Math.cos(laz)).normalize(); }
    const bas = Math.max(0, Math.min(1, alt / 0.55)), co = (1 - (orage || 0) * 0.65) * (1 - (nuages || 0) * 0.25);
    if (jour) { const ints = 0.55 + 0.7 * bas; U.uSunCol.value.setRGB(1.0 * co * ints, (0.5 + 0.47 * bas) * co * ints, (0.24 + 0.68 * bas) * co * ints); }
    else U.uSunCol.value.setRGB(0.05, 0.08, 0.16);
    const dayK = jour ? Math.min(1, k * 2.2) : 0;
    U.uSkyZ.value.setRGB(0.04 + 0.12 * dayK + 0.02, 0.09 + 0.38 * dayK, 0.2 + 0.7 * dayK).multiplyScalar(co); U.uSkyH.value.setRGB(0.08 + 0.62 * dayK + 0.08 * (1 - bas) * dayK, 0.12 + 0.7 * dayK, 0.2 + 0.72 * dayK).multiplyScalar(co);
    U.uAmb.value.setRGB(0.045 + 0.2 * dayK, 0.06 + 0.26 * dayK, 0.11 + 0.36 * dayK).multiplyScalar(co + 0.1);
    U.uNuit.value = 1 - dayK; R.soleilHaut = alt;
    renderer.setClearColor(U.uSkyH.value);
  };

  /* ----- à chaque image : l'eau suit la caméra, l'atlas se remplit, les uniformes avancent ----- */
  R.cameraSur = function (x, z, largeurVue, tilt, dec) {       // x, z : point regardé ; largeurVue : km visibles en travers ; tilt : inclinaison (rad) ; dec : décalage en km vers le nord
    const hfov = 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), H = largeurVue / (2 * Math.tan(hfov / 2));
    camera.position.set(x, H * Math.cos(tilt), z + H * Math.sin(tilt) + (dec || 0)); camera.lookAt(x, 0, z + (dec || 0) * 0.5);
    camera.updateMatrixWorld(); R.vue.largeur = largeurVue; R.vue.H = H; U.uCam.value.copy(camera.position); U.uCamY.value = H; eau.position.set(x, 0, z);
  };
  R.maj = function (dt, o2) {
    R.temps += dt; U.uT.value = R.temps; o2 = o2 || {};
    if (o2.meteo) { const m = o2.meteo; U.uRough.value = m.rough; U.uWind.value = m.wind; U.uRain.value = m.rain; U.uCloud.value = m.cloud; }
    U.uExag.value = o2.exag || 3.2; majParticules(dt);
  };
  R.taille = function (w, h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  R.rendre = function () { renderer.render(scene, camera); };
  R.qualiteRegler = function (q) { R.qualite = q; U.uQ.value = q; };
  R.projeter = function (x, y, z, sortie) { const v = new THREE.Vector3(x, y, z).project(camera); sortie = sortie || {}; sortie.x = (v.x * 0.5 + 0.5) * renderer.domElement.clientWidth; sortie.y = (-v.y * 0.5 + 0.5) * renderer.domElement.clientHeight; sortie.vu = v.z < 1 && v.z > -1; return sortie; };
  return R;
}
