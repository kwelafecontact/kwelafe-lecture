"use client";
// Insectes 3D de KwFX (public/jeux-3d/commun/kwelafe-fx-insectes3d.js) dans les jeux dessinés en 2D.
// Une petite scène three.js est dessinée à part (fond transparent), puis recopiée dans le canvas du jeu :
// les insectes volent, se posent et marchent par-dessus le décor sans que le jeu change de moteur.
// Tout est facultatif : si les animations sont coupées, si WebGL manque ou si un chargement échoue, le jeu continue sans.
import { directeurFx, preparerFx } from "../../kwfx";

type Insecte = { liberer: () => void; errer?: (z: unknown) => void; position?: () => number[] };
type Moteur = { creer: (espece: string, o?: Record<string, unknown>) => Insecte; maj: (dt: number) => void; liberer: () => void; vent?: (v: number) => void };
export type OptsVue = {
  largeur: number; hauteur: number;
  /** « dessus » : on regarde le jardin d'en haut (insectes qui volent sur tout l'écran) ; « face » : un seul insecte cadré de près. */
  camera?: "dessus" | "face";
  /** Taille des insectes (0,1 = dix fois nature). */
  echelle?: number;
  qualite?: number | "auto";
};

let promesseModule: Promise<boolean> | null = null;
function chargerModule(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if ((window as any).KwFX_INSECTES3D) return Promise.resolve(true);
  if (!promesseModule) {
    promesseModule = new Promise((ok) => {
      const s = document.createElement("script");
      s.src = "/jeux-3d/commun/kwelafe-fx-insectes3d.js?v=1";
      s.async = true;
      s.onload = () => ok(!!(window as any).KwFX_INSECTES3D);
      s.onerror = () => ok(false);
      document.head.appendChild(s);
    });
  }
  return promesseModule;
}

export class VueInsectes {
  private moteur: Moteur | null = null;
  private liste: Insecte[] = [];
  private mort = false;
  private suivi = [0, 1.3, 0];
  private constructor(
    private THREE: any, private renderer: any, private scene: any, private camera: any,
    moteur: Moteur, public L: number, public H: number, private dpr: number, private mode: "dessus" | "face",
  ) { this.moteur = moteur; }

  /** Prépare la vue. Renvoie null si les insectes ne peuvent pas être affichés (animations coupées, WebGL absent...). */
  static async creer(o: OptsVue): Promise<VueInsectes | null> {
    try {
      await preparerFx({});
      if (!directeurFx()) return null;   // animations coupées ou KwFX absent : pas d'insectes
      if (!(await chargerModule())) return null;
      const fx2: any = directeurFx();
      if (!fx2 || typeof fx2.insectes3d !== "function") return null;
      const THREE: any = await import("three");
      const dpr = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 1.5);
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
      renderer.setPixelRatio(dpr);
      renderer.setSize(Math.max(8, o.largeur), Math.max(8, o.hauteur), false);
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x6a8a50, 1.4));
      const soleil = new THREE.DirectionalLight(0xfff0d0, 2.6); soleil.position.set(4, 9, 5); scene.add(soleil);
      const mode = o.camera || "dessus";
      const camera = new THREE.PerspectiveCamera(mode === "face" ? 30 : 36, o.largeur / o.hauteur, 0.05, 80);
      const moteur: Moteur = fx2.insectes3d({ THREE, scene, qualite: o.qualite ?? "auto", echelle: o.echelle ?? (mode === "face" ? 0.1 : 0.1) });
      const v = new VueInsectes(THREE, renderer, scene, camera, moteur, o.largeur, o.hauteur, dpr, mode);
      v.cadrer();
      return v;
    } catch {
      return null;
    }
  }

  private cadrer() {
    const c = this.camera;
    c.aspect = this.L / this.H;
    if (this.mode === "face") c.position.set(0, 3.0, 2.2); else c.position.set(0, 11, 6.5);
    c.lookAt(0, this.mode === "face" ? 1.25 : 1.2, 0);
    c.updateProjectionMatrix();
  }

  /** Zone où les insectes volent : toute la largeur visible en mode « dessus ». */
  zone() {
    const rx = this.mode === "face" ? 0.35 : 5.6;
    return { centre: [0, this.mode === "face" ? 1.3 : 1.6, 0], rayon: rx };
  }

  ajouter(espece: string, o: Record<string, unknown> = {}): Insecte | null {
    if (this.mort || !this.moteur) return null;
    try {
      const z = this.zone();
      const a = this.moteur.creer(espece, { position: [z.centre[0] + (Math.random() - 0.5) * z.rayon, z.centre[1], z.centre[2] + (Math.random() - 0.5) * 2], zone: z, ...o });
      this.liste.push(a);
      return a;
    } catch { return null; }
  }
  retirer(a: Insecte) { try { a.liberer(); } catch { /* rien */ } this.liste = this.liste.filter((x) => x !== a); }
  get nombre() { return this.liste.length; }

  redim(L: number, H: number) {
    if (this.mort || (Math.abs(L - this.L) < 2 && Math.abs(H - this.H) < 2)) return;
    this.L = L; this.H = H;
    this.renderer.setSize(Math.max(8, L), Math.max(8, H), false);
    this.cadrer();
  }

  maj(dt: number) { if (!this.mort && this.moteur) { try { this.moteur.maj(Math.min(dt, 0.05)); } catch { /* un insecte qui plante ne bloque pas le jeu */ } } }

  /** Dessine la scène puis la recopie dans le canvas du jeu à la position et à la taille voulues. */
  dessiner(ctx: CanvasRenderingContext2D, x = 0, y = 0, w = this.L, h = this.H) {
    if (this.mort) return;
    try {
      // Vue « face » : la caméra suit doucement l'insecte pour qu'il reste cadré, même quand il vole.
      const cible = this.mode === "face" && this.liste[0] && this.liste[0].position ? this.liste[0].position!() : null;
      if (cible && cible.length === 3 && cible.every((n) => isFinite(n))) {
        const k = 0.18;
        this.suivi[0] += (cible[0] - this.suivi[0]) * k; this.suivi[1] += (cible[1] - this.suivi[1]) * k; this.suivi[2] += (cible[2] - this.suivi[2]) * k;
        this.camera.position.set(this.suivi[0], this.suivi[1] + 1.75, this.suivi[2] + 2.2);
        this.camera.lookAt(this.suivi[0], this.suivi[1], this.suivi[2]);
      }
      this.renderer.render(this.scene, this.camera);
      ctx.drawImage(this.renderer.domElement, x, y, w, h);
    } catch { /* WebGL perdu : on n'affiche plus les insectes */ this.mort = true; }
  }

  detruire() {
    if (this.mort && !this.renderer) return;
    this.mort = true;
    try { this.moteur?.liberer(); } catch { /* rien */ }
    try { this.renderer.dispose(); this.renderer.forceContextLoss(); } catch { /* rien */ }
    this.moteur = null; this.liste = [];
  }
}
