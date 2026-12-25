/* KwFX Téléphérique : le téléphérique urbain de Saint-Denis de La Réunion, relevé au laser (IGN) et modelé dans Blender.
 * lire(J) est du calcul pur (testé sous Node) : câbles en chaînette, boucle, horaire, portes, où est chaque cabine à l'instant t.
 * creer({ THREE, parent, L, modele, air, U }) dessine (three.js WebGLRenderer).
 * Repère en mètres : x = est, y = altitude, z = sud. Données et sources : outils/kwfx-telepherique/. */
(function (R) {
  'use strict';
  const NOMS = ['chaudron', 'campus', 'moufia', 'bancoul', 'bdn'], TITRES = { chaudron: 'Le Chaudron', campus: 'Campus', moufia: 'Moufia', bancoul: 'Bancoul', bdn: 'Bois-de-Nèfles' };
  // publié par le constructeur et l'exploitant : 46 cabines de 10 places, une toutes les 30 secondes, 20 km/h en ligne
  const CABINES = 46, INTERVALLE = 30, VITESSE = 5.5, PINCE = 1.07, QUAI = 5.37, FREIN = 1.25, PLANCHER = 4.3;
  const lisse = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function chainette(a, ya, b, yb, c) { // câble pendu entre deux points
    const d = b - a, m = (a + b) / 2 - c * Math.asinh((yb - ya) / (2 * c * Math.sinh(d / 2 / c))), k = ya - c * Math.cosh((a - m) / c);
    return { y: t => c * Math.cosh((t - m) / c) + k, p: t => Math.sinh((t - m) / c) };
  }
  function lire(J) {
    const VO = J.voie, G = J.gares, S = J.sections;
    const point = (i, t, v) => { const s = S[i]; return [s.a[0] + s.u[0] * t - s.u[1] * v, s.a[1] + s.u[1] * t + s.u[0] * v]; };   // v > 0 : à droite quand on monte
    const pince = n => J.faite[n] - PINCE;
    // ---- les câbles de chaque tronçon
    const cables = S.map((s, i) => {
      const bas = NOMS[i], haut = NOMS[i + 1], tb = i === 0 ? G[bas].bouche[0][1] : G[bas].bouche[1][1], th = i === 3 ? G[haut].bouche[0][1] : G[haut].bouche[0][1];
      const A = [{ t: tb, y: pince(bas), gare: true }, ...s.pylones.map(p => ({ t: p.t, y: p.y, pyl: p })), { t: th, y: pince(haut), gare: true }], n = A.length;
      const E = A.map(a => a.y); let C;
      const demi = A.map((a, k) => { if (a.gare) return 1.4; const l = a.pyl.galets || 4.8, u = Math.max(2, Math.min(12, Math.round(l / 1.2))), v = Math.min(a.t - A[k - 1].t, A[k + 1].t - a.t); return Math.min(u * .6, A[k - 1].gare || A[k + 1].gare ? 9 : v / 2 - .01, a.pyl.comp ? Math.floor(Math.min(...[k - 1, k + 1].map(q => Math.abs(A[q].t - a.t))) / 1.2) * .6 : 9); });
      for (let tour = 0; tour < 4; tour++) { // le câble passe au point mesuré, arrondi par les galets
        C = []; for (let k = 0; k < n - 1; k++) C.push(chainette(A[k].t, E[k], A[k + 1].t, E[k + 1], J.c));
        for (let k = 1; k < n - 1; k++) E[k] = A[k].y + demi[k] * (C[k - 1].p(A[k].t) - C[k].p(A[k].t)) / 4;
      }
      const brut = t => { let k = 0; while (k < n - 2 && t > A[k + 1].t) k++; return [C[k].y(t), C[k].p(t)]; };
      const N = A.map((a, k) => { const h = demi[k], t0 = a.gare ? (k ? a.t - 2 * h : a.t) : a.t - h, t1 = a.gare ? (k ? a.t : a.t + 2 * h) : a.t + h; let p = brut(t0), q = brut(t1); if (a.gare) { if (k) q = [a.y, 0]; else p = [a.y, 0]; } return { t0, t1, p, q }; });
      const haute = t => { for (const m of N) if (t >= m.t0 && t <= m.t1) { const d = m.t1 - m.t0, x = (t - m.t0) / d, x2 = x * x, x3 = x2 * x;
        return [(2 * x3 - 3 * x2 + 1) * m.p[0] + (x3 - 2 * x2 + x) * d * m.p[1] + (3 * x2 - 2 * x3) * m.q[0] + (x3 - x2) * d * m.q[1], ((6 * x2 - 6 * x) * (m.p[0] - m.q[0])) / d + (3 * x2 - 4 * x + 1) * m.p[1] + (3 * x2 - 2 * x) * m.q[1]]; } return brut(t); };
      // câble de communication, au-dessus
      const K = [{ t: tb - 1.5, y: J.faite[bas] + .35 }, ...s.pylones.filter(p => !(p.comp && s.pylones.some(q => q.comp && q !== p && q.t > p.t && q.t - p.t < 12))).map(p => ({ t: p.t, y: p.y + (p.comp ? 3.38 : J.com) })), { t: th + 1.5, y: J.faite[haut] + .35 }];
      const comm = t => { let k = 0; while (k < K.length - 2 && t > K[k + 1].t) k++; return chainette(K[k].t, K[k].y, K[k + 1].t, K[k + 1].y, 2000).y(t); };
      return { i, tb, th, haute, comm, commun: [K[0].t, K[K.length - 1].t], appuis: A.filter(a => a.pyl).map((a, k) => ({ i, k, ...a.pyl, demi: demi[k + 1] })) };
    });
    // ---- la boucle : montée à droite, demi-tour, descente, demi-tour
    const X = [], Y = [], Z = [], ZN = [], passages = [];
    const met = (x, y, z, q) => { const k = X.length - 1; if (k >= 0 && Math.hypot(x - X[k], y - Y[k], z - Z[k]) < .02) return; X.push(x); Y.push(y); Z.push(z); ZN.push(q); };
    const voieGare = (n, cote, q) => { const a = G[n].axe, L = cote > 0 ? a : a.slice().reverse(); for (const [x, z, u, w] of L) met(x - w * VO * cote, pince(n), z + u * VO * cote, q); };
    const tour = (n, q) => { const a = G[n].axe, p = n === 'bdn' ? a[a.length - 1] : a[0], s = n === 'bdn' ? 1 : -1, u = [p[2] * s, p[3] * s], r = [-u[1], u[0]]; // u : vers le bout de la ligne ; r : à droite
      for (let k = 1; k < 24; k++) { const f = Math.PI * k / 24; met(p[0] + (r[0] * Math.cos(f) + u[0] * Math.sin(f)) * VO, pince(n), p[1] + (r[1] * Math.cos(f) + u[1] * Math.sin(f)) * VO, q); } };
    const enligne = (c, cote) => { const l = c.th - c.tb, m = Math.ceil(l / 1.5); for (let k = 1; k < m; k++) { const t = cote > 0 ? c.tb + l * k / m : c.th - l * k / m, p = point(c.i, t, VO * cote); met(p[0], c.haute(t)[0], p[1], -1); } };
    let q = 0; const passe = (n, f) => { const d = X.length; f(q); passages.push({ gare: n, i0: d, i1: X.length - 1 }); q++; };
    // on part au milieu du demi-tour du Chaudron : la boucle se referme dedans
    passe('chaudron', k => { voieGare('chaudron', -1, k); tour('chaudron', k); voieGare('chaudron', 1, k); });
    for (let i = 0; i < 4; i++) { enligne(cables[i], 1); const n = NOMS[i + 1]; if (i < 3) passe(n, k => voieGare(n, 1, k)); else passe(n, k => { voieGare(n, 1, k); tour(n, k); voieGare(n, -1, k); }); }
    for (let i = 3; i >= 0; i--) { enligne(cables[i], -1); if (i > 0) { const n = NOMS[i]; passe(n, k => voieGare(n, -1, k)); } }
    const n = X.length, s = new Float64Array(n + 1); for (let k = 1; k <= n; k++) { const a = k - 1, b = k % n; s[k] = s[a] + Math.hypot(X[b] - X[a], Y[b] - Y[a], Z[b] - Z[a]); }
    const LONG = s[n]; for (const p of passages) { p.s0 = s[p.i0]; p.s1 = s[p.i1]; }
    // ---- l'horaire : la vitesse d'approche en gare se règle pour qu'une cabine parte toutes les 30 secondes
    const TOTAL = CABINES * INTERVALLE;
    const duree = (l, vq) => { const d = Math.min(l / 2, (VITESSE * VITESSE - vq * vq) / 2 / FREIN), v1 = Math.sqrt(VITESSE * VITESSE - 2 * FREIN * d); return { d, tf: (VITESSE - v1) / FREIN, v1, tq: (l - 2 * d) / v1 }; };
    const boucle = vq => { let t = 0, a = 0; for (const p of passages) { t += (p.s0 - a) / VITESSE; const q = duree(p.s1 - p.s0, vq); t += q.tf * 2 + q.tq; a = p.s1; } return t + (LONG - a) / VITESSE; };
    let lo = .05, hi = 3; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (boucle(m) > TOTAL) lo = m; else hi = m; }
    const VQ = (lo + hi) / 2; let t = 0, a = 0;
    for (const p of passages) { p.t0 = t + (p.s0 - a) / VITESSE; const q = duree(p.s1 - p.s0, VQ); Object.assign(p, q, { ta: p.t0 + q.tf, tb: p.t0 + q.tf + q.tq, t1: p.t0 + 2 * q.tf + q.tq }); t = p.t1; a = p.s1; }
    /* où en est une cabine partie à 0, à l'instant T de sa boucle : abscisse, vitesse, ouverture des portes, gare, élan */
    function marche(T) {
      T = ((T % TOTAL) + TOTAL) % TOTAL; let d = null;
      for (const p of passages) { if (T < p.t0) break; d = p; }
      if (!d) return { s: T * VITESSE, v: VITESSE, porte: 0, gare: null, a: 0 };
      if (T >= d.t1) return { s: Math.min(LONG, d.s1 + (T - d.t1) * VITESSE), v: VITESSE, porte: 0, gare: null, a: 0, apres: T - d.t1 };
      const porte = Math.min(lisse(d.ta - .6, d.ta + 1.7, T), 1 - lisse(d.tb - 3.2, d.tb - .9, T));
      if (T < d.ta) { const x = T - d.t0; return { s: d.s0 + VITESSE * x - FREIN * x * x / 2, v: VITESSE - FREIN * x, porte, gare: d.gare, passage: d, a: -FREIN }; }
      if (T < d.tb) return { s: d.s0 + d.d + d.v1 * (T - d.ta), v: d.v1, porte, gare: d.gare, passage: d, a: 0, quai: true, reste: d.tb - T };
      const x = T - d.tb; return { s: d.s1 - d.d + d.v1 * x + FREIN * x * x / 2, v: d.v1 + FREIN * x, porte, gare: d.gare, passage: d, a: FREIN };
    }
    function en(w) { // point de la boucle à l'abscisse w
      w = ((w % LONG) + LONG) % LONG; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (s[m] > w) b = m; else a = m; }
      const f = (w - s[a]) / (s[a + 1] - s[a] || 1), c = (a + 1) % n; return { x: X[a] + (X[c] - X[a]) * f, y: Y[a] + (Y[c] - Y[a]) * f, z: Z[a] + (Z[c] - Z[a]) * f, k: a };
    }
    const cab = {};
    function cabine(i, T, o) { // la cabine i à l'instant T (s)
      o = o || cab; const m = marche(T + i * INTERVALLE), p = en(m.s), a = en(m.s - .55), b = en(m.s + .55);
      o.i = i; o.x = p.x; o.y = p.y; o.z = p.z; o.cap = Math.atan2(b.x - a.x, b.z - a.z); o.pente = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)); o.s = m.s; o.v = m.v; o.porte = m.porte; o.gare = m.gare; o.passage = m.passage || null; o.quai = !!m.quai; o.reste = m.reste || 0; o.elan = m.a;
      // la cabine se balance un peu dans le sens de la marche : freinage, départ, passage sur les galets
      const w = 1.35, ph = (T + i * 7.3) * w; o.tangue = -m.a * .018 * (m.gare ? 1 : 0) + (m.gare ? .004 : .012) * Math.sin(ph) + (m.apres != null && m.apres < 14 ? .05 * Math.exp(-m.apres / 4.5) * Math.sin(m.apres * w * 1.6) : 0); o.roule = m.gare ? 0 : .010 * Math.sin(T * .83 + i * 2.1); return o;
    }
    // d'une gare à l'autre : quelle est la prochaine, dans combien de temps
    function prochaine(i, T) { const w = (((T + i * INTERVALLE) % TOTAL) + TOTAL) % TOTAL; for (const p of passages) if (p.ta > w) return { gare: p.gare, dans: p.ta - w }; return { gare: passages[0].gare, dans: TOTAL - w + passages[0].ta }; }
    const pylones = cables.flatMap(c => c.appuis);
    // hauteur libre sous une cabine, mesurée depuis le sol donné
    const planche = p => p.y - PLANCHER;
    return { J, S, G, cables, passages, pylones, X, Y, Z, s, zone: ZN, long: LONG, total: TOTAL, approche: VQ, point, pince, marche, en, cabine, prochaine, planche, quai: n => J.faite[n] - QUAI };
  }

  // =========================================================== rendu
  const BRUIT = `float kwH(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float kwB(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kwH(i),kwH(i+vec3(1,0,0)),f.x),mix(kwH(i+vec3(0,1,0)),kwH(i+vec3(1,1,0)),f.x),f.y),mix(mix(kwH(i+vec3(0,0,1)),kwH(i+vec3(1,0,1)),f.x),mix(kwH(i+vec3(0,1,1)),kwH(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
  /* l'air du labo : même forme que ville.outils.air du jeu Papang (matériau, clé, morceaux de vertex et de fragment) */
  function airSimple(U) {
    return (m, cle, vs, fs) => { vs = vs || {}; fs = fs || {}; m.onBeforeCompile = s => { Object.assign(s.uniforms, U, m.userData.u || {});
      s.vertexShader = 'varying vec3 vPw;\n' + (vs.tete || '') + s.vertexShader.replace('#include <project_vertex>', 'vec4 kwP=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nkwP=instanceMatrix*kwP;\n#endif\nvPw=(modelMatrix*kwP).xyz;\n' + (vs.corps || '') + '\n#include <project_vertex>');
      s.fragmentShader = 'varying vec3 vPw;uniform float uNuit,uT;uniform vec3 kLum,kAmb,kHor;uniform float kAir;\n' + (fs.tete || '') + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (fs.couleur || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (fs.emis || '')).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n{float f=1.-exp(-kAir*max(0.,distance(cameraPosition,vPw)-200.));gl_FragColor.rgb=mix(gl_FragColor.rgb,kHor,f);}\n' + (fs.fin || '')); };
      m.customProgramCacheKey = () => 'kwtph-' + cle; return m; };
  }
  function creer(o) {
    const T = o.THREE, L = o.L, J = L.J, qualite = o.qualite == null ? 1 : o.qualite, U = o.U, air = o.air || airSimple(U), k = o.echelle || 1;   // k : unités de scène par mètre
    const racine = new T.Group(); (o.parent).add(racine);
    const geo = {}; o.modele.updateMatrixWorld(true); o.modele.traverse(m => { if (m.isMesh) geo[m.name] = m.geometry; });
    const P0 = (qualite > 1 ? 1.3 : qualite ? 1 : .62), PRES = { gare: 230 * P0, pyl: 190 * P0, cab: 120 * P0 };
    // ---- matières : couleur dans les sommets, matière dans uv.x, lampes dans uv.y
    const VS = { tete: 'varying vec2 vMt;varying vec3 vLc;\n', corps: 'vMt=uv;vLc=transformed;' };
    const FS = { tete: 'varying vec2 vMt;varying vec3 vLc;uniform vec3 kZen;\n' + BRUIT, couleur: `
      float kwm=floor(vMt.x*16.);vec3 kwp=vLc;float kwd=length(fwidth(kwp));
      if(kwm<6.5){float f1=1.-smoothstep(.02,.35,kwd),f2=1.-smoothstep(.004,.07,kwd),a=kwB(kwp*2.3),b=kwB(kwp*13.),c=kwB(kwp*71.);
        if(kwm<.5)diffuseColor.rgb*=1.+f1*((a-.5)*.16+(b-.5)*.14)+f2*(c-.5)*.10;                          // zinc : fleurs larges et ternes
        else if(kwm<1.5)diffuseColor.rgb*=1.+f1*(a-.5)*.07;
        else if(kwm<2.5){float e=kwB(vec3(kwp.x*3.1,kwp.y*.35,kwp.z*3.1));diffuseColor.rgb*=1.+f1*((a-.5)*.14+(e-.5)*.12)+f2*((b-.5)*.08+(c-.5)*.12);} // béton : coulures
        else if(kwm<3.5){float e=kwB(vec3(kwp.x*21.,kwp.y*1.6,kwp.z*21.));diffuseColor.rgb*=1.+f1*((e-.5)*.42+(a-.5)*.25);}
        else if(kwm<4.5){vec2 g=abs(fract(kwp.xz*vec2(28.,28.))-.5);float q=smoothstep(.30,.42,max(g.x,g.y));diffuseColor.rgb*=mix(.62,mix(.22,1.05,q),f2);}   // caillebotis
        else if(kwm<5.5)diffuseColor.rgb*=1.+f1*((a-.5)*.20+(b-.5)*.10)+f2*(c-.5)*.14;
      }
      diffuseColor.rgb*=mix(1.,.58,vMt.y)*${(o.clarte || 1).toFixed(3)};`, emis: `
      if(kwm>7.5&&kwm<8.5)totalEmissiveRadiance+=vec3(1.,.90,.72)*(.10+1.9*uNuit);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.64)*(vMt.y*uNuit*1.05);` };
    const mat = air(brillant(new T.MeshPhongMaterial({ vertexColors: true, specular: 0x8a8f94, shininess: 34 })), 'tph', VS, FS);
    const matInst = air(brillant(new T.MeshPhongMaterial({ vertexColors: true, specular: 0x8a8f94, shininess: 40 })), 'tphi', VS, FS);
    // vitres : elles renvoient le ciel ; dedans, on voit à travers
    const vitre = (cle, dedans) => air(new T.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 1, depthWrite: false, side: dedans ? T.DoubleSide : T.FrontSide, specular: 0xffffff, shininess: 120 }), cle, { tete: 'varying vec2 vMt;varying vec3 vNw;\n', corps: 'vMt=uv;vNw=normal;\n#ifdef USE_INSTANCING\nvNw=mat3(instanceMatrix)*vNw;\n#endif\nvNw=normalize(mat3(modelMatrix)*vNw);' },
      { tete: 'varying vec2 vMt;varying vec3 vNw;uniform vec3 kZen;\n', couleur: `vec3 kwV=normalize(vPw-cameraPosition),kwN=normalize(vNw);float kwC=abs(dot(kwV,kwN)),kwF=.04+.96*pow(1.-kwC,5.);vec3 kwR=reflect(kwV,kwN);vec3 kwCiel=mix(kHor,kZen,smoothstep(-.05,.7,kwR.y))*(kwR.y<-.05?.45:1.);diffuseColor.rgb*=.55;diffuseColor.a=${dedans ? '.07' : '.60'}+.4*kwF;`, emis: `totalEmissiveRadiance+=kwCiel*(${dedans ? '.05' : '.17'}+.8*kwF)+vec3(1.,.84,.6)*uNuit*${dedans ? '.0' : '.16'};` });
    const mVer = vitre('tphv', false), mVin = vitre('tphvi', false), mDed = vitre('tphvd', true);
    function brillant(m) { const a = m.onBeforeCompile; return m; }
    // la brillance est rangée dans l'alpha des sommets ; elle remplace la carte de brillance
    for (const m of [mat, matInst]) { const avant = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { avant(s, r); s.fragmentShader = s.fragmentShader.replace('#include <specularmap_fragment>', 'float specularStrength=vColor.a;'); }; }
    const maille = (g, m) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; q.matrixAutoUpdate = false; return q; };
    // ombre portée d'une gare : les toits et les murs de la version de loin, invisibles à l'image. Le sol et les poteaux ne se font plus d'ombre à eux-mêmes.
    const mOmbre = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    function portee(g) { const p = g.attributes.position, x = g.index, I = []; g.computeBoundingBox(); for (let i = 0; i < x.count; i += 3) { const a = x.getX(i), b = x.getX(i + 1), c = x.getX(i + 2); if (Math.max(p.getY(a), p.getY(b), p.getY(c)) > .6) I.push(a, b, c); }
      const G = new T.BufferGeometry(); G.setAttribute('position', p); G.setIndex(I); G.boundingSphere = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere); const m = new T.Mesh(G, mOmbre); m.castShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -1; return m; }
    // ---- gares
    const gares = NOMS.map(n => { const G = J.gares[n], g = new T.Group(), y = L.quai(n); g.position.set(G.o[0], y, G.o[1]); const a = maille(geo['gare_' + n], mat), b = maille(geo['gare_' + n + '_loin'], mat); g.add(a, b); if (geo['gare_' + n + '_verre']) { const v = maille(geo['gare_' + n + '_verre'], mVer); v.castShadow = false; a.add(v); } a.castShadow = b.castShadow = false; g.add(portee(geo['gare_' + n + '_loin'])); racine.add(g); return { n, g, a, b, x: G.o[0], y, z: G.o[1] }; });
    // ---- pylônes : assemblés à partir des pièces, selon les mesures de chaque appui
    function assembler(L_) { // [géométrie, matrice, teinte]
      let nv = 0, ni = 0; for (const [g] of L_) { nv += g.attributes.position.count; ni += g.index.count; }
      const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint16Array(nv * 4), M = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = new T.Vector3(), nm = new T.Matrix3(); let a = 0, b = 0;
      for (const [g, m] of L_) { const p = g.attributes.position, q = g.attributes.normal, c = g.attributes.color, u = g.attributes.uv; nm.getNormalMatrix(m);
        for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j).applyMatrix4(m); P.set([v.x, v.y, v.z], (a + j) * 3); v.fromBufferAttribute(q, j).applyMatrix3(nm).normalize(); N.set([v.x * 127, v.y * 127, v.z * 127], (a + j) * 4);
          C.set([c.getX(j) * 65535, c.getY(j) * 65535, c.getZ(j) * 65535, c.getW(j) * 65535], (a + j) * 4); M.set([u.getX(j) * 255 + .5, u.getY(j) * 255 + .5], (a + j) * 4); }
        for (let j = 0; j < g.index.count; j++) I[b + j] = g.index.getX(j) + a; a += p.count; b += g.index.count; }
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); const ib = (t, s, n_) => new T.InterleavedBufferAttribute(new T.InterleavedBuffer(t, 4), n_, 0, true);
      G.setAttribute('normal', ib(N, 4, 3)); G.setAttribute('color', new T.BufferAttribute(C, 4, true)); G.setAttribute('uv', ib(M, 4, 2)); G.setIndex(new T.BufferAttribute(I, 1)); G.computeBoundingSphere(); return G;
    }
    const m4 = (x, y, z, sx, sy, sz, ry, rx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, 0, 'YXZ')), new T.Vector3(sx, sy, sz));
    /* repère d'une pièce : X à droite de la montée, Y en haut, -Z vers l'amont (glTF) */
    function pylone(p, loin) {
      const s = J.sections[p.i], cap = Math.atan2(-s.u[0], -s.u[1]), c = L.cables[p.i], q = L.point(p.i, p.t, 0), h = p.y - p.sol, L_ = [], base = new T.Matrix4().makeRotationY(cap).setPosition(q[0], 0, q[1]);
      const met = (n, m) => { if (geo[n]) L_.push([geo[n], base.clone().multiply(m)]); };
      const grand = h > 17, r1 = p.comp ? .62 : grand ? .90 : .80, r2 = p.comp ? .50 : grand ? .60 : .56, soc = p.comp ? .5 : 1 + ((p.t * 7.31) % 1) * 1.3, y0 = p.sol + soc, y1 = p.y - (p.comp ? .1 : .70), yc = y0 + (y1 - y0) * (p.comp ? .28 : .34);
      const cot = p.comp ? 2.0 : 2.7; met('p_socle', m4(0, p.sol + soc, 0, cot, soc + 1.8, cot));
      met('p_mat', m4(0, y0, 0, r1, yc - y0, r1)); // tronc, cône, tube
      if (!loin) { const co = new T.CylinderGeometry(r2, r1, 1.3, 20, 1, true), n = co.attributes.position.count, r = geo.p_mat.attributes, cc = new Float32Array(n * 4), uu = new Float32Array(n * 2); for (let j = 0; j < n; j++) { cc.set([r.color.getX(0), r.color.getY(0), r.color.getZ(0), r.color.getW(0)], j * 4); uu.set([r.uv.getX(0), 0], j * 2); } co.setAttribute('color', new T.BufferAttribute(cc, 4)); co.setAttribute('uv', new T.BufferAttribute(uu, 2)); L_.push([co, base.clone().multiply(m4(0, yc + .65, 0, 1, 1, 1))]); }
      met('p_mat', m4(0, loin ? yc : yc + 1.3, 0, r2, y1 - yc - (loin ? 0 : 1.3), r2));
      if (!loin) {
        met('p_bride', m4(0, y0 + .08, 0, r1, 1, r1)); met('p_bride', m4(0, yc, 0, r1, 1, r1)); met('p_bride', m4(0, y1 - .25, 0, r2, 1, r2));
        for (let y = yc + 1.3 + 6; y < y1 - 3; y += 7.5) met('p_bride', m4(0, y, 0, r2, 1, r2));
        const bas = p.sol + soc + 1.9; for (let y = bas; y < y1 - .9; y += 1) { const r = y < yc ? r1 : y < yc + 1.3 ? r1 + (r2 - r1) * (y - yc) / 1.3 : r2; met('p_echelle', m4(0, y, -r, 1, Math.min(1, y1 - .4 - y), 1)); }
        if (h > 9) met('p_palier', m4(0, yc + 1.4, -r2 + .12, 1, 1, 1));
      }
      met(loin ? (p.comp ? 'l_tete_c' : 'l_tete') : p.comp ? 'p_tete_c' : 'p_tete', m4(0, p.y, 0, 1, 1, 1));
      const nu = Math.max(1, Math.round(p.demi / .6)), pas = 2 * p.demi / nu;
      for (const cote of [1, -1]) for (let j = 0; j < nu; j++) { const d = -p.demi + (j + .5) * pas, [y, pe] = c.haute(p.t + d), m = m4(J.voie * cote, y, -d, 1, 1, 1, 0, Math.atan(pe)); met(loin ? (p.comp ? 'l_galets_c' : 'l_galets') : p.comp ? 'p_galets_c' : 'p_galets', m); if (!loin && !p.comp) met(cote > 0 ? 'p_pass_d' : 'p_pass_g', m); }
      return assembler(L_);
    }
    // vue de très loin : toute la ligne en un seul maillage, sans les galets
    const nette = new T.Group(), silhouette = maille(assembler([...gares.map(g => [geo['gare_' + g.n + '_loin'], new T.Matrix4().makeTranslation(g.x, g.y, g.z)]), ...L.pylones.flatMap(p => { const s = J.sections[p.i], q = L.point(p.i, p.t, 0), b = new T.Matrix4().makeRotationY(Math.atan2(-s.u[0], -s.u[1])).setPosition(q[0], 0, q[1]), r = p.y - p.sol > 17 ? .75 : .62; return [[geo.p_mat, b.clone().multiply(m4(0, p.sol - .5, 0, r, p.y - p.sol, r))], [geo[p.comp ? 'l_tete_c' : 'l_tete'], b.clone().multiply(m4(0, p.y, 0, 1, 1, 1))]]; })]), mat);
    racine.add(nette, silhouette); silhouette.visible = false; for (const g of gares) nette.add(g.g);
    const pyl = L.pylones.map(p => { const q = L.point(p.i, p.t, 0), l = maille(pylone(p, true), mat); nette.add(l); return { p, x: q[0], y: (p.y + p.sol) / 2, z: q[1], loin: l, pres: null }; });
    // ---- câbles : rubans tournés vers l'œil, jamais plus fins qu'un pixel
    { const P = [], D = [], C = [], I = []; const fil = (f, t0, t1, r, pas) => { const n = Math.max(2, Math.ceil((t1 - t0) / pas)); let a = null; for (let j = 0; j <= n; j++) { const t = t0 + (t1 - t0) * j / n, p = f(t), q = f(Math.min(t1, t + .5)), w = f(Math.max(t0, t - .5)), d = [q[0] - w[0], q[1] - w[1], q[2] - w[2]], l = Math.hypot(...d), b = P.length / 3; for (const e of [-1, 1]) { P.push(...p); D.push(d[0] / l, d[1] / l, d[2] / l); C.push(e, r); } if (a != null) I.push(a, a + 1, b, b, a + 1, b + 1); a = b; } };
      for (const c of L.cables) { for (const v of [J.voie, -J.voie]) fil(t => { const p = L.point(c.i, t, v); return [p[0], c.haute(t)[0], p[1]]; }, c.tb - .5, c.th + .5, .026, 2.2); fil(t => { const p = L.point(c.i, t, -1.25); return [p[0], c.comm(t), p[1]]; }, c.commun[0], c.commun[1], .013, 4); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, j) => j % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aD', new T.Float32BufferAttribute(D, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 2)); g.setIndex(I); g.computeBoundingSphere();
      const m = new T.MeshLambertMaterial({ color: 0x3a3d40, transparent: true, side: T.DoubleSide }); m.userData.u = { uPx: { value: .002 }, uK: { value: k }, uTr: { value: 0 } };
      air(m, 'tphc', { tete: 'attribute vec3 aD;attribute vec2 aC;uniform float uPx,uK;varying float vAl;\n', corps: 'vec3 cD=normalize(mat3(modelMatrix)*aD),cV=cameraPosition-vPw;float cL=length(cV);vec3 cN=normalize(cross(cD,cV/cL));float cR=aC.y*uK,cW=max(cR,cL*uPx*.5);vAl=clamp(cR/cW,.0,1.);kwP.xyz+=vec3(0.);transformed+=(inverse(mat3(modelMatrix))*cN)*aC.x*cW;' }, { tete: 'varying float vAl;uniform float uTr;\n', couleur: 'diffuseColor.a*=mix(clamp(vAl*1.35,.10,1.),1.,uTr);', emis: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.42,.10),uTr);totalEmissiveRadiance+=vec3(.9,.30,.05)*uTr;' });
      const q = new T.Mesh(g, m); q.frustumCulled = false; q.castShadow = false; racine.add(q); racine.userData.fil = m; }
    // ---- cabines
    const NP = qualite ? 14 : 9, inst = (g, m, n) => { const q = new T.InstancedMesh(g, m, n); q.count = 0; q.frustumCulled = false; q.castShadow = true; q.receiveShadow = true; q.instanceMatrix.setUsage(T.DynamicDrawUsage); racine.add(q); return q; };
    const CP = inst(geo.cabine, matInst, NP), CV = inst(geo.cabine_verre, mVin, NP), CA = inst(geo.cabine_porte_a, matInst, NP), CB = inst(geo.cabine_porte_b, matInst, NP), CL = inst(geo.cabine_loin, matInst, CABINES); CV.castShadow = false; CV.renderOrder = 3;
    const CD = new T.Mesh(geo.cabine_verre, mDed); CD.visible = false; CD.frustumCulled = false; CD.renderOrder = 4; racine.add(CD);
    const M = new T.Matrix4(), Q = new T.Quaternion(), Eu = new T.Euler(0, 0, 0, 'YXZ'), V = new T.Vector3(), UN = new T.Vector3(1, 1, 1), M2 = new T.Matrix4(), etats = Array.from({ length: CABINES }, () => ({}));
    /* le modèle avance vers -Z (glTF) : on le tourne d'un demi-tour ; sa droite reste sa droite */
    const poseCab = (c, m) => { Eu.set(-c.tangue, c.cap + Math.PI, c.roule); return m.compose(V.set(c.x, c.y, c.z), Q.setFromEuler(Eu), UN); };
    const api = { racine, gares, pylones: pyl, etats, t: 0, dedans: null, cabines: CABINES,
      /* t : horloge en secondes ; cam : position de la caméra dans le repère du relevé (mètres) */
      maj(t, cam, opt) {
        opt = opt || {}; this.t = t; const pc = opt.pixel || .0015; { const u = racine.userData.fil.userData.u; u.uPx.value = pc * (opt.trace ? 3 : 1); u.uTr.value = opt.trace ? 1 : 0; }
        { let d = 1e9; for (const q of pyl) d = Math.min(d, Math.hypot(cam.x - q.x, cam.y - q.y, cam.z - q.z)); this.distance = d; racine.visible = d < (opt.portee || 16000); if (!racine.visible) { for (let i = 0; i < CABINES; i++) L.cabine(i, t, etats[i]); return 0; } nette.visible = d < 1500 * P0; silhouette.visible = !nette.visible; }
        for (const g of gares) { const d = Math.hypot(cam.x - g.x, (cam.y - g.y) * .8, cam.z - g.z), pr = d < PRES.gare; g.a.visible = pr; g.b.visible = !pr; }
        let bati = 0; for (const p of pyl) { const d = Math.hypot(cam.x - p.x, Math.max(0, Math.abs(cam.y - p.y) - 10), cam.z - p.z), pr = d < PRES.pyl; if (pr && !p.pres && bati < (opt.tout ? 99 : 1)) { p.pres = maille(pylone(p.p, false), mat); nette.add(p.pres); bati++; } if (p.pres) p.pres.visible = pr; p.loin.visible = !(pr && p.pres); }
        let a = 0, b = 0; const O = []; for (let i = 0; i < CABINES; i++) { const c = L.cabine(i, t, etats[i]); O.push([Math.hypot(cam.x - c.x, cam.y - c.y + 3, cam.z - c.z), c]); } O.sort((p, q) => p[0] - q[0]);
        CD.visible = false;
        for (const [d, c] of O) { poseCab(c, M); if (d < PRES.cab && a < NP) { CP.setMatrixAt(a, M); if (this.dedans === c.i) { CD.visible = true; CD.matrixAutoUpdate = false; CD.matrix.copy(M); CV.setMatrixAt(a, M2.makeScale(0, 0, 0)); } else CV.setMatrixAt(a, M);
            const gl = c.porte; CA.setMatrixAt(a, M2.makeTranslation(.07 * lisse(0, .25, gl), 0, .575 * gl).premultiply(M)); CB.setMatrixAt(a, M2.makeTranslation(.07 * lisse(0, .25, gl), 0, -.575 * gl).premultiply(M)); a++; } else CL.setMatrixAt(b++, M); }
        for (const q of [CP, CV, CA, CB]) { q.count = a; q.instanceMatrix.needsUpdate = true; } CL.count = b; CL.instanceMatrix.needsUpdate = true; return a;
      },
      matrice(i, m) { return poseCab(etats[i], m || new T.Matrix4()); },
      liberer() { o.parent.remove(racine); } };
    return api;
  }
  R.KwFX_TELEPHERIQUE = { version: '1.0', NOMS, TITRES, CABINES, INTERVALLE, VITESSE, PINCE, QUAI, PLANCHER, lire, creer, airSimple };
  if (typeof module !== 'undefined') module.exports = R.KwFX_TELEPHERIQUE;
})(typeof window !== 'undefined' ? window : globalThis);
