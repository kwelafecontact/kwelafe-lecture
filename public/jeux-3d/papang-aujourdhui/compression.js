// Images compressées sur la carte graphique (29 déc. 2026) : la même image, quatre fois moins de mémoire, comme dans un jeu natif.
// iPad, iPhone et la plupart des appareils Android lisent le format ASTC. Ici, la carte graphique compresse elle-même chaque grande image
// opaque juste après son envoi, avec tous ses niveaux, puis l'originale est rendue. Aucun fichier de plus à télécharger.
// Bloc ASTC 4 × 4 : une droite de couleurs (deux bouts en 8 bits), seize places de 3 bits. ?compress=0 : images entières, pour comparer.
const VS = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`;
const FS = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;
#ifdef PAGES
uniform sampler2DArray t;uniform int page;
#define LIRE(p) texelFetch(t,ivec3(p,page),niv)
#else
uniform sampler2D t;
#define LIRE(p) texelFetch(t,p,niv)
#endif
uniform int niv,srgb;uniform ivec2 dim;out uvec4 o;
vec3 lire(ivec2 p){vec3 c=LIRE(min(p,dim-1)).rgb;if(srgb==1)c=mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(vec3(.0031308),c));return c*255.;}
void main(){
  ivec2 b=ivec2(gl_FragCoord.xy)*4;vec3 c[16];vec3 m=vec3(0.),lo=vec3(255.),hi=vec3(0.);
  for(int i=0;i<16;i++){c[i]=lire(b+ivec2(i&3,i>>2));m+=c[i];lo=min(lo,c[i]);hi=max(hi,c[i]);}m/=16.;
  // direction principale des couleurs du bloc
  vec3 a=vec3(0.),d=vec3(0.);for(int i=0;i<16;i++){vec3 q=c[i]-m;a+=q*q;d+=vec3(q.x*q.y,q.x*q.z,q.y*q.z);}
  vec3 v=hi-lo;if(d.x<0.)v.y=-v.y;if(d.y<0.)v.z=-v.z;if(a.x<.01){v=vec3(0.,hi.y-lo.y,(hi.z-lo.z)*(d.z<0.?-1.:1.));}
  for(int k=0;k<4;k++){v=vec3(dot(v,vec3(a.x,d.x,d.y)),dot(v,vec3(d.x,a.y,d.z)),dot(v,vec3(d.y,d.z,a.z)));float l=max(abs(v.x),max(abs(v.y),abs(v.z)));if(l>1e-6)v/=l;}
  float n=dot(v,v),p0=0.,p1=0.;if(n>1e-6)for(int i=0;i<16;i++){float q=dot(c[i]-m,v)/n;p0=min(p0,q);p1=max(p1,q);}
  vec3 e0=m+v*p0,e1=m+v*p1;
  // un réajustement au plus juste des deux bouts, une fois les places choisies
  vec3 w=e1-e0;float l=dot(w,w);
  if(l>.5){float A=0.,B=0.,C=0.;vec3 X=vec3(0.),Y=vec3(0.);
    for(int i=0;i<16;i++){float q=floor(clamp(dot(c[i]-e0,w)/l,0.,1.)*7.+.5)/7.,r=1.-q;A+=r*r;B+=r*q;C+=q*q;X+=c[i]*r;Y+=c[i]*q;}
    float D=A*C-B*B;if(D>1e-4){e0=(X*C-Y*B)/D;e1=(Y*A-X*B)/D;}}
  uvec3 u0=uvec3(clamp(e0+.5,0.,255.)),u1=uvec3(clamp(e1+.5,0.,255.));
  if(u1.x+u1.y+u1.z<u0.x+u0.y+u0.z){uvec3 z=u0;u0=u1;u1=z;}
  vec3 f0=vec3(u0);w=vec3(u1)-f0;l=max(dot(w,w),1e-6);
  uint g[2];g[0]=0u;g[1]=0u; // les 48 bits des places, à l'envers depuis le haut du bloc
  uint h3=0u,h2=0u;
  for(int i=0;i<16;i++){uint q=uint(clamp(dot(c[i]-f0,w)/l,0.,1.)*7.+.5);
    for(int k=0;k<3;k++){uint bit=(q>>uint(k))&1u;int pos=127-(3*i+k);if(pos>=96)h3|=bit<<uint(pos-96);else h2|=bit<<uint(pos-64);}}
  uint h0=0x53u|(8u<<13)|(u0.x<<17)|(u1.x<<25),h1=(u1.x>>7)|(u0.y<<1)|(u1.y<<9)|(u0.z<<17)|(u1.z<<25);h2|=u1.z>>7;
  o=uvec4(h0,h1,h2,h3);}`;

export function creerCompression(ren, { min = 5e5 } = {}) {
  const gl = ren.getContext(), C = { actif: false, images: 0, gagne: 0, pourquoi: '' };
  const Q = new URLSearchParams(location.search).get('compress'), ext = gl.getExtension('WEBGL_compressed_texture_astc');
  if (Q === '0' || !ext) { C.pourquoi = ext ? 'coupée' : 'format ASTC absent'; C.image = () => false; return C; }
  const programme = tete => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS.replace('es\n', 'es\n' + tete)]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); gl.deleteShader(h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; const u = n => gl.getUniformLocation(p, n); return { p, t: u('t'), niv: u('niv'), srgb: u('srgb'), dim: u('dim'), page: u('page') }; };
  const UN = programme(''), PAGES = programme('#define PAGES\n'), vao = gl.createVertexArray(); if (!UN || !PAGES) { C.pourquoi = 'shader'; C.image = () => false; return C; }
  // three.js garde le nom de l'image d'origine : celui-ci mène désormais à la version compressée
  const lier = gl.bindTexture.bind(gl), jeter = gl.deleteTexture.bind(gl), MENE = new WeakMap();
  gl.bindTexture = (c, x) => lier(c, x && MENE.get(x) || x); gl.deleteTexture = x => { const y = x && MENE.get(x); if (y) { MENE.delete(x); jeter(y); } jeter(x); };
  const BITS = [gl.SCISSOR_TEST, gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.STENCIL_TEST, gl.RASTERIZER_DISCARD, gl.SAMPLE_ALPHA_TO_COVERAGE];
  const PIX = [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_PIXELS, gl.PACK_ROW_LENGTH, gl.PACK_SKIP_ROWS, gl.PACK_SKIP_PIXELS];
  // tout ce que three.js croit en place l'est encore après
  const proteger = f => {
    const P = p => gl.getParameter(p), s = { p: P(gl.CURRENT_PROGRAM), d: P(gl.DRAW_FRAMEBUFFER_BINDING), r: P(gl.READ_FRAMEBUFFER_BINDING), b: P(gl.RENDERBUFFER_BINDING), v: P(gl.VIEWPORT), m: P(gl.COLOR_WRITEMASK), a: P(gl.VERTEX_ARRAY_BINDING), t: P(gl.TEXTURE_BINDING_2D), y: P(gl.TEXTURE_BINDING_2D_ARRAY), k: P(gl.PIXEL_PACK_BUFFER_BINDING), u: P(gl.PIXEL_UNPACK_BUFFER_BINDING), e: BITS.map(x => gl.isEnabled(x)), x: PIX.map(P) };
    try { BITS.forEach(x => gl.disable(x)); PIX.forEach(x => gl.pixelStorei(x, 0)); gl.colorMask(true, true, true, true); return f(); } finally {
      gl.useProgram(s.p); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.d); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.r); gl.bindRenderbuffer(gl.RENDERBUFFER, s.b); gl.viewport(...s.v); gl.colorMask(...s.m); gl.bindVertexArray(s.a); lier(gl.TEXTURE_2D, s.t); lier(gl.TEXTURE_2D_ARRAY, s.y); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, s.k); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, s.u);
      BITS.forEach((x, i) => s.e[i] ? gl.enable(x) : gl.disable(x)); PIX.forEach((x, i) => gl.pixelStorei(x, s.x[i])); }
  };
  // une image qui se sert de sa transparence garde son format : le dernier niveau (moyenne de tout) le dit
  const opaque = (tex, W, H, n, d) => { const l = Math.max(0, n - 5), w = Math.max(1, W >> l), h = Math.max(1, H >> l); if (w * h > 4096) return false; const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); let ok = true;
    for (let c = 0; ok && c < (d || 1); c++) { if (d) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, l, c); else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, l);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { ok = false; break; } const p = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p); for (let i = 3; i < p.length; i += 4) if (p[i] < 255) { ok = false; break; } } gl.deleteFramebuffer(fb); return ok; };
  const compresser = (tex, W, H, n, srgb, d) => { // d : nombre de pages d'un paquet d'images, 0 pour une image seule
    const Z = d ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, O = d ? PAGES : UN;
    const fmt = srgb ? ext.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR : ext.COMPRESSED_RGBA_ASTC_4x4_KHR, bx = W + 3 >> 2, by = H + 3 >> 2, fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(), pb = gl.createBuffer();
    lier(Z, tex); const R = [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER].map(k => [k, gl.getTexParameter(Z, k)]), an = gl.getExtension('EXT_texture_filter_anisotropic'), af = an ? gl.getTexParameter(Z, an.TEXTURE_MAX_ANISOTROPY_EXT) : 1;
    while (gl.getError()) if (gl.isContextLost()) return null;
    const neuf = gl.createTexture(); lier(Z, neuf); if (d) gl.texStorage3D(Z, n, fmt, W, H, d); else gl.texStorage2D(Z, n, fmt, W, H); for (const [k, v] of R) gl.texParameteri(Z, k, v); if (an && af > 1) gl.texParameterf(Z, an.TEXTURE_MAX_ANISOTROPY_EXT, af);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA32UI, bx, by); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.bufferData(gl.PIXEL_PACK_BUFFER, bx * by * 16, gl.STREAM_COPY); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.useProgram(O.p); gl.bindVertexArray(vao); gl.uniform1i(O.srgb, srgb ? 1 : 0); gl.uniform1i(O.t, gl.getParameter(gl.ACTIVE_TEXTURE) - gl.TEXTURE0);
    let ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    for (let c = 0; ok && c < (d || 1); c++) for (let l = 0; l < n; l++) { const w = Math.max(1, W >> l), h = Math.max(1, H >> l), x = w + 3 >> 2, y = h + 3 >> 2;
      lier(Z, tex); gl.uniform1i(O.niv, l); gl.uniform2i(O.dim, w, h); if (d) gl.uniform1i(O.page, c); gl.viewport(0, 0, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.readPixels(0, 0, x, y, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      lier(Z, neuf); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, pb); if (d) gl.compressedTexSubImage3D(Z, l, 0, 0, c, w, h, 1, fmt, x * y * 16, 0); else gl.compressedTexSubImage2D(Z, l, 0, 0, w, h, fmt, x * y * 16, 0); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); }
    if (gl.getError()) ok = false; gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(rb); gl.deleteBuffer(pb); if (!ok) { jeter(neuf); return null; } return neuf;
  };
  // essai sur une petite image connue : si l'appareil ne la rend pas fidèlement, on garde toutes les images entières
  const essai = srgb => { const N = 16, px = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const x = i % N, y = i / N | 0; px.set([20 + x * 14, 40 + y * 9, 230 - x * 9, 255], i * 4); }
    const a = gl.createTexture(); lier(gl.TEXTURE_2D, a); gl.texStorage2D(gl.TEXTURE_2D, 1, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, N, N); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, px); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    const b = compresser(a, N, N, 1, srgb); let ok = !!b;
    if (ok) { // relue par le même chemin que l'encodeur : on recompresse la version compressée, les bouts des blocs doivent se retrouver
      const fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(), lire = x => { gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA32UI, 4, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb); gl.useProgram(UN.p); gl.bindVertexArray(vao); lier(gl.TEXTURE_2D, x); gl.uniform1i(UN.srgb, srgb ? 1 : 0); gl.uniform1i(UN.niv, 0); gl.uniform2i(UN.dim, N, N); gl.viewport(0, 0, 4, 4); gl.drawArrays(gl.TRIANGLES, 0, 3); const r = new Uint32Array(64); gl.readPixels(0, 0, 4, 4, gl.RGBA_INTEGER, gl.UNSIGNED_INT, r); return r; };
      const A = lire(a), B = lire(b), bouts = (r, i) => { const v = [], g = k => r[i * 4 + (k >> 5)] >>> (k & 31) & 1; for (let c = 0; c < 6; c++) { let s = 0; for (let k = 0; k < 8; k++) s |= g(17 + c * 8 + k) << k; v.push(s); } return v; };
      for (let i = 0; i < 16; i++) { const x = bouts(A, i), y = bouts(B, i); if (x.some((q, k) => Math.abs(q - y[k]) > 10) || !(x[1] > x[0])) ok = false; } gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(rb); jeter(b); }
    jeter(a); return ok; };
  C.actif = proteger(() => essai(false) && essai(true)); if (!C.actif) C.pourquoi = 'essai non concluant';
  C.refus = () => { C.actif = false; };
  // rend vrai quand l'image vit maintenant sous sa forme compressée
  C.image = t => {
    if (!C.actif || t.garde || t.isRenderTargetTexture || t.isCubeTexture || !t.isTexture) return false; const i = t.image, W = i && i.width, H = i && i.height, d = t.isDataArrayTexture ? i && i.depth || 0 : 0; if (t.isData3DTexture || t.layerUpdates && t.layerUpdates.size || !(W * H * (d || 1) >= min) || t.type !== 1009 || t.format !== 1023 || t.mipmaps && t.mipmaps.length) return false;
    if (!t.compresser && !d && !(typeof ImageBitmap !== 'undefined' && i instanceof ImageBitmap) && !(i instanceof HTMLImageElement)) return false; // un dessin (canevas) peut encore changer
    const srgb = t.colorSpace === 'srgb'; if (!srgb && !t.compresser) return false; const p = ren.properties.get(t), o = p && p.__webglTexture; if (!o || MENE.has(o)) return false;
    const n = t.generateMipmaps ? Math.floor(Math.log2(Math.max(W, H))) + 1 : 1;
    const y = proteger(() => (t.compresser || opaque(o, W, H, n, d)) ? compresser(o, W, H, n, srgb, d) : null); if (!y) return false;
    jeter(o); MENE.set(o, y); lier(d ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, y); C.images++; C.gagne += W * H * (d || 1) * 3 * (n > 1 ? 4 / 3 : 1); return true;
  };
  return C;
}
