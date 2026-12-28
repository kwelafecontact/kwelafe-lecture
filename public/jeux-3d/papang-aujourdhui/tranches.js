// Papang, l'île d'aujourd'hui : fabriquer un morceau de ville sans figer l'image (28 déc. 2026).
// Recopier 200 000 nombres d'un tableau vers la carte graphique prenait jusqu'à 17 ms d'un coup. Ici la recopie s'arrête dès que le
// temps de l'image est écoulé (tard) et reprend à l'image suivante. Le résultat est le même, au nombre près.
export const tout = g => { let r; while (!(r = g.next()).done); return r.value; };
// recopie un tableau ordinaire dans un tableau typé ; f transforme chaque valeur si on la donne
export function* copie(Type, A, tard = () => false, f = null) {
  const n = A.length, B = new Type(n);
  for (let i = 0; i < n; i += 8192) { if (i && tard()) yield; const m = Math.min(n, i + 8192); if (f) for (let q = i; q < m; q++) B[q] = f(A[q]); else for (let q = i; q < m; q++) B[q] = A[q]; }
  return B;
}
// même sphère que BufferGeometry.computeBoundingSphere : centre de la boîte, puis le point le plus loin
export function* sphere(T, P, tard = () => false) {
  let a = Infinity, b = Infinity, c = Infinity, d = -Infinity, e = -Infinity, f = -Infinity, r = 0; const n = P.length;
  for (let i = 0; i < n; i += 24576) { if (i && tard()) yield; const m = Math.min(n, i + 24576); for (let q = i; q < m; q += 3) { const x = P[q], y = P[q + 1], z = P[q + 2]; if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; if (z < c) c = z; if (z > f) f = z; } }
  if (!n) return new T.Sphere(); const X = (a + d) / 2, Y = (b + e) / 2, Z = (c + f) / 2;
  for (let i = 0; i < n; i += 24576) { if (i && tard()) yield; const m = Math.min(n, i + 24576); for (let q = i; q < m; q += 3) { const x = P[q] - X, y = P[q + 1] - Y, z = P[q + 2] - Z, l = x * x + y * y + z * z; if (l > r) r = l; } }
  return new T.Sphere(new T.Vector3(X, Y, Z), Math.sqrt(r));
}
export const indice = (T, B) => new T.BufferAttribute(B, 1);
export const grand = (I, n) => n > 65535 ? Uint32Array : Uint16Array;
