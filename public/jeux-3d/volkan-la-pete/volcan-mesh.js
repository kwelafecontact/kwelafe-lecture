/* Volcan de Volkan la pété 3D : modelé dans Blender (script outils/volkan-blender.py : profil de volcan-bouclier,
   ravines radiales, lèvre irrégulière, paroi du cratère). Le maillage est une grille 23 anneaux + 4 de cratère x 48 secteurs ;
   Blender fournit la hauteur (cm) et le facteur de rayon (millièmes) de chaque sommet, rangés dans volcan-mesh-data.js. */
(function () {
  const SEG = 48, RINGS = 22, RB = 2.7, RIM = .52, HV = 2.3, PAROI = [.46, .38, .34, .2];
  function decode(b64) {
    const bin = atob(b64), n = bin.length >> 1, o = new Int16Array(n);
    for (let i = 0; i < n; i++) { const v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8); o[i] = v > 32767 ? v - 65536 : v; }
    return o;
  }
  function creer(THREE) {
    if (!window.VOLKAN_MESH_B64 || !window.VOLKAN_MESH_W || !window.VOLKAN_MESH_P) return null;
    const NR = RINGS + 1 + PAROI.length, NV = NR * SEG, Y = decode(window.VOLKAN_MESH_B64), W = decode(window.VOLKAN_MESH_W), P = decode(window.VOLKAN_MESH_P), R = new Int16Array(NV), COL = SEG + 1;
    if (Y.length !== NV || W.length !== SEG || P.length !== 4 * SEG) return null;
    for (let i = 19; i <= RINGS; i++) R.set(W, i * SEG);      /* la lèvre irrégulière est la même sur les 4 anneaux du haut */
    R.set(P, (RINGS + 1) * SEG);
    const pos = new Float32Array(NR * COL * 3), col = new Float32Array(NR * COL * 3), uv = new Float32Array(NR * COL * 2);
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], cl = (x, a, b) => Math.min(b, Math.max(a, x));
    const VEG = [.08, .10, .06], BAS = [.46, .33, .27], SCO = [.8, .38, .22], LEV = [.22, .15, .13];
    for (let i = 0; i < NR; i++) for (let j = 0; j < COL; j++) {
      const jj = j % SEG, k = i * SEG + jj, th = 2 * Math.PI * jj / SEG, y = Y[k] / 100, rf = 1 + R[k] / 1000;
      const r = i <= RINGS ? (RB - (RB - RIM) * (i / RINGS)) * rf : PAROI[i - RINGS - 1] * rf, q = i * COL + j;
      pos[q * 3] = r * Math.cos(th); pos[q * 3 + 1] = y; pos[q * 3 + 2] = r * Math.sin(th);
      const hn = Math.max(0, y) / HV, ravine = i > 2 && i < RINGS ? Math.min(1, Math.max(0, (Y[k] - (Y[i * SEG + (jj + 1) % SEG] + Y[i * SEG + (jj + SEG - 1) % SEG]) / 2) / -6)) : 0;
      let c = mix(VEG, BAS, cl((hn - .08) / .25, 0, 1)); c = mix(c, SCO, cl((hn - .45) / .4, 0, 1)); c = mix(c, LEV, cl((hn - .9) / .1, 0, 1));
      const g = .86 + .26 * Math.sin(th * 11 + i * 1.7) * Math.cos(th * 5 - i * .6) - ravine * .22;
      col[q * 3] = c[0] * g; col[q * 3 + 1] = c[1] * g; col[q * 3 + 2] = c[2] * g;
      uv[q * 2] = j / SEG * 3; uv[q * 2 + 1] = y / HV * 2;
    }
    const idx = [];
    for (let i = 0; i < NR - 1; i++) for (let j = 0; j < SEG; j++) { const a = i * COL + j, b = a + 1, c = (i + 1) * COL + j, e = c + 1; idx.push(a, b, e, a, e, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  window.VolkanMesh = { creer: creer, HV: HV, RB: RB };
})();
