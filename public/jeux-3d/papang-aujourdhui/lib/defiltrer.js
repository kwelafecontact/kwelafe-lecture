// Fabriqué par outils/papang-aujourdhui/ranger_vehicules.cjs, ne pas modifier : remet dans l'ordre les octets d'un modèle rangé par colonnes.
export function defiltrer(b) {
  if (b[0] !== 75 || b[1] !== 119 || b[2] !== 70 || b[3] !== 49) return b;
  var L = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(4, true), T = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + L))), s = b.subarray(8 + L), g = new Uint8Array(s);
  T.forEach(function (t) {
    var o = t[0], p = t[1], n = t[2], c, k, q = 0, z, i;
    if (t[3] === 2) { var w = t[4], a; for (a = 0; a < p / w; a++) for (q = 0, k = 0; k < n; k++) { z = 0; for (c = 0; c < w; c++) z |= s[o + (a * w + c) * n + k] << (8 * c); q = (q + ((z >>> 1) ^ -(z & 1))) | 0; for (c = 0; c < w; c++) g[o + k * p + a * w + c] = (q >>> (8 * c)) & 255; } }
    else if (t[3]) for (k = 0; k < n; k++) { z = 0; for (c = 0; c < p; c++) z |= s[o + c * n + k] << (8 * c); q = (q + ((z >>> 1) ^ -(z & 1))) | 0; for (c = 0; c < p; c++) g[o + k * p + c] = (q >>> (8 * c)) & 255; }
    else for (c = 0; c < p; c++) for (q = 0, k = 0, i = o + c; k < n; k++, i += p) g[i] = q = (q + s[o + c * n + k]) & 255;
  });
  return g;
}
