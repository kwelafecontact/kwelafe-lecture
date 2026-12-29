/* Ce qu'une boutik sort sur son trottoir : l'ardoise, une table et deux chaises pliantes, et au pied du mur les coffrets des compteurs d'eau.
   Objets du labo « Rue péi » (jeux/voirie-labo/objets/), un seul exemplaire. Places IMAGINÉES, cherchées par outils/boutik-blender/trottoir.py : jamais devant une porte ni dans un volet.
   L'ardoise, la table et les chaises sont dehors quand la boutik est ouverte, rentrées quand elle est fermée. */
import { poseur, affiche, ardoise } from '../voirie-labo/objets/poser.js';
export const PLACES = /*PLACES*/{
  hasam: {"chevalet": [-0.6, 1.75, 0.32], "table": [5.2, 1.25]},
  domenjod: {"table": [4.0, 1.25], "coffrets": [-4.9, 1.47]},
  liberia: {"chevalet": [-1.5, 1.75, 0.32], "table": [-4.3, 1.25]},
  sainteanne: {"chevalet": [-1.6, 1.75, 0.32], "table": [2.0, 1.25], "coffrets": [-3.5, 0.23]},
  petitsp: {"table": [6.3, 1.25]},
  routiers: {"chevalet": [-3.2, 1.75, 0.32], "table": [3.3, 1.25]},
  basriv: {"chevalet": [-3.9, 1.75, 0.32], "table": [-0.3, 1.25], "coffrets": [3.9, 0.07]},
  sclot: {"chevalet": [3.2, 1.75, -0.32]},
  raimb: {},
  annang: {"chevalet": [0.2, 1.75, -0.32], "table": [-3.4, 1.25]},
  annern: {"chevalet": [-4.0, 1.75, 0.32], "table": [-9.3, 1.25]},
  bassinb: {"chevalet": [0.2, 1.75, 0.32], "table": [3.7, 1.25], "coffrets": [-4.9, 0.18]},
  reyd: {"chevalet": [-1.6, 1.75, -0.32], "table": [-5.2, 1.25]},
  berive: {"chevalet": [-2.9, 1.75, -0.32], "table": [-6.4, 1.25]},
  labour: {"chevalet": [-2.8, 1.75, 0.32], "table": [-4.7, 1.25]},
  rondpt: {"chevalet": [-1.1, 1.75, -0.32], "table": [-4.7, 1.25], "coffrets": [5.6, 0.18]}
}/*FIN*/;
export function creerTrottoir({ THREE, GLTFLoader, fin = true }) {
  const O = poseur({ THREE, GLTFLoader, fin }), G = new THREE.Group(), dehors = new THREE.Group(); G.name = 'trottoir'; G.add(dehors); let jeton = 0;
  return {
    groupe: G,
    async montrer(id) {
      const j = ++jeton, p = PLACES[id] || {}, d = [], f = [];
      if (p.chevalet) d.push(O('chevalet', [p.chevalet]).then(g => { affiche({ THREE, groupe: g, nom: 'chevalet', l: 560, h: 1000, dessiner: ardoise('OUVERT', 'la boutik', ['Riz', 'Grains', 'Épices', 'Rougail', 'Bonbons']) }); return g; }));
      if (p.table) { const [x, z] = p.table; d.push(O('table-pliante', [[x, z, .1]]), O('chaise-pliante', [[x - .62, z + .06, Math.PI / 2 + .18], [x + .60, z - .04, -Math.PI / 2 + .3]])); }
      if (p.coffrets) f.push(O('coffrets-eau', [p.coffrets]));
      const [D, F] = await Promise.all([Promise.all(d), Promise.all(f)]); if (j !== jeton) return false;
      dehors.clear(); [...G.children].forEach(c => { if (c !== dehors) G.remove(c); }); D.forEach(o => dehors.add(o)); F.forEach(o => G.add(o)); return true;
    },
    ouvrir(o) { const c = dehors.visible !== o; dehors.visible = o; return c; }
  };
}
