/*!
 * KwFX WebGPU v1.1 : la couche WebGPU du cœur de KwFX (12 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Né de Volkan la pété 3D (rendu three.js WebGPU) et de la mer WebGPU de Coulée de lave. Ce que ces deux jeux ont appris est ici,
 * pour que tout jeu le reprenne sans le recopier.
 *
 *   KwFX_WEBGPU.voulu()                       // true si le navigateur a WebGPU et que l'adresse ne dit pas ?webgpu=0
 *   KwFX_WEBGPU.detecter()                    // Promise : { disponible, voulu, adaptateur, logiciel, formatCanvas, limites } (ne rejette jamais)
 *   KwFX_WEBGPU.choisirRendu({ conteneur, importerWebGPU, importerWebGL, options })
 *                                             // Promise : { THREE, renderer, canvas, mode } ; mode = 'WebGPU' | 'WebGL2 (via WebGPURenderer)' | 'WebGL2'
 *   KwFX_WEBGPU.mer(conteneur, { vent, particules, dpr, onPerte })
 *                                             // Promise : la mer WebGPU (vagues, caustiques, anneaux, lave, 768 particules calculées par la carte), ou null
 *   KwFX_WEBGPU.etat()                        // { version, mode, appels... } pour iakwfx et le banc
 *
 * Chaîne de repli, toujours : WebGPU (WebGPURenderer, vrai backend WebGPU) -> WebGL2 par WebGPURenderer -> WebGLRenderer classique.
 * ?webgpu=0 coupe tout et reste en WebGL2 ; ?webgpu=1 n'impose rien de plus (sans navigator.gpu, jamais de WebGPU).
 * Les jeux three.js fournissent eux-mêmes three.webgpu.js et three.module.js (jeux/commun/) : le module ne les charge pas.
 *
 * Honnêteté : testé dans Chromium avec un WebGPU logiciel (SwiftShader) seulement. Le gain réel de vitesse n'est pas mesuré, et
 * rien n'est testé sur iPhone ni iPad. Une capture d'écran ne voit pas un canvas WebGPU : utiliser mer().instantane() pour relire une image.
 * Aucune récompense cachée, aucune voix.
 */
(function (global) {
  'use strict';
  if (global.KwFX_WEBGPU) return;
  var VERSION = '1.1', dernierMode = null, appels = 0, choix = 0;   /* choix = le jeu a vraiment demandé un rendu ou une mer (pas un simple détecter) */

  function voulu() {
    try {
      if (typeof navigator === 'undefined' || !navigator.gpu) return false;
      return !/[?&]webgpu=0(&|$)/.test((global.location && global.location.search) || '');
    } catch (e) { return false; }
  }

  function detecter() {
    appels++;
    var base = { disponible: false, voulu: false, adaptateur: null, logiciel: null, formatCanvas: null, limites: null };
    try {
      if (typeof navigator === 'undefined' || !navigator.gpu) return Promise.resolve(base);
      base.voulu = voulu();
      return navigator.gpu.requestAdapter().then(function (a) {
        if (!a) return base;
        base.disponible = true;
        try { base.formatCanvas = navigator.gpu.getPreferredCanvasFormat(); } catch (e) { /* format inconnu */ }
        var info = a.info || null;
        if (info) { base.adaptateur = [info.vendor, info.architecture, info.description].filter(Boolean).join(' / ') || null; }
        base.logiciel = !!(a.isFallbackAdapter || (info && /swiftshader|llvmpipe|software/i.test([info.vendor, info.architecture, info.device, info.description].join(' '))));
        try { base.limites = { maxTextureDimension2D: a.limits.maxTextureDimension2D, maxBufferSize: a.limits.maxBufferSize, maxComputeInvocationsPerWorkgroup: a.limits.maxComputeInvocationsPerWorkgroup }; } catch (e) { /* limites illisibles */ }
        return base;
      }, function () { return base; });
    } catch (e) { return Promise.resolve(base); }
  }

  /* Le rendu three.js : WebGPU si possible, sinon la même scène en WebGL2 (méthode apprise dans Volkan la pété 3D). */
  function choisirRendu(o) {
    appels++; choix++;
    o = o || {};
    var bd = o.conteneur || (global.document && global.document.body), opts = o.options || {};
    function nouveau() { var c = global.document.createElement('canvas'); bd.insertBefore(c, bd.firstChild); return c; }
    var r = { THREE: null, renderer: null, canvas: null, mode: 'WebGL2' };
    function webgl() {
      return Promise.resolve(o.importerWebGL()).then(function (T) {
        r.THREE = T; r.canvas = nouveau();
        r.renderer = new T.WebGLRenderer({ canvas: r.canvas, antialias: opts.antialias !== false, powerPreference: 'high-performance' });
        r.mode = 'WebGL2'; dernierMode = r.mode; return r;
      });
    }
    if (!voulu() || typeof o.importerWebGPU !== 'function') return webgl();
    return Promise.resolve(o.importerWebGPU()).then(function (T) {
      r.THREE = T; r.canvas = nouveau();
      r.renderer = new T.WebGPURenderer({ canvas: r.canvas, antialias: opts.antialias !== false, alpha: !!opts.alpha });
      return r.renderer.init();
    }).then(function () {
      r.mode = r.renderer.backend && r.renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2 (via WebGPURenderer)';
      dernierMode = r.mode; return r;
    }).catch(function () {
      try { r.renderer && r.renderer.dispose && r.renderer.dispose(); } catch (e) { /* déjà libéré */ }
      try { r.canvas && r.canvas.remove(); } catch (e) { /* déjà retiré */ }
      r.renderer = null; r.canvas = null; r.THREE = null;
      return webgl();
    });
  }

  /* La mer WebGPU brute (aucune dépendance), reprise telle quelle de la mer de Coulée de lave. */
  const NB_ANNEAUX = 8;
  const WGSL_COMMUN = (
    /* wgsl */
    `
  struct U { a: vec4f, b: vec4f, c: vec4f, d: array<vec4f, ${NB_ANNEAUX}> };
  // a : temps, largeur, hauteur (pixels CSS), vent   b : lave x, lave y, force, dpr   c : dt
  @group(0) @binding(0) var<uniform> u: U;
  fn h21(p: vec2f) -> f32 { var q = fract(p * vec2f(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
  `
  );
  const WGSL_MER = WGSL_COMMUN + /* wgsl */
  `
  fn vn(p: vec2f) -> f32 {
    let i = floor(p); let f = fract(p); let s = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2f(1.0, 0.0)), s.x), mix(h21(i + vec2f(0.0, 1.0)), h21(i + vec2f(1.0, 1.0)), s.x), s.y);
  }
  fn fbm(p: vec2f) -> f32 {
    var a = 0.5; var v = 0.0; var q = p;
    for (var k = 0; k < 4; k++) { v += a * vn(q); q = q * 2.03 + vec2f(17.1, 9.2); a *= 0.5; }
    return v;
  }
  fn hauteur(p: vec2f, t: f32) -> f32 {
    let vent = u.a.w;
    var h = fbm(p * vec2f(0.018, 0.034) + vec2f(t * 0.03 * vent, t * 0.02));
    h += 0.5 * fbm(p * vec2f(0.05, 0.09) - vec2f(t * 0.06 * vent, -t * 0.04));
    for (var k = 0; k < ${NB_ANNEAUX}; k++) {
      let d = u.d[k];
      if (d.z > -100.0) {
        let age = t - d.z;
        if (age > 0.0 && age < 3.5) {
          let r = length((p - d.xy) * vec2f(1.0, 1.6));
          let w = r - age * 38.0;
          h += d.w * 0.6 * sin(w * 0.55) * exp(-abs(w) * 0.06) * exp(-age * 0.9);
        }
      }
    }
    return h;
  }
  struct VS { @builtin(position) pos: vec4f };
  @vertex fn vs(@builtin(vertex_index) i: u32) -> VS {
    var q = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
    var o: VS; o.pos = vec4f(q[i], 0.0, 1.0); return o;
  }
  @fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    let p = pos.xy / u.b.w;
    let t = u.a.x; let res = vec2f(max(u.a.y, 1.0), max(u.a.z, 1.0));
    let e = 1.5;
    let h0 = hauteur(p, t); let hx = hauteur(p + vec2f(e, 0.0), t); let hy = hauteur(p + vec2f(0.0, e), t);
    let n = normalize(vec3f(-(hx - h0) * 5.0, -(hy - h0) * 5.0, 1.0));
    let prof = clamp(p.y / res.y, 0.0, 1.0);
    var col = mix(vec3f(0.12, 0.66, 0.74), vec3f(0.03, 0.25, 0.48), smoothstep(0.0, 0.9, prof));
    let L = normalize(vec3f(-0.35, -0.45, 0.8));
    col *= 0.75 + 0.45 * clamp(dot(n, L), 0.0, 1.0);
    let R = reflect(-L, n);
    col += pow(clamp(R.z, 0.0, 1.0), 64.0) * 0.6 * vec3f(1.0, 0.95, 0.85);
    // caustiques : filets de lumi\xE8re qui glissent sur le fond
    let c1 = vn(p * 0.06 + vec2f(t * 0.2, -t * 0.15)); let c2 = vn(p * 0.1 - vec2f(t * 0.17, -t * 0.11));
    let ca = pow(clamp(1.0 - abs(c1 - c2) * 2.2, 0.0, 1.0), 6.0);
    col += ca * 0.2 * (1.0 - prof) * vec3f(0.7, 1.0, 1.0);
    // \xE9cume du rivage
    let rive = 1.0 - smoothstep(0.0, 0.24, prof);
    let ecume = rive * smoothstep(0.45, 0.8, fbm(p * vec2f(0.09, 0.22) + vec2f(t * 0.25, -t * 0.5)));
    col = mix(col, vec3f(0.95, 0.98, 1.0), ecume * 0.7);
    // la coul\xE9e qui entre dans l'eau : lueur orange qui palpite, eau qui chauffe autour
    let lf = u.b.z;
    if (lf > 0.001) {
      let ld = length((p - u.b.xy) * vec2f(1.0, 1.5));
      let r = res.y * 0.85 + 8.0;
      let fl = 0.85 + 0.15 * sin(t * 9.0 + h21(vec2f(floor(t * 6.0), 1.0)) * 6.0);
      let g = lf * fl * exp(-(ld * ld) / (2.0 * r * r));
      col = mix(col, vec3f(1.0, 0.42, 0.09), clamp(g * 1.1, 0.0, 0.85));   // l'eau prend la couleur de la lave
      col += vec3f(1.0, 0.3, 0.05) * g * 0.45;
    }
    return vec4f(col, 1.0);
  }
  `;
  const WGSL_CALCUL = WGSL_COMMUN + /* wgsl */
  `
  struct P { pos: vec2f, vel: vec2f, life: f32, kind: f32, size: f32, maxl: f32 };
  @group(0) @binding(1) var<storage, read_write> parts: array<P>;
  @compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
    let i = id.x;
    if (i >= arrayLength(&parts)) { return; }
    var p = parts[i];
    let dt = u.c.x; let t = u.a.x; let res = vec2f(max(u.a.y, 1.0), max(u.a.z, 1.0));
    let fi = f32(i);
    if (p.life > 0.0) {
      p.life -= dt;
      if (p.kind < 0.5) {
        // bulle de vapeur : monte vers la surface en oscillant, \xE9clate en haut
        p.pos.x += sin(t * 5.0 + fi * 0.37) * 10.0 * dt;
        p.pos.y += p.vel.y * dt;
        if (p.pos.y < 2.0) { p.life = 0.0; }
      } else {
        p.pos += p.vel * dt;
        p.vel *= max(0.0, 1.0 - 1.6 * dt);
      }
    } else {
      let lf = u.b.z;
      let r = h21(vec2f(fi * 0.731, t * 13.37));
      if (lf > 0.03 && r < lf * dt * 0.09) {
        let k = h21(vec2f(fi, t * 7.7));
        let a = h21(vec2f(fi * 1.7, t * 3.1)) - 0.5; let b = h21(vec2f(fi * 2.3, t * 5.3)) - 0.5;
        let src = u.b.xy;
        if (k < 0.3) {
          p.kind = 0.0; p.pos = src + vec2f(a * 90.0, 3.0 + (b + 0.5) * res.y * 0.7);
          p.vel = vec2f(0.0, -(14.0 + 14.0 * (a + 0.5))); p.maxl = 2.4; p.size = 1.6 + 1.8 * (b + 0.5);
        } else if (k < 0.95) {
          p.kind = 1.0; p.pos = src + vec2f(a * 30.0, 2.0 + (b + 0.5) * 6.0);
          p.vel = vec2f(a * 110.0, 6.0 + (b + 0.5) * 30.0); p.maxl = 0.9; p.size = 1.2 + 1.4 * (b + 0.5);
        } else {
          p.kind = 2.0; p.pos = src + vec2f(a * 40.0, 2.0);
          p.vel = vec2f(a * 50.0, -(b + 0.5) * 6.0); p.maxl = 1.4; p.size = 5.0 + 6.0 * (b + 0.5);
        }
        p.life = p.maxl;
      }
    }
    parts[i] = p;
  }
  `;
  const WGSL_PARTICULES = WGSL_COMMUN + /* wgsl */
  `
  struct P { pos: vec2f, vel: vec2f, life: f32, kind: f32, size: f32, maxl: f32 };
  @group(0) @binding(1) var<storage, read> parts: array<P>;
  struct VO { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) kf: vec2f };
  @vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VO {
    let p = parts[ii];
    var q = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0));
    let res = vec2f(max(u.a.y, 1.0), max(u.a.z, 1.0));
    let vivant = select(0.0, 1.0, p.life > 0.0);
    let s = p.size * vivant * (select(1.0, 1.0 + (1.0 - p.life / max(p.maxl, 0.001)) * 0.8, p.kind > 1.5));
    let c = vec2f(p.pos.x / res.x * 2.0 - 1.0, 1.0 - p.pos.y / res.y * 2.0);
    var o: VO;
    o.pos = vec4f(c + q[vi] * s / res * 2.0, 0.0, 1.0);
    o.uv = q[vi];
    o.kf = vec2f(p.kind, clamp(p.life / max(p.maxl, 0.001), 0.0, 1.0));
    return o;
  }
  @fragment fn fs(in: VO) -> @location(0) vec4f {
    let r = length(in.uv);
    if (r > 1.0) { discard; }
    let f = in.kf.y;
    if (in.kf.x < 0.5) {
      let anneau = smoothstep(0.55, 0.8, r) * (1.0 - smoothstep(0.8, 1.0, r));
      let a = (anneau * 0.4 + 0.04) * min(1.0, f * 3.0);
      return vec4f(vec3f(0.85, 0.97, 1.0) * a, a);
    } else if (in.kf.x < 1.5) {
      let a = smoothstep(1.0, 0.1, r) * f;
      return vec4f(vec3f(1.0, 0.45, 0.1) * a * 0.5, 0.0);
    }
    let a = smoothstep(1.0, 0.0, r) * f * 0.08;
    return vec4f(vec3f(1.0) * a, a);
  }
  `;
  async function creerMerWebGPU(div, opts = {}) {
    if (!voulu()) return null;
    const gpu = navigator.gpu;
    try {
      const adaptateur = await gpu.requestAdapter();
      if (!adaptateur) return null;
      const device = await adaptateur.requestDevice();
      const canvas = document.createElement("canvas");
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block";
      const ctx = canvas.getContext("webgpu");
      if (!ctx) return null;
      const format = gpu.getPreferredCanvasFormat();
      ctx.configure({ device, format, alphaMode: "premultiplied" });
      const N = Math.max(64, Math.min(2048, opts.particules ?? 768));
      const UFLOATS = 12 + NB_ANNEAUX * 4;
      const ub = device.createBuffer({ size: UFLOATS * 4, usage: 64 | 8 });
      const pb = device.createBuffer({ size: N * 32, usage: 128 | 8 });
      device.queue.writeBuffer(pb, 0, new Float32Array(N * 8));
      device.pushErrorScope("validation");
      const mMer = device.createShaderModule({ code: WGSL_MER });
      const mCalcul = device.createShaderModule({ code: WGSL_CALCUL });
      const mPart = device.createShaderModule({ code: WGSL_PARTICULES });
      const pMer = device.createRenderPipeline({ layout: "auto", vertex: { module: mMer, entryPoint: "vs" }, fragment: { module: mMer, entryPoint: "fs", targets: [{ format }] }, primitive: { topology: "triangle-list" } });
      const pCalcul = device.createComputePipeline({ layout: "auto", compute: { module: mCalcul, entryPoint: "cs" } });
      const blend = { color: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" }, alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" } };
      const pPart = device.createRenderPipeline({ layout: "auto", vertex: { module: mPart, entryPoint: "vs" }, fragment: { module: mPart, entryPoint: "fs", targets: [{ format, blend }] }, primitive: { topology: "triangle-list" } });
      const bgMer = device.createBindGroup({ layout: pMer.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ub } }] });
      const bgCalcul = device.createBindGroup({ layout: pCalcul.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ub } }, { binding: 1, resource: { buffer: pb } }] });
      const bgPart = device.createBindGroup({ layout: pPart.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ub } }, { binding: 1, resource: { buffer: pb } }] });
      const erreur = await device.popErrorScope();
      if (erreur) {
        try {
          console.warn("[kwmer-webgpu] shader refus\xE9 :", erreur.message);
        } catch {
        }
        try {
          device.destroy();
        } catch {
        }
        return null;
      }
      div.insertBefore(canvas, div.firstChild);
      const dpr = Math.max(1, Math.min(opts.dpr ?? (window.devicePixelRatio || 1), 2));
      const donnees = new Float32Array(UFLOATS);
      for (let k = 0; k < NB_ANNEAUX; k++) donnees[12 + k * 4 + 2] = -1e3;
      let anneau = 0, lx = 0, ly = 0, lf = 0, lfLisse = 0, mort = false, derniere = performance.now(), raf = 0, t = 0;
      donnees[3] = opts.vent ?? 0.95;
      donnees[7] = dpr;
      const taille = () => {
        const w = Math.max(1, div.clientWidth), h = Math.max(1, div.clientHeight);
        const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }
        donnees[1] = w;
        donnees[2] = h;
      };
      const arreter = () => {
        if (mort) return;
        mort = true;
        cancelAnimationFrame(raf);
        try {
          canvas.remove();
        } catch {
        }
        try {
          device.destroy();
        } catch {
        }
      };
      device.lost?.then(() => {
        if (!mort) {
          arreter();
          try {
            opts.onPerte?.();
          } catch {
          }
        }
      });
      const dessiner = (vue) => {
        const enc = device.createCommandEncoder();
        const cp = enc.beginComputePass();
        cp.setPipeline(pCalcul);
        cp.setBindGroup(0, bgCalcul);
        cp.dispatchWorkgroups(Math.ceil(N / 64));
        cp.end();
        const rp = enc.beginRenderPass({ colorAttachments: [{ view: vue, clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: "clear", storeOp: "store" }] });
        rp.setPipeline(pMer);
        rp.setBindGroup(0, bgMer);
        rp.draw(3);
        rp.setPipeline(pPart);
        rp.setBindGroup(0, bgPart);
        rp.draw(6, N);
        rp.end();
        return enc;
      };
      const instantane = async () => {
        taille();
        const w = canvas.width, h = canvas.height, bpr = Math.ceil(w * 4 / 256) * 256;
        const tex = device.createTexture({ size: [w, h], format, usage: 1 | 16 });
        const tampon = device.createBuffer({ size: bpr * h, usage: 8 | 1 });
        device.queue.writeBuffer(ub, 0, donnees);
        const enc = dessiner(tex.createView());
        enc.copyTextureToBuffer({ texture: tex }, { buffer: tampon, bytesPerRow: bpr }, [w, h]);
        device.queue.submit([enc.finish()]);
        await tampon.mapAsync(1);
        const brut = new Uint8Array(tampon.getMappedRange().slice(0));
        tampon.unmap();
        tex.destroy();
        tampon.destroy();
        const data = new Uint8Array(w * h * 4);
        for (let y = 0; y < h; y++) data.set(brut.subarray(y * bpr, y * bpr + w * 4), y * w * 4);
        return { w, h, format: String(format), data };
      };
      const image = (maintenant) => {
        if (mort) return;
        raf = requestAnimationFrame(image);
        if (typeof document !== "undefined" && document.hidden) {
          derniere = maintenant;
          return;
        }
        const dt = Math.min(0.05, Math.max(1e-3, (maintenant - derniere) / 1e3));
        derniere = maintenant;
        t += dt;
        taille();
        lfLisse += (lf - lfLisse) * Math.min(1, dt * 4);
        donnees[0] = t;
        donnees[4] = lx;
        donnees[5] = ly;
        donnees[6] = lfLisse;
        donnees[8] = dt;
        device.queue.writeBuffer(ub, 0, donnees);
        const enc = dessiner(ctx.getCurrentTexture().createView());
        device.queue.submit([enc.finish()]);
      };
      taille();
      raf = requestAnimationFrame(image);
      return {
        canvas,
        etat: () => ({ webgl: true, webgpu: true, particules: N }),
        goutte: (x, y, force = 1) => {
          const k = 12 + anneau++ % NB_ANNEAUX * 4;
          donnees[k] = x;
          donnees[k + 1] = y;
          donnees[k + 2] = t;
          donnees[k + 3] = Math.max(0, Math.min(1.5, force));
        },
        lave: (x, y, force) => {
          lx = x;
          ly = y;
          lf = Math.max(0, Math.min(1, force));
        },
        instantane,
        arreter
      };
    } catch (e) {
      try {
        console.warn("[kwmer-webgpu] indisponible :", e?.message || e);
      } catch {
      }
      return null;
    }
  }

  function mer(conteneur, opts) {
    appels++; choix++;
    if (!voulu()) return Promise.resolve(null);
    return creerMerWebGPU(conteneur, opts || {}).then(function (m) { if (m) dernierMode = 'WebGPU'; return m; }, function () { return null; });
  }

  /* Lueur (bloom) prête à l'emploi pour un jeu three.js sur WebGPURenderer (WebGPU ou WebGL2) : le jeu fournit THREE (three.webgpu.js),
   * tsl (three.tsl.js) et bloom (jeux/commun/three-bloom.js, défaut exporté). Retourne { render() } à appeler à la place de renderer.render(),
   * ou null si le rendu ne le permet pas (WebGLRenderer classique) : le jeu garde alors son rendu simple. ?lueur=0 ou ?bloom=0 la coupe. */
  function lueur(o) {
    o = o || {};
    var q = (typeof location !== 'undefined' && location.search) || '';
    if (/[?&](lueur|bloom)=0/.test(q) || !o.renderer || !o.renderer.isWebGPURenderer || !o.THREE || !o.THREE.RenderPipeline || !o.tsl || !o.bloom) return null;
    try {
      var passe = o.tsl.pass(o.scene, o.camera), couleur = passe.getTextureNode('output');
      var Bloom = o.bloom.default || o.bloom, bl = new Bloom(couleur, o.force == null ? 1.1 : o.force, o.rayon == null ? 0.5 : o.rayon, o.seuil == null ? 0.28 : o.seuil);
      var pipe = new o.THREE.RenderPipeline(o.renderer); pipe.outputNode = couleur.add(bl);
      return { render: function () { pipe.render(); }, noeud: bl };
    } catch (e) { return null; }
  }

  global.KwFX_WEBGPU = {
    version: VERSION, voulu: voulu, detecter: detecter, choisirRendu: choisirRendu, mer: mer, lueur: lueur,
    etat: function () { return { version: VERSION, mode: dernierMode, appels: appels, choix: choix, disponible: typeof navigator !== 'undefined' && !!navigator.gpu, voulu: voulu() }; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.KwFX_WEBGPU;
})(typeof window !== 'undefined' ? window : globalThis);
