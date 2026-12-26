/* KwFX Sols 1.3 (25 décembre 2026 ; carte relevée et plages le 26) : des sols photographiés à la place du grain de la photo aérienne.
 *
 * Près de l'œil, une photo aérienne (BD ORTHO, environ 20 à 60 cm par point) devient une bouillie floue : on voit
 * « la prise de vue satellite ». Ce module garde la photo pour les couleurs et la répartition (où est l'herbe, où est
 * la terre rouge), et pose dessus le grain de neuf sols photographiés (ambientCG, CC0) : gazon, herbe clairsemée,
 * terre rouge, litière, gratons, enrobé, béton, sable, galets. Plus on s'éloigne, plus la photo reprend la main.
 *
 * La nature du sol n'est relevée nulle part : elle est déduite de la couleur de la photo (niveau C). Le dire à l'écran.
 *
 *   KwFX_SOLS.charger({ THREE, base: 'chemin/vers/textures/', unite: 1 })  -> Promise<S>   (unite : mètres par unité de la scène ; 1000 pour une scène en km)
 *   S.uniforms : à ajouter aux uniformes d'un matériau (onBeforeCompile)
 *   S.glsl     : déclarations et fonction  vec3 kwSol(vec3 photo, vec3 P, float d, float ct)  (photo en couleur linéaire, P position monde, d distance à
 *                l'œil en unités de la scène, ct contraste local de la photo, 0 si inconnu : il sépare les galets d'une rivière d'un béton)
 *   S.maj(camera) : à appeler à chaque image (recale l'origine du grain, sans saut visible)
 *   S.force(0..1), S.carreau(id, taille) -> canevas d'un sol, S.liberer()
 *   1.2 : S.carte({ donnees: RVBA, l, h, x0, z0, x1, z1 }) : une carte relevée (végétation dans l'infrarouge, lits de ravine) corrige la couleur
 *   1.3 : S.littoral(base, nom) -> Promise<bool> : charge base + nom + '.json/.png' (outils/voirie-blender/littoral.py), même repère que la scène.
 *   Sable et galets de plage ne sont posés que là où l'IGN relève une zone d'estran (BD TOPO, Licence Ouverte, précision 3 m) ;
 *   sable noir ou clair, c'est la clarté de la photo qui le dit.
 *   KwFX_SOLS.classer(r, g, b, { relief, alt, plage, lit: [galets, sable, rocher], carte: { veg, lit } }) -> 11 poids (couleur sRGB 0..1), même calcul que le shader, pour les tests et les outils
 *   ?sols=0 : charger() rend null, le jeu garde son ancien sol.
 */
(function (global) {
  'use strict';
  var VERSION = '1.3';
  var NOMS = ['gazon', 'friche', 'terre-rouge', 'litiere', 'gratons', 'enrobe', 'beton', 'sable', 'galets', 'sable-noir', 'galets-plage'];
  var N = NOMS.length;
  /* période commune de tous les carreaux (et de leur échelle × 4) : décaler l'origine d'un multiple ne change rien à l'image */
  var PERIODE = 96;
  /* part de la teinte du carreau (le reste garde la teinte de la photo), par sol */
  var TEINTE = [0.62, 0.5, 0.42, 0.5, 0.5, 0.7, 0.45, 0.45, 0.45, 0.6, 0.75];

  function voulu() { try { return !(global.location && new URLSearchParams(global.location.search).get('sols') === '0'); } catch (e) { return true; } }

  function ss(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  /* la classification, écrite deux fois à l'identique : ici (tests, outils) et dans le shader */
  /* opt : { relief: contraste local de la photo 0..1 (galets), alt: altitude en mètres (le sable reste près de la mer), plage: 25 } */
  function classer(r, g, b, opt) {
    opt = opt || {}; var ct = opt.relief || 0, alt = opt.alt == null ? 0 : opt.alt, plage = opt.plage == null ? 25 : opt.plage;
    var l = 0.3 * r + 0.59 * g + 0.11 * b, sat = Math.max(r, g) - Math.min(r, g, b);  /* une ombre bleue n'est pas une couleur */
    var vg = ss(0, 0.12, (g - Math.max(r, b)) / Math.max(l, 0.04));
    var sombre = 1 - ss(0.28, 0.4, l), noir = 1 - ss(0.06, 0.14, l);
    var rouge = ss(0.04, 0.13, r - g) * ss(0.0, 0.05, g - b) * (1 - vg);
    var beige = ss(0.02, 0.06, r - b) * ss(0.56, 0.68, l) * (1 - ss(0.1, 0.16, r - g)) * (1 - vg) * (1 - ss(plage, plage + 15, alt));
    var neutre = (1 - ss(0.05, 0.11, sat)) * (1 - vg), clair = neutre * ss(0.48, 0.58, l), rel = ss(0.015, 0.05, ct), moyen = neutre * ss(0.24, 0.32, l) * (1 - ss(0.46, 0.56, l));
    var w = [
      vg * (1 - sombre) * ss(0.06, 0.12, sat),
      vg * (1 - sombre) * (1 - ss(0.06, 0.12, sat)) + (1 - vg) * (1 - neutre) * (1 - rouge) * (1 - beige) * 0.35,
      rouge,
      vg * sombre + noir * 0.8,
      moyen * rel,
      neutre * (1 - ss(0.22, 0.32, l)) * (1 - noir) + moyen * (1 - rel),
      clair * (1 - rel),
      beige,
      clair * rel
    ];
    /* bord de mer relevé par l'IGN (1.3) : galets de plage, sable noir si la photo est sombre, sable clair sinon ; jamais sur l'eau */
    var lit = opt.lit || [0, 0, 0], eau = ss(0.04, 0.12, b - Math.max(r, g * 0.9));
    var gal = lit[0] * (1 - eau), sab = lit[1] * (1 - eau), mm = Math.max(gal, sab), fonce = 1 - ss(0.5, 0.64, l);
    for (var q = 0; q < 9; q++) w[q] *= 1 - mm;
    w[7] += sab * (1 - fonce); w.push(sab * fonce, gal);
    if (opt.carte) selonCarte(w, opt.carte.veg || 0, opt.carte.lit || 0);
    var s = 0; for (var i = 0; i < N; i++) s += w[i];
    if (s < 1e-4) { w[1] = 1; s = 1; }
    for (i = 0; i < N; i++) w[i] /= s;
    return w;
  }

  /* 1.2 : une carte relevée corrige la couleur. veg = végétation mesurée dans l'infrarouge (BD ORTHO IRC), lit = lit de ravine (BD Topage).
     Écrit deux fois à l'identique (ici et kwSolCarte dans le shader). */
  function selonCarte(w, v, L) {
    var m = 1 - 0.85 * v, k = 1 - 0.75 * L, i;
    for (i = 2; i < 9; i++) if (i !== 3) w[i] *= m;
    w[0] += v * 0.15; w[1] += v * 0.2; w[3] += v * 0.15;
    for (i = 0; i < 9; i++) if (i !== 8 && i !== 4) w[i] *= k;
    w[8] += L * 1.1; w[4] += L * 0.35;
  }

  var GLSL = [
    'precision highp sampler2DArray;uniform sampler2DArray tSol;uniform vec3 uSolMoy[11];uniform float uSolPas[11],uSolTeinte[11],uSolForce,uSolU,uSolPres,uSolLoin,uSolPlage,uSolCarteOn;uniform vec2 uSolO;uniform sampler2D tSolCarte;uniform vec4 uSolCarteB;',
    'uniform sampler2D tLitI,tLitA;uniform vec4 uLitB,uLitG;uniform vec2 uLitP;',
    'float kwSs(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}',
    /* masque du bord de mer : quadrillage (uLitB : x0, z0, case, marche) de tuiles rangées dans un atlas (uLitG : nx, nz, colonnes, points par tuile) */
    'vec3 kwLit(vec2 f){if(uLitB.w<.5)return vec3(0.);vec2 c=(f-uLitB.xy)/uLitB.z;if(c.x<0.||c.y<0.||c.x>=uLitG.x||c.y>=uLitG.y)return vec3(0.);',
    ' vec4 e=texelFetch(tLitI,ivec2(c),0);float id=floor(e.r*255.+.5)+256.*floor(e.g*255.+.5);if(id<.5)return vec3(0.);id-=1.;',
    ' float n=uLitG.w+2.;vec2 o=vec2(mod(id,uLitG.z),floor(id/uLitG.z))*n+1.+fract(c)*uLitG.w;return texture(tLitA,o/uLitP).rgb;}',
    'void kwSolPoids(vec3 c,float ct,float alt,vec3 lit,out float w[11]){float r=c.r,g=c.g,b=c.b,l=.3*r+.59*g+.11*b,sat=max(r,g)-min(r,min(g,b));',
    ' float vg=kwSs(0.,.12,(g-max(r,b))/max(l,.04)),sombre=1.-kwSs(.28,.4,l),noir=1.-kwSs(.06,.14,l),rouge=kwSs(.04,.13,r-g)*kwSs(0.,.05,g-b)*(1.-vg);',
    ' float beige=kwSs(.02,.06,r-b)*kwSs(.56,.68,l)*(1.-kwSs(.1,.16,r-g))*(1.-vg)*(1.-kwSs(uSolPlage,uSolPlage+15.,alt)),neutre=(1.-kwSs(.05,.11,sat))*(1.-vg),fr=kwSs(.06,.12,sat),clair=neutre*kwSs(.48,.58,l),rel=kwSs(.015,.05,ct),moyen=neutre*kwSs(.24,.32,l)*(1.-kwSs(.46,.56,l));',
    ' w[0]=vg*(1.-sombre)*fr;w[1]=vg*(1.-sombre)*(1.-fr)+(1.-vg)*(1.-neutre)*(1.-rouge)*(1.-beige)*.35;w[2]=rouge;w[3]=vg*sombre+noir*.8;',
    ' w[4]=moyen*rel;w[5]=neutre*(1.-kwSs(.22,.32,l))*(1.-noir)+moyen*(1.-rel);w[6]=clair*(1.-rel);w[7]=beige;w[8]=clair*rel;',
    ' float eau=kwSs(.04,.12,b-max(r,g*.9)),gal=lit.r*(1.-eau),sab=lit.g*(1.-eau),mm=max(gal,sab),fo=1.-kwSs(.5,.64,l);',
    ' for(int i=0;i<9;i++)w[i]*=1.-mm;w[7]+=sab*(1.-fo);w[9]=sab*fo;w[10]=gal;}',
    'void kwSolCarte(float v,float L,inout float w[11]){float m=1.-.85*v,k=1.-.75*L;for(int i=2;i<9;i++)if(i!=3)w[i]*=m;w[0]+=v*.15;w[1]+=v*.2;w[3]+=v*.15;',
    ' for(int i=0;i<9;i++)if(i!=8&&i!=4)w[i]*=k;w[8]+=L*1.1;w[4]+=L*.35;}',
    'float kwLum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}',
    /* un carreau à deux échelles : la grande (× 4, tournée) casse la répétition de la petite */
    'vec3 kwCarreau(vec2 m,int k){float p=uSolPas[k];vec3 a=texture(tSol,vec3(m/p,float(k))).rgb,b=texture(tSol,vec3(vec2(m.y,-m.x)/(p*4.)+.37,float(k))).rgb;',
    ' vec3 mo=max(uSolMoy[k],vec3(.01));return a*clamp(mix(1.,kwLum(b)/kwLum(mo),.6),.55,1.6);}',
    /* ct : contraste local de la photo (0 si le jeu ne le mesure pas) ; P.y * uSolU : altitude en mètres */
    'vec3 kwSol(vec3 photo,vec3 P,float d,float ct){float dm=d*uSolU,k=uSolForce*(1.-kwSs(uSolPres,uSolLoin,dm));if(k<.004)return photo;',
    ' vec3 s=pow(max(photo,vec3(0.)),vec3(1./2.2));float w[11];kwSolPoids(s,ct,P.y*uSolU,kwLit(P.xz),w);',
    ' if(uSolCarteOn>.5){vec2 q=(P.xz-uSolCarteB.xy)/(uSolCarteB.zw-uSolCarteB.xy);if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){vec4 C=texture(tSolCarte,q);if(C.g>.5)kwSolCarte(C.r,C.b,w);}}',
    ' int i1=0;float w1=-1.;for(int i=0;i<11;i++)if(w[i]>w1){w1=w[i];i1=i;}int i2=i1==0?1:0;float w2=-1.;for(int i=0;i<11;i++)if(i!=i1&&w[i]>w2){w2=w[i];i2=i;}',
    ' float t=w2/max(w1+w2,1e-4);vec2 m=(P.xz-uSolO)*uSolU;',
    /* les ombres de la photo aérienne sont bleues et bouchées : on les relève un peu, la scène fait ses propres ombres */
    ' float lp=kwLum(photo),om=1.-kwSs(.012,.09,lp);vec3 ph=mix(photo,vec3(lp)*vec3(1.05,1.,.92)*1.7,om*.55);lp=kwLum(ph);',
    ' vec3 c1=kwCarreau(m,i1),c2=t>.02?kwCarreau(m,i2):c1;',
    ' vec3 A1=ph*c1/max(uSolMoy[i1],vec3(.01)),B1=c1*lp/max(kwLum(uSolMoy[i1]),.01),A2=ph*c2/max(uSolMoy[i2],vec3(.01)),B2=c2*lp/max(kwLum(uSolMoy[i2]),.01);',
    ' vec3 s1=mix(A1,B1,uSolTeinte[i1]),s2=mix(A2,B2,uSolTeinte[i2]);',
    ' return mix(photo,mix(s1,s2,t),k);}'
  ].join('\n') + '\n';

  function charger(o) {
    o = o || {};
    if (!voulu()) return Promise.resolve(null);
    var T = o.THREE, base = o.base || 'textures/', unite = o.unite || 1;
    if (!T || !T.DataArrayTexture) return Promise.resolve(null);
    return Promise.all([
      fetch(base + 'sols.json').then(function (r) { if (!r.ok) throw new Error('sols.json ' + r.status); return r.json(); }),
      new Promise(function (ok, ko) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ko(new Error('sols-couleur.jpg')); }; im.src = base + 'sols-couleur.jpg'; })
    ]).then(function (r) {
      var info = r[0], img = r[1], t = info.taille, n = info.sols.length;
      var cv = document.createElement('canvas'); cv.width = t; cv.height = t * n;
      var x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
      var d = x.getImageData(0, 0, t, t * n).data;
      var A = new T.DataArrayTexture(new Uint8Array(d.buffer.slice(0)), t, t, n);
      A.format = T.RGBAFormat; A.wrapS = A.wrapT = T.RepeatWrapping; A.magFilter = T.LinearFilter; A.minFilter = T.LinearMipmapLinearFilter;
      A.generateMipmaps = true; A.anisotropy = o.anisotropie || 4; A.colorSpace = T.SRGBColorSpace; A.needsUpdate = true;
      cv.width = cv.height = 1;
      var moy = [], pas = [];
      info.sols.forEach(function (s, k) {
        var sr = 0, sg = 0, sb = 0, m = 0;
        for (var i = k * t * t * 4; i < (k + 1) * t * t * 4; i += 4 * 29) { sr += Math.pow(d[i] / 255, 2.2); sg += Math.pow(d[i + 1] / 255, 2.2); sb += Math.pow(d[i + 2] / 255, 2.2); m++; }
        moy.push(new T.Vector3(sr / m, sg / m, sb / m)); pas.push(s.metres);
      });
      var U = {
        tSol: { value: A }, uSolMoy: { value: moy }, uSolPas: { value: pas }, uSolTeinte: { value: TEINTE.slice(0, n) },
        uSolForce: { value: o.force == null ? 1 : o.force }, uSolU: { value: unite },
        uSolPres: { value: o.pres == null ? 70 : o.pres }, uSolLoin: { value: o.loin == null ? 340 : o.loin },
        uSolO: { value: new T.Vector2() }, uSolPlage: { value: o.plage == null ? 25 : o.plage },
        tSolCarte: { value: new T.DataTexture(new Uint8Array(4), 1, 1) }, uSolCarteB: { value: new T.Vector4(0, 0, 1, 1) }, uSolCarteOn: { value: 0 },
        tLitI: { value: null }, tLitA: { value: null }, uLitB: { value: new T.Vector4(0, 0, 1, 0) }, uLitG: { value: new T.Vector4(1, 1, 1, 1) }, uLitP: { value: new T.Vector2(1, 1) }
      };
      U.tSolCarte.value.needsUpdate = true;
      /* tant qu'aucun bord de mer n'est chargé, deux textures d'un point (le shader ne les lit pas : uLitB.w = 0) */
      var vide = new T.DataTexture(new Uint8Array(4), 1, 1); vide.needsUpdate = true; U.tLitI.value = U.tLitA.value = vide;
      var litT = [];
      function littoral(b2, nom) {
        nom = nom || 'littoral';
        /* l'image des tuiles est à côté (nom.png), ou dans le fichier même (champ png, pour un petit lieu : un fichier de moins) */
        return fetch(b2 + nom + '.json').then(function (r) { if (!r.ok) throw new Error(nom + '.json ' + r.status); return r.json(); }).then(function (L) {
          return new Promise(function (ok, ko) { var im = new Image(); im.onload = function () { ok([L, im]); }; im.onerror = function () { ko(new Error(nom + '.png')); }; im.src = L.png || b2 + nom + '.png'; });
        }).then(function (r) {
          var L = r[0], im = r[1], ix = new Uint8Array(L.nx * L.nz * 4);
          for (var k = 0; k < L.index.length; k++) { ix[k * 4] = L.index[k] & 255; ix[k * 4 + 1] = L.index[k] >> 8; }
          var I = new T.DataTexture(ix, L.nx, L.nz); I.magFilter = I.minFilter = T.NearestFilter; I.needsUpdate = true;
          var A = new T.Texture(im); A.generateMipmaps = false; A.minFilter = A.magFilter = T.LinearFilter; A.wrapS = A.wrapT = T.ClampToEdgeWrapping; A.flipY = false; A.needsUpdate = true;
          litT.forEach(function (t) { t.dispose(); }); litT = [I, A];
          U.tLitI.value = I; U.tLitA.value = A; U.uLitB.value.set(L.x0, L.z0, L.cellule, 1); U.uLitG.value.set(L.nx, L.nz, L.colonnes, L.tuile); U.uLitP.value.set(L.largeur, L.hauteur);
          return true;
        }).catch(function (e) { if (global.console) global.console.warn('[KwFX Sols] bord de mer', e); return false; });
      }
      var per = PERIODE / unite;
      return {
        version: VERSION, info: info, uniforms: U, glsl: GLSL, noms: info.sols.map(function (s) { return s.id; }),
        maj: function (cam) { if (!cam) return; var p = cam.position || cam; U.uSolO.value.set(Math.floor(p.x / per) * per, Math.floor(p.z / per) * per); },
        force: function (f) { U.uSolForce.value = Math.max(0, Math.min(1, f)); },
        /* un carreau seul, en canevas (taille en points, 256 par défaut), pour un outil qui a ses propres textures */
        carreau: function (id, taille) { var k = info.sols.findIndex(function (s) { return s.id === id; }); if (k < 0) return null; var n2 = taille || 256, c = document.createElement('canvas'); c.width = c.height = n2; c.getContext('2d').drawImage(img, 0, k * t, t, t, 0, 0, n2, n2); return c; },
        /* 1.2 : carte relevée { donnees: RVBA, l, h, x0, z0, x1, z1 } (rangée 0 = z0) ; R végétation, V = 255 si connu, B lit de ravine */
        littoral: littoral, sansLittoral: function () { U.uLitB.value.w = 0; },
        carte: function (c) {
          if (!c) { U.uSolCarteOn.value = 0; return; }
          var D = new T.DataTexture(c.donnees instanceof Uint8Array ? c.donnees : new Uint8Array(c.donnees.buffer, c.donnees.byteOffset, c.donnees.byteLength), c.l, c.h);
          D.format = T.RGBAFormat; D.magFilter = T.LinearFilter; D.minFilter = T.LinearFilter; D.needsUpdate = true;
          if (U.tSolCarte.value) U.tSolCarte.value.dispose();
          U.tSolCarte.value = D; U.uSolCarteB.value.set(c.x0, c.z0, c.x1, c.z1); U.uSolCarteOn.value = 1;
        },
        liberer: function () { A.dispose(); vide.dispose(); litT.forEach(function (t) { t.dispose(); }); if (U.tSolCarte.value) U.tSolCarte.value.dispose(); }
      };
    }).catch(function (e) { if (global.console) global.console.warn('[KwFX Sols]', e); return null; });
  }

  var SAVOIR = {
    sujet: 'sols : des sols photographiés à la place du grain de la photo aérienne', version: VERSION, date: '2026-12-26', moduleNom: 'kwelafe-fx-sols.js',
    resume: 'Près de l\'œil, la photo aérienne garde les couleurs et la répartition, et reçoit le grain de onze sols photographiés (CC0) : gazon, herbe clairsemée, terre rouge, litière, gratons, enrobé, béton, sable, galets, et au bord de mer sable noir et galets de plage. La photo reprend la main au loin.',
    quand: ['un sol habillé par une photo aérienne (BD ORTHO) vu à pied, en voiture ou en vol bas', 'abords d\'une route relevée', 'campagne autour d\'une ville'],
    regles: [
      'Sans carte, la nature du sol est déduite de la couleur de la photo aérienne (niveau C) : le dire à l\'écran, ne jamais la présenter comme un relevé.',
      'Avec S.carte (1.2), la végétation vient de l\'infrarouge de la BD ORTHO IRC et les lits de ravine de la BD Topage (niveau B) : ce qui pousse n\'est plus pris pour du béton, le lit est en galets ; l\'espèce d\'herbe et la taille des galets restent devinées.',
      'Les carreaux sont des photos CC0 (ambientCG) retouchées, grandes taches aplaties pour que la répétition ne fasse pas de damier ; tous ont une taille qui divise 96 m, pour recaler l\'origine sans saut (S.maj(camera) à chaque image).',
      'Deux sols au plus par point (les deux plus probables) et deux échelles par sol : quatre lectures de texture, pas plus, pour tenir sur tablette.',
      'Une scène en kilomètres passe unite: 1000 ; les distances pres et loin restent en mètres.',
      'Ne pas l\'empiler avec un autre grain posé par règle sur le même sol (un motif posé partout se voit comme une grille).',
      'Sable noir et galets de plage seulement là où l\'IGN relève une zone d\'estran (S.littoral, outils/voirie-blender/littoral.py) : jamais devinés d\'après la couleur, une route du front de mer est aussi sombre qu\'une plage de sable noir.',
      'Le masque du bord de mer se fabrique dans le repère de la scène du jeu (Papang : kilomètres de cadre.py ; labo : mètres autour du centre de la photo).'
    ]
  };
  var API = { version: VERSION, noms: NOMS.slice(), periode: PERIODE, teintes: TEINTE.slice(), voulu: voulu, classer: classer, charger: charger, glsl: GLSL,
    regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR, etat: function () { return { version: VERSION, voulu: voulu() }; } };
  global.KwFX_SOLS = API;
  if (global.KwFX) global.KwFX.sols = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
