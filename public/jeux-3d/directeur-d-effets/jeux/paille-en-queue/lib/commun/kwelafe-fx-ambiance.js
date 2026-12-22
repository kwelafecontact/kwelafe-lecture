/* KwFX Ambiance 1.0 : la table de mixage des ambiances de La Réunion.
 *
 * Une ambiance n'est pas un seul son en boucle : c'est un lieu fait de plusieurs pistes qui vivent ensemble. Des nappes (le lagon,
 * la forêt, la pluie sur la tôle) et des ponctuations qui tombent de temps en temps (un merle, une vague, un coup de tonnerre).
 * L'heure, la pluie et le vent montent et baissent chaque piste : les oiseaux se taisent la nuit et sous la pluie, les insectes
 * prennent le relais au soir, le vent se lève avec l'alizé.
 *
 * Deux parties. Le mixage est du calcul pur (il se teste sans navigateur) ; un « lecteur » joue les sons.
 *
 *   const A = KwFX_AMBIANCE.creer({ lecteur: KwFX_AMBIANCE.lecteurFx(fx), lieu: 'foret', heure: 7, pluie: 0, vent: 0.2 });
 *   A.lancer();                              // après un toucher : le navigateur ne joue aucun son avant
 *   A.maj(dt);                               // à chaque image du jeu
 *   A.regler({ heure: 19.5, pluie: 0.6 });   // le soir tombe, il pleut : les pistes suivent toutes seules
 *   A.lieu('veillee', 4);                    // on change de lieu, en fondu de 4 secondes
 *   A.fader('oiseaux', 0.4); A.muet('insectes', true);   // la main sur la table
 *   A.etat(); A.code();                      // ce qui joue, et le code à copier
 *
 * Les sons viennent de la sonothèque KwFX (bruitages et ambiances ElevenLabs, sans aucune voix) : rien n'est fabriqué ici.
 * Les niveaux, les heures et les rythmes des ponctuations sont des REPÈRES de mixage, réglés à l'oreille de personne : ils sont
 * calculés, pas écoutés. Pas de placement stéréo. Mesuré dans Chromium seulement. Non testé sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.0';
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mod24(h) { return ((h % 24) + 24) % 24; }

  /* ---- les heures : à La Réunion le jour se lève vers 6 h et tombe vers 18 h 30, vite, toute l'année (repères) ---- */
  function jour(h) { h = mod24(h); return lisse(5.3, 6.6, h) * (1 - lisse(17.9, 19.1, h)); }
  function aube(h) { h = mod24(h); return lisse(4.8, 5.8, h) * (1 - lisse(7.2, 9, h)); }
  function soir(h) { h = mod24(h); return lisse(16.8, 18, h) * (1 - lisse(19.6, 21, h)); }
  var HEURES = { jour: jour, nuit: function (h) { return 1 - jour(h); }, aube: aube, soir: soir, crepuscules: function (h) { return Math.max(aube(h), soir(h)); } };

  /* ---- les lieux ----
     Une piste : id, nom, cle (le son de la sonothèque), genre (« nappe » : une boucle ; « coup » : une ponctuation), niveau (0 à 1),
     heure (quand elle vit : jour, nuit, aube, soir, crepuscules), plancher (ce qu'il en reste hors de son heure),
     pluie (1 : elle monte avec la pluie ; -1 : la pluie la fait taire), des (la pluie doit dépasser ce seuil), vent (1 : elle monte avec le vent),
     chaque ([min, max] secondes entre deux ponctuations), demi (écart de hauteur, en demi-tons, d'une ponctuation à l'autre). */
  var LIEUX = {
    lagon: { nom: 'Le lagon, le matin', phrase: 'L\'eau calme derrière la barrière, le ressac sur le sable, l\'alizé dans les filaos.', heure: 8, pluie: 0, vent: 0.3, pistes: [
      { id: 'lagon', nom: 'Le lagon', cle: 'pei/lagon', genre: 'nappe', niveau: 0.8 },
      { id: 'ressac', nom: 'Le ressac sur la plage', cle: 'kass-koko/plage', genre: 'nappe', niveau: 0.4 },
      { id: 'alize', nom: 'L\'alizé dans les filaos', cle: 'meteo/vent-alize', genre: 'nappe', niveau: 0.7, vent: 1 },
      { id: 'vague', nom: 'Une vague qui casse', cle: 'petrels-en-detresse/vague', genre: 'coup', niveau: 0.5, chaque: [7, 16], demi: 2 },
      { id: 'oiseaux', nom: 'Les oiseaux du matin', cle: 'kar-pei/oiseaux', genre: 'nappe', niveau: 0.3, heure: 'jour', pluie: -1 },
      { id: 'pluie', nom: 'La pluie fine', cle: 'meteo/pluie-fine', genre: 'nappe', niveau: 0.8, pluie: 1 } ] },
    foret: { nom: 'La forêt des Hauts', phrase: 'La forêt humide au petit jour : les oiseaux, les gouttes, puis les insectes quand le soir tombe.', heure: 6.5, pluie: 0, vent: 0.15, pistes: [
      { id: 'foret', nom: 'La forêt humide', cle: 'mariaz-la-vanille-3/foret-matin', genre: 'nappe', niveau: 0.8, heure: 'jour', plancher: 0.25 },
      { id: 'oiseaux', nom: 'Les oiseaux des Hauts', cle: 'distillerie/matin-hauts-oiseaux', genre: 'nappe', niveau: 0.5, heure: 'jour', pluie: -1 },
      { id: 'merle', nom: 'Le merle péi', cle: 'rekolt-la/merle', genre: 'coup', niveau: 0.55, heure: 'jour', pluie: -1, chaque: [9, 24], demi: 1.5 },
      { id: 'ailes', nom: 'Un battement d\'ailes', cle: 'cascade-pei/ailes', genre: 'coup', niveau: 0.35, heure: 'jour', chaque: [18, 45], demi: 2 },
      { id: 'insectes', nom: 'Les insectes du soir', cle: 'defrichage-pei/insectes', genre: 'nappe', niveau: 0.6, heure: 'nuit', plancher: 0.12 },
      { id: 'vent', nom: 'Le vent dans les branches', cle: 'meteo/vent-alize', genre: 'nappe', niveau: 0.5, vent: 1 },
      { id: 'pluie', nom: 'La pluie sur les feuilles', cle: 'meteo/pluie-fine', genre: 'nappe', niveau: 0.9, pluie: 1 } ] },
    riviere: { nom: 'Au bord de la rivière', phrase: 'L\'eau qui court sur les galets, les oiseaux de la ravine, un héron qui s\'envole.', heure: 10, pluie: 0, vent: 0.1, pistes: [
      { id: 'riviere', nom: 'La rivière', cle: 'peche-riviere/riviere', genre: 'nappe', niveau: 0.85 },
      { id: 'oiseaux', nom: 'Les oiseaux de la ravine', cle: 'peche-riviere/oiseaux', genre: 'nappe', niveau: 0.45, heure: 'jour', pluie: -1 },
      { id: 'heron', nom: 'Le héron', cle: 'bichik-rush/heron-cri', genre: 'coup', niveau: 0.4, heure: 'jour', chaque: [35, 90], demi: 1 },
      { id: 'bulles', nom: 'Des bulles sous une roche', cle: 'base/bulles', genre: 'coup', niveau: 0.3, chaque: [10, 26], demi: 3 },
      { id: 'insectes', nom: 'Les insectes du soir', cle: 'defrichage-pei/insectes', genre: 'nappe', niveau: 0.45, heure: 'nuit' },
      { id: 'pluie', nom: 'La pluie', cle: 'defrichage-pei/pluie', genre: 'nappe', niveau: 0.8, pluie: 1 } ] },
    veillee: { nom: 'La veillée, la nuit', phrase: 'La nuit dans les Hauts : les insectes, le feu de bois, et parfois un pétrel qui passe vers la mer.', heure: 21, pluie: 0, vent: 0.1, pistes: [
      { id: 'nuit', nom: 'La nuit tropicale', cle: 'pei/veillee', genre: 'nappe', niveau: 0.75, heure: 'nuit', plancher: 0.15 },
      { id: 'insectes', nom: 'Les insectes', cle: 'defrichage-pei/insectes', genre: 'nappe', niveau: 0.45, heure: 'nuit' },
      { id: 'feu', nom: 'Le feu de bois', cle: 'distillerie/feu-bois-alambic', genre: 'nappe', niveau: 0.55 },
      { id: 'petrel', nom: 'Un pétrel dans la nuit', cle: 'petrels-en-detresse/petrel', genre: 'coup', niveau: 0.35, heure: 'nuit', pluie: -1, chaque: [40, 110], demi: 1 },
      { id: 'vent', nom: 'Le vent de la nuit', cle: 'meteo/vent-alize', genre: 'nappe', niveau: 0.45, vent: 1 },
      { id: 'pluie', nom: 'La pluie sur la tôle', cle: 'meteo/pluie-tole', genre: 'nappe', niveau: 0.85, pluie: 1 } ] },
    marche: { nom: 'Le marché forain', phrase: 'Le marché le matin : la foule, la rue derrière, un camion qui manœuvre.', heure: 8.5, pluie: 0, vent: 0.1, pistes: [
      { id: 'marche', nom: 'Le marché', cle: 'koup-koup/marche', genre: 'nappe', niveau: 0.8, heure: 'jour' },
      { id: 'ville', nom: 'La rue', cle: 'kar-pei/ville', genre: 'nappe', niveau: 0.35, heure: 'jour', plancher: 0.3 },
      { id: 'camion', nom: 'Un camion', cle: 'koup-kann/camion', genre: 'coup', niveau: 0.4, heure: 'jour', chaque: [30, 80], demi: 1 },
      { id: 'oiseaux', nom: 'Les oiseaux', cle: 'kar-pei/oiseaux', genre: 'nappe', niveau: 0.25, heure: 'jour', pluie: -1 },
      { id: 'pluie', nom: 'L\'averse sur les bâches', cle: 'koup-koup/pluie', genre: 'nappe', niveau: 0.8, pluie: 1 } ] },
    kaz: { nom: 'Sous la tôle, jour de pluie', phrase: 'Dans la kaz quand il pleut : la tôle qui chante, le jardin derrière, l\'orage qui tourne au loin.', heure: 15, pluie: 0.7, vent: 0.2, pistes: [
      { id: 'tole', nom: 'La pluie sur la tôle', cle: 'kas-letchi/pluie-tole-longue', genre: 'nappe', niveau: 0.9, pluie: 1 },
      { id: 'jardin', nom: 'Le jardin créole', cle: 'pei/jardin', genre: 'nappe', niveau: 0.45, heure: 'jour', pluie: -1 },
      { id: 'tonnerre', nom: 'Le tonnerre au loin', cle: 'base/tonnerre', genre: 'coup', niveau: 0.5, pluie: 1, des: 0.55, chaque: [14, 40], demi: 3 },
      { id: 'vent', nom: 'Le vent dans le jardin', cle: 'meteo/vent-alize', genre: 'nappe', niveau: 0.5, vent: 1 },
      { id: 'insectes', nom: 'Les insectes du soir', cle: 'defrichage-pei/insectes', genre: 'nappe', niveau: 0.4, heure: 'nuit', pluie: -1 } ] },
    champ: { nom: 'Le champ de cannes', phrase: 'L\'alizé dans les cannes, les abeilles sur les fleurs, un merle sur un piquet.', heure: 11, pluie: 0, vent: 0.5, pistes: [
      { id: 'cannes', nom: 'L\'alizé dans les cannes', cle: 'meteo/vent-alize', genre: 'nappe', niveau: 0.85, vent: 1 },
      { id: 'jardin', nom: 'La campagne', cle: 'pei/jardin', genre: 'nappe', niveau: 0.4, heure: 'jour', pluie: -1 },
      { id: 'abeilles', nom: 'Les abeilles', cle: 'labos/abeilles', genre: 'nappe', niveau: 0.25, heure: 'jour', pluie: -1 },
      { id: 'merle', nom: 'Le merle péi', cle: 'rekolt-la/merle', genre: 'coup', niveau: 0.45, heure: 'jour', pluie: -1, chaque: [14, 38], demi: 1.5 },
      { id: 'insectes', nom: 'Les insectes du soir', cle: 'defrichage-pei/insectes', genre: 'nappe', niveau: 0.5, heure: 'nuit' },
      { id: 'pluie', nom: 'L\'averse', cle: 'meteo/pluie-forte', genre: 'nappe', niveau: 0.75, pluie: 1 } ] },
    cyclone: { nom: 'Le cyclone', phrase: 'Dans la kaz, volets fermés : le vent qui hurle, la pluie en rafales, la mer qui passe sur la route.', heure: 22, pluie: 0.9, vent: 1, pistes: [
      { id: 'vent', nom: 'Le vent qui hurle', cle: 'meteo/vent-cyclone', genre: 'nappe', niveau: 0.85, vent: 1 },
      { id: 'cyclone', nom: 'Le grondement du cyclone', cle: 'reconquete/cyclone', genre: 'nappe', niveau: 0.6, vent: 1 },
      { id: 'pluie', nom: 'La pluie en rafales', cle: 'meteo/pluie-forte', genre: 'nappe', niveau: 0.8, pluie: 1 },
      { id: 'tole', nom: 'La tôle sous la pluie', cle: 'meteo/pluie-tole', genre: 'nappe', niveau: 0.5, pluie: 1 },
      { id: 'vague', nom: 'La mer sur la route', cle: 'cyclone/vague-route', genre: 'coup', niveau: 0.5, vent: 1, chaque: [12, 30], demi: 2 },
      { id: 'tonnerre', nom: 'Le tonnerre', cle: 'base/tonnerre', genre: 'coup', niveau: 0.5, pluie: 1, des: 0.5, chaque: [16, 44], demi: 3 } ] }
  };

  /* ---- le niveau d'une piste : son niveau de base, puis l'heure, la pluie et le vent ---- */
  function niveau(def, r) {
    var v = def.niveau == null ? 0.7 : def.niveau, p = borne(r.pluie || 0, 0, 1), w = borne(r.vent || 0, 0, 1), f, bas;
    if (def.heure && HEURES[def.heure]) { f = HEURES[def.heure](r.heure == null ? 12 : r.heure); bas = def.plancher || 0; v *= bas + (1 - bas) * f; }
    if (def.pluie > 0) v *= def.des != null ? lisse(def.des, Math.min(1, def.des + 0.35), p) : Math.pow(p, 0.8);
    else if (def.pluie < 0) v *= 1 - 0.88 * lisse(0.05, 0.6, p);
    if (def.vent > 0) v *= Math.pow(w, 0.75);
    return borne(v, 0, 1);
  }

  /* ---- un lecteur qui ne joue rien : pour les essais, et quand le son n'est pas disponible ---- */
  function lecteurMuet() { var journal = []; return { journal: journal,
    boucle: function (cle, vol, fondu) { var h = { cle: cle, vol: vol, arrete: false }; journal.push(['boucle', cle, vol]); return { volume: function (v, t) { h.vol = v; journal.push(['volume', cle, v]); }, arreter: function (t) { h.arrete = true; journal.push(['arret', cle]); }, etat: h }; },
    coup: function (cle, o) { journal.push(['coup', cle, o.vol, o.demi]); } }; }
  /* ---- le lecteur de KwFX : les sons de la sonothèque, par fx.sonBiblio ---- */
  function lecteurFx(fx) {
    return { boucle: function (cle, vol, fondu) { var h = fx.sonBiblio(cle, { boucle: true, vol: Math.max(vol, 0.0005), fondu: fondu == null ? 1.5 : fondu }); return { volume: function (v, t) { h.volume(Math.max(v, 0.0005), t); }, arreter: function (t) { h.arreter(t == null ? 1 : t); } }; },
      coup: function (cle, o) { fx.sonBiblio(cle, { vol: o.vol, demi: o.demi || 0 }); } };
  }

  /* ---- la table ---- */
  function creer(o) {
    o = o || {}; var lecteur = o.lecteur || lecteurMuet(), R = { heure: 12, pluie: 0, vent: 0.2, volume: 1 }, nomLieu = null, pistes = [], marche = false, temps = 0, graine = (o.graine == null ? 20261222 : o.graine) >>> 0 || 1;
    function hasard() { graine = (graine * 1664525 + 1013904223) >>> 0; return graine / 4294967296; }
    function couper(p, fondu) { if (p.main) { p.main.arreter(fondu == null ? 1.2 : fondu); p.main = null; } p.joue = 0; }
    var A = {
      /* change de lieu : les pistes d'avant s'éteignent en fondu, celles du lieu entrent. Les réglages du lieu (heure, pluie, vent) sont repris, sauf garder = true. */
      lieu: function (nom, fondu, garder) {
        var L = LIEUX[nom]; if (!L) return A; fondu = fondu == null ? 3 : fondu;
        pistes.forEach(function (p) { couper(p, fondu); });
        nomLieu = nom; if (!garder) { R.heure = L.heure; R.pluie = L.pluie; R.vent = L.vent; }
        pistes = L.pistes.map(function (d) { return { def: d, fader: 1, muet: false, voulu: 0, joue: 0, main: null, entree: 0, fondu: Math.max(0.05, fondu), silence: 0, prochain: temps + (d.chaque ? d.chaque[0] * (0.3 + 0.7 * hasard()) : 0), coups: 0 }; });
        return A;
      },
      regler: function (r) { r = r || {}; if (r.heure != null) R.heure = mod24(+r.heure); if (r.pluie != null) R.pluie = borne(+r.pluie, 0, 1); if (r.vent != null) R.vent = borne(+r.vent, 0, 1); if (r.volume != null) R.volume = borne(+r.volume, 0, 1); return A; },
      fader: function (id, v) { pistes.forEach(function (p) { if (p.def.id === id) p.fader = borne(+v, 0, 1.5); }); return A; },
      muet: function (id, oui) { pistes.forEach(function (p) { if (p.def.id === id) p.muet = oui == null ? !p.muet : !!oui; }); return A; },
      /* le son ne part qu'après un toucher : lancer() au premier geste, arreter() pour tout couper */
      lancer: function () { marche = true; return A; },
      arreter: function (fondu) { marche = false; pistes.forEach(function (p) { couper(p, fondu == null ? 0.8 : fondu); p.entree = 0; }); return A; },
      /* à chaque image : les niveaux suivent l'heure, la pluie, le vent et la main ; les ponctuations tombent à leur rythme */
      maj: function (dt) {
        dt = Math.max(0, dt || 0); temps += dt;
        pistes.forEach(function (p) {
          var d = p.def; p.entree = Math.min(1, p.entree + dt / p.fondu);
          p.voulu = niveau(d, R) * (p.muet ? 0 : p.fader) * R.volume;
          var v = marche ? p.voulu * p.entree : 0;
          if (d.genre === 'coup') {
            p.joue = v; if (!marche || v < 0.02) { if (temps > p.prochain) p.prochain = temps + d.chaque[0] * (0.4 + 0.6 * hasard()); return; }
            if (temps >= p.prochain) { lecteur.coup(d.cle, { vol: v * (0.7 + 0.3 * hasard()), demi: (hasard() * 2 - 1) * (d.demi || 0) }); p.coups++; p.prochain = temps + d.chaque[0] + hasard() * (d.chaque[1] - d.chaque[0]); }
            return;
          }
          if (v > 0.004) { p.silence = 0;
            if (!p.main) { p.main = lecteur.boucle(d.cle, v, Math.max(0.3, p.fondu * (1 - p.entree) + 0.4)); p.joue = v; }
            else if (Math.abs(v - p.joue) > 0.008) { p.main.volume(v, 0.35); p.joue = v; } }
          else if (p.main) { p.silence += dt; if (p.silence > 1.2 || !marche) couper(p, 1); }
          else p.joue = 0;
        });
        return A;
      },
      piste: function (id) { for (var i = 0; i < pistes.length; i++) if (pistes[i].def.id === id) return pistes[i]; return null; },
      etat: function () { return { version: VERSION, lieu: nomLieu, nom: nomLieu ? LIEUX[nomLieu].nom : null, marche: marche, heure: R.heure, pluie: R.pluie, vent: R.vent, volume: R.volume, temps: temps,
        pistes: pistes.map(function (p) { return { id: p.def.id, nom: p.def.nom, cle: p.def.cle, genre: p.def.genre, niveau: p.voulu, joue: p.joue, fader: p.fader, muet: p.muet, active: p.def.genre === 'coup' ? p.joue >= 0.02 : !!p.main, coups: p.coups }; }) }; },
      /* le code à copier pour retrouver ce mixage dans un jeu */
      code: function () {
        var l = ['// kwelafe-fx-ambiance.js chargé (option « ambiance » du Cœur), sonothèque KwFX chargée', 'const A = KwFX_AMBIANCE.creer({ lecteur: KwFX_AMBIANCE.lecteurFx(fx), lieu: \'' + nomLieu + '\' });',
          'A.regler({ heure: ' + Math.round(R.heure * 10) / 10 + ', pluie: ' + Math.round(R.pluie * 100) / 100 + ', vent: ' + Math.round(R.vent * 100) / 100 + (R.volume < 1 ? ', volume: ' + Math.round(R.volume * 100) / 100 : '') + ' });'];
        pistes.forEach(function (p) { if (p.muet) l.push('A.muet(\'' + p.def.id + '\', true);'); else if (Math.abs(p.fader - 1) > 0.02) l.push('A.fader(\'' + p.def.id + '\', ' + Math.round(p.fader * 100) / 100 + ');'); });
        l.push('bouton.addEventListener(\'click\', () => A.lancer());   // le son ne part qu\'après un toucher', '// dans la boucle du jeu :', 'A.maj(dt);'); return l.join('\n');
      }
    };
    if (o.heure != null || o.pluie != null || o.vent != null || o.volume != null) { A.lieu(o.lieu || 'lagon', 0.05); A.regler(o); } else A.lieu(o.lieu || 'lagon', 0.05);
    return A;
  }

  var SAVOIR = {
    sujet: 'ambiance sonore : table de mixage des lieux de La Réunion', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-ambiance.js',
    resume: 'Une ambiance est un lieu fait de plusieurs pistes de la sonothèque : des nappes en boucle et des ponctuations qui tombent de temps en temps. L\'heure, la pluie et le vent montent et baissent chaque piste. Huit lieux de La Réunion sont prêts (lagon, forêt des Hauts, rivière, veillée, marché forain, sous la tôle, champ de cannes, cyclone). Le mixage est du calcul pur ; un lecteur (fx.sonBiblio) joue les sons.',
    quand: ['ambiance sonore d\'un jeu ou d\'une scène', 'passer du jour à la nuit, du beau temps à la pluie, en son', 'changer de lieu en fondu', 'régler les niveaux d\'un décor sonore'],
    regles: [
      'Une ambiance se compose : une ou deux nappes, puis des ponctuations rares. Un seul son en boucle s\'entend tourner au bout d\'une minute.',
      'Le son suit le décor : même heure, même pluie, même vent que l\'image. Avec KwFX Météo, donner à A.regler() la pluie et le vent de la simulation.',
      'À La Réunion la nuit tombe vite, vers 18 h 30 : les oiseaux se taisent, les insectes prennent le relais. Laisser le calcul faire le passage.',
      'Sous la pluie les oiseaux se taisent. Ne pas garder les chants à plein niveau sous l\'averse.',
      'Pas de mouettes ni de grillons d\'ailleurs : seulement des sons qui existent sur l\'île (merle péi, héron, pétrel, vagues, alizé, pluie sur la tôle).',
      'Jamais de voix. Les sons viennent de la sonothèque KwFX ; chercher là avant d\'en créer un autre.',
      'Le navigateur ne joue aucun son avant un toucher : A.lancer() part d\'un geste du joueur.',
      'L\'ambiance reste sous les sons du jeu : garder le volume général à 0,6 ou moins quand le jeu a ses propres bruitages, et couper l\'ambiance avec A.arreter() quand le jeu est en pause.',
      'Une ponctuation est rare et jamais deux fois pareille : l\'intervalle et la hauteur changent à chaque fois.'
    ],
    sources: ['Sons : sonothèque KwFX (bruitages et ambiances créés avec ElevenLabs pour les jeux Kwélafé, sans aucune voix).', 'Heures du jour à La Réunion (lever vers 6 h, coucher vers 18 h 30) : repères.', 'Niveaux, rythmes des ponctuations, effet de la pluie et du vent : repères de mixage, à régler à l\'oreille.'],
    limites: ['Les niveaux sont calculés, pas écoutés : à régler à l\'oreille sur l\'appareil.', 'Pas de placement stéréo, pas de réverbération, pas de filtre selon la distance.', 'Les boucles de la sonothèque font de 6 à 30 secondes : les plus courtes s\'entendent tourner.', 'Les sons ne sont pas des enregistrements de terrain faits à La Réunion.', 'Sur iPhone et iPad, la lecture après un chargement différé reste à confirmer.', 'Mesuré dans Chromium seulement.', 'Non testé sur iPhone ni iPad.', 'Aucun jeu branché.']
  };
  var API = { version: VERSION, lieux: function () { return Object.keys(LIEUX).map(function (k) { var L = LIEUX[k]; return { id: k, nom: L.nom, phrase: L.phrase, heure: L.heure, pluie: L.pluie, vent: L.vent, pistes: L.pistes.map(function (p) { return { id: p.id, nom: p.nom, cle: p.cle, genre: p.genre }; }) }; }); },
    cles: function () { var t = {}; Object.keys(LIEUX).forEach(function (k) { LIEUX[k].pistes.forEach(function (p) { t[p.cle] = 1; }); }); return Object.keys(t).sort(); },
    heures: HEURES, niveau: niveau, creer: creer, lecteurFx: lecteurFx, lecteurMuet: lecteurMuet, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_AMBIANCE = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
