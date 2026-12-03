/* KwMatch3 / FruitPhysics : registre central des profils physiques (M3-V1-031).
   RÈGLE : profils purement VISUELS. Ils ne modifient jamais les règles logiques du plateau.
   Honnêteté des données : « elasticite » vient du pack (data.js, presets.profiles) quand elle existe ; tout le reste est une
   valeur de CONCEPTION provisoire par matière (champ source), non mesurée, à régler au ressenti. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  var CHAMPS = ['masseIndicative', 'elasticite', 'amplitudeDeformation', 'intensiteRebond', 'tempsStabilisationMs', 'resistanceCoque', 'typeFragmentation', 'couleurPulpe', 'typeJus', 'signatureSonore'];
  // masseIndicative : échelle relative (1 = pièce moyenne), pas des grammes. Signatures sonores = fichiers existants de assets/audio/kwfx.
  var PAR_MATIERE = {
    fruit: { masseIndicative: 1, amplitudeDeformation: 1, intensiteRebond: 1, tempsStabilisationMs: 285, resistanceCoque: 0.3, typeFragmentation: 'organique', typeJus: 'jus', signatureSonore: 'pop' },
    vegetal: { masseIndicative: 0.6, amplitudeDeformation: 1.1, intensiteRebond: 0.8, tempsStabilisationMs: 300, resistanceCoque: 0.15, typeFragmentation: 'dissolution', typeJus: 'seve', signatureSonore: 'whoosh' },
    cristal: { masseIndicative: 1.3, amplitudeDeformation: 0.5, intensiteRebond: 1.2, tempsStabilisationMs: 240, resistanceCoque: 0.8, typeFragmentation: 'fragmentation', typeJus: 'eclat', signatureSonore: 'cristal' },
    special: { masseIndicative: 1.2, amplitudeDeformation: 0.7, intensiteRebond: 1, tempsStabilisationMs: 260, resistanceCoque: 1, typeFragmentation: 'prismatique', typeJus: 'aucun', signatureSonore: 'kw-explosion' }
  };
  var SURCHARGES = { coco: { resistanceCoque: 0.9, typeFragmentation: 'fragmentation', masseIndicative: 1.5 }, cacao: { resistanceCoque: 0.7, masseIndicative: 1.3 } };
  var cache = {};

  function matiereDe(p) { if (p.kind === 'special') return 'special'; return PAR_MATIERE[p.material] ? p.material : 'fruit'; }
  function construire(piece, presets) {
    var base = PAR_MATIERE[matiereDe(piece)], pf = presets && presets.profiles && presets.profiles[piece.id];
    var o = { id: piece.id, matiere: matiereDe(piece), sources: {} };
    CHAMPS.forEach(function (c) { o[c] = base[c]; o.sources[c] = 'conception_provisoire_par_matiere'; });
    if (SURCHARGES[piece.id]) Object.keys(SURCHARGES[piece.id]).forEach(function (c) { o[c] = SURCHARGES[piece.id][c]; o.sources[c] = 'conception_provisoire_par_piece'; });
    if (pf && typeof pf.elasticity === 'number') { o.elasticite = pf.elasticity; o.sources.elasticite = 'donnees_pack'; }
    else { o.elasticite = 1; o.sources.elasticite = 'defaut_(aucun_profil_dans_le_pack)'; }
    o.couleurPulpe = piece.color || '#FFD27A'; o.sources.couleurPulpe = 'teinte_du_pack_(pas_la_couleur_reelle_de_la_pulpe)';
    return o;
  }
  function charger() {
    var D = M.DATA; if (!D || !D.assets) return 0;
    cache = {}; D.assets.pieces.forEach(function (p) { cache[p.id] = construire(p, D.presets); });
    return Object.keys(cache).length;
  }
  function profil(id) { if (!Object.keys(cache).length) charger(); return cache[id] || construire({ id: String(id), material: 'fruit', color: '#FFD27A' }, null); }
  function tous() { if (!Object.keys(cache).length) charger(); return Object.keys(cache).map(function (k) { return cache[k]; }); }
  // Contrôle : chaque pièce du catalogue a les 10 champs, valeurs finies et bornées.
  function verifier() {
    var err = [];
    tous().forEach(function (p) { CHAMPS.forEach(function (c) { var v = p[c]; if (v == null || v === '') err.push(p.id + '.' + c + ' absent'); });
      if (!(p.elasticite > 0 && p.elasticite <= 3)) err.push(p.id + ' élasticité hors bornes'); if (!(p.resistanceCoque >= 0 && p.resistanceCoque <= 1)) err.push(p.id + ' résistance hors bornes'); });
    return err;
  }
  function sansDonneesPack() { return tous().filter(function (p) { return p.sources.elasticite !== 'donnees_pack'; }).map(function (p) { return p.id; }); }
  M.FruitPhysics = { CHAMPS: CHAMPS, PAR_MATIERE: PAR_MATIERE, profil: profil, tous: tous, verifier: verifier, sansDonneesPack: sansDonneesPack, charger: charger };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
