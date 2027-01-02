/*!
 * KwFX Cinéma v1.6 « Cinéma » : le post-traitement premium des jeux three.js, en un seul passage final.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Ce que les grands studios appellent « la chaîne d'image ». La scène est rendue en lumière réelle (HDR, avec profondeur), puis :
 *   - bloom doux : les reflets du soleil sur la mer et les lumières vives débordent comme au cinéma
 *   - ombres de contact (occlusion ambiante par la profondeur) : les creux, les vallées et les pieds de falaise se creusent
 *   - brume atmosphérique par la profondeur : le lointain bleuit, et se dore face au soleil
 *   - rayons de soleil (crépuscule) : le soleil perce derrière les reliefs, la lumière se coupe aux crêtes
 *   - profondeur de champ « maquette » : l'avant et le lointain s'adoucissent autour de la distance mise au point
 *   - tonalité filmique (ACES), étalonnage selon l'heure (chaud en haut, froid dans l'ombre), vignette, grain
 *
 *   const C = KwFX_CINEMA.installer({ THREE, renderer, scene, camera, soleil: dirLight, heure: 'reelle', intensite: 1 });
 *   // dans la boucle du jeu : remplacer  renderer.render(scene, camera)  par  C.rendre()
 *   C.heure(18.5) | C.heure('reelle')       C.regler({ bloom, ao, brume, rayons, flou, vignette, grain, exposition, mise })
 *   C.mise(distance)   // distance mise au point, à mettre à jour à chaque image (ex. caméra → personnage)
 *   mouvement (0..1, 0 par défaut) : flou de mouvement de la caméra (vecteurs reprojetés depuis la profondeur, 8 échantillons, étalement limité à 4 % de l'écran, coupé avec « Réduire les animations » et sous le niveau 2) ; aberration (0..1, 0 par défaut) : franges rouge/bleu sur les bords, très douces
 *   tonalite: 'aces' | 'aucune' | 'douce' (v1.5 : les couleurs d'un jeu sans tonalité, mais les blancs trop forts gardent leur relief au lieu d'être coupés)  (par défaut celle du renderer : un jeu sans tonalité garde ses couleurs, sans ACES)
 *   C.niveau()  // 0..3 (3 = tout, 2 = sans flou, 1 = bloom + brume, 0 = rendu direct)     C.niveau(2) // le fixe
 *   C.etat()    C.activer(false)  C.liberer()
 *   v1.1 : niveauMax (0..3, plafond que la qualité adaptative ne dépasse pas), cadence (durée d'image visée en ms, 16,7 par défaut ; 33,3 pour un
 *   labo limité à 30 images par seconde), trou (ms : au-delà, l'écart entre deux rendus est une pause, pas une image lente ; 0 = jamais),
 *   v1.2 : aoFin (true : occlusion ambiante fine, 16 prises en spirale orientées par la normale, normale relue proprement dans la profondeur,
 *   rebond de lumière approché) ; reflets (0..1,5 : reflets d'écran sur les surfaces à plat, le rayon marche dans l'image déjà rendue),
 *   refletsF0 (réflexion de face, 0,06), refletsSol (pente minimale, 0,9 = presque à plat), refletsY ([bas, haut] en hauteur du monde),
 *   flaques (0..1 : part du sol couverte de flaques après la pluie, seules les flaques reflètent), flaquesEchelle, refletsCiel ([r, v, b] :
 *   la couleur rendue quand le rayon sort de l'image), refletsLoin (distance où les reflets s'éteignent, 90),
 *   refletsEtale (0 : miroir ; 0,2 à 0,4 : eau qui remue, le reflet s'étale et s'efface avec la distance de l'objet). Sans ces options, même image qu'avant.
 *   v1.3 : taa (true : anti-crénelage temporel. La caméra tremble d'une fraction de pixel à chaque image, suite de Halton sur 8 images, et
 *   les images s'accumulent dans un historique relu là où le point se trouvait, d'après la profondeur ; l'historique est ramené dans la
 *   boîte des 9 voisins. Il remplace alors l'anti-crénelage du moteur (MSAA) et le FXAA. Seul le mouvement de la caméra est compensé :
 *   un objet qui bouge vite garde une légère traîne, que la boîte des voisins limite) ; net (0..1, 0 par défaut : netteté rendue après
 *   l'accumulation ; mesurée, elle éloigne l'image de la référence, d'où le 0) ; taaBoite (1,25 : largeur de la boîte des voisins, en écarts types) ; taaPoids (0,93).
 *   v1.4, pose longue : regler({ taaBoite: 99, taaPoids: 0.985 }) sur une scène immobile fait la moyenne exacte des images (jusqu'à 64) :
 *   la lampe change de place sur le disque du soleil à chaque image, l'ombre dure devient l'ombre vraie. C.reprendre() recommence la moyenne.
 *   C.affinage() : nombre d'images à rendre encore après un changement pour que l'accumulation se pose (8 avec le taa, 0 sinon), pour les
 *   scènes rendues à la demande. ?taa=0 / ?taa=1 force. Sans l'option, même image qu'avant.
 *   cielHDR (true quand le ciel est en lumière réelle, comme le ciel calculé de KwFX Plateau : il passe alors par la même tonalité que la scène)
 *   v1.5 (29 déc. 2026) : apres (fonction appelée juste après le dessin de la scène, dans la même cible : un jeu qui dessine une seconde scène
 *   par-dessus la première, comme les routes relevées de Papang, la garde sous l'occlusion et les rayons) ; unite (combien d'unités de la scène
 *   font un mètre : 0,001 pour une carte en kilomètres ; règle les pas du reflet) ; mouvementNet (distance en deçà de laquelle le flou de
 *   mouvement ne touche rien : l'oiseau ou la voiture que l'on suit reste net, seul le décor file) ;
 *   refletsObjets (true : une eau qui renvoie déjà le ciel, comme KwFX_HOULE, ne reçoit que le reflet du rivage et des objets) ;
 *   aoLoin (0 = jamais : distance où l'occlusion fine s'éteint, pour une scène avec du brouillard). Sans ces options, même image qu'avant,
 *   sauf trois corrections : la normale relue est tournée vers l'œil (avant, un mur presque de profil au bord de l'image se rayait) ; l'occlusion fine lit la profondeur au centre du point ; une valeur de
 *   lumière impossible ne fait plus ni point noir ni tache.
 *   v1.6 (2 janv. 2027) : volume, le brouillard en volume. L'air a une épaisseur : il est plus dense près du sol, il dérive en bancs, il se dore du
 *   côté du soleil, et chaque lampe (phare, spot) y dessine son faisceau. Calculé à part, à la moitié de la finesse, puis remis sur l'image sans
 *   déborder des objets. volume: { densite (par mètre, 0,02 = légère brume ; 0 coupe), base (hauteur du sol), hauteur (épaisseur de la nappe, m),
 *   loin (m), bruit (0..1 : bancs), echelle, derive ([x, z] m/s), couleur ([r, v, b] en lumière réelle), soleil (0..2 : dorure face au soleil),
 *   lampes: [{ p: [x, y, z], d: [x, y, z], c: [r, v, b], portee, ouvre (cosinus du bord), plein (cosinus du cœur) }] (six au plus) }.
 *   C.volume({ ... }) change ce qu'on lui donne, à chaque image si besoin. ?volume=0 coupe. Sans l'option, même image qu'avant.
 *   Limites : les lampes n'y portent pas d'ombre, et c'est un calcul d'écran de plus, non mesuré sur iPhone ou iPad.
 *   refletsEpais (1,6 : épaisseur prêtée aux objets touchés par un reflet ; 4 dans un intérieur, où rien n'est mince : plus de grain dans le reflet).
 *   ?cine=0 coupe tout ; ?cine=2 fixe le niveau ; ?heure=18.5 force l'heure
 *
 * La qualité s'adapte toute seule : image trop lente pendant 2 s, on retire le flou, puis les rayons et l'ombre de contact, puis le
 * bloom, jusqu'au rendu direct d'origine ; on ne remonte que lentement (14 s calmes). Trois baisses en une minute verrouillent le niveau.
 * « Réduire les animations » : grain fixe. Sans WebGL2, sans profondeur ou sans cible flottante : le jeu garde son rendu d'origine.
 * Ne se combine pas avec fx.rendu3d / fx.superRes3d (qui ont leur propre compositeur) : choisir l'un ou l'autre par jeu.
 *
 * Non Stable. Mesuré en rendu logiciel seulement : pas de preuve de fluidité sur iPhone ou iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.6';

  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function lissage(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  /* ---------- étalonnage selon l'heure : exposition, saturation, teinte des hautes lumières (chaud), des ombres (froid), brume ---------- */
  // [heure, exposition, saturation, chaud r,g,b, froid r,g,b, brume r,g,b, densité de brume]
  var GRADES = [
    [0,    0.70, 0.78, 0.80, 0.92, 1.18, 0.62, 0.78, 1.25, 0.16, 0.24, 0.42, 0.9],
    [4.8,  0.70, 0.80, 0.84, 0.94, 1.14, 0.66, 0.80, 1.22, 0.20, 0.27, 0.45, 0.9],
    [5.9,  0.88, 0.96, 1.20, 1.02, 0.86, 0.78, 0.88, 1.12, 0.78, 0.60, 0.58, 1.1],
    [7.4,  1.04, 1.04, 1.10, 1.02, 0.94, 0.90, 0.96, 1.06, 0.58, 0.72, 0.84, 1.0],
    [10.5, 1.00, 1.05, 1.02, 1.01, 0.98, 0.94, 0.98, 1.04, 0.56, 0.74, 0.90, 1.0],
    [15,   1.00, 1.05, 1.04, 1.01, 0.96, 0.93, 0.97, 1.05, 0.58, 0.72, 0.88, 1.0],
    [17.4, 1.02, 1.10, 1.22, 1.00, 0.80, 0.84, 0.92, 1.10, 0.92, 0.70, 0.52, 1.2],
    [18.4, 0.94, 1.14, 1.30, 0.88, 0.72, 0.72, 0.84, 1.18, 0.88, 0.50, 0.46, 1.3],
    [19.3, 0.76, 0.96, 1.08, 0.82, 0.96, 0.62, 0.74, 1.24, 0.40, 0.34, 0.56, 1.1],
    [21,   0.70, 0.80, 0.82, 0.92, 1.16, 0.62, 0.78, 1.25, 0.18, 0.25, 0.43, 0.9],
    [24,   0.70, 0.78, 0.80, 0.92, 1.18, 0.62, 0.78, 1.25, 0.16, 0.24, 0.42, 0.9]
  ];

  function grade(h, k) {
    k = k == null ? 1 : k; h = ((num(h, 12) % 24) + 24) % 24;
    var i = 0; while (i < GRADES.length - 2 && h >= GRADES[i + 1][0]) i++;
    var a = GRADES[i], b = GRADES[i + 1], t = borne((h - a[0]) / (b[0] - a[0]), 0, 1);
    t = t * t * (3 - 2 * t);
    var m = function (j) { return mix(a[j], b[j], t); };
    // l'intensité règle l'écart avec un rendu neutre (1 = neutre) : 0 coupe l'étalonnage, 1 plein
    var n = function (v, neutre) { return mix(neutre, v, k); };
    return {
      exposition: n(m(1), 1), saturation: n(m(2), 1),
      chaud: [n(m(3), 1), n(m(4), 1), n(m(5), 1)], froid: [n(m(6), 1), n(m(7), 1), n(m(8), 1)],
      brume: [m(9), m(10), m(11)], densite: m(12)
    };
  }

  function heureReelle() { var d = new Date(); return d.getHours() + d.getMinutes() / 60; }

  /* ---------- profondeur de champ : cercle de confusion de 0 (net) à 1 (très flou), en lentille mince ---------- */
  function coc(z, mise, ouverture) {
    z = Math.max(1e-6, num(z, 1)); mise = Math.max(1e-6, num(mise, 1));
    return borne(Math.abs(1 - mise / z) * num(ouverture, 0.25), 0, 1);
  }

  /* ---------- profondeur du tampon → distance à la caméra (mêmes formules que le shader) ---------- */
  function lineariser(d, near, far) {
    var z = d * 2 - 1;
    return 2 * near * far / (far + near - z * (far - near));
  }

  /* ---------- qualité adaptative (testable sans navigateur) ---------- */
  function gouverneur(depart, fixe, max, cible, trou) {
    max = max == null ? 3 : borne(max | 0, 0, 3); var kc = Math.max(0.5, num(cible, 16.7) / 16.7); trou = num(trou, 0);
    var G = { max: max, niveau: borne(Math.min(depart, max), 0, 3), ema: 16.7, lent: 0, calme: 0, baisses: [], verrou: false, fixe: fixe == null ? null : borne(fixe, 0, 3) };
    if (G.fixe != null) G.niveau = G.fixe;
    G.image = function (dtMs, maintenantMs) {
      if (G.fixe != null) return G.niveau;
      if (trou > 0 && dtMs > trou) return G.niveau;   /* rendu à la demande : une pause n'est pas une image lente */
      dtMs = borne(num(dtMs, 16.7), 1, 100) / kc;
      G.ema = G.ema * 0.9 + dtMs * 0.1;
      if (G.ema > 27) { G.lent += dtMs; G.calme = 0; } else if (G.ema < 19) { G.calme += dtMs; G.lent = Math.max(0, G.lent - dtMs); } else { G.lent = Math.max(0, G.lent - dtMs); }
      if (G.lent > 2000 && G.niveau > 0) {
        G.niveau--; G.lent = 0; G.calme = 0; G.ema = 18;
        G.baisses.push(maintenantMs); G.baisses = G.baisses.filter(function (t) { return maintenantMs - t < 60000; });
        if (G.baisses.length >= 3) G.verrou = true;
      } else if (G.calme > 14000 && G.niveau < G.max && !G.verrou && !(G.baisses.length && maintenantMs - G.baisses[G.baisses.length - 1] < 20000)) {
        G.niveau++; G.calme = 0;
      }
      return G.niveau;
    };
    return G;
  }

  /* ---------- shaders ---------- */
  var VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  var FRAG_HAUT = [
    'precision highp float;',
    'varying vec2 vUv;',
    'uniform sampler2D tTexture; uniform vec2 uPas; uniform float uSeuil;'
  ].join('\n');

  // passe 1 : extraction des lumières vives (genou doux), 4 prises bilinéaires = descente en 1/4 de résolution
  var FRAG_BRILLANT = FRAG_HAUT + '\n' + [
    '// une seule valeur impossible ferait une tache de lumière dans tout le flou : elle compte pour zéro',
    'vec3 lu(vec2 o){ vec3 c = texture2D(tTexture, vUv + uPas * o).rgb; float l = c.r + c.g + c.b; return (isnan(l) || isinf(l)) ? vec3(0.0) : c; }',
    'void main(){',
    '  vec3 c = lu(vec2(-1.0,-1.0)) + lu(vec2(1.0,-1.0)) + lu(vec2(-1.0,1.0)) + lu(vec2(1.0,1.0));',
    '  c *= 0.25;',
    '  float l = max(max(c.r, c.g), c.b);',
    '  float k = clamp((l - uSeuil + 0.5) / 1.0, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);',
    '  c *= k * max(l - uSeuil, 0.0) / max(l, 1e-4);',
    '  gl_FragColor = vec4(min(c, vec3(8.0)), 1.0);',
    '}'
  ].join('\n');

  // passe 2 : flou gaussien séparable (5 prises grâce au filtrage bilinéaire)
  var FRAG_FLOU = FRAG_HAUT + '\n' + [
    'uniform vec2 uDir;',
    'void main(){',
    '  vec2 d = uDir * uPas;',
    '  vec3 c = texture2D(tTexture, vUv).rgb * 0.2270270270;',
    '  c += texture2D(tTexture, vUv + d * 1.3846153846).rgb * 0.3162162162;',
    '  c += texture2D(tTexture, vUv - d * 1.3846153846).rgb * 0.3162162162;',
    '  c += texture2D(tTexture, vUv + d * 3.2307692308).rgb * 0.0702702703;',
    '  c += texture2D(tTexture, vUv - d * 3.2307692308).rgb * 0.0702702703;',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'
  ].join('\n');


  // passe d'anti-aliasing (FXAA, version légère) : adoucit les bords crénelés des petits écrans, puis ajoute le grain
  var FRAG_FXAA = FRAG_HAUT + '\n' + [
    'uniform float uGrain; uniform float uTemps; uniform vec2 uRes;',
    'float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }',
    'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'void main(){',
    '  vec2 px = uPas;',
    '  vec3 rgbNW = texture2D(tTexture, vUv + vec2(-1.0, -1.0) * px).rgb; vec3 rgbNE = texture2D(tTexture, vUv + vec2(1.0, -1.0) * px).rgb;',
    '  vec3 rgbSW = texture2D(tTexture, vUv + vec2(-1.0, 1.0) * px).rgb; vec3 rgbSE = texture2D(tTexture, vUv + vec2(1.0, 1.0) * px).rgb;',
    '  vec3 rgbM = texture2D(tTexture, vUv).rgb;',
    '  float lNW = lum(rgbNW), lNE = lum(rgbNE), lSW = lum(rgbSW), lSE = lum(rgbSE), lM = lum(rgbM);',
    '  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))); float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));',
    '  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));',
    '  float reduce = max((lNW + lNE + lSW + lSE) * (0.25 * 0.125), 1.0 / 128.0);',
    '  float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + reduce);',
    '  dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * px;',
    '  vec3 rgbA = 0.5 * (texture2D(tTexture, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tTexture, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);',
    '  vec3 rgbB = rgbA * 0.5 + 0.25 * (texture2D(tTexture, vUv + dir * -0.5).rgb + texture2D(tTexture, vUv + dir * 0.5).rgb);',
    '  float lB = lum(rgbB);',
    '  vec3 c = (lB < lMin || lB > lMax) ? rgbA : rgbB;',
    '  c += (hash(vUv * uRes + uTemps * 7.31) - 0.5) * uGrain;',
    '  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  /* ---------- anti-crénelage temporel (v1.3). Principe publié (Karis 2014, Salvi 2016), écrit ici, aucun code de moteur. ---------- */
  function halton(i, base) { var f = 1, r = 0; while (i > 0) { f /= base; r += f * (i % base); i = Math.floor(i / base); } return r; }
  /* le décalage de l'image n, en fraction de pixel (de -0,5 à 0,5), sur une suite de `suite` images */
  function tremblement(n, suite) { suite = suite || 8; var i = (((n | 0) % suite) + suite) % suite + 1; return [halton(i, 2) - 0.5, halton(i, 3) - 0.5]; }
  /* part de l'historique dans l'image rendue : monte avec le nombre d'images accumulées (moyenne exacte au début), plafonnée */
  function poidsHistorique(images, plafond) { images = Math.max(0, images | 0); return Math.min(plafond == null ? 0.93 : plafond, images / (images + 1)); }

  var FRAG_TAA = [
    'precision highp float;',
    'varying vec2 vUv;',
    'uniform sampler2D tCur; uniform sampler2D tHist; uniform sampler2D tProf;',
    'uniform vec2 uPx; uniform mat4 uInvVP; uniform mat4 uVPPrec; uniform float uPoids; uniform float uBoite;',
    '// compression réversible : un point très lumineux ne pèse pas plus qu\'un autre, il ne scintille plus',
    'vec3 comp(vec3 c){ c = max(c, vec3(0.0)); return c / (1.0 + max(max(c.r, c.g), c.b)); }',
    'vec3 decomp(vec3 c){ return c / max(1.0 - max(max(c.r, c.g), c.b), 1e-3); }',
    '// historique relu en bicubique (Catmull-Rom, 5 prises bilinéaires) : relire en bilinéaire à chaque image finit par tout adoucir',
    'vec3 histo(vec2 uv){',
    '  vec2 p = uv / uPx - 0.5; vec2 f = fract(p); vec2 c = (floor(p) + 0.5) * uPx;',
    '  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));',
    '  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);',
    '  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));',
    '  vec2 w3 = f * f * (-0.5 + 0.5 * f);',
    '  vec2 w12 = w1 + w2; vec2 t12 = c + (w2 / w12) * uPx; vec2 t0 = c - uPx; vec2 t3 = c + 2.0 * uPx;',
    '  vec4 s = vec4(texture2D(tHist, vec2(t12.x, t0.y)).rgb, 1.0) * (w12.x * w0.y)',
    '         + vec4(texture2D(tHist, vec2(t0.x, t12.y)).rgb, 1.0) * (w0.x * w12.y)',
    '         + vec4(texture2D(tHist, vec2(t12.x, t12.y)).rgb, 1.0) * (w12.x * w12.y)',
    '         + vec4(texture2D(tHist, vec2(t3.x, t12.y)).rgb, 1.0) * (w3.x * w12.y)',
    '         + vec4(texture2D(tHist, vec2(t12.x, t3.y)).rgb, 1.0) * (w12.x * w3.y);',
    '  return max(s.rgb / max(s.a, 1e-4), vec3(0.0));',
    '}',
    'void main(){',
    '  vec3 c = comp(texture2D(tCur, vUv).rgb);',
    '  vec3 m1 = c, m2 = c * c, mn = c, mx = c; float dMin = texture2D(tProf, vUv).r; vec2 dOff = vec2(0.0);',
    '  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {',
    '    if (i == 0 && j == 0) continue;',
    '    vec2 o = vec2(float(i), float(j)) * uPx; vec3 n = comp(texture2D(tCur, vUv + o).rgb);',
    '    m1 += n; m2 += n * n; mn = min(mn, n); mx = max(mx, n);',
    '    float d = texture2D(tProf, vUv + o).r; if (d < dMin) { dMin = d; dOff = o; }',
    '  }',
    '  m1 /= 9.0; vec3 sig = sqrt(max(m2 / 9.0 - m1 * m1, vec3(0.0)));',
    '  vec3 bmin = max(mn, m1 - uBoite * sig), bmax = min(mx, m1 + uBoite * sig);   // la boîte des voisins, resserrée par l\'écart type',
    '  // le point le plus proche du voisinage donne le déplacement : les bords fins gardent leur historique',
    '  vec2 uvp = vUv + dOff;',
    '  vec4 w = uInvVP * vec4(uvp * 2.0 - 1.0, dMin * 2.0 - 1.0, 1.0); w /= w.w;',
    '  vec4 q = uVPPrec * w; vec2 qv = q.xy / max(q.w, 1e-6) * 0.5 + 0.5;',
    '  vec2 mv = uvp - qv; vec2 hv = vUv - mv;',
    '  float ok = step(0.0, q.w) * step(0.0, hv.x) * step(hv.x, 1.0) * step(0.0, hv.y) * step(hv.y, 1.0);',
    '  vec3 h = comp(histo(hv)); if (uBoite < 50.0) h = clamp(h, bmin, bmax);   // v1.4, pose longue : la moyenne exacte, sans boîte',
    '  float px = length(mv / uPx);',
    '  float poids = uPoids * ok * (1.0 - 0.35 * clamp(px / 12.0, 0.0, 1.0));   // plus ça bouge, plus on fait confiance à l\'image neuve',
    '  gl_FragColor = vec4(decomp(mix(c, h, poids)), 1.0);',
    '}'
  ].join('\n');

  // v1.6, l'air en volume : pour chaque point, la lumière que l'air renvoie (rgb) et ce qui passe encore à travers (a)
  var NL = 6;
  var FRAG_VOLUME = [
    'precision highp float; varying vec2 vUv;',
    'uniform sampler2D tProf; uniform mat4 uInvVP; uniform vec3 uOeil; uniform vec3 uSol; uniform vec4 uA; uniform vec4 uB; uniform vec3 uCoul; uniform vec3 uSoleilC; uniform float uT; uniform vec2 uDer; uniform vec2 uRes;',
    'uniform int uN; uniform vec4 uLp[' + NL + ']; uniform vec4 uLd[' + NL + ']; uniform vec4 uLc[' + NL + '];   // place et portée ; axe et bord ; couleur et cœur',
    'float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }',
    'float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
    'float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }',
    '// uA : densité, base, hauteur, loin ; uB : bruit, échelle, soleil, libre',
    'float nappe(float y){ return uA.x * exp(-max(y - uA.y, 0.0) / uA.z); }',
    'void main(){',
    '  float d = texture2D(tProf, vUv).r; vec4 w = uInvVP * vec4(vUv * 2.0 - 1.0, min(d, 0.99999) * 2.0 - 1.0, 1.0); vec3 V = w.xyz / w.w - uOeil; float L = length(V); V /= L; if (d > 0.99999) L = uA.w; L = min(L, uA.w);',
    '  float j = ign(vUv * uRes), tr = 1.0, t0 = 0.0, mu = max(dot(V, uSol), 0.0); vec3 S = vec3(0.0), amb = uCoul + uSoleilC * uB.z * (0.12 + 1.4 * pow(mu, 5.0));',
    '  for (int i = 0; i < PAS; i++) {',
    '    float k = (float(i) + 1.0) / float(PAS), t1 = L * k * k; float t = mix(t0, t1, j); vec3 p = uOeil + V * t;',
    '    float D = nappe(p.y); if (uB.x > 0.0) { vec3 q = p * uB.y + vec3(uDer.x, 0.0, uDer.y) * uT * uB.y; D *= max(0.0, 1.0 + uB.x * 2.4 * (n3(q) * 0.65 + n3(q * 2.3 + 7.1) * 0.35 - 0.5)); }',
    '    float a = exp(-D * (t1 - t0)); S += tr * (1.0 - a) * amb; tr *= a; t0 = t1;',
    '  }',
    '  for (int l = 0; l < ' + NL + '; l++) {   // chaque lampe : seulement le bout du rayon qui traverse son faisceau',
    '    if (l >= uN) break; vec3 o = uOeil - (uLp[l].xyz + uLd[l].xyz * uLp[l].w * 0.5); float R = uLp[l].w * 0.62, b = dot(o, V), c = dot(o, o) - R * R, q = b * b - c; if (q <= 0.0) continue; q = sqrt(q);',
    '    float a0 = max(0.0, -b - q), a1 = min(L, -b + q); if (a1 <= a0) continue; float pas = (a1 - a0) / 9.0;',
    '    for (int i = 0; i < 9; i++) {',
    '      float t = a0 + pas * (float(i) + j); vec3 p = uOeil + V * t, e = p - uLp[l].xyz; float r = length(e); vec3 u = e / max(r, 1e-3);',
    '      float f = smoothstep(uLd[l].w, uLc[l].w, dot(u, uLd[l].xyz)) * pow(max(0.0, 1.0 - r / uLp[l].w), 2.0) / (0.35 + r * r * 0.12);',
    '      float D = nappe(p.y); S += uLc[l].rgb * f * D * pas * exp(-D * t) * (0.55 + 0.9 * pow(max(dot(u, -V), 0.0), 3.0));',
    '    }',
    '  }',
    '  gl_FragColor = vec4(S, tr);',
    '}'
  ].join('\n');

  // passe finale : tout le reste, en une seule lecture de l'image
  var FRAG_FINAL = [
    'precision highp float;',
    'varying vec2 vUv;',
    'uniform sampler2D tCouleur; uniform sampler2D tProf; uniform sampler2D tBloomA; uniform sampler2D tBloomB;',
    'uniform vec2 uRes; uniform float uNear; uniform float uFar; uniform vec2 uTanFov; uniform vec3 uSoleilVue; uniform vec2 uSoleilEcran; uniform float uSoleilVis;',
    'uniform float uBloom; uniform float uAO; uniform float uAORayon; uniform float uBrume; uniform vec3 uBrumeCoul; uniform vec3 uSoleilCoul;',
    'uniform float uRayons; uniform float uMise; uniform float uOuverture; uniform float uFlouMax;',
    'uniform float uMouv; uniform float uMouvNet; uniform float uUnite; uniform float uReflObj; uniform float uAOLoin; uniform float uAberr; uniform mat4 uInvVP; uniform mat4 uVPPrec;',
    'uniform mat4 uProj; uniform mat3 uCamMonde; uniform float uRefl; uniform float uReflF0; uniform float uReflSol; uniform vec2 uReflY; uniform float uFlaques; uniform float uFlaqEch; uniform vec3 uReflCiel; uniform float uReflLoin; uniform float uReflEtale; uniform float uReflEpais;',
    'uniform sampler2D tVol; uniform vec2 uVolPx;',
    'uniform float uNet; uniform float uGlow; uniform float uExpo; uniform float uExpoCiel; uniform float uCielHdr; uniform float uTonal; uniform float uSat; uniform vec3 uChaud; uniform vec3 uFroid; uniform float uVig; uniform float uGrain; uniform float uTemps;',
    'float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }',
    'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'bool sain(vec3 c){ float l = c.r + c.g + c.b; return !(isnan(l) || isinf(l)); }',
    'const mat3 ACESIn = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));',
    'const mat3 ACESOut = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));',
    'vec3 rrt(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }',
    'vec3 aces(vec3 c){ c *= uExpo / 0.6; c = ACESIn * c; c = rrt(c); c = ACESOut * c; return clamp(c, 0.0, 1.0); }',
    '// les couleurs du jeu telles quelles, sauf les blancs trop forts : ils se tassent au lieu d\'être coupés, un mur au soleil garde son relief',
    'vec3 doux(vec3 c){ c = max(c, vec3(0.0)); float m = max(max(c.r, c.g), c.b); return m > 0.5 ? clamp(c * (0.5 + 0.5 * (1.0 - exp(-(m - 0.5) / 0.62))) / m, 0.0, 1.0) : c; }',
    'vec3 versSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }',
    'vec3 posVue(vec2 uv, float z){ return vec3((uv * 2.0 - 1.0) * uTanFov * z, -z); }',
    '#if defined(AOFIN) || defined(SSR)',
    'float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }',
    'vec3 posA(vec2 uv){ float d = texture2D(tProf, uv).r; return posVue(uv, d > 0.99999 ? uFar : lin(d)); }',
    '// normale relue dans la profondeur : de chaque côté on garde le voisin le plus proche en profondeur, les arêtes ne bavent plus',
    'vec3 normaleVue(vec2 uv, vec3 P){',
    '  vec2 px = 1.0 / uRes;',
    '  vec3 a = posA(uv + vec2(px.x, 0.0)) - P, b = P - posA(uv - vec2(px.x, 0.0));',
    '  vec3 c = posA(uv + vec2(0.0, px.y)) - P, e = P - posA(uv - vec2(0.0, px.y));',
    '  vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(e.z) ? c : e));',
    '  return dot(n, P) > 0.0 ? -n : n;   // tournée vers l\'œil : au bord de l\'image, un mur vu de biais peut avoir n.z négatif',
    '}',
    '#endif',
    '#ifdef SSR',
    'float bruitV(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }',
    '#endif',
    'void main(){',
    '  vec2 uv = vUv;',
    '  float d0 = texture2D(tProf, uv).r;',
    '  bool ciel = d0 > 0.99999;',
    '  float z0 = ciel ? uFar : lin(d0);',
    '  vec3 col = texture2D(tCouleur, uv).rgb;',
    '  vec2 px = 1.0 / uRes;',
    '  if (!sain(col)) {   // un matériau du jeu a rendu une valeur impossible : on prend la moyenne des voisins, pas un point noir',
    '    vec3 a = vec3(0.0); float w = 0.0;',
    '    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec3 v = texture2D(tCouleur, uv + vec2(float(i), float(j)) * px).rgb; if (sain(v)) { a += v; w += 1.0; } }',
    '    col = w > 0.0 ? a / w : vec3(0.0);',
    '  }',
    '  vec2 asp = vec2(uRes.x / uRes.y, 1.0);',
    '#ifdef NET',
    '  {   // netteté rendue après l\'accumulation : l\'écart avec la moyenne des 4 voisins, mesuré en valeurs compressées (pas de halo sur les lumières vives)',
    '    vec3 v4 = texture2D(tCouleur, uv + vec2(px.x, 0.0)).rgb + texture2D(tCouleur, uv - vec2(px.x, 0.0)).rgb + texture2D(tCouleur, uv + vec2(0.0, px.y)).rgb + texture2D(tCouleur, uv - vec2(0.0, px.y)).rgb;',
    '    float lc = max(max(col.r, col.g), col.b), lv = max(max(v4.r, v4.g), v4.b) * 0.25;',
    '    float e = lc / (1.0 + lc) - lv / (1.0 + lv);',
    '    col *= clamp(1.0 + uNet * 2.0 * e / max(lc / (1.0 + lc), 0.02), 0.6, 1.6);',
    '  }',
    '#endif',
    '  if (uMouv > 0.0) {',
    '    vec4 w = uInvVP * vec4(uv * 2.0 - 1.0, min(d0, 0.999) * 2.0 - 1.0, 1.0); w /= w.w;',
    '    vec4 q = uVPPrec * w;',
    '    if (q.w > 0.0) {',
    '      vec2 mv = uv - (q.xy / q.w * 0.5 + 0.5); float ml = length(mv);',
    '      mv *= ml > 0.04 ? 0.04 / ml : 1.0;',
    '      float kf = clamp((ml * uRes.y - 2.0) / 4.0, 0.0, 1.0);',
    '      if (uMouvNet > 0.0) kf *= smoothstep(uMouvNet, uMouvNet * 1.6, z0);',
    '      if (kf > 0.0) {',
    '        vec3 acc = vec3(0.0); float pd = 0.0;',
    '        for (int i = 0; i < 8; i++) {',
    '          float k = (float(i) + 0.5) / 8.0 - 0.5; vec2 su = clamp(uv + mv * uMouv * kf * k, vec2(0.002), vec2(0.998));',
    '          float pn = uMouvNet > 0.0 ? step(uMouvNet, lin(texture2D(tProf, su).r)) : 1.0;   // le sujet net ne bave pas sur le décor',
    '          acc += texture2D(tCouleur, su).rgb * pn; pd += pn;',
    '        }',
    '        if (pd > 0.0) col = acc / pd;',
    '      }',
    '    }',
    '  }',
    '  if (uAberr > 0.0) {',
    '    vec2 dc = uv - 0.5; vec2 ab = dc * uAberr * dot(dc, dc) * 4.0;',
    '    col.r = texture2D(tCouleur, uv + ab).r; col.b = texture2D(tCouleur, uv - ab).b;',
    '  }',
    '#ifdef FLOU',
    '  {',
    '    float c0 = clamp(abs(1.0 - uMise / z0) * uOuverture, 0.0, 1.0);',
    '    float rad = c0 * uFlouMax;',
    '    if (rad > 0.7) {',
    '      vec3 acc = col; float w = 1.0;',
    '      for (int i = 0; i < 12; i++) {',
    '        float fi = float(i);',
    '        float r = sqrt((fi + 0.5) / 12.0) * rad; float a = fi * 2.39996323;',
    '        vec2 o = vec2(cos(a), sin(a)) * r * px;',
    '        float ds = texture2D(tProf, uv + o).r;',
    '        float zs = ds > 0.99999 ? uFar : lin(ds);',
    '        float rs = clamp(abs(1.0 - uMise / zs) * uOuverture, 0.0, 1.0) * uFlouMax;',
    '        float ws = 0.25 + 0.75 * smoothstep(r - 1.0, r + 1.0, rs);',
    '        acc += texture2D(tCouleur, uv + o).rgb * ws; w += ws;',
    '      }',
    '      col = acc / w;',
    '    }',
    '  }',
    '#endif',
    '#ifdef AOFIN',
    '  if (!ciel) {',
    '    vec3 P = posVue(uv, z0);',
    '    vec3 n = normaleVue(uv, P);',
    '    float rpx = clamp(uAORayon / (z0 * uTanFov.y) * uRes.y * 0.5, 3.0, 64.0);',
    '    float occ = 0.0;',
    '    float rot = ign(uv * uRes) * 6.2831853;',
    '    for (int i = 0; i < 16; i++) {',
    '      float fi = float(i) + 0.5;',
    '      float a = fi * 2.39996323 + rot;',
    '      vec2 uvs = (floor((uv + vec2(cos(a), sin(a)) * sqrt(fi / 16.0) * rpx * px) * uRes) + 0.5) * px;   // au centre du point lu : à côté, un mur vu de biais se faisait de l\'ombre en rayures',
    '      float ds = texture2D(tProf, uvs).r;',
    '      if (ds > 0.99999) continue;',
    '      vec3 v = posVue(uvs, lin(ds)) - P;',
    '      float dd = length(v) + 1e-5;',
    '      occ += max(dot(n, v) / dd - 0.1, 0.0) * (1.0 - smoothstep(uAORayon * 0.8, uAORayon * 2.2, dd));',
    '    }',
    '    float ao = 1.0 - uAO * clamp(occ / 16.0 * 2.1, 0.0, 1.0);',
    '    if (uAOLoin > 0.0) ao = mix(ao, 1.0, smoothstep(uAOLoin * 0.5, uAOLoin, z0));   // dans la brume du lointain, un creux ne noircit plus',
    '    // rebond approché : une surface claire renvoie de la lumière dans son propre creux, l\'ombre y est moins dense',
    '    float alb = clamp(dot(col, vec3(0.3, 0.59, 0.11)) * uExpo * 1.6, 0.04, 0.9);',
    '    float mb = max(ao, ((ao * (2.0404 * alb - 0.3324) + (-4.7951 * alb + 0.6417)) * ao + (2.7552 * alb + 0.6903)) * ao);',
    '    col *= mb;',
    '  }',
    '#elif defined(AO)',
    '  if (!ciel) {',
    '    vec3 P = posVue(uv, z0);',
    '    vec3 n = normalize(cross(dFdx(P), dFdy(P)));',
    '    if (dot(n, P) > 0.0) n = -n;',
    '    float rpx = clamp(uAORayon / (z0 * uTanFov.y) * uRes.y * 0.5, 2.0, 40.0);',
    '    float occ = 0.0;',
    '    float rot = hash(uv * uRes) * 6.2831853;',
    '    for (int i = 0; i < 8; i++) {',
    '      float fi = float(i);',
    '      float a = fi * 0.7853982 + rot;',
    '      float r = rpx * (0.3 + 0.7 * mod(fi * 0.618 + 0.1, 1.0));',
    '      vec2 uvs = uv + vec2(cos(a), sin(a)) * r * px;',
    '      float ds = texture2D(tProf, uvs).r;',
    '      if (ds > 0.99999) continue;',
    '      vec3 v = posVue(uvs, lin(ds)) - P;',
    '      float dd = length(v) + 1e-5;',
    '      occ += max(dot(n, v) / dd - 0.12, 0.0) * (1.0 - smoothstep(uAORayon, uAORayon * 2.5, dd));',
    '    }',
    '    col *= 1.0 - uAO * clamp(occ / 8.0 * 1.6, 0.0, 1.0);',
    '  }',
    '#endif',
    '#ifdef SSR',
    '  if (!ciel && uRefl > 0.0) {',
    '    vec3 P = posVue(uv, z0);',
    '    vec3 n = normaleVue(uv, P);',
    '    vec4 wp = uInvVP * vec4(uv * 2.0 - 1.0, d0 * 2.0 - 1.0, 1.0); wp /= wp.w;',
    '    float m = smoothstep(uReflSol, min(1.0, uReflSol + 0.06), (uCamMonde * n).y) * step(uReflY.x, wp.y) * step(wp.y, uReflY.y);',
    '    float fl = 1.0;',
    '    if (uFlaques > 0.0) {',
    '      float b = bruitV(wp.xz * uFlaqEch) * 0.62 + bruitV(wp.xz * uFlaqEch * 2.7 + 13.1) * 0.38;',
    '      fl = smoothstep(1.0 - uFlaques, 1.0 - uFlaques + 0.07, b);',
    '    }',
    '    m *= fl * (1.0 - smoothstep(uReflLoin * 0.45, uReflLoin, z0));   // au loin les reflets s\'éteignent : ils ne feraient que scintiller',
    '    if (m > 0.01) {',
    '      vec3 V = normalize(P);',
    '      vec3 Rv = reflect(V, n);',
    '      float F = uReflF0 + (1.0 - uReflF0) * pow(1.0 - max(dot(-V, n), 0.0), 5.0);',
    '      float pas = max(z0 * 0.035, 0.04 * uUnite) * (uReflEpais > 3.0 ? 1.0 : 0.75 + 0.5 * ign(uv * uRes + 17.0));',
    '      vec3 p = P + n * (0.03 * uUnite + z0 * 0.004), avant = p; vec2 huv = uv; float touche = 0.0; float dsF = 1.0;',
    '      for (int i = 0; i < 26; i++) {',
    '        avant = p; p += Rv * pas; pas *= 1.13;',
    '        vec4 q = uProj * vec4(p, 1.0); if (q.w <= 0.0) break;',
    '        vec2 su = q.xy / q.w * 0.5 + 0.5;',
    '        if (su.x < 0.0 || su.x > 1.0 || su.y < 0.0 || su.y > 1.0) { huv = clamp(su, vec2(0.004), vec2(0.996)); dsF = texture2D(tProf, huv).r; break; }   // sorti de l\'image : on regarde ce qu\'il y avait au bord',
    '        float ds = texture2D(tProf, su).r; huv = su; dsF = ds;',
    '        float dz = -p.z - (ds > 0.99999 ? uFar : lin(ds));',
    '        float biais = 0.03 * uUnite + 0.004 * (-p.z);   // la profondeur relue n\'est pas exacte : sans marge, le sol se touche lui-même',
    '        if (dz > biais) { if (dz < pas * uReflEpais + 0.4 * uUnite) touche = 1.0; break; }',
    '      }',
    '      if (touche > 0.5) {',
    '        for (int j = 0; j < 4; j++) {',
    '          vec3 mi = (avant + p) * 0.5; vec4 q = uProj * vec4(mi, 1.0); vec2 su = q.xy / q.w * 0.5 + 0.5;',
    '          float ds = texture2D(tProf, su).r;',
    '          if (-mi.z - (ds > 0.99999 ? uFar : lin(ds)) > 0.0) p = mi; else avant = mi;',
    '          huv = su;',
    '        }',
    '      }',
    '      float bord = smoothstep(0.0, 0.07, huv.x) * smoothstep(1.0, 0.93, huv.x) * smoothstep(0.0, 0.07, huv.y) * smoothstep(1.0, 0.93, huv.y);',
    '      vec3 vu = texture2D(tCouleur, huv).rgb;',
    '      if (uReflEtale > 0.0 && touche > 0.5) {   // une eau qui remue n\'est pas un miroir : plus l\'objet est loin du point touché, plus son reflet s\'étale (en hauteur surtout) et s\'efface',
    '        float lg = length(p - P), et = min(0.09, uReflEtale * lg / max(z0, 1e-6)), pd = 1.0;',
    '        for (int i = 0; i < 14; i++) {',
    '          float k = (float(i) + ign(uv * uRes + 5.0)) / 14.0, an = float(i) * 2.39996; vec2 su = huv + vec2(cos(an) * 0.45 / asp.x, sin(an)) * sqrt(k) * et;',
    '          float ds = texture2D(tProf, su).r, g = step(ds, 0.99999) * step(abs(lin(ds) + p.z), lg + 0.5 * uUnite);   // seulement l\'objet reflété, pas le ciel ni l\'eau derrière lui',
    '          vu += texture2D(tCouleur, su).rgb * g; pd += g;',
    '        }',
    '        vu /= pd; m *= mix(0.25, 1.0, (pd - 1.0) / 14.0) / (1.0 + uReflEtale * lg / uUnite);',
    '      }',
    '      // un objet touché se fond près des bords ; le ciel, lui, est le même partout : on le prend tel quel, sinon le secours',
    '      vec3 refl = touche > 0.5 ? mix(uReflCiel, vu, bord) : (dsF > 0.99999 ? vu : uReflCiel);',
    '      if (uReflObj > 0.5) m *= touche * bord;   // l\'eau du jeu renvoie déjà le ciel : on n\'ajoute que le rivage',
    '      if (uFlaques > 0.0) col *= mix(1.0, 0.62, m);   // le sol mouillé est plus sombre',
    '      col = mix(col, refl, clamp(m * F * uRefl, 0.0, 0.95));',
    '    }',
    '  }',
    '#endif',
    '#ifdef VOLUME',
    '  {   // l\'air revient sur l\'image : on ne mélange que des points à la même distance, sans quoi il déborde des objets',
    '    vec4 v = vec4(0.0); float w = 0.0;',
    '    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 su = uv + vec2(float(i), float(j)) * uVolPx; float ds = texture2D(tProf, su).r; float p = 1.0 / (0.03 + abs((ds > 0.99999 ? uFar : lin(ds)) - z0) / max(z0, 1e-3)); v += texture2D(tVol, su) * p; w += p; }',
    '    v /= w; col = col * v.a + v.rgb;',
    '  }',
    '#endif',
    '#ifdef BLOOM',
    '  col += (texture2D(tBloomA, uv).rgb * 0.7 + texture2D(tBloomB, uv).rgb * 0.9) * uBloom;',
    '#endif',
    '  vec3 c = (ciel && uCielHdr < 0.5) ? clamp(col * uExpoCiel, 0.0, 1.0) : (uTonal > 1.5 ? doux(col * uExpo) : uTonal > 0.5 ? aces(col) : clamp(col * uExpo, 0.0, 1.0));',
    '  float l = dot(c, vec3(0.299, 0.587, 0.114));',
    '  c *= mix(uFroid, uChaud, smoothstep(0.12, 0.85, l));',
    '  c = mix(vec3(l), c, uSat);',
    '  c = mix(c, c * c * (3.0 - 2.0 * c), 0.14);',
    '  vec3 vd = normalize(vec3((uv * 2.0 - 1.0) * uTanFov, -1.0));',
    '  float sd = max(dot(vd, uSoleilVue), 0.0);',
    '  if (!ciel) {',
    '    float dist = z0 * length(vec3((uv * 2.0 - 1.0) * uTanFov, 1.0));',
    '    float f = (1.0 - exp(-dist * uBrume)) * 0.8;',
    '    c = mix(c, mix(uBrumeCoul, uSoleilCoul, pow(sd, 6.0) * 0.5), f);',
    '  }',
    '  c += uSoleilCoul * exp(-length((uv - uSoleilEcran) * asp) * 5.0) * uSoleilVis * (ciel ? 0.4 : 0.07) * uRayons * uGlow;',
    '#ifdef RAYONS',
    '  if (uSoleilVis > 0.01) {',
    '    vec2 delta = (uSoleilEcran - uv) * 0.55;',
    '    float jit = hash(uv * uRes + uTemps);',
    '    float acc = 0.0;',
    '    for (int i = 0; i < 14; i++) {',
    '      vec2 p = uv + delta * ((float(i) + jit) / 14.0);',
    '      float dp = texture2D(tProf, p).r;',
    '      float g = exp(-length((p - uSoleilEcran) * asp) * 4.2);',
    '      acc += (dp > 0.99999 ? g : 0.0);',
    '    }',
    '    c += uSoleilCoul * (acc / 14.0) * uSoleilVis * uRayons * 0.5 * clamp(length(delta * asp) * 1.4, 0.0, 1.0);',
    '  }',
    '#endif',
    '  vec2 q = (uv - 0.5) * asp;',
    '  c *= 1.0 - uVig * smoothstep(0.38, 0.95, length(q));',
    '  c = versSRGB(clamp(c, 0.0, 1.0));',
    '#ifndef FXAA',
    '  c += (hash(uv * uRes + uTemps * 7.31) - 0.5) * uGrain;',
    '#endif',
    '  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  var NIVEAUX = [
    { bloom: false, ao: false, rayons: false, flou: false, echelle: 1 },
    { bloom: true,  ao: false, rayons: false, flou: false, echelle: 0.85 },
    { bloom: true,  ao: true,  rayons: true,  flou: false, echelle: 1 },
    { bloom: true,  ao: true,  rayons: true,  flou: true,  echelle: 1 }
  ];

  function installer(o) {
    o = o || {};
    var T = o.THREE, renderer = o.renderer, scene = o.scene, camera = o.camera;
    var inerte = { affinage: function () { return 0; }, rendre: function () { if (renderer && scene && camera) { renderer.render(scene, camera); if (o.apres) o.apres(renderer); } }, niveau: function () { return 0; }, mise: function () { return null; }, heure: function () {}, regler: function () {}, etat: function () { return { actif: false }; }, activer: function () {}, fxaa: function (b) { if (b === undefined) return fxaa; fxaa = !!b; return C; },
      liberer: function () {}, actif: false };
    if (!T || !renderer || !scene || !camera) return inerte;
    var Q = null; try { Q = new URLSearchParams(global.location ? global.location.search : ''); } catch (e) { Q = null; }
    if (Q && Q.get('cine') === '0') return inerte;
    if (!renderer.capabilities || !renderer.capabilities.isWebGL2) return inerte;

    var reduit = false; try { reduit = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
    var petit = !!o.small;
    var S = {
      bloom: num(o.bloom, 0.55), ao: num(o.ao, 0.75), aoRayon: num(o.aoRayon, 0.1), brume: num(o.brume, 0.04),
      rayons: num(o.rayons, 1), flou: num(o.flou, 1), ouverture: num(o.ouverture, 0.22), flouMax: num(o.flouMax, petit ? 6 : 9),
      mise: num(o.mise, 6), vignette: num(o.vignette, 0.22), grain: num(o.grain, 0.012), seuil: num(o.seuil, 1.0),
      mouvement: num(o.mouvement, 0), mouvementNet: num(o.mouvementNet, 0), unite: num(o.unite, 1), aoLoin: num(o.aoLoin, 0), aberration: num(o.aberration, 0),
      exposition: num(o.exposition, renderer.toneMappingExposure || 1), intensite: borne(num(o.intensite, 1), 0, 1.5),
      tonalite: o.tonalite || (renderer.toneMapping === T.ACESFilmicToneMapping ? 'aces' : 'aucune'),
      aoFin: !!o.aoFin, reflets: borne(num(o.reflets, 0), 0, 1.5), refletsF0: num(o.refletsF0, 0.06), refletsSol: num(o.refletsSol, 0.9),
      taa: !!o.taa, net: borne(num(o.net, 0), 0, 1), taaBoite: num(o.taaBoite, 1.25), taaPoids: num(o.taaPoids, 0.93),
      refletsObjets: !!o.refletsObjets, refletsY: o.refletsY || null, flaques: borne(num(o.flaques, 0), 0, 1), flaquesEchelle: num(o.flaquesEchelle, 0.35), refletsCiel: o.refletsCiel || null, refletsLoin: num(o.refletsLoin, 90), refletsEtale: num(o.refletsEtale, 0), refletsEpais: num(o.refletsEpais, 1.6), volume: null
    };
    var volCoupe = !!(Q && Q.get('volume') === '0'), vRT = null, matsVol = {};
    function reglerVolume(v) { if (v === null) { S.volume = null; return; } if (!v) return; S.volume = Object.assign(S.volume || { densite: 0, base: 0, hauteur: 6, loin: 80, bruit: 0, echelle: 0.12, derive: [0.5, 0.2], couleur: [0.6, 0.65, 0.7], soleil: 0, lampes: [] }, v); }
    reglerVolume(o.volume);
    function volumeVu() { return !!S.volume && !volCoupe && S.volume.densite > 1e-5; }
    if (Q && Q.get('taa') === '0') S.taa = false; else if (Q && Q.get('taa') === '1') S.taa = true;
    var heureMode = o.heure == null ? 'reelle' : o.heure;
    if (Q && Q.get('heure') != null && isFinite(Number(Q.get('heure')))) heureMode = Number(Q.get('heure'));
    var G = grade(heureMode === 'reelle' ? heureReelle() : heureMode, S.intensite);
    var avantTM = renderer.toneMapping;
    var depart = petit ? 2 : 3;
    var fixe = null; if (Q && Q.get('cine') != null && /^[0-3]$/.test(Q.get('cine'))) fixe = Number(Q.get('cine'));
    var GV = gouverneur(depart, o.adaptatif === false ? Math.min(depart, o.niveauMax == null ? 3 : o.niveauMax) : fixe, o.niveauMax, o.cadence, o.trou);
    var actif = true, vivant = true, niveauApplique = -1, tAvant = 0, tHeure = 0;

    var rt = null, bA = null, bB = null, cA = null, cB = null, ldr = null, w = 0, h = 0;
    var hA = null, hB = null, hCur = 0, taaImages = 0, taaN = 0, taaFait = false, matTaa = null, pmSauve = new T.Matrix4(), invTaa = new T.Matrix4();
    var vec = new T.Vector2();
    var quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); quad.frustumCulled = false;
    var qScene = new T.Scene(); qScene.add(quad);
    var qCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var mats = {}, matBrillant, matFlou, erreur = null;

    function cible(l, ha, type, filtre) {
      var r = new T.WebGLRenderTarget(l, ha, { type: type, format: T.RGBAFormat, minFilter: filtre, magFilter: filtre, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
      return r;
    }
    function creerCibles(W, H) {
      liberCibles();
      var sc = NIVEAUX[GV.niveau].echelle;
      var rw = Math.max(2, Math.round(W * sc)), rh = Math.max(2, Math.round(H * sc));
      var type = T.HalfFloatType;
      var dt = new T.DepthTexture(rw, rh); dt.type = T.UnsignedIntType; dt.format = T.DepthFormat;
      rt = new T.WebGLRenderTarget(rw, rh, { type: type, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true, stencilBuffer: false, depthTexture: dt, generateMipmaps: false, samples: (petit || S.taa) ? 0 : 4 });   /* avec l'anti-crénelage temporel, celui du moteur ne sert plus */
      if (S.taa) { hA = cible(rw, rh, type, T.LinearFilter); hB = cible(rw, rh, type, T.LinearFilter); } taaImages = 0; taaFait = S.taa;
      var qw = Math.max(2, Math.round(W / 4)), qh = Math.max(2, Math.round(H / 4)), ow = Math.max(2, Math.round(W / 8)), oh = Math.max(2, Math.round(H / 8));
      bA = cible(qw, qh, type, T.LinearFilter); bB = cible(qw, qh, type, T.LinearFilter);
      cA = cible(ow, oh, type, T.LinearFilter); cB = cible(ow, oh, type, T.LinearFilter);
      ldr = cible(W, H, T.UnsignedByteType, T.LinearFilter);
      if (vRT) { vRT.dispose(); vRT = null; }
      w = W; h = H;
    }
    function liberCibles() {
      [rt, bA, bB, cA, cB, ldr, hA, hB, vRT].forEach(function (r) { if (r) { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); } });
      rt = bA = bB = cA = cB = ldr = hA = hB = vRT = null;
    }
    function matFinal(n, fx) {
      var fin = !!S.aoFin && NIVEAUX[n].ao, ssr = S.reflets > 0 && NIVEAUX[n].ao, net = !!S.taa && S.net > 0, vol = volumeVu();
      var cle = (vol ? 'V' : '') + (net ? 'T' : '') + (fx ? 'X' : '') + (NIVEAUX[n].bloom ? 'B' : '') + (NIVEAUX[n].ao ? 'A' : '') + (NIVEAUX[n].rayons ? 'R' : '') + (NIVEAUX[n].flou ? 'F' : '') + (fin ? 'N' : '') + (ssr ? 'S' : '');
      if (mats[cle]) return mats[cle];
      var def = {}; if (fx) def.FXAA = 1; if (NIVEAUX[n].bloom) def.BLOOM = 1; if (NIVEAUX[n].ao) def.AO = 1; if (NIVEAUX[n].rayons) def.RAYONS = 1; if (NIVEAUX[n].flou) def.FLOU = 1; if (fin) def.AOFIN = 1; if (ssr) def.SSR = 1; if (net) def.NET = 1; if (vol) def.VOLUME = 1;
      var V = function (x, y, z) { return new T.Vector3(x, y, z); };
      mats[cle] = new T.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG_FINAL, defines: def, depthTest: false, depthWrite: false, toneMapped: false,
        uniforms: {
          tCouleur: { value: null }, tProf: { value: null }, tBloomA: { value: null }, tBloomB: { value: null }, tVol: { value: null }, uVolPx: { value: new T.Vector2() },
          uRes: { value: new T.Vector2(1, 1) }, uNear: { value: 0.1 }, uFar: { value: 100 }, uTanFov: { value: new T.Vector2(1, 1) },
          uSoleilVue: { value: V(0, 1, 0) }, uSoleilEcran: { value: new T.Vector2(0.5, 0.5) }, uSoleilVis: { value: 0 },
          uBloom: { value: 0 }, uAO: { value: 0 }, uAORayon: { value: 0.1 }, uBrume: { value: 0 }, uBrumeCoul: { value: V(0.6, 0.75, 0.9) }, uSoleilCoul: { value: V(1, 0.9, 0.7) },
          uRayons: { value: 1 }, uMise: { value: 6 }, uOuverture: { value: 0.3 }, uFlouMax: { value: 8 },
          uMouv: { value: 0 }, uMouvNet: { value: 0 }, uUnite: { value: 1 }, uReflObj: { value: 0 }, uAOLoin: { value: 0 }, uAberr: { value: 0 }, uInvVP: { value: new T.Matrix4() }, uVPPrec: { value: new T.Matrix4() },
          uProj: { value: new T.Matrix4() }, uCamMonde: { value: new T.Matrix3() }, uRefl: { value: 0 }, uReflF0: { value: 0.06 }, uReflSol: { value: 0.9 }, uReflY: { value: new T.Vector2(-1e6, 1e6) }, uFlaques: { value: 0 }, uFlaqEch: { value: 0.35 }, uReflCiel: { value: V(0.5, 0.6, 0.7) }, uReflLoin: { value: 90 }, uReflEtale: { value: 0 }, uReflEpais: { value: 1.6 },
          uNet: { value: 0 }, uGlow: { value: 1 }, uExpo: { value: 1 }, uExpoCiel: { value: 1 }, uCielHdr: { value: 0 }, uTonal: { value: 1 }, uSat: { value: 1 }, uChaud: { value: V(1, 1, 1) }, uFroid: { value: V(1, 1, 1) }, uVig: { value: 0 }, uGrain: { value: 0 }, uTemps: { value: 0 }
        }
      });
      return mats[cle];
    }
    function passeVolume(n, now) {
      var v = S.volume, ech = n >= 2 ? 2 : 3, pas = n >= 2 ? 16 : 10, lw = Math.max(2, Math.round(rt.width / ech)), lh = Math.max(2, Math.round(rt.height / ech)), i;
      if (!vRT || vRT.width !== lw || vRT.height !== lh) { if (vRT) vRT.dispose(); vRT = cible(lw, lh, T.HalfFloatType, T.LinearFilter); }
      var m = matsVol[pas], V4 = function () { var L = []; for (var k = 0; k < NL; k++) L.push(new T.Vector4(0, 0, 0, 1)); return L; };
      if (!m) m = matsVol[pas] = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_VOLUME, defines: { PAS: pas }, depthTest: false, depthWrite: false, toneMapped: false, uniforms: {
        tProf: { value: null }, uInvVP: { value: new T.Matrix4() }, uOeil: { value: new T.Vector3() }, uSol: { value: new T.Vector3() }, uA: { value: new T.Vector4() }, uB: { value: new T.Vector4() }, uCoul: { value: new T.Vector3() }, uSoleilC: { value: new T.Vector3() },
        uT: { value: 0 }, uDer: { value: new T.Vector2() }, uRes: { value: new T.Vector2() }, uN: { value: 0 }, uLp: { value: V4() }, uLd: { value: V4() }, uLc: { value: V4() } } });
      var u = m.uniforms, L = v.lampes || [], c = v.couleur;
      u.tProf.value = rt.depthTexture; u.uInvVP.value.copy(vpAct).invert(); u.uOeil.value.setFromMatrixPosition(camera.matrixWorld); u.uSol.value.copy(dirSoleil()); u.uRes.value.set(lw, lh);
      u.uA.value.set(v.densite, v.base, Math.max(0.05, v.hauteur), v.loin); u.uB.value.set(v.bruit, v.echelle, v.soleil, 0); u.uCoul.value.set(c[0], c[1], c[2]); u.uSoleilC.value.set(c[0] * 1.25, c[1] * 0.98, c[2] * 0.68);
      u.uT.value = (now * 0.001) % 3600; u.uDer.value.set(v.derive[0], v.derive[1]); u.uN.value = Math.min(NL, L.length);
      for (i = 0; i < u.uN.value; i++) { var l = L[i]; u.uLp.value[i].set(l.p[0], l.p[1], l.p[2], l.portee || 10); tmp.set(l.d[0], l.d[1], l.d[2]).normalize(); u.uLd.value[i].set(tmp.x, tmp.y, tmp.z, l.ouvre == null ? 0.8 : l.ouvre); u.uLc.value[i].set(l.c[0], l.c[1], l.c[2], l.plein == null ? 0.97 : l.plein); }
      passe(m, vRT); return ech;
    }
    function passe(mat, sortie) {
      quad.material = mat; renderer.setRenderTarget(sortie); renderer.render(qScene, qCam);
    }
    var vpAct = new T.Matrix4(), vpPrec = new T.Matrix4(), vpValide = false;
    var sunDir = new T.Vector3(), sunView = new T.Vector3(), tmp = new T.Vector3();
    function dirSoleil() {
      var L = o.soleil;
      if (L && L.position) { sunDir.copy(L.position); if (L.target && L.target.position) sunDir.sub(L.target.position); sunDir.normalize(); }
      else sunDir.set(-0.5, 0.7, -0.5).normalize();
      return sunDir;
    }
    function majHeure() { G = grade(heureMode === 'reelle' ? heureReelle() : heureMode, S.intensite); }

    function initMateriaux() {
      matBrillant = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_BRILLANT, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tTexture: { value: null }, uPas: { value: new T.Vector2() }, uSeuil: { value: 1 } } });
      matFlou = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_FLOU, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tTexture: { value: null }, uPas: { value: new T.Vector2() }, uDir: { value: new T.Vector2(1, 0) } } });
    }
    var matFxaa = null, fxaa = false;
    try {
      var qf = global.location ? new URLSearchParams(global.location.search).get('fxaa') : null;
      fxaa = qf === '1' ? true : qf === '0' ? false : (o.fxaa === undefined ? petit : !!o.fxaa);
    } catch (e) { fxaa = !!o.fxaa; }
    function initFxaa() {
      matFxaa = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_FXAA, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tTexture: { value: null }, uPas: { value: new T.Vector2(1, 1) }, uRes: { value: new T.Vector2(1, 1) }, uGrain: { value: 0 }, uTemps: { value: 0 } } });
    }
    function initTaa() {
      matTaa = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_TAA, depthTest: false, depthWrite: false, toneMapped: false,
        uniforms: { tCur: { value: null }, tHist: { value: null }, tProf: { value: null }, uPx: { value: new T.Vector2(1, 1) }, uInvVP: { value: new T.Matrix4() }, uVPPrec: { value: new T.Matrix4() }, uPoids: { value: 0 }, uBoite: { value: 1.25 } } });
    }
    try { initMateriaux(); } catch (e) { erreur = e; }
    try { initTaa(); } catch (e) { matTaa = null; }
    try { initFxaa(); } catch (e) { fxaa = false; }

    function direct() { renderer.setRenderTarget(null); renderer.toneMapping = avantTM; renderer.render(scene, camera); if (o.apres) o.apres(renderer); }

    function rendre() {
      if (!vivant) return;
      var now = (global.performance && performance.now) ? performance.now() : Date.now();
      if (tAvant) { GV.image(now - tAvant, now); }
      tAvant = now;
      if (!actif || erreur || GV.niveau === 0) { direct(); return; }
      try {
        renderer.getDrawingBufferSize(vec);
        var W = Math.max(2, Math.round(vec.x)), H = Math.max(2, Math.round(vec.y));
        var n = GV.niveau;
        if (!rt || W !== w || H !== h || taaFait !== !!S.taa || NIVEAUX[n].echelle !== NIVEAUX[niveauApplique >= 0 ? niveauApplique : n].echelle) creerCibles(W, H);
        niveauApplique = n;
        if (now - tHeure > 30000) { tHeure = now; majHeure(); }
        var L = NIVEAUX[n];
        var tm = renderer.toneMapping, cible0 = renderer.getRenderTarget();
        renderer.toneMapping = T.NoToneMapping;
        var taa = !!S.taa && !!matTaa && !!hA, src = rt.texture;
        if (taa) {   /* la caméra tremble d'une fraction de pixel : seule la matrice de projection bouge, elle est remise juste après */
          var jt = tremblement(taaN++, 8), pe = camera.projectionMatrix.elements; pmSauve.copy(camera.projectionMatrix);
          if (camera.isOrthographicCamera) { pe[12] += jt[0] * 2 / rt.width; pe[13] += jt[1] * 2 / rt.height; } else { pe[8] -= jt[0] * 2 / rt.width; pe[9] -= jt[1] * 2 / rt.height; }
        }
        renderer.setRenderTarget(rt); renderer.clear();
        try { renderer.render(scene, camera); if (o.apres) o.apres(renderer); } finally { if (taa) camera.projectionMatrix.copy(pmSauve); }
        camera.updateMatrixWorld();
        vpAct.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        if (taa) {
          var ut = matTaa.uniforms, hist = hCur ? hA : hB, sortie = hCur ? hB : hA;
          ut.tCur.value = rt.texture; ut.tHist.value = hist.texture; ut.tProf.value = rt.depthTexture; ut.uPx.value.set(1 / rt.width, 1 / rt.height);
          ut.uInvVP.value.copy(invTaa.copy(vpAct).invert()); ut.uVPPrec.value.copy(vpValide ? vpPrec : vpAct); ut.uPoids.value = poidsHistorique(taaImages, S.taaPoids); ut.uBoite.value = S.taaBoite;
          passe(matTaa, sortie); src = sortie.texture; hCur = 1 - hCur; taaImages++;
        }
        if (L.bloom) {
          matBrillant.uniforms.tTexture.value = src; matBrillant.uniforms.uPas.value.set(0.5 / rt.width, 0.5 / rt.height); matBrillant.uniforms.uSeuil.value = S.seuil;
          passe(matBrillant, bA);
          matFlou.uniforms.tTexture.value = bA.texture; matFlou.uniforms.uPas.value.set(1 / bA.width, 1 / bA.height); matFlou.uniforms.uDir.value.set(1, 0); passe(matFlou, bB);
          matFlou.uniforms.tTexture.value = bB.texture; matFlou.uniforms.uDir.value.set(0, 1); passe(matFlou, bA);
          matFlou.uniforms.tTexture.value = bA.texture; matFlou.uniforms.uPas.value.set(1 / cA.width, 1 / cA.height); matFlou.uniforms.uDir.value.set(1, 0); passe(matFlou, cA);
          matFlou.uniforms.tTexture.value = cA.texture; matFlou.uniforms.uDir.value.set(0, 1); passe(matFlou, cB);
          matFlou.uniforms.uPas.value.set(1 / cB.width, 1 / cB.height); matFlou.uniforms.uDir.value.set(1, 0); matFlou.uniforms.tTexture.value = cB.texture; passe(matFlou, cA);
        }
        var volEch = volumeVu() ? passeVolume(n, now) : 0;
        var avecFxaa = fxaa && matFxaa && ldr && !taa, m = matFinal(n, avecFxaa), u = m.uniforms;
        var tanY = Math.tan((camera.fov || 55) * Math.PI / 360);
        sunView.copy(dirSoleil()).transformDirection(camera.matrixWorldInverse);
        var vis = lissage(0.0, 0.35, -sunView.z);
        u.tCouleur.value = src; u.uNet.value = taa ? S.net : 0; u.tProf.value = rt.depthTexture; u.tBloomA.value = bA.texture; u.tBloomB.value = cA.texture;
        if (volEch) { u.tVol.value = vRT.texture; u.uVolPx.value.set(1 / vRT.width, 1 / vRT.height); }
        u.uRes.value.set(rt.width, rt.height); u.uNear.value = camera.near; u.uFar.value = camera.far; u.uTanFov.value.set(tanY * (camera.aspect || W / H), tanY);
        u.uSoleilVue.value.copy(sunView);
        u.uSoleilEcran.value.set(0.5 + 0.5 * sunView.x / Math.max(1e-3, -sunView.z) / (tanY * (camera.aspect || 1)), 0.5 + 0.5 * sunView.y / Math.max(1e-3, -sunView.z) / tanY);
        u.uSoleilVis.value = vis;
        var k = S.intensite;
        u.uBloom.value = S.bloom * k; u.uAO.value = S.ao * k; u.uAORayon.value = S.aoRayon; u.uBrume.value = S.brume * G.densite * k;
        var fc = scene.fog && scene.fog.color ? scene.fog.color : null;
        if (fc) { u.uBrumeCoul.value.set(Math.min(1, fc.r * G.brume[0] / 0.57), Math.min(1, fc.g * G.brume[1] / 0.73), Math.min(1, fc.b * G.brume[2] / 0.89)); }
        else u.uBrumeCoul.value.set(G.brume[0], G.brume[1], G.brume[2]);
        u.uSoleilCoul.value.set(Math.min(1.2, G.chaud[0] * 1.0), 0.9 * G.chaud[1], 0.72 * G.chaud[2]);
        u.uRayons.value = S.rayons * k; u.uMise.value = S.mise; u.uOuverture.value = S.ouverture * S.flou; u.uFlouMax.value = S.flouMax * (rt.height / 900);
        u.uExpo.value = S.exposition * G.exposition; u.uExpoCiel.value = G.exposition; u.uCielHdr.value = o.cielHDR ? 1 : 0; u.uTonal.value = S.tonalite === 'aces' ? 1 : S.tonalite === 'douce' ? 2 : 0; u.uSat.value = G.saturation;
        u.uChaud.value.set(G.chaud[0], G.chaud[1], G.chaud[2]); u.uFroid.value.set(G.froid[0], G.froid[1], G.froid[2]);
        u.uInvVP.value.copy(vpAct).invert(); u.uVPPrec.value.copy(vpPrec);
        if (u.uRefl) { u.uProj.value.copy(camera.projectionMatrix); u.uCamMonde.value.setFromMatrix4(camera.matrixWorld); u.uRefl.value = S.reflets * k; u.uReflF0.value = S.refletsF0; u.uReflSol.value = S.refletsSol;
          var ry = S.refletsY; u.uReflY.value.set(ry ? +ry[0] : -1e6, ry ? +ry[1] : 1e6); u.uFlaques.value = S.flaques; u.uFlaqEch.value = S.flaquesEchelle; u.uReflLoin.value = S.refletsLoin; u.uReflEtale.value = S.refletsEtale; u.uReflEpais.value = S.refletsEpais;
          var rc = S.refletsCiel || (fc ? [fc.r, fc.g, fc.b] : [0.5, 0.6, 0.7]); u.uReflCiel.value.set(rc[0], rc[1], rc[2]); }
        u.uMouv.value = (n >= 2 && vpValide && !reduit) ? S.mouvement : 0; u.uMouvNet.value = S.mouvementNet; u.uUnite.value = S.unite; u.uAOLoin.value = S.aoLoin; u.uReflObj.value = S.refletsObjets ? 1 : 0; u.uAberr.value = n >= 1 ? S.aberration : 0;
        vpPrec.copy(vpAct); vpValide = true;
        u.uVig.value = S.vignette * k; u.uGrain.value = S.grain * k; u.uTemps.value = reduit ? 0 : (now * 0.001) % 100;
        if (avecFxaa) {
          passe(m, ldr);
          matFxaa.uniforms.tTexture.value = ldr.texture; matFxaa.uniforms.uPas.value.set(1 / ldr.width, 1 / ldr.height); matFxaa.uniforms.uRes.value.set(ldr.width, ldr.height);
          matFxaa.uniforms.uGrain.value = S.grain * k; matFxaa.uniforms.uTemps.value = u.uTemps.value;
          passe(matFxaa, null);
        } else passe(m, null);
        renderer.toneMapping = tm; if (cible0 !== null) renderer.setRenderTarget(cible0);
      } catch (e) {
        erreur = e; if (global.console) console.warn('KwFX Cinéma : repli sur le rendu d\'origine.', e);
        try { renderer.setRenderTarget(null); renderer.toneMapping = avantTM; } catch (e2) {}
        direct();
      }
    }

    var C = {
      actif: true, version: VERSION,
      rendre: rendre,
      niveau: function (n) { if (n === undefined) return GV.niveau; GV.fixe = n == null ? null : borne(n | 0, 0, GV.max); if (GV.fixe != null) GV.niveau = GV.fixe; return C; },
      heure: function (hh) { heureMode = hh == null ? 'reelle' : hh; majHeure(); return C; },
      regler: function (r) {
        r = r || {}; ['bloom', 'ao', 'aoRayon', 'brume', 'rayons', 'flou', 'ouverture', 'flouMax', 'mise', 'vignette', 'grain', 'seuil', 'exposition', 'intensite', 'mouvement', 'mouvementNet', 'aoLoin', 'aberration', 'reflets', 'refletsF0', 'refletsSol', 'flaques', 'flaquesEchelle', 'refletsLoin', 'refletsEtale', 'refletsEpais', 'net', 'taaBoite', 'taaPoids'].forEach(function (c) { if (r[c] != null) S[c] = num(r[c], S[c]); });
        if ('volume' in r) reglerVolume(r.volume);
        if (r.aoFin != null) S.aoFin = !!r.aoFin; if (r.refletsObjets != null) S.refletsObjets = !!r.refletsObjets; if (r.taa != null) S.taa = !!r.taa; S.net = borne(S.net, 0, 1); if ('refletsY' in r) S.refletsY = r.refletsY || null; if ('refletsCiel' in r) S.refletsCiel = r.refletsCiel || null; S.reflets = borne(S.reflets, 0, 1.5); S.flaques = borne(S.flaques, 0, 1);
        S.intensite = borne(S.intensite, 0, 1.5); majHeure(); return C;
      },
      mise: function (d) { if (d == null) return S.mise; S.mise = Math.max(1e-6, num(d, S.mise)); return C; },
      volume: function (v) { if (v !== undefined) reglerVolume(v); return S.volume; },
      activer: function (b) { actif = b !== false; if (!actif) direct(); return C; },
      /* v1.3 : images à rendre encore après un changement pour que l'accumulation se pose (scènes rendues à la demande) */
      reprendre: function () { taaImages = 0; },
      affinage: function () { return (S.taa && matTaa && actif && !erreur && GV.niveau > 0) ? 8 : 0; },
      etat: function () { return { actif: actif && !erreur, taa: !!(S.taa && matTaa && hA), taaImages: taaImages, fxaa: !!fxaa && !(S.taa && matTaa), niveau: GV.niveau, adaptatif: GV.fixe == null, plafond: GV.max, verrou: GV.verrou, erreur: erreur ? String(erreur.message || erreur) : null, reglages: JSON.parse(JSON.stringify(S)), heure: heureMode, taille: [w, h], echelle: NIVEAUX[GV.niveau].echelle }; },
      liberer: function () { vivant = false; liberCibles(); Object.keys(mats).forEach(function (k) { mats[k].dispose(); }); Object.keys(matsVol).forEach(function (k) { matsVol[k].dispose(); }); if (matBrillant) matBrillant.dispose(); if (matFlou) matFlou.dispose(); if (matFxaa) matFxaa.dispose(); if (matTaa) matTaa.dispose(); quad.geometry.dispose(); renderer.toneMapping = avantTM; }
    };
    return C;
  }

  /* ================================================================ le savoir */
  var SAVOIR = {
    sujet: 'rendu 3d premium', version: '1.0', date: '2026-12-06', moduleNom: 'kwelafe-fx-cinema.js',
    resume: 'Un rendu 3d premium vient de la chaîne d\'image plus que du nombre de polygones : lumière en HDR, bloom, ombres de contact, brume par la profondeur, rayons de soleil, profondeur de champ discrète, tonalité filmique et étalonnage selon l\'heure.',
    types: [
      { id: 'hdr', nom: 'Lumière en HDR', regle: 'La scène est rendue sans tonalité dans une cible flottante avec profondeur ; la tonalité ACES et l\'encodage sRGB se font une seule fois, au passage final.' },
      { id: 'bloom', nom: 'Bloom doux', regle: 'Seules les lumières au-dessus du seuil débordent (soleil sur la mer, reflets) : deux niveaux de flou, ajoutés avant la tonalité.' },
      { id: 'contact', nom: 'Ombres de contact', regle: 'Huit prises de profondeur autour du pixel creusent vallées, pieds de falaise et plis du relief ; rayon réglé en unités du monde.' },
      { id: 'brume', nom: 'Brume par la profondeur', regle: 'Le lointain bleuit et se dore face au soleil ; la couleur suit l\'heure.' },
      { id: 'rayons', nom: 'Rayons de soleil', regle: 'Flou radial du ciel vers le soleil : la lumière se coupe aux crêtes. Invisible si le soleil est derrière la caméra.' },
      { id: 'champ', nom: 'Profondeur de champ', regle: 'Discrète, façon maquette : douze prises, rayon limité, retirée en premier si l\'image ralentit.' },
      { id: 'taa', nom: 'Anti-crénelage temporel (v1.3)', regle: 'La caméra tremble d\'une fraction de pixel (suite de Halton, 8 images), les images s\'accumulent dans un historique relu là où le point se trouvait (profondeur et caméra précédente), ramené dans la boîte des 9 voisins. Il remplace le MSAA et le FXAA. Seul le mouvement de la caméra est compensé.' },
      { id: 'pose', nom: 'Pose longue (v1.4)', regle: 'Scène immobile : taaBoite au-dessus de 50 coupe la boîte des voisins, taaPoids à 0,985 fait la moyenne exacte de 64 images. En déplaçant la lampe sur le disque du soleil à chaque image (KwFX_OMBRES_ILE.poseLongue), l\'ombre prend son vrai bord. C.reprendre() recommence.' },
      { id: 'volume', nom: 'Brouillard en volume (v1.6)', regle: 'L\'air se calcule à part, à la moitié de la finesse : une nappe plus dense au sol, des bancs qui dérivent, et le faisceau des lampes. Il se remet sur l\'image après les reflets et avant le bloom, pour que la lumière dans la brume déborde.' },
      { id: 'qualite', nom: 'Qualité adaptative', regle: 'Niveau 3 (tout), 2 (sans flou), 1 (bloom et brume), 0 (rendu direct d\'origine) ; on baisse après 2 s lentes, on remonte après 14 s calmes.' }
    ],
    regles: [
      'Normale relue dans la profondeur : la tourner vers l\'œil avec dot(n, P), jamais avec le signe de n.z, faux dès qu\'on s\'éloigne du centre de l\'image.',
      'Flou de vitesse derrière un sujet suivi par la caméra (oiseau, voiture) : donner mouvementNet, un peu plus que la distance de la caméra au sujet, sinon le sujet se brouille avec le décor ; le couper à pied.',
      'Scène en kilomètres : unite à 0,001, aoRayon en kilomètres (0,0012 = 1,2 m). Une seconde scène dessinée par-dessus passe par apres, avec near et far multipliés comme les distances, pour que sa profondeur soit la même.',
      'Un matériau maison qui écrit sa couleur sans colorspace_fragment change de teinte dans la cible en lumière réelle : le corriger avant de brancher.',
      'Toujours garder le rendu d\'origine comme repli : sans WebGL2, sans profondeur ou en cas d\'erreur, le jeu s\'affiche comme avant.',
      'Ne pas empiler avec fx.rendu3d ou fx.superRes3d : un seul compositeur par jeu.',
      'Rien ne clignote : le grain est fixe si « Réduire les animations » est demandé.',
      'Anti-crénelage temporel : accumuler en valeurs compressées (c / (1 + max)), relire l\'historique en bicubique, sans netteté ajoutée (mesuré : elle éloigne l\'image d\'une référence suréchantillonnée) ; sur une scène rendue à la demande, rendre encore affinage() images après le dernier changement.'
    ],
    pieges: [
      'Mesuré en rendu logiciel seulement : aucune preuve de fluidité sur iPhone ou iPad.',
      'Une caméra avec near très petit (0,0004) et far lointain réduit la précision de profondeur : régler le rayon des ombres de contact en conséquence.',
      'Le plafond du ciel étant une couleur unie, le soleil et ses rayons sont dessinés par le module, pas lus dans l\'image.',
      'Anti-crénelage temporel sans vecteur de mouvement par objet : une aile, une roue ou une feuille qui bouge vite garde une légère traîne. Les surfaces transparentes n\'écrivent pas la profondeur : elles prennent le déplacement du fond.'
    ]
  };

  var API = { version: VERSION, installer: installer, grade: grade, coc: coc, lineariser: lineariser, gouverneur: gouverneur, GRADES: GRADES, NIVEAUX: NIVEAUX, heureReelle: heureReelle, halton: halton, tremblement: tremblement, poidsHistorique: poidsHistorique, savoir: SAVOIR, SHADERS: { taa: FRAG_TAA, final: FRAG_FINAL, brillant: FRAG_BRILLANT, flou: FRAG_FLOU, vertex: VERT } };
  global.KwFX_CINEMA = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) {} }
  if (global.KwFX && global.KwFX.extension) {
    try { global.KwFX.extension('cinema', function (fx) { fx.cinema = function (opt) { return installer(opt); }; }); } catch (e) {}
  }
})(typeof window !== 'undefined' ? window : globalThis);
