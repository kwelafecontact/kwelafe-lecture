/* KwFX Objets v1.1 (15 décembre 2026) : les objets 3D fabriqués d'après des images de référence.
 * Global KwFX_OBJETS (et module.exports sous Node). Outil de création, pas un jeu : aucune règle de jeu.
 *
 * Ce que fait le module :
 *   - tient le catalogue des objets (objets/liste.js l'inscrit) et contrôle chaque fiche (valider) ;
 *   - charge un objet dans un jeu ou un labo three.js, au niveau « detail » ou « jeu » (charger) ;
 *   - mesure la fidélité de la silhouette : masque d'une image (masque), comparaison de deux masques (comparer) ;
 *   - prépare la demande d'un nouvel objet (demande) et rappelle les photos utiles (conseilPhotos).
 *
 * Ce qu'il ne fait pas : il ne fabrique aucun objet tout seul. Les objets sont modelés dans Blender d'après les images
 * de référence (voir outils/objets3d/LISEZ-MOI.md). La note de silhouette ne juge ni les couleurs ni les détails intérieurs.
 * three.js et GLTFLoader sont fournis par la page qui appelle (jeux/commun/). Aucun moteur modifié.
 * Source : jeux/paille-en-queue/lib/commun/ (option « objets » du Cœur, jamais dans le socle) ; copie identique dans jeux/objets3d-labo/.
 */
(function (racine, fabrique) {
  var API = fabrique();
  if (typeof module === 'object' && module.exports) module.exports = API;
  if (racine) racine.KwFX_OBJETS = API;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';
  var VERSION = '1.2';

  /* Deux niveaux par objet. Les plafonds sont des repères de travail, pas des mesures sur iPhone ou iPad. */
  var NIVEAUX = {
    detail: { nom: 'Détail', fichier: 'detail.glb', triangles: 60000, texture: 2048, usage: 'labos, ateliers péi et images pour les livres' },
    jeu: { nom: 'Jeu', fichier: 'jeu.glb', triangles: 6000, texture: 512, usage: 'jeux KwFX sur téléphone et tablette' }
  };
  var VUES = ['face', 'profil', 'dos', 'dessus', 'trois-quarts', 'detail'];
  var ETATS = {
    essai: 'Objet d\'essai, fabriqué sans image de référence',
    ebauche: 'Ébauche à corriger d\'après les images de référence',
    controle: 'Contrôlé côte à côte avec les images de référence',
    valide: 'Validé par KWélafé'
  };
  var CATALOGUE = [];

  function inscrire(liste) { CATALOGUE = (liste || []).slice(); return CATALOGUE.length; }
  function liste() { return CATALOGUE.slice(); }
  function fiche(id) { for (var i = 0; i < CATALOGUE.length; i++) if (CATALOGUE[i].id === id) return CATALOGUE[i]; return null; }

  /* Contrôle d'une fiche : ce qui manque empêche de dire qu'un objet est fidèle. */
  function valider(f) {
    var manques = [], avert = [];
    if (!f || typeof f !== 'object') return { ok: false, manques: ['fiche absente'], avertissements: [] };
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.id || '')) manques.push('identifiant (minuscules, chiffres et tirets)');
    if (!f.nom) manques.push('nom');
    var d = f.dimensions || {};
    ['largeur', 'hauteur', 'profondeur'].forEach(function (k) { if (!(d[k] > 0)) manques.push('dimension réelle : ' + k + ' (en cm)'); });
    if (!ETATS[f.etat]) manques.push('état (essai, ebauche, controle ou valide)');
    if (!f.niveaux || !f.niveaux.detail) manques.push('fichier du niveau « detail »');
    var refs = f.references || [];
    if (f.etat !== 'essai' && !refs.length) manques.push('au moins une image de référence');
    refs.forEach(function (r, i) {
      if (!r.fichier && !/^https:\/\//.test(r.lien || '')) manques.push('référence ' + (i + 1) + ' : fichier, ou lien vers la page qui montre l\'image');
      if (VUES.indexOf(r.vue) < 0) manques.push('référence ' + (i + 1) + ' : vue (' + VUES.join(', ') + ')');
      if (!r.provenance) manques.push('référence ' + (i + 1) + ' : provenance de l\'image');
    });
    if (f.etat === 'controle' || f.etat === 'valide') {
      if (refs.length < 2) avert.push('une seule image de référence : les faces cachées sont devinées');
      if (!f.controle || !(f.controle.silhouette >= 0)) manques.push('note de silhouette relevée lors du contrôle');
    }
    if (f.etat === 'valide' && !(f.controle && f.controle.validePar)) manques.push('nom de la personne qui a validé');
    if (f.niveaux) Object.keys(f.niveaux).forEach(function (n) {
      var v = f.niveaux[n], N = NIVEAUX[n]; if (!N) { manques.push('niveau inconnu : ' + n); return; }
      if (!(v.triangles > 0)) manques.push('nombre de triangles du niveau « ' + n + ' »');
      else if (v.triangles > N.triangles) avert.push('niveau « ' + n + ' » : ' + v.triangles + ' triangles, plafond repère ' + N.triangles);
    });
    if (f.niveaux && !f.niveaux.jeu) avert.push('pas de niveau « jeu » : l\'objet n\'est pas prêt pour un jeu mobile');
    return { ok: !manques.length, manques: manques, avertissements: avert };
  }

  /* ---------- Silhouettes ---------- */
  /* Masque d'une image (données RGBA) : la transparence si l'image en a, sinon l'écart à la couleur des coins. */
  function masque(data, w, h, opt) {
    opt = opt || {}; var n = w * h, m = new Uint8Array(n), i, transp = 0;
    for (i = 0; i < n; i++) if (data[i * 4 + 3] < 128) transp++;
    if (transp > n * 0.02) { for (i = 0; i < n; i++) m[i] = data[i * 4 + 3] >= 128 ? 1 : 0; return { masque: m, methode: 'transparence' }; }
    var coins = [0, w - 1, (h - 1) * w, n - 1], r = 0, g = 0, b = 0;
    coins.forEach(function (c) { r += data[c * 4]; g += data[c * 4 + 1]; b += data[c * 4 + 2]; }); r /= 4; g /= 4; b /= 4;
    var seuil = opt.seuil || 38;
    for (i = 0; i < n; i++) { var dr = data[i * 4] - r, dg = data[i * 4 + 1] - g, db = data[i * 4 + 2] - b; m[i] = Math.sqrt(dr * dr + dg * dg + db * db) > seuil ? 1 : 0; }
    return { masque: m, methode: 'fond uni' };
  }
  function cadre(m, w, h) {
    var x0 = w, y0 = h, x1 = -1, y1 = -1, s = 0;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (m[y * w + x]) { s++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return s ? { x: x0, y: y0, l: x1 - x0 + 1, h: y1 - y0 + 1, surface: s } : null;
  }
  /* Remet un masque dans une grille n × n : même échelle en largeur et en hauteur, objet centré. */
  function normaliser(m, w, h, n) {
    var c = cadre(m, w, h), g = new Uint8Array(n * n); if (!c) return { grille: g, cadre: null };
    var e = Math.max(c.l, c.h) / n, ox = (n - c.l / e) / 2, oy = (n - c.h / e) / 2;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var sx = Math.floor(c.x + (x + 0.5 - ox) * e), sy = Math.floor(c.y + (y + 0.5 - oy) * e);
      if (sx >= c.x && sx < c.x + c.l && sy >= c.y && sy < c.y + c.h && m[sy * w + sx]) g[y * n + x] = 1;
    }
    return { grille: g, cadre: c };
  }
  /* Compare deux silhouettes. note : 0 à 100 (surface commune / surface totale). proportions : écart du rapport largeur / hauteur, en %. */
  function comparer(a, b, n) {
    n = n || 128; var A = normaliser(a.masque, a.l, a.h, n), B = normaliser(b.masque, b.l, b.h, n);
    if (!A.cadre || !B.cadre) return { note: 0, proportions: null, raison: 'silhouette vide' };
    var inter = 0, union = 0;
    for (var i = 0; i < n * n; i++) { if (A.grille[i] && B.grille[i]) inter++; if (A.grille[i] || B.grille[i]) union++; }
    var ra = A.cadre.l / A.cadre.h, rb = B.cadre.l / B.cadre.h;
    return { note: Math.round(1000 * inter / union) / 10, proportions: Math.round(1000 * (rb - ra) / ra) / 10, grilleA: A.grille, grilleB: B.grille, n: n };
  }
  function avis(note) {
    if (note >= 92) return 'Silhouette très proche de la référence.';
    if (note >= 82) return 'Silhouette proche : il reste des écarts visibles sur le contour.';
    if (note >= 65) return 'Silhouette reconnaissable mais à corriger.';
    return 'Silhouette éloignée de la référence : vérifier la vue, puis les proportions.';
  }

  /* ---------- Chargement dans un jeu ou un labo ---------- */
  function compter(objet) {
    var t = 0; objet.traverse(function (o) { if (o.isMesh && o.geometry) { var g = o.geometry; t += g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0); } });
    return Math.round(t);
  }
  /* charger(THREE, GLTFLoader, id, { niveau: 'jeu' | 'detail', base: 'objets/' }) : promesse de { objet, triangles, taille, ecart }.
     taille : en centimètres, mesurée sur le modèle (un fichier glTF est en mètres). ecart : écart en % avec la hauteur de la fiche. */
  function charger(THREE, GLTFLoader, id, opt) {
    opt = opt || {}; var f = fiche(id);
    if (!f) return Promise.reject(new Error('objet inconnu : ' + id));
    var niveau = opt.niveau && f.niveaux[opt.niveau] ? opt.niveau : (f.niveaux.jeu && opt.niveau !== 'detail' ? 'jeu' : 'detail');
    var url = (opt.base || 'objets/') + id + '/' + f.niveaux[niveau].fichier;
    return new Promise(function (ok, ko) {
      var rate = function (e) { ko(new Error('chargement impossible : ' + url + ' (' + (e && e.message || e) + ')')); };
      new GLTFLoader().load(url, function (g) { ok(preparer(THREE, g.scene, f, niveau)); }, undefined, function (e) {
        /* Là où les fichiers .glb ne sont pas servis (artefact public), le même fichier existe en texte : <fichier>.glb.json = { glb: base64 }. */
        if (typeof fetch !== 'function') return rate(e);
        fetch(url + '.json').then(function (r) { if (!r.ok) throw e; return r.json(); }).then(function (j) {
          var bin = atob(j.glb), n = bin.length, t = new Uint8Array(n); for (var i = 0; i < n; i++) t[i] = bin.charCodeAt(i);
          new GLTFLoader().parse(t.buffer, '', function (g) { ok(preparer(THREE, g.scene, f, niveau)); }, rate);
        }).catch(rate);
      });
    });
  }
  function preparer(THREE, objet, f, niveau) {
    var b = new THREE.Box3().setFromObject(objet), t = b.getSize(new THREE.Vector3());
    var taille = { largeur: Math.round(t.x * 1000) / 10, hauteur: Math.round(t.y * 1000) / 10, profondeur: Math.round(t.z * 1000) / 10 };
    var ecart = f && f.dimensions && f.dimensions.hauteur ? Math.round(1000 * (taille.hauteur - f.dimensions.hauteur) / f.dimensions.hauteur) / 10 : null;
    return { objet: objet, niveau: niveau || null, triangles: compter(objet), taille: taille, ecart: ecart, boite: b };
  }

  /* ---------- Demande d'un nouvel objet ---------- */
  function conseilPhotos() {
    return [
      'Une photo de face, une de profil, une du dessus : l\'objet seul, bien droit, sans effet de perspective (reculer et zoomer).',
      'Une photo de trois quarts pour comprendre les volumes.',
      'Un gros plan de chaque détail qui compte (anse, gravure, tressage, vis, usure).',
      'Un fond uni et clair, une lumière douce sans ombre dure : la silhouette se lit mieux et la note de fidélité devient mesurable.',
      'Les vraies dimensions en centimètres (largeur, hauteur, profondeur), ou une règle posée à côté sur une des photos.',
      'D\'où vient chaque image (ta photo, ton livre, un musée, un site) : une image sous droits sert de modèle à observer, elle n\'est pas recopiée en texture.'
    ];
  }
  function demande(c) {
    c = c || {}; var d = c.dimensions || {}, l = [];
    l.push('DEMANDE D\'OBJET 3D (Atelier d\'objets 3D Kwélafé)');
    l.push('Nom : ' + (c.nom || 'à préciser'));
    l.push('Nom créole : ' + (c.nomCreole || 'à préciser'));
    l.push('Dimensions réelles (cm) : largeur ' + (d.largeur || '?') + ', hauteur ' + (d.hauteur || '?') + ', profondeur ' + (d.profondeur || '?'));
    l.push('Matières : ' + (c.matieres || 'à préciser'));
    l.push('Usage : ' + ((c.usages && c.usages.length ? c.usages : ['jeux KwFX', 'labos et ateliers péi', 'images pour les livres']).join(', ')));
    l.push('Images de référence jointes : ' + (c.images || 0) + ' (vues : ' + ((c.vues && c.vues.length ? c.vues : ['à préciser']).join(', ')) + ')');
    l.push('Provenance des images : ' + (c.provenance || 'à préciser'));
    l.push('Détails à ne pas manquer : ' + (c.details || 'à préciser'));
    var manque = []; if (!c.nom) manque.push('le nom'); if (!(d.largeur > 0 && d.hauteur > 0 && d.profondeur > 0)) manque.push('les dimensions réelles'); if (!(c.images >= 2)) manque.push('au moins deux images (face et profil)'); if (!c.provenance) manque.push('la provenance des images');
    return { texte: l.join('\n'), complet: !manque.length, manque: manque };
  }

  var API = { version: VERSION, NIVEAUX: NIVEAUX, VUES: VUES, ETATS: ETATS, inscrire: inscrire, liste: liste, fiche: fiche, valider: valider,
    masque: masque, cadre: cadre, normaliser: normaliser, comparer: comparer, avis: avis, compter: compter, charger: charger, preparer: preparer,
    conseilPhotos: conseilPhotos, demande: demande };

  /* Mémoire d'iakwfx : le module s'inscrit lui-même quand le registre des savoirs est là. */
  try {
    var S = (typeof window !== 'undefined' && window.KwFX_SAVOIRS) || null;
    if (S && S.ajouter && !(S.consulter && S.consulter('objets3d'))) S.ajouter({ sujet: 'objets3d', version: VERSION, date: '2026-12-15', moduleNom: 'kwelafe-fx-objets.js',
      resume: 'Objets 3D fabriqués d\'après des images de référence : catalogue, deux niveaux (détail et jeu), contrôle de la fiche, note de silhouette, chargement dans un jeu three.js.',
      regles: ['Un objet n\'est dit fidèle qu\'après un contrôle côte à côte avec ses images de référence (état « controle »).', 'Toujours deux niveaux : « detail » pour les labos et les livres, « jeu » pour le mobile.', 'Les dimensions réelles en centimètres sont dans la fiche ; le fichier glTF est en mètres.'],
      pieges: ['La note de silhouette ne juge ni les couleurs ni les détails intérieurs.', 'Une image sous droits sert de modèle à observer, jamais de texture recopiée.', 'Non testé sur iPhone ou iPad.'],
      sources: ['documentation/OBJETS-3D.md'] }, API);
  } catch (e) { /* le registre n'est pas indispensable */ }
  return API;
});
