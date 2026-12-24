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
    // chaussées : dans le sens de circulation ; droite = (-tz, tx)
    const routes = J.routes.map(r => {
      const n = r.x.length, s = new Float64Array(n), tx = new Float32Array(n), tz = new Float32Array(n);
      for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(r.x[i] - r.x[i - 1], r.z[i] - r.z[i - 1]);
      for (let i = 0; i < n; i++) { const a = Math.max(0, i - 3), b = Math.min(n - 1, i + 3), dx = r.x[b] - r.x[a], dz = r.z[b] - r.z[a], L = Math.hypot(dx, dz) || 1; tx[i] = dx / L; tz[i] = dz / L; }
      return { x: r.x, y: Float32Array.from(r.y), z: r.z, voies: r.voies, pont: r.pont, n, s, tx, tz, long: s[n - 1] };
    });
    /* la chaussée passe devant le relief : les points du sol qui la dépassent dans son couloir descendent sous elle (24 déc. 2026, ils recouvraient des voies aux deux bouts) */
    { const RAB = J.pas * 1.5; routes.forEach(r => { for (let i = 0; i < r.n; i++) { if (r.pont[i]) continue; const R_ = r.voies[i] * 1.75 + 1.2 + RAB, y = r.y[i] - .45;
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
    const bords = (r, i) => { const w = r.voies[i] * VOIE / 2; return [-(w + BDG), w + BAU]; };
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
    // végétation : [x, z, y, hauteur] par plant, rangés dalle par dalle
    const vx = []; let n0 = 0; J.dalles.forEach(d => { vx.push(n0); n0 += d.veg; });
    return { J, N, routes, ponts, surPont, terrain, chaussee, bords, proche, sol, point, veg, teintes, debutVeg: vx, plants: n0, relief };
  }

  function creer(o) {
    const T = o.THREE, Z = o.zone, J = Z.J, N = Z.N, ql = o.qualite == null ? 1 : o.qualite, groupe = new T.Group(); o.scene.add(groupe);
    const U = { uT: { value: 0 }, uPluie: { value: 0 } };
    const BRUIT = '\nfloat lh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float lb(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x),f.y);}\n';
    const habille = (m, cle, sommet, tete, corps) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vP,vNm;\n' + (sommet[0] || '') + s.vertexShader.replace('#include <project_vertex>', 'vP=(modelMatrix*vec4(transformed,1.)).xyz;vNm=normalize(mat3(modelMatrix)*objectNormal);' + (sommet[1] || '') + '\n#include <project_vertex>'); s.fragmentShader = 'uniform float uT,uPluie;varying vec3 vP,vNm;\n' + BRUIT + tete + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + corps); }; m.customProgramCacheKey = () => cle; return m; };
    // ---- relief
    const matT = o.planches.map(t => habille(new T.MeshLambertMaterial({ map: t, side: T.DoubleSide }), 'kwl-sol', [], '',
      `{float pente=1.-smoothstep(.55,.78,normalize(vNm).y);if(pente>0.){vec3 c=diffuseColor.rgb;
        float a=(vP.x+vP.z)*.7;float pli=lb(vec2(a*.22,vP.y*.018))*.6+lb(vec2(a*.9,vP.y*.05))*.4;float banc=lb(vec2(a*.02,vP.y*.22));
        vec3 roc=mix(vec3(.050,.045,.040),vec3(.175,.150,.128),pli)*(.82+.36*banc);
        float ocre=smoothstep(.58,.78,lb(vec2(a*.012,vP.y*.022))*.7+lb(vec2(a*.06,vP.y*.1))*.3);roc=mix(roc,vec3(.23,.105,.042)*(.6+.7*pli),ocre*.8);
        float vert=smoothstep(.005,.045,c.g-c.r*.96)*.55+smoothstep(.52,.72,lb(vec2(a*.05,vP.y*.09))*.65+lb(vec2(a*.3,vP.y*.4))*.35)*.8;
        roc=mix(roc,mix(vec3(.030,.070,.018),vec3(.085,.140,.035),lb(vP.xz*.45+vP.y*.3)),clamp(vert,0.,.92));
        float grain=lb(vec2(a*2.6,vP.y*1.3))*.6+lb(vec2(a*7.,vP.y*5.))*.4;float fente=smoothstep(.72,.86,lb(vec2(a*.55,vP.y*.05)+lb(vec2(a*.1,vP.y*.3))*1.7));roc*=(.72+.56*grain)*(1.-.55*fente);
        diffuseColor.rgb=mix(c,roc,pente);}
        diffuseColor.rgb*=.86+.28*lb(vP.xz*1.4)*(1.-smoothstep(150.,600.,length(vP-cameraPosition)))+.14*smoothstep(150.,600.,length(vP-cameraPosition));}`));
    function geoDalle(k, pas) {
      const d = J.dalles[k], m = (N - 1) / pas + 1, P = new Float32Array((m * m + 4 * m) * 3), UV = new Float32Array((m * m + 4 * m) * 2), I = [], col = d.case % 5, lig = Math.floor(d.case / 5);
      /* les finesses lointaines ont des mailles larges : leurs points proches de la route passent aussi dessous */
      const haut = (i, j) => { const h = Z.relief[k * N * N + j * pas * N + i * pas] / 20; if (pas === 1) return h; const a = Z.proche(d.x + i * pas * J.pas, d.z + j * pas * J.pas, null, 5 + pas * J.pas * 1.2); if (!a) return h; const r = Z.routes[a.q]; return r.pont[a.i] ? h : Math.min(h, r.y[a.i] - .45); };
      const pose = (n, i, j, bas) => { P[n * 3] = i * pas * J.pas; P[n * 3 + 1] = haut(i, j) - bas; P[n * 3 + 2] = j * pas * J.pas; UV[n * 2] = (col + (.5 + i * pas * 399 / (N - 1)) / 400) / 5; UV[n * 2 + 1] = (lig + (.5 + j * pas * 399 / (N - 1)) / 400) / 5; };
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) pose(j * m + i, i, j, 0);
      for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i; I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
      const nGrille = I.length; let n = m * m; // une jupe cache les raccords entre finesses
      // au bord du couloir (pas de dalle voisine), la jupe descend jusqu'au niveau de la mer : pas de jour sous la crête
      [[t => [t, 0], 0, 100, -3], [t => [t, m - 1], 1, 100, 203], [t => [0, t], 1, -3, 100], [t => [m - 1, t], 0, 203, 100]].forEach(([f, sens, vx, vz]) => { const d0 = n, ouvert = Z.terrain(d.x + vx, d.z + vz) == null; for (let t = 0; t < m; t++) { const [i, j] = f(t); pose(n++, i, j, ouvert ? Math.max(6, Z.relief[k * N * N + j * pas * N + i * pas] / 20 + 4) : 6); } for (let t = 0; t < m - 1; t++) { const [i, j] = f(t), [i2, j2] = f(t + 1), a = j * m + i, b = j2 * m + i2, c = d0 + t, e = c + 1; if (sens) I.push(a, b, c, b, e, c); else I.push(a, c, b, b, c, e); } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(UV, 2));
      // les normales se calculent sans la jupe, sinon chaque bord de dalle fait un trait sombre
      g.setIndex(I.slice(0, nGrille)); g.computeVertexNormals(); const Nm = g.attributes.normal; let q_ = m * m;
      [t => t, t => (m - 1) * m + t, t => t * m, t => t * m + m - 1].forEach(f => { for (let t = 0; t < m; t++) { const a = f(t); Nm.setXYZ(q_++, Nm.getX(a), Nm.getY(a), Nm.getZ(a)); } });
      g.setIndex(I); return g;
    }
    // o.sansDalle(d) : là où le jeu a déjà son propre sol (la ville), ni terrain ni végétation
    const dalles = J.dalles.map((d, k) => ({ d, k, cx: d.x + 100, cz: d.z + 100, mesh: null, pas: 0, veg: null, loin: null })).filter(x => !(o.sansDalle && o.sansDalle(x.d)));
    function poser(x, pas) {
      if (x.pas === pas) return; if (!x.geo) x.geo = {}; const g = x.geo[pas] || (x.geo[pas] = geoDalle(x.k, pas));
      if (!x.mesh) { x.mesh = new T.Mesh(g, matT[x.d.planche]); x.mesh.position.set(x.d.x, 0, x.d.z); x.mesh.receiveShadow = true; groupe.add(x.mesh); } else x.mesh.geometry = g; x.pas = pas;
    }
    dalles.forEach(x => poser(x, 10));
    // ---- le relief lointain (25 m), derrière les dalles fines
    if (o.loin) { const L_ = o.loin, m = L_.l, h = L_.h, P = new Float32Array(m * h * 3), UV = new Float32Array(m * h * 2), I = [];
      for (let j = 0; j < h; j++) for (let i = 0; i < m; i++) { const n = j * m + i; P[n * 3] = L_.x + (i + .5) * L_.pas; P[n * 3 + 1] = L_.relief[n] / 4; P[n * 3 + 2] = L_.z + (j + .5) * L_.pas; UV[n * 2] = (i + .5) / m; UV[n * 2 + 1] = (j + .5) / h; }
      for (let j = 0; j < h - 1; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i; if (Math.max(P[a * 3 + 1], P[a * 3 + 4], P[(a + m) * 3 + 1], P[(a + m) * 3 + 4]) < -5) continue; I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); groupe.add(new T.Mesh(g, new T.MeshLambertMaterial({ map: L_.photo }))); }
    // ---- chaussées et marquages
    const matR = habille(new T.MeshLambertMaterial({ color: 0xffffff }), 'kwl-route', ['attribute vec2 aR;attribute float aV;varying vec2 vR;varying float vV;\n', 'vR=aR;vV=aV;'], 'varying vec2 vR;varying float vV;\n',
      `{float x=vR.x,s=vR.y,w=floor(vV+.5)*3.5,fx=fwidth(x)*.7,fs=fwidth(s)*.7;
        vec3 c=vec3(.058,.060,.066)*(.86+.28*lb(vR*vec2(3.,.7)))*(.92+.16*lb(vR*vec2(.4,.02)));
        float roue=abs(fract((x+w*.5)/3.5)-.5)*3.5;c*=1.-.16*exp(-pow((roue-.85)/.3,2.))*step(abs(x),w*.5);
        float bord=max(1.-smoothstep(.09,.09+fx,abs(x+w*.5)),1.-smoothstep(.12,.12+fx,abs(x-w*.5)));
        float u=(x+w*.5)/3.5,dl=abs(u-floor(u+.5))*3.5,k=floor(u+.5);
        float tiret=(1.-smoothstep(.075,.075+fx,dl))*step(.5,k)*step(k,floor(vV+.5)-.5)*(1.-smoothstep(1.5-fs,1.5+fs,abs(mod(s,13.)-6.5)));
        tiret=mix(tiret,tiret*.6,smoothstep(2.,8.,fs));
        diffuseColor.rgb=mix(c,vec3(.62,.63,.62),clamp(max(bord,tiret),0.,1.))*(1.-.35*uPluie);}`);
    Z.routes.forEach((r, q) => {
      for (let a = 0; a < r.n - 1; a += 150) {
        const b = Math.min(r.n - 1, a + 150), P = [], A = [], V = [], I = [];
        for (let i = a; i <= b; i++) { const [g, d] = Z.bords(r, i); [g, g / 2, 0, d / 2, d].forEach(off => { const p = Z.chaussee(q, i, off); P.push(p[0], p[1], p[2]); A.push(off, r.s[i]); V.push(r.voies[i]); }); }
        for (let i = 0; i < b - a; i++) for (let k = 0; k < 4; k++) { const n = i * 5 + k; I.push(n, n + 1, n + 5, n + 1, n + 6, n + 5); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aR', new T.Float32BufferAttribute(A, 2)); g.setAttribute('aV', new T.Float32BufferAttribute(V, 1)); g.setIndex(I); g.computeVertexNormals();
        const m = new T.Mesh(g, matR); m.receiveShadow = true; groupe.add(m);
      }
    });
    // « BUS » peint sur la voie de droite (vu sur photo)
    { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.fillStyle = 'rgba(225,228,225,.92)'; g.font = 'bold 92px sans-serif'; g.textAlign = 'center'; g.translate(64, 128); g.scale(.62, 2.3); g.fillText('BUS', 0, 32);
      const t = new T.CanvasTexture(c); t.anisotropy = 4; const mat = new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), geo = new T.PlaneGeometry(2.2, 5).rotateX(-Math.PI / 2);
      Z.routes.forEach((r, q) => { for (let s = 300; s < r.long - 200; s += 450) { const w = Z.point(q, s).voies; if (w < 3) continue; const p = Z.point(q, s, (w * VOIE) / 2 - VOIE / 2), m = new T.Mesh(geo, mat); m.position.set(p.x, p.y + .02, p.z); m.rotation.y = Math.atan2(-p.tx, -p.tz); groupe.add(m); } }); }
    // ---- modèles répétés
    const piece = n => { let m = null; o.modele.traverse(e => { if (!m && e.isMesh && (e.name === n || e.parent && e.parent.name === n)) m = e; }); return m; };
    const lots = new Map(), D = new T.Object3D();
    function mettre(nom, x, y, z, yaw, sx, sy, sz, rx, rz) {
      const cle = nom + '|' + Math.floor(x / 600) + '|' + Math.floor(z / 600); if (!lots.has(cle)) lots.set(cle, { nom, L: [] });
      D.position.set(x, y, z); D.rotation.set(rx || 0, yaw, rz || 0, 'YXZ'); D.scale.set(sx || 1, sy || 1, sz || 1); D.updateMatrix(); lots.get(cle).L.push(D.matrix.clone());
    }
    function bordure(nom, q, cote, garde) {   // modules de 4 m le long d'un bord : cote +1 à droite, -1 à gauche
      const r = Z.routes[q];
      for (let s = 0; s + 4 <= r.long; s += 4) {
        const i = Z.point(q, s + 2).i, b = Z.bords(r, i), off = cote > 0 ? b[1] : b[0], A = Z.point(q, cote > 0 ? s + 4 : s, off), B = Z.point(q, cote > 0 ? s : s + 4, off);
        if (!garde(r, i, A) || dansVoie(q, A) || dansVoie(q, B)) continue; const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz);
        mettre(nom, A.x, A.y - .03, A.z, Math.atan2(dx, dz), 1, 1, L / 4, -Math.atan2(B.y - A.y, L), 0);
      }
    }
    /* aucune barrière au milieu des voies de l'autre sens, là où les deux chaussées se rejoignent */
    const dansVoie = (q, p) => { const a = autre(q, p.x, p.z); if (!a) return false; const r = Z.routes[a.q]; return a.d < r.voies[a.i] * 1.75 - .35 && Math.abs(r.y[a.i] - p.y) < 1.5; };
    const autre = (q, x, z) => Z.routes.length > 1 ? Z.proche(x, z, 1 - q, 24) : null;
    Z.routes.forEach((r, q) => {
      // côté droit (extérieur) : glissière sur les ponts, et au sol là où le terrain tombe vers la mer
      const tombe = (r_, i, p) => r_.pont[i] || [5, 10, 18].some(d => { const t = Z.terrain(p.x - r_.tz[i] * d, p.z + r_.tx[i] * d); return t != null && t < p.y - 1.8; });
      bordure('glissiere-beton', q, 1, tombe); bordure('glissiere-acier', q, 1, tombe);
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
      for (const s of [40, p.long - 40]) if (p.genre === 'viaduc') { const c = Z.surPont(p, s), yaw = Math.atan2(c.tx, c.tz); mettre('portique', c.x + c.tz * 13.8, c.y - .4, c.z - c.tx * 13.8, yaw); mettre('panneaux', c.x + c.tz * 13.8, c.y - .4, c.z - c.tx * 13.8, yaw); }
    });
    // accropodes : sur le talus côté mer des digues
    { let g = 0; Z.routes.forEach((r, q) => { for (let i = 0; i < r.n; i += 2) { if (r.pont[i]) continue; const dr = Z.bords(r, i)[1];
          for (const cote of [1, -1]) { let rive = null; for (let d = dr + 2; d < 45; d += 2) { const t = Z.terrain(r.x[i] - r.tz[i] * d * cote, r.z[i] + r.tx[i] * d * cote); if (t == null) break; if (t < -1) { rive = d; break; } } if (rive == null) continue;
            if (autre(q, r.x[i] - r.tz[i] * rive * cote, r.z[i] + r.tx[i] * rive * cote)) continue;
            for (let k = 0; k < 3; k++) { g++; const h = (g * .6180339887) % 1, d = rive - 7 + k * 2.4 + h, x = r.x[i] - r.tz[i] * d * cote + (h - .5) * 2, z = r.z[i] + r.tx[i] * d * cote + (((g * .381966) % 1) - .5) * 2, t = Z.terrain(x, z); if (t == null || t > r.y[i] - 1) continue; mettre('accropode', x, Math.max(-.2, t) + .5, z, g * 2.39996, 1, 1, 1, h * 3, g * 1.7 % 3); } } } }); }
    const sources = {};
    for (const { nom, L } of lots.values()) { const s = sources[nom] || (sources[nom] = piece(nom)); if (!s) continue; const m = new T.InstancedMesh(s.geometry, s.material, L.length); L.forEach((x, i) => m.setMatrixAt(i, x)); m.computeBoundingSphere(); m.castShadow = nom !== 'accropode'; m.receiveShadow = true; groupe.add(m); }
    // ---- végétation
    const feuil = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    feuil.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),.75));'); }; // la touffe s'éclaire comme une couronne
    const feuillage = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); let k = 0;
      for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = 56 * Math.sqrt((i + .5) / 90), x = 64 + r * Math.cos(a), y = 64 + r * Math.sin(a), h = (i * .6180339887) % 1, v = 150 + Math.round(105 * h);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.beginPath(); g.ellipse(x, y, 9 + 4 * h, 4.2 + 1.5 * h, a + h * 2.2, 0, 7); g.fill(); k++; }
      const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; })();
    feuil.map = feuillage; feuil.alphaTest = .42;
    const habillerFeuilles = g => { const n = g.attributes.position.count, uv = new Float32Array(n * 2), c = [[0, .5], [.5, 1], [1, .5], [.5, 0]]; for (let i = 0; i < n; i++) { uv[i * 2] = c[i % 4][0]; uv[i * 2 + 1] = c[i % 4][1]; } const P = g.attributes.position; for (let f = 0; f < n / 4; f++) { let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { x += P.getX(f * 4 + k) / 4; y += P.getY(f * 4 + k) / 4; z += P.getZ(f * 4 + k) / 4; } for (let k = 0; k < 4; k++) P.setXYZ(f * 4 + k, x + (P.getX(f * 4 + k) - x) * 1.55, y + (P.getY(f * 4 + k) - y) * 1.55, z + (P.getZ(f * 4 + k) - z) * 1.55); } g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g; };
    const touffes = [0, 1, 2].map(k => piece('arbuste' + k).geometry.clone());
    const alleger = g => { const P = g.attributes.position, C = g.attributes.color, p = [], c = [], I = []; let n = 0; for (let f = 0; f < P.count / 4; f += 11) { let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 4; k++) { cx += P.getX(f * 4 + k) / 4; cy += P.getY(f * 4 + k) / 4; cz += P.getZ(f * 4 + k) / 4; } for (let k = 0; k < 4; k++) { p.push(cx + (P.getX(f * 4 + k) - cx) * 2.7, cy + (P.getY(f * 4 + k) - cy) * 2.7, cz + (P.getZ(f * 4 + k) - cz) * 2.7); c.push(C.getX(f * 4 + k), C.getY(f * 4 + k), C.getZ(f * 4 + k)); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('color', new T.Float32BufferAttribute(c, 3)); q.setIndex(I); q.computeVertexNormals(); return q; };
    const lointaines = touffes.map(alleger).map(habillerFeuilles); touffes.forEach(habillerFeuilles); const teinte = new T.Color();
    function plants(x, pres) {
      const n = x.d.veg; if (!n) return null; const k0 = Z.debutVeg[x.k], pas = pres ? 1 : (ql ? 2 : 3), res = [];
      for (let e = 0; e < 3; e++) {
        const ids = []; for (let k = e; k < n; k += 3 * pas) ids.push(k0 + k); if (!ids.length) continue;
        const m = new T.InstancedMesh(pres ? touffes[e] : lointaines[e], feuil, ids.length);
        ids.forEach((q, i) => { const px = Z.veg[q * 4] / 4, pz = Z.veg[q * 4 + 1] / 4, py = Z.veg[q * 4 + 2] / 20, h = Z.veg[q * 4 + 3] / 8, g = (q * .6180339887) % 1, l = Math.min(4, 1.5 + h * .4) * (.8 + .4 * g) * (pres ? 1 : Math.sqrt(pas));
          D.position.set(px + (g - .5) * 2, py - .35, pz + (((q * .381966) % 1) - .5) * 2); D.rotation.set(0, q * 2.39996, 0); D.scale.set(l, Math.max(.9, h * 1.05), l); D.updateMatrix(); m.setMatrixAt(i, D.matrix);
          // la teinte vient de la photo ; ramenée vers le vert quand la photo voit le rocher ou un toit à travers
          const cr = Z.teintes[q * 3], cv = Z.teintes[q * 3 + 1], cb = Z.teintes[q * 3 + 2], lum = Math.min(1, 95 / Math.max(40, (cr + cv + cb) / 3)), vert = Math.max(0, Math.min(1, (cv - (cr + cb) / 2) / 18));
          const f = .35 + .4 * vert, rr = cr * lum * f + (52 + 30 * g) * (1 - f), rv = cv * lum * f + (88 + 34 * g) * (1 - f), rb = cb * lum * f + 30 * (1 - f);
          m.setColorAt(i, teinte.setRGB(rr / 255, rv / 255, rb / 255, T.SRGBColorSpace).multiplyScalar(1.45)); });
        m.computeBoundingSphere(); res.push(m); groupe.add(m);
      }
      return res;
    }
    // ---- cascades : l'eau suit la ravine ; forte après la pluie, un filet sinon (positions : BD TOPO ; débit : repère)
    const matC = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float uT,uPluie;varying vec2 v;' + BRUIT + 'void main(){float f=lb(vec2(v.x*7.,v.y*.22-uT*3.4))*.6+lb(vec2(v.x*17.,v.y*.7-uT*7.))*.4;float large=mix(.28,1.,uPluie);float bord=1.-smoothstep(large*.55,large,abs(v.x*2.-1.));float a=bord*smoothstep(.22,.75,f)*mix(.55,.95,uPluie);if(a<.02)discard;gl_FragColor=vec4(vec3(.80,.86,.88)+f*.14,a);}' });
    (J.cascades || []).forEach(c => {
      const P = [], UV = [], I = []; let s = 0;
      c.p.forEach((p, i) => { const a = c.p[Math.max(0, i - 1)], b = c.p[Math.min(c.p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * 3.2, nz = dx / L * 3.2; if (i) s += Math.hypot(p[0] - c.p[i - 1][0], p[1] - c.p[i - 1][1], p[2] - c.p[i - 1][2]);
        const ax = -dx / L * 1.6, az = -dz / L * 1.6; P.push(p[0] + nx + ax * 0 + dx / L * 1.4, p[2] + 1.3, p[1] + nz + dz / L * 1.4, p[0] - nx + dx / L * 1.4, p[2] + 1.3, p[1] - nz + dz / L * 1.4); UV.push(0, s, 1, s); if (i) { const n = i * 2; I.push(n - 2, n - 1, n, n - 1, n + 1, n); } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); const m = new T.Mesh(g, matC); m.renderOrder = 3; groupe.add(m);
    });
    // ---- la mer
    const matM = habille(new T.MeshPhongMaterial({ color: 0x0b3a52, specular: 0x8fb3c8, shininess: 70 }), 'kwl-mer', [], '',
      '{float h=lb(vP.xz*.045+vec2(uT*.11,uT*.05))+lb(vP.xz*.16-vec2(uT*.19,uT*.12))*.5;diffuseColor.rgb*=.8+.35*h;}');
    matM.userData.vague = 1;
    const avant = matM.onBeforeCompile; matM.onBeforeCompile = s => { avant(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec2 q=vP.xz;float t=uT;vec2 g=vec2(0.);for(int i=0;i<4;i++){float f=.09*pow(2.1,float(i));vec2 d=vec2(cos(float(i)*2.4),sin(float(i)*2.4));float ph=dot(q,d)*f+t*sqrt(9.8*f)+lb(q*f*.3)*3.;g+=d*cos(ph)*.11/(1.+float(i)*.35);}float att=1./(1.+length(vViewPosition)*.004);normal=normalize((viewMatrix*vec4(-g.x*att,1.,-g.y*att,0.)).xyz);}'); };
    const mer = new T.Mesh(new T.PlaneGeometry(60000, 60000).rotateX(-Math.PI / 2), matM); mer.position.y = MER; if (o.mer !== false) groupe.add(mer);
    let tour = 0;
    return {
      groupe, mer,
      regler(r) { if (r.pluie != null) U.uPluie.value = r.pluie; },
      maj(camera, t, tout) {
        U.uT.value = t || 0; const p = camera.position; mer.position.x = p.x; mer.position.z = p.z; let poses = 0;
        const P = ql ? [350, 1000, 2600] : [250, 700, 1800];
        const tri = dalles.map(x => [Math.hypot(x.cx - p.x, x.cz - p.z), x]).sort((a, b) => a[0] - b[0]);
        for (const [d, x] of tri) {
          const pas = d < P[0] ? 1 : d < P[1] ? 2 : d < P[2] ? 5 : 10;
          if (x.pas !== pas && (tout || poses < 3 || (x.geo && x.geo[pas]))) { if (!(x.geo && x.geo[pas])) poses++; poser(x, pas); }
          const pres = d < (ql ? 320 : 220), moyen = d < (ql ? 1600 : 1000);
          if (pres && !x.veg && (tout || poses < 5)) { x.veg = plants(x, true); poses++; }
          if (!pres && moyen && !x.loin && (tout || poses < 6)) { x.loin = plants(x, false); poses++; }
          if (x.veg) x.veg.forEach(m => m.visible = pres); if (x.loin) x.loin.forEach(m => m.visible = !pres && moyen || (pres && !x.veg));
        }
        tour++;
      },
      total: dalles.length
    };
  }
  const API = { lire, creer, VOIE, BDG, BAU, version: '1.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else R.KwFX_LITTORAL = API;
})(typeof window !== 'undefined' ? window : globalThis);
