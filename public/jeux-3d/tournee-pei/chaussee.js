/* La chaussée abîmée de la tournée : nids-de-poule et rustines sur le goudron, trous, ornières, tôle ondulée et pierres sur la terre.
   Le calcul vient de KwFX_ROUTIER.degats (labo Voirie péi). Ici : une image qui défile avec le car (hauteur, niveau de l'eau, fissures, rustines),
   lue par le dessin et par les roues. Ce qu'on voit est ce sur quoi on roule. */
const borne = (x, a, b) => x < a ? a : x > b ? b : x, lisse = (a, b, x) => { x = borne((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export function creerChaussee({ THREE, LARGE, FEN, qualite, etat }) {
  const R = window.KwFX_ROUTIER, LV = [4096, 4096, 8192][qualite], LD = [96, 128, 256][qualite], DS = FEN / LV, D = R.degats({ graine: 974, etat }), NIV = R.degats.niveau, CREUX = R.degats.CREUX;
  const F = new Float32Array(LV * LD * 4), H = new Uint16Array(LV * LD * 4), demi = THREE.DataUtils.toHalfFloat, L = new Float32Array(LD * 4);
  for (let i = 1; i < F.length; i += 4) { F[i] = 1; H[i] = demi(1); }
  const tex = new THREE.DataTexture(H, LD, LV, THREE.RGBAFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.wrapT = THREE.RepeatWrapping; tex.needsUpdate = true;
  const U = { uTrou: { value: tex }, uFen: { value: new THREE.Vector2(0, 0) }, uEau: { value: .6 }, uGoutte: { value: 0 }, uOnde: { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, -99)) } };
  let entiere = true; tex.onUpdate = () => { entiere = false; }; /* tant que l'image entière n'est pas partie à la carte graphique, on n'envoie pas de rangs isolés */
  let a = 0, b = 0, nO = 0; /* rangs déjà faits : de a à b */
  function rang(n) { D.ligne(n * DS, L, LD, LARGE); const k = ((n % LV) + LV) % LV * LD * 4; for (let i = 0; i < L.length; i++) { F[k + i] = L[i]; H[k + i] = demi(L[i]); } return k; }
  return {
    U, D,
    /* la fenêtre suit le car ; tout : on finit tout de suite, sinon quelques millisecondes par image */
    maj(s, tout) {
      const de = Math.floor((s - 34) / DS), vers = Math.floor((s + 150) / DS);
      if (b <= a || de < a - 40 / DS || s / DS > b) { a = b = de; }
      a = Math.max(a, vers - LV + 2, de - Math.floor(10 / DS)); if (b >= vers) return; const t0 = performance.now(), n0 = b;
      while (b < vers && (tout || (b & 15) || performance.now() - t0 < 3)) { const k = rang(b++); if (!entiere && tex.updateRanges.length < 400) tex.addUpdateRange(k, LD * 4); else entiere = true; }
      if (entiere) tex.clearUpdateRanges(); tex.needsUpdate = true; U.uFen.value.set(a * DS, b * DS);
    },
    /* au point (s le long, d en travers) : hauteur, et profondeur d'eau ; zéro hors de la fenêtre */
    lire(s, d, o) {
      o.h = 0; o.eau = 0; const y = s / DS, x = (d / LARGE + .5) * LD - .5; if (y < a || y > b - 2 || x < 0 || x >= LD - 1) return o;
      const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, A = (((j % LV) + LV) % LV * LD + i) * 4, B = (((j + 1) % LV + LV) % LV * LD + i) * 4, m = k => (F[A + k] * (1 - f) + F[A + 4 + k] * f) * (1 - g) + (F[B + k] * (1 - f) + F[B + 4 + k] * f) * g;
      o.h = m(0); o.eau = Math.max(0, -o.h - NIV(m(1), U.uEau.value)); return o;
    },
    /* un pneu de rayon r ne descend pas au fond d'un trou plus étroit que lui : la hauteur où il se pose */
    pneu(s, d, r, o) { let h = -9; for (let k = -2; k <= 2; k++) { const e = k * r * .32, v = this.lire(s + e, d, o).h + Math.sqrt(r * r - e * e) - r; if (v > h) h = v; } return h; },
    /* la pluie remplit en une vingtaine de secondes ; ensuite l'eau s'en va lentement (rythme du labo, pas une mesure) */
    eau(dt, pluie) { const e = U.uEau; U.uGoutte.value = pluie; e.value = borne(e.value + (pluie > .04 ? pluie * dt / 16 : -dt / 200), 0, 1); return e.value; },
    onde(x, z, t) { U.uOnde.value[nO = (nO + 1) % 8].set(x, z, t); },
    etat: () => ({ eau: +U.uEau.value.toFixed(2), de: Math.round(a * DS), a: Math.round(b * DS), bloc: D.objets(a * DS, b * DS).reduce((n, q) => (n[q.type] = (n[q.type] || 0) + 1, n), {}) })
  };
}
/* ce que chaque point du chemin a subi : usure (0 à 1), calme (0 : rien ici), pente, courbe, traces de roues. Rangé une fois pour toutes. */
export function usures({ TR, PASR, N, LONG, ZONES, zoneDe, voieDe, faceDe, carrefours, passages, gues, tronc }) {
  const USE = { cote: .7, village: .6, volcan: 1, ravine: 1, hauts: 1, jardins: .85, denis: .45, barachois: .35, saintpierre: .5, saintpaul: .5, hellbourg: .6, cilaos: .6, saintleu: .5, plaine: .7, sainteanne: .6, sainterose: .6, bourgrose: .6, saintbenoit: .5, saintemarie: .5, saintesuzanne: .5, saintandre: .55 };
  const C = new Float32Array(N).fill(1), eteindre = (i, m0, m1) => { const r = Math.ceil(m1 / PASR); for (let k = -r; k <= r; k++) if (i + k >= 0 && i + k < N) C[i + k] = Math.min(C[i + k], lisse(m0, m1, Math.abs(k) * PASR)); };
  for (const c of carrefours) for (let i = 0; i < N; i++) { const q = TR[i], d = Math.hypot(q.x - c.x, q.z - c.z); if (d < 46) C[i] = Math.min(C[i], lisse(26, 46, d)); }
  for (const p of passages) eteindre(p.i, 4.5, 9); for (const g of gues) for (let i = 0; i < N; i++) { const q = TR[i], d = Math.hypot(q.x - g.x, q.z - g.z); if (d < g.demi + 9) C[i] = Math.min(C[i], lisse(g.demi + 1, g.demi + 9, d)); }
  for (let i = 0; i < N; i++) { const q = TR[i]; if (q.rac) C[i] = 0; C[i] *= 1 - lisse(0, .25, q.r || 0); }
  const use = Float32Array.from(TR, q => USE[ZONES[zoneDe(q.s)].id] || .95);
  const pt = (i, k) => { const T = tronc(i); return TR[borne(i + k, T.i0, T.i0 + T.n - 1)]; }, E = { traces: [0, 0, 0, 0] };
  return s => {
    const i = borne(Math.floor(s / PASR), 0, N - 1), q = TR[i], a = pt(i, -8), b = pt(i, 8), l = 16 * PASR, t = 1 - q.g, v = voieDe(i);
    return { usure: use[i] * (1 - lisse(0, .2, q.r || 0)), calme: C[i], terre: t, pente: (b.y - a.y) / l, courbe: Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz) / l, traces: t > .5 ? [-.83, .83] : [v - .83, v + .83, faceDe(i) - .8, faceDe(i) + .8] };
  };
}
/* le dessin : à coller dans la matière du chemin */
export const GLSL = (FEN, LARGE, CREUX) => ({
  commun: `uniform sampler2D uTrou; uniform vec2 uFen; uniform float uEau;
vec4 trou(vec2 o){ float s = o.x * ${FEN.toFixed(1)}, k = smoothstep(uFen.x, uFen.x + 3., s) * (1. - smoothstep(uFen.y - 12., uFen.y - 1., s)); vec4 t = texture2D(uTrou, vec2(o.y, o.x)); return vec4(t.r * k, mix(1., t.g, step(.5, k)), t.ba * k); }
float niveau(float r){ return r + (1. - uEau) * ${CREUX.toFixed(3)}; }
`,
  sommet: `vec4 tr = trou(aOrn); float loinT = 1. - smoothstep(42., 58., length((modelViewMatrix * vec4(transformed, 1.)).xyz)); transformed.y += max(tr.r, -niveau(tr.g)) * loinT;`,
  pixel: `uniform vec3 uCiel; uniform float uGoutte; uniform vec3 uOnde[8];
vec2 h22(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
/* le faïençage : des plaques d'enrobé d'une douzaine de centimètres, séparées par des fentes */
float faience(vec2 p){ vec2 n = floor(p), f = fract(p); float a = 8., b = 8.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + h22(n + g) * .9 - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
/* la pente de l'eau : ronds des gouttes, et ronds que laisse la roue */
vec2 rides(vec2 p, float t){ vec2 s = vec2(0.); if (uGoutte > .02) for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 5.5 : 8.3) + float(k) * 7.7, n = floor(q), h = h22(n); float u = fract(t * (1.1 + h.x * .6) + h.y * 7.), d; vec2 r = fract(q) - .5 - (h - .5) * .5; d = length(r); s += r / max(d, .02) * sin((d - u * .5) * 46.) * exp(-abs(d - u * .5) * 15.) * (1. - u) * step(h.y, .25 + uGoutte); }
  for (int i = 0; i < 8; i++) { vec2 r = p - uOnde[i].xy; float d = length(r), u = t - uOnde[i].z; if (u < 2.5 && d < 2.) s += r / max(d, .05) * sin(d * 34. - u * 15.) * exp(-d * 1.6 - u * 1.9) * 1.5; } return s; }
`
});
