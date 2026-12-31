// Mémoire de Papang, tenue comme un jeu à monde ouvert de console (27 déc. 2026) : une seule copie de chaque chose.
// Une fois une forme ou une grande image passée sur la carte graphique, sa copie dans la page ne sert plus : on la rend.
// iPadOS coupe une page web autour de 1,4 Go ; avant, Papang y gardait tout en double, d'où l'écran bleu figé.
// À appeler avant toute création d'objet. Une forme qu'on relit ou qu'on retouche ensuite porte `garde = true`.
// ?memoire=0 : rien n'est rendu (pour comparer). ?memoire=essai : toute lecture d'une copie rendue est notée dans window.__relu.
export function tenirMemoire(T) {
  const Q = new URLSearchParams(location.search).get('memoire'), M = { rendu: 0, formes: 0, images: 0 }; if (Q === '0') return M;
  const essai = Q === 'essai', relu = essai ? (window.__relu = []) : null, noter = q => { if (relu.length < 200) relu.push(q + ' ' + new Error().stack.split('\n').slice(3, 7).join(' < ')); };
  const vide = (o, k, v, q) => { if (!essai) { o[k] = v; return; } let w = v; Object.defineProperty(o, k, { configurable: true, enumerable: true, get() { noter(q); return w; }, set(n) { w = n; Object.defineProperty(o, k, { configurable: true, enumerable: true, writable: true, value: n }); } }); };
  const rendreForme = function () {
    const a = this.array; if (!a || this.garde || this.usage !== T.StaticDrawUsage || this.isInstancedBufferAttribute || a.byteLength < 6000) return;
    if (this.itemSize >= 3 && !this.isInterleavedBufferAttribute) { // l'encombrement reste connu : il sert à ne pas dessiner ce qui est hors de l'écran
      const b = new T.Box3(), v = new T.Vector3(), n = this.count; for (let i = 0; i < n; i++) b.expandByPoint(v.fromBufferAttribute(this, i));
      const c = b.getCenter(new T.Vector3()); let r = 0; for (let i = 0; i < n; i++) r = Math.max(r, c.distanceToSquared(v.fromBufferAttribute(this, i))); this.boite = b; this.rond = new T.Sphere(c, Math.sqrt(r));
    }
    M.rendu += a.byteLength; M.formes++; vide(this, 'array', new a.constructor(0), 'forme');
  };
  T.BufferAttribute.prototype.onUploadCallback = rendreForme;
  const G = T.BufferGeometry.prototype, bs = G.computeBoundingSphere, bb = G.computeBoundingBox;
  G.computeBoundingSphere = function () { const p = this.attributes.position; if (p && p.rond) { this.boundingSphere = (this.boundingSphere || new T.Sphere()).copy(p.rond); return; } return bs.call(this); };
  G.computeBoundingBox = function () { const p = this.attributes.position; if (p && p.boite) { this.boundingBox = (this.boundingBox || new T.Box3()).copy(p.boite); return; } return bb.call(this); };
  // un personnage ou un animal articulé se remesure à chaque pose : on garde ses points
  const lier = T.SkinnedMesh.prototype.bind; T.SkinnedMesh.prototype.bind = function (...a) { const g = this.geometry; if (g) for (const k of ['position', 'skinIndex', 'skinWeight']) if (g.attributes[k]) g.attributes[k].garde = true; return lier.apply(this, a); };
  const rendreImage = t => {
    if (M.compression) M.compression.image(t); // compression.js : la même image, quatre fois moins de place sur la carte graphique
    const s = t.source, d = s && s.data; if (!d || t.garde || s.garde || Array.isArray(d) || !(d.width * d.height * (d.depth || 1) >= 500000)) return; const o = { width: d.width, height: d.height, depth: d.depth };
    if (typeof ImageBitmap !== 'undefined' && d instanceof ImageBitmap) d.close(); else if (!(d instanceof HTMLImageElement) && !(t.isDataTexture || t.isDataArrayTexture)) return; else if (d.data) o.data = null;
    M.rendu += d.width * d.height * (d.depth || 1) * 4; M.images++; vide(s, 'data', o, 'image ' + (t.name || o.width + 'x' + o.height));
  };
  Object.defineProperty(T.Texture.prototype, 'onUpdate', { configurable: true, get() { return this._apres || rendreImage; }, set(f) { this._apres = f; } });
  return M;
}
// Une forme finie, plus légère sur la carte graphique sans que l'œil le voie : normales en 8 bits, couleurs en 16, numéros de points en 16 quand ils suffisent.
// La position ne change pas. À appeler une fois la forme assemblée et mesurée : ses tableaux ne se relisent plus directement.
export function compacter(T, G) {
  const A = G.attributes, n = A.position.count, plat = a => a && !a.isInterleavedBufferAttribute && a.array instanceof Float32Array;
  if (plat(A.normal)) { const s = A.normal.array, d = new Int8Array(n * 4); for (let i = 0; i < n; i++) { const x = s[i * 3], y = s[i * 3 + 1], z = s[i * 3 + 2], k = 127 / (Math.hypot(x, y, z) || 1); d[i * 4] = Math.round(x * k); d[i * 4 + 1] = Math.round(y * k); d[i * 4 + 2] = Math.round(z * k); } G.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(d, 4), 3, 0, true)); }
  if (plat(A.color) && A.color.itemSize === 3) { const s = A.color.array; let ok = true; for (let i = 0; i < s.length; i++) if (!(s[i] >= 0 && s[i] <= 1)) { ok = false; break; } if (ok) { const d = new Uint16Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.round(s[i * 3 + c] * 65535); G.setAttribute('color', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(d, 4), 3, 0, true)); } }
  if (plat(A.kwVerre) && A.kwVerre.array.every(v => v === 0)) G.deleteAttribute('kwVerre'); // aucune vitre : la carte graphique lit zéro d'elle-même
  // un petit nombre entier par point (la matière d'un mur) tient dans la place libre à côté de la normale
  const F = A.kwFin; if (plat(F) && F.itemSize === 1 && G.attributes.normal?.isInterleavedBufferAttribute && F.array.every(v => v >= 0 && v < 128 && v === (v | 0))) { const b = G.attributes.normal.data, d = b.array; for (let i = 0; i < n; i++) d[i * 4 + 3] = F.array[i]; G.setAttribute('kwFin', new T.InterleavedBufferAttribute(b, 1, 3, false)); }
  const I = G.index; if (I && I.array instanceof Uint32Array && n < 65535) G.setIndex(new T.BufferAttribute(new Uint16Array(I.array), 1));
  return G;
}
// Une image peinte par le code et presque vide (les marques d'une chaussée) attend, serrée, qu'on arrive devant : des suites de points égaux, rendues telles quelles au moment du dessin.
// Deux octets par point. Rien n'est perdu ; 52 Mo tenaient ainsi pour deux lieux que l'on ne voyait peut-être jamais.
export function serrer(t) {
  const m = t.image, d = m && m.data; if (!(d instanceof Uint8Array) || d.length < 500000 || d.length !== m.width * m.height * 2) return t;
  const n = d.length >> 1, V = new Uint16Array(d.buffer, d.byteOffset, n), R = []; for (let i = 0; i < n;) { const v = V[i]; let j = i + 1; while (j < n && V[j] === v) j++; R.push(j, v); if (R.length > n / 4) return t; i = j; }
  const S = Uint32Array.from(R); let pret = null, autre;
  const lire = () => { if (pret) return pret; const o = new Uint8Array(n * 2), W = new Uint16Array(o.buffer); for (let k = 0, i = 0; k < S.length; k += 2) { if (S[k + 1]) W.fill(S[k + 1], i, S[k]); i = S[k]; } pret = o; setTimeout(() => { pret = null; }, 0); return o; };
  Object.defineProperty(m, 'data', { configurable: true, enumerable: true, get() { return autre !== undefined ? autre : lire(); }, set(v) { autre = v; } }); return t;
}
/** Les mêmes outils three.js, où les grandes images peintes sur deux octets se serrent d'elles-mêmes. */
export function outilsSerres(T) { return { ...T, DataTexture: class extends T.DataTexture { constructor(...a) { super(...a); if (a[3] === T.RGFormat) serrer(this); } } }; }
// Une grande image vue de loin peut partir plus petite sur la carte graphique d'une tablette (l'image d'origine reste intacte)
export async function reduire(t, f) {
  const i = t.image; try { const b = await createImageBitmap(i, { resizeWidth: Math.round(i.width * f), resizeHeight: Math.round(i.height * f), resizeQuality: 'high', imageOrientation: t.flipY ? 'flipY' : 'none' }); t.image = b; t.needsUpdate = true; } catch (e) { /* on garde la grande */ } return t;
}
// La carte graphique a été coupée par l'appareil : on le dit, et on repart en version légère au lieu de laisser un écran figé.
export function surveillerCoupure(canvas, arreter, detail = () => '') {
  // iOS reprend aussi la carte graphique quand le jeu passe derrière une autre application : ce n'est pas un manque de mémoire, on repart alors à l'identique
  let retour = -1e9; document.addEventListener('visibilitychange', () => { if (!document.hidden) retour = performance.now(); });
  const lire = () => { try { return +sessionStorage.getItem('kw_papang_fond') || 0; } catch (x) { return Date.now(); } };
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); if (window.__coupe) return; window.__coupe = true; const fond = (document.hidden || performance.now() - retour < 4000) && Date.now() - lire() > 12e4; try { if (fond) sessionStorage.setItem('kw_papang_fond', Date.now()); else { localStorage.setItem('kw_papang_coupe3', Date.now()); if (window.__leger) localStorage.setItem('kw_papang_coupe_legere', Date.now()); } } catch (x) { /* rien à retenir */ } try { arreter(); } catch (x) { /* déjà arrêté */ }
    const leger = window.__leger, d = document.createElement('div'); d.className = 'voile'; d.style.zIndex = 99; d.id = 'coupure';
    d.innerHTML = '<div class="carton"><h1>Petite pause</h1><p>' + (fond ? 'Ton appareil a mis le jeu de côté pendant ton absence. On le relance, tu pourras reprendre où tu étais.' : leger ? 'Cet appareil manque de mémoire, même en version légère. Ferme les autres applications, puis relance.' : 'Ta tablette manquait de mémoire pour toute la ville. Le jeu repart en version légère.') + '</p><button>Relancer</button><small id="coupeDetail"></small></div>';
    try { d.querySelector('#coupeDetail').textContent = 'Détail pour la réparation : ' + detail(); } catch (x) { /* sans détail */ }
    const go = () => { const q = new URLSearchParams(location.search); if (fond) { location.reload(); return; } q.set('leger', '1'); location.search = '?' + q; };
    d.querySelector('button').onclick = go; document.body.append(d); if (fond) { const f = () => { if (!document.hidden) setTimeout(go, 1500); }; document.addEventListener('visibilitychange', f); f(); } else if (!leger) setTimeout(go, 3500);
  });
}
