/* Les bâtiments lontan · Petit train lontan · Kwélafé (27 décembre 2026)
   Demande de KWélafé : retrouver les bâtiments aujourd'hui en ruine, les reconstruire et les mettre dans le jeu.
   Sur la carte, la ruine telle qu'elle est aujourd'hui ; le train apporte pierres et chaux à la gare voisine ; le bâtiment se remonte, pierre par pierre, tel qu'il était.
   Mesures et sources : documentation/RUINES-LONTAN.md ; modèles : outils/ruines-blender. */
(function (W) {
'use strict';
var L = [
 { id: 'meralikan', n: 'Four à chaux Méralikan', v: 'Saint-Leu', g: 10, p: 6, lon: 55.288111, lat: -21.179, l: 1.0,
   h: 'On y cuisait le corail du lagon, couche de corail, couche de bois, pour faire la chaux des maisons et des sucreries. Il vient du partage de la propriété sucrière du Cap, en 1886.',
   vrai: 'Massif carré de basalte, four rond ouvert en haut, rampe de chargement et deux bouches au pied : fiche des Monuments historiques. Place et taille : laser et photo aérienne de l’IGN.', sup: 'Hauteur de 5 m et largeur des bouches, rebord du dessus, tas de corail et de bois.', bonus: 'Le four est rallumé : les prochains chantiers demandent moins de pierres et de chaux.' },
 { id: 'lazaret2', n: 'Lazaret n° 2', v: 'La Grande Chaloupe', g: 6, p: 12, lon: 55.377083, lat: -20.900833, l: 1.5,
   h: 'Entre 1861 et 1865, on construit ici de quoi garder en quarantaine les voyageurs et surtout les engagés venus travailler sur l’île, pour arrêter les épidémies. Fermé vers 1935, il est aujourd’hui pris par la forêt.',
   vrai: 'Plan relevé par des géomètres en 2012, plan de 1954 des Archives départementales (CP 198.7), photo aérienne de 1950 : deux dortoirs de 31 m sur 7, deux petits bâtiments, murs d’enceinte, fontaine à deux bassins, escalier de pierre. Toits de tuiles : fiche des Monuments historiques.', sup: 'Hauteur des murs, nombre et place des fenêtres (une gravure ancienne en montre une longue file).' },
 { id: 'pierrefonds', n: 'Usine de Pierrefonds', v: 'Saint-Pierre', g: 12, p: 18, lon: 55.428194, lat: -21.301944, l: 1.7,
   h: 'Une des plus grandes sucreries du Sud. Elle existait avant 1837 ; les bâtiments que l’on voit étaient debout en 1871 et ont servi jusqu’en 1969. Les rouleaux, les chaudières et une roue à eau tournaient sous ces toits.',
   vrai: 'Hauteurs des toits et de la cheminée (25,8 m) au laser, plan sur les photos aériennes de 1950 et d’aujourd’hui, façade d’après des photos : pilastres jaunes, étage à montants rouges, pavillon à arcades.', sup: 'Fenêtres des côtés que l’on ne voit pas, couleur d’origine des toits et des volets.' },
 { id: 'vuebelle', n: 'Usine de Vue Belle', v: 'La Saline, Saint-Paul', g: 9, p: 14, lon: 55.274806, lat: -21.078222, l: 1.5,
   h: 'Il reste de cette sucrerie des Hauts de Saint-Paul de grands murs, une charpente sans toit et une cheminée inscrite aux Monuments historiques en 2002.',
   vrai: 'Murs, charpente et cheminée (34,8 m) mesurés au laser ; toits encore entiers sur la photo aérienne de 1950.', sup: 'Portes et fenêtres, reprises de l’usine de Bruniquel, toute proche. La halle nord, encore debout, n’est pas refaite.' },
 { id: 'villele', n: 'Usine de Villèle', v: 'Saint-Paul', g: 9, p: 14, lon: 55.263611, lat: -21.056944, l: 1.4,
   h: 'La sucrerie de Madame Desbassayns, bâtie vers 1825. Des hommes et des femmes esclaves y ont travaillé jusqu’à l’abolition de 1848. La famille de Villèle la ferme vers 1920 ; ses ruines se visitent près du musée.',
   vrai: 'Moulin à quatre pans, plan incliné des cannes, trois arches, toits de bardeaux et cheminée d’après une photo du début du XXe siècle (Archives nationales) ; murs, murets et terrain au laser ; long bâtiment de 26 m sur 8,45 m, comme au testament de 1845.', sup: 'La hauteur de la cheminée neuve, environ 32 m, calculée sur la photo (il en reste 22,6 m) ; les toits et ouvertures de la nef de derrière, de la purgerie et du hangar des chaudières, que la photo ne montre pas ; l’intérieur.' },
 { id: 'bruniquel', n: 'Usine de Bruniquel', v: 'L’Ermitage, Saint-Paul', g: 9, p: 10, lon: 55.236528, lat: -21.083133, l: 1.3,
   h: 'Fondée par Lelièvre en 1865, elle tournait grâce à l’eau amenée par des canaux. En 1950, elle n’avait déjà plus de toit.',
   vrai: 'Plan des murs et cheminée ronde (29,8 m) au laser ; pignon, pierres rouges des angles et œil-de-bœuf d’après une photo.', sup: 'Tous les toits et la largeur de la grande halle, dont un côté a disparu.' },
 { id: 'baril', n: 'Usine du Baril', v: 'Saint-Philippe', g: 12, p: 8, lon: 55.730302, lat: -21.368335, l: 1.1,
   h: 'Construite entre 1861 et 1863, elle fait du sucre jusqu’en 1887, puis de la farine de manioc à partir de 1919. Le cyclone de 1932 la ruine pour toujours. Le train s’arrête à Saint-Pierre : les pierres finissent la route en charrette.',
   vrai: 'Murs de basalte et cheminée (environ 13,7 m) au laser, grand pignon à arcades d’après une photo.', sup: 'Le toit, les portes, le nombre exact d’arcades.' },
 { id: 'beaufonds', disparu: 1, n: 'Usine de Beaufonds', v: 'Saint-Benoît', g: 0, p: 14, lon: 55.7217, lat: -21.05, l: 1.6,
   h: 'Créée par les frères Hubert Delisle vers 1830, refaite vers 1880, cette sucrerie recevait les cannes de l’Est. Elle ferme en 1996 et presque tout a été démoli.',
   vrai: 'Place, longueur et largeur des toits sur la photo aérienne de 1950.', sup: 'Hauteurs, portes, fenêtres et matière des murs. La cheminée existe toujours, mais sa place exacte n’est pas retrouvée : elle n’est pas posée ici.' },
 { id: 'champborne', n: 'Église de Champ-Borne', v: 'Champ-Borne, Saint-André', g: 2, p: 10, lon: 55.68206, lat: -20.94408, l: 1.2,
   h: 'Ouverte en 1847 au bord de la mer et dédiée à saint Nicolas, l’église s’effondre dans un cyclone en 1905. Les habitants la relèvent en 1907. En février 1962, la mer et le vent du cyclone Jenny lui prennent son toit. Une nouvelle église est bâtie de l’autre côté de la route.',
   vrai: 'Façade, porte, œil-de-bœuf, croix du toit et du parvis d’après une photo d’avant 1962 ; murs, pignon de 13 m, chœur et sacristie au laser ; sept fenêtres de chaque côté et contreforts d’après des photos d’aujourd’hui et celle de 1950.', sup: 'Le toit de tôle, les châssis des fenêtres, la hauteur des murs côté mer cachés par un arbre, et la place exacte de la croix du parvis et du petit pavillon.' },
 { id: 'jeannedarc', n: 'Salle Jeanne-d’Arc', v: 'Centre de Saint-André', g: 2, p: 10, lon: 55.64893, lat: -20.96033, l: 1.1,
   h: 'Bâtie à partir de 1943, en pleine guerre, pour le catéchisme et les fêtes de la paroisse. Le toit de bardeaux part au cyclone de 1948, celui de tôle au cyclone Fakir en 2018. La commune prépare sa restauration.',
   vrai: 'Façade de 13,7 m, murs et pignon mesurés dans le nuage de points laser ; arche, rosace, croix de pierre, porte, contreforts et fenêtres d’après cinq photos ; toit de tôle d’après une photo d’avant 2018.', sup: 'La hauteur exacte du toit, la couleur claire de l’enduit neuf, le côté jardin caché par les arbres, fait comme le côté rue, et l’intérieur.' },
 { id: 'saintthomas', n: 'Chapelle Saint-Thomas-des-Indiens', v: 'Saint-Denis', g: 5, p: 10, lon: 55.457093, lat: -20.883154, l: 1.1,
   h: 'Bâtie par les jésuites vers 1862 pour les engagés venus d’Inde : on y priait et on y enseignait en tamoul. Son toit, trop abîmé, est retiré en 2005. Des étais tiennent les murs, une restauration est prévue.',
   vrai: 'Nef, chevet rond, sacristie ronde, pignon de 11,4 m, tribune en gradins et étais mesurés dans le nuage de points laser ; porte, fenêtre à fronton, pilastres ocre, portail et fenêtres du côté de la rue d’après quatre photos.', sup: 'Le toit de tôle, les châssis des fenêtres, les couleurs neuves, les deux dernières fenêtres et le côté jardin, fait comme le côté rue.' },
 { id: 'ravinecreuse', disparu: 1, n: 'Sucrerie de Ravine-Creuse', v: 'Saint-André', g: 2, p: 14, lon: 55.665, lat: -20.968167, l: 1.5,
   h: 'Une grande sucrerie du Crédit Foncier Colonial. Le petit train y apportait la canne, comme les charrettes à bœufs. Elle ferme vers 1970 ; la cheminée de pierre reste debout au milieu des ateliers.',
   vrai: 'Façade, fenêtres, toits ronds, annexes et cheminées d’après trois cartes postales des années 1910, calées par le calcul ; plan d’après la photo aérienne des années 1950 ; cheminée d’aujourd’hui, 28,4 m, au laser.', sup: 'Le pignon nord, le côté ouest, le sud de la seconde halle et l’intérieur, que les cartes ne montrent pas ; la place exacte des petits réservoirs. La cheminée de métal a laissé sa place à celle de pierre qu’on voit aujourd’hui.' },
 { id: 'quartierfrancais', n: 'Usine de Quartier-Français', v: 'Sainte-Suzanne', g: 3, p: 14, lon: 55.639639, lat: -20.931889, l: 1.6,
   h: 'De cette grande sucrerie, il reste une cheminée ronde inscrite aux Monuments historiques en 2002 et une charpente rouillée mangée par les lianes.',
   vrai: 'Cheminée de 30,7 m au laser ; toits de 1950 sur la photo aérienne, avec les jours sombres de la grande halle.', sup: 'Hauteurs des nefs, portes et fenêtres. Le bout est de l’usine sort de l’image et n’est pas refait.' },
 { id: 'lamare', disparu: 1, n: 'Usine de La Mare', v: 'Sainte-Marie', g: 4, p: 12, lon: 55.533056, lat: -20.894417, l: 1.6,
   h: 'Des nefs serrées les unes contre les autres, au bord de la ligne de l’Est. Des bureaux ont pris leur place ; la cheminée, elle, est restée.',
   vrai: 'Cheminée de 35,6 m au laser ; place et taille des nefs sur la photo aérienne de 1950.', sup: 'Hauteurs, portes, fenêtres et matière des murs.' }
];
/* cheminées encore debout : la cheminée est mesurée, le plan des bâtiments reste à trouver aux Archives */
var C = [
 ['portail', 'Le Portail', 'Saint-Leu', 55.302972, -21.215028, 27.3], ['gol', 'Gol-les-Hauts', 'Saint-Louis', 55.422063, -21.252597, 14.7], ['grandsbois', 'Grands-Bois', 'Saint-Pierre', 55.526611, -21.360028, 33.1],
 ['mahavel', 'Mahavel', 'Saint-Pierre', 55.464, -21.281167, 28.4], ['rivieresaintetienne', 'Rivière Saint-Étienne', 'Saint-Pierre', 55.450833, -21.2905, 19.5], ['lavallee', 'La Vallée', 'Saint-Pierre', 55.455611, -21.305444, 23.3],
 ['monrepos', 'Mon Repos', 'Saint-Pierre', 55.460389, -21.308222, 13.9], ['eperon', 'L’Éperon', 'Saint-Paul', 55.255389, -21.046, 21.3], ['grandfond', 'Grand-Fond', 'Saint-Paul', 55.221361, -21.038833, 17.9], ['pitonsaintpaul', 'Le Piton', 'Saint-Paul', 55.300694, -20.967556, 19.2],
 ['ravineglissante', 'Ravine-Glissante', 'Sainte-Rose', 55.804972, -21.138611, 26.4], ['tampon', 'Établissement du Tampon', 'Le Tampon', 55.535028, -21.29325, 14.1], ['morange', 'Morange', 'Saint-Benoît', 55.733861, -21.099778, 16.7],
 ['pitonsaintjoseph', 'Le Piton', 'Saint-Joseph', 55.619456, -21.382565, 16.6], ['langevin', 'Langevin', 'Saint-Joseph', 55.64669, -21.377203, 24.8]
].map(function (c) { return { id: c[0], n: 'Cheminée ' + c[1], v: c[2], lon: c[3], lat: c[4], ht: c[5], l: .55, ch: 1 }; });
/* recensés, pas encore modélisés : ce que l'on a ne suffit pas */
var RESTE = ['Usine de Savanna (Saint-Paul)', 'Cheminée Bellemène (Saint-Paul)', 'Batterie de Saint-Gilles', 'Usine de l’aloès, propriété Camalon (Saint-André)', 'Cheminée Le Colosse (Saint-André)', 'Cheminée Le Désert (Saint-André)', 'Cheminée La Réserve (Sainte-Marie)', 'Cheminée de Basse-Terre (Saint-Pierre)', 'Cheminée de Ravine-des-Cabris (Saint-Pierre)', 'Cheminée Monjol-Mondon (Les Avirons)', 'Cheminée Manapany (Petite-Île)', 'Four à chaux et débarcadère de Manapany (Saint-Joseph)', 'Cheminée de La Trinité (Saint-Philippe)', 'Îlet à Guillaume (Saint-Denis)', 'Logements des ingénieurs (Le Port)'];
var parId = {}; L.concat(C).forEach(function (r) { parId[r.id] = r; });

var CSS = '#ru{position:fixed;inset:0;z-index:60;display:none;background:#cfdfe6;color:var(--ink)}#ru.on{display:block}#ruV{position:absolute;inset:0}#ruV img{width:100%;height:100%;object-fit:cover}#ruT{position:absolute;left:calc(12px + var(--sl));top:calc(12px + var(--sa));max-width:min(520px,calc(100% - 84px - var(--sl) - var(--sr)));padding:8px 14px;pointer-events:none}#ruT b{display:block;font-size:17px;line-height:1.15}#ruT span{font-size:12.5px;font-weight:700}' +
 '#ruX{position:absolute;right:calc(12px + var(--sr));top:calc(12px + var(--sa))}#ruB{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(12px + var(--sb));width:min(640px,calc(100% - 20px));padding:10px 12px;display:flex;flex-direction:column;gap:8px}#ruB .r{display:flex;gap:7px}#ruB .btn{flex:1;text-align:center;padding:9px 6px;font-size:14px;min-height:44px}#ruB .btn.on{background:var(--sun)}#ruI{display:none;max-height:38vh;overflow:auto;font-size:13px;line-height:1.4;font-weight:700;touch-action:pan-y}#ruI.on{display:block}#ruI p{margin:0 0 7px}#ruA{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:9px 16px;font-weight:800;font-size:14px}' +
 '#sheet .vu{display:flex;gap:10px;align-items:flex-start;margin:4px 0}#sheet .vu img{flex:none;width:132px;height:88px;object-fit:cover;border-radius:10px;border:2px solid var(--ink)}.rlst li img{flex:none;width:72px;height:48px;object-fit:cover;border-radius:8px;border:2px solid var(--ink)}.rlst li{align-items:center}.rlst .btn{flex:none;margin-left:auto;padding:8px 10px;font-size:12.5px;min-height:44px}@media(max-height:520px){#ruB{width:min(560px,60%);left:auto;right:calc(10px + var(--sr));transform:none;padding:7px 9px}#ruT{padding:5px 11px}#ruI{max-height:46vh}#sheet .vu img{width:96px;height:64px}}';

function creer(A) {   // A : ce que le jeu prête
  var img = {}, pos = {}, st = document.createElement('style'), D = document, el; st.textContent = CSS; D.head.appendChild(st);
  L.concat(C).forEach(function (r) { pos[r.id] = A.K.project(r.lon, r.lat); });
  function im(n) { if (!img[n]) { img[n] = new Image(); img[n].src = 'ruines/vues/' + n + '.webp'; } return img[n]; }
  L.forEach(function (r) { im(r.id + '-r'); im(r.id + '-e'); }); C.forEach(function (r) { im(r.id + '-c'); });
  function R() { var S = A.S(); if (!S.ru) S.ru = { fait: {}, p: {}, id: null, vu: {} }; return S.ru; }
  function besoin(r) { return R().fait.meralikan && r.id !== 'meralikan' ? Math.ceil(r.p * .8) : r.p; }
  function nb() { return Object.keys(R().fait).length; }
  function charrette(r) { return r.id === 'baril'; }

  /* ---- le train ---- */
  function enRoute(id) { var S = A.S(), n = 0, f = function (o) { if (o.ru === id) n += o.q; }; A.ST.forEach(function (s) { s.orders.forEach(f); }); S.trains.forEach(function (t) { t.cargo.forEach(f); }); return n; }
  function commande() {
    var u = R(), r = parId[u.id]; if (!r || !A.actif(r.g) || !A.actif(A.PORT)) return;
    var m = besoin(r) - (u.p[r.id] || 0) - enRoute(r.id); if (m <= 0 || A.ST[A.PORT].orders.filter(function (o) { return o.k === 'pie'; }).length >= 2) return;
    var o = A.ordre('pie', A.PORT, r.g, Math.min(m, 3)); o.ru = r.id; A.ST[A.PORT].orders.push(o);
  }
  function livrer(o) {
    var u = R(), r = parId[o.ru]; if (!r || u.fait[r.id]) return; u.p[r.id] = Math.min(besoin(r), (u.p[r.id] || 0) + o.q);
    if (u.p[r.id] >= besoin(r)) { u.fait[r.id] = 1; if (u.id === r.id) u.id = null; var S = A.S(); S.fr += 150; S.le += 5; A.maj(); setTimeout(function () { voir(r.id, true); }, 700); }
    else A.toast('<b>' + r.n + '</b> : pierres et chaux ' + u.p[r.id] + '/' + besoin(r), 2600);
  }
  function chantier(r) {
    if (!A.actif(r.g)) { A.toast('La gare de ' + A.ST[r.g].n + ' n’est plus desservie : le chantier ne peut pas ouvrir.', 3600); return; }
    R().id = r.id; commande(); A.maj(); A.fermerFiche(); A.toast('Chantier ouvert. Une locomotive porte les <b>pierres et la chaux</b> du Port à <b>' + A.ST[r.g].n + '</b>' + (charrette(r) ? ', puis la charrette continue' : '') + '.', 5200);
  }

  /* ---- la carte ---- */
  function taille(r, s) { return Math.max(r.ch ? 15 : 30, Math.min(r.ch ? 40 : 96, s * (r.ch ? 1.5 : 3.0))) * (r.ch ? 1 : .8 + r.l * .22); }
  function visible(r, s) { return !r.ch || s >= 11; }
  /* chaque dessin s'écarte des gares et des autres bâtiments ; un trait fin le relie à sa vraie place */
  var place = {};
  function ranger(s) {
    var Q = L.concat(C).filter(function (r) { return visible(r, s); }), ts = Math.max(11, Math.min(24, s * .8)), G = A.ST.map(function (g) { var p = A.w2s(g.x, g.y); return { x: p.x, y: p.y - ts * .3, z: ts * 1.15 }; }); A.ST.forEach(function (g) { if (s < 6) return; var p = A.w2s(g.x, g.y); G.push({ x: p.x, y: p.y + ts * 1.2, z: 17 }); });
    place = {}; Q.forEach(function (r) { var p = A.w2s(pos[r.id].x, pos[r.id].y), z = taille(r, s); place[r.id] = { r: r, x0: p.x, y0: p.y, x: p.x, y: p.y, z: z, d: r.ch ? z * .55 : z * .52 }; });
    var P = Q.map(function (r) { return place[r.id]; });
    for (var k = 0; k < 14; k++) P.forEach(function (a, i) {
      G.forEach(function (g) { var x = a.x - g.x, y = a.y - g.y, d = Math.hypot(x, y) || 1, m = g.z + a.d - d; if (m > 0) { if (d < 2) { x = 1; y = .2; d = 1; } a.x += x / d * m; a.y += y / d * m * .7; } });
      for (var j = 0; j < i; j++) { var b = P[j], X = a.x - b.x, Y = a.y - b.y, D_ = Math.hypot(X, Y) || 1, M = (a.d + b.d) * .96 - D_; if (M > 0) { if (D_ < 2) { X = .8; Y = .6; D_ = 1; } a.x += X / D_ * M * .55; a.y += Y / D_ * M * .55; b.x -= X / D_ * M * .45; b.y -= Y / D_ * M * .45; } }
    }); return P.sort(function (a, b) { return a.y - b.y; });
  }
  function dessiner(cx, s, t) {
    var u = R(), ET = [], P = ranger(s), vus = P.filter(function (q) { return q.x > -90 && q.y > -90 && q.x < A.W() + 90 && q.y < A.H() + 90; });
    vus.forEach(function (q) { if (Math.hypot(q.x - q.x0, q.y - q.y0) > 9) { cx.strokeStyle = 'rgba(22,49,95,.55)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(q.x0, q.y0); cx.lineTo(q.x, q.y); cx.stroke(); cx.fillStyle = '#16315f'; cx.beginPath(); cx.arc(q.x0, q.y0, 2.6, 0, 7); cx.fill(); } });
    vus.forEach(function (q) {
      var r = q.r, z = q.z, f = u.fait[r.id], i = im(r.id + (r.ch ? '-c' : f || r.disparu ? '-e' : '-r')); if (!i.complete || !i.naturalWidth) return; var h = z * i.naturalHeight / i.naturalWidth;
      if (r.ch) { h = z * 1.6; z = h * i.naturalWidth / i.naturalHeight; }
      cx.fillStyle = 'rgba(20,40,30,.22)'; cx.beginPath(); cx.ellipse(q.x, q.y, z * .5, z * .16, 0, 0, 7); cx.fill();
      cx.globalAlpha = r.disparu && !f ? .42 : 1; cx.drawImage(i, q.x - z / 2, q.y - h * .82, z, h); cx.globalAlpha = 1; q.b = q.y + h * .24;
      if (u.id === r.id) { var k = (u.p[r.id] || 0) / besoin(r), y = q.b; cx.fillStyle = '#fff8e8'; cx.strokeStyle = '#16315f'; cx.lineWidth = 2; cx.beginPath(); cx.roundRect(q.x - 25, y, 50, 9, 4.5); cx.fill(); cx.stroke(); if (k > 0) { cx.fillStyle = '#2f9e44'; cx.beginPath(); cx.roundRect(q.x - 23.5, y + 1.5, Math.max(6, 47 * k), 6, 3); cx.fill(); } q.b += 14; }
    });
    /* les noms, seulement là où rien ne les touche */
    cx.font = '800 11px system-ui'; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; cx.lineWidth = 3;
    A.ST.forEach(function (g) { var p = A.w2s(g.x, g.y), w = cx.measureText(g.n).width / 2 + 6; ET.push([p.x - w, p.y - 24, p.x + w, p.y + 34]); });
    vus.forEach(function (q) { if (q.b && !q.r.ch) ET.push([q.x - q.z * .42, q.y - q.z * .3, q.x + q.z * .42, q.y + q.z * .12, q]); });
    vus.forEach(function (q) { if (!q.b || s < (q.r.ch ? 24 : 15)) return; var w = cx.measureText(q.r.n).width / 2 + 2, B = [q.x - w, q.b - 2, q.x + w, q.b + 11]; if (ET.some(function (e) { return e[4] !== q && B[0] < e[2] && B[2] > e[0] && B[1] < e[3] && B[3] > e[1]; })) return; ET.push(B); cx.strokeStyle = 'rgba(255,248,230,.95)'; cx.strokeText(q.r.n, q.x, q.b + 8); cx.fillStyle = '#16315f'; cx.fillText(q.r.n, q.x, q.b + 8); });
  }
  function sous(px, py, s) { var b = null, d = 1e9; ranger(s).forEach(function (q) { var e = Math.hypot(q.x - px, q.y - q.z * .2 - py); if (e < Math.max(24, q.z * .55) && e < d) { d = e; b = q.r; } }); return b; }
  function toucher(px, py, s) { var r = sous(px, py, s); if (!r) return false; fiche(r.id); return true; }

  /* ---- les fiches ---- */
  function etat(r) { var u = R(); if (r.ch) return 'Cheminée debout, ' + String(r.ht).replace('.', ',') + ' m'; if (u.fait[r.id]) return 'Reconstruit'; if (u.id === r.id) return 'Chantier : ' + (u.p[r.id] || 0) + '/' + besoin(r) + ' pierres et chaux'; return (u.p[r.id] ? 'Chantier arrêté : ' + u.p[r.id] + '/' + besoin(r) : r.disparu ? 'Presque entièrement disparu' : 'En ruine aujourd’hui'); }
  function fiche(id) {
    var r = parId[id], u = R(), f = u.fait[id], b = D.getElementById('sheet'); A.avantFiche();
    b.innerHTML = '<button class="x" id="shX" aria-label="Fermer">×</button><h3>' + r.n + '</h3><div class="vu"><img alt="" src="ruines/vues/' + id + (r.ch ? '' : f ? '-e' : '-r') + '.jpg"><div><p><b>' + r.v + '</b> · ' + etat(r) + '</p><p class="sub">' + (r.ch ? 'La cheminée est mesurée au laser. Le plan des bâtiments qui l’entouraient n’est pas encore retrouvé : rien n’est inventé autour.' : r.h) + '</p></div></div><div class="acts"><button class="btn" id="ruG">Voir en 3D</button>' + (r.ch || f ? '' : u.id === id ? '<button class="btn" id="ruC">Arrêter le chantier</button>' : '<button class="btn go" id="ruC">Reconstruire · ' + (besoin(r) - (u.p[id] || 0)) + ' pierres et chaux</button>') + '</div>';
    b.style.display = 'block'; D.getElementById('shX').onclick = A.fermerFiche; D.getElementById('ruG').onclick = function () { voir(id); }; var c = D.getElementById('ruC'); if (c) c.onclick = function () { if (u.id === id) { u.id = null; A.maj(); fiche(id); } else chantier(r); };
  }
  function album() {
    var h = '<h2>Bâtiments lontan</h2><p class="sub">Aujourd’hui en ruine, remontés d’après les plans, les photos anciennes et les mesures : ' + nb() + '/' + L.length + ' reconstruits.</p><ul class="lst rlst">';
    L.forEach(function (r) { h += '<li><img alt="" src="ruines/vues/' + r.id + (R().fait[r.id] ? '-e' : '-r') + '.jpg"><span>' + r.n + '<br><span class="sub">' + r.v + ' · ' + etat(r) + '</span></span><button class="btn" data-ru="' + r.id + '">Voir</button></li>'; });
    h += '</ul><p class="sub"><b>Cheminées debout</b> (zoome sur la carte pour les voir)</p><ul class="lst rlst">'; C.forEach(function (r) { h += '<li><span>' + r.n + '<br><span class="sub">' + r.v + ' · ' + String(r.ht).replace('.', ',') + ' m</span></span><button class="btn" data-ru="' + r.id + '">Voir</button></li>'; });
    h += '</ul><p class="sub"><b>Recensés, encore à étudier</b> : ' + RESTE.join(', ') + '.</p><div class="rep"><button class="btn go" id="mOk">Fermer</button></div>'; A.modal(h); D.getElementById('mOk').onclick = A.fermer;
    Array.prototype.forEach.call(D.querySelectorAll('#mbox [data-ru]'), function (b) { b.onclick = function () { A.fermer(); var p = pos[b.dataset.ru]; A.centrer(p.x, p.y, parId[b.dataset.ru].ch ? 24 : 16); fiche(b.dataset.ru); }; });
  }

  /* ---- la vue 3D ---- */
  function monter() { el = D.createElement('div'); el.id = 'ru'; el.innerHTML = '<div id="ruV"></div><div class="pill" id="ruT"></div><button class="pill rnd" id="ruX" aria-label="Fermer">×</button><div class="pill" id="ruA">Chargement…</div><div class="pill" id="ruB"><div id="ruI"></div><div class="r"><button class="btn" id="ru0">La ruine</button><button class="btn" id="ru1">Autrefois</button><button class="btn" id="ru2">Les pierres tombent</button><button class="btn" id="ru3">Vrai ou supposé</button></div></div>'; D.body.appendChild(el); }
  var ouvert = null;
  function voir(id, neuf) {
    if (!el) monter(); var r = parId[id], u = R(), q = function (i) { return D.getElementById(i); }; ouvert = id; A.pause(true); A.fermerFiche(); el.classList.add('on'); q('ruV').innerHTML = ''; q('ruA').style.display = 'block'; q('ruA').textContent = 'Chargement…';
    q('ruT').innerHTML = '<b>' + r.n + '</b><span>' + (neuf ? 'Reconstruit ! +150 F et +5 letchis' : r.v) + '</span>'; q('ruI').className = neuf ? 'on' : '';
    q('ruI').innerHTML = r.ch ? '<p>Hauteur au laser : ' + String(r.ht).replace('.', ',') + ' m. Largeur et dessin d’après des photos ou des cheminées voisines : à quelques décimètres près.</p>' : neuf ? '<p>' + (r.bonus || r.h) + '</p>' : '';
    ['ru0', 'ru1', 'ru2', 'ru3'].forEach(function (b, i) { q(b).style.display = r.ch && i < 3 ? 'none' : ''; });
    var marque = function (e) { q('ru0').classList.toggle('on', e === 0); q('ru1').classList.toggle('on', e === 1); }; marque(neuf || !u.fait[id] ? 0 : 1);
    q('ru3').onclick = function () { var i = q('ruI'); if (i.dataset.k === '1' && i.className === 'on') { i.className = ''; return; } if (!r.ch) i.innerHTML = '<p><b>Mesuré ou vu :</b> ' + r.vrai + '</p><p><b>Supposé :</b> ' + r.sup + ' Les couleurs aussi, quand aucune photo ne les montre.</p>'; i.dataset.k = '1'; i.className = 'on'; }; q('ruI').dataset.k = '0';
    q('ruX').onclick = fermerVue;
    var plan = function (e) { if (ouvert !== id) return; if (W.console) console.warn('3D', e); q('ruA').style.display = 'none'; q('ruV').innerHTML = '<img alt="" src="ruines/vues/' + id + (r.ch ? '' : '-e') + '.jpg">'; var m = function (n, k) { q(n).onclick = function () { q('ruV').innerHTML = '<img alt="" src="ruines/vues/' + id + k + '.jpg">'; marque(k === '-e' ? 1 : 0); }; }; if (!r.ch) { m('ru0', '-r'); m('ru1', '-e'); q('ru2').style.display = 'none'; marque(1); } };
    var url = new URL('ruines3d.js', D.baseURI).href;
    import(url).then(function () { return W.KwRuines3D.ouvrir(q('ruV'), id, { etat: r.ch || (u.fait[id] && !neuf) ? 1 : 0, batir: !!neuf, marge: 1, fini: function (e) { marque(e); } }); }).then(function (v) {
      if (!v || ouvert !== id) return; q('ruA').style.display = 'none'; q('ru0').onclick = function () { W.KwRuines3D.aller(0, true); marque(0); }; q('ru1').onclick = function () { W.KwRuines3D.aller(1, true); marque(1); };
      q('ru2').onclick = function () { W.KwRuines3D.aller(0, true); W.KwRuines3D.aller(1); marque(-1); q('ruI').className = ''; };
    }).catch(plan);
  }
  function fermerVue() { ouvert = null; if (W.KwRuines3D) W.KwRuines3D.fermer(); el.classList.remove('on'); A.pause(false); A.maj(); }
  return { L: L, C: C, RESTE: RESTE, commande: commande, livrer: livrer, dessiner: dessiner, toucher: toucher, fiche: fiche, album: album, voir: voir, fermerVue: fermerVue, etat: R, nb: nb, besoin: besoin, chantier: function (id) { chantier(parId[id]); }, pos: pos };
}
W.KwRuinesLontan = { creer: creer, L: L, C: C, RESTE: RESTE };
})(window);
