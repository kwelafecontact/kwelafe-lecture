/* KwFX Nature vivante (RC5) : la baie générée (procedural.js) prend vie.
   Caps de basalte, falaise, îlot et arbres de La Réunion (cocotier, vacoa, filao, flamboyant, jacaranda, frangipanier).
   Les arbres plient au vent du jeu, se tordent dans l'orage, s'assombrissent la nuit ; les arbres en fleurs lâchent des pétales qui
   dérivent avec le vent. Règles et formules seulement, aucun apprentissage. Jamais d'hibiscus.
   Module indépendant : l'hôte fournit un contexte C (voir creerNature). */
import { genererBaie, dessinerRoche, dessinerArbre, echantillon, creerRng } from './procedural.js?v=1';

/** C : { THREE, scene, rnd, clamp, W(), H(), geo, zCiel, toW, pxW, part, PN, meteo, nuit(), etat(), fait(id, montrer) } */
export function creerNature(C) {
  const { THREE, scene, rnd, clamp } = C;
  const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t; };
  const sprite = (map, ordre, centre) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: true, depthWrite: false })); s.renderOrder = ordre; s.visible = false; s.center.set(centre[0], centre[1]); scene.add(s); return s; };
  const place = (s, x, y, zw, w, h) => { s.position.copy(C.toW(x, y, zw)); const k = C.pxW(zw); s.scale.set(w * k, h * k, 1); };
  const Z = () => C.zCiel + 6;
  const N = { baie: null, roches: [], arbres: [], t: 0, petales: 0, nbRegen: 0, espVues: [] };

  function liberer() {
    for (const o of N.roches.concat(N.arbres)) { scene.remove(o.spr); if (o.spr.material.map) o.spr.material.map.dispose(); o.spr.material.dispose(); }
    N.roches = []; N.arbres = [];
  }
  /** Construit tout le décor pour une graine. Appelée à chaque nouvelle partie et à chaque niveau (même graine : même baie). */
  function regenerer(seed) {
    liberer(); const b = N.baie = genererBaie(seed); N.nbRegen++;
    const rng = creerRng(seed ^ 0xA5A5);
    b.caps.forEach((c, ci) => {
      const o = { kind: 'cap', c, spr: sprite(tex(dessinerRoche(c.crete, c.type !== 'falaise', seed + ci * 31)), 0.2, [c.cote === 'gauche' ? 0 : 1, 0]) };
      N.roches.push(o);
      c.arbres.forEach((a, ai) => N.arbres.push({ a, c, cap: o, spr: sprite(tex(dessinerArbre(a.esp, a.fleuri, a.graine)), 0.25 + ai * 0.001, [0.5, 0]) }));
    });
    if (b.ilot) {
      const il = b.ilot, o = { kind: 'ilot', c: il, spr: sprite(tex(dessinerRoche(il.crete, true, il.graine)), 0.18, [0.5, 0]) }; N.roches.push(o);
      if (il.arbre) N.arbres.push({ a: { esp: il.arbre, fleuri: false, echelle: 0.55, ph: rng() * 6, pr: 1.1, u: 0.5 }, c: il, cap: o, ilot: true, spr: sprite(tex(dessinerArbre(il.arbre, false, il.graine + 7)), 0.19, [0.5, 0]) });
    }
    return b;
  }

  // ---------------------------------------------------------------- vie
  const posRoche = (o, W, H, hy) => {
    const c = o.c, w = c.larg * W, h = c.haut * H;
    if (o.kind === 'ilot') return { x: c.x * W, y: hy + 2, w, h, gauche: c.x * W - w / 2 };
    const gauche = c.cote === 'gauche' ? -w * 0.06 : W - w * 0.94; return { x: gauche + w / 2, y: hy + 2, w, h, gauche };
  };
  function maj(dt) {
    const W = C.W(), H = C.H(), geo = C.geo; if (!geo.hy || !N.baie) return; N.t += dt;
    const m = C.meteo, nuit = C.nuit(), vent = clamp(m.vent, -1, 1), tempete = clamp(m.orage + m.pluie * 0.5, 0, 1);
    const sombre = clamp(1 - 0.66 * nuit - 0.18 * tempete, 0.25, 1), jouer = ['menu', 'jeu', 'renforts', 'placement', 'pause', 'fin'].includes(C.etat());
    const gris = 0.9 * sombre; // la brume et la nuit éteignent les couleurs de la baie
    for (const o of N.roches) { const p = posRoche(o, W, H, geo.hy); place(o.spr, o.kind === 'ilot' ? p.x : p.gauche, p.y, Z(), p.w, p.h * (o.kind === 'ilot' ? 1 : 1)); o.spr.center.set(o.kind === 'ilot' ? 0.5 : 0, 0); o.spr.material.color.setRGB(gris, gris, Math.min(1, gris * 1.06 + 0.02 * nuit)); o.spr.visible = jouer; }
    N.petales = 0;
    for (const t of N.arbres) {
      const p = posRoche(t.cap, W, H, geo.hy), u = t.ilot ? 0.5 : t.a.u, c = t.c, xs = t.ilot ? p.x : p.gauche + u * p.w;
      const yc = p.y - p.h * ((10 + echantillon(c.crete, u) * 106) / 128) + 5, hauteur = clamp(Math.min(W, H * 1.15) * 0.125 * t.a.echelle * (t.ilot ? 0.7 : 1) * (t.cap && !t.ilot ? 0.7 + 0.5 * (c.haut / 0.1) : 1), 28, 200), larg = hauteur * 0.8;
      // balancement : plus de vent, plus d'orage, plus d'amplitude ; chaque essence a son tempérament
      const souple = { cocotier: 1.25, vacoa: 0.8, filao: 1.6, flamboyant: 0.7, jacaranda: 0.8, frangipanier: 0.55 }[t.a.esp] || 1;
      const amp = (0.012 + 0.05 * Math.abs(vent) + 0.07 * tempete) * souple, rot = vent * 0.05 * souple + Math.sin(N.t * t.a.pr * (1 + 1.4 * tempete) + t.a.ph) * amp + Math.sin(N.t * 2.3 * t.a.pr + t.a.ph * 2) * amp * 0.35;
      t.rot = rot; t.spr.material.rotation = rot; t.spr.material.color.setRGB(gris, gris, Math.min(1, gris * 1.06 + 0.02 * nuit));
      place(t.spr, xs, yc, Z() + 0.2, larg, hauteur); t.spr.visible = jouer; t.x = xs; t.y = yc; t.h = hauteur;
      // pétales : seulement par temps praticable, une pincée à la fois, poussés par le vent
      if (t.a.fleuri && jouer && tempete < 0.55 && nuit < 0.8) {
        N.petales++;
        if (Math.random() < dt * (0.9 + 2.4 * Math.abs(vent))) {
          const col = t.a.esp === 'flamboyant' ? [0.9, 0.16, 0.1] : t.a.esp === 'jacaranda' ? [0.62, 0.5, 0.86] : [1, 0.98, 0.92];
          C.part(C.PN, { x: xs + rnd(-0.3, 0.3) * larg, y: yc - hauteur * rnd(0.5, 0.75), vx: vent * 70 + rnd(-8, 10), vy: rnd(-4, 10), gy: 26, fr: 0.2, vie: rnd(2.2, 3.6), s0: Math.max(2.5, hauteur * 0.035), s1: Math.max(2, hauteur * 0.028), r: col[0], g: col[1], b: col[2], a: 0.85, z: 0.9 });
        }
      }
    }
  }
  function especes() { return N.baie ? N.baie.especes.slice() : []; }
  /** Une espèce du décor dont la fiche du carnet n'est pas encore découverte (pour la montrer au bon moment). */
  function prochaineFiche(dejaVu) { const tab = { flamboyant: 'flamboyant', vacoa: 'vacoa', jacaranda: 'jacaranda', frangipanier: 'frangipanier' }; for (const e of especes()) if (tab[e] && !dejaVu(tab[e])) return tab[e]; return null; }
  function etatInterne() { return { signature: N.baie ? N.baie.signature : '', seed: N.baie ? N.baie.seed : 0, especes: especes(), arbres: N.arbres.length, roches: N.roches.length, regen: N.nbRegen, rot: N.arbres.map(t => +(t.rot || 0).toFixed(3)), fleuris: N.arbres.filter(t => t.a.fleuri).length, petales: N.petales, hibiscus: N.arbres.some(t => /hibiscus/i.test(t.a.esp)) }; }
  return { regenerer, maj, especes, prochaineFiche, etat: etatInterne, test: { get arbres() { return N.arbres; }, get baie() { return N.baie; } } };
}
