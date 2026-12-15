/*! KwFX Plantes 3D v1.0 « Fanjan » · Kwélafé Production · kwelafeproduction.com
 * Module du Directeur d'effets : des plantes de La Réunion fabriquées par le code, en 3D (three.js), sans fichier d'image ni de modèle.
 * À charger APRÈS kwelafe-fx.js. Rien n'est chargé si le jeu ne s'en sert pas.
 *
 *   const plantes = fx.plantes3d({ THREE, scene });
 *   plantes.especes();                                  // ['fanjan-male', 'fanjan-femelle', 'goyavier', 'benjoin', 'tamarin-des-hauts', 'tan-rouge', 'ambaville']
 *   plantes.fiche('fanjan-male');                       // nom, nom scientifique, fiabilité de la fiche, points sourcés, remarque
 *   const p = plantes.creer('fanjan-male', { taille: 3.5, n: 9, graine: 7, position: [0, 0, 0] });
 *   plantes.vent(0.4);                                  // 0 à 1, balancement de toutes les plantes
 *   plantes.maj(dt);                                    // dans la boucle de rendu (dt en secondes)
 *   p.regler({ taille: 5, n: 11 }) ; p.graine(42) ; p.liberer() ; plantes.liberer()
 *
 * taille : en mètres pour les fanjans (1 à 6, tronc seul), en facteur pour les arbres (0,6 à 1,4 ; 1 = taille de base du dessin).
 * stade  : 'adulte' ou 'jeune', pour le benjoin seulement (d'après les photos de référence).
 * n      : nombre de frondes (fanjans, 5 à 13) ou de branches (arbres, 4 à 14).
 *
 * Ce qui est sourcé et ce qui ne l'est pas (bibliothèque Botkw, 9 déc. 2026) :
 *   - Fanjan mâle : frondes à 2 niveaux (bipennées), base du tronc non élargie, tronc de 1 à 6 m (parfois 8 m), 4 à 7 cm de diamètre, brun foncé, cicatrices de feuilles. Fiche : 68/100.
 *   - Fanjan femelle : frondes à 3 niveaux (tripennées), base parfois élargie par des racines adventives. Pas de fiche dédiée, hauteur non sourcée.
 *   - Goyavier (76/100), benjoin (58/100), petit tamarin des Hauts (Sophora denudata, d'après photos) : tailles non sourcées.
 *   - Longueur des frondes, couleurs et nombre de folioles sont estimés. Mâle et femelle sont des noms populaires (base du tronc), pas un vrai sexe.
 * Les plantes de kwelafe-fx-flore3d.js (15 espèces) restent disponibles ; ce module apporte les deux fanjans distincts et un générateur au hasard.
 */
(function (global) {
  'use strict';
  var INFO={
    male:{nom:'Fanjan mâle',sci:'Alsophila borbonica',fiab:68,
      badge:'Structure sourcée, tailles de frondes estimées',
      pts:['Frondes à deux niveaux de division (bipennées).','Base du tronc non élargie.','Tronc de 1 à 6 m, parfois jusqu\'à 8 m, de 4 à 7 cm de diamètre, brun foncé, marqué par les cicatrices des anciennes feuilles.'],
      note:'« Mâle » est un nom populaire qui parle de la base du tronc, pas d\'un vrai sexe de la plante.'},
    female:{nom:'Fanjan femelle',sci:'Alsophila glaucifolia ou Alsophila celsa',fiab:null,
      badge:'Structure sourcée, hauteur et tailles estimées',
      pts:['Frondes à trois niveaux de division (tripennées).','Base du tronc parfois élargie par des racines adventives.','Aucune fiche dédiée pour l\'instant : la hauteur du tronc n\'est pas sourcée.'],
      note:'L\'espèce exacte reste à trancher : glaucifolia (aussi appelé « fanjan bleu » par Cordemoy, 1895) ou celsa selon les sources.'},
    goyavier:{nom:'Goyavier',sci:'Psidium cattleianum',fiab:76,
      badge:'Forme guidée par des photos, tailles non sourcées',
      pts:['Forme d\'après six photos de référence : petit arbre rond et dense, plusieurs fins troncs à l\'écorce lisse beige orangé qui pèle, feuilles ovales épaisses et brillantes en paires opposées, fruits ronds rouges, rouge sombre, jaunâtres ou verts avec une petite couronne.','Les sources ne s\'accordent pas sur l\'altitude maximale : 1 300 m ou plus de 1 500 m.'],
      note:'Les photos donnent l\'allure et les couleurs, pas les dimensions. Les fruits sont un peu agrandis pour rester visibles.'},
    benjoin:{nom:'Benjoin',sci:'Terminalia bentzoë',fiab:58,
      badge:'Forme guidée par des photos, tailles non sourcées',
      pts:['Forme d\'après quatre photos de référence. Adulte : longues branches grêles gris clair, feuilles vertes brillantes en rosettes au bout des rameaux. Jeune plant : tige droite brun rouge, longues feuilles étroites en spirale, vertes bordées de rouge.','Le nom « badamier » prête à confusion selon les sources.'],
      note:'Les photos donnent l\'allure et les couleurs, pas les dimensions. Les deux stades viennent des photos : la fiche ne décrit pas encore cette différence.'},
    tanrouge:{nom:'Tan rouge',sci:'Weinmannia tinctoria',fiab:0,
      badge:'Forme guidée par des photos, tailles non sourcées',
      pts:['Forme d\'après six photos de référence : gros tronc noueux et ramifié très bas, grandes branches tortueuses, feuilles composées vert sombre à folioles dentées, longues grappes pendantes (rouges ou crème en fleur, orange en fruit).','Sources web (fiche de collège, ac-reunion.fr) : arbre jusqu\'à 15 m, tronc jusqu\'à 1 m de diamètre, feuilles opposées composées de 2 à 9 paires de folioles plus une terminale, rachis ailé, fleurs rouges à blanches en épi, forêts humides de 500 à 1 700 m, endémique de La Réunion et de Maurice.','Une seule source web pour ces chiffres. Le jeu place le tan rouge entre 1 000 et 1 900 m : la bande d\'altitude est à vérifier.'],
      note:'Les photos donnent l\'allure et les couleurs, pas les dimensions. Les trois stades (feuillage, floraison, fruits) viennent des photos. Il n\'existe pas encore de fiche Botkw dédiée.'},
    ambaville:{nom:'Ambaville',sci:'Hubertia ambavilla',fiab:0,
      badge:'Forme guidée par des photos, tailles non sourcées',
      pts:['Forme d\'après cinq photos de référence : arbuste en dôme dense, nombreuses tiges ligneuses fines, feuilles étroites en touffes au bout des rameaux, couvert de fleurs. Deux allures sur les photos : une verte à petites fleurs crème, une argentée à grandes fleurs jaunes.','Source web (fiche de collège, ac-reunion.fr) : arbuste jusqu\'à 2 m environ, très ramifié, feuillage vert clair dense, feuilles simples alternes étroites et dentées, fleurs jaune très pâle à blanches.','Attention : la forme argentée à fleurs jaunes vives ressemble à « l\'ambaville blanc » de la photo légendée. Je n\'ai pas pu vérifier si c\'est la même espèce (Hubertia ambavilla) ou une autre. À confirmer avant tout usage.'],
      note:'Les photos donnent l\'allure et les couleurs, pas les dimensions. Il n\'existe pas encore de fiche Botkw dédiée à cette plante.'},
    petitnatte:{nom:'Petit natte',sci:'Labourdonnaisia calophylloides',fiab:0,
      badge:'Refait d\'après 9 photos, tailles non sourcées',
      pts:['Source CBNM (Plantes natives de La Réunion) : arbre de 8 à 20 m, écorce crevassée gris clair à blanchâtre, latex, feuilles alternes de 5 à 11 cm sur 2,5 à 4 cm, fleurs blanc-crème, baie verte d\'environ 30 mm.','Grand arbre qui domine la canopée de la forêt humide de basse et moyenne altitude.'],
      note:'Refait le 11 déc. d\'après neuf photos : tronc droit et gris clair couvert de lichens, base légèrement évasée, couronne dense et sombre en cône, feuilles ovales épaisses et brillantes groupées en touffes au bout des rameaux, jeunes feuilles rosées ou rouges. Le jeune plant a une tige verte droite à feuilles opposées, rosées vers le haut, avec un bourgeon terminal à stipules enroulées. Hauteur de base 12 m (CBNM : 8 à 20 m) ; la taille des feuilles est agrandie pour rester visible. Il n\'existe pas encore de fiche Botkw dédiée.'},
    nuxia:{nom:'Bois de couleurs des Hauts',sci:'Nuxia verticillata',fiab:0,
      badge:'Forme d\'après des descriptions écrites, à affiner avec des photos',
      pts:['Source fiche de collège (ac-reunion.fr, bois maigre) : arbre pouvant dépasser 15 m, tronc tortueux et très crevassé, feuilles groupées par 3 à chaque nœud (verticillées), nervure souvent violacée, fleurs violet clair.','Taille des feuilles non précisée par la source : valeur estimée.'],
      note:'Les photos de référence n\'ont pas pu être analysées : forme et couleurs d\'après les descriptions botaniques. Il n\'existe pas encore de fiche Botkw dédiée.'},
    nefles:{nom:'Bois de nèfles',sci:'Eugenia buxifolia',fiab:0,
      badge:'Forme d\'après des descriptions écrites, à affiner avec des photos',
      pts:['Source CBNM : arbre de 5 à 10 m, écorce grisâtre, petites feuilles alternes de 1 à 6 cm à bord roulé, fleurs blanches à nombreuses étamines, baie orange de 10 à 20 mm.'],
      note:'Les photos de référence n\'ont pas pu être analysées : forme et couleurs d\'après les descriptions botaniques. Il n\'existe pas encore de fiche Botkw dédiée.'},
    rempart:{nom:'Bois de rempart',sci:'Agarista salicifolia',fiab:0,
      badge:'Forme guidée par huit photos, hauteur sourcée en partie',
      pts:['Forme d\'après huit photos : tronc tordu et penché, grosses branches presque horizontales couvertes de mousse et de lichens, écorce brun rouge fissurée, rameaux clairs, feuilles alternes en lance, coriaces, vert moyen, jeunes feuilles rouge bronze. Grappes pendantes de clochettes rose rouge au bout des rameaux.','Source CBNM : arbre de 8 à 20 m, souvent petit, tronc tortueux, écorce fissurée, feuilles pendantes coriaces de 5 à 6 cm, fleurs en grappes à pétales rouges, pionnier des milieux ouverts.'],
      note:'Seule la fourchette de 8 à 20 m est sourcée : l\'adulte est réglé à 8 m, le jeune plant et le vieil arbre en sont déduits, et les feuilles sont agrandies pour rester lisibles. Pas de fiche Botkw dédiée. Le curseur « Fruits » règle les grappes de fleurs.'},
    mapou:{nom:'Mapou',sci:'Monimia rotundifolia',fiab:0,
      badge:'Forme d\'après des descriptions écrites, à affiner avec des photos',
      pts:['Source CBNM : arbre de 8 à 15 m, feuilles opposées de 4,5 à 15 cm, fleurs en grappes, fruits verts de 6 à 14 mm avec des carpelles orange. Arbre des forêts de montagne.'],
      note:'Les photos de référence n\'ont pas pu être analysées : forme et couleurs d\'après les descriptions botaniques. Il n\'existe pas encore de fiche Botkw dédiée.'},
    changeecorce:{nom:'Change-écorce',sci:'Aphloia theiformis',fiab:0,
      badge:'Forme guidée par onze photos, hauteurs sourcées en partie',
      pts:['Forme d\'après onze photos : écorce rousse qui s\'écaille en plaques et laisse voir un bois orangé clair, troncs tordus à plusieurs brins, rameaux rougeâtres, feuilles alternes sur deux rangs, ovales à lancéolées, dentées, vert foncé et brillantes. Petites fleurs blanches duveteuses faites d\'étamines, puis baies blanches charnues à pointe sombre.','Sources web (fiche pédagogique du collège Lacaussade, Wikipédia) : arbuste ou arbre pouvant atteindre 15 m, écorce qui se détache en plaques irrégulières comme celle du goyavier, fleurs blanches sans pétales avec de nombreuses étamines, fruit charnu à nombreuses graines. Il reste arbustif en altitude et ses jeunes feuilles peuvent être différentes de celles de l\'adulte.','Autres noms à La Réunion : goyave marron, bois de goyave, sans-écorce, fandamane (INPN).'],
      note:'Seul le maximum de 15 m est sourcé : l\'adulte est réglé à 8 m et le vieil arbre à environ 11 m, à confirmer. Feuilles agrandies pour rester lisibles. Pas de fiche Botkw dédiée. Le curseur « Branches » règle le nombre de rameaux.'},
    grandnatte:{nom:'Bois de couleurs des Bas',sci:'Mimusops balata',fiab:0,
      badge:'Forme d\'après des descriptions écrites, à affiner avec des photos',
      pts:['Source CBNM (nom indiqué : grand natte) : arbre de 10 à 20 m, écorce gris clair puis blanchâtre, feuilles de 6,5 à 13 cm, baie verte de 50 à 70 mm.','Le nom « bois de couleurs des Bas » est celui de ta liste : à vérifier.'],
      note:'Les photos de référence n\'ont pas pu être analysées : forme et couleurs d\'après les descriptions botaniques. Il n\'existe pas encore de fiche Botkw dédiée.'},
    tamarin:{nom:'Petit tamarin des Hauts',sci:'Sophora denudata',fiab:0,
      badge:'Forme guidée par des photos, tailles non sourcées',
      pts:['Forme d\'après cinq photos de référence : petit arbre à tronc tordu et écorce claire (lichens), large couronne, feuilles composées à nombreuses petites folioles gris bleuté, fleurs jaunes à calice brun velu.','Sources web : petit arbre de 3 à 10 m, endémique de La Réunion, des hauteurs (environ 1 500 m et plus), floraison abondante de juillet à août.','Attention au nom : la fiche Botkw n° 48 associait « petit tamarin des Hauts » à Acacia heterophylla. D\'après les photos et les sources web, c\'est Sophora denudata. À corriger dans la fiche.'],
      note:'Les photos donnent l\'allure et les couleurs, pas les dimensions. Il n\'existe pas encore de fiche Botkw dédiée à Sophora denudata. Le stade « Floraison » vient de la photo de l\'arbre jaune.'}
  };


  var NOTE6='Aucune photo de référence analysée et pas de fiche Botkw dédiée : forme, couleurs et tailles sont estimées d\'après des connaissances botaniques générales, à affiner avec des photos.';
  INFO.filao={nom:'Filao',sci:'Casuarina equisetifolia',fiab:0,badge:'Refait d\'après 8 photos, tailles non sourcées',pts:['Forme d\'après huit photos : tronc haut et fin gris rosé, un peu évasé à la base avec des racines qui affleurent, parfois deux troncs côte à côte. Couronne claire et irrégulière, branches longues qui s\'étalent, et de longues retombées de fins rameaux vert olive à jaune pâle, qui pendent comme des franges.','Ce que l\'on prend pour des feuilles sont de fins rameaux articulés en aiguilles. Arbre du littoral, souvent planté en bord de mer.'],note:'Aucune hauteur sourcée : 14 m environ est une estimation, à confirmer. Les photos montrent des arbres plus hauts que larges. Pas de fiche Botkw dédiée.'};
  INFO.badamier={nom:'Badamier',sci:'Terminalia catappa',fiab:0,badge:'Refait d\'après 16 photos, tailles non sourcées',pts:['Refait le 11 déc. d\'après seize photos : branches horizontales étagées en pagode, très grandes feuilles en raquette groupées en rosettes au bout des rameaux, une feuille sur trois qui rougit ou vire à l\'orange, fruits ovales en grappes (verts, jaunes ou rose rouge).','Le nom « badamier » prête à confusion avec le benjoin (Terminalia bentzoë) : à vérifier selon les sources.','Dimensions sourcées (11 déc. 2026) : arbre de 15 à 25 m selon l\'Agroforestry Database (ICRAF), environ vingt mètres selon techno-science.net ; épis de fleurs de 5 à 25 cm ; fruit de 5 à 7,5 cm environ (fiche de l\'Université de Floride, IFAS). Le dessin de base fait maintenant 15 m de haut (le bas de la fourchette sourcée) ; l\'épaisseur du tronc et la taille des feuilles restent estimées.'],note:NOTE6};
  INFO.bananier={nom:'Bananier',sci:'Musa × paradisiaca',fiab:0,badge:'Refait d\'après 13 photos, tailles non sourcées',pts:['Forme d\'après treize photos : faux tronc épais vert pâle avec des gaines sèches brunes en bas, grandes feuilles dressées au centre puis qui retombent en arc, avec un long pétiole et une nervure centrale claire. Des rejets plus petits poussent au pied, et quelques feuilles sèches brunes pendent le long du tronc.','Régime de bananes vertes dont les doigts se relèvent, avec un gros bourgeon violet au bout. Il se règle avec le curseur « Fruits ».'],note:'Dimensions non sourcées : tronc d\'environ 3 m et feuilles de 3,5 m estimés d\'après les photos, à confirmer. Les photos ne disent pas la variété.'};
  INFO.eucalyptus={nom:'Eucalyptus',sci:'Eucalyptus spp.',fiab:0,badge:'Refait d\'après 9 photos, tailles non sourcées',pts:['Forme d\'après neuf photos : grand tronc qui se divise en plusieurs grosses branches claires et lisses, écorce grise à crème qui se détache en plaques et laisse des taches orangées, base du tronc rugueuse et sombre sur les vieux sujets. Couronne claire et aérée, feuilles longues et étroites, pendantes, réunies en touffes au bout des branches.','L\'espèce exacte n\'est pas précisée : plusieurs eucalyptus sont plantés à La Réunion. Eucalyptus robusta est signalé comme envahissant à La Réunion (Wikipédia, à confirmer).','Dimensions : aucune valeur chiffrée trouvée pour La Réunion dans les sources consultées (11 déc. 2026).'],note:'Hauteur de 20 m environ pour l\'adulte, feuilles agrandies : estimations non sourcées, à confirmer. Pas de fiche Botkw dédiée. Le curseur « Branches » règle le nombre de rameaux.'};
  INFO.jacquier={nom:'Jacquier',sci:'Artocarpus heterophyllus',fiab:0,badge:'Refait d\'après 12 photos, dimensions sourcées en partie',pts:['Forme d\'après douze photos : tronc court et trapu à l\'écorce gris-brun, grosses branches étalées presque horizontales qui forment une couronne ronde et dense, grandes feuilles ovales vert sombre et brillantes groupées au bout des rameaux, jeunes feuilles vert jaune.','Les gros fruits ovales vert jaune à peau hérissée de pointes pendent directement du tronc et des grosses branches, seuls ou en grappes : le curseur « Fruits » les règle.','Dimensions sourcées (11 déc. 2026) : 10 à 20 m selon Vikidia, 15 à 20 m selon un site de jardinage, jusqu\'à 20 m voire 30 m selon l\'AREQ ; feuilles d\'environ 18 cm (AREQ), jusqu\'à 25 cm sur 10 (Flore des Guyanes) ; fruit de 1 à 40 kg, souvent autour de 10 kg (Vikidia). Les sources se contredisent sur la hauteur : le dessin de base fait 11 m.'],note:NOTE6};
  INFO.bambou={nom:'Bambou',sci:'Bambusa spp.',fiab:0,badge:'Forme estimée, à affiner avec des photos',pts:['Touffe de tiges creuses séparées par des nœuds, tiges qui s\'arquent, rameaux fins avec des feuilles étroites en plumeaux.','L\'espèce exacte n\'est pas précisée. Le curseur « Tiges » règle la densité de la touffe.'],note:NOTE6};

  INFO.usnee={nom:'Usnée',sci:'Usnea complanata',fiab:0,badge:'Forme guidée par des photos, tailles non sourcées',pts:['Forme d\'après douze photos de référence : lichen filamenteux gris vert pâle qui pend en longs rideaux déchiquetés sous une branche, brins fins et frisottés avec de petites ramifications, plus longs au centre de chaque rideau.','Une légende de photo indique qu\'il est très présent dans les forêts humides d\'altitude à La Réunion. Ce n\'est pas une plante à fleurs : c\'est un lichen.'],note:'Les photos donnent l\'allure et les couleurs, pas les dimensions : longueur et largeur des rideaux sont estimées. Pas de fiche Botkw dédiée. Le curseur « Rideaux » règle leur nombre.'};
  INFO.boisdechapelet={nom:'Bois de chapelet',sci:'Boehmeria penduliflora',fiab:0,badge:'Forme guidée par neuf photos, tailles non sourcées',pts:['Forme d\'après neuf photos : arbuste à tiges simples, fines et dressées, feuilles opposées longues et étroites aux bords dentés et à la surface gaufrée, vert foncé dessus et plus pâle dessous, jeunes feuilles vert clair au sommet. Fleurs en longs épis pendants de petites boules crème, qui évoquent un chapelet.','Source web (espèces envahissantes outre-mer) : arbuste naturalisé à La Réunion, introduit vers 1970, envahissant, qui bloque la succession végétale sur les sols volcaniques.','Une légende de photo le décrit comme « un pié d\'bwa très religieux », feuilles légèrement velues.'],note:'Aucune hauteur ni longueur de feuille sourcée : 2,5 m environ et feuilles agrandies pour rester lisibles, à confirmer. Pas de fiche Botkw dédiée. Le curseur « Branches » règle le nombre de tiges.'};
  var IDS = { 'bois-de-chapelet': 'boisdechapelet', 'fanjan-male': 'male', 'fanjan-femelle': 'female', 'goyavier': 'goyavier', 'benjoin': 'benjoin', 'tamarin-des-hauts': 'tamarin', 'tan-rouge': 'tanrouge', 'ambaville': 'ambaville', 'petit-natte': 'petitnatte', 'bois-de-couleurs-des-hauts': 'nuxia', 'bois-de-nefles': 'nefles', 'bois-de-rempart': 'rempart', 'mapou': 'mapou', 'change-ecorce': 'changeecorce', 'bois-de-couleurs-des-bas': 'grandnatte', 'filao': 'filao', 'badamier': 'badamier', 'bananier': 'bananier', 'eucalyptus': 'eucalyptus', 'jacquier': 'jacquier', 'bambou': 'bambou', 'usnee': 'usnee' };

  function fabrique(THREE) {
  var V=THREE.Vector3, UP=new V(0,1,0);
  function rng(s){var a=s>>>0;return function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  function css(n){return getComputedStyle(document.documentElement).getPropertyValue(n).trim()}
  function C(h){return new THREE.Color(h)}
  function mk(){return {p:[],c:[],i:[]}}
  function addV(M,v,col){M.p.push(v.x,v.y,v.z);M.c.push(col.r,col.g,col.b);return M.p.length/3-1}
  function leaf(M,b,d,u,len,w,c1,c2){
    if(len>=0.12&&w>=0.045&&w/len>0.3){leafLite(M,b,d,u,len,w,c1,c2);return}
    var m=b.clone().addScaledVector(d,len*0.45), tip=b.clone().addScaledVector(d,len);
    var a=addV(M,b,c1), l=addV(M,m.clone().addScaledVector(u,w/2),c2), t=addV(M,tip,c2), r=addV(M,m.clone().addScaledVector(u,-w/2),c2);
    M.i.push(a,l,t,a,t,r);
  }
  // ---- Lots B et C (11 déc. 2026) : feuille moyenne détaillée pour toutes les plantes, écorce à fissures ----
  var PROFL=[[0,0.08],[0.3,0.45],[0.55,0.5],[0.85,0.3],[1,0]];
  function profL(t){for(var i=1;i<PROFL.length;i++)if(t<=PROFL[i][0]){var a=PROFL[i-1],b=PROFL[i],f=(t-a[0])/(b[0]-a[0]);f=f*f*(3-2*f);return a[1]+(b[1]-a[1])*f}return 0}
  function leafLite(M,b,d,u,len,w,c1,c2){
    var nrm=new V().crossVectors(d,u).normalize(),N=5,ids=[],i,vein=c1.clone().lerp(new THREE.Color('#E8F0B0'),0.45);
    for(i=0;i<=N;i++){
      var t=i/N,hw=profL(t)*w,ax=b.clone().addScaledVector(d,len*t).addScaledVector(nrm,-len*0.07*Math.sin(t*3.1)),ce=c1.clone().lerp(c2,t),vc=vein.clone().lerp(ce,t*0.6);
      ids.push([addV(M,ax.clone().addScaledVector(u,hw).addScaledVector(nrm,hw*0.14),ce),addV(M,ax,vc),addV(M,ax.clone().addScaledVector(u,-hw).addScaledVector(nrm,hw*0.14),ce)]);
    }
    for(i=0;i<N;i++)for(var k=0;k<2;k++){var a=ids[i][k],bb=ids[i][k+1],c=ids[i+1][k],dd=ids[i+1][k+1];M.i.push(a,bb,c,bb,dd,c)}
  }
  function hsh(a,b){var h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
  function ecorce(c,t,k,seg,rad){
    if(rad<0.045)return c;
    var cc=c.clone(),fis=hsh(k,Math.floor(t*9)),pl=hsh(Math.floor(t*14),k>>1);
    if(k%2===0&&fis<0.55)cc.offsetHSL(0,0,-0.07);
    if(pl>0.86)cc.offsetHSL(0,0,0.05);
    if(hsh(k*31,Math.floor(t*40))>0.965)cc.offsetHSL(0,0,-0.12);
    if(Math.floor(t*15+0.01)%4===0&&Math.abs(t*15-Math.round(t*15))<0.01)cc.offsetHSL(0,0,-0.06);
    if(t<0.55&&hsh(k+7,Math.floor(t*6))>0.78)cc.lerp(new THREE.Color('#6F7F3A'),0.4);
    return cc;
  }
  function perp(a,ref){var q=new V().crossVectors(a,ref);if(q.lengthSq()<1e-4)q.set(1,0,0);return q.normalize()}
  function tube(M,pts,rad,seg,colFn){
    var n=pts.length,base=[],i,k;
    for(i=0;i<n;i++){
      var t=pts[Math.min(n-1,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
      var n1=Math.abs(t.z)>0.9?perp(t,new V(1,0,0)):perp(t,new V(0,0,1));
      var n2=new V().crossVectors(t,n1).normalize();
      var ring=[];
      for(k=0;k<seg;k++){
        var an=k/seg*Math.PI*2;
        var v=pts[i].clone().addScaledVector(n1,Math.cos(an)*rad[i]).addScaledVector(n2,Math.sin(an)*rad[i]);
        ring.push(addV(M,v,ecorce(colFn(i/(n-1),k),i/(n-1),k,seg,rad[i])));
      }
      base.push(ring);
    }
    for(i=0;i<n-1;i++)for(k=0;k<seg;k++){
      var k2=(k+1)%seg,a=base[i][k],b=base[i][k2],c=base[i+1][k],d=base[i+1][k2];
      M.i.push(a,b,c,b,d,c);
    }
  }
  function toMesh(M){
    var g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(M.p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(M.c,3));
    g.setIndex(M.i); g.computeVertexNormals();
    var mm=new THREE.Mesh(g,ventMat(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})));noteMesh(mm);return mm;
  }
  function jit(c,R,a){return c.clone().offsetHSL((R()-0.5)*0.02,0,(R()-0.5)*a)}
  function comb(base,axis,len,m,cb){
    var q=perp(axis,UP);
    for(var j=1;j<=m;j++){
      var s=j/(m+1)*0.95+0.05, pos=base.clone().addScaledVector(axis,len*s);
      for(var sd=-1;sd<=1;sd+=2){
        var d=axis.clone().multiplyScalar(0.45).addScaledVector(q,sd*0.9).normalize();
        cb(pos,d,s,q);
      }
    }
  }

  function buildFern(kind,P,R,B,L){
    var levels=kind==='male'?2:3, H=P.size, female=kind==='female', D=P.detail==null?1:P.detail, n=D<1?12:22, i, k, s0=R()*6, SG=D<1?5:10, LB=1+(1-D)*0.55;
    var pts=[],rad=[];
    for(i=0;i<=n;i++){
      var t=i/n;
      pts.push(new V(Math.sin(t*2.1+s0)*0.06*H*t,t*H,Math.cos(t*1.7+s0)*0.05*H*t));
      rad.push(0.03*(1-0.12*t)+(female?0.07*Math.exp(-t*H/0.3):0));
    }
    var trunkCol=C('#4A3426');
    tube(B,pts,rad,SG,function(t){var band=(Math.floor(t*H/0.07)%2)?0:-0.06;return trunkCol.clone().offsetHSL(0,0,band+(R()-0.5)*0.03)});
    if(female){
      for(i=0;i<(D<1?9:16);i++){
        var a=i/(D<1?9:16)*Math.PI*2+R()*0.3, r1=0.09+R()*0.04, r2=0.2+R()*0.12;
        var rp=[new V(Math.cos(a)*r1,0.32+R()*0.1,Math.sin(a)*r1),new V(Math.cos(a)*(r1+r2)/2,0.12,Math.sin(a)*(r1+r2)/2),new V(Math.cos(a)*r2,0.0,Math.sin(a)*r2)];
        tube(B,rp,[0.008,0.007,0.004],4,function(){return C('#5B4331')});
      }
    }
    var crown=pts[n].clone(), N=P.n;
    var cA=C('#3F7F3A'), cB=C('#78AE4E'), dark=C('#3A5A2C');
    for(i=0;i<N;i++){
      var u=i/Math.max(1,N-1), az=i*2.39996+R()*0.2;
      var dh=new V(Math.cos(az),0,Math.sin(az)), nrm=new V(-Math.sin(az),0,Math.cos(az));
      var theta=0.25+u*0.9+R()*0.1, bend=0.9+u*0.6, Lf=1.4+R()*0.4;
      var S=Math.max(8,Math.round((levels===2?24:20)*D)), ds=Lf/S, p=crown.clone(), fp=[p.clone()], ft=[];
      for(k=1;k<=S;k++){
        var th=theta+bend*k/S;
        var tg=dh.clone().multiplyScalar(Math.sin(th)).addScaledVector(UP,Math.cos(th));
        p.addScaledVector(tg,ds); fp.push(p.clone()); ft.push(tg);
      }
      var rr=[];for(k=0;k<=S;k++)rr.push(0.012*(1-k/S)+0.003);
      tube(B,fp,rr,D<1?3:5,function(){return C('#3A5A2C')});
      for(k=2;k<S;k++){
        var tt=k/S, f=Math.pow(Math.sin(Math.PI*Math.min(1,tt*0.85+0.1)),0.8), plen=Lf*0.28*f, pos=fp[k], tan=ft[k];
        for(var side=-1;side<=1;side+=2){
          var pd=nrm.clone().multiplyScalar(side*0.82).addScaledVector(tan,0.57).addScaledVector(UP,-0.2).normalize();
          leaf(L,pos,pd,perp(pd,tan),plen,0.006,dark,dark);
          if(levels===2){
            comb(pos,pd,plen,Math.max(4,Math.round(9*D)),function(ps,d,s,q){
              var ll=plen*0.3*LB*(1-0.55*s), uu=new V().crossVectors(d,q).normalize();
              leaf(L,ps,d,uu,ll,ll*0.36,jit(cA,R,0.08),jit(cB,R,0.1));
            });
          }else{
            comb(pos,pd,plen,D<1?3:5,function(ps,d,s,q){
              var pl=plen*0.32*LB*(1-0.5*s), uu=new V().crossVectors(d,q).normalize();
              leaf(L,ps,d,uu,pl,0.004,dark,dark);
              comb(ps,d,pl,D<1?2:3,function(p2,d2,s2,q2){
                var l2=pl*0.34*LB*(1-0.4*s2), u2=new V().crossVectors(d2,q2).normalize();
                leaf(L,p2,d2,u2,l2,l2*0.4,jit(cA,R,0.08),jit(cB,R,0.1));
              });
            });
          }
        }
      }
    }
  }

  var TREES={
    goyavier:{H:3.2,r0:0.032,lean:0.04,spread:0.1,stems:3,b0:0.12,bl:0.5,pitch:1.15,droop:0.05,round:1,bark:'#B58A64',leaf:{len:0.13,w:0.065,count:0,mode:'opposite',fruit:0.022,a:'#2D6A34',b:'#5A9A45'}},
    petitnatte:{k0:0.12,wf:1.9,H:12,r0:0.2,lean:0.05,b0:0.35,bl:0.57,pitch:1.30,droop:0.05,round:1,bark:'#B3AEA2',leaf:{len:0.286,w:0.117,count:27,mode:'tuft',a:'#2F5E2B',b:'#5B8A3E'}},
    nuxia:{k0:0.12,wf:1.9,H:9,r0:0.2,lean:0.13,b0:0.35,bl:0.61,pitch:1.30,droop:0.04,bark:'#7A6A5A',leaf:{len:0.338,w:0.117,count:24,mode:'tuft',a:'#5E8A3A',b:'#93B24E'}},
    nefles:{k0:0.12,wf:1.9,H:6,r0:0.1,lean:0.06,b0:0.35,bl:0.68,pitch:1.40,droop:0.05,round:1,bark:'#8E877C',leaf:{len:0.180,w:0.090,count:39,mode:'tuft',a:'#3F6B2E',b:'#6E9A44'}},
    rempart:{k0:0.12,wf:1.9,H:7,r0:0.12,lean:0.14,b0:0.35,bl:0.68,pitch:1.30,droop:0.12,bark:'#6A5444',leaf:{len:0.286,w:0.104,count:24,mode:'hang',a:'#5A8A3C',b:'#8DB254'}},
    mapou:{k0:0.12,wf:1.9,H:9,r0:0.18,lean:0.05,b0:0.35,bl:0.61,pitch:1.30,droop:0.05,round:1,bark:'#7B6B58',leaf:{len:0.416,w:0.312,count:18,mode:'tuft',a:'#4F7F3A',b:'#8AAE5A'}},
    changeecorce:{k0:0.12,wf:1.9,H:5,r0:0.1,lean:0.06,b0:0.35,bl:0.68,pitch:1.35,droop:0.05,round:1,bark:'#B9AE9A',leaf:{len:0.390,w:0.117,count:21,mode:'tuft',a:'#5F9A3E',b:'#9CC95A'}},
    grandnatte:{k0:0.12,wf:1.9,H:14,r0:0.24,lean:0.05,b0:0.35,bl:0.54,pitch:1.25,droop:0.05,round:1,bark:'#C2BDB0',leaf:{len:0.260,w:0.130,count:27,mode:'tuft',a:'#3F6F34',b:'#6F9C46'}},
    benjoin:{H:7,r0:0.16,lean:0.05,b0:0.45,bl:0.5,pitch:1.0,droop:0.05,bark:'#6B5441',leaf:{len:0.26,w:0.13,count:14,mode:'tuft',a:'#4C7F32',b:'#82AA40'}}
  };
  function buildTree(kind,P,R,B,L){
    var cfg=TREES[kind], H=cfg.H*P.size, stems=cfg.stems||1, D=P.detail==null?1:P.detail, DK=Math.min(1,D*1.4), n=16, i, k, st, s0=R()*6;
    var bark=C(cfg.bark), lf=cfg.leaf, cA=C(lf.a), cB=C(lf.b), cY=C('#9CCB63');
    var ICO=new THREE.IcosahedronGeometry(1,D<1?0:1).attributes.position.array;
    var FRUITS=[['#C8202F',0.45],['#7B1226',0.6],['#8DB04E',0.85],['#D9A64A',1]];
    function ball(c,r,col){
      var base=L.p.length/3;
      for(var j=0;j<ICO.length;j+=3){L.p.push(c.x+ICO[j]*r,c.y+ICO[j+1]*r,c.z+ICO[j+2]*r);L.c.push(col.r,col.g,col.b);L.i.push(base+j/3)}
    }
    function fruit(pos){
      var q=R(), col=FRUITS[3][0], j;
      for(j=0;j<FRUITS.length;j++){if(q<FRUITS[j][1]){col=FRUITS[j][0];break}}
      var r=lf.fruit*(0.85+R()*0.3), c=pos.clone().add(new V((R()-0.5)*0.04,-0.025-R()*0.02,(R()-0.5)*0.04));
      ball(c,r,jit(C(col),R,0.06));
      var o=new V(R()-0.5,0.8,R()-0.5).normalize();
      ball(c.clone().addScaledVector(o,r*0.95),r*0.3,C('#5A3A2A'));
    }
    function leafAt(pos,d,len,w,young){
      var q=perp(d,UP), uu=new V().crossVectors(d,q).normalize();
      leaf(L,pos,d,uu,len,w,jit(young?cY:cA,R,0.1),jit(young?cY:cB,R,0.12));
    }
    function blob(pos,out){
      for(var c=0;c<lf.count;c++){
        var d;
        if(lf.mode==='hang') d=new V((R()-0.5)*0.9,-0.5-R()*0.7,(R()-0.5)*0.9);
        else if(lf.mode==='tuft') d=out.clone().multiplyScalar(0.5).add(new V(R()-0.5,(R()-0.2)*0.8,R()-0.5));
        else d=new V(R()-0.5,R()-0.35,R()-0.5);
        d.normalize();
        leafAt(pos,d,lf.len*(0.8+R()*0.4),lf.w*(cfg.wf||1)*(0.8+R()*0.4),false);
      }
    }
    function opp(pos,axis,roll,sc){
      var q=perp(axis,UP), q2=new V().crossVectors(axis,q).normalize();
      var r=q.clone().multiplyScalar(Math.cos(roll)).addScaledVector(q2,Math.sin(roll));
      for(var sd=-1;sd<=1;sd+=2){
        if(R()>DK)continue;
        var d=axis.clone().multiplyScalar(0.4+R()*0.2).addScaledVector(r,sd*0.9).addScaledVector(UP,-0.12).normalize(), gb=1/Math.sqrt(DK);
        leafAt(pos,d,lf.len*sc*gb*(0.85+R()*0.3),lf.w*sc*gb*(0.85+R()*0.3),R()<0.12);
      }
    }
    function twig(start,dir,len,nodes){
      var p=start.clone(), roll=R()*6, fr=P.fruits==null?0.6:P.fruits;
      for(var j=1;j<=nodes;j++){
        p.addScaledVector(dir,len/nodes);
        roll+=1.571;
        opp(p,dir,roll,1-0.3*j/nodes);
        if(lf.fruit&&R()<0.75*fr)fruit(p);
      }
    }
    for(st=0;st<stems;st++){
      var Hs=H*(st===0?1:0.78+R()*0.18), a0=st*2.09+R()*0.5, dx=Math.cos(a0), dz=Math.sin(a0);
      var off=stems>1?0.012*H*(st>0?1:0.3):0, sp=(cfg.spread||0)*H*(st>0?1:0.2);
      var pts=[], rad=[];
      for(i=0;i<=n;i++){
        var t=i/n;
        pts.push(new V(dx*off+dx*t*t*sp+Math.sin(t*1.5+s0+st)*cfg.lean*H*t,t*Hs,dz*off+dz*t*t*sp+Math.cos(t*1.3+s0+st)*cfg.lean*H*t));
        rad.push((cfg.r0*(1-0.6*t)+0.008)*(st>0?0.85:1));
      }
      tube(B,pts,rad,D<1?5:9,function(){return bark.clone().offsetHSL(0,0,(R()-0.5)*(lf.mode==='opposite'?0.12:0.05))});
      var nb=stems>1?Math.ceil(P.n/stems)*2+3:P.n;
      for(i=0;i<nb;i++){
        var t0=cfg.b0+(1-cfg.b0)*((i+R()*0.6)/nb), idx=Math.min(n-1,Math.floor(t0*n)), frc=t0*n-idx;
        var start=pts[idx].clone().lerp(pts[idx+1],frc);
        var az=i*2.39996+R()*0.3+st, dh=new V(Math.cos(az),0,Math.sin(az));
        var up=(t0-cfg.b0)/(1-cfg.b0), ph=cfg.pitch-0.35*up+(R()-0.5)*0.2, bl=cfg.bl*Hs*(cfg.round?0.45+0.75*Math.sin(Math.PI*(0.1+0.8*up)):1.05-0.55*up);
        var m=8, bp=[start.clone()], p=start.clone();
        for(k=1;k<=m;k++){
          var pp=ph-0.35*k/m+cfg.droop*(k/m)*(k/m);
          var dir=dh.clone().multiplyScalar(Math.sin(pp)).addScaledVector(UP,Math.cos(pp));
          p.addScaledVector(dir,bl/m); bp.push(p.clone());
        }
        var br=[];for(k=0;k<=m;k++)br.push(Math.max(0.005,cfg.r0*0.38*(1-k/m)));
        tube(B,bp,br,D<1?3:5,function(){return bark.clone().offsetHSL(0,0,-0.03)});
        if(lf.mode==='opposite'){
          for(k=2;k<=m;k++){
            var bd=bp[Math.min(m,k+1)].clone().sub(bp[Math.max(0,k-1)]).normalize();
            opp(bp[k],bd,k*1.571+i,1);
            if(k>=2&&k<m){
              var qq=perp(bd,UP);
              for(var sd=-1;sd<=1;sd+=2){
                var td=bd.clone().multiplyScalar(0.5).addScaledVector(qq,sd*0.9).addScaledVector(UP,0.15+R()*0.2).normalize();
                if(D>=0.5||R()<D*1.6)twig(bp[k],td,bl*0.36,D<0.5?3:5);
              }
            }
          }
        }else{
          for(k=Math.floor(m*(cfg.k0||0.4));k<=m;k++)blob(bp[k],dh);
        }
      }
      if(lf.mode==='opposite')twig(pts[n],UP.clone(),Hs*0.1,5);
      else{blob(pts[n],new V(0,1,0));blob(pts[n].clone().addScaledVector(UP,-0.12*Hs),new V(0,1,0));}
    }
  }

  function buildBenjoin(P,R,B,L){
    var jeune=P.stade==='jeune', i, k, j, s0=R()*6;
    function leafAt(pos,d,len,w,c1,c2){
      var q=perp(d,UP), uu=new V().crossVectors(d,q).normalize();
      leaf(L,pos,d,uu,len,w,c1,c2);
    }
    if(jeune){
      var H=1.1*P.size, n=14, pts=[], rad=[], stem=C('#7A4A3A');
      for(i=0;i<=n;i++){var t=i/n;pts.push(new V(Math.sin(t*3+s0)*0.03*H*t,t*H,Math.cos(t*2.4+s0)*0.03*H*t));rad.push(0.014*(1-0.5*t)+0.004)}
      tube(B,pts,rad,6,function(){return stem.clone().offsetHSL(0,0,(R()-0.5)*0.08)});
      var green1=C('#86B04A'), green2=C('#5E9A3C'), red1=C('#8A3040'), red2=C('#A24A3A');
      function feuille(pos,az,th,len,mix){
        var dh=new V(Math.cos(az),0,Math.sin(az));
        var d=dh.multiplyScalar(Math.sin(th)).addScaledVector(UP,Math.cos(th)).addScaledVector(UP,-0.12*Math.sin(th)).normalize();
        var m=Math.max(0,Math.min(1,mix));
        leafAt(pos,d,len,len*0.19,green1.clone().lerp(red1,m),green2.clone().lerp(red2,m));
        leafAt(pos.clone().addScaledVector(UP,0.002),d,len*0.96,len*0.03,C('#B0343C'),C('#B0343C'));
      }
      var N=P.n*7;
      for(i=0;i<N;i++){
        var t2=0.22+0.78*(i/(N-1)), idx=Math.min(n-1,Math.floor(t2*n)), fr=t2*n-idx;
        var pos=pts[idx].clone().lerp(pts[idx+1],fr);
        feuille(pos,i*2.39996+R()*0.2,1.35-0.95*t2+(R()-0.5)*0.2,0.3*(1.1-0.45*t2*t2)*(0.85+R()*0.3),0.1+R()*0.45);
      }
      for(i=0;i<4;i++){
        var tb=0.5+0.35*(i/3), ib=Math.min(n-1,Math.floor(tb*n)), sb=pts[ib].clone().lerp(pts[ib+1],tb*n-ib);
        var azb=i*1.9+R(), dhb=new V(Math.cos(azb),0,Math.sin(azb)), bp=[sb.clone()], pb=sb.clone();
        for(k=1;k<=5;k++){pb.addScaledVector(dhb.clone().multiplyScalar(0.8).addScaledVector(UP,0.6).normalize(),0.07*H);bp.push(pb.clone())}
        tube(B,bp,[0.007,0.006,0.005,0.004,0.003,0.002],5,function(){return stem.clone()});
        for(k=1;k<=5;k++)feuille(bp[k],k*2.4+i,1.1-0.12*k+(R()-0.5)*0.2,0.2*(0.85+R()*0.3),0.1+R()*0.45);
      }
      return;
    }
    var H2=7*P.size, nT=16, tp=[], tr=[], bark=C('#9A948A');
    for(i=0;i<=nT;i++){var tt=i/nT;tp.push(new V(Math.sin(tt*1.5+s0)*0.05*H2*tt,tt*H2,Math.cos(tt*1.3+s0)*0.05*H2*tt));tr.push(0.075*(1-0.6*tt)+0.01)}
    tube(B,tp,tr,9,function(){return bark.clone().offsetHSL(0,0,(R()-0.5)*0.06)});
    var lc1=C('#5B8F3A'), lc2=C('#8DB45A'), yel=C('#B6C45C'), old=C('#9A6B3A');
    function rosette(pos,axis,sc){
      var q=perp(axis,UP), q2=new V().crossVectors(axis,q).normalize(), cnt=6+Math.floor(R()*3), a0=R()*6;
      for(var j2=0;j2<cnt;j2++){
        var an=a0+j2*2.39996, d=axis.clone().multiplyScalar(0.45).addScaledVector(q,Math.cos(an)*0.9).addScaledVector(q2,Math.sin(an)*0.9).addScaledVector(UP,0.08).normalize();
        var q3=R(), c1=q3<0.12?yel:(q3<0.18?old:lc1), c2=q3<0.12?yel:(q3<0.18?old:lc2);
        leafAt(pos,d,0.34*sc*(0.85+R()*0.3),0.13*sc*(0.85+R()*0.3),jit(c1,R,0.1),jit(c2,R,0.12));
      }
    }
    function branche(start,dir,len,m,rad0,niv){
      var bp=[start.clone()], p=start.clone(), d=dir.clone();
      for(var kk=1;kk<=m;kk++){
        d.add(new V((R()-0.5)*0.5,(R()-0.5)*0.3-0.04,(R()-0.5)*0.5)).normalize();
        p.addScaledVector(d,len/m); bp.push(p.clone());
      }
      var br=[];for(var kb=0;kb<=m;kb++)br.push(Math.max(0.004,rad0*(1-kb/m)));
      tube(B,bp,br,5,function(){return bark.clone().offsetHSL(0,0,-0.02)});
      if(niv>0){
        for(var kt=2;kt<m;kt+=1){
          var bd=bp[kt+1].clone().sub(bp[kt-1]).normalize(), qq=perp(bd,UP), sd=(kt%2===1)?1:-1;
          branche(bp[kt],bd.clone().multiplyScalar(0.5).addScaledVector(qq,sd*0.8).addScaledVector(UP,0.1).normalize(),len*0.35,4,rad0*0.4,niv-1);
        }
      }
      rosette(bp[m],d,1);
    }
    for(i=0;i<P.n*1.5;i++){
      var t0=0.35+0.65*((i+R()*0.6)/(P.n*1.5)), idx2=Math.min(nT-1,Math.floor(t0*nT)), st2=tp[idx2].clone().lerp(tp[idx2+1],t0*nT-idx2);
      var az=i*2.39996+R()*0.3, dh2=new V(Math.cos(az),0,Math.sin(az)), up=(t0-0.35)/0.65, ph=1.2-0.4*up;
      var dir0=dh2.multiplyScalar(Math.sin(ph)).addScaledVector(UP,Math.cos(ph));
      branche(st2,dir0,0.5*H2*(1.0-0.5*up),9,0.03,1);
    }
    rosette(tp[nT],UP.clone(),1.1);
  }

  function buildSophora(P,R,B,L){
    var flo=P.stade==='floraison', D=P.detail==null?1:P.detail, i, k, s0=R()*6, H=6*P.size;
    var bark=C('#8E7A6C'), lich=C('#B7BB9C'), rach=C('#8A7C62');
    var g1=C('#4E6E62'), g2=C('#9DB4AE'), gv1=C('#5E8A4C'), gv2=C('#93BB6A');
    var yel=C('#F1CB14'), yel2=C('#F7DE3C'), cal=C('#9A7840');
    var ICO=new THREE.IcosahedronGeometry(1,0).attributes.position.array;
    function ball(c,r,col){
      var base=L.p.length/3;
      for(var j=0;j<ICO.length;j+=3){L.p.push(c.x+ICO[j]*r,c.y+ICO[j+1]*r,c.z+ICO[j+2]*r);L.c.push(col.r,col.g,col.b);L.i.push(base+j/3)}
    }
    function fleur(pos){
      var o=new V(R()-0.5,-0.8,R()-0.5).normalize(), c=pos.clone().addScaledVector(o,0.05);
      if(D<0.5){ball(c.clone().addScaledVector(o,0.02),0.07,jit(R()<0.5?yel:yel2,R,0.06));return}
      ball(c,0.04,jit(cal,R,0.08));
      ball(c.clone().addScaledVector(o,0.045),0.055,jit(R()<0.5?yel:yel2,R,0.06));
    }
    function barkCol(){return function(t,kk){var x=Math.sin((t*9+kk*1.7+s0)*2.3)*0.5+0.5;return x>0.78?lich.clone():bark.clone().offsetHSL(0,0,(R()-0.5)*0.06)}}
    function folio(pos,d,len,w,c1,c2){var q=perp(d,UP), uu=new V().crossVectors(d,q).normalize();leaf(L,pos,d,uu,len,w,c1,c2)}
    function pennee(pos,dir,sc){
      var ax=dir.clone().normalize(), q=perp(ax,UP), len=0.5*sc, np=Math.max(4,Math.round(11*D)), gbs=Math.sqrt(11/np), young=R()<0.22;
      var q2=new V().crossVectors(ax,q).normalize();
      folio(pos,ax,len,0.012,rach,rach);
      for(var j=1;j<=np;j++){
        var s=j/(np+1)*0.92+0.05, pp=pos.clone().addScaledVector(ax,len*s), ls=0.075*sc*gbs*(0.65+0.7*Math.sin(Math.PI*Math.min(1,s*1.05)));
        for(var sd=-1;sd<=1;sd+=2){
          var d=ax.clone().multiplyScalar(0.5).addScaledVector(q,sd*0.85).addScaledVector(UP,-0.18).normalize();
          var gi=R()<0.14;
          folio(pp,d,ls*(0.9+R()*0.2),ls*0.5,jit(young||gi?gv1:g1,R,0.1),jit(young||gi?gv2:g2,R,0.14));
        }
      }
      var d0=ax.clone().multiplyScalar(0.8).addScaledVector(UP,-0.05).normalize();
      folio(pos.clone().addScaledVector(ax,len*0.97),d0,0.06*sc,0.03*sc,jit(g1,R,0.1),jit(g2,R,0.12));
    }
    function amas(pos,out,sc){
      var cnt=Math.max(1,Math.round((3+Math.floor(R()*2))*Math.sqrt(D)));
      for(var c=0;c<cnt;c++){
        var d=out.clone().multiplyScalar(0.45).add(new V((R()-0.5)*0.9,-0.35-R()*0.6,(R()-0.5)*0.9)).normalize();
        pennee(pos,d,sc*(0.8+R()*0.4));
      }
      if(flo){var nf=Math.max(1,Math.round((3+Math.floor(R()*4))*(D<1?D*1.5:1)));for(var f=0;f<nf;f++)fleur(pos.clone().add(new V((R()-0.5)*0.25,-0.05-R()*0.2,(R()-0.5)*0.25)))}
      else if(R()<0.07)fleur(pos);
    }
    function branche(start,dir,len,m,rad0,niv){
      var bp=[start.clone()], p=start.clone(), d=dir.clone();
      for(var kk=1;kk<=m;kk++){
        d.add(new V((R()-0.5)*0.55,(R()-0.5)*0.3-0.05,(R()-0.5)*0.55)).normalize();
        p.addScaledVector(d,len/m); bp.push(p.clone());
      }
      var br=[];for(var kb=0;kb<=m;kb++)br.push(Math.max(0.006,rad0*(1-0.92*kb/m)));
      tube(B,bp,br,D<1?4:6,barkCol());
      for(var kt=2;kt<=m;kt++){
        var bd=bp[Math.min(m,kt+1)].clone().sub(bp[kt-1]).normalize(), qq=perp(bd,UP);
        if(niv>0&&kt%2===0&&kt<m){
          var sd=(kt%4===0)?1:-1;
          branche(bp[kt],bd.clone().multiplyScalar(0.5).addScaledVector(qq,sd*0.8).addScaledVector(UP,0.12).normalize(),len*0.4,5,rad0*0.45,niv-1);
        }
        if((niv===0||kt>=m-1)&&(D>=0.5||kt%2===0||kt===m))amas(bp[kt],bd,(niv===0?1:0.9)*(D<0.5?1.25:1));
      }
      amas(bp[m],d,1.1);
    }
    var stems=2, n=16;
    for(var st=0;st<stems;st++){
      var Hs=H*(st===0?0.72:0.58+R()*0.1), a0=st*3.1+R()*0.6, dx=Math.cos(a0), dz=Math.sin(a0), pts=[], rad=[];
      for(i=0;i<=n;i++){
        var t=i/n;
        pts.push(new V(dx*t*t*0.5*H*0.22+Math.sin(t*3.2+s0+st*2)*0.07*H*t,t*Hs,dz*t*t*0.5*H*0.22+Math.cos(t*2.7+s0+st*2)*0.07*H*t));
        rad.push((0.19*(1-0.55*t)+0.02)*(st>0?0.8:1));
      }
      tube(B,pts,rad,D<1?6:9,barkCol());
      var nb=Math.max(4,Math.round(P.n*0.95));
      for(i=0;i<nb;i++){
        var t0=0.35+0.65*((i+R()*0.6)/nb), idx=Math.min(n-1,Math.floor(t0*n)), start=pts[idx].clone().lerp(pts[idx+1],t0*n-idx);
        var az=i*2.39996+R()*0.4+st*1.3, dh=new V(Math.cos(az),0,Math.sin(az)), up=(t0-0.35)/0.65, ph=0.95-0.3*up+(R()-0.5)*0.25;
        var dir0=dh.multiplyScalar(Math.sin(ph)).addScaledVector(UP,Math.cos(ph));
        branche(start,dir0,H*(0.42-0.08*up),8,0.07*(1-0.3*up),2);
      }
      amas(pts[n],UP.clone(),1.2);
    }
  }

  function buildTanRouge(P,R,B,L){
    var st0=P.stade, flo=st0==='floraison', fru=st0==='fruits', D=P.detail==null?1:P.detail, i, k, s0=R()*6, H=7*P.size;
    var bark=C('#7C6E60'), lich=C('#A7AB8E'), rach=C('#6E5A3E');
    var g1=C('#2F5B36'), g2=C('#5F9248'), gj1=C('#6E9E4A'), gj2=C('#A6C468');
    var rouge=C('#D8343A'), rose=C('#EE7A7A'), creme=C('#E8DDB4'), orange=C('#B9672F'), ocre=C('#C9A24A'), olive=C('#97A24E');
    function barkCol(){return function(t,kk){var x=Math.sin((t*8+kk*1.9+s0)*2.1)*0.5+0.5;return x>0.82?lich.clone():bark.clone().offsetHSL(0,0,(R()-0.5)*0.07)}}
    function folio(pos,d,len,w,c1,c2){var q=perp(d,UP), uu=new V().crossVectors(d,q).normalize();leaf(L,pos,d,uu,len,w,c1,c2)}
    function feuille(pos,dir,sc){
      var ax=dir.clone().normalize(), q=perp(ax,UP), len=0.3*sc, np=Math.max(2,Math.round(4*Math.sqrt(D))), young=R()<0.2, gb=Math.sqrt(4/np);
      folio(pos,ax,len,0.012,rach,rach);
      for(var j=1;j<=np;j++){
        var s=j/(np+1)*0.9+0.08, pp=pos.clone().addScaledVector(ax,len*s), ls=0.095*sc*gb*(0.75+0.45*Math.sin(Math.PI*Math.min(1,s*1.05)));
        for(var sd=-1;sd<=1;sd+=2){
          var d=ax.clone().multiplyScalar(0.4).addScaledVector(q,sd*0.9).addScaledVector(UP,-0.12).normalize();
          folio(pp,d,ls*(0.9+R()*0.2),ls*0.52,jit(young?gj1:g1,R,0.1),jit(young?gj2:g2,R,0.14));
        }
      }
      folio(pos.clone().addScaledVector(ax,len*0.97),ax,0.1*sc*gb,0.055*sc*gb,jit(young?gj1:g1,R,0.1),jit(young?gj2:g2,R,0.14));
    }
    // grappe pendante : axe fin et petits fleurons en goupillon, rouge ou crème (floraison), orange et ocre (fruits)
    function grappe(pos){
      var len=(0.5+R()*0.4)*(1+0.1*P.size), nn=Math.max(4,Math.round(9*Math.sqrt(D))), drift=new V((R()-0.5)*0.12,0,(R()-0.5)*0.12), pal;
      if(flo){var cr=R()<0.3;pal=cr?[creme,C('#F4EBC8'),ocre]:[rouge,rose,C('#C7C45A')];}
      else pal=[orange,ocre,olive];
      var p=pos.clone(), a0=R()*6;
      for(var n=0;n<nn;n++){
        var t=n/nn, c=p.clone().addScaledVector(UP,-len/nn*n).add(drift.clone().multiplyScalar(t)), w=0.08*(1-0.45*t);
        for(var f=0;f<2;f++){
          var an=a0+n*1.7+f*3.14, d=new V(Math.cos(an)*0.9,-0.35,Math.sin(an)*0.9).normalize(), cc=pal[(n+f)%3];
          folio(c,d,0.09*(1-0.35*t),w*0.9,jit(cc,R,0.1),jit(pal[(n+f+1)%3],R,0.12));
        }
      }
      folio(pos,new V(0,-1,0),len,0.008,rach,rach);
    }
    function amas(pos,out,sc){
      var cnt=Math.max(2,Math.round((4+Math.floor(R()*3))*Math.sqrt(D)*1.3));
      for(var c=0;c<cnt;c++){
        var d=out.clone().multiplyScalar(0.5).add(new V((R()-0.5)*0.9,-0.1-R()*0.5,(R()-0.5)*0.9)).normalize();
        feuille(pos,d,sc*(0.85+R()*0.35));
      }
      if(flo||fru){var ng=Math.max(2,Math.round((2+Math.floor(R()*3))*(D<1?D*1.6:1)));for(var g=0;g<ng;g++)grappe(pos.clone().add(new V((R()-0.5)*0.2,-0.04,(R()-0.5)*0.2)))}
    }
    function branche(start,dir,len,m,rad0,niv){
      var bp=[start.clone()], p=start.clone(), d=dir.clone();
      for(var kk=1;kk<=m;kk++){
        d.add(new V((R()-0.5)*0.7,(R()-0.5)*0.4-0.04,(R()-0.5)*0.7)).normalize();
        p.addScaledVector(d,len/m); bp.push(p.clone());
      }
      var br=[];for(var kb=0;kb<=m;kb++)br.push(Math.max(0.008,rad0*(1-0.9*kb/m)));
      tube(B,bp,br,D<1?4:6,barkCol());
      for(var kt=2;kt<=m;kt++){
        var bd=bp[Math.min(m,kt+1)].clone().sub(bp[kt-1]).normalize(), qq=perp(bd,UP);
        if(niv>0&&kt%2===0&&kt<m){
          var sd=(kt%4===0)?1:-1;
          branche(bp[kt],bd.clone().multiplyScalar(0.5).addScaledVector(qq,sd*0.85).addScaledVector(UP,0.15).normalize(),len*0.45,5,rad0*0.45,niv-1);
        }
        if((niv===0||kt>=m-1)&&(D>=0.5||kt%2===0||kt===m))amas(bp[kt],bd,niv===0?1:0.95);
      }
      amas(bp[m],d,1.05);
    }
    // gros tronc court et noueux, deux maîtres-brins, branches larges et tortueuses
    var n=14;
    for(var st=0;st<2;st++){
      var Hs=H*(st===0?0.42:0.34+R()*0.06), a0=st*3.3+R()*0.6, dx=Math.cos(a0), dz=Math.sin(a0), pts=[], rad=[];
      for(i=0;i<=n;i++){
        var t=i/n;
        pts.push(new V(dx*t*t*0.2*H+Math.sin(t*3+s0+st*2)*0.08*H*t,t*Hs,dz*t*t*0.2*H+Math.cos(t*2.6+s0+st*2)*0.08*H*t));
        rad.push((0.3*(1-0.6*t)+0.03)*(st>0?0.78:1));
      }
      tube(B,pts,rad,D<1?6:9,barkCol());
      var nb=Math.max(3,Math.round(P.n*0.8));
      for(i=0;i<nb;i++){
        var t0=0.3+0.7*((i+R()*0.6)/nb), idx=Math.min(n-1,Math.floor(t0*n)), start=pts[idx].clone().lerp(pts[idx+1],t0*n-idx);
        var az=i*2.39996+R()*0.4+st*1.3, dh=new V(Math.cos(az),0,Math.sin(az)), up=(t0-0.3)/0.7, ph=1.05-0.3*up+(R()-0.5)*0.3;
        var dir0=dh.multiplyScalar(Math.sin(ph)).addScaledVector(UP,Math.cos(ph));
        branche(start,dir0,H*(0.55-0.12*up),8,0.11*(1-0.3*up),2);
      }
      amas(pts[n],UP.clone(),1.2);
    }
  }

  function buildAmbaville(P,R,B,L){
    var blanc=P.stade==='blanc', D=P.detail==null?1:P.detail, DS=Math.sqrt(D), i, k, H=1.6*P.size, s0=R()*6;
    var wood=C(blanc?'#6B5E52':'#5E5446'), wood2=C('#8A7C6A');
    var lv1=C(blanc?'#7F958C':'#6FA146'), lv2=C(blanc?'#CBD5D0':'#A9CC5E');
    var cream=C('#E9E3A6'), cream2=C('#D8D08A'), jaune=C('#F2D30F'), jaune2=C('#F7E24A'), coeur=C('#E1A31E');
    var ICO=new THREE.IcosahedronGeometry(1,0).attributes.position.array;
    function ball(c,r,col){var base=L.p.length/3;for(var j=0;j<ICO.length;j+=3){L.p.push(c.x+ICO[j]*r,c.y+ICO[j+1]*r,c.z+ICO[j+2]*r);L.c.push(col.r,col.g,col.b);L.i.push(base+j/3)}}
    function folio(pos,d,len,w,c1,c2){var q=perp(d,UP), uu=new V().crossVectors(d,q).normalize();leaf(L,pos,d,uu,len,w,c1,c2)}
    // touffe de feuilles étroites au bout d'un rameau
    function touffe(pos,dir){
      var ax=dir.clone().normalize(), q=perp(ax,UP), q2=new V().crossVectors(ax,q).normalize(), cnt=Math.max(4,Math.round((blanc?16:14)*DS)), a0=R()*6, gl=1/Math.sqrt(cnt/8);
      for(var j=0;j<cnt;j++){
        var an=a0+j*2.39996, sp=0.5+0.4*R(), d=ax.clone().multiplyScalar(0.55).addScaledVector(q,Math.cos(an)*sp).addScaledVector(q2,Math.sin(an)*sp).normalize();
        folio(pos,d,(blanc?0.2:0.22)*gl*(0.8+R()*0.4),(blanc?0.06:0.05)*gl,jit(lv1,R,0.1),jit(lv2,R,0.14));
      }
    }
    // grappe de fleurs : crème et menues (ambaville vert) ou grandes marguerites jaunes (ambaville blanc)
    function fleurs(pos,dir){
      var ax=dir.clone().normalize(), top=pos.clone().addScaledVector(ax,0.05);
      if(blanc){
        var nf=Math.max(2,Math.round(4*DS));
        for(var f=0;f<nf;f++){
          var c=top.clone().add(new V((R()-0.5)*0.12,(R()-0.2)*0.08,(R()-0.5)*0.12)), nrm=ax.clone().add(new V((R()-0.5)*0.5,0.3,(R()-0.5)*0.5)).normalize(), q=perp(nrm,UP), q2=new V().crossVectors(nrm,q).normalize(), np=D<0.5?5:8;
          for(var j=0;j<np;j++){var an=j/np*6.283, d=q.clone().multiplyScalar(Math.cos(an)).addScaledVector(q2,Math.sin(an)).addScaledVector(nrm,0.15).normalize();folio(c,d,0.075,0.03,jaune,jit(R()<0.5?jaune:jaune2,R,0.06))}
          if(D>=0.5)ball(c.clone().addScaledVector(nrm,0.006),0.022,coeur);
        }
      }else{
        var nb=Math.max(5,Math.round(14*D));
        for(var b=0;b<nb;b++){ball(top.clone().add(new V((R()-0.5)*0.22,(R()-0.3)*0.1,(R()-0.5)*0.22)),0.03,jit(R()<0.5?cream:cream2,R,0.06))}
      }
    }
    var ns=Math.max(7,Math.round(P.n*1.5));
    for(var st=0;st<ns;st++){
      var az=st*2.39996+R()*0.3, dh=new V(Math.cos(az),0,Math.sin(az)), ph=0.3+R()*0.55, hs=H*(0.7+R()*0.3), n=7, pts=[new V(dh.x*0.03,0,dh.z*0.03)], rad=[0.02];
      var p=pts[0].clone(), d=dh.clone().multiplyScalar(Math.sin(ph)).addScaledVector(UP,Math.cos(ph)).normalize();
      for(k=1;k<=n;k++){d.add(new V((R()-0.5)*0.25,0.05,(R()-0.5)*0.25)).normalize();p.addScaledVector(d,hs/n);pts.push(p.clone());rad.push(Math.max(0.004,0.02*(1-0.8*k/n)))}
      tube(B,pts,rad,D<1?3:5,function(){return (R()<0.2?wood2:wood).clone().offsetHSL(0,0,(R()-0.5)*0.06)});
      touffe(pts[n],d); fleurs(pts[n],d);
      var nbr=Math.max(4,Math.round(9*DS));
      for(i=0;i<nbr;i++){
        var t0=0.35+0.6*(i/nbr), idx=Math.min(n-1,Math.floor(t0*n)), sb=pts[idx].clone().lerp(pts[idx+1],t0*n-idx);
        var a2=az+(i%2?1:-1)*(0.5+R()*0.8), d2=new V(Math.cos(a2),0,Math.sin(a2)).multiplyScalar(0.8).addScaledVector(UP,0.55+R()*0.3).normalize(), bl=H*(0.3-0.1*t0), bp=[sb.clone()], pb=sb.clone();
        for(k=1;k<=3;k++){d2.add(new V((R()-0.5)*0.3,0.03,(R()-0.5)*0.3)).normalize();pb.addScaledVector(d2,bl/3);bp.push(pb.clone())}
        tube(B,bp,[0.009,0.007,0.005,0.003],3,function(){return wood.clone()});
        touffe(bp[3],d2); fleurs(bp[3],d2);
        if(D>=0.3)touffe(bp[2],d2);
      }
    }
  }

  // ---- Ajout du 11 déc. 2026 : filao, badamier, bananier, eucalyptus, jacquier, bambou ----
  var ICO2=new THREE.IcosahedronGeometry(1,0).attributes.position.array;
  function ball2(M,c,r,col,sy){
    var base=M.p.length/3;
    for(var j=0;j<ICO2.length;j+=3){M.p.push(c.x+ICO2[j]*r,c.y+ICO2[j+1]*r*(sy||1),c.z+ICO2[j+2]*r);M.c.push(col.r,col.g,col.b);M.i.push(base+j/3)}
  }
  function strip(M,pts,wid,c1,c2,up,fold){
    var n=pts.length,ids=[],i;
    for(i=0;i<n;i++){
      var t=pts[Math.min(n-1,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
      var side=new V().crossVectors(t,up).normalize(); if(side.lengthSq()<1e-4)side.set(1,0,0);
      var w=wid(i/(n-1)), col=c1.clone().lerp(c2,i/(n-1));
      if(fold){
        var nr=new V().crossVectors(side,t).normalize();if(nr.y<0)nr.negate();
        var fl=w*fold(i/(n-1)),cm=c1.clone().lerp(c2,i/(n-1)).offsetHSL(0,0,0.06);
        ids.push([addV(M,pts[i].clone().addScaledVector(side,w).addScaledVector(nr,fl),col),addV(M,pts[i].clone(),cm),addV(M,pts[i].clone().addScaledVector(side,-w).addScaledVector(nr,fl),col)]);
      }else ids.push([addV(M,pts[i].clone().addScaledVector(side,w),col),addV(M,pts[i].clone().addScaledVector(side,-w),col)]);
    }
    for(i=0;i<n-1;i++){
      if(fold){M.i.push(ids[i][0],ids[i][1],ids[i+1][0],ids[i][1],ids[i+1][1],ids[i+1][0],ids[i][1],ids[i][2],ids[i+1][1],ids[i][2],ids[i+1][2],ids[i+1][1])}
      else M.i.push(ids[i][0],ids[i][1],ids[i+1][0],ids[i][1],ids[i+1][1],ids[i+1][0])
    }
  }
  // ---- Lot B (11 déc. 2026) : feuille détaillée ----
  function prof(P,t){for(var i=1;i<P.length;i++)if(t<=P[i][0]){var a=P[i-1],b=P[i],f=(t-a[0])/Math.max(1e-6,b[0]-a[0]);f=f*f*(3-2*f);return a[1]+(b[1]-a[1])*f}return P[P.length-1][1]}
  var PROF={obovale:[[0,0],[0.15,0.17],[0.4,0.38],[0.68,0.5],[0.88,0.4],[1,0.03]],lanceole:[[0,0],[0.2,0.3],[0.45,0.5],[0.75,0.3],[1,0]],ovale:[[0,0.1],[0.3,0.45],[0.55,0.5],[0.85,0.28],[1,0]]};
  function leafPro(M,b,d,u,len,w,o){
    o=o||{};
    var P=o.prof||PROF.obovale,N=o.rows||9,pet=o.pet==null?0.12:o.pet,curl=o.curl==null?0.14:o.curl,tw=o.twist||0,arch=o.arch==null?0.08:o.arch,
        c1=o.c1,c2=o.c2,cv=o.vein||c1.clone().lerp(new THREE.Color('#E8F0B0'),0.55),cu=o.under||c1.clone().lerp(new THREE.Color('#BFD08A'),0.45),
        marg=o.margin||null,R=o.R||Math.random,spots=o.spots||0,rows=[],i;
    if(pet>0){var pe=b.clone().addScaledVector(d,len*pet),pc=new THREE.Color('#8A7A4A'),pu=u.clone().multiplyScalar(len*0.012);
      var p0=addV(M,b.clone().add(pu),pc),p1=addV(M,b.clone().sub(pu),pc),p2=addV(M,pe.clone().add(pu),pc),p3=addV(M,pe.clone().sub(pu),pc);M.i.push(p0,p1,p2,p1,p3,p2);b=pe;len=len*(1-pet)}
    for(i=0;i<=N;i++){
      var t=i/N,hw=prof(P,t)*w,uu=u.clone().applyAxisAngle(d,tw*t),nrm=new V().crossVectors(d,uu).normalize();
      var m=1;if(marg==='wavy')m=1+0.07*Math.sin(i*2.6);else if(marg==='dent')m=1+(i%2?0.09:-0.05);
      hw*=m;
      var ax=b.clone().addScaledVector(d,len*t).addScaledVector(nrm,-len*arch*Math.sin(t*3.1));
      var ce=c1.clone().lerp(c2,t),vc=cv.clone().lerp(ce,t*0.55),lat=(i%2)?cv.clone().lerp(ce,0.6):ce.clone();
      rows.push({c:ax,hw:hw,ce:ce,vc:vc,lat:lat,nrm:nrm,uu:uu});
    }
    function build(cols,flip){
      var ids=[];
      rows.forEach(function(r,i2){
        var cb=cols?cols(r,i2):null,ce=cb?cb.e:r.ce,vc=cb?cb.v:r.vc,la=cb?cb.l:r.lat;
        var up=flip?-1:1,sh=flip?-len*0.004:0;
        var cen=r.c.clone().addScaledVector(r.nrm,sh),
            L=cen.clone().addScaledVector(r.uu,r.hw).addScaledVector(r.nrm,r.hw*curl*up),
            Rr=cen.clone().addScaledVector(r.uu,-r.hw).addScaledVector(r.nrm,r.hw*curl*up),
            Lm=cen.clone().addScaledVector(r.uu,r.hw*0.5).addScaledVector(r.nrm,r.hw*curl*0.3*up),
            Rm=cen.clone().addScaledVector(r.uu,-r.hw*0.5).addScaledVector(r.nrm,r.hw*curl*0.3*up);
        var tp=spots&&R()<spots*0.15,tc=tp?ce.clone().lerp(new THREE.Color('#7A5A2A'),0.5):ce;
        ids.push([addV(M,L,tc),addV(M,Lm,la),addV(M,cen,vc),addV(M,Rm,i2%2?ce:la),addV(M,Rr,tp?ce:tc)]);
      });
      for(var j=0;j<N;j++)for(var k=0;k<4;k++){
        var a=ids[j][k],bb=ids[j][k+1],c=ids[j+1][k],dd=ids[j+1][k+1];
        if(flip)M.i.push(a,c,bb,bb,c,dd);else M.i.push(a,bb,c,bb,dd,c);
      }
    }
    build(null,false);
    if(o.under!==false)build(function(r){var e=cu.clone().lerp(r.ce,0.25);return{e:e,v:cv.clone().lerp(e,0.3),l:e}},true);
  }
  function compound(M,b,d,u,len,nf,o){
    var pc=new THREE.Color('#8A7A4A'),R=o.R,i,nrm=new V().crossVectors(d,u).normalize(),e=b.clone().addScaledVector(d,len);
    var w=u.clone().multiplyScalar(len*0.012);
    var a0=addV(M,b.clone().add(w),pc),a1=addV(M,b.clone().sub(w),pc),a2=addV(M,e.clone().add(w),pc),a3=addV(M,e.clone().sub(w),pc);M.i.push(a0,a1,a2,a1,a3,a2);
    for(i=0;i<nf;i++){
      var t=0.25+0.7*i/Math.max(1,nf-1),p=b.clone().addScaledVector(d,len*t),fl=len*0.34*(1-0.3*t);
      for(var s=-1;s<=1;s+=2){
        var dd=d.clone().multiplyScalar(0.35).addScaledVector(u,s*0.95).addScaledVector(nrm,0.1).normalize(),uu=new V().crossVectors(dd,nrm).normalize();
        leafPro(M,p,dd,uu,fl,fl*0.4,{prof:PROF.lanceole,rows:5,pet:0.05,c1:o.c1,c2:o.c2,R:R,margin:o.margin,under:false});
      }
    }
    leafPro(M,e,d,u,len*0.3,len*0.12,{prof:PROF.lanceole,rows:5,pet:0.05,c1:o.c1,c2:o.c2,R:R,under:false});
  }
  // ---- Badamier (Terminalia catappa) : constructeur dédié, 11 déc. 2026, d'après 16 photos ----
  function oLeaf(M,b,d,u,len,w,c1,c2){
    var nrm=new V().crossVectors(d,u).normalize(),T=[0.28,0.58,0.82],W=[0.20,0.50,0.40],i,L=[],R2=[];
    var a0=addV(M,b,c1);
    for(i=0;i<3;i++){
      var ax=b.clone().addScaledVector(d,len*T[i]).addScaledVector(nrm,-len*0.07*Math.sin(T[i]*3));
      var cc=c1.clone().lerp(c2,(i+1)/3);
      L.push(addV(M,ax.clone().addScaledVector(u,w*W[i]).addScaledVector(nrm,w*0.10),cc));
      R2.push(addV(M,ax.clone().addScaledVector(u,-w*W[i]).addScaledVector(nrm,w*0.10),cc));
    }
    var tip=addV(M,b.clone().addScaledVector(d,len).addScaledVector(nrm,-len*0.10),c2);
    M.i.push(a0,L[0],R2[0],L[0],L[1],R2[0],R2[0],L[1],R2[1],L[1],L[2],R2[1],R2[1],L[2],R2[2],L[2],tip,R2[2]);
  }
  function buildBadamier(P,R,B,L){
    var AGE=P.stade==='jeune'?0.42:(P.stade==='vieux'?1.18:1),JN=AGE<0.6,
        D=P.detail==null?1:P.detail,H=15*P.size*AGE,n=14,i,k,s0=R()*6,bark=C('#5E5045'),
        verts=['#4F8A2E','#5E9C34','#78AE3E'],clair=['#8DBE4A','#A6C84E'],rouges=['#C23B2A','#E0802E','#D9562E','#B8C24A'];
    var pts=[],rad=[];
    for(i=0;i<=n;i++){var t=i/n;pts.push(new V(Math.sin(t*2.2+s0)*0.05*H*t,t*H*0.78,Math.cos(t*1.7+s0)*0.05*H*t));rad.push(0.47*P.size*(JN?0.7:AGE)*(1-0.62*t)*(1+1.2*Math.exp(-t*12))+0.02)}
    tube(B,pts,rad,D<1?6:10,function(){return bark.clone().offsetHSL(0,0,(R()-0.5)*0.06)});
    if(!JN)racines(B,0.47*P.size*AGE,R,bark,AGE>1?8:6,H);noeuds(B,pts,rad,R,bark,6);
    function rosette(pos,dh,sc,fr){
      var nl=Math.max(3,Math.round(9*D)),a,az0=R()*6.283;
      for(var j=0;j<nl;j++){
        a=az0+j*2.39996;
        var ring=new V(Math.cos(a),0,Math.sin(a)),dd=dh.clone().multiplyScalar(0.55).addScaledVector(ring,0.95).addScaledVector(UP,0.5+0.4*R()).normalize();
        var uu=new V().crossVectors(dd,UP).normalize(),rouge=R()<0.3,
            cA=C(rouge?rouges[Math.floor(R()*4)]:verts[Math.floor(R()*3)]),cB=rouge?cA.clone().offsetHSL(0.02,0,0.08):C(clair[Math.floor(R()*2)]);
        var ll=1.45*sc*(0.8+R()*0.4);
        leafPro(L,pos.clone().addScaledVector(dd,0.02),dd,uu,ll,ll*0.62,{c1:jit(cA,R,0.1),c2:jit(cB,R,0.12),R:R,margin:'wavy',twist:(R()-0.5)*0.6,spots:rouge?0:0.5,pet:0.1,rows:D<0.3?3:(D<1?6:9)});
      }
      if(fr&&R()<0.45)epi(B,pos.clone().add(new V(0,0.05,0)),new V((R()-0.5)*0.6,1,(R()-0.5)*0.6),0.4+R()*0.2,R);
      if(fr&&R()<(P.fruits==null?0.6:P.fruits)){
        var fc=['#8FA05A','#C9B84A','#C8606A'][Math.floor(R()*3)],nf=3+Math.floor(R()*3);
        for(var f=0;f<nf;f++)ball2(B,pos.clone().add(new V((R()-0.5)*0.3,-0.04-R()*0.18,(R()-0.5)*0.3)),0.05*P.size+0.025,jit(C(fc),R,0.08),1.35);
      }
    }
    function branche(st,dh,len,r0,depth,tilt){
      var m=6,bp=[st.clone()],p=st.clone(),k2;
      for(k2=1;k2<=m;k2++){var pp=tilt-0.1*k2/m+0.12*(k2/m)*(k2/m);p.addScaledVector(dh.clone().multiplyScalar(Math.sin(pp)).addScaledVector(UP,Math.cos(pp)),len/m);bp.push(p.clone())}
      var br=[];for(k2=0;k2<=m;k2++)br.push(Math.max(0.012,r0*(1-0.8*k2/m)));
      tube(B,bp,br,D<1?4:6,function(){return bark.clone().offsetHSL(0,0,0.02)});
      if(depth>0){
        for(var s=0;s<2;s++){
          var ix=3+s*2,ang=(s?1:-1)*(0.7+R()*0.4),dd2=dh.clone().applyAxisAngle(UP,ang);
          branche(bp[ix],dd2,len*0.55,r0*0.5,depth-1,tilt+0.05);
        }
      }
      rosette(bp[m],dh,P.size*(JN?0.75:1),!JN);
      if(depth>0)rosette(bp[m-2],dh.clone().applyAxisAngle(UP,0.9),P.size*0.9,false);
    }
    var tiers=JN?3:5,per=Math.max(2,Math.round(P.n*0.45*Math.min(1,D+0.4)));
    for(i=0;i<tiers;i++){
      var up=i/(tiers-1),t0=0.42+0.58*up,idx=Math.min(n-1,Math.floor(t0*n)),st=pts[idx].clone().lerp(pts[idx+1],t0*n-idx);
      var bl=H*(0.55-0.25*up);
      for(k=0;k<per;k++){
        var az=i*0.6+k/per*6.283+R()*0.35,dh=new V(Math.cos(az),0,Math.sin(az));
        branche(st,dh,bl*(0.85+R()*0.3),0.16*P.size*(1-0.4*up),1,1.5-0.1*up);
      }
    }
    rosette(pts[n],UP.clone(),P.size*1.1,true);
    if(!JN)auSol(B,L,R,H*0.35,AGE>1?42:30,'#C8606A');
  }
  var ARBRES2={
    filao:{H:13,r0:0.16,lean:0.05,flare:0.5,b0:0.22,nb:2.2,pitch:1.25,pitchUp:0.2,bl:0.34,conic:1,k0:0.25,droop:0.35,mode:'hang',count:30,len:0.34,w:0.012,bark:'#6A5A4C',a:'#4A6A45',b:'#7E9A66'},
    badamier:{H:9,r0:0.22,lean:0.05,flare:1.1,b0:0.3,nb:2.2,pitch:1.5,pitchUp:0.1,bl:0.75,tiers:1,k0:0.72,droop:0.03,mode:'tuft',count:11,len:0.34,w:0.19,bark:'#7A6A5A',a:'#4F8A2E',b:'#8DBE4A',rouge:0.28,fruit2:1},
    eucalyptus:{H:18,r0:0.22,lean:0.03,flare:0.3,b0:0.55,nb:1.2,pitch:0.8,pitchUp:0.2,bl:0.3,k0:0.4,droop:0.2,mode:'hang',count:22,len:0.3,w:0.05,bark:'#BDB3A2',a:'#5F7F4C',b:'#97B07C',peel:1},
    jacquier:{H:11,r0:0.24,lean:0.04,flare:0.5,b0:0.28,nb:1.8,pitch:1.1,pitchUp:0.25,bl:0.46,round:1,k0:0.35,droop:0.06,mode:'tuft',count:20,len:0.24,w:0.11,bark:'#5C4A3C',a:'#2F5E2E',b:'#5C8E3E',fruit:1}
  };
  // ---- Lot D (11 déc. 2026) : fleurs, épis, pompons, feuilles et fruits tombés ----
  function epi(B,pos,dir,len,R){
    var pts=[],i,n=6,d=dir.clone().normalize();
    for(i=0;i<=n;i++)pts.push(pos.clone().addScaledVector(d,len*i/n).add(new V(0,Math.sin(i*0.9)*0.01,0)));
    tube(B,pts,[0.01,0.009,0.008,0.007,0.006,0.005,0.004],4,function(){return C('#B8B07A')});
    for(i=1;i<=n;i++)for(var s=0;s<2;s++)ball2(B,pts[i].clone().add(new V((R()-0.5)*0.07,(R()-0.5)*0.05,(R()-0.5)*0.07)),0.026,jit(C(R()<0.5?'#F3EBC8':'#E9E2B0'),R,0.05),1);
  }
  function pompon(B,pos,R){
    ball2(B,pos,0.03,C('#8A7A4A'),0.8);
    for(var j=0;j<8;j++)ball2(B,pos.clone().add(new V((R()-0.5)*0.09,0.02+R()*0.05,(R()-0.5)*0.09)),0.026,jit(C('#F6F2E4'),R,0.04),1);
  }
  function auSol(B,L,R,r,n,fc,pal){
    for(var i=0;i<n;i++){
      var a=R()*6.2832,rr=r*(0.4+R()*1.3),p=new V(Math.cos(a)*rr,0.012,Math.sin(a)*rr),b2=R()*6.2832,d=new V(Math.cos(b2),0.04,Math.sin(b2)).normalize();
      var u=new V().crossVectors(UP,d).normalize(),cs=pal||['#8A4A2A','#B5652E','#A33A28','#7A6A3A'],c=C(cs[Math.floor(R()*4)]);
      leafLite(L,p,d,u,0.45+R()*0.3,0.28,c,c.clone().offsetHSL(0.01,0,0.05));
    }
    if(fc)for(var j=0;j<Math.max(2,Math.round(n/6));j++){var a3=R()*6.2832,r3=r*(0.5+R()*0.9);ball2(B,new V(Math.cos(a3)*r3,0.04,Math.sin(a3)*r3),0.05,jit(C(fc),R,0.08),1.35)}
  }
  // ---- Lot E (11 déc. 2026) : niveaux de détail, forêt instanciée, export GLB, budget de triangles ----
  function tris(){var n=0;for(var i=0;i<arguments.length;i++)n+=arguments[i].i.length/3;return Math.round(n)}
  function lodMake(make,size){
    var lod=new THREE.LOD();
    [[1,0],[0.5,45],[0.2,110]].forEach(function(a){var g=new THREE.Group(),r=make(a[0]);g.add(r.B);g.add(r.L);lod.addLevel(g,a[1]*(size||1))});
    return lod;
  }
  function foret(group,n,R,area){
    var mats=[],i,d=new THREE.Object3D(),out=new THREE.Group();
    for(i=0;i<n;i++){d.position.set((R()-0.5)*area,0,(R()-0.5)*area);var s=0.7+R()*0.6;d.scale.set(s,s*(0.85+R()*0.3),s);d.rotation.y=R()*6.2832;d.updateMatrix();mats.push(d.matrix.clone())}
    group.children.forEach(function(m){var im=new THREE.InstancedMesh(m.geometry,m.material,n);for(var j=0;j<n;j++)im.setMatrixAt(j,mats[j]);im.instanceMatrix.needsUpdate=true;out.add(im)});
    return out;
  }
  function glb(meshes){
    var bins=[],views=[],acc=[],prims=[],off=0;
    function push(ta,target,count,type,ctype,minmax){
      var bytes=new Uint8Array(ta.buffer,ta.byteOffset,ta.byteLength),pad=(4-bytes.length%4)%4,b=new Uint8Array(bytes.length+pad);b.set(bytes);bins.push(b);
      views.push({buffer:0,byteOffset:off,byteLength:bytes.length,target:target});off+=b.length;
      var a={bufferView:views.length-1,componentType:ctype,count:count,type:type};if(minmax){a.min=minmax[0];a.max=minmax[1]}acc.push(a);return acc.length-1;
    }
    meshes.forEach(function(m){
      var g=m.geometry,p=g.attributes.position,c=g.attributes.color,ix=g.index,mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9],i;
      for(i=0;i<p.count;i++)for(var k=0;k<3;k++){var v=p.getComponent?p.getComponent(i,k):p.array[i*3+k];if(v<mn[k])mn[k]=v;if(v>mx[k])mx[k]=v}
      var pa=push(new Float32Array(p.array),34962,p.count,'VEC3',5126,[mn,mx]),ca=push(new Float32Array(c.array),34962,c.count,'VEC3',5126),ia=push(new Uint32Array(ix.array),34963,ix.count,'SCALAR',5125);
      prims.push({primitives:[{attributes:{POSITION:pa,COLOR_0:ca},indices:ia,material:0}]});
    });
    var total=off,json=JSON.stringify({asset:{version:'2.0',generator:'KwFX Plantes 3D'},scene:0,scenes:[{nodes:prims.map(function(_,i){return i})}],nodes:prims.map(function(_,i){return {mesh:i}}),meshes:prims,materials:[{doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:1}}],accessors:acc,bufferViews:views,buffers:[{byteLength:total}]});
    while(json.length%4)json+=' ';
    var jb=new TextEncoder().encode(json),buf=new ArrayBuffer(12+8+jb.length+8+total),dv=new DataView(buf),u8=new Uint8Array(buf),pos=0;
    dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,buf.byteLength,true);
    dv.setUint32(12,jb.length,true);dv.setUint32(16,0x4E4F534A,true);u8.set(jb,20);pos=20+jb.length;
    dv.setUint32(pos,total,true);dv.setUint32(pos+4,0x004E4942,true);pos+=8;bins.forEach(function(b){u8.set(b,pos);pos+=b.length});
    return buf;
  }
  buildArbre2.outils={tris:tris,lodMake:lodMake,foret:foret,glb:glb,vent:ventRegler,imageDeLoin:imageDeLoin};
  // ---- Lot E : bouton « Exporter .glb » et budget de triangles dans l'onglet ----
  var derniers=[],tmUI=null;
  function noteMesh(m){
    var t=Date.now();if(!derniers.length||t-derniers[derniers.length-1].t>150)derniers=[];
    derniers.push({m:m,t:t});clearTimeout(tmUI);tmUI=setTimeout(majUI,150);
  }
  function majUI(){
    var host=typeof document!=='undefined'&&document.getElementById('plantes3d');if(!host||!derniers.length)return;
    var bar=document.getElementById('p3-outils');
    if(!bar){
      bar=document.createElement('div');bar.id='p3-outils';bar.style.cssText='margin:10px 0;padding:8px 10px;border:1px solid #d9d2bf;border-radius:8px;background:#fbf8ef;display:flex;gap:12px;align-items:center;flex-wrap:wrap;font-size:14px';
      var sp=document.createElement('span');sp.id='p3-tris';bar.appendChild(sp);
      var bt=document.createElement('button');bt.type='button';bt.textContent='Exporter .glb';bt.style.cssText='padding:6px 12px;border-radius:6px;border:1px solid #8aa66a;background:#e8f1dc;font-size:14px';
      bt.onclick=function(){
        try{
          var ms=derniers.map(function(d){return d.m}),buf=glb(ms),a=document.createElement('a');
          a.href=URL.createObjectURL(new Blob([buf],{type:'model/gltf-binary'}));a.download='plante-3d.glb';document.body.appendChild(a);a.click();a.remove();
        }catch(e){document.getElementById('p3-tris').textContent='Export impossible : '+e.message}
      };
      bar.appendChild(bt);
      var lv=document.createElement('label');lv.style.cssText='display:flex;gap:6px;align-items:center';lv.appendChild(document.createTextNode('Vent'));
      var rg=document.createElement('input');rg.type='range';rg.min='0';rg.max='1';rg.step='0.05';rg.value='0';rg.oninput=function(){ventRegler(parseFloat(rg.value))};lv.appendChild(rg);bar.appendChild(lv);
      host.appendChild(bar);
    }
    var n=0;derniers.forEach(function(d){n+=d.m.geometry.index.count/3});
    document.getElementById('p3-tris').textContent='Triangles : '+Math.round(n).toLocaleString('fr-FR')+(n>60000?' (lourd pour un téléphone)':'');
  }
  // ---- Lot E, suite (11 déc. 2026) : vent sur les troncs et feuillages, image de loin ----
  var VENT={t:{value:0},v:{value:0}},ventBoucle=false;
  function ventRegler(v){
    VENT.v.value=v;
    if(v>0&&!ventBoucle&&typeof requestAnimationFrame!=='undefined'){ventBoucle=true;(function b(){VENT.t.value=performance.now()/1000;if(VENT.v.value>0)requestAnimationFrame(b);else ventBoucle=false})()}
  }
  function ventMat(mat){
    mat.onBeforeCompile=function(sh){
      sh.uniforms.uT=VENT.t;sh.uniforms.uV=VENT.v;
      sh.vertexShader=sh.vertexShader.replace('void main() {','uniform float uT;uniform float uV;\nvoid main() {').replace('#include <begin_vertex>','vec3 transformed=vec3(position);float hh=max(position.y,0.0);float sw=sin(uT*1.4+position.x*0.35+position.z*0.3)*uV*0.0011*hh*hh;transformed.x+=sw;transformed.z+=sw*0.6;');
    };
    return mat;
  }
  function imageDeLoin(renderer,obj,px){
    px=px||256;
    var bb=new THREE.Box3().setFromObject(obj),c=bb.getCenter(new THREE.Vector3()),sz=bb.getSize(new THREE.Vector3()),w=Math.max(sz.x,sz.z)*1.05,h=sz.y*1.05;
    var rt=new THREE.WebGLRenderTarget(px,Math.max(32,Math.round(px*h/w)));
    var cam=new THREE.OrthographicCamera(-w/2,w/2,h/2,-h/2,0.1,sz.z+sz.x+50);cam.position.set(c.x,c.y,c.z+sz.z+20);cam.lookAt(c);
    var sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x6a7a5a,0.9));var dl=new THREE.DirectionalLight(0xfff2d8,0.9);dl.position.set(4,8,5);sc.add(dl);sc.add(obj);
    var oc=new THREE.Color(),oa=renderer.getClearAlpha();renderer.getClearColor(oc);renderer.setClearColor(0x000000,0);
    renderer.setRenderTarget(rt);renderer.clear();renderer.render(sc,cam);renderer.setRenderTarget(null);renderer.setClearColor(oc,oa);sc.remove(obj);
    var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:rt.texture,transparent:true,alphaTest:0.4,side:THREE.DoubleSide}));
    m.position.set(c.x,c.y,c.z);return m;
  }
  function racines(B,r0,R,bark,nr,H){
    for(var q=0;q<nr;q++){
      var a=q/nr*6.2832+R()*0.5,ca=Math.cos(a),sa=Math.sin(a),L=r0*(3.6+R()*1.4);
      var pts=[new V(ca*r0*0.4,r0*3.6,sa*r0*0.4),new V(ca*r0*1.6,r0*1.2,sa*r0*1.6),new V(ca*L,0.0,sa*L)];
      tube(B,pts,[r0*0.75,r0*0.45,r0*0.14],5,function(){return bark.clone().offsetHSL(0,0,-0.03)});
    }
  }
  function noeuds(B,pts,rad,R,bark,nk){
    for(var q=0;q<nk;q++){var i=1+Math.floor(R()*(pts.length*0.6)),a=R()*6.2832,r=rad[i];
      ball2(B,pts[i].clone().add(new V(Math.cos(a)*r,0,Math.sin(a)*r)),r*0.35+0.01,bark.clone().offsetHSL(0,0,-0.08),0.8)}
  }
  // ---- Filao (11 déc. 2026) : refait d'après 8 photos (Casuarina equisetifolia) ----
  function buildFilao(P,R,B,L){
    var AGE=P.stade==='jeune'?0.45:(P.stade==='vieux'?1.2:1),D=P.detail==null?1:P.detail,H=14*P.size*AGE,n=16,i,k,m=6,s0=R()*6,
        bark=C('#9A7C6C'),streak=C('#B8A495'),ta=C('#6F8F55'),tb=C('#B9C47E'),nt=(AGE>0.6&&R()<0.4)?2:1,r0=0.2*P.size*AGE;
    function feuillage(pos,out,cnt,sz){
      for(var c=0;c<cnt;c++){
        var d=new V((R()-0.5)*0.9+out.x*0.35,-0.5-R()*0.7,(R()-0.5)*0.9+out.z*0.35).normalize();
        if(R()<0.15)d=new V((R()-0.5)*0.8,0.5+R()*0.4,(R()-0.5)*0.8).normalize();
        var q=perp(d,UP),uu=new V().crossVectors(d,q).normalize(),f=R();
        leaf(L,pos,d,uu,sz*(0.6+R()*0.7),0.045*P.size+0.012,jit(C(f<0.5?'#6F8F55':'#8DA466'),R,0.1),jit(tb,R,0.12));
      }
    }
    for(var s=0;s<nt;s++){
      var sx=nt>1?(s?1:-1)*0.5*P.size*AGE:0,lean=(R()-0.5)*0.16*H,lz=(R()-0.5)*0.12*H,pts=[],rad=[];
      for(i=0;i<=n;i++){var t=i/n;pts.push(new V(sx+lean*t*t+Math.sin(t*4+s0+s)*0.03*H*t,t*H*(s?0.9:1),lz*t*t+Math.cos(t*3+s0)*0.03*H*t));rad.push(r0*(nt>1?0.75:1)*(1-0.7*t)*(1+0.6*Math.exp(-t*12))+0.012)}
      tube(B,pts,rad,D<1?5:9,function(t,kk){return (Math.sin(t*14+kk*1.9+s0)>0.5?streak:bark).clone().offsetHSL(0,0,(R()-0.5)*0.05)});
      if(s===0&&AGE>0.6)racines(B,r0,R,bark,7,H);
      var nb=Math.max(8,Math.round(P.n*1.8*(AGE<0.6?0.6:1)/nt));
      for(i=0;i<nb;i++){
        var up=(i+R()*0.6)/nb,t1=0.32+0.65*up,idx=Math.min(n-1,Math.floor(t1*n)),st=pts[idx].clone().lerp(pts[idx+1],t1*n-idx),
            az=i*2.39996+R()*0.4,dh=new V(Math.cos(az),0,Math.sin(az)),bl=H*(0.3*(1-0.55*up)+0.07)*(0.8+0.4*R()),
            ph=1.25-0.65*up+(R()-0.5)*0.3,bp=[st.clone()],p=st.clone(),br=[];
        for(k=1;k<=m;k++){var pp=ph-0.35*(k/m)+0.15*(k/m)*(k/m);p.addScaledVector(dh.clone().multiplyScalar(Math.sin(pp)).addScaledVector(UP,Math.cos(pp)),bl/m);bp.push(p.clone())}
        for(k=0;k<=m;k++)br.push(Math.max(0.008,r0*0.34*(1-k/m)));
        tube(B,bp,br,D<1?3:5,function(){return bark.clone().offsetHSL(0,0,-0.03)});
        for(k=2;k<=m;k++)feuillage(bp[k],dh,Math.max(6,Math.round(28*D)),1.7*P.size*(AGE<0.6?0.6:1));
      }
      feuillage(pts[n],UP.clone(),Math.max(8,Math.round(34*D)),1.5*P.size);
    }
    auSol(B,L,R,H*0.2,6,null,['#8A6A4A','#7A5A3A','#9A7A52','#6B5A3C']);
  }
  function buildEucalyptus(P,R,B,L){
    var jeune=P.stade==='jeune',AGE=jeune?0.35:(P.stade==='vieux'?1.25:1),D=P.detail==null?1:P.detail,H=20*P.size*AGE,n=14,m=6,i,k,j,
        rugueux=C('#6E5F52'),rug2=C('#85756A'),lisse=C('#DAD5C6'),lisse2=C('#B7B5AB'),orange=C('#C98A5A'),
        r0=(jeune?0.06:0.42)*P.size*Math.pow(AGE,0.85),s0=R()*6,fork=jeune?1.2:(0.44+0.08*R()),zr=jeune?0:(P.stade==='vieux'?0.2:0.1),
        nl=jeune?1:(P.stade==='vieux'?5:4);
    function tuft(pos,out,cnt,sz){
      for(var c=0;c<cnt;c++){
        var d=new V((R()-0.5)*0.9+out.x*0.5,-0.55-R()*0.6,(R()-0.5)*0.9+out.z*0.5).normalize(),q=perp(d,UP),uu=new V().crossVectors(d,q).normalize();
        leaf(L,pos,d,uu,sz*(0.7+R()*0.6),0.05*P.size+0.015,jit(C(R()<0.5?'#6C8E64':'#7E9E72'),R,0.1),jit(C('#A9C096'),R,0.1));
      }
    }
    var tp=[],tr=[],lx=(R()-0.5)*0.06*H,lz=(R()-0.5)*0.06*H;
    var nh=jeune?n:Math.round(n*fork);
    for(i=0;i<=nh;i++){var t=i/nh,hh=(jeune?H:H*fork)*t;tp.push(new V(lx*t*t+Math.sin(t*3+s0)*0.012*H*t,hh,lz*t*t));tr.push(r0*(1-(jeune?0.7:0.22)*t)*(1+0.55*Math.exp(-t*9))+0.01)}
    tube(B,tp,tr,D<1?6:10,function(t,kk){
      var v=Math.sin(t*23+kk*1.7+s0)+Math.sin(t*7+kk*0.9);
      if(!jeune&&t<zr/Math.max(0.01,fork))return (kk%2?rugueux:rug2).clone().offsetHSL(0,0,(R()-0.5)*0.06);
      return (v>1.2?orange:(v>0?lisse:lisse2)).clone().offsetHSL(0,0,(R()-0.5)*0.04)});
    if(!jeune)racines(B,r0*0.9,R,rugueux,6,H);
    if(!jeune&&D>=0.3){
      var nf=Math.round(22*D);
      for(i=0;i<nf;i++){
        var tt=0.12+0.8*R(),ix=Math.min(nh-1,Math.floor(tt*nh)),nd=tp[ix].clone().lerp(tp[ix+1],tt*nh-ix),az=R()*6.2832,out=new V(Math.cos(az),0.3,Math.sin(az)).normalize(),uu=perp(out,UP),rr=tr[ix]||0.2;
        leaf(L,nd.clone().addScaledVector(out,rr*0.95),out,uu,(0.5+0.6*R())*P.size,0.12*P.size,jit(R()<0.5?lisse:orange,R,0.06),jit(lisse2,R,0.08));
      }
    }
    var top=tp[tp.length-1].clone(),limbs=[];
    if(jeune){limbs.push({st:top,dir:UP.clone(),len:H*0.25,r:tr[tr.length-1]})}
    else for(j=0;j<nl;j++){var az2=j*(6.2832/nl)+R()*0.8;limbs.push({st:top.clone(),dir:new V(Math.cos(az2)*(0.6+0.5*R()),1,Math.sin(az2)*(0.6+0.5*R())).normalize(),len:H*(1-fork)*(0.8+0.4*R()),r:tr[tr.length-1]*0.62})}
    limbs.forEach(function(lb,li){
      var pts=[lb.st.clone()],rad=[lb.r],p=lb.st.clone(),dd=lb.dir.clone(),side=perp(dd,UP),ns=10;
      for(k=1;k<=ns;k++){dd=dd.clone().addScaledVector(side,(R()-0.5)*0.12).addScaledVector(UP,0.02).normalize();p.addScaledVector(dd,lb.len/ns);pts.push(p.clone());rad.push(Math.max(0.02,lb.r*(1-0.8*k/ns)))}
      tube(B,pts,rad,D<1?5:8,function(t,kk){return (kk%3?lisse:lisse2).clone().offsetHSL(0,0,(R()-0.5)*0.04)});
      var nb=jeune?7:Math.max(9,Math.round(P.n*2.2/nl));
      for(i=0;i<nb;i++){
        var up=(i+R()*0.6)/nb,t1=0.3+0.7*up,ix2=Math.min(ns-1,Math.floor(t1*ns)),st=pts[ix2].clone().lerp(pts[ix2+1],t1*ns-ix2),
            az=i*2.39996+R()*0.5+li,dh=new V(Math.cos(az),0,Math.sin(az)),bl=lb.len*(0.4*(1-0.5*up)+0.12)*(0.8+0.4*R()),
            ph=1.2-0.55*up+(R()-0.5)*0.35,bp=[st.clone()],q2=st.clone(),br=[],sd2=perp(dh,UP);
        for(k=1;k<=m;k++){var pp=ph-0.35*(k/m)+0.12*(k/m)*(k/m);q2.addScaledVector(dh.clone().multiplyScalar(Math.sin(pp)).addScaledVector(UP,Math.cos(pp)).addScaledVector(sd2,(R()-0.5)*0.3),bl/m);bp.push(q2.clone())}
        for(k=0;k<=m;k++)br.push(Math.max(0.012,lb.r*0.28*(1-k/m)));
        tube(B,bp,br,D<1?3:5,function(){return lisse2.clone().offsetHSL(0,0,(R()-0.5)*0.05)});
        for(k=m-3;k<=m;k++)tuft(bp[k],dh,Math.max(6,Math.round((jeune?12:30)*D)),(jeune?0.8:1.7)*P.size);
        if(!jeune&&D>=0.3&&R()<0.4)pompon(B,bp[m].clone().add(new V(0,-0.1,0)),R);
      }
      tuft(pts[pts.length-1],lb.dir,Math.max(8,Math.round(24*D)),(jeune?0.9:1.6)*P.size);
    });
    auSol(B,L,R,H*0.25,10,null,['#A89B7A','#8E7F62','#B6A888','#7A6C52']);
  }
  function buildJacquier(P,R,B,L){
    var jeune=P.stade==='jeune',AGE=jeune?0.4:(P.stade==='vieux'?1.25:1),D=P.detail==null?1:P.detail,rows=D<0.3?3:(D<1?6:8),
        H=11*P.size*AGE,n=12,m=6,i,k,j,fr=P.fruits==null?0.6:P.fruits,
        ecorce=[C('#7A6A58'),C('#8E8070'),C('#5C4A3C')],lich=C('#B7B8A6'),
        vert=['#2A5A2B','#336631','#3C7236'],clair=['#B8D048','#9CC04A'],
        r0=(jeune?0.045:0.3)*P.size*Math.pow(AGE,0.8),s0=R()*6,hf=jeune?H:H*0.6,
        fcol=['#8EA23C','#A5AB3E','#7F9436','#9A9A3A','#8A7A32'];
    function feuille(pos,dd,ll,nouv){
      var uu=perp(dd,UP);
      leafPro(L,pos,dd,uu,ll,ll*0.5,{c1:jit(C(nouv?clair[Math.floor(R()*2)]:vert[Math.floor(R()*3)]),R,0.08),c2:jit(C(nouv?'#D4E27A':'#5E9442'),R,0.08),
        R:R,twist:(R()-0.5)*0.4,pet:0.1,rows:rows,prof:PROF.obovale,arch:0.1,curl:0.1,under:C('#8DB070')});
    }
    function fruit(pos,sz,dirOut){
      var c=C(fcol[Math.floor(R()*5)]),L2=sz*(1.7+0.5*R());
      var ctr=pos.clone().addScaledVector(dirOut,sz*0.8);ctr.y-=L2*0.55;
      ball2(B,ctr,sz,jit(c,R,0.05),L2/sz);
      if(D>=0.3)for(var q=0;q<9;q++){var a=R()*6.2832,h=(R()-0.5)*1.6;ball2(B,ctr.clone().add(new V(Math.cos(a)*sz*0.9,h*L2*0.8,Math.sin(a)*sz*0.9)),sz*0.2,jit(c.clone().offsetHSL(0,0,0.06),R,0.06),1)}
      tube(B,[pos.clone(),pos.clone().addScaledVector(dirOut,sz*0.5).add(new V(0,-0.04,0))],[0.03*P.size+0.01,0.026*P.size+0.01],4,function(){return C('#6A5A3A')});
    }
    var tp=[],tr=[],lx=(R()-0.5)*0.08*H,lz=(R()-0.5)*0.08*H;
    for(i=0;i<=n;i++){var t=i/n;tp.push(new V(lx*t*t+Math.sin(t*3+s0)*0.02*H*t,hf*t,lz*t*t+Math.cos(t*2.5+s0)*0.02*H*t));tr.push(r0*(1-0.55*t)*(1+0.6*Math.exp(-t*9))+0.012)}
    tube(B,tp,tr,D<1?6:10,function(t,kk){var v=Math.sin(t*19+kk*2.3+s0)+Math.sin(t*6+kk);return (v>1.1?lich:ecorce[(kk+Math.floor(t*9))%3]).clone().offsetHSL(0,0,(R()-0.5)*0.05)});
    if(!jeune){racines(B,r0,R,ecorce[2],7,H);if(D>=0.3)noeuds(B,tp,tr,R,ecorce[2],6)}
    var nl=jeune?5:Math.max(10,Math.round(P.n*1.7));
    function trunkAt(t){var ix=Math.min(n-1,Math.floor(t*n));return {p:tp[ix].clone().lerp(tp[ix+1],t*n-ix),r:tr[ix]}}
    if(!jeune&&fr>0){
      var nf=Math.round(10*fr)+2;
      for(i=0;i<nf;i++){var tt=0.08+0.6*R(),tk=trunkAt(tt),az=R()*6.2832,out=new V(Math.cos(az),0,Math.sin(az));fruit(tk.p.clone().addScaledVector(out,tk.r*0.95),(0.2+0.08*R())*P.size,out)}
    }
    for(j=0;j<nl;j++){
      var up=(j+0.4)/nl,t1=jeune?0.35+0.6*up:0.25+0.7*up,tk2=trunkAt(t1),az2=j*2.39996+R()*0.5,dh=new V(Math.cos(az2),0,Math.sin(az2)),
          bl=H*(jeune?0.28:0.5)*(1-0.4*up)*(0.8+0.4*R()),pts=[tk2.p.clone()],rad=[tk2.r*0.6],p=tk2.p.clone(),dd=dh.clone().addScaledVector(UP,0.35).normalize(),sd=perp(dh,UP),ns=8;
      for(k=1;k<=ns;k++){dd=dd.clone().addScaledVector(sd,(R()-0.5)*0.25).addScaledVector(UP,(k<4?0.04:0.07)-0.02).normalize();p.addScaledVector(dd,bl/ns);pts.push(p.clone());rad.push(Math.max(0.025,tk2.r*0.55*(1-0.85*k/ns)))}
      tube(B,pts,rad,D<1?4:7,function(t,kk){return ecorce[kk%2].clone().offsetHSL(0,0,(R()-0.5)*0.05)});
      if(!jeune&&fr>0)for(i=0;i<Math.round(3*fr);i++){var tj=0.15+0.5*R(),ij=Math.min(ns-1,Math.floor(tj*ns)),pj=pts[ij].clone().lerp(pts[ij+1],tj*ns-ij);fruit(pj.clone().add(new V(0,-(rad[ij]||0.05)*0.9,0)),(0.19+0.07*R())*P.size,new V(0,-0.2,0).add(dh.clone().multiplyScalar(0.1)).normalize())}
      var nt=jeune?4:Math.max(6,Math.round(P.n*1.1));
      for(i=0;i<nt;i++){
        var u=0.4+0.6*i/nt,ix3=Math.min(ns-1,Math.floor(u*ns)),sp=pts[ix3].clone().lerp(pts[ix3+1],u*ns-ix3),tl=bl*0.3*(1-0.4*u),
            td=dd.clone().addScaledVector(perp(dd,UP),(R()-0.5)*1.4).addScaledVector(UP,0.15).normalize(),tp2=[sp.clone()],c2=sp.clone();
        for(k=1;k<=3;k++){c2.addScaledVector(td,tl/3);tp2.push(c2.clone())}
        tube(B,tp2,[0.03,0.024,0.018,0.012],3,function(){return ecorce[1].clone()});
        var nlf=Math.max(6,Math.round((jeune?8:20)*D));
        for(k=0;k<nlf;k++){
          var d3=new V((R()-0.5)*1.6,0.1+R()*0.6,(R()-0.5)*1.6).addScaledVector(td,0.9).normalize();
          feuille(c2.clone().addScaledVector(td,-R()*tl*0.4),d3,P.size*(jeune?0.5:0.85)*(0.8+0.4*R()),R()<0.14);
        }
      }
    }
    auSol(B,L,R,H*0.25,fr>0.3&&!jeune?9:4,'#B0A442');
  }
  function buildRempart(P,R,B,L){
    var jeune=P.stade==='jeune',AGE=jeune?0.2:(P.stade==='vieux'?1.25:1),D=P.detail==null?1:P.detail,rows=D<0.3?3:(D<1?6:8),
        H=8*P.size*AGE,n=14,m=6,i,k,s,fr=P.fruits==null?0.6:P.fruits,
        bk=[C('#6E4A3C'),C('#7A5446'),C('#5A4034')],mousse=C('#667A38'),lich=C('#AEB1A0'),gris=C('#B9B2A4'),
        vert=['#4F7A38','#5E8C3E','#456E34'],rouge=['#C0583C','#D98A5A','#B8483A'],rose=['#E0607A','#D9506A','#E87A8C'],
        nt=jeune?1:(R()<0.5?1:2),r0=(jeune?0.03:0.28)*P.size*Math.pow(AGE,0.8),s0=R()*6;
    function feuille(pos,dd,ll,nouv){
      var uu=perp(dd,UP);
      leafPro(L,pos,dd,uu,ll,ll*0.4,{c1:jit(C(nouv?rouge[Math.floor(R()*3)]:vert[Math.floor(R()*3)]),R,0.08),c2:jit(C(nouv?'#E6A878':'#7FAA52'),R,0.08),
        R:R,twist:(R()-0.5)*0.4,pet:0.07,rows:rows,prof:PROF.lanceole,arch:0.2,curl:0.1,under:C('#8FB070')});
    }
    function grappe(pos){
      var len=(0.8+0.5*R())*P.size,ph=R()*6,pts=[],rad=[];
      for(var q=0;q<=6;q++){var u=q/6;pts.push(pos.clone().add(new V(Math.sin(u*2+ph)*0.03,-u*len*0.8+0.05*u,Math.cos(u*2+ph)*0.03)));rad.push(0.008*(1-0.4*u)+0.003)}
      tube(B,pts,rad,3,function(){return C('#B4463C')});
      if(D>=0.3)for(var q2=1;q2<=6;q2++){var cl=C(rose[Math.floor(R()*3)]);ball2(B,pts[q2].clone().add(new V((R()-0.5)*0.06,-0.04,(R()-0.5)*0.06)),0.05*P.size+0.015,jit(cl,R,0.06),1.35)}
    }
    for(s=0;s<nt;s++){
      var sx=nt>1?(s?1:-1)*0.3*r0*2:0,hs=H*(s?0.8:1),lx=(R()<0.5?-1:1)*(0.28+0.2*R())*H,lz=(R()-0.5)*0.3*H,ph0=R()*6,pts=[],rad=[];
      for(i=0;i<=n;i++){var t=i/n;pts.push(new V(sx+lx*t*t+Math.sin(t*5+ph0)*0.09*H*t,t*hs*0.8,lz*t*t+Math.cos(t*4+ph0)*0.09*H*t));rad.push(r0*(nt>1?0.85:1)*(1-0.6*t)*(1+0.5*Math.exp(-t*9))+0.01)}
      tube(B,pts,rad,D<1?5:9,function(t,kk){var v=Math.sin(t*20+kk*2.2+s)+Math.sin(t*6+kk*0.8);return (v>1.15?mousse:(v>0.7?lich:bk[(kk+Math.floor(t*10))%3])).clone().offsetHSL(0,0,(R()-0.5)*0.05)});
      if(!jeune)racines(B,r0,R,bk[2],5,H);
      if(!jeune&&D>=0.3)noeuds(B,pts,rad,R,bk[2],5);
      var nb=jeune?7:Math.max(9,Math.round(P.n*1.8/nt));
      for(i=0;i<nb;i++){
        var up=(i+R()*0.6)/nb,t1=(jeune?0.25:0.3)+0.7*up,idx=Math.min(n-1,Math.floor(t1*n)),st=pts[idx].clone().lerp(pts[idx+1],t1*n-idx),
            az=i*2.39996+R()*0.5+s,dh=new V(Math.cos(az),0,Math.sin(az)),bl=hs*(0.42*(1-0.45*up)+0.1)*(0.8+0.4*R()),
            ph=(jeune?0.7:1.3)-0.5*up+(R()-0.5)*0.4,bp=[st.clone()],q2=st.clone(),br=[],sd=perp(dh,UP);
        for(k=1;k<=m;k++){var pp=ph-0.25*(k/m)+(R()-0.5)*0.4;q2.addScaledVector(dh.clone().multiplyScalar(Math.sin(pp)).addScaledVector(UP,Math.cos(pp)).addScaledVector(sd,(R()-0.5)*0.5),bl/m);bp.push(q2.clone())}
        for(k=0;k<=m;k++)br.push(Math.max(0.015,r0*0.5*(1-k/m)));
        tube(B,bp,br,D<1?3:5,function(t,kk){return (kk%3===0?mousse:(kk%3===1?bk[0]:gris)).clone().offsetHSL(0,0,(R()-0.5)*0.05)});
        if(!jeune&&D>=0.3)for(k=1;k<m-1;k+=2)ball2(B,bp[k].clone().add(new V(0,br[k]*0.9,0)),Math.max(0.03,br[k]*1.5),jit(mousse,R,0.08),0.5);
        for(k=2;k<=m;k++){
          var dk=bp[k].clone().sub(bp[k-1]).normalize(),cnt=Math.max(4,Math.round((jeune?6:11)*D));
          for(var c=0;c<cnt;c++){
            var d2=dk.clone().multiplyScalar(0.5).add(new V((R()-0.5)*1.6,-0.25+R()*0.5,(R()-0.5)*1.6)).normalize();
            feuille(bp[k],d2,P.size*(jeune?0.4:0.8)*(0.8+0.4*R()),k===m&&R()<0.6||R()<0.1);
          }
        }
        if(R()<(jeune?0.5:0.45)&&fr>0.05&&R()<fr+0.3)grappe(bp[m].clone().add(new V(0,-0.02,0)));
      }
    }
    auSol(B,L,R,H*0.22,4,null,['#7A5A3A','#8A6A44','#6A4A32','#9A7A52']);
  }
  function buildArbre2(id,P,R,B,L){
    if(id==='badamier')return buildBadamier(P,R,B,L);
    if(id==='filao')return buildFilao(P,R,B,L);
    if(id==='eucalyptus')return buildEucalyptus(P,R,B,L);
    if(id==='jacquier')return buildJacquier(P,R,B,L);
    var AGE=P.stade==='jeune'?0.42:(P.stade==='vieux'?1.18:1),JN=AGE<0.6,RA=JN?0.7:AGE,cfg=ARBRES2[id],D=P.detail==null?1:P.detail,H=cfg.H*P.size*AGE,n=16,i,k,s0=R()*6,bark=C(cfg.bark),cA=C(cfg.a),cB=C(cfg.b),rouge=C('#B5472F');
    var pts=[],rad=[];
    for(i=0;i<=n;i++){var t=i/n;pts.push(new V(Math.sin(t*2+s0)*cfg.lean*H*t,t*H,Math.cos(t*1.7+s0)*cfg.lean*H*t));rad.push(cfg.r0*P.size*RA*(1-0.72*t)*(1+cfg.flare*Math.exp(-t*14))+0.012)}
    tube(B,pts,rad,D<1?5:9,function(t,kk){var peel=cfg.peel&&Math.sin((t*7+kk*1.3+s0)*2.2)>0.55;return peel?C('#D8CDB8'):bark.clone().offsetHSL(0,0,(R()-0.5)*0.06)});
    if(id!=='filao'&&!JN){racines(B,cfg.r0*P.size*AGE,R,bark,AGE>1?7:5,H);noeuds(B,pts,rad,R,bark,id==='jacquier'?9:4)}
    function feuillage(pos,out){
      var cnt=Math.max(6,Math.round(cfg.count*D*2.4));
      for(var c=0;c<cnt;c++){
        var d;
        if(cfg.mode==='hang')d=new V((R()-0.5)*0.9,-0.45-R()*0.7,(R()-0.5)*0.9);
        else d=out.clone().multiplyScalar(0.55).add(new V(R()-0.5,(R()-0.25)*0.7,R()-0.5));
        d.normalize();
        var q=perp(d,UP),uu=new V().crossVectors(d,q).normalize(),red=cfg.rouge&&R()<cfg.rouge,rc=red?C(R()<0.5?'#C23B2A':'#E0802E'):null;
        leaf(L,pos,d,uu,cfg.len*2.4*(0.8+R()*0.4),cfg.w*2.4*(0.8+R()*0.4),jit(red?rc:cA,R,0.1),jit(red?rc:cB,R,0.12));
      }
    }
    var nb=Math.max(4,Math.round(P.n*cfg.nb*(JN?0.6:1)));
    for(i=0;i<nb;i++){
      var t0=cfg.b0+(1-cfg.b0)*((i+R()*0.6)/nb),idx=Math.min(n-1,Math.floor(t0*n)),st=pts[idx].clone().lerp(pts[idx+1],t0*n-idx);
      var up=(t0-cfg.b0)/(1-cfg.b0),az=(cfg.tiers?Math.floor(i/3)*0.7:0)+i*2.39996+R()*0.3,dh=new V(Math.cos(az),0,Math.sin(az));
      var ph=cfg.pitch-cfg.pitchUp*up+(R()-0.5)*0.15;
      var prof=cfg.conic?(1-0.8*up)+0.12:(cfg.tiers?(1-0.5*up):0.45+0.75*Math.sin(Math.PI*(0.1+0.8*up)));
      var bl=cfg.bl*H*prof,m=7,bp=[st.clone()],p=st.clone();
      for(k=1;k<=m;k++){var pp=ph-0.2*k/m+cfg.droop*(k/m)*(k/m);p.addScaledVector(dh.clone().multiplyScalar(Math.sin(pp)).addScaledVector(UP,Math.cos(pp)),bl/m);bp.push(p.clone())}
      var br=[];for(k=0;k<=m;k++)br.push(Math.max(0.006,cfg.r0*P.size*RA*0.42*(1-k/m)));
      tube(B,bp,br,D<1?3:5,function(){return bark.clone().offsetHSL(0,0,-0.03)});
      for(k=Math.floor(m*cfg.k0);k<=m;k++)feuillage(bp[k],dh);
      if(id==='eucalyptus'&&!JN&&R()<0.6)for(var pq=0;pq<3;pq++)pompon(B,bp[m].clone().add(new V((R()-0.5)*0.4,-0.1-R()*0.15,(R()-0.5)*0.4)),R);
      if(cfg.fruit2&&R()<(P.fruits==null?0.6:P.fruits)){var fc=['#8FA05A','#C9B84A','#C8606A'][Math.floor(R()*3)],nfr=4+Math.floor(R()*3);for(var f2=0;f2<nfr;f2++)ball2(B,bp[m].clone().add(new V((R()-0.5)*0.22,-0.1-R()*0.14,(R()-0.5)*0.22)),0.045*P.size+0.02,jit(C(fc),R,0.08),1.35)}
    }
    feuillage(pts[n],UP.clone()); feuillage(pts[n].clone().addScaledVector(UP,-0.06*H),UP.clone());
    if(!JN&&(id==='jacquier'||id==='eucalyptus'))auSol(B,L,R,H*0.25,id==='jacquier'?22:14,id==='jacquier'?'#B0A442':null);
    if(cfg.fruit&&P.fruits!==0&&!JN){
      var nf=Math.round(6*(P.fruits==null?0.6:P.fruits)+2);
      for(i=0;i<nf;i++){var th=0.12+R()*0.3,ix=Math.floor(th*n),pf=pts[ix].clone();var a=R()*6.283,r=rad[ix]+0.06;
        ball2(B,pf.add(new V(Math.cos(a)*r,0,Math.sin(a)*r)),0.08*P.size+0.04,jit(C(R()<0.5?'#9AA33E':'#B0A442'),R,0.06),1.5)}
    }
  }
  // ---- Petit natte (11 déc. 2026) : refait d'après 9 photos ----
  function buildPetitNatte(P,R,B,L){
    var jeune=P.stade==='jeune',AGE=P.stade==='vieux'?1.15:1,D=P.detail==null?1:P.detail,rows=D<0.3?3:(D<1?6:8),
        vert=['#2E5A2C','#386A32','#2A5230'],clair=['#6F9A3E','#86AE48'],roses=['#E39A8C','#D9806F','#C9625A'],i,k,s0=R()*6;
    function feuille(pos,dd,ll,nouv,fl){
      var uu=new V().crossVectors(dd,UP);if(uu.lengthSq()<1e-4)uu.set(1,0,0);uu.normalize();
      var cA=C(nouv?roses[Math.floor(R()*3)]:vert[Math.floor(R()*3)]),cB=nouv?cA.clone().offsetHSL(0.01,0,0.1):C(clair[Math.floor(R()*2)]);
      leafPro(L,pos,dd,uu,ll,ll*0.42,{c1:jit(cA,R,0.1),c2:jit(cB,R,0.12),R:R,twist:(R()-0.5)*0.4,pet:0.08,rows:rows,prof:PROF.ovale,under:nouv?undefined:C('#9DB89A')});
    }
    if(jeune){
      var H0=2.4*P.size,n0=8,pts0=[],rad0=[],np=Math.max(4,Math.round(P.n*0.8));
      for(i=0;i<=n0;i++){var t0=i/n0;pts0.push(new V(Math.sin(t0*1.5+s0)*0.015,t0*H0,Math.cos(t0*1.3+s0)*0.015));rad0.push(0.024*P.size*(1-0.45*t0)+0.006)}
      tube(B,pts0,rad0,D<1?4:6,function(){return C('#6E8A4A').offsetHSL(0,0,(R()-0.5)*0.04)});
      for(i=0;i<np;i++){
        var t=0.12+0.86*i/(np-1),ix=Math.min(n0-1,Math.floor(t*n0)),nd=pts0[ix].clone().lerp(pts0[ix+1],t*n0-ix);
        for(k=0;k<2;k++){
          var az=i*1.5708+k*3.1416+R()*0.15,out=new V(Math.cos(az),0,Math.sin(az)),inc=0.35+0.5*t,
              dd=out.clone().multiplyScalar(1-inc).addScaledVector(UP,inc).normalize(),ll=P.size*(0.62-0.3*t)*(0.9+0.2*R());
          feuille(nd,dd,ll,t>0.68,false);
        }
      }
      var tp=pts0[n0];
      for(k=0;k<2;k++){
        var sp=[tp.clone(),tp.clone().add(new V((k?1:-1)*0.04,0.1,0)),tp.clone().add(new V((k?1:-1)*0.07,0.2,0.02)),tp.clone().add(new V((k?1:-1)*0.04,0.27,0.03))];
        tube(B,sp,[0.007,0.006,0.005,0.003],3,function(){return C('#7FA05A')});
      }
      feuille(tp.clone().addScaledVector(UP,-0.02),UP.clone(),P.size*0.3,true,false);
      return;
    }
    var H=12*P.size*AGE,n=16,pts=[],rad=[],bark=C('#A9A497'),lich=C('#C4C8B4'),r0=0.2*P.size*AGE;
    for(i=0;i<=n;i++){var tt=i/n;pts.push(new V(Math.sin(tt*2+s0)*0.015*H*tt,tt*H,Math.cos(tt*1.7+s0)*0.015*H*tt));rad.push(r0*(1-0.68*tt)*(1+0.9*Math.exp(-tt*13))+0.015)}
    tube(B,pts,rad,D<1?5:9,function(t,kk){return Math.sin(t*9+kk*1.7+s0)>0.55?lich.clone():bark.clone().offsetHSL(0,0,(R()-0.5)*0.06)});
    racines(B,r0,R,bark,5,H);noeuds(B,pts,rad,R,bark,3);
    var nl=Math.max(4,Math.round(15*D));
    function touffe(pos,out,sz,nn){
      for(var j=0;j<nn;j++){
        var a=j*2.39996+R()*0.3,ring=new V(Math.cos(a),0,Math.sin(a)),
            dd=out.clone().multiplyScalar(0.7).addScaledVector(ring,0.85).addScaledVector(UP,0.35+0.4*R()).normalize();
        feuille(pos,dd,sz*(0.8+0.4*R()),R()<0.28,false);
      }
    }
    var nb=Math.max(12,Math.round(P.n*3));
    for(i=0;i<nb;i++){
      var up=i/(nb-1),t1=0.4+0.58*up,idx=Math.min(n-1,Math.floor(t1*n)),st=pts[idx].clone().lerp(pts[idx+1],t1*n-idx),
          az2=i*2.39996+R()*0.3,dh=new V(Math.cos(az2),0,Math.sin(az2)),bl=H*(0.27*(1-0.55*up)+0.06),m=4,bp=[st.clone()],p=st.clone(),pp=1.05-0.5*up;
      for(k=1;k<=m;k++){p.addScaledVector(dh.clone().multiplyScalar(Math.sin(pp)).addScaledVector(UP,Math.cos(pp)),bl/m);bp.push(p.clone())}
      var br=[];for(k=0;k<=m;k++)br.push(Math.max(0.01,r0*0.26*(1-k/m)));
      tube(B,bp,br,D<1?3:5,function(){return bark.clone().offsetHSL(0,0,-0.02)});
      touffe(bp[m],dh,1.5*P.size,nl);
      touffe(bp[2],dh,1.3*P.size,Math.max(3,Math.round(nl*0.6)));
    }
    touffe(pts[n].clone(),UP.clone(),1.6*P.size,nl);
    auSol(B,L,R,H*0.3,18,null);
  }
  function buildBananier(P,R,B,L){
    var D=P.detail==null?1:P.detail,N0=Math.max(6,P.n),fr=P.fruits==null?0.6:P.fruits,i,k,s0=R()*6,
        g1=C('#356F2C'),g2=C('#6DAE46'),yg1=C('#79B34A'),yg2=C('#B2D878');
    function plante(ox,oz,sc,N,fruit,dry){
      var H=4.6*P.size*sc,n=10,pts=[],rad=[],a0=R()*6;
      for(i=0;i<=n;i++){var t=i/n;pts.push(new V(ox+Math.sin(t*1.6+a0)*0.05*t,t*H*0.66,oz+Math.cos(t*1.3+a0)*0.05*t));rad.push(0.16*(1-0.4*t)*P.size*sc)}
      tube(B,pts,rad,D<1?6:10,function(t,kk){var br=t<0.4&&Math.sin(kk*2.7+t*7)>-0.2;return (br?C('#8A7048'):C('#A5B866')).offsetHSL(0,0,(R()-0.5)*0.05)});
      var top=pts[n].clone(),az,dh,u,th0,Lf,S=14,p,fp,tg,wmax,young,rr;
      for(i=0;i<N;i++){
        u=i/Math.max(1,N-1);az=i*2.39996+R()*0.2;dh=new V(Math.cos(az),0,Math.sin(az));
        th0=0.06+0.75*u+(R()-0.5)*0.08;Lf=(3.9+R()*0.7)*P.size*sc;p=top.clone();fp=[p.clone()];
        for(k=1;k<=S;k++){var th=th0+(1.15+u*1.45)*Math.pow(Math.max(0,(k/S-0.18)/0.82),1.25);tg=dh.clone().multiplyScalar(Math.sin(th)).addScaledVector(UP,Math.cos(th));p.addScaledVector(tg,Lf/S);fp.push(p.clone())}
        young=u<0.2;wmax=0.5*P.size*sc*(young?0.6:1);
        (function(wm,yo){strip(L,fp,function(t){if(t<0.26)return 0.012*P.size;var s=(t-0.26)/0.74;return wm*Math.pow(Math.sin(Math.PI*Math.min(1,0.07+0.93*s)),0.7)*Math.min(1,s*6)*(yo?1:1-0.2*Math.pow(Math.max(0,Math.sin(t*41+wm*9)),3))},yo?yg1:g1,yo?yg2:g2,perp(dh,UP),function(t){return (yo?0.85:0.32)*(1-0.7*t)})})(wmax,young);
        rr=[];for(k=0;k<=S;k++)rr.push(0.026*(1-0.65*k/S)*P.size*sc+0.003);
        tube(B,fp,rr,4,function(t){return t<0.26?C('#8DB04F'):C('#C9DA95')});
      }
      if(dry)for(i=0;i<3;i++){
        var da=R()*6.28,dd=new V(Math.cos(da),0,Math.sin(da)),dp=[],st=pts[Math.floor(n*0.75)];
        for(k=0;k<=8;k++){var tk=k/8;dp.push(st.clone().addScaledVector(dd,0.25*Math.sin(tk*2)*P.size*sc).add(new V(0,-tk*1.3*P.size*sc,0)))}
        strip(L,dp,function(t){return 0.1*P.size*sc*Math.sin(Math.PI*(0.1+0.8*t))},C('#A98B55'),C('#8A6B3A'),perp(dd,UP));
      }
      if(fruit){
        var az2=R()*6.283,dh2=new V(Math.cos(az2),0,Math.sin(az2)),sp=[top.clone().addScaledVector(UP,-0.05)],ps;
        for(k=1;k<=8;k++){var tt=k/8;ps=top.clone().addScaledVector(dh2,0.8*Math.sin(tt*1.3)*P.size).addScaledVector(UP,-0.05-tt*H*0.36);sp.push(ps.clone())}
        var sr=[];for(k=0;k<=8;k++)sr.push(0.025);
        tube(B,sp,sr,5,function(){return C('#7A9440')});
        var hands=Math.max(3,Math.round(8*fr));
        for(var h=0;h<hands;h++){
          var sc2=sp[Math.min(8,1+Math.floor(h*0.75))],nbn=9;
          for(var b=0;b<nbn;b++){
            var an=b/nbn*6.283+h*0.5,d2=new V(Math.cos(an)*0.55,-0.35,Math.sin(an)*0.55).normalize(),bp=[sc2.clone()],pb=sc2.clone();
            for(k=1;k<=4;k++){d2.add(new V(0,0.34,0)).normalize();pb.addScaledVector(d2,0.14*P.size);bp.push(pb.clone())}
            tube(B,bp,[0.03,0.05,0.058,0.052,0.026],4,function(){return C(h<2?'#9DC24D':'#86B03E')});
          }
        }
        var e0=sp[8].clone().addScaledVector(UP,-0.14);
        ball2(B,e0,0.13*P.size,C('#6A2A4A'),2.4);
        ball2(B,e0.clone().add(new V(0.13*P.size,0.16,0)),0.13*P.size,C('#8A1E3A'),0.3);
        ball2(B,e0.clone().add(new V(-0.12*P.size,0.2,0.05)),0.12*P.size,C('#7A2040'),0.3);
      }
    }
    plante(0,0,1,N0,fr>0.15,true);
    if(D>=0.3){plante(0.85*P.size,0.35*P.size,0.5,Math.max(5,Math.round(N0*0.5)),false,false);plante(-0.7*P.size,-0.5*P.size,0.32,5,false,false)}
  }
  function buildBambou(P,R,B,L){
    var D=P.detail==null?1:P.detail,nc=Math.max(6,Math.round(6+P.n*1.3)),i,k,s0=R()*6;
    var cols=['#7C9A3A','#A8A642','#5E8A38'],lf1=C('#4F8A32'),lf2=C('#8DBD4E');
    for(var c=0;c<nc;c++){
      var az=R()*6.283,r0=0.04+R()*0.3,hc=(7.5+R()*3)*P.size,sp=0.2,np=Math.max(10,Math.round(hc/sp)),pts=[],rad=[];
      var lean=0.1+R()*0.35,dh=new V(Math.cos(az),0,Math.sin(az)),cc=C(cols[c%3]),base=new V(Math.cos(az)*r0,0,Math.sin(az)*r0);
      for(i=0;i<=np;i++){var t=i/np;pts.push(base.clone().addScaledVector(dh,Math.pow(t,2.2)*lean*hc*0.5+Math.sin(t*3+s0+c)*0.04*t).add(new V(0,t*hc,0)));
        rad.push((0.06*(1-0.6*t)+0.01)*(i%2===0?1.3:1)*Math.sqrt(P.size))}
      tube(B,pts,rad,D<1?4:6,function(t){return cc.clone().offsetHSL(0,0,(R()-0.5)*0.05)});
      for(i=Math.floor(np*0.4);i<=np;i+=1){
        var t2=i/np,bd=dh.clone().applyAxisAngle(UP,(R()-0.5)*2.4).multiplyScalar(0.9).addScaledVector(UP,0.4).normalize(),bl=0.9*(1.1-0.6*t2)*P.size,pp=pts[i],bp=[pp.clone(),pp.clone().addScaledVector(bd,bl*0.5),pp.clone().addScaledVector(bd,bl).addScaledVector(UP,-0.05)];
        tube(B,bp,[0.008,0.006,0.004],3,function(){return cc.clone()});
        var nl=Math.max(3,Math.round(7*D));
        for(k=0;k<nl;k++){var ld=bd.clone().add(new V((R()-0.5)*0.9,-0.25-R()*0.4,(R()-0.5)*0.9)).normalize(),q=perp(ld,UP),uu=new V().crossVectors(ld,q).normalize();
          leaf(L,bp[2],ld,uu,0.65*(0.8+R()*0.4)*P.size,0.055,jit(lf1,R,0.1),jit(lf2,R,0.12))}
      }
    }
  }

  // ---- Bois de chapelet (11 déc. 2026) : Boehmeria penduliflora, d'après 9 photos ----
  function buildBoisChapelet(P,R,B,L){
    var D=P.detail==null?1:P.detail,rows=D<0.3?3:(D<1?6:8),jeune=P.stade==='jeune',AGE=P.stade==='vieux'?1.2:1,
        ns=jeune?1:Math.max(3,Math.round(P.n*0.55)),H=(jeune?1.1:2.5)*P.size*AGE,i,k,s,
        vert=['#3F7A36','#4A8A3C','#376E31'],clair=['#86B84E','#9CC45A'],perle=['#D9D59B','#CBC98A','#E4E0B4'],bark=C('#7E8B52');
    function feuille(pos,dd,ll,nouv){
      var uu=perp(dd,UP);
      leafPro(L,pos,dd,uu,ll,ll*0.24,{c1:jit(C(nouv?clair[Math.floor(R()*2)]:vert[Math.floor(R()*3)]),R,0.1),c2:jit(C(nouv?'#B4D470':'#6FA044'),R,0.1),
        R:R,twist:(R()-0.5)*0.5,pet:0.06,rows:rows,prof:PROF.lanceole,margin:'dent',arch:0.22,curl:0.22,under:C('#B7C79A')});
    }
    for(s=0;s<ns;s++){
      var a0=s*2.4+R(),r0=ns>1?0.16*P.size:0,bx=Math.cos(a0)*r0,bz=Math.sin(a0)*r0,lx=Math.cos(a0)*0.3*H,lz=Math.sin(a0)*0.3*H,
          hs=H*(ns>1?0.75+0.25*R():1),n=10,pts=[],rad=[];
      for(i=0;i<=n;i++){var t=i/n;pts.push(new V(bx+lx*t*t+Math.sin(t*3+s)*0.02,t*hs,bz+lz*t*t));rad.push(0.022*P.size*(1-0.55*t)+0.006)}
      tube(B,pts,rad,D<1?4:6,function(){return jit(bark,R,0.06)});
      var nn=jeune?9:13;
      for(i=0;i<nn;i++){
        var tt=0.14+0.84*i/(nn-1),ix=Math.min(n-1,Math.floor(tt*n)),nd=pts[ix].clone().lerp(pts[ix+1],tt*n-ix),az=i*1.5708+s;
        for(k=0;k<2;k++){
          var out=new V(Math.cos(az+k*3.1416),0,Math.sin(az+k*3.1416)),dd=out.multiplyScalar(1).addScaledVector(UP,0.22+0.3*tt).normalize(),
              ll=P.size*(0.62-0.18*tt)*(0.9+0.2*R());
          feuille(nd,dd,ll,tt>0.86);
          if(tt>0.3&&R()<0.65){
            var sl=P.size*(0.4+0.45*R()),m=8,sp=[],sr=[],ph=R()*6,o2=out.clone().multiplyScalar(1.6);
            for(var q=0;q<=m;q++){var u=q/m;sp.push(nd.clone().addScaledVector(o2,0.2*Math.sin(u*2.0)).add(new V(Math.sin(u*5+ph)*0.012,-u*sl,Math.cos(u*4+ph)*0.012)));sr.push(0.0055*(1-0.5*u)+0.002)}
            var pc=C(perle[Math.floor(R()*3)]);
            tube(B,sp,sr,3,function(){return jit(pc,R,0.06)});
            if(D>=0.3)for(q=1;q<=m;q++)for(var z=0;z<2;z++)ball2(B,sp[q].clone().add(new V((R()-0.5)*0.012,-z*sl/(2*m),(R()-0.5)*0.012)),0.011*P.size+0.004,jit(pc,R,0.08));
          }
        }
      }
      var tp=pts[n];
      for(k=0;k<3;k++)feuille(tp,new V(Math.cos(k*2.09)*0.4,1,Math.sin(k*2.09)*0.4).normalize(),P.size*0.3,true);
    }
    auSol(B,L,R,H*0.25,4,null,['#7A6A3A','#8A7A4A','#6B5A32','#8F8050']);
  }
  function buildChangeEcorce(P,R,B,L){
    var jeune=P.stade==='jeune',AGE=jeune?0.28:(P.stade==='vieux'?1.35:1),D=P.detail==null?1:P.detail,rows=D<0.3?3:(D<1?6:8),
        H=8*P.size*AGE,n=14,m=6,i,k,s,fr=P.fruits==null?0.6:P.fruits,
        rouille=C('#8E4B33'),orange=C('#C98558'),peau=C('#DDB088'),lich=C('#9AA58E'),
        vert=['#2F6B30','#3A7A36','#2C5F2E'],clair=['#7FB04A','#9AC656'],blanc=C('#F3F0E0'),baie=C('#ECEADB'),
        nt=jeune?1:(R()<0.5?2:3),r0=(jeune?0.035:0.17)*P.size*Math.pow(AGE,0.7),s0=R()*6;
    function feuille(pos,dd,ll,nouv){
      var uu=perp(dd,UP);
      leafPro(L,pos,dd,uu,ll,ll*0.42,{c1:jit(C(nouv?clair[Math.floor(R()*2)]:vert[Math.floor(R()*3)]),R,0.1),c2:jit(C(nouv?'#B7D876':'#5E9A44'),R,0.1),
        R:R,twist:(R()-0.5)*0.4,pet:0.08,rows:rows,prof:PROF.lanceole,margin:'dent',arch:0.18,curl:0.12,under:C('#9DB98A')});
    }
    function fleurBaie(pos){
      var q=R();
      if(q<0.16){var rr=0.026*P.size+0.01;ball2(B,pos,rr,jit(blanc,R,0.05),1);if(D>=0.3)ball2(B,pos.clone().add(new V(0,rr*0.35,0)),rr*0.45,jit(C('#E6D27A'),R,0.08),1)}
      else if(q<0.16+0.22*fr){var br=0.03*P.size+0.012;ball2(B,pos.clone().add(new V(0,-br*0.9,0)),br,jit(baie,R,0.04),1.12);ball2(B,pos.clone().add(new V(0,-br*1.9,0)),br*0.32,C('#7A2E2A'),1)}
    }
    for(s=0;s<nt;s++){
      var a0=s*2.2+R(),sx=nt>1?Math.cos(a0)*0.55*r0*2:0,sz=nt>1?Math.sin(a0)*0.55*r0*2:0,hs=H*(s?0.82+0.15*R():1),
          lx=(R()-0.5)*0.22*H+Math.cos(a0)*0.12*H*(nt>1?1:0),lz=(R()-0.5)*0.2*H+Math.sin(a0)*0.12*H*(nt>1?1:0),ph=R()*6,pts=[],rad=[];
      for(i=0;i<=n;i++){var t=i/n;pts.push(new V(sx+lx*t*t+Math.sin(t*5+ph)*0.035*H*t,t*hs,sz+lz*t*t+Math.cos(t*4+ph)*0.035*H*t));rad.push(r0*(nt>1?0.8:1)*(1-0.72*t)*(1+0.5*Math.exp(-t*10))+0.008)}
      tube(B,pts,rad,D<1?5:9,function(t,kk){var v=Math.sin(t*17+kk*2.1+s)+Math.sin(t*5+kk*1.3);return (v>1.1?lich:(v>0.2?orange:rouille)).clone().offsetHSL(0,0,(R()-0.5)*0.06)});
      if(!jeune&&s===0)racines(B,r0,R,rouille,6,H);
      if(!jeune&&D>=0.3)noeuds(B,pts,rad,R,rouille,3);
      if(!jeune&&D>=0.3){
        var nf=Math.round(16*D);
        for(i=0;i<nf;i++){
          var tt=0.06+0.6*R(),ix=Math.min(n-1,Math.floor(tt*n)),nd=pts[ix].clone().lerp(pts[ix+1],tt*n-ix),az=R()*6.2832,
              out=new V(Math.cos(az),0.22+0.5*R(),Math.sin(az)).normalize(),uu=perp(out,UP),rr=rad[ix]||0.05;
          leaf(L,nd.clone().addScaledVector(out,rr*0.9),out,uu,(0.16+0.2*R())*P.size*Math.pow(AGE,0.4),0.07*P.size,jit(R()<0.6?peau:orange,R,0.08),jit(rouille,R,0.1));
        }
      }
      var nb=jeune?6:Math.max(14,Math.round(P.n*2.6/nt));
      for(i=0;i<nb;i++){
        var up=(i+R()*0.6)/nb,t1=(jeune?0.28:0.34)+0.64*up,idx=Math.min(n-1,Math.floor(t1*n)),st=pts[idx].clone().lerp(pts[idx+1],t1*n-idx),
            az=i*2.39996+R()*0.5+s,dh=new V(Math.cos(az),0,Math.sin(az)),bl=hs*(0.36*(1-0.5*up)+0.12)*(0.8+0.4*R()),
            ph2=1.2-0.6*up+(R()-0.5)*0.4,bp=[st.clone()],p=st.clone(),br=[],sd=perp(dh,UP);
        for(k=1;k<=m;k++){var pp=ph2-0.3*(k/m)+0.12*(k/m)*(k/m)+(R()-0.5)*0.25;p.addScaledVector(dh.clone().multiplyScalar(Math.sin(pp)).addScaledVector(UP,Math.cos(pp)).addScaledVector(sd,(R()-0.5)*0.35),bl/m);bp.push(p.clone())}
        for(k=0;k<=m;k++)br.push(Math.max(0.01,r0*0.42*(1-k/m)));
        tube(B,bp,br,D<1?3:5,function(t,kk){return (kk%2?rouille:orange).clone().offsetHSL(0,0,(R()-0.5)*0.05)});
        for(k=2;k<=m;k++){
          var dk=bp[k].clone().sub(bp[k-1]).normalize();
          for(var sd2=-1;sd2<=1;sd2+=2){
            var d2=dk.clone().multiplyScalar(0.55).addScaledVector(sd,sd2*0.8).addScaledVector(UP,0.08-0.12*R()).normalize();
            feuille(bp[k],d2,P.size*(jeune?0.3:0.62)*(0.85+0.3*R()),k===m);feuille(bp[k],d2.clone().addScaledVector(dk,0.6).normalize(),P.size*(jeune?0.26:0.52)*(0.85+0.3*R()),k===m);
          }
          if(D>=0.3)fleurBaie(bp[k].clone().add(new V((R()-0.5)*0.05,-0.03,(R()-0.5)*0.05)));
        }
        feuille(bp[m],dk,P.size*(jeune?0.28:0.5),true);
        var nT=Math.round((jeune?1.5:5)*D);
        for(var q=0;q<nT;q++){
          var kk2=2+Math.floor(R()*(m-2)),tl=bl*(0.3+0.2*R()),tp2=[bp[kk2].clone()],c2=bp[kk2].clone(),dd2=dh.clone().addScaledVector(sd,(R()-0.5)*1.6).addScaledVector(UP,0.15).normalize();
          for(k=1;k<=3;k++){c2.addScaledVector(dd2,tl/3);c2.y-=0.01*k;tp2.push(c2.clone());
            for(var sd3=-1;sd3<=1;sd3+=2)feuille(c2,dd2.clone().addScaledVector(perp(dd2,UP),sd3*0.9).normalize(),P.size*(jeune?0.26:0.55)*(0.85+0.3*R()),k===3);
            if(D>=0.3)fleurBaie(c2.clone().add(new V(0,-0.03,0)))}
          tube(B,tp2,[0.012,0.01,0.008,0.005],3,function(){return rouille.clone()});
        }
      }
    }
    auSol(B,L,R,H*0.22,5,null,['#8A5A3A','#9A6A44','#7A4A30','#A8794A']);
  }
  function buildUsnee(P,R,B,L){
    var D=P.detail==null?1:P.detail,i,k,s,nc=Math.max(3,P.n),W=0.9*P.size*nc/6+0.6,bark=C('#7A6450');
    var bp=[],br=[];
    for(i=0;i<=8;i++){var t=i/8;bp.push(new V((t-0.5)*(W+0.5),2.2*P.size+Math.sin(t*3)*0.06,Math.cos(t*2)*0.05));br.push(0.05*P.size*(1-0.3*t)+0.012)}
    tube(B,bp,br,6,function(){return bark.clone().offsetHSL(0,0,(R()-0.5)*0.06)});
    var c1=C('#CDD6BE'),c2=C('#AABB98'),c3=C('#E4E8DA');
    for(var c=0;c<nc;c++){
      var u=(c+0.5)/nc,ax=(u-0.5)*W+(R()-0.5)*0.1,Lc=(0.9+R()*0.9)*P.size,wid=(0.16+R()*0.14)*P.size,ns=Math.max(24,Math.round(70*D));
      for(s=0;s<ns;s++){
        var dx=(R()-0.5)*2*wid,dz=(R()-0.5)*wid*0.8,prof=1-0.7*Math.pow(Math.abs(dx)/wid,2),Ls=Lc*(0.45+0.55*prof)*(0.8+R()*0.3),m=7;
        var sx=ax+dx,sy=2.2*P.size+Math.sin((sx/(W+0.5)+0.5)*3)*0.06-0.03,pts=[],rad=[],ph=R()*6,col=R()<0.3?c3:(R()<0.5?c1:c2);
        for(k=0;k<=m;k++){var tt=k/m;pts.push(new V(sx+Math.sin(tt*5+ph)*0.025*P.size+dx*0.1*tt,sy-tt*Ls,dz+Math.cos(tt*4+ph)*0.02*P.size));rad.push(0.007*P.size*(1-0.6*tt)+0.0015)}
        tube(B,pts,rad,3,function(){return jit(col,R,0.1)});
        for(k=2;k<m;k+=2){var bd=new V((R()-0.5)*1.4,-0.5-R()*0.4,(R()-0.5)*1.4).normalize(),q=perp(bd,UP),uu=new V().crossVectors(bd,q).normalize();
          leaf(L,pts[k],bd,uu,0.09*P.size*(0.7+R()*0.6),0.008*P.size,jit(col,R,0.08),jit(c3,R,0.08))}
      }
    }
  }

    return { buildRempart: buildRempart, buildChangeEcorce: buildChangeEcorce, buildBoisChapelet: buildBoisChapelet, buildPetitNatte: buildPetitNatte, buildUsnee: buildUsnee, buildFern: buildFern, buildTree: buildTree, buildBenjoin: buildBenjoin, buildSophora: buildSophora, buildTanRouge: buildTanRouge, buildAmbaville: buildAmbaville, buildArbre2: buildArbre2, buildBananier: buildBananier, buildBambou: buildBambou, ARBRES2: ARBRES2, toMesh: toMesh, mk: mk, rng: rng };
  }

  var M = {
    version: '1.0',
    creer: function (fx, o) {
      o = o || {};
      var THREE = o.THREE || global.THREE, scene = o.scene;
      if (!THREE || !scene) throw new Error('KwFX.plantes3d : donnez { THREE, scene }');
      var F = fabrique(THREE), liste = [], vent = 0, t = 0, mort = false;
      function vider(g) {
        g.traverse(function (x) { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); });
      }
      var api = {
        especes: function () { return Object.keys(IDS); },
        fiche: function (id) { var k = IDS[id]; return k ? JSON.parse(JSON.stringify(INFO[k])) : null; },
        creer: function (id, p) {
          var kind = IDS[id];
          if (!kind) throw new Error('KwFX.plantes3d : espèce inconnue « ' + id + ' ». Espèces : ' + Object.keys(IDS).join(', '));
          p = p || {};
          var fern = kind === 'male' || kind === 'female';
          var etat = { taille: p.taille != null ? p.taille : (fern ? 3.5 : 1), n: p.n != null ? p.n : 9, graine: p.graine != null ? p.graine : 20261209, fruits: p.fruits != null ? p.fruits : 0.6, stade: p.stade || 'adulte', detail: p.detail != null ? p.detail : 1 };
          var groupe = new THREE.Group(), plante = { id: id, groupe: groupe };
          function fabriquer() {
            while (groupe.children.length) { var c = groupe.children[0]; groupe.remove(c); vider(c); }
            var R = F.rng(etat.graine), B = F.mk(), L = F.mk(), P = { size: etat.taille, n: etat.n, fruits: etat.fruits, stade: etat.stade, detail: etat.detail };
            if (kind === 'changeecorce') F.buildChangeEcorce(P, R, B, L); else if (kind === 'rempart') F.buildRempart(P, R, B, L); else if (kind === 'boisdechapelet') F.buildBoisChapelet(P, R, B, L); else if (kind === 'petitnatte') F.buildPetitNatte(P, R, B, L); else if (kind === 'usnee') F.buildUsnee(P, R, B, L); else if (F.ARBRES2[kind]) F.buildArbre2(kind, P, R, B, L); else if (kind === 'bananier') F.buildBananier(P, R, B, L); else if (kind === 'bambou') F.buildBambou(P, R, B, L); else if (kind === 'benjoin') F.buildBenjoin(P, R, B, L); else if (kind === 'tamarin') F.buildSophora(P, R, B, L); else if (kind === 'tanrouge') F.buildTanRouge(P, R, B, L); else if (kind === 'ambaville') F.buildAmbaville(P, R, B, L); else if (fern) F.buildFern(kind, P, R, B, L); else F.buildTree(kind, P, R, B, L);
            groupe.add(F.toMesh(B)); groupe.add(F.toMesh(L));
          }
          fabriquer();
          if (p.position) groupe.position.set(p.position[0], p.position[1], p.position[2]);
          scene.add(groupe); liste.push(plante);
          plante.regler = function (r) { for (var k in r) { if (k === 'graine') etat.graine = r[k]; else etat[k] = r[k]; } fabriquer(); return plante; };
          plante.graine = function (g) { etat.graine = g; fabriquer(); return plante; };
          plante.liberer = function () { scene.remove(groupe); vider(groupe); var i = liste.indexOf(plante); if (i >= 0) liste.splice(i, 1); };
          return plante;
        },
        vent: function (v) { vent = Math.max(0, Math.min(1, v || 0)); },
        maj: function (dt) {
          if (mort) return; t += dt || 0.016;
          for (var i = 0; i < liste.length; i++) {
            var g = liste[i].groupe, ph = i * 1.7;
            g.rotation.z = Math.sin(t * 1.3 + ph) * 0.02 * vent;
            g.rotation.x = Math.cos(t * 0.9 + ph) * 0.012 * vent;
          }
        },
        liberer: function () { mort = true; liste.slice().forEach(function (p) { p.liberer(); }); }
      };
      return api;
    }
  };

  global.KwFX_PLANTES3D = M;
  if (global.KwFX) global.KwFX.plantes3d = M;
})(typeof window !== 'undefined' ? window : this);
