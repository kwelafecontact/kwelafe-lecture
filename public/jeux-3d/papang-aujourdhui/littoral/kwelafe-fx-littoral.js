/* KwFX Littoral : la Route du Littoral entière, de Saint-Denis à La Possession.
 * lire(J, relief, veg, teintes) est du calcul pur (testé sous Node) ; creer({THREE, scene, zone, modele, planches, qualite}) dessine (three.js).
 * Repère en mètres : x = est, y = altitude (IGN89), z = sud. Données et sources : outils/kwfx-littoral/. */
(function (R) {
  'use strict';
  const VOIE = 3.5, BDG = 1, BAU = 2.5, TAB = 14.45, MER = 0;
  function lire(J, relief, veg, teintes) {
    const N = Math.round(J.tuile / J.pas) + 1, DAL = new Map();
    J.dalles.forEach((d, k) => DAL.set(Math.floor(d.x / J.tuile + 1e-6) + ',' + Math.floor(d.z / J.tuile + 1e-6), k));
    // les dalles ne tombent pas sur des multiples de 200 en z : on les cherche par leur coin
    const coin = J.dalles.length ? [J.dalles[0].x, J.dalles[0].z] : [0, 0], cle = (x, z) => Math.floor((x - coin[0]) / J.tuile) + ',' + Math.floor((z - coin[1]) / J.tuile);
    DAL.clear(); J.dalles.forEach((d, k) => DAL.set(cle(d.x + 1, d.z + 1), k));
    function terrain(x, z) {
      const k = DAL.get(cle(x, z)); if (k == null) return null; const d = J.dalles[k];
      let u = (x - d.x) / J.pas, v = (z - d.z) / J.pas; const i = Math.max(0, Math.min(N - 2, Math.floor(u))), j = Math.max(0, Math.min(N - 2, Math.floor(v))); u -= i; v -= j;
      const o = k * N * N + j * N + i, h = q => relief[q] / 20;
      return (h(o) * (1 - u) + h(o + 1) * u) * (1 - v) + (h(o + N) * (1 - u) + h(o + N + 1) * u) * v;
    }
    // l'ancienne route : un profil en long lissé (le laser ne voit pas les tabliers : sans lui la chaussée plongeait dans les ravines)
    let ancienneSol = () => null, ancienneY = null;
    if (J.ancienne && J.dalles.length) {
      const A = J.ancienne, n = A.x.length, h = A.x.map((x, i) => terrain(x, A.z[i]));
      const med = h.map((_, i) => { const v = h.slice(Math.max(0, i - 8), i + 9).filter(q => q != null).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length * .6)] : null; });
      ancienneY = med.map((_, i) => { if (h[i] == null) return null; const v = med.slice(Math.max(0, i - 4), i + 5).filter(q => q != null); return v.reduce((a, b) => a + b, 0) / v.length + .22; });
      const CASE = new Map(); for (let i = 0; i + 1 < n; i++) { const k = Math.floor(A.x[i] / 50) + ',' + Math.floor(A.z[i] / 50); (CASE.get(k) || CASE.set(k, []).get(k)).push(i); }
      ancienneSol = (x, z) => { const cx = Math.floor(x / 50), cz = Math.floor(z / 50); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of CASE.get((cx + a) + ',' + (cz + b)) || []) {
        if (ancienneY[i] == null || ancienneY[i + 1] == null) continue; const dx = A.x[i + 1] - A.x[i], dz = A.z[i + 1] - A.z[i], L2 = dx * dx + dz * dz || 1, t = ((x - A.x[i]) * dx + (z - A.z[i]) * dz) / L2; if (t < 0 || t > 1) continue;
        if (Math.abs((x - A.x[i]) * dz - (z - A.z[i]) * dx) / Math.sqrt(L2) <= A.larg / 2) return ancienneY[i] * (1 - t) + ancienneY[i + 1] * t; } return null; };
    }
    // chaussées : dans le sens de circulation ; droite = (-tz, tx)
    const PISTES = J.pistes || [], piste = (q, s) => { let k = 0; for (const [a, b_, c] of PISTES) if (a === q) k = Math.max(k, Math.min(1, (s - b_) / 25 + 1, (c - s) / 25 + 1)); return Math.max(0, k); };
    const routes = J.routes.map((r, q_) => {
      const n = r.x.length, s = new Float64Array(n), tx = new Float32Array(n), tz = new Float32Array(n);
      for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(r.x[i] - r.x[i - 1], r.z[i] - r.z[i - 1]);
      for (let i = 0; i < n; i++) { const a = Math.max(0, i - 3), b = Math.min(n - 1, i + 3), dx = r.x[b] - r.x[a], dz = r.z[b] - r.z[a], L = Math.hypot(dx, dz) || 1; tx[i] = dx / L; tz[i] = dz / L; }
      return { q: q_, x: r.x, y: Float32Array.from(r.y), z: r.z, voies: r.voies, pont: r.pont, n, s, tx, tz, long: s[n - 1] };
    });
    /* la chaussée passe devant le relief : les points du sol qui la dépassent dans son couloir descendent sous elle (24 déc. 2026, ils recouvraient des voies aux deux bouts) */
    { const RAB = J.pas * 1.5; routes.forEach(r => { for (let i = 0; i < r.n; i++) { const R_ = r.voies[i] * 1.75 + 1.2 + RAB + 4.2 * piste(r.q, r.s[i]), y = r.y[i] - (r.pont[i] ? 1.6 : .45);
      for (let x = r.x[i] - R_; x <= r.x[i] + R_ + J.pas; x += J.pas) for (let z = r.z[i] - R_; z <= r.z[i] + R_ + J.pas; z += J.pas) {
        const k = DAL.get(cle(x, z)); if (k == null) continue; const d = J.dalles[k], gi = Math.floor((x - d.x) / J.pas), gj = Math.floor((z - d.z) / J.pas);
        if (gi < 0 || gj < 0 || gi >= N || gj >= N || Math.hypot(d.x + gi * J.pas - r.x[i], d.z + gj * J.pas - r.z[i]) > R_) continue;
        const o = k * N * N + gj * N + gi; if (relief[o] > y * 20) relief[o] = Math.floor(y * 20); } } }); }
    const G = new Map(), grille = (x, z) => Math.floor(x / 25) + ',' + Math.floor(z / 25);
    routes.forEach((r, q) => { for (let i = 0; i < r.n; i++) { const k = grille(r.x[i], r.z[i]); if (!G.has(k)) G.set(k, []); G.get(k).push(q, i); } });
    function proche(x, z, q, portee) {
      let best = null; const P = Math.ceil((portee || 40) / 25), a = Math.floor(x / 25), b = Math.floor(z / 25);
      for (let j = -P; j <= P; j++) for (let i = -P; i <= P; i++) { const L = G.get((a + i) + ',' + (b + j)); if (!L) continue;
        for (let k = 0; k < L.length; k += 2) { if (q != null && L[k] !== q) continue; const r = routes[L[k]], m = L[k + 1], d = Math.hypot(r.x[m] - x, r.z[m] - z); if (d <= (portee || 40) && (!best || d < best.d)) best = { q: L[k], i: m, d }; } }
      return best;
    }
    // les grands ponts : suites de points « pont » ; le tablier est entre les deux sens
    const ponts = [];
    { const r = routes[1] || routes[0], autre = routes[1] ? 0 : null; let i = 0;
      while (i < r.n) { if (!r.pont[i]) { i++; continue; } let j = i; while (j + 1 < r.n && (r.pont[j + 1] || r.pont[Math.min(r.n - 1, j + 6)])) j++;
        const C = [];
        for (let k = i; k <= j; k++) { let x = r.x[k], z = r.z[k], y = r.y[k]; if (autre != null) { const o = proche(x, z, autre, 30); if (o) { const a = routes[0]; x = (x + a.x[o.i]) / 2; z = (z + a.z[o.i]) / 2; y = (y + a.y[o.i]) / 2; } } C.push([x, y, z]); }
        for (let tour = 0; tour < 12; tour++) for (let k = 1; k < C.length - 1; k++) for (let c = 0; c < 3; c++) C[k][c] = (C[k - 1][c] + 2 * C[k][c] + C[k + 1][c]) / 4;
        const sc = [0]; for (let k = 1; k < C.length; k++) sc.push(sc[k - 1] + Math.hypot(C[k][0] - C[k - 1][0], C[k][2] - C[k - 1][2]));
        ponts.push({ C, s: sc, long: sc[sc.length - 1] }); i = j + 1; } }
    function surPont(p, s) {
      let a = 0, b = p.C.length - 1; s = Math.max(0, Math.min(p.long, s)); while (b - a > 1) { const m = (a + b) >> 1; if (p.s[m] > s) b = m; else a = m; }
      const f = (s - p.s[a]) / ((p.s[b] - p.s[a]) || 1), A = p.C[a], B = p.C[b], dx = B[0] - A[0], dz = B[2] - A[2], L = Math.hypot(dx, dz) || 1;
      return { x: A[0] + dx * f, y: A[1] + (B[1] - A[1]) * f, z: A[2] + dz * f, tx: dx / L, tz: dz / L };
    }
    ponts.forEach(p => {
      p.genre = p.long > 1500 ? 'viaduc' : p.long > 150 ? 'chaloupe' : 'petit';
      if (p.genre === 'viaduc') { const n = Math.max(1, Math.round((p.long - 2 * 84.643) / 120)), pas = (p.long - 2 * 84.643) / n; p.piles = [84.643]; for (let k = 1; k <= n; k++) p.piles.push(84.643 + k * pas); }
      else if (p.genre === 'chaloupe') { const f = p.long / 239; p.piles = [50.5 * f, 119.5 * f, 188.5 * f]; }
      else p.piles = [];
    });
    // hauteur d'une chaussée en un point : sur un grand pont, le dévers de 2,5 % depuis l'axe du tablier
    function chaussee(q, i, o) {
      const r = routes[q], x = r.x[i] - r.tz[i] * o, z = r.z[i] + r.tx[i] * o; let y = r.y[i];
      if (r.pont[i]) for (const p of ponts) { let best = 1e9, yc = 0; for (let k = 0; k < p.C.length; k += 4) { const C = p.C[k], d = (C[0] - x) ** 2 + (C[2] - z) ** 2; if (d < best) { best = d; yc = C[1]; } } if (best < 900) { let k0 = 0; best = 1e9; p.C.forEach((C, k) => { const d = (C[0] - x) ** 2 + (C[2] - z) ** 2; if (d < best) { best = d; k0 = k; } }); const C = p.C[k0]; y = C[1] - Math.min(14.45, Math.sqrt(best)) * .025; yc = y; break; } }
      return [x, y + .04, z];
    }
    // le long de la piste cyclable, le revêtement s'élargit : bande étroite, séparateur, piste, garde-corps
    const bords = (r, i) => { const w = r.voies[i] * VOIE / 2; return [-(w + BDG), w + BAU + (4.95 - BAU) * piste(r.q, r.s[i])]; };
    function sol(x, z, haut) {
      const c = proche(x, z, null, 14); let y = null;
      if (c) { const r = routes[c.q], o = (x - r.x[c.i]) * -r.tz[c.i] + (z - r.z[c.i]) * r.tx[c.i], b = bords(r, c.i); if (o >= b[0] - .5 && o <= b[1] + .5) y = chaussee(c.q, c.i, o)[1]; }
      if (y != null && (haut == null || haut > y - 4)) return y;
      const t = terrain(x, z); return t == null ? y : Math.max(t, MER - 1);
    }
    function point(q, s, o) {
      const r = routes[q]; let a = 0, b = r.n - 1; s = Math.max(0, Math.min(r.long, s)); while (b - a > 1) { const m = (a + b) >> 1; if (r.s[m] > s) b = m; else a = m; }
      const f = (s - r.s[a]) / ((r.s[b] - r.s[a]) || 1), A = chaussee(q, a, o || 0), B = chaussee(q, b, o || 0);
      return { x: A[0] + (B[0] - A[0]) * f, y: A[1] + (B[1] - A[1]) * f, z: A[2] + (B[2] - A[2]) * f, tx: r.tx[a] + (r.tx[b] - r.tx[a]) * f, tz: r.tz[a] + (r.tz[b] - r.tz[a]) * f, i: a, pont: !!r.pont[a], voies: r.voies[a] };
    }
    /* place d'un point sur la carte de la falaise : s le long de l'axe lissé, distance à cet axe, direction vers la route (outils/kwfx-littoral/falaise/) */
    const F = J.falaise || null;
    function falaise(x, z, res) {
      res[0] = 0; res[1] = -1; res[2] = 0; res[3] = 0; if (!F) return res; const A = F.axe, k0 = 0, k1 = Math.min(A.x.length - 1, Math.ceil(F.s1 / A.pas) + 30); let mieux = 1e9, da = null;
      for (let k = k0; k <= k1; k++) { const dx = x - A.x[k], dz = z - A.z[k], d = dx * A.tx[k] + dz * A.tz[k];
        if (da != null && da >= 0 && d < 0) { const t = da / (da - d), tx = A.tx[k - 1] + (A.tx[k] - A.tx[k - 1]) * t, tz = A.tz[k - 1] + (A.tz[k] - A.tz[k - 1]) * t, L = Math.hypot(tx, tz), lat = ((x - A.x[k - 1] - (A.x[k] - A.x[k - 1]) * t) * -tz + (z - A.z[k - 1] - (A.z[k] - A.z[k - 1]) * t) * tx) / L;
          if (lat > 0 && lat < mieux) { mieux = lat; res[0] = (k - 1 + t) * A.pas; res[1] = lat; res[2] = tz / L; res[3] = -tx / L; } }
        da = d; }
      /* au-delà du bout est de l'axe, on le prolonge tout droit : sans cela un sommet « hors carte » (s = 0) voisinait un sommet à 14 km, et toute la carte se resserrait en rayures verticales */
      if (da != null && da >= 0) { const k = k1, tx = A.tx[k], tz = A.tz[k], lat = (x - A.x[k]) * -tz + (z - A.z[k]) * tx; if (lat > 0 && lat < mieux) { res[0] = k * A.pas + da; res[1] = lat; res[2] = tz; res[3] = -tx; } }
      // à l'entrée de Saint-Denis, les photos sont rasantes (dessin étiré en rayures) ou manquent : la paroi voisine, bien vue de face, lui prête son dessin, en miroir (niveau C)
      if (res[1] >= 0 && res[0] > 12500) res[0] = 12500 - (res[0] - 12500);
      /* de La Grande Chaloupe à La Possession, aucune photo libre prise au pied : la même falaise, photographiée plus à l'est, y prête son dessin (niveau C, pas un relevé).
         Sa teinte, elle, est mesurée de loin (1 à 1,5 km) sur les photos en Licence Ouverte prises à La Possession le 16 mars 2026 : un gris bleuté, sans les ocres de l'est (niveau B) */
      if (res[1] >= 0 && res[0] < 7150) res[0] = 8650 + (7150 - res[0]);
      return res;
    }
    // végétation : [x, z, y, hauteur] par plant, rangés dalle par dalle
    const vx = []; let n0 = 0; J.dalles.forEach(d => { vx.push(n0); n0 += d.veg; });
    // là où les deux chaussées se touchent presque : les deux bords à relier par le terre-plein, ou rien
    const terrePlein = i => { const r = routes[0], r1 = routes[1]; if (!r1 || r.pont[i]) return null; const a = chaussee(0, i, bords(r, i)[0]), v = proche(a[0], a[2], 1, 24); if (!v || r1.pont[v.i]) return null; const b = chaussee(1, v.i, bords(r1, v.i)[0]); return Math.hypot(a[0] - b[0], a[2] - b[2]) < 7 && Math.abs(a[1] - b[1]) < 1.6 ? [a, b] : null; };
    return { J, N, routes, ponts, piste, falaise, surPont, terrain, chaussee, bords, terrePlein, proche, sol, point, veg, teintes, debutVeg: vx, plants: n0, relief, ancienneSol, ancienneY };
  }

  function creer(o) {
    const T = o.THREE, Z = o.zone, J = Z.J, N = Z.N, ql = o.qualite == null ? 1 : o.qualite, groupe = new T.Group(); o.scene.add(groupe);
    const sobre = !!o.sobre; // o.sobre : la même montagne pour un appareil à petite mémoire (finesse et plantes réduites, et rien n'est gardé derrière soi)
    const U = { uNat: { value: o.nature ? 1 : 0 }, uT: { value: 0 }, uPluie: { value: 0 }, uEau: { value: o.eau == null ? .5 : o.eau } };
    const BRUIT = '\nfloat lh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float lb(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x),f.y);}\n';
    const habille = (m, cle, sommet, tete, corps) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vP,vNm;\n' + (sommet[0] || '') + s.vertexShader.replace('#include <project_vertex>', 'vec4 kI=vec4(transformed,1.);vec3 kM=objectNormal;\n#ifdef USE_INSTANCING\nkI=instanceMatrix*kI;kM=mat3(instanceMatrix)*(kM/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));\n#endif\nvP=(modelMatrix*kI).xyz;vNm=normalize(mat3(modelMatrix)*kM);' + (sommet[1] || '') + '\n#include <project_vertex>'); s.fragmentShader = 'uniform float uT,uPluie;varying vec3 vP,vNm;\n' + BRUIT + tete + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + corps); }; m.customProgramCacheKey = () => cle; return m; };
    // ---- relief
    /* la montagne (28 déc. 2026) : de face, la vraie falaise lue sur les photos 360° (o.falaise) ; ailleurs, sa roche (o.roche, haut : couleur, bas : grain)
       projetée sur les côtés ; le relief raide est redécoupé et creusé en coulées et en fentes. Sans ces images, l'ancien rocher calculé reste. */
    const FA = Z.J.falaise, vraie = !!(FA && o.falaise && o.roche), monte = vraie;
    if (vraie) {
      if (!ql && o.falaise.image && o.falaise.image.width > 2048) { const c2 = document.createElement('canvas'); c2.width = c2.height = 2048; c2.getContext('2d').drawImage(o.falaise.image, 0, 0, 2048, 2048); o.falaise.image = c2; }
      const c = FA.couverture, oc = Uint8Array.from(atob(c.b64), x => x.charCodeAt(0)), tc = new T.DataTexture(oc, c.l, c.h, T.RedFormat, T.UnsignedByteType); tc.magFilter = tc.minFilter = T.LinearFilter; tc.unpackAlignment = 1; tc.needsUpdate = true;
      for (const t of [o.falaise, o.roche]) { t.flipY = false; t.anisotropy = ql ? 8 : 2; t.needsUpdate = true; } o.falaise.colorSpace = T.SRGBColorSpace; o.roche.colorSpace = T.NoColorSpace;
      U.uFal = { value: o.falaise }; U.uCov = { value: tc }; U.uRoc = { value: o.roche }; U.uFa = { value: new T.Vector4(FA.s0, FA.s1 - FA.s0, FA.haut, FA.bandes) }; U.uFl = { value: FA.ligne }; { const A = FA.axe, k = Math.round(7150 / A.pas); U.uOu = { value: new T.Vector4(A.x[k], A.z[k], A.tx[k], A.tz[k]) }; }
    }
    const TETE_ROC = `uniform float uNat;uniform sampler2D uFal,uCov,uRoc;uniform vec4 uFa,uOu;uniform float uFl;varying vec4 vF;vec3 kGrain;float kFace;
      vec3 rocC(vec2 q){vec2 g=fract(q);g.y=(g.y*.996+.002)*.5;vec3 c=textureGrad(uRoc,g,dFdx(q)*vec2(1.,.5),dFdy(q)*vec2(1.,.5)).rgb;return c*c*(c*.35+.65);}
      vec3 rocN(vec2 q){vec2 g=fract(q);g.y=(g.y*.996+.002)*.5+.5;return textureGrad(uRoc,g,dFdx(q)*vec2(1.,.5),dFdy(q)*vec2(1.,.5)).rgb;}
      /* la teinte de la vraie paroi près de La Possession, en gardant le dessin clair ou sombre */vec3 gris(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));return mix(c,vec3(.94,1.01,1.03)*(.030+l*.95),.85);}
      vec2 rot(vec2 q){return vec2(q.x*.8-q.y*.6,q.x*.6+q.y*.8);}
      vec3 vraiRoc(vec2 q,out float cov){vec2 u=vec2((q.x-uFa.x)/uFa.y,q.y/uFa.z);cov=(u.x<.001||u.x>.999||u.y<.02||u.y>.985)?0.:texture2D(uCov,u).r;float X=u.x*uFa.w,b=floor(X);vec2 w=vec2(X-b,(b+1.-u.y)*uFl);
        vec2 dx=vec2(dFdx(q.x)/uFa.y*uFa.w,-dFdx(q.y)/uFa.z*uFl),dy=vec2(dFdy(q.x)/uFa.y*uFa.w,-dFdy(q.y)/uFa.z*uFl);return textureGrad(uFal,w,dx,dy).rgb;}
    `;
    const CORPS_ROC = `{vec3 n=normalize(vNm);float pente=1.-smoothstep(.60,.84,n.y);float dc=length(vP-cameraPosition);vec3 c=diffuseColor.rgb;kFace=0.;
        // deux projections de côté, selon l'orientation de la paroi
        vec2 an=abs(n.xz);float m=smoothstep(.35,.65,an.x/(an.x+an.y+1e-4));vec2 qa=vec2(vP.x,-vP.y),qb=vec2(vP.z,-vP.y);
        vec3 g1=mix(rocN(qa/9.),rocN(qb/9.),m),g2=mix(rocN(rot(qa)/2.3),rocN(rot(qb)/2.3),m),g0=mix(rocN(qa/31.),rocN(qb/31.),m);
        float gros=lb(vec2(vP.x+vP.z,vP.y*1.6)*.021)*.6+lb(vec2(vP.x-vP.z,vP.y*2.)*.055)*.4;
        /* l'image de la roche porte des traînées verticales : tassée en hauteur, elle donne des blocs et des lits au lieu de rayures */vec2 kh=vec2(1./34.,1./9.),kj=vec2(1./23.,1./6.5);vec3 roc=mix(rocC(qa*kh),rocC(qb*kh),m);roc=mix(roc,mix(rocC(qa*kj+.37),rocC(qb*kj+.37),m),smoothstep(.35,.65,lb(vP.xz*.03+vP.y*.021)));
        float coulee=lb(vec2(vP.y*.16+lb(vP.xz*.02)*3.,lb(vP.xz*.013)*2.));roc=roc*roc*7.+roc*.42;roc*=(.60+.95*gros)*(.72+.60*coulee)*(.40+1.2*g0.b);
        roc=mix(roc,roc*vec3(1.75,1.12,.72),smoothstep(.62,.80,lb(vec2(vP.y*.075+lb(vP.xz*.01)*2.5,3.7)))*.55); // couches rouges de scories
        // l'herbe et les fourrés accrochés : là où la photo du ciel est verte, et sur les replats
        float vertP=smoothstep(.0,.035,c.g-c.r*.98),repl=smoothstep(.22,.62,n.y),tache=lb(vP.xz*.11+vP.y*.13)*.6+lb(vP.xz*.37-vP.y*.41)*.4;
        float herbe=smoothstep(.47,.57,tache*.8+gros*.25+repl*.55+vertP*.20-.10+(g1.b-.5)*.45+(g0.b-.5)*.4);vec3 vert=mix(vec3(.020,.036,.012),vec3(.066,.092,.026),lb(vP.xz*.8+vP.y*.7)*.5+tache*.4)*(.35+1.3*g1.b);
        float ouest=1.-smoothstep(-40.,40.,dot(vP.xz-uOu.xy,uOu.zw));roc=mix(roc,gris(roc),ouest);roc=mix(roc,vert,herbe*(.92-.30*ouest*pente*(1.-repl)));
        if(vF.y>0.&&uNat<.5){float cov;vec3 v=vraiRoc(vec2(vF.x,vP.y),cov);float face=smoothstep(-.25,.15,dot(n.xz,vF.zw));cov*=face;/* une paroi de travers à l'axe n'avance presque pas le long de la carte : la photo s'y étirait en rayures, on y laisse la roche calculée */cov*=smoothstep(.22,.6,fwidth(vF.x)/(length(fwidth(vP.xz))+1e-5));/* 31 déc. 2026, d'après des vidéos de la route : roche rousse et ocre, verdure vive */v=v*1.62+.006;v=max(mix(vec3(dot(v,vec3(.2126,.7152,.0722))),v,1.34),0.);v*=mix(vec3(1.06,1.,.95),vec3(.96,1.16,.86),smoothstep(-.004,.012,v.g-max(v.r,v.b)));v=mix(v,gris(v),ouest*(1.-smoothstep(.0,.02,v.g-max(v.r,v.b)*1.02)));roc=mix(roc,v,smoothstep(.2,.7,cov));kFace=cov*pente;herbe=mix(herbe,smoothstep(.0,.02,v.g-v.r),smoothstep(.2,.7,cov));}
        if(uNat>.5){/* 1er janvier 2027, demande de KWélafé : le même aspect qu'au départ de la route (couleurs mates de la photo aérienne, bancs bruns, touffes), sur toute la longueur */
          vec2 wa=vec2(vP.x,vP.y),wb=vec2(vP.z,vP.y);
          float lit=mix(lb(wa*vec2(.012,.15)),lb(wb*vec2(.012,.15)+3.1),m),bloc=mix(lb(wa*vec2(.07,.11)),lb(wb*vec2(.07,.11)+5.7),m),fin=mix(lb(wa*vec2(.35,.5)),lb(wb*vec2(.35,.5)+1.3),m);
          vec3 brun=mix(vec3(.050,.040,.028),vec3(.150,.112,.072),smoothstep(.32,.68,lit));brun=mix(brun,vec3(.105,.095,.078),smoothstep(.55,.75,bloc));roc=brun*(.62+.55*bloc+.35*fin);
          float t1=mix(lb(wa*vec2(.055,.075)),lb(wb*vec2(.055,.075)+8.2),m),t2=mix(lb(wa*.23),lb(wb*.23+2.9),m),couv=smoothstep(.44,.56,t1*.68+t2*.32+repl*.30+vertP*.18-.06);
          vec3 olive=mix(vec3(.040,.062,.018),vec3(.118,.140,.048),smoothstep(.3,.7,t2))*(.55+.9*fin);roc=mix(roc,olive,couv);herbe=couv;}
        float p1=1.-smoothstep(120.,520.,dc),p2=1.-smoothstep(18.,90.,dc);
        float net=1.-.72*smoothstep(.2,.7,kFace);roc*=mix(1.,.66+.68*g1.b,p1*(1.-.5*herbe)*net)*mix(1.,.70+.60*g2.b,p2*.8*net);
        /* de près, la photo (environ 30 cm par point) est molle : on y ajoute les fines couches horizontales et les cailloux vus sur les photos (dessin calculé, niveau C) */
        { float pres=1.-smoothstep(70.,430.,dc);float lit=lb(vec2((vP.x+vP.z)*.09,vP.y*.9+lb(vP.xz*.07)*2.2)),fin=lb(vec2((vP.x-vP.z)*.4,vP.y*2.4+lit)),caill=lb(vec2((vP.x+vP.z)*.85,vP.y*1.25));
          float det=(lit-.5)*.62+(fin-.5)*.42+(caill-.5)*.34,feuil=lb(vec2((vP.x+vP.z)*1.1,vP.y*1.5))-.5+(lb(vec2((vP.x-vP.z)*2.6,vP.y*3.1))-.5)*.6;
          float vertv=smoothstep(.0,.012,roc.g-max(roc.r,roc.b)*.99);roc*=1.+mix(det,feuil*1.25,max(vertv,herbe*.8))*pres; }
        kGrain=vec3((g1.rg-.5)*p1*1.5+(g2.rg-.5)*p2,pente*(.35+.65*net));
        // le sol moins raide : la photo aérienne, sa lumière ramenée à celle des photos prises d'en bas, et du grain d'herbe
        float fv=lb(vP.xz*.9)*.5+lb(vP.xz*2.7)*.5;vec3 sol=c*mix(1.,.62,vertP)*mix(vec3(1.),vec3(.86,.98,.80),vertP);sol*=mix(1.,.70+.60*fv,(1.-smoothstep(60.,420.,dc)))*(.86+.28*lb(vP.xz*.07));
        /* une photo aérienne très claire (éboulis, béton) devenait blanche au soleil */
        float ls=dot(sol,vec3(.3,.6,.1));sol*=min(1.,(.24+max(0.,ls-.24)*.3)/max(ls,.001));
        float lr=dot(roc,vec3(.3,.6,.1));roc*=min(1.,(.20+max(0.,lr-.20)*.22)/max(lr,.001));
        diffuseColor.rgb=mix(sol,roc,pente);}`;
    const NORM_ROC = `#include <normal_fragment_maps>
        {vec3 nw=normalize(vNm);/* le relief à 2 m fait sur les parois de minces rainures noires : la lumière suit un peu l'orientation d'ensemble de la falaise */if(vF.y>0.)nw=normalize(mix(nw,normalize(vec3(vF.z,.22,vF.w)),(.68+.18*uNat)*kGrain.z));vec3 t=normalize(vec3(-nw.z,0.,nw.x)+1e-4),b=cross(nw,t);vec3 np=normalize(nw+(t*kGrain.x+b*kGrain.y)*1.1*kGrain.z);normal=normalize((viewMatrix*vec4(np,0.)).xyz);}`;
    const matT = o.planches.map(t => { if (!vraie) return habille(new T.MeshLambertMaterial({ map: t, side: T.DoubleSide }), 'kwl-sol', [], '',
      `{float pente=1.-smoothstep(.55,.78,normalize(vNm).y);if(pente>0.){float a=(vP.x+vP.z)*.7;float pli=lb(vec2(a*.22,vP.y*.018))*.6+lb(vec2(a*.9,vP.y*.05))*.4;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.050,.045,.040),vec3(.175,.150,.128),pli),pente);}}`);
      const m = habille(new T.MeshLambertMaterial({ map: t, side: T.DoubleSide }), o.domaine ? 'kwl-montagne-d' : 'kwl-montagne', o.domaine ? ['attribute vec4 aF;attribute float aE;varying vec4 vF;varying float vE;\n', 'vF=aF;vE=aE;'] : ['attribute vec4 aF;varying vec4 vF;\n', 'vF=aF;'], o.domaine ? 'varying float vE;\n' + TETE_ROC : TETE_ROC, o.domaine ? '/* bord du relevé posé sur le sol du jeu : irrégulier, comme une lisière */if(vE<.25+2.6*(lb(vP.xz*.55)*.6+lb(vP.xz*2.1)*.4))discard;\n' + CORPS_ROC : CORPS_ROC), av = m.onBeforeCompile;
      m.onBeforeCompile = x => { av(x); x.fragmentShader = x.fragmentShader.replace('#include <normal_fragment_maps>', NORM_ROC); }; return m; });
    /* le relief au laser a un point tous les 2 m vu du ciel : une paroi de 100 m n'y a que deux ou trois points. On redécoupe les pentes raides
       (chaque arête trop longue se coupe en son milieu, la même des deux côtés : aucun jour), puis on creuse : bancs de coulées, piliers, fentes. */
    const h3 = (i, j, k) => { let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647 & 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const b3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const L = (a, b, t) => a + (b - a) * t;
      return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w); };
    function creux(x, y, z) { // en mètres, vers l'extérieur
      const banc = b3(x * .012, y * .13 + b3(x * .02, 0, z * .02) * 2.4, z * .012), marche = Math.min(1, Math.max(0, (banc - .42) * 5)), pil = b3(x * .19, y * .022, z * .19), fente = Math.max(0, 1 - Math.abs(b3(x * .09, y * .012, z * .09) - .5) * 14), fin = b3(x * .55, y * .5, z * .55);
      /* 31 déc. 2026, d'après les photos libres prises depuis le viaduc : la paroi est faite de coulées empilées. Chaque couche d'environ 7 m avance
         ou recule à sa façon ; les fentes et piliers verticaux, qui masquaient les strates, sont réduits (formes calculées, niveau C) */
      const q = (y + b3(x * .015, 0, z * .015) * 5) / 7.5, c = Math.floor(q), t = Math.max(0, (q - c - .7) / .3), r0 = h3(7, c, 3), strate = r0 + (h3(7, c + 1, 3) - r0) * t * t * (3 - 2 * t);
      if (o.nature) return (marche - .5) * 1.1 + (strate - .5) * 2.4 + (pil - .5) * .25 + (fin - .5) * .45; // sans les piliers verticaux
      return (marche - .5) * 1.1 + (strate - .5) * 2.4 + (pil - .5) * 1.2 - fente * .15 + (fin - .5) * .7;
    }
    function redecouper(P, UV, I, seuil, d) {
      const n0 = P.length / 3, Px = Array.from(P), Ux = Array.from(UV), H = new Float32Array(n0 * 3), Hx = [];
      for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const k of [a, b, c]) { H[k] += nx; H[k + 1] += ny; H[k + 2] += nz; } }
      // au bord de la dalle, la direction se lit dans le relief : la dalle voisine trouve la même
      const pas = J.pas; for (let i = 0; i < n0; i++) { const x = P[i * 3], z = P[i * 3 + 2]; let nx = H[i * 3], ny = H[i * 3 + 1], nz = H[i * 3 + 2]; if (x < .01 || z < .01 || x > J.tuile - .01 || z > J.tuile - .01) { const X = d.x + x, Y = d.z + z, h = (a, b) => { const t = Z.terrain(X + a, Y + b); return t == null ? P[i * 3 + 1] : t; }; nx = h(-pas, 0) - h(pas, 0); nz = h(0, -pas) - h(0, pas); ny = 2 * pas; }
        const L = Math.hypot(nx, ny, nz) || 1, raide = Math.max(0, Math.min(1, (.80 - ny / L) / .3)), l = Math.hypot(nx, nz) || 1; let g = raide; if (g > 0) { const c = Z.proche(d.x + x, d.z + z, null, 13); if (c) g = 0; else if (o.domaine) g *= Math.max(0, Math.min(1, (o.domaine(d.x + x, d.z + z) - 2) / 10)); } Hx.push(nx / l * g, nz / l * g); }
      for (let tour = 0; tour < 6; tour++) {
        const M = new Map(), O = []; let coupe = 0;
        const mil = (a, b) => { const dx = Px[a * 3] - Px[b * 3], dy = Px[a * 3 + 1] - Px[b * 3 + 1], dz = Px[a * 3 + 2] - Px[b * 3 + 2], l2 = dx * dx + dy * dy + dz * dz; if (l2 < seuil * seuil || Math.abs(dy) < .8) return -1; const lo = Math.min(a, b), hi = Math.max(a, b), k = lo * 4194304 + hi; let m = M.get(k); if (m == null) { m = Px.length / 3; for (let c = 0; c < 3; c++) Px.push((Px[lo * 3 + c] + Px[hi * 3 + c]) / 2); Ux.push((Ux[lo * 2] + Ux[hi * 2]) / 2, (Ux[lo * 2 + 1] + Ux[hi * 2 + 1]) / 2); Hx.push((Hx[lo * 2] + Hx[hi * 2]) / 2, (Hx[lo * 2 + 1] + Hx[hi * 2 + 1]) / 2); M.set(k, m); } return m; };
        for (let i = 0; i < I.length; i += 3) { let a = I[i], b = I[i + 1], c = I[i + 2], x = mil(a, b), y = mil(b, c), z = mil(c, a); const n = (x >= 0) + (y >= 0) + (z >= 0); if (!n) { O.push(a, b, c); continue; } coupe++;
          if (n === 3) { O.push(a, x, z, x, b, y, z, y, c, x, y, z); continue; }
          if (n === 1) { while (x < 0) [a, b, c, x, y, z] = [b, c, a, y, z, x]; O.push(a, x, c, x, b, c); continue; }
          while (z >= 0) [a, b, c, x, y, z] = [b, c, a, y, z, x]; O.push(x, b, y, a, x, y, a, y, c); }
        I = O; if (!coupe) break;
      }
      for (let i = 0; i < Px.length / 3; i++) { const gx = Hx[i * 2], gz = Hx[i * 2 + 1]; if (!gx && !gz) continue; const e = creux(d.x + Px[i * 3], Px[i * 3 + 1], d.z + Px[i * 3 + 2]) * Math.min(1, Math.max(0, Px[i * 3 + 1] - 6) / 8); Px[i * 3] += gx * e; Px[i * 3 + 2] += gz * e; }
      return { P: Px, UV: Ux, I };
    }
    /* o.domaine(x, z) : en mètres, jusqu'où l'on est à l'intérieur de ce que le relevé dessine (0 dehors) ; un jeu qui a déjà son sol ne prend ainsi qu'une partie d'une dalle */
    const trier = (P, I) => { if (!o.domaine) return I; const v = i => o.domaine(P.d.x + P[i * 3], P.d.z + P[i * 3 + 2]) > 0, O = []; for (let i = 0; i < I.length; i += 3) if (v(I[i]) || v(I[i + 1]) || v(I[i + 2])) O.push(I[i], I[i + 1], I[i + 2]); return O; };
    function geoDalle(k, pas) {
      const d = J.dalles[k], m = (N - 1) / pas + 1, P = new Float32Array((m * m + 4 * m) * 3), UV = new Float32Array((m * m + 4 * m) * 2), I = [], CO = J.cote || 5, col = d.case % CO, lig = Math.floor(d.case / CO);
      /* les finesses lointaines ont des mailles larges : leurs points proches de la route passent aussi dessous */
      const haut = (i, j) => { const h = Z.relief[k * N * N + j * pas * N + i * pas] / 20 - (o.domaine && pas > 1 && !o.domaine(d.x + i * pas * J.pas, d.z + j * pas * J.pas) ? pas * .35 : 0); if (pas === 1) return h; const a = Z.proche(d.x + i * pas * J.pas, d.z + j * pas * J.pas, null, 5 + pas * J.pas * 1.2); if (!a) return h; const r = Z.routes[a.q]; return Math.min(h, r.y[a.i] - (r.pont[a.i] ? 1.6 : .45)); };
      const pose = (n, i, j, bas) => { P[n * 3] = i * pas * J.pas; P[n * 3 + 1] = haut(i, j) - bas; P[n * 3 + 2] = j * pas * J.pas; UV[n * 2] = (col + (.5 + i * pas * 399 / (N - 1)) / 400) / CO; UV[n * 2 + 1] = (lig + (.5 + j * pas * 399 / (N - 1)) / 400) / CO; };
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) pose(j * m + i, i, j, 0);
      for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i; I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
      const nGrille = I.length; let n = m * m; // une jupe cache les raccords entre finesses
      // au bord du couloir (pas de dalle voisine), la jupe descend jusqu'au niveau de la mer : pas de jour sous la crête
      [[t => [t, 0], 0, 100, -3], [t => [t, m - 1], 1, 100, 203], [t => [0, t], 1, -3, 100], [t => [m - 1, t], 0, 203, 100]].forEach(([f, sens, vx, vz]) => { const d0 = n, ouvert = Z.terrain(d.x + vx, d.z + vz) == null; for (let t = 0; t < m; t++) { const [i, j] = f(t); pose(n++, i, j, ouvert ? Math.max(6, Z.relief[k * N * N + j * pas * N + i * pas] / 20 + 4) : 6); } for (let t = 0; t < m - 1; t++) { const [i, j] = f(t), [i2, j2] = f(t + 1), a = j * m + i, b = j2 * m + i2, c = d0 + t, e = c + 1; if (sens) I.push(a, b, c, b, e, c); else I.push(a, c, b, b, c, e); } });
      if (monte && pas <= 2 && J.dalles[k].maxi > 25) { // la paroi redécoupée ; la jupe garde ses points d'origine
        const nG = m * m, r = redecouper(P.slice(0, nG * 3), UV.slice(0, nG * 2), I.slice(0, nGrille), pas === 1 ? (ql ? 3.4 : 5) : 8, d), nb = r.P.length / 3, nJ = n - nG, P2 = new Float32Array((nb + nJ) * 3), U2 = new Float32Array((nb + nJ) * 2);
        P2.set(r.P); P2.set(P.subarray(nG * 3, n * 3), nb * 3); U2.set(r.UV); U2.set(UV.subarray(nG * 2, n * 2), nb * 2); const J2 = I.slice(nGrille).map(v => v >= nG ? v - nG + nb : v);
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P2, 3)); g.setAttribute('uv', new T.BufferAttribute(U2, 2)); g.setIndex(r.I); g.computeVertexNormals(); const Nm = g.attributes.normal; let q_ = nb;
        [t => t, t => (m - 1) * m + t, t => t * m, t => t * m + m - 1].forEach(f => { for (let t = 0; t < m; t++) { const a = f(t); Nm.setXYZ(q_++, Nm.getX(a), Nm.getY(a), Nm.getZ(a)); } });
        // au lieu de boucler sur un grand tableau étalé, on recopie
        const tout = new Uint32Array(r.I.length + J2.length); tout.set(r.I); tout.set(J2, r.I.length); P2.d = d; g.setIndex(new T.BufferAttribute(o.domaine ? Uint32Array.from(trier(P2, tout)) : tout, 1)); return placer(g, d);
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(UV, 2));
      // les normales se calculent sans la jupe, sinon chaque bord de dalle fait un trait sombre
      g.setIndex(I.slice(0, nGrille)); g.computeVertexNormals(); const Nm = g.attributes.normal; let q_ = m * m;
      [t => t, t => (m - 1) * m + t, t => t * m, t => t * m + m - 1].forEach(f => { for (let t = 0; t < m; t++) { const a = f(t); Nm.setXYZ(q_++, Nm.getX(a), Nm.getY(a), Nm.getZ(a)); } });
      P.d = d; g.setIndex(trier(P, I)); return placer(g, d);
    }
    // la place de chaque point sur la carte de la falaise
    function placer(g, d) { if (!vraie) return g; if (o.domaine) { const P = g.attributes.position, E = new Float32Array(P.count); for (let i = 0; i < P.count; i++) E[i] = Math.min(20, o.domaine(d.x + P.getX(i), d.z + P.getZ(i))); g.setAttribute('aE', new T.BufferAttribute(E, 1)); } const P = g.attributes.position, n = P.count, F4 = new Float32Array(n * 4), r = [0, 0, 0, 0], c = [100, 100].map((v, i) => v + (i ? d.z : d.x)); Z.falaise(c[0], c[1], r); const loin = r[1] < 0 || r[1] > 900;
      if (!loin) for (let i = 0; i < n; i++) { Z.falaise(d.x + P.getX(i), d.z + P.getZ(i), r); F4[i * 4] = r[0]; F4[i * 4 + 1] = r[1]; F4[i * 4 + 2] = r[2]; F4[i * 4 + 3] = r[3]; } g.setAttribute('aF', new T.BufferAttribute(F4, 4)); return g; }
    // o.sansDalle(d) : là où le jeu a déjà son propre sol (la ville), ni terrain ni végétation
    const dalles = J.dalles.map((d, k) => ({ d, k, cx: d.x + 100, cz: d.z + 100, mesh: null, pas: 0, veg: null, loin: null })).filter(x => !(o.sansDalle && o.sansDalle(x.d)));
    function poser(x, pas) {
      if (x.pas === pas) return; if (!x.geo) x.geo = {}; const g = x.geo[pas] || (x.geo[pas] = geoDalle(x.k, pas));
      if (sobre) for (const k in x.geo) if (+k !== pas && +k !== 10) { x.geo[k].dispose(); delete x.geo[k]; }
      if (!x.mesh) { x.mesh = new T.Mesh(g, matT[x.d.planche]); x.mesh.position.set(x.d.x, 0, x.d.z); x.mesh.receiveShadow = true; groupe.add(x.mesh); } else x.mesh.geometry = g; x.pas = pas;
    }
    dalles.forEach(x => poser(x, 10));
    // ---- le relief lointain (25 m), derrière les dalles fines
    if (o.loin) { const L_ = o.loin, m = L_.l, h = L_.h, P = new Float32Array(m * h * 3), UV = new Float32Array(m * h * 2), I = [];
      for (let j = 0; j < h; j++) for (let i = 0; i < m; i++) { const n = j * m + i; P[n * 3] = L_.x + (i + .5) * L_.pas; P[n * 3 + 1] = L_.relief[n] / 4; P[n * 3 + 2] = L_.z + (j + .5) * L_.pas; UV[n * 2] = (i + .5) / m; UV[n * 2 + 1] = (j + .5) / h; }
      for (let j = 0; j < h - 1; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i; if (Math.max(P[a * 3 + 1], P[a * 3 + 4], P[(a + m) * 3 + 1], P[(a + m) * 3 + 4]) < -5) continue; if (Math.min(P[a * 3 + 1], P[a * 3 + 4], P[(a + m) * 3 + 1], P[(a + m) * 3 + 4]) < -100) continue; I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
      /* les montagnes du fond : la normale vient du relief au pas de 5 m (o.loin.normales), la photo est ramenée à la lumière du bas, les remparts prennent la roche */
      let mat = new T.MeshLambertMaterial({ map: L_.photo });
      if (L_.normales) { L_.normales.flipY = false; L_.normales.anisotropy = ql ? 8 : 2; U.uLoN = { value: L_.normales };
        habille(mat, 'kwl-loin', ['varying vec2 vL;\n', 'vL=uv;'], 'uniform sampler2D uLoN;varying vec2 vL;vec3 kN;\n', `{vec3 t=texture2D(uLoN,vL).rgb*2.-1.;kN=normalize(vec3(t.r,max(.08,t.b),t.g));vec3 c=diffuseColor.rgb;float dc=length(vP-cameraPosition);
          float vert=smoothstep(.0,.03,c.g-c.r*.97),raide=1.-smoothstep(.50,.74,kN.y),f=lb(vP.xz*.09)*.55+lb(vP.xz*.27)*.45,banc=lb(vec2(vP.y*.05+lb(vP.xz*.004)*2.,1.3));
          c*=mix(1.,.60,vert)*mix(vec3(1.),vec3(.84,1.,.78),vert);c*=mix(1.,.55+.9*f,1.-smoothstep(2500.,6000.,dc)*.7);
          vec3 roc=mix(vec3(.052,.046,.040),vec3(.125,.108,.092),banc)*(.6+.8*f);diffuseColor.rgb=mix(c,mix(roc,c*.8,.35+.5*smoothstep(.45,.7,f)*vert),raide*.85);}`);
        const av = mat.onBeforeCompile; mat.onBeforeCompile = x => { av(x); x.fragmentShader = x.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 g=normalize(mix(normalize(vNm),kN,.9));normal=normalize((viewMatrix*vec4(g,0.)).xyz);}'); }; }
      groupe.add(new T.Mesh(g, mat)); }
    // ---- chaussées et marquages
    const matR = habille(new T.MeshLambertMaterial({ color: 0xffffff }), 'kwl-route', ['attribute vec2 aR;attribute float aV;attribute vec2 aK;varying vec2 vR,vK;varying float vV;\n', 'vR=aR;vV=aV;vK=aK;'], 'varying vec2 vR,vK;varying float vV;\n',
      `{float x=vR.x,s=vR.y,w=floor(vV+.5)*3.5,fx=fwidth(x)*.7,fs=fwidth(s)*.7;
        vec3 c=vec3(.074,.071,.068)*(.90+.18*lb(vR*vec2(3.,.7)))*(.90+.20*lb(vR*vec2(.4,.02)));
        float pr=1.-smoothstep(.012,.05,max(fwidth(vR.x),fwidth(vR.y)));c*=mix(1.,.62+.76*lh(floor(vR*55.)),pr*.55);
        float roue=abs(fract((x+w*.5)/3.5)-.5)*3.5;c*=1.-.14*exp(-pow((roue-.85)/.3,2.))*step(abs(x),w*.5);
        // la piste cyclable a son propre enrobé, plus clair et plus lisse
        c=mix(c,vec3(.098,.092,.084)*(.92+.14*lb(vR*vec2(1.3,.4))),smoothstep(.4,.5,vK.x)*step(w*.5+1.2,x));
        /* IISR : rive de la bande d'arrêt T'4 (39 m peints, 13 m de vide, 22,5 cm), rive gauche continue, axes T1 (3 m, 10 m, 15 cm) ; T2 (3 m, 3,5 m) là où il n'y a pas de bande d'arrêt */
        float m52=mod(s,52.),rive=mix(1.-smoothstep(39.-fs,39.+fs,m52),1.-smoothstep(3.-fs,3.+fs,mod(s,6.5)),step(.5,vK.y));rive=mix(rive,mix(.75,.46,step(.5,vK.y)),smoothstep(2.,8.,fs));
        float bord=max(1.-smoothstep(.09,.09+fx,abs(x+w*.5)),(1.-smoothstep(.112,.112+fx,abs(x-w*.5)))*rive);
        float u=(x+w*.5)/3.5,dl=abs(u-floor(u+.5))*3.5,k=floor(u+.5);
        float tiret=(1.-smoothstep(.075,.075+fx,dl))*step(.5,k)*step(k,floor(vV+.5)-.5)*(1.-smoothstep(1.5-fs,1.5+fs,abs(mod(s,13.)-6.5)));
        tiret=mix(tiret,tiret*.6,smoothstep(2.,8.,fs));float use=.78+.22*lb(vR*vec2(9.,5.));
        diffuseColor.rgb=mix(c,vec3(.60,.605,.59)*use,clamp(max(bord,tiret),0.,1.))*(1.-.35*uPluie);}`);
    Z.routes.forEach((r, q) => {
      for (let a = 0; a < r.n - 1; a += 150) {
        const b = Math.min(r.n - 1, a + 150), P = [], A = [], V = [], K2 = [], I = [];
        for (let i = a; i <= b; i++) { const [g, d] = Z.bords(r, i); [g, g / 2, 0, d / 2, d].forEach(off => { const p = Z.chaussee(q, i, off); P.push(p[0], p[1], p[2]); A.push(off, r.s[i]); V.push(r.voies[i]); K2.push(Z.piste(q, r.s[i]), q === 1 && r.s[i] > 7990 && r.s[i] < 13600 ? 1 : 0); }); }
        for (let i = 0; i < b - a; i++) for (let k = 0; k < 4; k++) { const n = i * 5 + k; I.push(n, n + 1, n + 5, n + 1, n + 6, n + 5); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aR', new T.Float32BufferAttribute(A, 2)); g.setAttribute('aV', new T.Float32BufferAttribute(V, 1)); g.setAttribute('aK', new T.Float32BufferAttribute(K2, 2)); g.setIndex(I); g.computeVertexNormals();
        const m = new T.Mesh(g, matR); m.receiveShadow = true; groupe.add(m);
      }
    });
    // entre les deux sens, là où les chaussées se touchent presque : le terre-plein en béton (la photo aérienne y montrait des voitures ou la mer)
    if (Z.routes.length > 1) { const r = Z.routes[0], P = [], I = []; let av = false;
      for (let i = 0; i < r.n; i++) { const v = Z.terrePlein(i); let ok = false;
        if (v) { const [a, b] = v; { ok = true; P.push(a[0], a[1] - .05, a[2], b[0], b[1] - .05, b[2]); const n = P.length / 3; if (av) I.push(n - 4, n - 2, n - 3, n - 3, n - 2, n - 1); } }
        av = ok; }
      if (I.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, habille(new T.MeshLambertMaterial({ color: 0x8b867b, side: T.DoubleSide }), 'kwl-tpc', [], '', 'diffuseColor.rgb*=.7+.5*lb(vP.xz*.8)*lb(vP.xz*.11+3.);')); m.receiveShadow = true; groupe.add(m); } }
    // marques peintes : « BUS » sur la voie de droite, vélo et chevrons sur la bande d'arrêt (places : J.sol)
    { const toile = (l, h, f) => { const c = document.createElement('canvas'); c.width = l; c.height = h; const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = 'rgba(222,224,218,.92)'; f(g); const t = new T.CanvasTexture(c); t.anisotropy = 8; return new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); };
      const M = { BUS: [toile(256, 512, g => { g.font = '600 150px sans-serif'; g.textAlign = 'center'; g.translate(128, 256); g.scale(.74, 2.7); g.fillText('BUS', 0, 54); }), new T.PlaneGeometry(2.1, 4.2).rotateX(-Math.PI / 2), 0],
        VELO: [toile(256, 512, g => { g.lineWidth = 11; g.beginPath(); g.arc(74, 170, 42, 0, 7); g.moveTo(224, 170); g.arc(182, 170, 42, 0, 7); g.moveTo(74, 170); g.lineTo(106, 104); g.lineTo(166, 104); g.lineTo(122, 170); g.lineTo(74, 170); g.moveTo(122, 170); g.lineTo(100, 86); g.moveTo(84, 86); g.lineTo(116, 86); g.moveTo(182, 170); g.lineTo(158, 78); g.lineTo(178, 72); g.stroke(); g.lineWidth = 30; for (const y of [270, 350]) { g.beginPath(); g.moveTo(24, y + 92); g.lineTo(128, y + 20); g.lineTo(232, y + 92); g.stroke(); } }), new T.PlaneGeometry(1.35, 2.7).rotateX(-Math.PI / 2), 1] };
      for (const [q, s, g] of J.sol || []) { const w = Z.point(q, s).voies * VOIE / 2, p = Z.point(q, s, g === 'BUS' ? w - VOIE / 2 : w + 1.25), m = new T.Mesh(M[g][1], M[g][0]); m.position.set(p.x, p.y + .025, p.z); m.rotation.y = Math.atan2(-p.tx, -p.tz); m.receiveShadow = true; groupe.add(m); } }
    // ---- modèles répétés
    const piece = n => { let m = null; o.modele.traverse(e => { if (!m && e.isMesh && (e.name === n || e.parent && e.parent.name === n)) m = e; }); return m; };
    const lots = new Map(), D = new T.Object3D();
    function mettre(nom, x, y, z, yaw, sx, sy, sz, rx, rz) {
      const cle = nom + '|' + Math.floor(x / 600) + '|' + Math.floor(z / 600); if (!lots.has(cle)) lots.set(cle, { nom, L: [] });
      D.position.set(x, y, z); D.rotation.set(rx || 0, yaw, rz || 0, 'YXZ'); D.scale.set(sx || 1, sy || 1, sz || 1); D.updateMatrix(); lots.get(cle).L.push(D.matrix.clone());
    }
    function bordure(nom, q, cote, garde, ou) {   // modules de 4 m le long d'un bord : cote +1 à droite, -1 à gauche
      const r = Z.routes[q];
      for (let s = 0; s + 4 <= r.long; s += 4) {
        const i = Z.point(q, s + 2).i, b = Z.bords(r, i), off = ou ? ou({ w: r.voies[i] * VOIE / 2 }) : cote > 0 ? b[1] : b[0], A = Z.point(q, cote > 0 ? s + 4 : s, off), B = Z.point(q, cote > 0 ? s : s + 4, off);
        if (!garde(r, i, A) || dansVoie(q, A) || dansVoie(q, B)) continue; const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz);
        mettre(nom, A.x, A.y - .03, A.z, Math.atan2(dx, dz), 1, 1, L / 4, -Math.atan2(B.y - A.y, L), 0);
      }
    }
    /* aucune barrière au milieu des voies de l'autre sens, là où les deux chaussées se rejoignent */
    const dansVoie = (q, p) => { const a = autre(q, p.x, p.z); if (!a) return false; const r = Z.routes[a.q]; return a.d < r.voies[a.i] * 1.75 - .35 && Math.abs(r.y[a.i] - p.y) < 1.5; };
    const autre = (q, x, z) => Z.routes.length > 1 ? Z.proche(x, z, 1 - q, 24) : null;
    Z.routes.forEach((r, q) => {
      // côté droit : le genre de chaque barrière est relevé sur les photos (J.bords, outils/kwfx-littoral/signalisation.py)
      const B_ = (J.bords || []).find(b => b.q === q && b.cote === 1), genre = s => { const e = B_ && B_.L.find(e => s >= e[1] && s < e[2]); return e ? e[0] : null; };
      const pour = (...G) => (r_, i) => G.includes(genre(r_.s[i])), bord = (noms, ...G) => noms.forEach(n => bordure(n, q, 1, pour(...G)));
      bord(['bv-beton', 'bv-acier'], 'viaduc'); bord(['gp-beton', 'gp-acier'], 'piste'); bord(['muret-bord'], 'muret-bord', 'gabion-bas', 'gabion-haut'); bord(['gba-bloc', 'gba-lisse'], 'gba'); bord(['gs-acier'], 'glissiere');
      // le séparateur entre les voies et la piste cyclable
      bordure('separateur', q, 1, (r_, i) => Z.piste(q, r_.s[i]) > .97, r_ => r_.w + .72);
      // gabions : hauts de 3 m au pied de la falaise, bas et surmontés d'une clôture sur la digue
      const derriere = (nom, G, off, h, y, pas) => { for (let s = 0; s + 4 <= r.long; s += pas || 4) { if (genre(s + 2) !== G || genre(Math.max(0, s - 1)) !== G) continue; const b = Z.bords(r, Z.point(q, s + 2).i)[1] + off, A = Z.point(q, s + 4, b), B = Z.point(q, s, b), dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz); if (autre(q, A.x, A.z) && autre(q, A.x, A.z).d < 9) continue; mettre(nom, A.x, A.y + y, A.z, Math.atan2(dx, dz), 1, h, L / 4, -Math.atan2(B.y - A.y, L), 0); } };
      derriere('gabion', 'gabion-haut', 1.5, 3.6, -.6); derriere('gabion', 'gabion-haut', 2.4, 1.1, 3.0);
      derriere('gabion', 'gabion-bas', 6.4, 1.6, -.6); derriere('cloture', 'gabion-bas', 6.9, 1, 1.0);
      for (const [q2, a2, b2] of J.filets || []) if (q2 === q) for (let s = a2; s < b2; s += 5) { const p = Z.point(q, s, Z.bords(r, Z.point(q, s).i)[1] + 3.2); mettre('filet', p.x, p.y + 4, p.z, Math.atan2(p.tx, p.tz) + Math.PI); }
      // côté gauche : le muret central quand l'autre sens est tout près
      bordure('muret', q, -1, (r_, i, p) => { const a = autre(q, p.x, p.z); return q === 0 ? !!a && a.d < 22 : !!a && a.d > 14 && a.d < 22; });
    });
    // arbre des grands ponts
    Z.ponts.forEach(p => {
      if (p.genre === 'petit') return;
      const src = piece('travee'); const coupes = [0, ...p.piles, p.long];
      for (let k = 0; k < coupes.length - 1; k++) {
        const g = src.geometry.clone(), P = g.attributes.position, a = coupes[k], L = coupes[k + 1] - a;
        for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), t = P.getZ(i), c = Z.surPont(p, a + t / 120 * L), ep = p.genre === 'chaloupe' && y < -1.2 ? -1.2 + (y + 1.2) * (2.25 / Math.max(2.6, 6.1)) : y; P.setXYZ(i, c.x + c.tz * x, c.y + ep, c.z - c.tx * x); }
        g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); const m = new T.Mesh(g, src.material.clone()); m.material.side = T.DoubleSide; m.material.flatShading = true; m.castShadow = true; m.receiveShadow = true; groupe.add(m);
      }
      p.piles.forEach(s => { const c = Z.surPont(p, s), yaw = Math.atan2(c.tx, c.tz), viaduc = p.genre === 'viaduc', sous = c.y - (viaduc ? 7.3 : 3.45);
        if (viaduc) { mettre('embase', c.x, 0, c.z, yaw); const bas = 3.5, haut = sous - 6; if (haut > bas) mettre('fut', c.x, bas, c.z, yaw, 1, haut - bas, 1); mettre('chevetre', c.x, sous, c.z, yaw); }
        else mettre('fut', c.x, -2, c.z, yaw, 1.4, sous + 2, .8); });
    });
    // ---- signalisation : supports modelés dans Blender, faces dessinées ici d'après les panneaux lus sur les photos (J.signes)
    if (J.signes) {
      const faces = new Map(), dosM = new T.MeshLambertMaterial({ color: 0x8d9294, side: T.DoubleSide });
      const face = (cle, l, h, f) => { if (!faces.has(cle)) { const e = Math.min(256 / Math.min(l, h), 1024 / Math.max(l, h)), c = document.createElement('canvas'); c.width = Math.round(l * e); c.height = Math.round(h * e); const g = c.getContext('2d'); g.scale(c.width / l, c.height / h); g.textAlign = 'center'; g.textBaseline = 'middle'; f(g); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; faces.set(cle, { mat: new T.MeshLambertMaterial({ map: t, alphaTest: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .10 }), geo: new T.PlaneGeometry(l, h) }); } return faces.get(cle); };
      const txt = (g, t, x, y, px, it, max) => { g.font = (it ? 'italic ' : '') + '600 ' + px + 'px "Arial Narrow","Helvetica Neue",Arial,sans-serif'; g.fillText(t, x, y, max); };
      const cadre = (g, l, h, fond, trait, r = .06, y = 0) => { g.fillStyle = trait; g.beginPath(); g.roundRect(0, y, l, h, r); g.fill(); g.fillStyle = fond; g.beginPath(); g.roundRect(.03, y + .03, l - .06, h - .06, r); g.fill(); };
      const ROUGE = '#b8202a', BLEU = '#1c4f9c', VERT = '#00713f', BLANC = '#ecebe4', NOIR = '#16181a';
      const DESSIN = {
        disque: (g, t) => { const c = .425; g.beginPath(); g.arc(c, c, c, 0, 7); if (t === 'velo' || t === 'bus') { g.fillStyle = BLANC; g.fill(); g.beginPath(); g.arc(c, c, .40, 0, 7); g.fillStyle = BLEU; g.fill(); g.strokeStyle = g.fillStyle = BLANC;
              if (t === 'bus') { g.beginPath(); g.roundRect(.14, .29, .57, .24, .04); g.fill(); for (const x of [.27, .58]) { g.beginPath(); g.arc(x, .54, .05, 0, 7); g.fill(); } g.fillStyle = BLEU; for (let i = 0; i < 5; i++) g.fillRect(.18 + i * .1, .33, .075, .085); }
              else { g.lineWidth = .028; g.beginPath(); g.arc(.27, .49, .1, 0, 7); g.moveTo(.68, .49); g.arc(.58, .49, .1, 0, 7); g.moveTo(.27, .49); g.lineTo(.35, .33); g.lineTo(.52, .33); g.lineTo(.42, .49); g.lineTo(.27, .49); g.moveTo(.42, .49); g.lineTo(.34, .29); g.moveTo(.29, .29); g.lineTo(.38, .29); g.moveTo(.58, .49); g.lineTo(.51, .26); g.lineTo(.57, .25); g.stroke(); } return; }
            g.fillStyle = ROUGE; g.fill(); g.beginPath(); g.arc(c, c, .31, 0, 7); g.fillStyle = BLANC; g.fill(); g.fillStyle = g.strokeStyle = NOIR;
            if (t === 'gauche-interdit') { g.lineWidth = .06; g.beginPath(); g.moveTo(.52, .60); g.quadraticCurveTo(.54, .38, .36, .36); g.stroke(); g.beginPath(); g.moveTo(.38, .27); g.lineTo(.22, .36); g.lineTo(.38, .45); g.fill(); g.strokeStyle = ROUGE; g.lineWidth = .05; g.beginPath(); g.moveTo(.20, .20); g.lineTo(.65, .65); g.stroke(); } else txt(g, t, c, c + .02, .38); },
        rafale: g => { g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = ROUGE; g.lineWidth = .06; g.beginPath(); g.moveTo(.5, .05); g.lineTo(.96, .84); g.lineTo(.04, .84); g.closePath(); g.fill(); g.stroke(); g.fillStyle = BLANC; g.beginPath(); g.moveTo(.5, .23); g.lineTo(.80, .75); g.lineTo(.20, .75); g.closePath(); g.fill();
            g.strokeStyle = g.fillStyle = NOIR; g.lineWidth = .02; g.beginPath(); g.moveTo(.64, .72); g.lineTo(.64, .46); g.stroke(); g.beginPath(); g.moveTo(.64, .46); g.lineTo(.40, .50); g.lineTo(.40, .56); g.lineTo(.64, .57); g.fillStyle = ROUGE; g.fill(); g.fillStyle = BLANC; g.fillRect(.47, .47, .05, .12); g.fillRect(.56, .46, .04, .12); },
        voies: g => { cadre(g, 1.5, 1.5, BLEU, BLANC, .1); g.strokeStyle = g.fillStyle = BLANC; g.lineWidth = .1; for (const [x, y] of [[.27, .25], [.58, .25], [.88, .25]]) { g.beginPath(); g.moveTo(x, 1.3); g.lineTo(x, y + .14); g.stroke(); g.beginPath(); g.moveTo(x - .11, y + .17); g.lineTo(x, y - .02); g.lineTo(x + .11, y + .17); g.fill(); } g.beginPath(); g.moveTo(.88, .86); g.lineTo(1.2, .72); g.stroke(); g.beginPath(); g.moveTo(1.16, .60); g.lineTo(1.38, .64); g.lineTo(1.23, .82); g.fill(); g.fillStyle = BLANC; g.fillRect(.74, .50, .28, .09); },
        retreci: g => { cadre(g, 1.05, 1.05, BLEU, BLANC, .08); g.strokeStyle = g.fillStyle = BLANC; g.lineWidth = .075; for (const x of [.55, .80]) { g.beginPath(); g.moveTo(x, .92); g.lineTo(x, .28); g.stroke(); g.beginPath(); g.moveTo(x - .08, .30); g.lineTo(x, .14); g.lineTo(x + .08, .30); g.fill(); } g.beginPath(); g.moveTo(.25, .92); g.lineTo(.25, .66); g.lineTo(.46, .42); g.stroke(); },
        viaduc: g => { cadre(g, 2.6, 1.5, '#1d1916', BLANC, .06); g.fillStyle = BLANC; txt(g, 'viaduc du', 1.3, .36, .38, 1, 2.3); txt(g, 'Littoral', 1.3, .78, .38, 1, 2.3); txt(g, 'long. 5409 m', 1.3, 1.2, .28, 1, 2.3); },
        'saint-denis': g => { g.fillStyle = ROUGE; g.fillRect(1.1, 0, .8, .42); g.fillStyle = BLANC; txt(g, 'N 1', 1.5, .22, .32); cadre(g, 3, .85, VERT, BLANC, .06, .48); g.fillStyle = BLANC; txt(g, 'S\u1d57 DENIS', 1.15, .92, .46, 0, 1.9); txt(g, '8', 2.65, .92, .46); },
        chaloupe: g => { cadre(g, 3, .72, BLANC, NOIR); cadre(g, 3, 1.1, BLANC, NOIR, .06, .78); cadre(g, 3, .6, BLANC, NOIR, .06, 1.94); g.fillStyle = NOIR; g.strokeStyle = NOIR; g.lineWidth = .035; g.beginPath(); g.roundRect(.2, .15, .95, .42, .2); g.stroke(); txt(g, '1', .86, .37, .34); g.lineWidth = .05; g.beginPath(); g.moveTo(.42, .5); g.lineTo(.42, .24); g.moveTo(.46, .44); g.lineTo(.62, .24); g.stroke(); txt(g, '640 m', 2.35, .37, .32, 1); txt(g, 'LA GRANDE', 1.75, 1.10, .36, 1, 2.1); txt(g, '-CHALOUPE', 1.75, 1.54, .36, 1, 2.1); txt(g, 'Lazaret', 1.35, 2.25, .34, 1); g.fillStyle = '#6b4632'; g.fillRect(.18, 1.16, .34, .34); g.fillRect(.18, 2.07, .34, .34); },
        n6: (g, t, dist) => { g.fillStyle = ROUGE; g.fillRect(1.0, 0, .8, .44); g.fillStyle = BLANC; txt(g, 'N 6', 1.4, .23, .32); cadre(g, 2.8, 1.1, BLANC, NOIR, .06, .5); cadre(g, 2.8, .66, BLANC, NOIR, .06, 1.66); cadre(g, 2.8, 1.55, BLANC, NOIR, .06, 2.38); g.fillStyle = NOIR; txt(g, 'S\u1d57 DENIS', .95, .83, .38, 0, 1.5); txt(g, '-AUTRES QUARTIERS', 1.5, 1.28, .28, 1, 2.45); txt(g, 'BELLEPIERRE', 1.4, 2.0, .38, 0, 2.5); txt(g, 'C.H.U.', 1.65, 2.74, .38, 1); g.fillStyle = ROUGE; g.fillRect(.86, 2.70, .32, .1); g.fillRect(.97, 2.59, .1, .32); g.fillStyle = NOIR; fleche(g, 1.4, 3.08); if (dist) txt(g, dist, 2.3, 3.7, .26, 1); },
        n1: (g, t, dist) => { g.fillStyle = ROUGE; g.fillRect(1.25, 0, .8, .44); g.fillStyle = BLANC; txt(g, 'N 1', 1.65, .23, .32); cadre(g, 3.3, 1.35, VERT, BLANC, .06, .5); cadre(g, 3.3, .66, BLANC, NOIR, .06, 1.91); cadre(g, 3.3, .66, BLANC, NOIR, .06, 2.63); cadre(g, 3.3, 1.6, BLANC, NOIR, .06, 3.35); g.fillStyle = BLANC; txt(g, 'S\u1d57 ANDR\u00c9', 1.65, .88, .42); txt(g, 'S\u1d57 DENIS-CENTRE', 1.65, 1.44, .40, 0, 3); g.fillStyle = NOIR; txt(g, 'S\u1d57\u1d49 MARIE', 1.65, 2.25, .38); txt(g, 'ROLAND GARROS', 1.85, 2.97, .36, 1, 2.6); g.strokeStyle = NOIR; g.lineWidth = .035; g.strokeRect(.2, 2.80, .34, .32); txt(g, 'Le Barachois', 1.65, 3.68, .32, 1); fleche(g, 1.65, 4.0); if (dist) txt(g, dist, 2.75, 4.7, .26, 1); },
        ravine: g => { g.fillStyle = ROUGE; g.fillRect(1.6, 0, .8, .44); g.fillStyle = BLANC; txt(g, 'N 1', 2, .23, .32); cadre(g, 4, .8, VERT, BLANC, .06, .5); cadre(g, 4, 1.9, BLANC, NOIR, .06, 1.36); g.fillStyle = BLANC; txt(g, 'S\u1d57 DENIS', 2, .92, .42); g.fillStyle = NOIR; txt(g, 'RAVINE \u00c0 MALHEUR', 2, 1.70, .34, 1, 3.7); txt(g, 'CAMP MAGLOIRE', 2, 2.12, .34, 1, 3.7); fleche(g, .6, 2.4); fleche(g, 3.4, 2.4); },
        mairie: g => { cadre(g, 2.7, 1.6, BLANC, NOIR); g.fillStyle = NOIR; txt(g, 'H\u00f4tel de Ville', 1.35, .42, .36, 1, 2.4); fleche(g, 1.35, .75); },
        sous: (g, t) => { cadre(g, .85, t === 'fleche' ? .5 : .36, BLANC, NOIR, .05); g.fillStyle = NOIR; if (t === 'fleche') { g.strokeStyle = NOIR; g.lineWidth = .05; g.beginPath(); g.moveTo(.28, .12); g.lineTo(.55, .36); g.stroke(); g.beginPath(); g.moveTo(.63, .43); g.lineTo(.42, .40); g.lineTo(.59, .23); g.fill(); } else txt(g, t, .425, .19, .22, 0, .72); },
        rs: (g, t) => { cadre(g, 1, .95, BLANC, NOIR, .05); g.fillStyle = NOIR; txt(g, 'RISQUE', .5, .21, .23, 0, .85); txt(g, 'RAFALE', .5, .47, .23, 0, .85); if (t) txt(g, '\u2191 ' + t + ' \u2191', .5, .76, .23, 0, .85); }
      };
      function fleche(g, x, y) { g.fillRect(x - .07, y, .14, .28); g.beginPath(); g.moveTo(x - .26, y + .22); g.lineTo(x, y + .52); g.lineTo(x + .26, y + .22); g.lineTo(x, y + .36); g.fill(); }
      const TAILLE = { disque: [.85, .85], rafale: [1, .9], voies: [1.5, 1.5], retreci: [1.05, 1.05], viaduc: [2.6, 1.5], 'saint-denis': [3, 1.35], chaloupe: [3, 2.56], n6: [2.8, 3.95], n1: [3.3, 4.97], ravine: [4, 3.28], mairie: [2.7, 1.6], sous: [.85, .36], rs: [1, .95] };
      // une face vers le conducteur (qui arrive par l'arrière), son dos gris
      function panneau(p, nom, t, off, y, dist) { let [l, h] = TAILLE[nom]; if (nom === 'sous' && t === 'fleche') h = .5; const F_ = face(nom + '|' + (t || '') + '|' + (dist || ''), l, h, g => DESSIN[nom](g, t, dist)), a = Math.atan2(-p.tx, -p.tz), x = p.x + p.tz * -off, z = p.z - p.tx * -off;
        const m = new T.Mesh(F_.geo, F_.mat); m.position.set(x - p.tx * .15, p.y + y, z - p.tz * .15); m.rotation.y = a; m.castShadow = true; groupe.add(m); const dm = dosM.clone(); dm.alphaMap = null; dm.map = F_.mat.map; dm.alphaTest = .5; dm.color.setHex(0x9aa0a3); dm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\ndiffuseColor.a*=texture2D(map,vMapUv).a;\n#endif'); }; dm.customProgramCacheKey = () => 'kwl-dos'; const d_ = new T.Mesh(F_.geo, dm); d_.position.set(x - p.tx * .125, p.y + y, z - p.tz * .125); d_.rotation.y = a; groupe.add(d_); return h; }
      for (const S of J.signes) { const r = Z.routes[S.q], i = Z.point(S.q, S.s).i, b = Z.bords(r, i), w = r.voies[i] * VOIE / 2, enPiste = Z.piste(S.q, S.s) > .5, bas = r.pont[i] || enPiste ? .74 : .5, off = S.cote < 0 ? b[0] - .3 : enPiste ? w + .99 : b[1] + .36, p = Z.point(S.q, S.s, off), yaw = Math.atan2(p.tx, p.tz), P0 = Z.point(S.q, S.s, 0); P0.y = p.y;
        const pied = (nom, haut) => mettre(nom, p.x, p.y, p.z, yaw, 1, haut, 1);
        if (S.g === 'mat') { mettre('mat-viaduc', p.x - p.tz * .45, p.y, p.z + p.tx * .45, yaw); continue; }
        if (S.g === 'antenne') { mettre('mat-antenne', p.x - p.tz * .5, p.y, p.z + p.tx * .5, yaw); continue; }
        if (S.g === 'disque') { const hs = S.sous ? (S.sous === 'fleche' ? .5 : .36) : 0, y0 = bas + 1.35 + hs; pied('pied', y0 + .5); panneau(P0, 'disque', S.t, off, y0 + .425); if (S.sous) panneau(P0, 'sous', S.sous, off, y0 - .03 - hs / 2); continue; }
        if (S.g === 'rafale') { const y0 = bas + 1.9; pied('pied', y0 + .6); panneau(P0, 'rafale', '', off, y0 + .45); panneau(P0, 'rs', S.sous || '', off, y0 - .5); continue; }
        if (S.g === 'voies' || S.g === 'retreci') { const h = TAILLE[S.g][1], y0 = bas + 1.75; pied('gros-pied', y0 + .4); panneau(P0, S.g, '', off, y0 + h / 2); if (S.sous) panneau(P0, 'sous', S.sous, off, y0 - .22); continue; }
        if (S.g === 'viaduc' || S.g === 'saint-denis' || S.g === 'chaloupe') { const h = TAILLE[S.g][1], y0 = bas + (S.g === 'viaduc' ? 1.1 : 2.2); pied('gros-pied', y0 + h - .1); panneau(P0, S.g, '', off + .3, y0 + h / 2); continue; }
        const po = off + .55, Q = Z.point(S.q, S.s, po);
        if (S.g === 'potence') { mettre('potence', Q.x, p.y, Q.z, yaw); panneau(P0, 'chaloupe', '', po - 5, 7.3); continue; }
        mettre('portique-vrai', Q.x, p.y, Q.z, yaw);
        if (S.g === 'portique-pmv') { const a = Z.point(S.q, S.s, po - 5.2), c = Z.point(S.q, S.s, po - 12); mettre('pmv', a.x - a.tx * .5, p.y + 7.9, a.z - a.tz * .5, yaw); mettre('caisson', c.x - c.tx * .5, p.y + 7.9, c.z - c.tz * .5, yaw, .72); }
        else if (S.g === 'portique-ravine') { panneau({ ...P0, x: P0.x - P0.tx * .3, z: P0.z - P0.tz * .3 }, 'ravine', '', po - 10.2, 8); panneau({ ...P0, x: P0.x - P0.tx * .3, z: P0.z - P0.tz * .3 }, 'mairie', '', po - 5.2, 7.6); }
        else { const D_ = { ...P0, x: P0.x - P0.tx * .3, z: P0.z - P0.tz * .3 }; panneau(D_, 'n6', '', po - 13, 7.9, S.dist); panneau(D_, 'n1', '', po - 9.6, 8.3, S.dist); } }
    }
    // accropodes : sur le talus côté mer des digues
    { let g = 0; Z.routes.forEach((r, q) => { for (let i = 0; i < r.n; i += 2) { if (r.pont[i]) continue; const dr = Z.bords(r, i)[1];
          for (const cote of [1, -1]) { let rive = null; for (let d = dr + 2; d < 45; d += 2) { const t = Z.terrain(r.x[i] - r.tz[i] * d * cote, r.z[i] + r.tx[i] * d * cote); if (t == null) break; if (t < -1) { rive = d; break; } } if (rive == null) continue;
            if (autre(q, r.x[i] - r.tz[i] * rive * cote, r.z[i] + r.tx[i] * rive * cote)) continue;
            for (let k = 0; k < 3; k++) { g++; const h = (g * .6180339887) % 1, d = rive - 7 + k * 2.4 + h, x = r.x[i] - r.tz[i] * d * cote + (h - .5) * 2, z = r.z[i] + r.tx[i] * d * cote + (((g * .381966) % 1) - .5) * 2, t = Z.terrain(x, z); if (t == null || t > r.y[i] - 1) continue; mettre('accropode', x, Math.max(-.2, t) + .5, z, g * 2.39996, 1, 1, 1, h * 3, g * 1.7 % 3); } } } }); }
    // gabions : des galets serrés dans leur grillage, calculés sur la face
    let gab_ = null; const matGab = m => gab_ || (gab_ = habille(new T.MeshLambertMaterial({ color: m.color }), 'kwl-gabion', [], '', `{vec3 n=abs(normalize(vNm));vec2 q=n.y>.6?vP.xz:vec2(dot(vP.xz,normalize(vec2(-vNm.z,vNm.x)+1e-4)),vP.y);vec2 g=q*7.5,i=floor(g);float d1=9.,d2=9.,id=0.;for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){vec2 c=i+vec2(float(a),float(b));vec2 h=vec2(lh(c),lh(c+7.3));float d=length((c+.15+.7*h-g)*vec2(1.,1.15));if(d<d1){d2=d1;d1=d;id=h.x;}else if(d<d2)d2=d;}
      float f=1.-smoothstep(.25,1.1,fwidth(g.x)+fwidth(g.y)),joint=smoothstep(.02,.24,d2-d1);diffuseColor.rgb*=mix(.72,(.50+.56*joint)*(.68+.60*id)*(1.05-.35*d1),f);vec2 w=abs(fract(q*10.)-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.21,.21),f*.45*step(.455,max(w.x,w.y))*(1.-smoothstep(15.,45.,length(vP-cameraPosition))));diffuseColor.rgb*=.85+.3*lb(q*.6);}`));
    o.modele.traverse(e => { if (e.isMesh && e.material.metalness) { e.material = e.material.clone(); e.material.metalness = 0; e.material.roughness = Math.max(.45, e.material.roughness); } }); // sans image d'environnement, un métal serait noir
    const sources = {};
    for (const { nom, L } of lots.values()) { const s = sources[nom] || (sources[nom] = piece(nom)); if (!s) continue; const m = new T.InstancedMesh(s.geometry, nom === 'gabion' ? matGab(s.material) : s.material, L.length); L.forEach((x, i) => m.setMatrixAt(i, x)); m.computeBoundingSphere(); m.castShadow = nom !== 'accropode'; m.receiveShadow = true; groupe.add(m); }
    // ---- végétation
    const feuil = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    feuil.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),.75));'); }; // la touffe s'éclaire comme une couronne
    const feuillage = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); let k = 0;
      for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = 56 * Math.sqrt((i + .5) / 90), x = 64 + r * Math.cos(a), y = 64 + r * Math.sin(a), h = (i * .6180339887) % 1, v = 150 + Math.round(105 * h);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.beginPath(); g.ellipse(x, y, 9 + 4 * h, 4.2 + 1.5 * h, a + h * 2.2, 0, 7); g.fill(); k++; }
      const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; })();
    feuil.map = feuillage; feuil.alphaTest = .42; const RAM = !!o.rameaux; if (RAM) { feuil.map = o.rameaux; feuil.alphaTest = .38; }
    const habillerFeuilles = (g, e) => { const n = g.attributes.position.count, uv = new Float32Array(n * 2), c = [[0, .5], [.5, 1], [1, .5], [.5, 0]], GR = RAM ? 1.35 : 1, case_ = [0, 5, 6][e % 3]; for (let i = 0; i < n; i++) { uv[i * 2] = RAM ? (case_ + .02 + .96 * c[i % 4][0]) / 8 : c[i % 4][0]; uv[i * 2 + 1] = c[i % 4][1]; } const P = g.attributes.position; for (let f = 0; f < n / 4; f++) { let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { x += P.getX(f * 4 + k) / 4; y += P.getY(f * 4 + k) / 4; z += P.getZ(f * 4 + k) / 4; } for (let k = 0; k < 4; k++) P.setXYZ(f * 4 + k, x + (P.getX(f * 4 + k) - x) * 1.55 * GR, y + (P.getY(f * 4 + k) - y) * 1.55 * GR, z + (P.getZ(f * 4 + k) - z) * 1.55 * GR); } g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g; };
    const touffes = [0, 1, 2].map(k => piece('arbuste' + k).geometry.clone());
    const alleger = g => { const P = g.attributes.position, C = g.attributes.color, p = [], c = [], I = []; let n = 0; for (let f = 0; f < P.count / 4; f += 11) { let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 4; k++) { cx += P.getX(f * 4 + k) / 4; cy += P.getY(f * 4 + k) / 4; cz += P.getZ(f * 4 + k) / 4; } for (let k = 0; k < 4; k++) { p.push(cx + (P.getX(f * 4 + k) - cx) * 2.7, cy + (P.getY(f * 4 + k) - cy) * 2.7, cz + (P.getZ(f * 4 + k) - cz) * 2.7); c.push(C.getX(f * 4 + k), C.getY(f * 4 + k), C.getZ(f * 4 + k)); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('color', new T.Float32BufferAttribute(c, 3)); q.setIndex(I); q.computeVertexNormals(); return q; };
    const lointaines = touffes.map(alleger).map((g, e) => habillerFeuilles(g, e)); touffes.forEach((g, e) => habillerFeuilles(g, e)); const teinte = new T.Color();
    // le choca vert (Furcraea foetida) des remparts : la plante faite dans Blender au labo des plantes (o.choca), accrochée aux parois
    function chocas(n, k0) {
      const M = [], T_ = Z.terrain, part = sobre ? .1 : .22;
      for (let k = 0; k < n; k++) { const q = k0 + k; if ((q * .7548776662) % 1 > part) continue; const px = Z.veg[q * 4] / 4, pz = Z.veg[q * 4 + 1] / 4;
        if (o.domaine && o.domaine(px, pz) <= 7) continue;
        const xa = T_(px - 2, pz), xb = T_(px + 2, pz), za = T_(px, pz - 2), zb = T_(px, pz + 2); if (xa == null || xb == null || za == null || zb == null) continue;
        const gx = (xb - xa) / 4, gz = (zb - za) / 4, p = Math.hypot(gx, gz); if (p < .9) continue;
        const dx = -gx / p, dz = -gz / p, x = px + dx * 1.2, z = pz + dz * 1.2, y = T_(x, z); if (y == null || y < 3 || Z.proche(x, z, null, 14)) continue;
        M.push([x, Math.max(y, Z.veg[q * 4 + 2] / 20 - 2.5), z, dx, dz, q]); }
      if (!M.length) return null;
      const m = new T.InstancedMesh(o.choca.geometry, o.choca.material, M.length), axe = new T.Vector3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), H = new T.Vector3(0, 1, 0);
      M.forEach(([x, y, z, dx, dz, q], i) => { const g = (q * .6180339887) % 1, l = o.choca.metres * (1.4 + .8 * g);
        axe.set(dz, 0, -dx); Q1.setFromAxisAngle(axe, .55 + .4 * g); Q2.setFromAxisAngle(H, q * 2.39996); D.position.set(x, y - .2, z); D.quaternion.multiplyQuaternions(Q1, Q2); D.scale.setScalar(l); D.updateMatrix(); m.setMatrixAt(i, D.matrix); });
      D.quaternion.identity(); m.computeBoundingSphere(); return m;
    }
    // vrai si la plante est sur une paroi et qu'on l'y retire : les trois quarts là où la pente est forte
    function nu(q) { const px = Z.veg[q * 4] / 4, pz = Z.veg[q * 4 + 1] / 4, T_ = Z.terrain, xa = T_(px - 2, pz), xb = T_(px + 2, pz), za = T_(px, pz - 2), zb = T_(px, pz + 2); if (xa == null || xb == null || za == null || zb == null) return false;
      const raide = Math.min(1, Math.max(0, (Math.hypot(xb - xa, zb - za) / 4 - .8) / .8)); return (q * .5698402909) % 1 < .78 * raide; }
    function plants(x, pres) {
      const n = x.d.veg; if (!n) return null; const k0 = Z.debutVeg[x.k], pas = pres ? (sobre ? 2 : 1) : (ql ? 2 : sobre ? 5 : 3), res = [];
      for (let e = 0; e < 3; e++) {
        const ids = []; for (let k = e; k < n; k += 3 * pas) if ((!o.domaine || o.domaine(Z.veg[(k0 + k) * 4] / 4, Z.veg[(k0 + k) * 4 + 1] / 4) > 7) && !(vraie && !o.nature && nu(k0 + k))) ids.push(k0 + k); if (!ids.length) continue;
        const m = new T.InstancedMesh(pres ? touffes[e] : lointaines[e], feuil, ids.length);
        ids.forEach((q, i) => { const px = Z.veg[q * 4] / 4, pz = Z.veg[q * 4 + 1] / 4, py = Z.veg[q * 4 + 2] / 20, h = Z.veg[q * 4 + 3] / 8, g = (q * .6180339887) % 1, l = Math.min(4, 1.5 + h * .4) * (.8 + .4 * g) * (pres && !sobre ? 1 : Math.sqrt(Math.min(3, pas)));
          // sur une paroi, un arbuste s'accroche : plus petit, enfoncé dans la pente, étalé vers le bas ; ce n'est pas une boule posée dans le vide
          let ex = 0, ez = 0, tenu = 1; if (vraie) { const T_ = Z.terrain, xa = T_(px - 2, pz), xb = T_(px + 2, pz), za = T_(px, pz - 2), zb = T_(px, pz + 2); if (xa != null && xb != null && za != null && zb != null) { const gx = (xb - xa) / 4, gz = (zb - za) / 4, p_ = Math.hypot(gx, gz), k = Math.min(1, Math.max(0, (p_ - 1.1) / 1.6)); if (k > 0) { ex = gx / p_ * k; ez = gz / p_ * k; tenu = 1 - .5 * k; } } }
          D.position.set(px + (g - .5) * 2 + ex * 1.3, py - .35 - (1 - tenu) * 1.2, pz + (((q * .381966) % 1) - .5) * 2 + ez * 1.3); D.rotation.set(0, q * 2.39996, 0); D.scale.set(l * tenu, Math.max(.9, h * 1.05) * tenu, l * tenu); D.updateMatrix(); m.setMatrixAt(i, D.matrix);
          // la teinte vient de la photo ; ramenée vers le vert quand la photo voit le rocher ou un toit à travers
          const cr = Z.teintes[q * 3], cv = Z.teintes[q * 3 + 1], cb = Z.teintes[q * 3 + 2], lum = Math.min(1, 95 / Math.max(40, (cr + cv + cb) / 3)), vert = Math.max(0, Math.min(1, (cv - (cr + cb) / 2) / 18));
          const f = .35 + .4 * vert, rr = cr * lum * f + (52 + 30 * g) * (1 - f), rv = cv * lum * f + (88 + 34 * g) * (1 - f), rb = cb * lum * f + 30 * (1 - f);
          m.setColorAt(i, (RAM ? teinte.setRGB(Math.min(rr, rv * .92) / 255, rv / 255, Math.min(rb, rv * .62) / 255, T.SRGBColorSpace) : teinte.setRGB(rr / 255, rv / 255, rb / 255, T.SRGBColorSpace)).multiplyScalar(RAM ? 1.12 + .5 * (((q * .7548776662) % 1)) : 1.45)); });
        m.computeBoundingSphere(); res.push(m); groupe.add(m);
      }
      if (pres && o.choca && vraie) { const c = chocas(x.d.veg, k0); if (c) { res.push(c); groupe.add(c); } }
      return res;
    }
    // ---- cascades : l'eau suit la ravine ; forte après la pluie, un filet sinon (positions : BD TOPO ; débit : repère)
    // 31 déc. 2026 : roche mouillée et mousses autour de l'eau, filets qui se séparent, écume, embruns au pied
    const matC = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float uT,uEau;varying vec2 v;' + BRUIT + 'void main(){float ondule=(lb(vec2(v.y*.06,3.1))-.5)*.5;float u=v.x*2.-1.-ondule;float f=lb(vec2(v.x*9.,v.y*.16-uT*3.2))*.6+lb(vec2(v.x*23.,v.y*.6-uT*7.4))*.4;float large=mix(.62,.97,uEau);float coeur=1.-smoothstep(large*.18,large*.55,abs(u));float filets=(1.-smoothstep(large*.5,large,abs(u)))*smoothstep(.52,.72,lb(vec2(v.x*13.+ondule*4.,v.y*.045)));float a=max(coeur,filets*.85)*smoothstep(.02,.6,f)*mix(.86,.99,uEau);if(a<.02)discard;gl_FragColor=vec4(mix(vec3(.70,.79,.82),vec3(.97,.98,.99),smoothstep(.45,.8,f)),a);}' });
    const matH = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 v;' + BRUIT + 'void main(){float n=lb(vec2(v.x*6.,v.y*.11))*.65+lb(vec2(v.x*19.,v.y*.43))*.35;float bord=1.-smoothstep(.35,1.,abs(v.x*2.-1.)+(n-.5)*.9);float a=bord*.6;if(a<.03)discard;vec3 roche=vec3(.055,.062,.055),mousse=vec3(.07,.15,.035),vert=vec3(.14,.25,.05);vec3 c=mix(roche,mousse,smoothstep(.42,.58,n));c=mix(c,vert,smoothstep(.64,.8,n)*smoothstep(.2,.7,abs(v.x*2.-1.)));gl_FragColor=vec4(c,a);}' });
    const matE = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec2 v;void main(){v=uv;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);c.xy+=position.xy*s;gl_Position=projectionMatrix*c;}',
      fragmentShader: 'uniform float uT,uEau;varying vec2 v;' + BRUIT + 'void main(){vec2 q=v*2.-1.;float n=lb(q*2.6+vec2(0.,-uT*.9))*.6+lb(q*6.+vec2(uT*.4,-uT*1.7))*.4;float a=(1.-smoothstep(.15,1.,length(q)))*smoothstep(.25,.8,n)*mix(.3,.75,uEau);if(a<.02)discard;gl_FragColor=vec4(vec3(.90,.93,.95),a);}' });
    const pieds = [];
    (J.cascades || []).forEach(c => {
      const sortie = c.p.map((p, i) => { const a = c.p[Math.max(0, i - 1)], b = c.p[Math.min(c.p.length - 1, i + 1)]; return monte ? 2.8 * Math.min(1, Math.abs(a[2] - b[2]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)) : 0; }); // la paroi redécoupée avance de 2,5 m au plus : l'eau passe devant elle, sinon la roche la cache (31 déc. 2026)
      const ruban = (demi, retrait, mat, ordre) => { const P = [], UV = [], I = []; let s = 0;
        c.p.forEach((p, i) => { const a = c.p[Math.max(0, i - 1)], b = c.p[Math.min(c.p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * demi, nz = dx / L * demi; if (i) s += Math.hypot(p[0] - c.p[i - 1][0], p[1] - c.p[i - 1][1], p[2] - c.p[i - 1][2]);
          const e = 1.4 + sortie[i] - retrait, X = p[0] + dx / L * e, Y = p[2] + 1.3 + sortie[i] * .3 - retrait * .4, Z_ = p[1] + dz / L * e; P.push(X + nx, Y, Z_ + nz, X - nx, Y, Z_ - nz); UV.push(0, s, 1, s); if (i) { const n = i * 2; I.push(n - 2, n - 1, n, n - 1, n + 1, n); } });
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); const m = new T.Mesh(g, mat); m.renderOrder = ordre; groupe.add(m); };
      ruban(10, .6, matH, 2); ruban(7.5, 0, matC, 3);
      let bas = c.p[0]; for (const p of c.p) if (p[2] < bas[2]) bas = p;
      pieds.push(bas);
    });
    if (pieds.length) { const E = new T.InstancedMesh(new T.PlaneGeometry(1, 1), matE, pieds.length * 3), M = new T.Matrix4(); pieds.forEach((p, i) => [[0, 4, 0, 22], [5, 3, 2, 14], [-5, 9, -2, 16]].forEach(([a, h, b, t], k) => E.setMatrixAt(i * 3 + k, M.makeScale(t, t, t).setPosition(p[0] + a, p[2] + h, p[1] + b)))); E.frustumCulled = false; E.renderOrder = 4; groupe.add(E); }
    // ---- l'ancienne route au pied de la falaise, fermée depuis le viaduc (axe relevé sur la photo aérienne, outils/kwfx-littoral/ancienne.py) : posée sur le relief laser ; usure et marquages effacés dessinés
    if (J.ancienne) {
      const A = J.ancienne, W = A.larg / 2, NT = 9, P = [], UV = [], I = [], PP = [], PI = []; let s = 0, av = false, avP = false;
      for (let i = 0; i < A.x.length; i++) {
        const a = Math.max(0, i - 2), b = Math.min(A.x.length - 1, i + 2), dx = A.x[b] - A.x[a], dz = A.z[b] - A.z[a], L = Math.hypot(dx, dz) || 1, tx = dx / L, tz = dz / L; if (i) s += Math.hypot(A.x[i] - A.x[i - 1], A.z[i] - A.z[i - 1]);
        const base = Z.ancienneY && Z.ancienneY[i], pts = []; for (let k = 0; k < NT && base != null; k++) { const off = -W + 2 * W * k / (NT - 1), x = A.x[i] - tz * off, z = A.z[i] + tx * off, y = Z.terrain(x, z); if (y == null || Z.proche(x, z, null, 3)) break; pts.push([x, base, z, off]); }
        if (pts.length < NT) { av = avP = false; continue; }
        const o0 = P.length / 3; for (const q of pts) { P.push(q[0], q[1], q[2]); UV.push(q[3], s); }
        if (av) for (let k = 0; k < NT - 1; k++) { const n = o0 - NT + k, m = o0 + k; I.push(n, n + 1, m, n + 1, m + 1, m); } av = true;
        // muret côté mer (à gauche en allant vers Saint-Denis)
        const q = pts[0], o1 = PP.length / 3; PP.push(q[0], Math.min(q[1] - .3, (Z.terrain(q[0], q[2]) ?? q[1]) - .2), q[2], q[0], q[1] + .75, q[2]); if (avP) PI.push(o1 - 2, o1, o1 - 1, o1 - 1, o1, o1 + 1); avP = true;
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
      const matA = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      matA.onBeforeCompile = sh => { sh.vertexShader = 'varying vec2 vA;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=uv;'); sh.fragmentShader = 'varying vec2 vA;\n' + BRUIT + '\n' + sh.fragmentShader.replace('#include <color_fragment>', '{float o=vA.x,s=vA.y,n=lb(vA*.21),g=lb(vA*3.1),W=' + W.toFixed(2) + ';vec3 c=mix(vec3(.085,.083,.082),vec3(.15,.14,.125),n)*(.82+.36*g);float fis=1.-smoothstep(.0,.035,abs(lb(vA*.55)-.5));c*=1.-.5*fis;float l=1.-smoothstep(.07,.11,min(min(abs(abs(o)-(W-1.1)),abs(abs(o)-.25)),abs(abs(o)-3.6)+step(3.,mod(s,9.))));c=mix(c,vec3(.55,.54,.49),l*smoothstep(.3,.72,lb(vA*vec2(1.3,.35))));float bord=smoothstep(W-2.6,W,abs(o)+(n-.5)*2.2);c=mix(c,vec3(.23,.17,.11),bord*.8);float herbe=smoothstep(.62,.74,lb(vA*.8+7.))*max(bord,fis);c=mix(c,vec3(.09,.19,.04)*(.7+.6*g),herbe);diffuseColor.rgb=c;}'); };
      matA.customProgramCacheKey = () => 'kwl-ancienne';
      const route = new T.Mesh(g, matA); route.name = 'ancienne-route'; route.receiveShadow = true; groupe.add(route);
      const gm = new T.BufferGeometry(); gm.setAttribute('position', new T.Float32BufferAttribute(PP, 3)); gm.setIndex(PI); gm.computeVertexNormals(); const muret = new T.Mesh(gm, new T.MeshLambertMaterial({ color: 0x8d877a, side: T.DoubleSide })); muret.name = 'ancienne-muret'; groupe.add(muret);
    }
    // ---- la mer
    const matM = habille(new T.MeshPhongMaterial({ color: 0x114a63, specular: 0x8fb3c8, shininess: 70 }), 'kwl-mer', [], '',
      '{float h=lb(vP.xz*.045+vec2(uT*.11,uT*.05))+lb(vP.xz*.16-vec2(uT*.19,uT*.12))*.5;diffuseColor.rgb*=.8+.35*h;}');
    matM.userData.vague = 1;
    const avant = matM.onBeforeCompile; matM.onBeforeCompile = s => { avant(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec2 q=vP.xz;float t=uT;vec2 g=vec2(0.);for(int i=0;i<4;i++){float f=.09*pow(2.1,float(i));vec2 d=vec2(cos(float(i)*2.4),sin(float(i)*2.4));float ph=dot(q,d)*f+t*sqrt(9.8*f)+lb(q*f*.3)*3.;g+=d*cos(ph)*.11/(1.+float(i)*.35);}float att=1./(1.+length(vViewPosition)*.004);normal=normalize((viewMatrix*vec4(-g.x*att,1.,-g.y*att,0.)).xyz);}'); };
    const mer = new T.Mesh(new T.PlaneGeometry(60000, 60000).rotateX(-Math.PI / 2), matM); mer.position.y = MER; if (o.mer !== false) groupe.add(mer);
    let tour = 0;
    return {
      groupe, mer,
      regler(r) { if (r.pluie != null) { U.uPluie.value = r.pluie; U.uEau.value = Math.max(r.pluie, o.eau == null ? .5 : o.eau); } if (r.eau != null) U.uEau.value = r.eau; },
      maj(camera, t, tout) {
        U.uT.value = t || 0; const p = camera.position; mer.position.x = p.x; mer.position.z = p.z; let poses = 0;
        const P = ql ? [350, 1000, 2600] : sobre ? [130, 480, 1400] : [250, 700, 1800], V1 = ql ? 320 : sobre ? 160 : 220, V2 = ql ? 1600 : sobre ? 650 : 1000;
        const tri = dalles.map(x => [Math.hypot(x.cx - p.x, x.cz - p.z), x]).sort((a, b) => a[0] - b[0]);
        for (const [d, x] of tri) {
          const pas = d < P[0] ? 1 : d < P[1] ? 2 : d < P[2] ? 5 : 10;
          if (x.pas !== pas && (tout || poses < 3 || (x.geo && x.geo[pas]))) { if (!(x.geo && x.geo[pas])) poses++; poser(x, pas); }
          const pres = d < V1, moyen = d < V2;
          if (sobre) for (const [n, l] of [['veg', V1 + 200], ['loin', V2 + 250]]) if (x[n] && d > l) { x[n].forEach(m => { groupe.remove(m); m.dispose(); }); x[n] = null; }
          if (pres && !x.veg && (tout || poses < 5)) { x.veg = plants(x, true); poses++; }
          if (!pres && moyen && !x.loin && (tout || poses < 6)) { x.loin = plants(x, false); poses++; }
          if (x.veg) x.veg.forEach(m => m.visible = pres); if (x.loin) x.loin.forEach(m => m.visible = !pres && moyen || (pres && !x.veg));
        }
        tour++;
      },
      liberer() { for (const k of ['uFal', 'uCov', 'uRoc', 'uLoN']) if (U[k]) U[k].value.dispose(); for (const x of dalles) for (const k in x.geo) x.geo[k].dispose(); },
      total: dalles.length
    };
  }
  const API = { lire, creer, VOIE, BDG, BAU, version: '2.1' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else R.KwFX_LITTORAL = API;
})(typeof window !== 'undefined' ? window : globalThis);
