// Mer WebGPU de Kwélafé : la mer où la lave arrive, calculée par la carte graphique (WebGPU).
// Un seul canvas : vagues, reflets du soleil, caustiques, écume de rivage, anneaux quand la lave tombe à l'eau,
// lueur orange de la coulée, et jusqu'à 768 particules (bulles, braises, écume chaude) simulées par un compute shader.
// Même interface que la mer KwFX (`canvas`, `etat()`, `goutte()`, `arreter()`), plus `lave()` : le jeu choisit l'une ou l'autre.
// Sans WebGPU (ou avec ?webgpu=0), ce module ne fait rien : le jeu garde sa mer KwFX, puis son ancienne mer dessinée.
// Aucune dépendance : WebGPU brut, pour rester léger sur iPhone et iPad.

export type MerWebGPU = {
  canvas: HTMLCanvasElement;
  etat: () => { webgl: true; webgpu: true; particules: number };
  /** Un anneau à la surface (x, y en pixels CSS du conteneur, force de 0 à 1). */
  goutte: (x: number, y: number, force?: number) => void;
  /** Lave qui coule dans l'eau : position en pixels CSS du conteneur et intensité de 0 à 1 (0 = rien). */
  lave: (x: number, y: number, force: number) => void;
  /** Relit une image rendue (pour les tests : une capture d'écran ne voit pas un canvas WebGPU). Pixels BGRA ou RGBA selon `format`. */
  instantane: () => Promise<{ w: number; h: number; format: string; data: Uint8Array }>;
  arreter: () => void;
};

type Options = { vent?: number; particules?: number; dpr?: number; onPerte?: () => void };

/** WebGPU voulu ? `?webgpu=0` le coupe, `?webgpu=1` l'impose. Sans navigator.gpu, jamais. */
export function webgpuActif(): boolean {
  try {
    if (typeof navigator === "undefined" || !(navigator as any).gpu) return false;
    const q = new URLSearchParams(location.search).get("webgpu");
    return q !== "0";
  } catch { return false; }
}

const NB_ANNEAUX = 8;

const WGSL_COMMUN = /* wgsl */ `
struct U { a: vec4f, b: vec4f, c: vec4f, d: array<vec4f, ${NB_ANNEAUX}> };
// a : temps, largeur, hauteur (pixels CSS), vent   b : lave x, lave y, force, dpr   c : dt
@group(0) @binding(0) var<uniform> u: U;
fn h21(p: vec2f) -> f32 { var q = fract(p * vec2f(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
`;

const WGSL_MER = WGSL_COMMUN + /* wgsl */ `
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
  // caustiques : filets de lumière qui glissent sur le fond
  let c1 = vn(p * 0.06 + vec2f(t * 0.2, -t * 0.15)); let c2 = vn(p * 0.1 - vec2f(t * 0.17, -t * 0.11));
  let ca = pow(clamp(1.0 - abs(c1 - c2) * 2.2, 0.0, 1.0), 6.0);
  col += ca * 0.2 * (1.0 - prof) * vec3f(0.7, 1.0, 1.0);
  // écume du rivage
  let rive = 1.0 - smoothstep(0.0, 0.24, prof);
  let ecume = rive * smoothstep(0.45, 0.8, fbm(p * vec2f(0.09, 0.22) + vec2f(t * 0.25, -t * 0.5)));
  col = mix(col, vec3f(0.95, 0.98, 1.0), ecume * 0.7);
  // la coulée qui entre dans l'eau : lueur orange qui palpite, eau qui chauffe autour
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

const WGSL_CALCUL = WGSL_COMMUN + /* wgsl */ `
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
      // bulle de vapeur : monte vers la surface en oscillant, éclate en haut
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

const WGSL_PARTICULES = WGSL_COMMUN + /* wgsl */ `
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

/** Prépare la mer WebGPU dans `div`. Renvoie null si WebGPU manque ou échoue (le jeu garde alors son ancienne mer). */
export async function creerMerWebGPU(div: HTMLElement, opts: Options = {}): Promise<MerWebGPU | null> {
  if (!webgpuActif()) return null;
  const gpu = (navigator as any).gpu;
  try {
    const adaptateur = await gpu.requestAdapter();
    if (!adaptateur) return null;
    const device = await adaptateur.requestDevice();
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block";
    const ctx = canvas.getContext("webgpu") as any;
    if (!ctx) return null;
    const format = gpu.getPreferredCanvasFormat();
    ctx.configure({ device, format, alphaMode: "premultiplied" });

    const N = Math.max(64, Math.min(2048, opts.particules ?? 768));
    const UFLOATS = 12 + NB_ANNEAUX * 4;
    const ub = device.createBuffer({ size: UFLOATS * 4, usage: 0x40 | 0x08 });   // UNIFORM | COPY_DST
    const pb = device.createBuffer({ size: N * 32, usage: 0x80 | 0x08 });         // STORAGE | COPY_DST
    device.queue.writeBuffer(pb, 0, new Float32Array(N * 8));                      // toutes mortes (life = 0)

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
    if (erreur) { try { console.warn("[kwmer-webgpu] shader refusé :", erreur.message); } catch { /* rien */ } try { device.destroy(); } catch { /* rien */ } return null; }

    div.insertBefore(canvas, div.firstChild);
    const dpr = Math.max(1, Math.min(opts.dpr ?? (window.devicePixelRatio || 1), 2));
    const donnees = new Float32Array(UFLOATS);
    for (let k = 0; k < NB_ANNEAUX; k++) donnees[12 + k * 4 + 2] = -1000;       // anneaux libres
    let anneau = 0, lx = 0, ly = 0, lf = 0, lfLisse = 0, mort = false, derniere = performance.now(), raf = 0, t = 0;
    donnees[3] = opts.vent ?? 0.95; donnees[7] = dpr;

    const taille = () => {
      const w = Math.max(1, div.clientWidth), h = Math.max(1, div.clientHeight);
      const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      donnees[1] = w; donnees[2] = h;
    };
    const arreter = () => { if (mort) return; mort = true; cancelAnimationFrame(raf); try { canvas.remove(); } catch { /* rien */ } try { device.destroy(); } catch { /* rien */ } };
    device.lost?.then(() => { if (!mort) { arreter(); try { opts.onPerte?.(); } catch { /* rien */ } } });

    const dessiner = (vue: any) => {
      const enc = device.createCommandEncoder();
      const cp = enc.beginComputePass(); cp.setPipeline(pCalcul); cp.setBindGroup(0, bgCalcul); cp.dispatchWorkgroups(Math.ceil(N / 64)); cp.end();
      const rp = enc.beginRenderPass({ colorAttachments: [{ view: vue, clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: "clear", storeOp: "store" }] });
      rp.setPipeline(pMer); rp.setBindGroup(0, bgMer); rp.draw(3);
      rp.setPipeline(pPart); rp.setBindGroup(0, bgPart); rp.draw(6, N);
      rp.end();
      return enc;
    };
    const instantane = async () => {
      taille();
      const w = canvas.width, h = canvas.height, bpr = Math.ceil((w * 4) / 256) * 256;
      const tex = device.createTexture({ size: [w, h], format, usage: 0x01 | 0x10 });   // COPY_SRC | RENDER_ATTACHMENT
      const tampon = device.createBuffer({ size: bpr * h, usage: 0x08 | 0x01 });         // COPY_DST | MAP_READ
      device.queue.writeBuffer(ub, 0, donnees);
      const enc = dessiner(tex.createView());
      enc.copyTextureToBuffer({ texture: tex }, { buffer: tampon, bytesPerRow: bpr }, [w, h]);
      device.queue.submit([enc.finish()]);
      await tampon.mapAsync(1);   // READ
      const brut = new Uint8Array(tampon.getMappedRange().slice(0));
      tampon.unmap(); tex.destroy(); tampon.destroy();
      const data = new Uint8Array(w * h * 4);
      for (let y = 0; y < h; y++) data.set(brut.subarray(y * bpr, y * bpr + w * 4), y * w * 4);
      return { w, h, format: String(format), data };
    };

    const image = (maintenant: number) => {
      if (mort) return;
      raf = requestAnimationFrame(image);
      if (typeof document !== "undefined" && document.hidden) { derniere = maintenant; return; }
      const dt = Math.min(0.05, Math.max(0.001, (maintenant - derniere) / 1000)); derniere = maintenant; t += dt;
      taille();
      lfLisse += (lf - lfLisse) * Math.min(1, dt * 4);   // la lueur monte et redescend sans à-coup
      donnees[0] = t; donnees[4] = lx; donnees[5] = ly; donnees[6] = lfLisse; donnees[8] = dt;
      device.queue.writeBuffer(ub, 0, donnees);
      const enc = dessiner(ctx.getCurrentTexture().createView());
      device.queue.submit([enc.finish()]);
    };
    taille();
    raf = requestAnimationFrame(image);

    return {
      canvas,
      etat: () => ({ webgl: true as const, webgpu: true as const, particules: N }),
      goutte: (x, y, force = 1) => { const k = 12 + (anneau++ % NB_ANNEAUX) * 4; donnees[k] = x; donnees[k + 1] = y; donnees[k + 2] = t; donnees[k + 3] = Math.max(0, Math.min(1.5, force)); },
      lave: (x, y, force) => { lx = x; ly = y; lf = Math.max(0, Math.min(1, force)); },
      instantane,
      arreter,
    };
  } catch (e) {
    try { console.warn("[kwmer-webgpu] indisponible :", (e as Error)?.message || e); } catch { /* rien */ }
    return null;
  }
}
