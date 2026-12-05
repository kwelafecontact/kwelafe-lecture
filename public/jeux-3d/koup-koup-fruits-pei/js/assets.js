// Chargement des lots de sprites : précharge uniquement ce que le niveau courant utilise,
// signale les fichiers manquants et fournit un repli dessiné (jamais d'écran cassé).
export class Banque {
  constructor(manifest, base = "") {
    this.m = manifest; this.base = base; this.imgs = new Map();
    this.manquants = []; this.charges = new Set(); this.octets = 0;
  }
  _load(entry) {
    if (this.imgs.has(entry.id)) return this.imgs.get(entry.id);
    const p = new Promise(res => {
      const im = new Image(); im.decoding = "async";
      im.onload = () => { entry.__img = im; res(im); };
      im.onerror = () => { this.manquants.push(entry.fichier); console.warn("[KFP] sprite manquant :", entry.fichier); entry.__img = null; res(null); };
      im.src = this.base + entry.fichier;
    });
    this.imgs.set(entry.id, p); return p;
  }
  /** Précharge tous les états d'une liste de fruits. Résout quand tout est traité (même en erreur). */
  async lot(ids, onProgress) {
    const todo = [];
    for (const id of ids) {
      if (this.charges.has(id)) continue;
      for (const arr of Object.values(this.m.fruits[id].roles)) for (const e of arr) todo.push(e);
    }
    let done = 0;
    await Promise.all(todo.map(e => this._load(e).then(() => { done++; onProgress && onProgress(done / todo.length); })));
    for (const id of ids) this.charges.add(id);
  }
  img(entry) { return entry && entry.__img || null; }
  fruit(id) { return this.m.fruits[id]; }
  /** Images chargées d'un rôle, vides si absent ou manquant. */
  role(id, role) { return (this.m.fruits[id].roles[role] || []).map(e => e.__img).filter(Boolean); }
  entier(id) { return this.img(this.m.fruits[id].roles.entier[0]); }
  decharger(ids) { for (const id of ids) { this.charges.delete(id); for (const arr of Object.values(this.m.fruits[id].roles)) for (const e of arr) { this.imgs.delete(e.id); e.__img = null; } } }
}
