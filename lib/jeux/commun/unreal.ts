// Planches animées produites avec Unreal Engine (Niagara, rendus) et jouées par KwFX.
// Chaîne : Unreal -> séquence PNG avec alpha -> outils/unreal/planche.py -> public/jeux/unreal/<nom>.webp + .json
// Voir docs/UNREAL-VERS-KWFX.md.

export type InfosPlanche = { cols: number; rows: number; frames: number; fps: number; w: number; h: number };
export type OptionsPlanche = {
  /** Mode de fusion : "add" pour le feu, la lave et les étincelles ; "normal" pour la fumée. */
  melange?: "add" | "normal";
  alpha?: number;
  boucle?: boolean;
  /** Rotation en radians. */
  angle?: number;
};

const cache = new Map<string, Promise<PlancheAnimee | null>>();

export class PlancheAnimee {
  private constructor(readonly img: HTMLImageElement, readonly info: InfosPlanche) {}

  /** Charge <base>.webp et <base>.json ; renvoie null (sans erreur) si la planche n'existe pas encore. */
  static charger(base: string): Promise<PlancheAnimee | null> {
    let p = cache.get(base);
    if (!p) {
      p = (async () => {
        try {
          const r = await fetch(base + ".json");
          if (!r.ok) return null;
          const info = (await r.json()) as InfosPlanche;
          const img = new Image(); img.decoding = "async"; img.src = base + ".webp";
          await new Promise<void>((ok, ko) => { img.onload = () => ok(); img.onerror = () => ko(); });
          return new PlancheAnimee(img, info);
        } catch { return null; }
      })();
      cache.set(base, p);
    }
    return p;
  }

  get duree() { return this.info.frames / this.info.fps; }

  /** Dessine l'image du temps `t` (secondes depuis le début), centrée en (x, y), sur `taille` pixels de large. */
  dessiner(c: CanvasRenderingContext2D, t: number, x: number, y: number, taille: number, o: OptionsPlanche = {}) {
    const { cols, frames, fps, w, h } = this.info;
    let i = Math.floor(t * fps);
    if (o.boucle) i = ((i % frames) + frames) % frames;
    else if (i < 0 || i >= frames) return false;
    const sx = (i % cols) * w, sy = Math.floor(i / cols) * h;
    const k = taille / w;
    c.save();
    c.globalAlpha *= o.alpha ?? 1;
    if (o.melange === "add") c.globalCompositeOperation = "lighter";
    c.translate(x, y);
    if (o.angle) c.rotate(o.angle);
    c.drawImage(this.img, sx, sy, w, h, -taille / 2, -(h * k) / 2, taille, h * k);
    c.restore();
    return true;
  }
}

/** Petit gestionnaire : lance des planches à un endroit et les dessine jusqu'à leur fin. */
export class LecteurPlanches {
  private actifs: { p: PlancheAnimee; t0: number; x: number; y: number; taille: number; o: OptionsPlanche }[] = [];
  jouer(p: PlancheAnimee | null, maintenant: number, x: number, y: number, taille: number, o: OptionsPlanche = {}) {
    if (p) this.actifs.push({ p, t0: maintenant, x, y, taille, o });
  }
  dessiner(c: CanvasRenderingContext2D, maintenant: number) {
    this.actifs = this.actifs.filter((a) => a.p.dessiner(c, maintenant - a.t0, a.x, a.y, a.taille, a.o) || a.o.boucle);
  }
  vider() { this.actifs.length = 0; }
}
