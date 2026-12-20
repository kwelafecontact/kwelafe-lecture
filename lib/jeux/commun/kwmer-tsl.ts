// Mer TSL de Kwélafé : la mer où la lave arrive, dessinée avec les matériaux du module KwFX_TSL (three.js, WebGPURenderer).
// Eau à profondeur réelle (turquoise au rivage, bleu au large), écume, caustiques, langue de lave qui entre dans l'eau, vapeur, lueur.
// Même interface que la mer WebGPU (`canvas`, `etat()`, `goutte()`, `lave()`, `instantane()`, `arreter()`) : le jeu choisit.
// three.js (2 Mo) n'est chargé que si WebGPU est là. Sans WebGPU, avec ?tsl=0 ou ?webgpu=0, ou au moindre échec, ce module rend null
// et le jeu garde sa mer WebGPU brute, puis sa mer KwFX, puis sa mer dessinée.
// Testé dans Chromium seulement (WebGPU logiciel). Non testé sur iPhone ni iPad.
import { webgpuActif } from "./kwmer-webgpu";

export type MerTSL = {
  canvas: HTMLCanvasElement;
  etat: () => { webgl: true; webgpu: true; tsl: true; particules: number; qualite: number };
  goutte: (x: number, y: number, force?: number) => void;
  lave: (x: number, y: number, force: number) => void;
  instantane: () => Promise<{ w: number; h: number; format: string; data: Uint8Array }>;
  arreter: () => void;
};
type Options = { base?: string; qualite?: number; heure?: number; dpr?: number; onPerte?: () => void };

/** TSL voulu ? Il faut WebGPU, et `?tsl=0` le coupe. */
export function tslActif(): boolean {
  try { return webgpuActif() && new URLSearchParams(location.search).get("tsl") !== "0"; } catch { return false; }
}
function script(url: string): Promise<void> {
  return new Promise((ok, non) => { const s = document.createElement("script"); s.src = url; s.onload = () => ok(); s.onerror = () => non(new Error("script " + url)); document.head.appendChild(s); });
}

export async function creerMerTSL(div: HTMLElement, opts: Options = {}): Promise<MerTSL | null> {
  if (!tslActif()) return null;
  // Sur un pilote fragile, three.js laisse échapper des promesses rejetées (périphérique perdu) : on les prend pour ce qu'elles sont, une panne de la mer.
  let panne: () => void = () => { /* défini plus bas */ }, casse = false;
  const ecoute = (e: PromiseRejectionEvent) => { const m = String((e.reason && e.reason.message) || e.reason || ""); if (/popErrorScope|GPUDevice|GPUBuffer|device is lost|Instance dropped/i.test(m)) { e.preventDefault(); casse = true; panne(); } };
  window.addEventListener("unhandledrejection", ecoute);
  const delai = new Promise<null>((f) => setTimeout(() => f(null), 12000));
  const m = await Promise.race([monter(div, opts, (f) => { panne = f; }, () => casse), delai]);
  if (!m) { casse = true; panne(); window.removeEventListener("unhandledrejection", ecoute); return null; }
  const arreter = m.arreter; m.arreter = () => { window.removeEventListener("unhandledrejection", ecoute); arreter(); };
  return m;
}
async function monter(div: HTMLElement, opts: Options, surPanne: (f: () => void) => void, casse: () => boolean): Promise<MerTSL | null> {
  let renderer: any = null, mort = false, raf = 0;
  surPanne(() => { mort = true; try { renderer?.dispose?.(); } catch { /* rien */ } });
  try {
    // Un périphérique déjà perdu (pilote instable) : on le sait avant de charger three.js, et le jeu passe à la mer suivante.
    const adaptateur = await (navigator as any).gpu.requestAdapter(); if (!adaptateur) return null;
    const device: any = await adaptateur.requestDevice(); let perdu = false;
    device.lost?.then(() => { perdu = true; });
    await new Promise((f) => setTimeout(f, 120));
    if (perdu) return null;
    const base = opts.base ?? "/jeux-3d/commun/";
    const uT = base + "three.webgpu.js", uN = base + "three.tsl.js";
    const [THREE, T]: any[] = await Promise.all([import(/* webpackIgnore: true */ uT), import(/* webpackIgnore: true */ uN)]);
    if (!(window as any).KwFX_TSL) await script(base + "kwelafe-fx-tsl.js");
    const K = (window as any).KwFX_TSL; if (!K) return null;
    const canvas = document.createElement("canvas"); canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none";
    renderer = new THREE.WebGPURenderer({ canvas, antialias: true, alpha: true, device });
    await renderer.init();
    if (perdu || !renderer.backend?.isWebGPUBackend) { try { renderer.dispose?.(); } catch { /* rien */ } return null; }
    const lib = K.creer({ THREE, T, renderer, qualite: opts.qualite ?? 2 });
    if (!lib) { renderer.dispose?.(); return null; }
    try { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; } catch { /* étalonnage absent */ }
    renderer.setClearColor(0x000000, 0);
    const dpr = Math.min(opts.dpr ?? (window.devicePixelRatio || 1), 2);

    // La bande de mer vue de trois quarts : le haut de la bande est le rivage (sous la grille), le bas est le large.
    const scene = new THREE.Scene(), INCL = 0.9, PROF = 2 / Math.sin(INCL);   // PROF : profondeur de mer visible, en unités
    const camera = new THREE.OrthographicCamera(-4, 4, 1, -1, 0.1, 60);
    camera.position.set(0, Math.sin(INCL) * 20, Math.cos(INCL) * 20); camera.lookAt(0, 0, 0);
    const c = lib.heure(opts.heure ?? 17.4);                                      // fin d'après-midi : lumière chaude, comme le ciel du jeu
    const soleil = new THREE.DirectionalLight(new THREE.Color().setRGB(c.couleur[0], c.couleur[1], c.couleur[2]), c.intensite * 0.9);
    soleil.position.set(c.direction[0] * 20, c.direction[1] * 20, -Math.abs(c.direction[2]) * 20 - 6); scene.add(soleil);   // le soleil est derrière la grille : ses éclats viennent vers nous
    scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x3a2f2a, 0.75));
    const sable = lib.roche({ type: "sable", couleur: 0x4a4038, echelle: 0.9 });  // sable noir du Sud sauvage, éclairci par l'eau
    const gf = new THREE.PlaneGeometry(60, PROF + 2, 80, 16); gf.rotateX(-Math.PI / 2);
    const P = gf.attributes.position;
    for (let i = 0; i < P.count; i++) { const k = (P.getZ(i) + PROF / 2) / PROF; P.setY(i, -0.03 - Math.pow(Math.max(0, k), 1.15) * 1.25 + Math.sin(P.getX(i) * 1.3) * 0.03); }
    gf.computeVertexNormals(); scene.add(new THREE.Mesh(gf, sable.materiau));
    const eau = lib.eau({ vagues: 0.035, profondeurMax: 0.9, echelle: 2.2, clarte: 0.6, ecume: 0.8, caustiques: 0.8 });
    const ge = new THREE.PlaneGeometry(60, PROF + 2, 150, 24); ge.rotateX(-Math.PI / 2); const mEau = new THREE.Mesh(ge, eau.materiau); mEau.renderOrder = 1; scene.add(mEau);
    // la lave : une langue qui descend du rivage dans l'eau, la vapeur au-dessus, et sa lueur
    const lave = lib.lave({ echelle: 3.2, vitesse: 0.25, quantite: 1 });
    const gl = new THREE.CircleGeometry(1, 40); gl.rotateX(-Math.PI / 2);
    const Q = gl.attributes.position; for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), z = Q.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); const rr = 1 + 0.16 * Math.sin(a * 5 + 1) + 0.1 * Math.sin(a * 9); Q.setX(i, x * rr); Q.setZ(i, z * rr); Q.setY(i, 0.1 * (1 - r * r)); }
    gl.computeVertexNormals();
    const langue = new THREE.Mesh(gl, lave.materiau); langue.renderOrder = 2; langue.visible = false; scene.add(langue);
    const vapeur = lib.brume({ densite: 0, monte: true, echelle: 1.4 });
    const fumee = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), vapeur.materiau); fumee.renderOrder = 3; fumee.quaternion.copy(camera.quaternion); scene.add(fumee);
    const feu = new THREE.PointLight(0xff5a1e, 0, 6, 1.6); scene.add(feu);
    try {   // le ciel sert d'éclairage d'environnement : l'eau le reflète
      const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), lib.ciel().materiau));
      const rt = new THREE.PMREMGenerator(renderer).fromScene(sc, 0.02, 0.1, 100); scene.environment = rt.texture; scene.environmentIntensity = 0.55;
    } catch { /* sans environnement, l'eau garde ses éclats de soleil */ }

    let lx = 0, lf = 0, lfLisse = 0, t = 0, derniere = performance.now(), dessin = 0, W = 0, H = 0;
    const taille = () => {
      const w = Math.max(2, div.clientWidth), h = Math.max(2, div.clientHeight);
      if (w === W && h === H) return; W = w; H = h;
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      camera.left = -w / h; camera.right = w / h; camera.top = 1; camera.bottom = -1; camera.updateProjectionMatrix();
    };
    const placer = () => {
      const x = W ? (lx / W - 0.5) * 2 * (W / H) : 0, zRive = -PROF / 2;
      const k = lfLisse, long = 0.25 + k * 0.75;
      langue.visible = k > 0.02; langue.scale.set(0.5 + k * 0.45, 1, long); langue.position.set(x, 0.02, zRive + long * 0.75);
      lave.regler({ quantite: 0.55 + k * 0.45, froid: 0 });
      fumee.position.set(x, 0.75, zRive + long * 1.2); vapeur.regler({ densite: Math.min(0.85, k * 0.9) });
      feu.position.set(x, 0.6, zRive + long); feu.intensity = k * 7 * (0.9 + 0.1 * Math.sin(t * 0.8));
    };
    let perte = () => { /* défini plus bas */ };
    const image = (maintenant: number) => {
      if (mort) return; raf = requestAnimationFrame(image);
      if (document.hidden) { derniere = maintenant; return; }
      if (maintenant - dessin < 30) return; dessin = maintenant;                  // 30 images par seconde suffisent à la mer
      const dt = Math.min(0.1, Math.max(0.001, (maintenant - derniere) / 1000)); derniere = maintenant; t += dt;
      lfLisse += (lf - lfLisse) * Math.min(1, dt * 3);
      try { taille(); placer(); lib.maj(t); renderer.render(scene, camera); } catch { perte(); }
    };
    const arreter = () => { if (mort) return; mort = true; cancelAnimationFrame(raf); try { canvas.remove(); renderer.dispose?.(); } catch { /* déjà libéré */ } };
    perte = () => { if (mort) return; arreter(); try { opts.onPerte?.(); } catch { /* rien */ } };
    surPanne(perte);
    renderer.onDeviceLost = perte; device.lost?.then(perte);
    if (casse() || mort) { try { renderer.dispose?.(); } catch { /* rien */ } return null; }
    renderer.render(scene, camera); await new Promise((f) => setTimeout(f, 250));   // première image : si le pilote casse, c'est maintenant
    if (casse() || mort || perdu) { try { renderer.dispose?.(); } catch { /* rien */ } return null; }
    div.appendChild(canvas); taille(); raf = requestAnimationFrame(image);

    return {
      canvas,
      etat: () => ({ webgl: true as const, webgpu: true as const, tsl: true as const, particules: 0, qualite: lib.qualite() }),
      goutte: () => { /* les ronds viennent des vagues elles-mêmes */ },
      lave: (x, _y, force) => { lx = x; lf = Math.max(0, Math.min(1, force)); },
      instantane: async () => {
        taille(); placer(); lib.maj(t);
        const w = Math.round(W * dpr), h = Math.round(H * dpr), rt = new THREE.RenderTarget(w, h);
        renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null);
        const data = new Uint8Array(await renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h)); rt.dispose();
        return { w, h, format: "rgba8unorm", data };
      },
      arreter,
    };
  } catch (e) {
    try { console.warn("[kwmer-tsl] indisponible :", (e as Error)?.message || e); renderer?.dispose?.(); } catch { /* rien */ }
    return null;
  }
}
