/*! iakwfx « Références » : cherche des images de référence sur le net, tient une fiche par sujet et décide ce qui peut être copié.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Règle de licence (la seule qui décide) :
 *   - COPIE FIDÈLE autorisée : domaine public, CC0, CC BY (avec la mention de l'auteur, ajoutée automatiquement aux crédits).
 *   - RELEVÉ SEUL (couleurs, proportions, détails, puis redessin) : tout le reste (CC BY-SA, CC BY-NC, droits réservés, licence inconnue).
 *     Une photo protégée n'est jamais copiée telle quelle dans un jeu ou un livre vendu.
 * Sources de recherche ouvertes : Wikimedia Commons et iNaturalist (CORS ouvert). La recherche se lance à la création, jamais pendant le jeu.
 *
 *   const R = KwFX.iakwfx.references.creer({ fetch: window.fetch.bind(window) });
 *   const f = await R.chercher('Litchi chinensis fruit');   // fiche brouillon avec sources et décision par image
 *   R.palette(imageData);                                    // couleurs dominantes d'une image (canvas) pour le relevé
 *   R.enregistrer(f); R.credits();                           // bibliothèque + mentions d'auteur
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX || (global.KwFX = {});
  var IA = KwFX.iakwfx || (KwFX.iakwfx = {});
  if (IA.references) return;
  var VERSION = '1.0';
  var CLE = 'kwfx-references';

  /* ---------- licences ---------- */
  function normaliser(l) {
    var s = String(l || '').toLowerCase().replace(/[_\s]+/g, '-').replace(/^https?:\/\/creativecommons\.org\/(licenses|publicdomain)\//, '');
    if (!s) return 'inconnue';
    if (/(^|-)(pd|public-domain|domaine-public|pdm)(-|$)/.test(s) || s.indexOf('zero') > -1 || /(^|-)cc0(-|$)/.test(s) || /^zero\//.test(s) || /^mark\//.test(s)) return /(^|-)cc0|zero/.test(s) ? 'cc0' : 'pd';
    if (/by-nc|by-nd/.test(s) || /(^|-)nc(-|$)|(^|-)nd(-|$)/.test(s)) return 'restreinte';
    if (/by-sa|(^|-)sa(-|$)/.test(s)) return 'cc-by-sa';
    if (/^cc-by|^by(-|\/|$)/.test(s)) return 'cc-by';
    return 'inconnue';
  }
  /* decision = { mode: 'copie' | 'releve', attribution: bool, raison } */
  function decision(licence) {
    var l = normaliser(licence);
    if (l === 'cc0' || l === 'pd') return { licence: l, mode: 'copie', attribution: false, raison: 'Libre de droits : copie fidèle autorisée.' };
    if (l === 'cc-by') return { licence: l, mode: 'copie', attribution: true, raison: 'Copie autorisée à condition de citer l’auteur (ajouté aux crédits).' };
    if (l === 'cc-by-sa') return { licence: l, mode: 'releve', attribution: true, raison: 'CC BY-SA : une copie obligerait à partager l’œuvre dérivée sous la même licence. Relevé seul.' };
    return { licence: l, mode: 'releve', attribution: false, raison: 'Droits réservés, restreints ou inconnus : relevé seul, jamais de copie.' };
  }

  /* ---------- palette d'une image (coupe médiane simplifiée) ---------- */
  function palette(img, n) {
    n = n || 6;
    var d = img && img.data, px = [], i;
    if (!d) return [];
    for (i = 0; i < d.length; i += 4) if (d[i + 3] > 200) px.push([d[i], d[i + 1], d[i + 2]]);
    if (!px.length) return [];
    var boites = [px];
    while (boites.length < n) {
      var k = 0, m, c, best = -1, bi = 0, r, mn, mx, ax, sp;
      for (k = 0; k < boites.length; k++) {
        for (c = 0, sp = 0; c < 3; c++) { mn = 255; mx = 0; boites[k].forEach(function (p) { if (p[c] < mn) mn = p[c]; if (p[c] > mx) mx = p[c]; }); if (mx - mn > sp) sp = mx - mn; }
        if (sp > 0 && sp * Math.sqrt(boites[k].length) > best && boites[k].length > 1) { best = sp * Math.sqrt(boites[k].length); bi = k; }
      }
      if (best < 0) break;
      var b = boites.splice(bi, 1)[0]; ax = 0; sp = -1;
      for (c = 0; c < 3; c++) { mn = 255; mx = 0; b.forEach(function (p) { if (p[c] < mn) mn = p[c]; if (p[c] > mx) mx = p[c]; }); if (mx - mn > sp) { sp = mx - mn; ax = c; } }
      mn = 255; mx = 0; b.forEach(function (p) { if (p[ax] < mn) mn = p[ax]; if (p[ax] > mx) mx = p[ax]; }); m = (mn + mx) / 2;
      boites.push(b.filter(function (p) { return p[ax] <= m; }), b.filter(function (p) { return p[ax] > m; }));
    }
    return boites.sort(function (a, b) { return b.length - a.length; }).map(function (b) {
      var s = [0, 0, 0]; b.forEach(function (p) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; });
      var h = s.map(function (v) { return ('0' + Math.round(v / b.length).toString(16)).slice(-2); }).join('');
      return { hex: '#' + h, part: Math.round(1000 * b.length / px.length) / 10 };
    });
  }

  /* ---------- recherche : Wikimedia Commons puis iNaturalist ---------- */
  function texteSur(h) { return String(h || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  function commons(f, requete, max) {
    var u = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=' + max + '&gsrsearch=' + encodeURIComponent(requete) +
      '&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=800';
    return f(u).then(function (r) { return r.json(); }).then(function (j) {
      var pages = (j && j.query && j.query.pages) || {};
      return Object.keys(pages).map(function (k) {
        var p = pages[k], ii = p.imageinfo && p.imageinfo[0]; if (!ii) return null;
        var m = ii.extmetadata || {};
        var lic = (m.LicenseShortName && m.LicenseShortName.value) || (m.License && m.License.value) || '';
        return { source: 'commons', titre: p.title, url: ii.descriptionurl || ii.url, image: ii.thumburl || ii.url, auteur: texteSur(m.Artist && m.Artist.value), licenceTexte: lic, largeur: ii.width, hauteur: ii.height };
      }).filter(Boolean);
    });
  }
  function inaturalist(f, requete, max) {
    var u = 'https://api.inaturalist.org/v1/taxa?per_page=' + max + '&q=' + encodeURIComponent(requete);
    return f(u).then(function (r) { return r.json(); }).then(function (j) {
      return ((j && j.results) || []).filter(function (t) { return t.default_photo; }).map(function (t) {
        var ph = t.default_photo;
        return { source: 'inaturalist', titre: t.preferred_common_name || t.name, nomScientifique: t.name, url: 'https://www.inaturalist.org/taxa/' + t.id, image: ph.medium_url || ph.url, auteur: ph.attribution || '', licenceTexte: ph.license_code || '' };
      });
    });
  }

  function Refs(o) {
    o = o || {}; this.fetch = o.fetch || (global.fetch && global.fetch.bind(global)); this.fiches = {}; this.max = o.max || 8;
    var bib = global.KwFX_REFERENCES_BIBLIO, k;
    if (o.bibliotheque !== false && bib && bib.fiches) for (k in bib.fiches) this.fiches[k] = bib.fiches[k];
    if (o.charger !== false) { try { var s = global.localStorage && JSON.parse(global.localStorage.getItem(CLE) || '{}'); if (s && typeof s === 'object') for (var j in s) if (!this.fiches[j] || (s[j].statut !== 'brouillon' && !(bib && bib.fiches && bib.fiches[j]))) this.fiches[j] = s[j]; } catch (e) { /* jamais bloquant */ } }
  }
  Refs.prototype.chercher = function (requete, opts) {
    var self = this, o = opts || {}, f = this.fetch;
    if (!f) return Promise.reject(new Error('aucun fetch : la recherche se lance à la création, pas hors ligne'));
    var taches = [commons(f, requete, self.max), inaturalist(f, o.nomScientifique || requete, self.max)].map(function (p) { return p.catch(function () { return []; }); });
    return Promise.all(taches).then(function (r) {
      var images = r[0].concat(r[1]).map(function (im) { var d = decision(im.licenceTexte); im.decision = d; return im; });
      var id = (o.id || requete).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      return { id: id, nom: o.nom || requete, requete: requete, nomScientifique: o.nomScientifique || '', statut: images.length ? 'brouillon' : 'a-rechercher',
        images: images, copiables: images.filter(function (i) { return i.decision.mode === 'copie'; }).length, releves: images.filter(function (i) { return i.decision.mode === 'releve'; }).length,
        palette: [], proportions: '', details: [], date: new Date().toISOString().slice(0, 10) };
    });
  };
  Refs.prototype.enregistrer = function (fiche) {
    if (!fiche || !fiche.id) throw new Error('fiche sans id');
    this.fiches[fiche.id] = fiche;
    try { global.localStorage && global.localStorage.setItem(CLE, JSON.stringify(this.fiches)); } catch (e) { /* jamais bloquant */ }
    return fiche;
  };
  Refs.prototype.trouver = function (id) { return this.fiches[id] || null; };
  /* credits : une ligne par image copiée qui demande une mention */
  Refs.prototype.credits = function (ids) {
    var self = this, l = [];
    (ids || Object.keys(this.fiches)).forEach(function (id) {
      var f = self.fiches[id]; if (!f) return;
      (f.images || []).forEach(function (im) { if (im.utilisee && im.decision && im.decision.mode === 'copie' && im.decision.attribution) l.push((im.auteur || 'auteur inconnu') + ', « ' + im.titre + ' », ' + im.licenceTexte + ', ' + im.url); });
    });
    return l;
  };
  /* peutCopier : barrière avant toute copie d'une image dans un jeu ou un livre */
  Refs.prototype.peutCopier = function (im) { var d = decision(im && im.licenceTexte); return d.mode === 'copie' && (!d.attribution || !!(im.auteur)); };
  /* statut : pour une liste de sujets, lesquels ont une fiche documentée (au moins une image) et lesquels manquent */
  Refs.prototype.statut = function (ids) {
    var self = this, ok = [], manque = [];
    (ids || []).forEach(function (id) { var f = self.fiches[id]; (f && f.images && f.images.length ? ok : manque).push(id); });
    return { ok: ok, manque: manque, complet: manque.length === 0 };
  };
  Refs.prototype.rapport = function () {
    var ids = Object.keys(this.fiches);
    return { version: VERSION, fiches: ids.length, avecImagesCopiables: ids.filter(function (i) { return this.fiches[i].copiables > 0; }, this).length, aRechercher: ids.filter(function (i) { return this.fiches[i].statut === 'a-rechercher'; }, this) };
  };

  KwFX.references = IA.references = { version: VERSION, creer: function (o) { return new Refs(o); }, decision: decision, normaliser: normaliser, palette: palette };
  if (typeof module !== 'undefined' && module.exports) module.exports = IA.references;
})(typeof window !== 'undefined' ? window : globalThis);
