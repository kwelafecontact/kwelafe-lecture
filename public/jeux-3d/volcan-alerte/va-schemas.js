/*!
 * Volcan en alerte : schémas premium (14 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 * Huit schémas en SVG, faits par le code, chacun avec des points à toucher.
 * Les formes sont des schémas pédagogiques, pas des relevés : les échelles sont simplifiées.
 * VA_SCHEMAS.liste : [{ id, titre, legende, svg, pts:[{id,x,y,nom,txt}] }]
 */
(function (g) {
  'use strict';
  var W = 800, H = 460;
  function defs() {
    return '<defs>' +
      '<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a6fd6"/><stop offset="1" stop-color="#bfe3ff"/></linearGradient>' +
      '<linearGradient id="ciel2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16315f"/><stop offset="1" stop-color="#e98c52"/></linearGradient>' +
      '<linearGradient id="mer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b9bd8"/><stop offset="1" stop-color="#0b4f8a"/></linearGradient>' +
      '<linearGradient id="roche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b5a4e"/><stop offset="1" stop-color="#2e2622"/></linearGradient>' +
      '<linearGradient id="manteau" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a3a1e"/><stop offset="1" stop-color="#c0481a"/></linearGradient>' +
      '<linearGradient id="croute" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3f38"/><stop offset="1" stop-color="#3a312c"/></linearGradient>' +
      '<radialGradient id="magma" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#fff2a8"/><stop offset=".35" stop-color="#ffb02e"/><stop offset=".75" stop-color="#e5461c"/><stop offset="1" stop-color="#9c1f12"/></radialGradient>' +
      '<linearGradient id="lave" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd25a"/><stop offset=".5" stop-color="#ff7a1f"/><stop offset="1" stop-color="#c8321a"/></linearGradient>' +
      '<linearGradient id="vert" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fa34d"/><stop offset="1" stop-color="#1f6b34"/></linearGradient>' +
      '<filter id="ombre" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".35"/></filter>' +
      '<filter id="lueur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>' +
      '</defs>';
  }
  function cadre(corps, ciel) { return '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" class="vasvg">' + defs() + '<rect width="' + W + '" height="' + H + '" fill="url(#' + (ciel || 'ciel') + ')"/>' + corps + '</svg>'; }
  function txt(x, y, s, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" font-family="system-ui,sans-serif" font-size="' + (o.t || 15) + '" font-weight="' + (o.w || 700) + '" fill="' + (o.c || '#fff') + '" text-anchor="' + (o.a || 'middle') + '"' + (o.s ? ' stroke="#16315f" stroke-width="3" paint-order="stroke"' : '') + '>' + s + '</text>'; }
  function nuage(x, y, k) { k = k || 1; return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')" opacity=".9"><ellipse cx="0" cy="0" rx="46" ry="14" fill="#fff"/><ellipse cx="-20" cy="-9" rx="24" ry="14" fill="#fff"/><ellipse cx="14" cy="-12" rx="28" ry="16" fill="#fff"/></g>'; }

  /* 1. COUPE DU VOLCAN */
  var coupe = cadre(
    nuage(120, 70) + nuage(660, 55, .8) +
    '<rect y="372" width="800" height="88" fill="url(#mer)"/>' +
    /* l'île : base large, enclos, cône */
    '<path d="M0 372 Q120 360 200 300 L232 214 L262 232 L300 168 L345 150 L372 118 L398 130 L430 112 L462 150 L520 176 L560 232 L600 262 Q700 340 800 372 L800 460 L0 460 Z" fill="url(#roche)" filter="url(#ombre)"/>' +
    '<path d="M232 214 L262 232 L300 168 L345 150 L372 118 L398 130 L430 112 L462 150 L520 176 L560 232 L600 262 L640 300 L610 300 L560 262 L520 214 L462 190 L430 150 L398 170 L372 158 L345 190 L300 214 L262 270 L232 250 Z" fill="#7a6a5c" opacity=".55"/>' +
    '<path d="M0 372 Q120 360 200 300 L232 214 L262 232 L300 168 L345 150 L372 118 L398 130 L430 112 L462 150 L520 176" fill="none" stroke="#3fa34d" stroke-width="7" stroke-linecap="round" opacity=".85"/>' +
    '<path d="M640 300 Q700 340 800 372" fill="none" stroke="#3fa34d" stroke-width="7" stroke-linecap="round" opacity=".85"/>' +
    /* chambre magmatique */
    '<ellipse cx="400" cy="340" rx="92" ry="44" fill="url(#magma)" filter="url(#ombre)"><animate attributeName="ry" values="44;47;44" dur="4s" repeatCount="indefinite"/></ellipse>' +
    '<ellipse cx="400" cy="340" rx="110" ry="58" fill="#ff9a2e" opacity=".25" filter="url(#lueur)"/>' +
    /* conduit */
    '<path d="M392 300 C388 250 396 190 396 138 L406 138 C406 190 412 250 408 300 Z" fill="url(#lave)"/>' +
    /* dyke latéral */
    '<path d="M430 310 C470 290 520 270 548 238 L556 244 C528 280 478 304 436 324 Z" fill="url(#lave)"/>' +
    /* coulée */
    '<path d="M552 238 C580 252 612 276 646 304 C660 316 672 330 690 372" fill="none" stroke="#ff6a1c" stroke-width="9" stroke-linecap="round" stroke-dasharray="14 8"><animate attributeName="stroke-dashoffset" values="44;0" dur="2.4s" repeatCount="indefinite"/></path>' +
    '<ellipse cx="552" cy="238" rx="14" ry="8" fill="#ffd25a"><animate attributeName="opacity" values="1;.4;1" dur="1.6s" repeatCount="indefinite"/></ellipse>' +
    /* cratères */
    '<path d="M394 126 L402 138 L410 126" fill="#ff7a1f"/>' +
    '<path d="M330 156 L350 150 L345 156 Z" fill="#2b2420"/>' +
    /* flèche + légende des échelles */
    txt(400, 438, 'Coupe simplifiée du Piton de la Fournaise · touche un point', { t: 14, c: '#e9f5ff' }) +
    txt(70, 420, 'Océan', { t: 14, c: '#cfeaff' }), 'ciel');
  var coupePts = [
    { id: 'bory', x: 335, y: 138, nom: 'Cratère Bory', txt: 'Le plus petit des deux cratères du sommet. Il est peu actif aujourd\'hui. Le sommet du volcan est à 2 632 mètres.' },
    { id: 'dolomieu', x: 404, y: 108, nom: 'Cratère Dolomieu', txt: 'Le grand cratère du sommet. C\'est lui qui est le plus actif. Il s\'est effondré en avril 2007 et s\'est creusé de plusieurs centaines de mètres.' },
    { id: 'conduit', x: 402, y: 216, nom: 'Conduit', txt: 'Le tuyau par lequel le magma monte vers la surface. Quand il arrive à l\'air libre, il devient de la lave.' },
    { id: 'chambre', x: 400, y: 340, nom: 'Chambre magmatique', txt: 'Une grande poche où le magma s\'accumule, quelques kilomètres sous le sommet. Quand elle se remplit, le volcan gonfle un peu.' },
    { id: 'dyke', x: 492, y: 276, nom: 'Dyke', txt: 'Une fissure remplie de magma qui se faufile sous terre vers le flanc du volcan. Son passage fait trembler la roche : ce sont les séismes que les scientifiques surveillent.' },
    { id: 'coulee', x: 640, y: 300, nom: 'Coulée de lave', txt: 'La lave qui coule en surface. Dans l\'Enclos, elle rejoint souvent la mer par le Grand Brûlé, à l\'est.' },
    { id: 'enclos', x: 255, y: 224, nom: 'Rempart de l\'Enclos', txt: 'L\'Enclos Fouqué est une grande dépression en forme de fer à cheval, d\'environ 8 kilomètres de large. Elle s\'est formée il y a environ 4 700 ans. Presque toutes les éruptions actuelles se passent à l\'intérieur.' }
  ];

  /* 2. POINT CHAUD */
  var chaud = cadre(
    '<rect y="250" width="800" height="210" fill="url(#manteau)"/>' +
    '<rect y="180" width="800" height="70" fill="url(#croute)"/>' +
    '<rect y="130" width="800" height="50" fill="url(#mer)" opacity=".85"/>' +
    '<ellipse cx="560" cy="380" rx="86" ry="110" fill="#ffb02e" opacity=".55" filter="url(#lueur)"/>' +
    '<path d="M540 460 C500 400 560 340 548 290 C542 262 556 238 556 214" fill="none" stroke="#ffd25a" stroke-width="22" stroke-linecap="round" opacity=".9"><animate attributeName="stroke-width" values="22;28;22" dur="3s" repeatCount="indefinite"/></path>' +
    /* îles successives */
    '<path d="M520 180 L548 110 L572 180 Z" fill="#6b5a4e"/><path d="M522 140 L548 110 L560 138 Z" fill="#3fa34d"/>' +
    '<path d="M330 180 L350 138 L372 180 Z" fill="#6b5a4e" opacity=".85"/>' +
    '<path d="M180 180 L196 156 L214 180 Z" fill="#6b5a4e" opacity=".7"/>' +
    '<path d="M70 180 L82 168 L96 180 Z" fill="#6b5a4e" opacity=".55"/>' +
    '<path d="M610 208 L760 208" stroke="#fff" stroke-width="3" marker-end="url(#fl)"/>' +
    '<defs><marker id="fl" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#fff"/></marker></defs>' +
    txt(690, 238, 'la plaque bouge', { t: 15 }) +
    txt(110, 232, 'Plaque océanique', { t: 14, c: '#e9d8c8' }) +
    txt(400, 420, 'Manteau chaud', { t: 15, c: '#fff2c8' }) +
    txt(548, 98, 'La Réunion', { t: 15, s: 1 }) +
    txt(400, 446, 'Le point chaud reste en place, la plaque glisse au-dessus', { t: 13, c: '#fff2c8', w: 600 }), 'ciel');
  var chaudPts = [
    { id: 'panache', x: 552, y: 330, nom: 'Panache de manteau', txt: 'Une colonne de roche très chaude qui monte depuis les profondeurs de la Terre. Elle reste au même endroit pendant des dizaines de millions d\'années.' },
    { id: 'plaque', x: 150, y: 210, nom: 'Plaque qui glisse', txt: 'La plaque océanique avance très lentement, de quelques centimètres par an. Chaque volcan quitte le point chaud et s\'éteint petit à petit.' },
    { id: 'reunion', x: 548, y: 138, nom: 'La Réunion', txt: 'L\'île est au-dessus du point chaud. Le Piton de la Fournaise, qui a environ 530 000 ans, en est le volcan actif. Le Piton des Neiges, plus ancien, est endormi.' },
    { id: 'anciens', x: 340, y: 160, nom: 'Îles plus anciennes', txt: 'Maurice et les autres îles des Mascareignes se sont formées avant, quand la plaque se trouvait plus loin. Le même point chaud a aussi laissé les Maldives et les Chagos.' },
    { id: 'deccan', x: 80, y: 158, nom: 'Traces très anciennes', txt: 'Il y a environ 65 millions d\'années, ce point chaud a fait couler les trapps du Deccan, en Inde. La trace du point chaud est très longue.' }
  ];

  /* 3. CYCLE D'UNE ERUPTION */
  function etape(x, titre, num, corps) {
    return '<g transform="translate(' + x + ' 20)"><rect width="176" height="400" rx="16" fill="#0e2548" opacity=".78"/>' +
      '<circle cx="24" cy="26" r="15" fill="#ffc53d"/>' + txt(24, 32, num, { c: '#16315f', t: 17 }) +
      txt(98, 31, titre, { t: 15 }) + corps + '</g>';
  }
  function mini(montee, lave, tremble) {
    var ry = 20 + montee * 22;
    return '<path d="M8 230 L48 150 L88 120 L128 150 L168 230 Z" fill="#6b5a4e"/><path d="M8 230 L48 150 L88 120" fill="none" stroke="#3fa34d" stroke-width="4"/><path d="M128 150 L168 230" fill="none" stroke="#3fa34d" stroke-width="4"/>' +
      '<ellipse cx="88" cy="270" rx="46" ry="' + ry + '" fill="url(#magma)"/>' +
      '<rect y="230" width="176" height="150" fill="#2e2622" opacity=".75"/>' +
      '<ellipse cx="88" cy="300" rx="' + (30 + montee * 22) + '" ry="' + (16 + montee * 20) + '" fill="url(#magma)"/>' +
      (lave > 0 ? '<path d="M88 282 L88 130" stroke="#ff7a1f" stroke-width="7"/><path d="M80 120 Q88 70 96 120 Q88 104 80 120 Z" fill="#ffb02e"/><path d="M92 150 Q120 190 150 226" stroke="#ff6a1c" stroke-width="7" fill="none" stroke-linecap="round"/>' : '') +
      (tremble ? '<g stroke="#ffc53d" stroke-width="3" fill="none" stroke-linecap="round"><path d="M18 255 l6 -10 l6 10 l6 -10"/><path d="M138 255 l6 -10 l6 10 l6 -10"/></g>' : '');
  }
  var cycle = cadre(
    etape(14, 'Recharge', '1', mini(0.3, 0, 0) + txt(88, 394, '', {})) +
    etape(204, 'Gonflement', '2', mini(0.8, 0, 0)) +
    etape(394, 'Intrusion', '3', mini(1, 0, 1)) +
    etape(584, 'Éruption', '4', mini(0.6, 1, 1)) +
    txt(102, 360, 'Le magma monte', { t: 13 }) + txt(292, 360, 'Le volcan gonfle', { t: 13 }) + txt(482, 360, 'Le magma se fraie', { t: 13 }) + txt(672, 360, 'La lave sort', { t: 13 }) +
    txt(400, 446, 'Après l\'éruption, le volcan se dégonfle et le cycle recommence', { t: 13, c: '#e9f5ff', w: 600 }), 'ciel2');
  var cyclePts = [
    { id: 'c1', x: 102, y: 150, nom: '1. Recharge', txt: 'Du magma remonte des profondeurs et remplit lentement la chambre. Pendant ce temps, le volcan semble calme.' },
    { id: 'c2', x: 292, y: 150, nom: '2. Gonflement', txt: 'La chambre se remplit : le volcan gonfle de quelques centimètres. Les instruments GNSS et les inclinomètres mesurent ce gonflement.' },
    { id: 'c3', x: 482, y: 150, nom: '3. Intrusion', txt: 'Le magma force la roche et se fraie un chemin vers le haut. La roche casse et tremble : c\'est la crise sismique, un signe d\'éruption proche.' },
    { id: 'c4', x: 672, y: 150, nom: '4. Éruption', txt: 'Le magma atteint la surface par une fissure. Il devient de la lave, avec des fontaines et des coulées. Puis le volcan se dégonfle.' }
  ];

  /* 4. LAVES ET PRODUITS */
  var laves = cadre(
    '<rect y="300" width="800" height="160" fill="url(#roche)"/>' +
    /* lave cordée */
    '<g transform="translate(24 40)"><rect width="230" height="190" rx="16" fill="#241d1a" filter="url(#ombre)"/>' +
    '<g fill="none" stroke="#6e5f55" stroke-width="7" stroke-linecap="round"><path d="M20 140 Q60 100 100 140 T180 140"/><path d="M26 112 Q66 72 106 112 T186 112"/><path d="M34 84 Q74 44 114 84 T194 84"/></g>' +
    '<g fill="none" stroke="#ff7a1f" stroke-width="2.5" opacity=".8"><path d="M24 150 Q64 110 104 150 T184 150"/></g>' +
    txt(115, 178, 'Lave cordée', { t: 16 }) + '</g>' +
    /* gratons */
    '<g transform="translate(284 40)"><rect width="230" height="190" rx="16" fill="#241d1a" filter="url(#ombre)"/>' +
    '<g fill="#5a4c43" stroke="#3a2f29" stroke-width="2"><path d="M20 140 l14 -30 l14 24 l14 -34 l14 32 l14 -26 l14 34 l14 -30 l14 28 l14 -26 l14 32 l12 -16 v28 h-150 z"/><path d="M30 104 l12 -24 l12 20 l12 -28 l12 26 l12 -22 l12 28 l12 -24 l12 22 l12 -18 v22 h-120 z"/></g>' +
    '<g fill="#8a7566"><path d="M52 82 l6 -10 l6 10 z"/><path d="M120 76 l6 -12 l6 12 z"/><path d="M156 100 l6 -10 l6 10 z"/></g>' +
    txt(115, 178, 'Gratons', { t: 16 }) + '</g>' +
    /* cheveux de Pelé */
    '<g transform="translate(544 40)"><rect width="230" height="190" rx="16" fill="#241d1a" filter="url(#ombre)"/>' +
    '<g fill="none" stroke="#d8c46a" stroke-width="1.6" opacity=".9"><path d="M20 130 C60 60 90 150 130 80 S190 70 210 50"/><path d="M24 142 C64 70 96 160 134 94 S196 84 214 64"/><path d="M18 118 C56 48 92 136 126 68 S184 56 206 38"/><path d="M30 150 C70 84 100 168 140 104 S200 96 218 76"/></g>' +
    txt(115, 178, 'Cheveux de Pelé', { t: 16 }) + '</g>' +
    /* tunnel de lave en coupe */
    '<g transform="translate(24 252)"><rect width="370" height="170" rx="16" fill="#241d1a" filter="url(#ombre)"/>' +
    '<path d="M16 80 H354" stroke="#8a7566" stroke-width="3"/>' +
    '<rect x="16" y="82" width="338" height="26" fill="#2e2622"/>' +
    '<path d="M16 108 C80 100 140 104 200 100 C260 96 310 104 354 100 V150 H16 Z" fill="#241d1a"/>' +
    '<path d="M16 88 H354 V106 H16 Z" fill="url(#lave)" opacity=".9"><animate attributeName="opacity" values=".9;.55;.9" dur="2.6s" repeatCount="indefinite"/></path>' +
    '<path d="M16 80 Q185 56 354 80" fill="none" stroke="#6e5f55" stroke-width="8"/>' +
    txt(185, 44, 'Tunnel de lave', { t: 16 }) +
    txt(185, 142, 'la croûte durcit, la lave coule dessous', { t: 12, w: 600, c: '#e9d8c8' }) + '</g>' +
    /* fontaine et lapilli */
    '<g transform="translate(424 252)"><rect width="350" height="170" rx="16" fill="#241d1a" filter="url(#ombre)"/>' +
    '<path d="M175 150 L168 100 Q175 40 182 100 Z" fill="#ffb02e"><animate attributeName="d" values="M175 150 L168 100 Q175 40 182 100 Z;M175 150 L166 96 Q175 20 184 96 Z;M175 150 L168 100 Q175 40 182 100 Z" dur="1.4s" repeatCount="indefinite"/></path>' +
    '<g fill="#ff7a1f"><circle cx="150" cy="70" r="5"/><circle cx="204" cy="62" r="6"/><circle cx="130" cy="96" r="4"/><circle cx="224" cy="92" r="4"/><circle cx="176" cy="30" r="5"/></g>' +
    '<rect x="100" y="148" width="150" height="14" rx="7" fill="#ff6a1c"/>' +
    txt(175, 24, 'Fontaine de lave', { t: 16 }) + '</g>', 'ciel2');
  var lavesPts = [
    { id: 'cordee', x: 139, y: 135, nom: 'Lave cordée', txt: 'Une lave très fluide qui forme en refroidissant une surface lisse, avec des plis comme des cordes. On l\'appelle aussi pāhoehoe.' },
    { id: 'graton', x: 399, y: 135, nom: 'Gratons', txt: 'Une lave plus épaisse qui se casse en blocs rugueux et coupants. Sur ces gratons, on marche très difficilement. En géologie, on dit aussi \'a\'ā.' },
    { id: 'cheveux', x: 659, y: 135, nom: 'Cheveux de Pelé', txt: 'Des filaments de verre volcanique très fins, étirés par le vent à partir de gouttelettes de lave. Ils piquent et se cassent : on ne les touche pas.' },
    { id: 'tunnel', x: 209, y: 345, nom: 'Tunnel de lave', txt: 'Quand le dessus d\'une coulée durcit en croûte, la lave continue de couler en dessous. Une fois la lave partie, il reste un tunnel vide.' },
    { id: 'fontaine', x: 599, y: 345, nom: 'Fontaine de lave', txt: 'Du magma riche en gaz qui jaillit en l\'air au niveau de la fissure. Les gouttes qui retombent s\'accumulent et forment un cône.' }
  ];

  /* 5. INSTRUMENTS */
  var instr = cadre(
    nuage(110, 70) + nuage(690, 90, .8) +
    '<rect y="372" width="800" height="88" fill="url(#mer)"/>' +
    '<path d="M0 372 Q140 350 230 290 L300 190 L360 150 L400 120 L440 150 L520 200 L600 280 Q700 350 800 372 L800 460 L0 460 Z" fill="url(#roche)" filter="url(#ombre)"/>' +
    '<path d="M0 372 Q140 350 230 290 L300 190 L360 150 L400 120 L440 150 L520 200 L600 280 Q700 350 800 372" fill="none" stroke="#3fa34d" stroke-width="7" opacity=".85"/>' +
    '<ellipse cx="400" cy="320" rx="70" ry="34" fill="url(#magma)"/>' +
    /* sismomètre */
    '<g transform="translate(300 270)"><path d="M0 0 l8 -14 l8 14 z" fill="#ffc53d"/><path d="M-12 8 l6 -8 l6 8 l6 -8 l6 8 l6 -8" stroke="#ffc53d" stroke-width="3" fill="none" transform="translate(6 6)"/></g>' +
    /* GNSS */
    '<g transform="translate(460 176)"><circle r="9" fill="#2f8cf0" stroke="#fff" stroke-width="3"/><path d="M0 -9 V-24 M-8 -24 h16" stroke="#fff" stroke-width="3"/></g>' +
    /* inclinomètre */
    '<g transform="translate(340 168)"><rect x="-9" y="-9" width="18" height="18" rx="4" fill="#2f9e44" stroke="#fff" stroke-width="3" transform="rotate(14)"/></g>' +
    /* gaz */
    '<g transform="translate(404 112)"><path d="M0 0 C-20 -22 22 -34 0 -60 C-14 -76 18 -88 4 -104" stroke="#e9f5ff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".8"><animate attributeName="stroke-dashoffset" values="0;-30" dur="3s" repeatCount="indefinite"/></path></g>' +
    /* caméra */
    '<g transform="translate(560 244)"><rect x="-12" y="-9" width="24" height="18" rx="4" fill="#ef6a4f" stroke="#fff" stroke-width="3"/><circle r="5" fill="#fff"/></g>' +
    /* satellite */
    '<g transform="translate(660 54)"><rect x="-12" y="-7" width="24" height="14" rx="3" fill="#d6dde8" stroke="#fff" stroke-width="2"/><rect x="-34" y="-5" width="18" height="10" fill="#2f8cf0"/><rect x="16" y="-5" width="18" height="10" fill="#2f8cf0"/></g>' +
    '<path d="M660 70 L420 250" stroke="#fff" stroke-width="2" stroke-dasharray="6 6" opacity=".7"/>' +
    txt(400, 438, 'Les instruments de l\'Observatoire du volcan · touche un point', { t: 14, c: '#e9f5ff' }), 'ciel');
  var instrPts = [
    { id: 'sismo', x: 310, y: 274, nom: 'Sismomètre', txt: 'Il mesure les petits tremblements de terre. Avant une éruption, le magma casse la roche et les séismes se multiplient : c\'est un des meilleurs signes.' },
    { id: 'gnss', x: 460, y: 176, nom: 'Antenne GNSS', txt: 'Une antenne comme celle du GPS, mais très précise. Elle mesure de quelques millimètres le gonflement du volcan.' },
    { id: 'incli', x: 340, y: 168, nom: 'Inclinomètre', txt: 'Il mesure de très petits changements de pente du terrain. Le volcan gonfle comme un ballon, et la pente change un tout petit peu.' },
    { id: 'gaz', x: 404, y: 70, nom: 'Mesure des gaz', txt: 'Des capteurs mesurent le dioxyde de soufre et le dioxyde de carbone. Quand le magma monte, les gaz augmentent, avant même la lave.' },
    { id: 'cam', x: 560, y: 244, nom: 'Caméra', txt: 'Elle permet de voir le sommet et les fissures à distance, de jour comme de nuit.' },
    { id: 'sat', x: 660, y: 54, nom: 'Satellite', txt: 'Vu de l\'espace, il mesure les déformations du sol sur toute la zone, et les gaz émis. Il complète les instruments au sol.' }
  ];

  /* 6. CARTE DE L'ENCLOS */
  var carte = cadre(
    '<rect width="800" height="460" fill="#cfe9ff"/>' +
    '<path d="M0 0 H800 V460 H0 Z" fill="url(#mer)" opacity=".92"/>' +
    '<path d="M120 460 L150 360 L190 280 L250 200 L330 150 L430 140 L530 160 L610 220 L680 300 L720 380 L740 460 Z" fill="#6aa66a" filter="url(#ombre)"/>' +
    '<path d="M250 200 L292 224 L330 190 L382 176 L430 186 L470 170 L520 190 L560 240 L600 300 L640 360 L690 460 L420 460 L440 420 L380 380 L330 330 L290 280 Z" fill="#8a7566"/>' +
    '<path d="M292 224 L330 190 L382 176 L430 186 L470 170 L520 190 L560 240 L600 300 L640 360" fill="none" stroke="#3a2f29" stroke-width="5" stroke-dasharray="3 6"/>' +
    '<path d="M600 300 L640 360 L690 460 L560 460 L560 400 L580 340 Z" fill="#2e2622" opacity=".9"/>' +
    /* RN2 */
    '<path d="M660 330 C640 390 664 430 690 460" stroke="#fff" stroke-width="6" fill="none"/><path d="M660 330 C640 390 664 430 690 460" stroke="#16315f" stroke-width="2.5" fill="none" stroke-dasharray="8 6"/>' +
    /* sommet */
    '<circle cx="412" cy="226" r="26" fill="#2e2622" stroke="#ffc53d" stroke-width="3"/><circle cx="412" cy="226" r="10" fill="#ff7a1f"/>' +
    '<circle cx="370" cy="240" r="12" fill="#2e2622"/>' +
    '<path d="M426 244 Q520 300 566 390" fill="none" stroke="#ff6a1c" stroke-width="8" stroke-linecap="round" stroke-dasharray="14 8"><animate attributeName="stroke-dashoffset" values="44;0" dur="2.4s" repeatCount="indefinite"/></path>' +
    /* pas de Bellecombe */
    '<g transform="translate(300 160)"><rect x="-10" y="-10" width="20" height="20" rx="5" fill="#ffc53d" stroke="#16315f" stroke-width="2.5"/></g>' +
    /* maisons */
    '<g fill="#e0703a" stroke="#fff" stroke-width="2"><path d="M690 388 l9 -9 l9 9 v10 h-18 z"/><path d="M714 406 l9 -9 l9 9 v10 h-18 z"/></g>' +
    txt(130, 120, 'Océan Indien', { t: 18, c: '#cfeaff' }) +
    txt(764, 448, 'Sainte-Rose', { t: 13, a: 'end', s: 1 }) +
    txt(400, 440, 'Carte simplifiée, hors échelle', { t: 12, c: '#e9f5ff', w: 600 }), 'ciel');
  var cartePts = [
    { id: 'sommet', x: 412, y: 226, nom: 'Sommet', txt: 'Les deux cratères, Bory et Dolomieu, sont au sommet, à 2 632 mètres. Les éruptions de sommet restent dans la zone du cratère.' },
    { id: 'enclos', x: 300, y: 304, nom: 'Enclos Fouqué', txt: 'La grande dépression fermée par des remparts, côté nord et ouest. Elle est interdite au public quand une éruption est possible.' },
    { id: 'bellecombe', x: 300, y: 160, nom: 'Pas de Bellecombe', txt: 'Le point d\'accès des randonneurs vers le volcan. Il est fermé dès que le niveau d\'alerte l\'exige.' },
    { id: 'brule', x: 598, y: 368, nom: 'Grand Brûlé', txt: 'Le versant est de l\'Enclos, très marqué par les coulées. En avril 2007, la lave est arrivée à la mer par ici.' },
    { id: 'rn2', x: 646, y: 390, nom: 'Route nationale 2', txt: 'La route qui longe la côte est. Elle est coupée quand la lave la traverse. En 2007, la lave l\'a recouverte.' },
    { id: 'rose', x: 704, y: 400, nom: 'Hors enclos', txt: 'En 1977, la lave est sortie de l\'Enclos et a atteint les maisons de Piton Sainte-Rose. Les éruptions hors enclos sont rares, mais ce sont les plus dangereuses pour les habitants.' }
  ];

  /* 7. ECHELLE D'ALERTE */
  function marche(x, y, h, col, titre, sous) { return '<g><rect x="' + x + '" y="' + y + '" width="100" height="' + h + '" rx="12" fill="' + col + '" filter="url(#ombre)"/>' + txt(x + 50, y + 26, titre, { t: 15, c: '#16315f' }) + txt(x + 50, y + 46, sous, { t: 11, c: '#16315f', w: 600 }) + '</g>'; }
  var alerte = cadre(
    marche(24, 250, 150, '#f6e27a', 'Vigilance', 'activité') +
    marche(136, 210, 190, '#f6a645', 'Alerte 1', 'éruption proche') +
    marche(248, 170, 230, '#ef6a4f', 'Alerte 2.1', 'dans l\'enclos') +
    marche(360, 130, 270, '#d93c3c', 'Alerte 2.2', 'menace') +
    marche(472, 90, 310, '#9b2c6a', 'Alerte 2.3', 'hors enclos') +
    marche(584, 250, 150, '#8ec5f0', 'Sauvegarde', 'fin d\'éruption') +
    '<path d="M60 230 L520 60" stroke="#fff" stroke-width="4" stroke-dasharray="8 8" fill="none" opacity=".8"/>' +
    txt(400, 440, 'Le préfet décide du niveau, l\'Observatoire donne ses analyses', { t: 14, c: '#e9f5ff' }), 'ciel2');
  var alertePts = [
    { id: 'V', x: 74, y: 300, nom: 'Vigilance', txt: 'Le volcan est actif et une éruption reste possible à moyen terme. L\'accès à l\'Enclos est encore possible, avec prudence.' },
    { id: 'A1', x: 186, y: 300, nom: 'Alerte 1', txt: 'Une éruption est probable ou proche. L\'Enclos est fermé au public.' },
    { id: 'A21', x: 298, y: 300, nom: 'Alerte 2.1', txt: 'L\'éruption est en cours dans l\'Enclos, sans menace pour les habitants.' },
    { id: 'A22', x: 410, y: 300, nom: 'Alerte 2.2', txt: 'L\'éruption est en cours et la lave menace une zone. Des mesures de protection peuvent être prises.' },
    { id: 'A23', x: 522, y: 300, nom: 'Alerte 2.3', txt: 'L\'éruption sort de l\'Enclos et menace des habitants ou des routes : protection de la population.' },
    { id: 'S', x: 634, y: 300, nom: 'Sauvegarde', txt: 'L\'éruption est terminée, mais il reste des précautions. Le retour à la vigilance est décidé ensuite.' }
  ];

  /* 8. RISQUES SECONDAIRES */
  var risques = cadre(
    '<rect y="330" width="800" height="130" fill="url(#roche)"/>' +
    '<rect x="520" y="330" width="280" height="130" fill="url(#mer)"/>' +
    '<path d="M180 330 L290 130 L380 190 L520 330 Z" fill="#6b5a4e"/><path d="M180 330 L290 130 L380 190" fill="none" stroke="#3fa34d" stroke-width="6"/><path d="M0 330 H520" stroke="#3fa34d" stroke-width="6"/>' +
    /* lave qui entre dans la mer */
    '<path d="M300 150 C350 220 440 290 520 336 L560 342 L520 360 Z" fill="url(#lave)"/>' +
    '<g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".8"><path d="M540 316 C520 280 566 262 548 220 C534 190 570 170 556 130"><animate attributeName="stroke-dashoffset" values="0;-40" dur="3s" repeatCount="indefinite"/></path><path d="M580 320 C560 290 604 270 590 232 C580 206 606 186 596 156"/></g>' +
    '<g transform="translate(120 290)"><path d="M0 0 l22 -22 l22 22 v32 h-44 z" fill="#e0703a" stroke="#fff" stroke-width="3"/><rect x="-6" y="14" width="12" height="18" fill="#fff"/></g>' +
    '<g stroke="#ffc53d" stroke-width="3" opacity=".9"><path d="M110 120 l-8 26"/><path d="M130 100 l-8 26"/><path d="M150 124 l-8 26"/><path d="M170 106 l-8 26"/></g>' +
    '<g transform="translate(680 250)"><path d="M0 0 C-10 -14 10 -22 0 -38" stroke="#e9f5ff" stroke-width="7" fill="none" opacity=".85"/><path d="M26 6 C16 -8 36 -16 26 -32" stroke="#e9f5ff" stroke-width="7" fill="none" opacity=".85"/></g>' +
    txt(400, 438, 'Les dangers autour de l\'éruption · touche un point', { t: 14, c: '#e9f5ff' }), 'ciel');
  var risquesPts = [
    { id: 'so2', x: 140, y: 118, nom: 'Gaz irritants', txt: 'Le dioxyde de soufre irrite les yeux et la gorge. Il peut former de la pluie acide. Il faut rester loin du panache et se protéger si le vent l\'amène.' },
    { id: 'laze', x: 556, y: 180, nom: 'Laze', txt: 'Quand la lave touche l\'eau de mer, elle produit un nuage de vapeur acide et de fines particules. Il ne faut pas s\'approcher du point d\'entrée en mer.' },
    { id: 'coulee2', x: 420, y: 250, nom: 'Coulée', txt: 'Une coulée avance lentement mais détruit tout sur son passage. On peut s\'éloigner, mais on ne peut pas l\'arrêter.' },
    { id: 'maison', x: 142, y: 304, nom: 'Habitations', txt: 'Les habitants proches du volcan connaissent les consignes. En 1977, la lave a atteint les maisons de Piton Sainte-Rose, et l\'église a été épargnée.' },
    { id: 'mer', x: 690, y: 330, nom: 'Mer en alerte', txt: 'Près de l\'entrée en mer de la lave, l\'eau devient dangereuse. La zone est interdite à la navigation et à la baignade.' }
  ];

  var liste = [
    { id: 'coupe', titre: 'Dans le volcan', legende: 'Coupe du Piton de la Fournaise', svg: coupe, pts: coupePts },
    { id: 'chaud', titre: 'Un volcan de point chaud', legende: 'Comment l\'île est née', svg: chaud, pts: chaudPts },
    { id: 'cycle', titre: 'Le cycle d\'une éruption', legende: 'De la recharge à l\'éruption', svg: cycle, pts: cyclePts },
    { id: 'laves', titre: 'Laves et produits', legende: 'Ce que le volcan fabrique', svg: laves, pts: lavesPts },
    { id: 'instr', titre: 'Les yeux du volcan', legende: 'Instruments de surveillance', svg: instr, pts: instrPts },
    { id: 'carte', titre: 'La carte de l\'Enclos', legende: 'Zones et routes', svg: carte, pts: cartePts },
    { id: 'alerte', titre: 'Les niveaux d\'alerte', legende: 'De la vigilance à la sauvegarde', svg: alerte, pts: alertePts },
    { id: 'risques', titre: 'Les autres dangers', legende: 'Gaz, laze, coulées', svg: risques, pts: risquesPts }
  ];
  g.VA_SCHEMAS = { W: W, H: H, liste: liste, parId: function (id) { for (var i = 0; i < liste.length; i++) if (liste[i].id === id) return liste[i]; return null; } };
})(typeof window !== 'undefined' ? window : globalThis);
