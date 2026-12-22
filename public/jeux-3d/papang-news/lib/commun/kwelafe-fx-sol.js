/*!
 * KwFX Sol  v1.0 « Sol péi » : les sols de La Réunion, par le code (aucune image à charger, aucun droit à vérifier)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX, né du jeu « Marcher sur l'île » (6 décembre 2026). Il recouvre un relief 3D de textures de sol détaillées, choisies
 * selon l'altitude, la pente et la couleur du terrain : basalte et scories, herbe, humus de forêt, sol rouge, sable, lapilli.
 * Il ne change ni le relief ni les UV du jeu : il ajoute seulement du détail de matériau (grain, teinte, petit relief).
 *
 *   <script src="../commun/kwelafe-fx-sol.js"></script>                       (seul : il ne dépend pas de kwelafe-fx.js)
 *   const sol = KwFX_SOL.appliquer(THREE, renderer, materiau, { petit: false, metre: 0.001, exageration: 1.35 });
 *        // materiau : un THREE.MeshStandardMaterial du relief ; metre : unités du monde par mètre (ici 1 unité = 1 km)
 *        // exageration : coefficient vertical du relief ; petit : téléphone (texture 128, sans petit relief)
 *   sol.regler({ montant: 1, relief: 5.5e-5 });   sol.liberer();
 *   option { hex: true } : hex-tiling des couches de détail (casse la répétition vue de loin ; WebGL2 ; sur téléphone, couche large seulement) ; sol.hex dit s'il est actif
 *   avec le moteur :  fx.sol().appliquer(THREE, renderer, materiau)           (même chose, le moteur nettoie à la fermeture)
 *   KwFX_SOL.savoir        // tout ce que KwFX sait des sols de La Réunion : types, altitudes, couleurs, sources, règles, pièges
 *   KwFX_SOL.fabriquer(256) // la texture de détail brute (Uint8Array RGBA, 4 couches)
 *
 * Quatre couches rangées dans UNE seule texture RGBA (un seul échantillon par échelle, léger pour iPhone) :
 *   R basalte fissuré · G herbe · B humus et feuilles mortes · A gravillon, sable, lapilli
 */
(function (global) {
  'use strict';

  /* ============================================================ le savoir (aussi lu par iakwfx : KwFX.iakwfx.savoirs) */
  var SAVOIR = {
    sujet: 'sol', moduleNom: 'kwelafe-fx-sol.js',
    version: '1.0',
    date: '2026-12-06',
    resume: 'Un sol vrai n\'est jamais d\'une seule matière : il change avec l\'altitude, la pente et la roche. On garde la couleur de la carte et on y ajoute le grain du vrai sol.',
    sources: [
      { titre: 'Carte pédologique simplifiée de La Réunion (préfecture, d\'après D. Pouzet, CIRAD 2002)', url: 'https://www.reunion.gouv.fr/contenu/telechargement/34447/259032/file/annexe_3_-_notice_carte_pedologique_simplifiee_reunion.pdf', apport: 'sols vertiques argileux du littoral jusqu\'à 50 m, sable noir à olivines, sable calcaire, alluvions, brèches, affleurements rocheux' },
      { titre: 'Colonisation des coulées de lave récentes par la végétation (Académie de La Réunion)', url: 'https://ac-reunion.fr/media/28560/download', apport: 'la lave refroidie reste nue, des plantes pionnières la colonisent peu à peu : le basalte nu domine les coulées récentes' },
      { titre: 'Plantes natives de La Réunion (PUI), carte des formations végétales', url: 'https://pui.univ-reunion.fr/fileadmin/Fichiers/PUI/Ouvrages/Plantes_natives/Plantes-natives-Extrait.pdf', apport: 'forêt à tamarins des Hauts, végétations humides par étages, savane à lataniers, fourrés à vacoas, coulées de lave' },
      { titre: 'Parc national de La Réunion, passeport des milieux naturels', url: 'https://reunion-parcnational.fr/sites/reunion-parcnational.fr/files/2025-03/SENTIE%20FAH%27AME%20-%20Passeport-numerique-scolaire.pdf', apport: 'végétation très clairsemée sur lapilli à la Plaine des Sables, sol pauvre et rocheux en altitude' },
      { titre: 'Terrain Rendering in Frostbite Using Procedural Shader Splatting (J. Andersson, SIGGRAPH 2007)', url: 'https://www.advances.realtimerendering.com/s2007/Andersson-TerrainRendering(Siggraph07)-CourseNotes.pdf', apport: 'choisir la matière par hauteur, pente et normale ; mélanger dans le shader' },
      { titre: 'Texture splatting dans three.js (forum three.js) et THREE.Terrain', url: 'https://discourse.threejs.org/t/how-to-create-a-multiple-textured-terrain/5069', apport: 'mélange de plusieurs textures selon altitude et pente dans un matériau three.js' }
    ],
    types: [
      { id: 'basalte', nom: 'Basalte et scories', ou: 'coulées récentes (Grand Brûlé, Enclos), falaises, remparts, toute pente forte', altitude: 'toutes', couleur: [77, 73, 70], regle: 'pente forte OU couleur très sombre sans vert', texture: 'R : fissures (arêtes de cellules) + pores' },
      { id: 'sable-noir', nom: 'Sable noir à olivines', ou: 'plages issues du démantèlement des coulées, côte est et sud', altitude: '0 à 15 m', couleur: [48, 45, 42], regle: 'rivage sombre sans vert', texture: 'A : grain fin' },
      { id: 'sable-corallien', nom: 'Sable calcaire corallien', ou: 'plages claires de l\'ouest et du lagon', altitude: '0 à 15 m', couleur: [219, 205, 172], regle: 'rivage clair sans vert', texture: 'A : grain fin' },
      { id: 'sol-rouge', nom: 'Sol rouge (ferralitique) et terre sèche', ou: 'bas, coteaux et savane de l\'ouest', altitude: '0 à 1100 m', couleur: [120, 64, 38], regle: 'ni vert, ni sombre, ni sable, sous 1100 m', texture: 'B et A mélangés' },
      { id: 'humus', nom: 'Humus de forêt et feuilles mortes', ou: 'forêts humides de montagne, bois de couleurs, tamarins des Hauts', altitude: '500 à 1900 m', couleur: [48, 37, 26], regle: 'vert + tache de forêt + étage 500-1900 m', texture: 'B : feuilles (cellules) + grumeaux' },
      { id: 'herbe', nom: 'Herbe, champs de canne, pâturages', ou: 'bas et mi-pentes cultivés, Plaine des Cafres', altitude: '0 à 1500 m (clairsemée jusqu\'à 2100 m)', couleur: [77, 112, 33], regle: 'vert hors forêt', texture: 'G : brins étirés + touffes ; plages d\'herbe sèche' },
      { id: 'lapilli', nom: 'Lapilli et scories rouille', ou: 'Plaine des Sables, abords du volcan', altitude: 'au-dessus de 1800 m', couleur: [102, 51, 33], regle: 'ni vert, au-dessus de 1800 m', texture: 'A : cailloux ronds ; rouille et noir mêlés' }
    ],
    regles: [
      'Garder la couleur de la carte (satellite) : le sol n\'est qu\'un habillage. On mélange, on ne remplace pas.',
      'Choisir la matière par altitude, pente ET couleur ; la hauteur seule dessine des bandes (le piège classique).',
      'Trois échelles : environ 3 m (sous les pieds), 40 m (parcelle), 700 m (grandes taches). Le détail fin disparaît vers 500 m.',
      'Anti-répétition : deux copies de la texture (l\'une tournée) mélangées par un bruit lent ; sans cela on voit le carrelage.',
      'Quatre couches dans une seule texture RGBA : un seul échantillon par échelle, c\'est léger pour iPhone et iPad.',
      'Petit relief calculé dans le shader à partir de la texture (pas de texture de normales) ; coupé sur téléphone.',
      'Tout est fabriqué par le code : aucune image à télécharger, aucun droit à vérifier (le corpus photo IA-Pei reste exclu).',
      'Mesurer avec des captures à ras du sol en plusieurs lieux (Saint-Pierre, Grand Brûlé, Plaine des Sables, forêt) avant de dire que c\'est fini.'
    ],
    pieges: [
      'Texture trop étirée sur les pentes : le bruit s\'étire. Ici la pente va vers le basalte (couche fissurée) et on ne projette qu\'en plan.',
      'Précision des flottants : les coordonnées du monde sont grandes ; garder highp dans le fragment.',
      'Les dérivées (dFdx) sont nécessaires pour la pente : OK sur WebGL2, non testé sur appareils réels.',
      'SwiftShader ne prouve rien sur la vitesse d\'un iPhone : mesurer sur appareil avant de déclarer Stable.'
    ],
    parametres: { echellePas: 3.2, echelleParcelle: 45, detailFinJusqua: 500, detailMoyenJusqua: 3500, reliefDefaut: 5.5e-5, texturePetit: 128, textureNormal: 256 }
  };

  /* ============================================================ la fabrication des textures */
  function hash(x, y, s) { var h = Math.imul(x + s * 7919, 374761393) ^ Math.imul(y + s * 104729, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  // bruit de valeurs périodique (la texture se répète sans couture), fréquence f en x et g en y
  function bruit(u, v, f, s, g) {
    g = g || f; var x = u * f, y = v * g, a = Math.floor(x), b = Math.floor(y), p = x - a, q = y - b;
    p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q);
    function h(i, j) { return hash(((i % f) + f) % f, ((j % g) + g) % g, s); }
    return (h(a, b) * (1 - p) + h(a + 1, b) * p) * (1 - q) + (h(a, b + 1) * (1 - p) + h(a + 1, b + 1) * p) * q;
  }
  function fbm(u, v, f, o, s) { var t = 0, a = .5, n = 0; for (var i = 0; i < o; i++) { t += a * bruit(u, v, f << i, s + i); n += a; a *= .5; } return t / n; }
  // cellules périodiques : F1, F2 et identité de la cellule la plus proche
  function cellules(u, v, f, s) {
    var x = u * f, y = v * f, a = Math.floor(x), b = Math.floor(y), d1 = 9, d2 = 9, id = 0;
    for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
      var ci = a + i, cj = b + j, wi = ((ci % f) + f) % f, wj = ((cj % f) + f) % f;
      var px = ci + hash(wi, wj, s), py = cj + hash(wi, wj, s + 31), d = Math.sqrt((px - x) * (px - x) + (py - y) * (py - y));
      if (d < d1) { d2 = d1; d1 = d; id = hash(wi, wj, s + 77); } else if (d < d2) d2 = d;
    }
    return [d1, d2, id];
  }
  function borne(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }

  function fabriquer(taille, graine) {
    taille = taille || 256; graine = graine == null ? 974 : graine;
    if (taille < 16 || taille > 1024 || (taille & (taille - 1))) throw new Error('KwFX_SOL : la taille doit être une puissance de 2 entre 16 et 1024');
    var data = new Uint8Array(taille * taille * 4), s = graine;
    for (var y = 0; y < taille; y++) for (var x = 0; x < taille; x++) {
      var u = x / taille, v = y / taille, i = (y * taille + x) * 4;
      var c = cellules(u, v, 7, s), fis = Math.min(1, (c[1] - c[0]) * 3.2), pores = fbm(u, v, 16, 4, s + 3);
      var basalte = .62 * fis * (.7 + .5 * pores) + .38 * pores - (bruit(u, v, 64, s + 9) > .83 ? .22 : 0);
      var brins = bruit(u, v, 160, s + 5, 48) * .4 + bruit(u, v, 96, s + 6, 40) * .35 + bruit(u, v, 64, s + 8, 64) * .25;
      var herbe = .62 * brins + .38 * fbm(u, v, 6, 3, s + 7);
      var h = cellules(u, v, 14, s + 11), humus = .5 * ((1 - Math.min(1, h[0] * 1.5)) * (.55 + .45 * h[2])) + .5 * fbm(u, v, 24, 3, s + 13);
      var g = cellules(u, v, 34, s + 17), grit = .55 * (Math.max(0, 1 - g[0] * 2.6) * (.45 + .55 * g[2])) + .25 * bruit(u, v, 128, s + 19) + .2 * fbm(u, v, 10, 3, s + 21);
      data[i] = borne(basalte * 255); data[i + 1] = borne(herbe * 255); data[i + 2] = borne(humus * 255); data[i + 3] = borne(grit * 255);
    }
    return data;
  }

  /* ============================================================ le shader */
  var FRAG_DEF = 'uniform sampler2D kwSolTex;\nuniform float kwSolAmt,kwSolBump,kwSolU,kwSolEx;\nvarying vec3 kwSolPos;\nfloat kwH=.5,kwFadeNear=0.;\n' +
    'float kwSolHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n' +
    'float kwSolNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kwSolHash(i),kwSolHash(i+vec2(1,0)),f.x),mix(kwSolHash(i+vec2(0,1)),kwSolHash(i+vec2(1,1)),f.x),f.y);}\n';

  // Hex-tiling (Heitz et Neyret 2018, Mikkelsen 2022 ; même algorithme que KwFX_TEXTURES) : trois lectures décalées de la texture de détail,
  // mélangées en gardant le contraste. Casse la répétition des couches de détail vues de loin. Opt-in : appliquer(..., { hex: true }).
  var FRAG_HEX = 'uniform vec4 kwSolMoy;\n' +
    'vec4 kwSolTap(vec2 uv,vec2 dx,vec2 dy,vec2 id){vec2 h=vec2(kwSolHash(id+1.7),kwSolHash(id+9.3));return textureGrad(kwSolTex,uv+h,dx,dy);}\n' +
    'vec4 kwSolHexTex(vec2 uv){vec2 st=uv*2.0785;vec2 sk=vec2(st.x-.57735027*st.y,1.15470054*st.y);vec2 b=floor(sk),f=fract(sk);float z=1.-f.x-f.y;float w1,w2,w3;vec2 v1,v2,v3;\n' +
    ' if(z>0.){w1=z;w2=f.y;w3=f.x;v1=b;v2=b+vec2(0,1);v3=b+vec2(1,0);}else{w1=-z;w2=1.-f.y;w3=1.-f.x;v1=b+vec2(1,1);v2=b+vec2(1,0);v3=b+vec2(0,1);}\n' +
    ' vec2 dx=dFdx(uv),dy=dFdy(uv);vec4 m=kwSolMoy;vec4 c1=kwSolTap(uv,dx,dy,v1)-m,c2=kwSolTap(uv,dx,dy,v2)-m,c3=kwSolTap(uv,dx,dy,v3)-m;\n' +
    ' float n=sqrt(w1*w1+w2*w2+w3*w3);return clamp(m+(w1*c1+w2*c2+w3*c3)/max(n,.0001),0.,1.);}\n';
  var LIGNE_A1 = ' vec4 a1=texture2D(kwSolTex,p/3.2);', LIGNE_MD = ' vec4 md=texture2D(kwSolTex,p/45.+vec2(.2,.8));';

  var FRAG_COLOR = [
    '#include <alphamap_fragment>',
    'if(kwSolAmt>.001){',
    ' vec3 gp=kwSolPos;',
    ' float M=kwSolU;                                          // unités du monde par mètre',
    ' float distM=distance(cameraPosition,gp)/M;',
    ' vec3 gn=normalize(cross(dFdx(gp),dFdy(gp)));',
    ' float slope=1.-abs(gn.y);',
    ' float alt=gp.y/(M*kwSolEx);                              // mètres',
    ' float land=smoothstep(2.*M,30.*M,gp.y);',
    ' vec3 base=diffuseColor.rgb;',
    ' float lum=dot(base,vec3(.2126,.7152,.0722));',
    ' float gr=smoothstep(-.01,.07,base.g-max(base.r,base.b));   // végétation vue par le satellite',
    ' float dk=1.-smoothstep(.05,.2,lum);',
    ' vec2 p=gp.xz/M;                                           // mètres',
    ' vec4 a1=texture2D(kwSolTex,p/3.2);',
    ' vec4 a2=texture2D(kwSolTex,vec2(p.y,-p.x)/4.3+vec2(.37,.61));',
    ' float mix1=smoothstep(.3,.7,kwSolNoise(p*.06));',
    ' vec4 nr=mix(a1,a2,mix1);',
    ' vec4 md=texture2D(kwSolTex,p/45.+vec2(.2,.8));',
    ' float macro=kwSolNoise(p*.0016)*.6+kwSolNoise(p*.007)*.4;',
    ' float fN=1.-smoothstep(40.,550.,distM);',
    ' float fM=1.-smoothstep(400.,3500.,distM);',
    ' vec4 d=mix(vec4(.5),md,fM*.8); d=mix(d,nr,fN); kwFadeNear=fN;',
    ' float wRock=clamp(smoothstep(.16,.5,slope)+dk*(1.-gr)*.85,0.,1.)*land;',
    ' float wLap=(1.-gr)*smoothstep(1800.,2150.,alt)*(1.-wRock)*land;',
    ' float wSand=(1.-smoothstep(30.*M,100.*M,gp.y))*(1.-gr)*(1.-wRock)*smoothstep(.1,.3,lum)*land;',
    ' float forest=smoothstep(.42,.62,kwSolNoise(p*.009)+(alt-700.)/2600.)*smoothstep(450.,800.,alt)*(1.-smoothstep(1700.,2000.,alt));',
    ' float wHum=gr*forest*(1.-wRock)*land;',
    ' float wGra=gr*(1.-forest)*(1.-wRock)*(1.-smoothstep(1500.,2100.,alt))*land;',
    ' float wLat=(1.-gr)*(1.-wRock)*(1.-wSand)*(1.-wLap)*(1.-smoothstep(900.,1500.,alt))*land*smoothstep(.12,.25,lum);',
    ' float wSum=wRock+wLap+wSand+wHum+wGra+wLat+1e-4;',
    ' vec3 cRock=mix(base,vec3(.30,.285,.275),.62)*(.5+1.05*d.r);',
    ' vec3 cLap=mix(vec3(.36,.17,.105),vec3(.07,.058,.055),smoothstep(.28,.62,kwSolNoise(p*.05)*.55+kwSolNoise(p*.4)*.25+d.a*.45))*(.4+1.25*d.a)*(.9+.2*macro);',
    ' vec3 cSand=base*vec3(1.04,1.0,.93)*(.82+.42*d.a);',
    ' vec3 cHum=mix(base,vec3(.19,.145,.10),.5)*(.5+1.0*d.b);',
    ' vec3 cGra=mix(base,vec3(.30,.44,.13),.32)*(.58+.8*d.g)*(.9+.2*macro);',
    ' cGra=mix(cGra,cGra*vec3(1.3,1.12,.62),smoothstep(.56,.78,kwSolNoise(p*.026))*fM);',
    ' cGra=mix(cGra,cGra*vec3(.72,.92,.72),smoothstep(.6,.8,kwSolNoise(p*.011+4.))*.7);',
    ' vec3 cLat=mix(base,vec3(.47,.25,.15),.5)*(.6+.8*mix(d.b,d.a,.5));',
    ' vec3 col=(cRock*wRock+cLap*wLap+cSand*wSand+cHum*wHum+cGra*wGra+cLat*wLat)/wSum;',
    ' float cover=clamp(wSum,0.,1.)*mix(.6,1.,fM)*kwSolAmt;',
    ' diffuseColor.rgb=mix(base,col,cover);',
    ' kwH=(wRock*d.r+wGra*d.g*.6+wHum*d.b+(wSand+wLap+wLat)*d.a)/wSum;',
    '}'
  ].join('\n');

  var FRAG_BUMP = [
    '#include <normal_fragment_maps>',
    'if(kwSolBump>0.&&kwFadeNear>.01){',
    ' vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);',
    ' vec3 R1=cross(sy,normal),R2=cross(normal,sx);float det=dot(sx,R1);',
    ' vec2 dh=vec2(dFdx(kwH),dFdy(kwH));',
    ' vec3 vg=sign(det)*(dh.x*R1+dh.y*R2);',
    ' normal=normalize(abs(det)*normal-vg*kwSolBump*kwFadeNear);',
    '}'
  ].join('\n');

  function appliquer(THREE, renderer, mat, o) {
    o = o || {};
    if (!THREE || !mat) throw new Error('KwFX_SOL.appliquer(THREE, renderer, materiau, options)');
    var petit = !!o.petit, taille = petit ? 128 : 256;
    var data = fabriquer(taille, o.graine);
    var tex = new THREE.DataTexture(data, taille, taille, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true; tex.colorSpace = THREE.NoColorSpace;
    var aniso = renderer && renderer.capabilities ? renderer.capabilities.getMaxAnisotropy() : 1;
    tex.anisotropy = Math.min(petit ? 4 : 8, aniso); tex.needsUpdate = true;
    var U = {
      kwSolTex: { value: tex },
      kwSolAmt: { value: o.montant == null ? 1 : o.montant },
      kwSolBump: { value: petit ? 0 : (o.relief == null ? SAVOIR.parametres.reliefDefaut : o.relief) },
      kwSolU: { value: o.metre || .001 },
      kwSolEx: { value: o.exageration || 1 }
    };
    // Hex-tiling : seulement si demandé, avec WebGL2 (textureGrad) et si les deux lignes du shader sont bien là. Sur téléphone : couche large seulement.
    var hex = o.hex === true && !(renderer && renderer.capabilities && renderer.capabilities.isWebGL2 === false);
    var fragColor = FRAG_COLOR;
    if (hex) {
      var f2 = FRAG_COLOR.replace(LIGNE_MD, ' vec4 md=kwSolHexTex(p/45.+vec2(.2,.8));');
      if (f2 === FRAG_COLOR) { hex = false; if (typeof console !== 'undefined') console.warn('KwFX Sol : hex-tiling ignoré, shader inattendu'); }
      else { fragColor = petit ? f2 : f2.replace(LIGNE_A1, ' vec4 a1=kwSolHexTex(p/3.2);'); }
    }
    if (hex) {
      var moy = [0, 0, 0, 0], nPx = taille * taille, ip;
      for (ip = 0; ip < data.length; ip += 4) { moy[0] += data[ip]; moy[1] += data[ip + 1]; moy[2] += data[ip + 2]; moy[3] += data[ip + 3]; }
      U.kwSolMoy = { value: new THREE.Vector4(moy[0] / nPx / 255, moy[1] / nPx / 255, moy[2] / nPx / 255, moy[3] / nPx / 255) };
    }
    var avant = mat.onBeforeCompile;
    mat.onBeforeCompile = function (sh, rr) {
      if (avant) avant.call(mat, sh, rr);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 kwSolPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nkwSolPos=position;');
      sh.fragmentShader = FRAG_DEF + (hex ? FRAG_HEX : '') + sh.fragmentShader;
      sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', fragColor).replace('#include <normal_fragment_maps>', FRAG_BUMP);
    };
    var cle = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.customProgramCacheKey = function () { return cle + '|kwSol1' + (hex ? 'h' : ''); };
    mat.needsUpdate = true;
    return {
      tex: tex, uniforms: U, taille: taille, hex: hex,
      regler: function (r) { r = r || {}; if (r.montant != null) U.kwSolAmt.value = r.montant; if (r.relief != null) U.kwSolBump.value = r.relief; return this; },
      liberer: function () { tex.dispose(); U.kwSolAmt.value = 0; }
    };
  }

  global.KwFX_SOL = { version: '1.0', savoir: SAVOIR, fabriquer: fabriquer, appliquer: appliquer, _test: { bruit: bruit, cellules: cellules, FRAG_COLOR: FRAG_COLOR } };
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, global.KwFX_SOL);
  if (typeof module !== 'undefined' && module.exports) module.exports = global.KwFX_SOL;
})(typeof window !== 'undefined' ? window : this);
