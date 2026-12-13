/*!
 * KwFX Faune  v1.0 « Envahisseurs » : animaux envahissants à dessiner, à placer et à régler, prêts à brancher dans n'importe quel jeu Kwélafé
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX, né du jeu « Reconquête péi » (6 décembre 2026). Aucune dépendance : dessins canvas des 6 animaux, fiches sourcées,
 * règles d'apparition et de dégâts réglées par simulation, correspondance sons ElevenLabs et effets KwFX. Le jeu garde son état ; il appelle ce module.
 * Règle Kwélafé : aucun achat caché, aucun minuteur qui culpabilise ; les dessins sont simples et fidèles (silhouette, signes distinctifs), pas des photos.
 *
 *   KwFX_FAUNE.ESPECES                               // rat, achatine, fourmi folle, martin triste, bulbul, chat haret (nom, latin, fait, lutte, dessin)
 *   KwFX_FAUNE.dessiner(id, g, x, y, taille, t, dir) // dessine l'espèce sur un contexte canvas 2D
 *   KwFX_FAUNE.plafond(tempsJeu)                     // nombre maximal d'animaux en même temps : 3 puis +1 toutes les 5 min, au plus 10
 *   KwFX_FAUNE.delaiApparition(tranquille, r)        // secondes avant la prochaine apparition (28 à 46 s, 42 à 60 s en mode tranquille)
 *   KwFX_FAUNE.ancre(especeId, cellulesPlantees, r)  // index d'une plante près de laquelle apparaître (rats, achatines : 7 fois sur 10), ou -1
 *   KwFX_FAUNE.chanceDegat(especeId, tranquille)     // probabilité de manger un jeune plant à chaque action
 *   KwFX_FAUNE.pauseAction(especeId, tranquille, r)  // secondes avant la prochaine action
 *   KwFX_FAUNE.SONS, KwFX_FAUNE.EFFETS               // quel son ElevenLabs et quel effet KwFX pour chaque moment du jeu
 *   KwFX_FAUNE.savoir                                // tout ce que KwFX sait de ces animaux (aussi dans KwFX.iakwfx.savoirs)
 */
(function (global) {
  'use strict';

  function ell(g,x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,7);g.fill()}

  /* ---- Dessins (canvas 2D, signature (g, x, y, taille, temps, direction)) ---- */
function dRat(g,x,y,sz,t,dir){g.save();g.translate(x,y);g.scale(dir<0?-1:1,1);var w=Math.sin(t*10)*sz*.06;
 ell(g,0,sz*.38,sz*.78,sz*.15,'rgba(0,0,0,.22)');
 g.strokeStyle='#b8a198';g.lineWidth=Math.max(1,sz*.07);g.lineCap='round';g.beginPath();g.moveTo(-sz*.6,0);g.bezierCurveTo(-sz*.95,-sz*.1,-sz*1.15,sz*.3+w,-sz*1.55,sz*.14);g.stroke();
 g.strokeStyle='#2f2924';g.lineWidth=Math.max(1,sz*.09);g.beginPath();g.moveTo(-sz*.3,sz*.18);g.lineTo(-sz*.34+w,sz*.38);g.moveTo(sz*.3,sz*.18);g.lineTo(sz*.34-w,sz*.38);g.stroke();
 ell(g,0,0,sz*.66,sz*.3,'#4a413a');ell(g,sz*.05,sz*.1,sz*.5,sz*.15,'#6c5f54');
 g.fillStyle='#4a413a';g.beginPath();g.moveTo(sz*.42,-sz*.24);g.quadraticCurveTo(sz*.86,-sz*.14,sz*1.0,sz*.06);g.quadraticCurveTo(sz*.8,sz*.24,sz*.4,sz*.2);g.closePath();g.fill();
 ell(g,sz*.5,-sz*.3,sz*.13,sz*.16,'#4a413a');ell(g,sz*.5,-sz*.3,sz*.08,sz*.11,'#d9a9a0');
 ell(g,sz*.72,-sz*.07,sz*.045,sz*.05,'#0b0b0b');ell(g,sz*.99,sz*.05,sz*.05,sz*.045,'#e58a8a');
 g.strokeStyle='rgba(230,230,230,.7)';g.lineWidth=Math.max(.6,sz*.02);g.beginPath();g.moveTo(sz*.88,sz*.05);g.lineTo(sz*1.2,-sz*.04);g.moveTo(sz*.88,sz*.08);g.lineTo(sz*1.2,sz*.14);g.stroke();g.restore()}
function dChat(g,x,y,sz,t,dir){g.save();g.translate(x,y);g.scale(dir<0?-1:1,1);var w=Math.sin(t*3)*sz*.08;
 ell(g,0,sz*.5,sz*.85,sz*.16,'rgba(0,0,0,.22)');
 g.strokeStyle='#6f665a';g.lineWidth=Math.max(2,sz*.15);g.lineCap='round';g.beginPath();g.moveTo(-sz*.55,-sz*.05);g.bezierCurveTo(-sz*1.0,-sz*.05,-sz*1.0+w,-sz*.55,-sz*.8,-sz*.85);g.stroke();
 g.strokeStyle='#5b5349';g.lineWidth=Math.max(1.5,sz*.13);g.beginPath();g.moveTo(-sz*.38,sz*.2);g.lineTo(-sz*.4,sz*.5);g.moveTo(-sz*.18,sz*.2);g.lineTo(-sz*.16,sz*.5);g.moveTo(sz*.3,sz*.2);g.lineTo(sz*.32,sz*.5);g.moveTo(sz*.5,sz*.15);g.lineTo(sz*.55,sz*.5);g.stroke();
 ell(g,0,0,sz*.66,sz*.32,'#8d8374');
 g.strokeStyle='rgba(60,52,44,.7)';g.lineWidth=Math.max(1,sz*.07);for(var i=-2;i<=2;i++){g.beginPath();g.moveTo(i*sz*.2,-sz*.3);g.lineTo(i*sz*.2+sz*.04,-sz*.05);g.stroke()}
 ell(g,sz*.1,sz*.17,sz*.35,sz*.12,'#e6dccb');
 ell(g,sz*.66,-sz*.2,sz*.26,sz*.23,'#8d8374');
 g.fillStyle='#8d8374';g.beginPath();g.moveTo(sz*.5,-sz*.36);g.lineTo(sz*.52,-sz*.7);g.lineTo(sz*.68,-sz*.4);g.fill();g.beginPath();g.moveTo(sz*.7,-sz*.4);g.lineTo(sz*.84,-sz*.68);g.lineTo(sz*.88,-sz*.3);g.fill();
 ell(g,sz*.6,-sz*.22,sz*.055,sz*.05,'#d2d94a');ell(g,sz*.78,-sz*.22,sz*.055,sz*.05,'#d2d94a');ell(g,sz*.6,-sz*.22,sz*.015,sz*.045,'#111');ell(g,sz*.78,-sz*.22,sz*.015,sz*.045,'#111');
 ell(g,sz*.88,-sz*.12,sz*.14,sz*.1,'#e6dccb');ell(g,sz*.95,-sz*.15,sz*.04,sz*.03,'#e58a8a');g.restore()}
function dMartin(g,x,y,sz,t,dir){g.save();g.translate(x,y);g.scale(dir<0?-1:1,1);var f=Math.sin(t*8)*sz*.06;
 ell(g,0,sz*.5,sz*.65,sz*.13,'rgba(0,0,0,.2)');
 g.strokeStyle='#f0b800';g.lineWidth=Math.max(1.2,sz*.07);g.lineCap='round';g.beginPath();g.moveTo(-sz*.05,sz*.2);g.lineTo(-sz*.05+f,sz*.5);g.moveTo(sz*.15,sz*.2);g.lineTo(sz*.15-f,sz*.5);g.stroke();
 g.fillStyle='#3a2a20';g.beginPath();g.moveTo(-sz*.38,-sz*.05);g.lineTo(-sz*.82,sz*.12);g.lineTo(-sz*.4,sz*.2);g.fill();ell(g,-sz*.74,sz*.12,sz*.07,sz*.04,'#fff');
 ell(g,0,0,sz*.5,sz*.28,'#7b5238');ell(g,-sz*.06,-sz*.03,sz*.34,sz*.18,'#5d3d29');ell(g,sz*.14,-sz*.02,sz*.1,sz*.045,'#fff');ell(g,-sz*.3,sz*.2,sz*.12,sz*.05,'#fff');
 ell(g,sz*.38,-sz*.1,sz*.2,sz*.2,'#17120f');ell(g,sz*.5,-sz*.24,sz*.17,sz*.17,'#17120f');
 ell(g,sz*.48,-sz*.24,sz*.075,sz*.05,'#f6c700');ell(g,sz*.53,-sz*.25,sz*.025,sz*.025,'#111');
 g.fillStyle='#f6c700';g.beginPath();g.moveTo(sz*.61,-sz*.3);g.lineTo(sz*.9,-sz*.2);g.lineTo(sz*.61,-sz*.16);g.fill();g.restore()}
function dBulbul(g,x,y,sz,t,dir){g.save();g.translate(x,y);g.scale(dir<0?-1:1,1);var f=Math.sin(t*8)*sz*.06;
 ell(g,0,sz*.5,sz*.65,sz*.13,'rgba(0,0,0,.2)');
 g.strokeStyle='#2c2723';g.lineWidth=Math.max(1.2,sz*.06);g.lineCap='round';g.beginPath();g.moveTo(-sz*.02,sz*.2);g.lineTo(-sz*.02+f,sz*.5);g.moveTo(sz*.16,sz*.2);g.lineTo(sz*.16-f,sz*.5);g.stroke();
 g.fillStyle='#5c4b3d';g.beginPath();g.moveTo(-sz*.36,-sz*.04);g.lineTo(-sz*.95,sz*.16);g.lineTo(-sz*.38,sz*.18);g.fill();ell(g,-sz*.92,sz*.16,sz*.06,sz*.04,'#f2eee4');
 ell(g,0,0,sz*.46,sz*.25,'#6d5a48');ell(g,sz*.06,sz*.1,sz*.34,sz*.14,'#f4f1ea');ell(g,-sz*.36,sz*.17,sz*.1,sz*.06,'#d1202b');
 ell(g,sz*.34,-sz*.18,sz*.17,sz*.17,'#f4f1ea');
 g.fillStyle='#1a1512';g.beginPath();g.arc(sz*.34,-sz*.2,sz*.17,Math.PI*1.05,Math.PI*1.95);g.closePath();g.fill();
 g.beginPath();g.moveTo(sz*.2,-sz*.3);g.quadraticCurveTo(sz*.15,-sz*.62,sz*.32,-sz*.62);g.lineTo(sz*.4,-sz*.34);g.fill();
 ell(g,sz*.31,-sz*.14,sz*.045,sz*.045,'#d1202b');
 g.strokeStyle='#1a1512';g.lineWidth=Math.max(1,sz*.05);g.beginPath();g.moveTo(sz*.4,-sz*.1);g.lineTo(sz*.32,sz*.0);g.stroke();
 ell(g,sz*.4,-sz*.22,sz*.025,sz*.025,'#000');
 g.fillStyle='#1a1512';g.beginPath();g.moveTo(sz*.5,-sz*.22);g.lineTo(sz*.64,-sz*.17);g.lineTo(sz*.5,-sz*.13);g.fill();g.restore()}
function dAchatine(g,x,y,sz,t,dir){g.save();g.translate(x,y);g.scale(dir<0?-1:1,1);var w=Math.sin(t*2)*sz*.03;
 ell(g,0,sz*.3,sz*.8,sz*.12,'rgba(0,0,0,.2)');
 g.strokeStyle='rgba(235,240,245,.35)';g.lineWidth=sz*.06;g.lineCap='round';g.beginPath();g.moveTo(-sz*.8,sz*.28);g.lineTo(-sz*.3,sz*.28);g.stroke();
 g.fillStyle='#cdb08a';g.beginPath();g.moveTo(-sz*.7,sz*.3);g.quadraticCurveTo(-sz*.2,sz*.05,sz*.45,sz*.12);g.quadraticCurveTo(sz*.75,sz*.14,sz*.8,sz*.28);g.lineTo(-sz*.7,sz*.3);g.fill();
 g.fillStyle='#a98a62';g.beginPath();g.moveTo(sz*.45,sz*.12);g.quadraticCurveTo(sz*.7,-sz*.02,sz*.82,sz*.12);g.quadraticCurveTo(sz*.86,sz*.22,sz*.8,sz*.28);g.lineTo(sz*.4,sz*.28);g.fill();
 g.strokeStyle='#8f7550';g.lineWidth=Math.max(1,sz*.05);g.beginPath();g.moveTo(sz*.72,sz*.06);g.lineTo(sz*.8+w,-sz*.2);g.moveTo(sz*.78,sz*.1);g.lineTo(sz*.98+w,-sz*.14);g.stroke();ell(g,sz*.8+w,-sz*.22,sz*.04,sz*.04,'#222');ell(g,sz*.98+w,-sz*.16,sz*.04,sz*.04,'#222');
 g.save();g.beginPath();g.moveTo(-sz*.55,sz*.2);g.bezierCurveTo(-sz*.6,-sz*.5,-sz*.1,-sz*.85,sz*.05,-sz*.72);g.bezierCurveTo(sz*.45,-sz*.45,sz*.5,sz*.0,sz*.35,sz*.18);g.closePath();g.clip();
 g.fillStyle='#bd8c4b';g.fillRect(-sz*.7,-sz*.9,sz*1.4,sz*1.2);g.strokeStyle='#6a4423';g.lineWidth=Math.max(1.4,sz*.1);
 for(var i=0;i<4;i++){g.beginPath();g.moveTo(-sz*.55+i*sz*.22,sz*.25);g.quadraticCurveTo(-sz*.45+i*sz*.22,-sz*.25,-sz*.05+i*sz*.2,-sz*.8);g.stroke()}
 g.strokeStyle='rgba(255,236,190,.45)';g.lineWidth=Math.max(1,sz*.06);g.beginPath();g.arc(-sz*.05,-sz*.15,sz*.3,3.6,4.6);g.stroke();g.restore();
 g.strokeStyle='#5f3d1e';g.lineWidth=Math.max(1,sz*.04);g.beginPath();g.moveTo(-sz*.55,sz*.2);g.bezierCurveTo(-sz*.6,-sz*.5,-sz*.1,-sz*.85,sz*.05,-sz*.72);g.bezierCurveTo(sz*.45,-sz*.45,sz*.5,sz*.0,sz*.35,sz*.18);g.stroke();g.restore()}
function dFourmi(g,x,y,sz,t,dir){g.save();g.translate(x,y);g.scale(dir<0?-1:1,1);
 [[0,0],[-sz*.55,sz*.28],[sz*.35,sz*.38]].forEach(function(o,n){var q=sz*(n?.62:.85),w=Math.sin(t*16+n*2)*q*.12;g.save();g.translate(o[0],o[1]);
  g.strokeStyle='#8a6a1c';g.lineWidth=Math.max(.8,q*.05);g.lineCap='round';
  for(var l=0;l<3;l++){var bx=(l-1)*q*.2;g.beginPath();g.moveTo(bx,0);g.lineTo(bx-q*.15+w*(l%2?1:-1),-q*.42);g.moveTo(bx,0);g.lineTo(bx-q*.15-w*(l%2?1:-1),q*.42);g.stroke()}
  g.beginPath();g.moveTo(q*.42,-q*.04);g.quadraticCurveTo(q*.65,-q*.3,q*.8,-q*.2);g.moveTo(q*.42,q*.04);g.quadraticCurveTo(q*.65,q*.3,q*.8,q*.2);g.stroke();
  ell(g,-q*.42,0,q*.34,q*.2,'#b98e2a');ell(g,-q*.02,0,q*.18,q*.12,'#cfa63a');ell(g,q*.3,0,q*.15,q*.12,'#c79c33');g.restore()});
 g.restore()}

  /* ---- Fiches (faits sourcés : DEAL Réunion, Parc national, OFB, Cirad, J.-Y. Meyer, F. Blard, L. Colindre 2024) ---- */
  var ESPECES=[
   {id:'rat',nom:'Rat noir',latin:'Rattus rattus',z:[3,4,5,6,7,8],v:1.4,hp:1,t:150,act:4.5,pm:.42,g:1,sc:1,dr:dRat,col:'#4a413a',
    fait:'Venu d’Inde sur les bateaux des premiers hommes, il mange graines, jeunes plants et œufs, menace des oiseaux comme le Tuit-tuit et transmet la leptospirose.',
    lutte:'Quand la nourriture est abondante, les rats sont nombreux : ne laisse rien à leur portée.'},
   {id:'achat',nom:'Achatine',latin:'Lissachatina fulica',z:[3,4,5],v:.2,hp:1,t:200,act:7,pm:.36,g:1,sc:1,dr:dAchatine,col:'#bd8c4b',
    fait:'Cet escargot géant d’Afrique, introduit par l’homme, dévore les jeunes plants, y compris des plantes rares de l’île (étude de Meyer et Picot, 2001).',
    lutte:'On les ramasse avec des gants, et travailler la terre détruit leurs œufs. Les observations se signalent sur especesinvasives.re.'},
   {id:'fourmi',nom:'Fourmi folle jaune',latin:'Anoplolepis gracilipes',z:[3,4,5],lit:1,v:1.8,hp:1,t:320,act:0,g:1,sc:.62,dr:dFourmi,col:'#c79c33',
    fait:'Considérée comme l’une des pires fourmis envahissantes du monde, elle était déjà très abondante à La Réunion en 1895. Des chercheurs se demandent si elle menace le gecko vert de Manapany.',
    lutte:'Les spécialistes recensent les fourmis introduites : signale tes observations sur especesinvasives.re.'},
   {id:'martin',nom:'Martin triste',latin:'Acridotheres tristis',z:[2,3,4],v:1.3,hp:1,t:420,act:16,seme:1,g:2,sc:1,dr:dMartin,col:'#7b5238',
    fait:'Oiseau introduit pour lutter contre des insectes, il est abondant et classé envahissant : il concurrence les oiseaux de l’île et peut disperser des graines de plantes invasives.',
    lutte:'La loi interdit d’introduire ou de relâcher des animaux exotiques dans la nature à La Réunion.'},
   {id:'bulbul',nom:'Bulbul orphée',latin:'Pycnonotus jocosus',z:[3,4,5],v:1.3,hp:1,t:540,act:15,seme:1,g:2,sc:1,dr:dBulbul,col:'#6d5a48',
    fait:'Introduit dans les années 1970, c’est le seul oiseau exotique connu pour entrer dans les forêts naturelles. Il mange les fruits de plantes envahissantes (vigne marronne, galabert, faux poivrier) et sème leurs graines.',
    lutte:'Le piégeage limite ses effectifs, et le choix des cultures réduit les dégâts (travaux du Cirad).'},
   {id:'chat',nom:'Chat haret',latin:'Felis catus',z:[6,7,8],v:1.0,hp:2,t:650,act:0,g:3,sc:1.15,dr:dChat,col:'#8d8374',
    fait:'Un chat redevenu sauvage est un chat haret. En 350 ans, les chats ont contribué à la disparition d’une vingtaine d’espèces d’oiseaux de l’île. Près des colonies de pétrels de Barau, ils en font 60 % de leur menu.',
    lutte:'Le Parc national régule les chats harets près des colonies de pétrels. Toi, stérilise ton chat et ne l’abandonne jamais.'}
  ];
  // Le chat haret n'apparaît qu'après 650 s, ou dès qu'un oiseau rare (tuit-tuit, pétrel de Barau) est en jeu : la condition reste dans le jeu.
  var PAR_ID = {};
  ESPECES.forEach(function (d) { PAR_ID[d.id] = d; });

  /* ---- Réglages issus de la simulation du 6 déc. 2026 (potager de 39 plants, 20 min, pire cas : plants toujours jeunes) ---- */
  var REGLAGES = {
    apparition: { base: 28, hasard: 18, tranquilleBase: 42 },
    plafondMax: 10, plafondDebut: 3, plafondPas: 300,
    chancePresJardin: 0.7, rayonJardin: 6,
    tranquilleDegats: 0.5, tranquillePause: 1.5
  };
  function plafond(t) { return Math.min(REGLAGES.plafondMax, REGLAGES.plafondDebut + Math.floor(t / REGLAGES.plafondPas)); }
  function delaiApparition(tranquille, r) { return (tranquille ? REGLAGES.apparition.tranquilleBase : REGLAGES.apparition.base) + (r === undefined ? Math.random() : r) * REGLAGES.apparition.hasard; }
  function ancre(id, plantees, r) {
    var d = PAR_ID[id]; if (!d || !d.pm || !plantees || !plantees.length) return -1;
    if ((r === undefined ? Math.random() : r) >= REGLAGES.chancePresJardin) return -1;
    return plantees[Math.floor(Math.random() * plantees.length)];
  }
  function chanceDegat(id, tranquille) { var d = PAR_ID[id]; return d && d.pm ? d.pm * (tranquille ? REGLAGES.tranquilleDegats : 1) : 0; }
  function pauseAction(id, tranquille, r) { var d = PAR_ID[id]; if (!d || !d.act) return 0; return d.act * (0.8 + (r === undefined ? Math.random() : r) * 0.5) * (tranquille ? REGLAGES.tranquillePause : 1); }
  function dessiner(id, g, x, y, taille, t, dir) { var d = PAR_ID[id]; if (d) d.dr(g, x, y, taille, t || 0, dir || 1); }

  /* ---- Sons ElevenLabs (bruitages sans voix) et effets KwFX par moment ---- */
  var SONS = {
    feu: { fichier: 'reconquete/feu.mp3', duree: 9, moment: 'un feu démarre (répété toutes les 8,5 s)' },
    jet: { fichier: 'reconquete/jet.mp3', duree: 3.5, moment: 'les pompiers éteignent le feu' },
    plante: { fichier: 'reconquete/plante.mp3', duree: 3, moment: 'plantation, pépinière, tuteur' },
    cyclone: { fichier: 'reconquete/cyclone.mp3', duree: 12, moment: 'alerte puis frappe du cyclone' },
    jalon: { fichier: 'reconquete/jalon.mp3', duree: 3, moment: 'corridor, palier de forêt, gardien de l\'île' },
    sauvetage: { fichier: 'reconquete/sauvetage.mp3', duree: 4, moment: 'une espèce rare est sauvée' },
    live: { fichier: 'reconquete/live.mp3', duree: 0.5, moment: 'geste du live, capture d\'un animal' },
    faux: { fichier: 'reconquete/faux.mp3', duree: 2, moment: 'mauvaise réponse, premier animal repéré' }
  };
  var EFFETS = {
    apparition: 'anneau', capture: 'etoiles+anneau', coupRate: 'etincelles', plantMange: 'feuilles', graineSemee: 'poussiere',
    jalonGardien: 'confettis', feu: 'braises+fumee', extinction: 'fumee+brume', cyclone: 'feuilles', sauvetage: 'plumes', palierForet: 'petales'
  };

  var SAVOIR = {
    sujet: 'faune envahissante', version: '1.0', date: '2026-12-06', moduleNom: 'kwelafe-fx-faune.js',
    resume: 'Six animaux introduits à La Réunion (rat noir, achatine, fourmi folle jaune, martin triste, bulbul orphée, chat haret) : dessins, fiches, apparition près des jardins, dégâts et semis réglés par simulation.',
    sources: [
      { titre: 'DEAL Réunion, arrêtés sur les espèces animales exotiques envahissantes', url: 'https://www.reunion.developpement-durable.gouv.fr/IMG/pdf/2018_am_eee_niv1_faune_reunion.pdf', apport: 'liste officielle des animaux interdits d\'introduction dans le milieu naturel' },
      { titre: 'F. Blard, Les fourmis envahissantes de l\'île de La Réunion (thèse, 2006)', url: 'https://dictionnaire-amoureux-des-fourmis.fr/Noms%20propres/B/Blard%20Fabrice/These_FBlard.pdf', apport: 'la fourmi folle jaune est arrivée avant 1895, date à laquelle elle était déjà très abondante' },
      { titre: 'L. Colindre, Osmia 12 (2024), Linepithema humile à La Réunion', url: 'https://www.osmia-journal-hymenoptera.com/uploads/1/3/2/6/132680733/colindre-2024_linepithema-humile-et-cyphomyrmex-minutus_reunion-france_osmia-12.pdf', apport: 'Anoplolepis gracilipes introduite avant 1895 (Forel 1895) : confirme Blard' },
      { titre: 'Souchet et al. 2024, Bull. Soc. Herp. Fr. 185', url: 'https://lashf.org/wp-content/uploads/2024/12/BSHF185_NOT3_Souchet-et-al.pdf', apport: 'la fourmi folle jaune est-elle une menace pour le gecko de Manapany ? (question posée, pas prouvée)' }
    ],
    types: ESPECES.map(function (d) { return { id: d.id, nom: d.nom, ou: d.z.join(','), altitude: d.lit ? 'littoral' : '-', regle: d.fait }; }),
    regles: [
      'Rats et achatines apparaissent près des jardins (7 fois sur 10) : la nourriture attire, comme dans la réalité. Au hasard sur l\'île, ils ne touchaient presque jamais les plants.',
      'Un animal attrapé au doigt (la main glisse dessus) rapporte des graines ; le chat haret demande deux coups. Attraper vite protège presque tout : 0 à 2 plants perdus en 20 min en attrapant un animal toutes les 30 s.',
      'Les oiseaux exotiques sèment des plantes envahissantes ; le bulbul ne suit les plantes voisines qu\'une fois sur deux, sinon la chaîne explose (130 semis en 25 min sans rien faire).',
      'Au plus 10 animaux en même temps, un de plus toutes les 5 min : lisible sur un téléphone.',
      'Mode tranquille : dégâts divisés par deux, actions espacées 1,5 fois plus.',
      'Dessin : silhouette fidèle et signes distinctifs (tête noire et bec jaune du martin, huppe et joue rouge du bulbul, rayures du chat), pas de photo.'
    ],
    pieges: [
      'Quand deux sources donnent deux dates (fourmi folle : fin XVIIe ou avant 1895), en chercher deux autres : seule « avant 1895 » est confirmée.',
      'Un animal qui n\'a aucun effet visible n\'apporte rien : chacun doit manger, semer ou menacer une espèce.',
      'Équilibre mesuré par simulation seulement : à confirmer en jouant sur iPhone et iPad.'
    ],
    reglages: REGLAGES, sons: SONS, effets: EFFETS
  };
  var API = { version: '1.0', ESPECES: ESPECES, REGLAGES: REGLAGES, SONS: SONS, EFFETS: EFFETS, dessiner: dessiner, plafond: plafond, delaiApparition: delaiApparition,
    ancre: ancre, chanceDegat: chanceDegat, pauseAction: pauseAction, savoir: SAVOIR };
  global.KwFX_FAUNE = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
