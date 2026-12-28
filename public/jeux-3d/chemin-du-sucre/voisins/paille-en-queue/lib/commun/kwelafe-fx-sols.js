/* KwFX Sols 1.5 (25 décembre 2026 ; carte relevée, plages, rocher et parois le 26) : des sols photographiés à la place du grain de la photo aérienne.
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
 *   1.4 : rocher de basalte, là où l'IGN relève une zone d'estran « Rocher » et sur les pentes fortes (falaises, remparts) : la pente vient
 *   du relief de la scène (dérivées de P dans le shader, rien à changer à l'appel de kwSol), jamais de la couleur. Ce qui est vert (photo
 *   ou infrarouge de la carte relevée) n'est pas du rocher. S.falaise(false) coupe la pente, S.falaise(true, [debut, fin]) la règle.
 *   KwFX_SOLS.classer(r, g, b, { relief, alt, plage, lit: [galets, sable, rocher], pente, falaise: [debut, fin], carte: { veg, lit } }) -> 12 poids (couleur sRGB 0..1), même calcul que le shader, pour les tests et les outils
 *   1.6 : sur une paroi, les images vues du dessus sont lissées le long de la courbe de niveau (kwSolLisse, kwSolDeplie à appeler avant kwSol) et le rocher
 *         reçoit des bancs de coulées empilées : plus de traînées verticales. ?paroi=0 rend l'avant.
 *   1.5 : sur une paroi, tous les sols (et plus seulement le rocher) sont projetés sur le côté, et la clarté étirée de la photo y est adoucie :
 *         la végétation d'un rempart ne s'étire plus en traînées.
 *   ?sols=0 : charger() rend null, le jeu garde son ancien sol.
 */
(function (global) {
  'use strict';
  var VERSION = '1.6';
  var NOMS = ['gazon', 'friche', 'terre-rouge', 'litiere', 'gratons', 'enrobe', 'beton', 'sable', 'galets', 'sable-noir', 'galets-plage', 'rocher'];
  var N = NOMS.length;
  /* période commune de tous les carreaux (et de leur échelle × 4) : décaler l'origine d'un multiple ne change rien à l'image */
  var PERIODE = 96;
  /* part de la teinte du carreau (le reste garde la teinte de la photo), par sol */
  var TEINTE = [0.62, 0.5, 0.42, 0.5, 0.5, 0.7, 0.45, 0.45, 0.45, 0.6, 0.75, 0.7];
  /* pente (hauteur sur longueur) où le rocher commence et où il est entier : 1,1 = 48°, 2 = 63° */
  var FALAISE = [1.1, 2.0];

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
    /* rocher (1.4) : zone d'estran « Rocher » de l'IGN, ou pente forte (falaise) qui n'est pas verte */
    var lit = opt.lit || [0, 0, 0], eau = ss(0.04, 0.12, b - Math.max(r, g * 0.9)), fa = opt.falaise || FALAISE;
    /* le basalte n'est jamais blanc : là où la photo est très claire (écume des vagues, photo et relevé pas du même jour), pas de rocher */
    var roc = Math.max((lit[2] || 0) * (1 - eau), ss(fa[0], fa[1], opt.pente || 0) * (1 - vg)) * (1 - ss(0.56, 0.7, l));
    var gal = lit[0] * (1 - eau), sab = lit[1] * (1 - eau), mm = Math.max(gal, sab, roc), fonce = 1 - ss(0.5, 0.64, l);
    for (var q = 0; q < 9; q++) w[q] *= 1 - mm;
    w[7] += sab * (1 - fonce); w.push(sab * fonce, gal, roc);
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
    w[11] *= m;  /* 1.4 : une falaise couverte de végétation n'est pas du rocher nu */
    w[0] += v * 0.15; w[1] += v * 0.2; w[3] += v * 0.15;
    for (i = 0; i < 9; i++) if (i !== 8 && i !== 4) w[i] *= k;
    w[8] += L * 1.1; w[4] += L * 0.35;
  }

  var GLSL = [
    'precision highp sampler2DArray;uniform sampler2DArray tSol;uniform vec3 uSolMoy[12];uniform float uSolPas[12],uSolTeinte[12],uSolForce,uSolU,uSolPres,uSolLoin,uSolPlage,uSolCarteOn;uniform vec3 uSolFalaise;uniform float uSolParoi;uniform vec2 uSolO;uniform sampler2D tSolCarte;uniform vec4 uSolCarteB;',
    'uniform sampler2D tLitI,tLitA;uniform vec4 uLitB,uLitG;uniform vec2 uLitP;',
    'float kwSs(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}',
    /* masque du bord de mer : quadrillage (uLitB : x0, z0, case, marche) de tuiles rangées dans un atlas (uLitG : nx, nz, colonnes, points par tuile) */
    'vec3 kwLit(vec2 f){if(uLitB.w<.5)return vec3(0.);vec2 c=(f-uLitB.xy)/uLitB.z;if(c.x<0.||c.y<0.||c.x>=uLitG.x||c.y>=uLitG.y)return vec3(0.);',
    ' vec4 e=texelFetch(tLitI,ivec2(c),0);float id=floor(e.r*255.+.5)+256.*floor(e.g*255.+.5);if(id<.5)return vec3(0.);id-=1.;',
    ' float n=uLitG.w+2.;vec2 o=vec2(mod(id,uLitG.z),floor(id/uLitG.z))*n+1.+fract(c)*uLitG.w;return texture(tLitA,o/uLitP).rgb;}',
    'void kwSolPoids(vec3 c,float ct,float alt,vec3 lit,float pente,out float w[12]){float r=c.r,g=c.g,b=c.b,l=.3*r+.59*g+.11*b,sat=max(r,g)-min(r,min(g,b));',
    ' float vg=kwSs(0.,.12,(g-max(r,b))/max(l,.04)),sombre=1.-kwSs(.28,.4,l),noir=1.-kwSs(.06,.14,l),rouge=kwSs(.04,.13,r-g)*kwSs(0.,.05,g-b)*(1.-vg);',
    ' float beige=kwSs(.02,.06,r-b)*kwSs(.56,.68,l)*(1.-kwSs(.1,.16,r-g))*(1.-vg)*(1.-kwSs(uSolPlage,uSolPlage+15.,alt)),neutre=(1.-kwSs(.05,.11,sat))*(1.-vg),fr=kwSs(.06,.12,sat),clair=neutre*kwSs(.48,.58,l),rel=kwSs(.015,.05,ct),moyen=neutre*kwSs(.24,.32,l)*(1.-kwSs(.46,.56,l));',
    ' w[0]=vg*(1.-sombre)*fr;w[1]=vg*(1.-sombre)*(1.-fr)+(1.-vg)*(1.-neutre)*(1.-rouge)*(1.-beige)*.35;w[2]=rouge;w[3]=vg*sombre+noir*.8;',
    ' w[4]=moyen*rel;w[5]=neutre*(1.-kwSs(.22,.32,l))*(1.-noir)+moyen*(1.-rel);w[6]=clair*(1.-rel);w[7]=beige;w[8]=clair*rel;',
    ' float eau=kwSs(.04,.12,b-max(r,g*.9)),roc=max(lit.b*(1.-eau),kwSs(uSolFalaise.y,uSolFalaise.z,pente)*(1.-vg))*(1.-kwSs(.56,.7,l)),gal=lit.r*(1.-eau),sab=lit.g*(1.-eau),mm=max(max(gal,sab),roc),fo=1.-kwSs(.5,.64,l);',
    ' for(int i=0;i<9;i++)w[i]*=1.-mm;w[7]+=sab*(1.-fo);w[9]=sab*fo;w[10]=gal;w[11]=roc;}',
    'void kwSolCarte(float v,float L,inout float w[12]){float m=1.-.85*v,k=1.-.75*L;for(int i=2;i<9;i++)if(i!=3)w[i]*=m;w[11]*=m;w[0]+=v*.15;w[1]+=v*.2;w[3]+=v*.15;',
    ' for(int i=0;i<9;i++)if(i!=8&&i!=4)w[i]*=k;w[8]+=L*1.1;w[4]+=L*.35;}',
    'float kwH1(float n){return fract(sin(n*12.9898)*43758.5453);}float kwN1(float x){float i=floor(x),f=fract(x);return mix(kwH1(i),kwH1(i+1.),f*f*(3.-2.*f));}',
    'float kwLum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}',
    /* un carreau à deux échelles : la grande (× 4, tournée) casse la répétition de la petite */
    'vec3 kwCarreau(vec2 m,int k){float p=uSolPas[k];vec3 a=texture(tSol,vec3(m/p,float(k))).rgb,b=texture(tSol,vec3(vec2(m.y,-m.x)/(p*4.)+.37,float(k))).rgb;',
    ' vec3 mo=max(uSolMoy[k],vec3(.01));return a*clamp(mix(1.,kwLum(b)/kwLum(mo),.6),.55,1.6);}',
    /* normale du relief d'après les dérivées de la position monde : rien à fournir par le jeu ; pente = hauteur sur longueur */
    'vec3 kwSolNormale(vec3 P){vec3 n=cross(dFdx(P),dFdy(P));float q=length(n);return q<1e-20?vec3(0.,1.,0.):n/q;}',
    'float kwSolPente(vec3 n){return length(n.xz)/max(abs(n.y),1e-6);}',
    /* sur une paroi (1.5 : tous les sols, plus seulement le rocher), le carreau est vu de face : projeté sur le côté (et non du dessus comme la photo aérienne, qui s'y étire), fondu selon l'inclinaison */
    'vec3 kwCarreauT(vec3 M,vec3 n,int k){float a=abs(n.y);if(a>.85)return kwCarreau(M.xz,k);vec3 c=kwCarreau(abs(n.x)>abs(n.z)?M.zy:M.xy,k);float t=kwSs(.4,.85,a);return t>.02?mix(c,kwCarreau(M.xz,k),t):c;}',
    /* 1.6 : sur une paroi, une image vue du dessus (photo aérienne, normale ou ciel visible du relief) n'a qu'un point pour toute la hauteur de roche, d'où des traînées
     * verticales. kwSolLisse la lit lissée le long de la courbe de niveau (seule direction où elle porte encore de l'information), sur 20 m, sans mélanger le haut et le bas
     * de la falaise ; alpha = part de paroi. L'image doit être liée à la position par une transformation affine (u = a·x + b, v = c·z + d), comme les dalles de Papang.
     * kwSolDeplie l'applique à la photo, avant kwSol ; le grain vient ensuite du carreau vu de face (kwCarreauT). */
    'vec4 kwSolLisse(sampler2D m,vec2 uv,vec3 P,float lod){vec3 n=kwSolNormale(P);vec2 ux=dFdx(uv),uy=dFdy(uv);vec3 px=dFdx(P),py=dFdy(P);',
    ' float sx=(ux.x*px.x+uy.x*py.x)/max(px.x*px.x+py.x*py.x,1e-14),sz=(ux.y*px.z+uy.y*py.z)/max(px.z*px.z+py.z*py.z,1e-14);',
    ' float pv=(1.-kwSs(.35,.8,abs(n.y)))*min(uSolParoi,1.);if(pv<.01||length(n.xz)<1e-4)return vec4(0.);vec2 d=normalize(vec2(-n.z,n.x)),du=vec2(d.x*sx,d.y*sz)*(2.5/uSolU);',
    ' vec3 c=vec3(0.);float w=0.;for(int k=-4;k<=4;k++){float g=exp(-float(k*k)/8.);c+=textureLod(m,uv+du*float(k),lod).rgb*g;w+=g;}return vec4(c/w,pv);}',
    'vec3 kwSolDeplie(vec3 photo,sampler2D m,vec2 uv,vec3 P){vec4 L=kwSolLisse(m,uv,P,1.);vec3 o=textureLod(m,uv,1.).rgb;return L.a<.01?photo:mix(photo,photo*clamp(L.rgb/max(o,vec3(.004)),vec3(.25),vec3(4.)),L.a);}',
    /* ct : contraste local de la photo (0 si le jeu ne le mesure pas) ; P.y * uSolU : altitude en mètres */
    'vec3 kwSol(vec3 photo,vec3 P,float d,float ct){float dm=d*uSolU,k=uSolForce*(1.-kwSs(uSolPres,uSolLoin,dm));if(k<.004)return photo;',
    ' vec3 s=pow(max(photo,vec3(0.)),vec3(1./2.2)),nn=kwSolNormale(P);float w[12];kwSolPoids(s,ct,P.y*uSolU,kwLit(P.xz),uSolFalaise.x>.5?kwSolPente(nn):0.,w);',
    ' if(uSolCarteOn>.5){vec2 q=(P.xz-uSolCarteB.xy)/(uSolCarteB.zw-uSolCarteB.xy);if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){vec4 C=texture(tSolCarte,q);if(C.g>.5)kwSolCarte(C.r,C.b,w);}}',
    ' int i1=0;float w1=-1.;for(int i=0;i<12;i++)if(w[i]>w1){w1=w[i];i1=i;}int i2=i1==0?1:0;float w2=-1.;for(int i=0;i<12;i++)if(i!=i1&&w[i]>w2){w2=w[i];i2=i;}',
    ' float t=w2/max(w1+w2,1e-4);vec3 M=vec3(P.x-uSolO.x,P.y,P.z-uSolO.y)*uSolU;',
    /* les ombres de la photo aérienne sont bleues et bouchées : on les relève un peu, la scène fait ses propres ombres */
    ' float lp=kwLum(photo),om=1.-kwSs(.012,.09,lp);vec3 ph=mix(photo,vec3(lp)*vec3(1.05,1.,.92)*1.7,om*.55);lp=kwLum(ph);',
    ' vec3 c1=kwCarreauT(M,nn,i1),c2=t>.02?kwCarreauT(M,nn,i2):c1;',
    ' vec3 A1=ph*c1/max(uSolMoy[i1],vec3(.01)),B1=c1*lp/max(kwLum(uSolMoy[i1]),.01),A2=ph*c2/max(uSolMoy[i2],vec3(.01)),B2=c2*lp/max(kwLum(uSolMoy[i2]),.01);',
    /* rocher d'une paroi : la photo y est étirée, sa clarté est adoucie (moyenne géométrique avec celle du carreau) et le carreau donne la teinte */
    ' float pv=1.-kwSs(.4,.85,abs(nn.y));{float q=sqrt(lp*kwLum(uSolMoy[i1]));B1=c1*mix(lp,q,pv*(i1==11?.7:.5))/max(kwLum(uSolMoy[i1]),.01);}{float q=sqrt(lp*kwLum(uSolMoy[i2]));B2=c2*mix(lp,q,pv*(i2==11?.7:.5))/max(kwLum(uSolMoy[i2]),.01);}',
    ' vec3 s1=mix(A1,B1,mix(uSolTeinte[i1],1.,pv*(i1==11?1.:.6))),s2=mix(A2,B2,mix(uSolTeinte[i2],1.,pv*(i2==11?1.:.6)));',
    /* 1.6 : rocher d'une paroi : coulées de basalte empilées (bancs de 1 à 9 m, légèrement ondulés, lits de scories plus roux), comme les falaises de l'île ; aspect
     * général, pas un relevé (niveau C). La photo vue du dessus ne dit rien de la hauteur : ce sont ces bancs qui la portent. */
    ' vec3 sc=mix(s1,s2,t);float rk=(i1==11?1.-t:0.)+(i2==11?t:0.),sp=pv*rk*min(uSolParoi,1.);if(sp>.01){float y=P.y*uSolU+2.2*kwN1((P.x+P.z)*uSolU/37.)+1.1*kwN1((P.x-P.z)*uSolU/11.),',
    '  b=.5*kwN1(y/5.2)+.3*kwN1(y/1.9+7.)+.2*kwN1(y/13.+3.),r=kwSs(.72,.95,kwN1(y/5.7+11.));sc*=mix(vec3(1.),(.68+.64*b)*mix(vec3(1.),vec3(1.1,.94,.84),r),.85*sp);}',
    ' return mix(photo,sc,k);}'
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
        uSolParoi: { value: o.paroi === false || /[?&]paroi=0/.test((global.location && global.location.search) || '') ? 0 : 1 },
        uSolFalaise: { value: new T.Vector3(o.falaise === false ? 0 : 1, (o.falaise && o.falaise[0]) || FALAISE[0], (o.falaise && o.falaise[1]) || FALAISE[1]) },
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
        /* 1.4 : rocher des pentes fortes ; falaise(false) le coupe (une scène sans relief ou au relief inventé), falaise(true, [1.1, 2]) le règle */
        falaise: function (on, seuils) { var v = U.uSolFalaise.value; v.x = on === false ? 0 : 1; if (seuils) { v.y = seuils[0]; v.z = seuils[1]; } },
        /* 1.6 : photo dépliée sur les parois (kwSolDeplie) ; paroi(false) la coupe, ?paroi=0 aussi */
        paroi: function (on) { U.uSolParoi.value = on === false ? 0 : 1; },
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
    sujet: 'sols : des sols photographiés à la place du grain de la photo aérienne', version: VERSION, date: '2026-12-27', moduleNom: 'kwelafe-fx-sols.js',
    resume: 'Près de l\'œil, la photo aérienne garde les couleurs et la répartition, et reçoit le grain de douze sols photographiés (CC0) : gazon, herbe clairsemée, terre rouge, litière, gratons, enrobé, béton, sable, galets, au bord de mer sable noir et galets de plage, et le rocher de basalte des estrans rocheux et des falaises. La photo reprend la main au loin.',
    quand: ['un sol habillé par une photo aérienne (BD ORTHO) vu à pied, en voiture ou en vol bas', 'abords d\'une route relevée', 'campagne autour d\'une ville'],
    regles: [
      'Sur une paroi, le carreau de n\'importe quel sol est projeté sur le côté (1.5) : la photo aérienne s\'y étire, sa clarté y est adoucie ; ne jamais projeter du dessus sur une pente de plus de 30°.',
      'Sans carte, la nature du sol est déduite de la couleur de la photo aérienne (niveau C) : le dire à l\'écran, ne jamais la présenter comme un relevé.',
      'Avec S.carte (1.2), la végétation vient de l\'infrarouge de la BD ORTHO IRC et les lits de ravine de la BD Topage (niveau B) : ce qui pousse n\'est plus pris pour du béton, le lit est en galets ; l\'espèce d\'herbe et la taille des galets restent devinées.',
      'Les carreaux sont des photos CC0 (ambientCG) retouchées, grandes taches aplaties pour que la répétition ne fasse pas de damier ; tous ont une taille qui divise 96 m, pour recaler l\'origine sans saut (S.maj(camera) à chaque image).',
      'Deux sols au plus par point (les deux plus probables) et deux échelles par sol : quatre lectures de texture, pas plus, pour tenir sur tablette.',
      'Une scène en kilomètres passe unite: 1000 ; les distances pres et loin restent en mètres.',
      'Ne pas l\'empiler avec un autre grain posé par règle sur le même sol (un motif posé partout se voit comme une grille).',
      'Sable noir et galets de plage seulement là où l\'IGN relève une zone d\'estran (S.littoral, outils/voirie-blender/littoral.py) : jamais devinés d\'après la couleur, une route du front de mer est aussi sombre qu\'une plage de sable noir.',
      'Le masque du bord de mer se fabrique dans le repère de la scène du jeu (Papang : kilomètres de cadre.py ; labo : mètres autour du centre de la photo).',
      'Rocher (1.4) : zone d\'estran « Rocher » de l\'IGN, ou pente du relief au-delà de 48° (entier à 63°) ; jamais d\'après la couleur. Le vert de la photo et l\'infrarouge de la carte relevée l\'enlèvent : un rempart boisé reste boisé.',
      'La pente se lit dans le shader (dérivées de la position monde) : elle suit les triangles du relief, un relief grossier adoucit les falaises. Scène sans vrai relief : S.falaise(false).',
      'Sur une paroi (1.6), toute image vue du dessus (photo aérienne, normale et ciel visible du relief fin) se lit lissée le long de la courbe de niveau (kwSolLisse, kwSolDeplie), jamais floue dans tous les sens : un flou rond mélange le haut et le bas de la falaise ; le rocher y reçoit des bancs de coulées empilées (niveau C). ?paroi=0 rend l\'avant.',
      'Sur une paroi, le rocher est projeté sur le côté (vu de face), pas du dessus : la photo aérienne s\'y étire en traînées, le grain du rocher non. Deux lectures de plus, seulement pour le rocher incliné.',
      'L\'ordre des poids ne change pas : neuf poids de base, puis le bord de mer (sable noir, galets de plage, rocher), puis la carte relevée, puis la normalisation sur 12 ; même ordre dans classer et dans le shader.'
    ]
  };
  var API = { version: VERSION, noms: NOMS.slice(), periode: PERIODE, teintes: TEINTE.slice(), falaise: FALAISE.slice(), voulu: voulu, classer: classer, charger: charger, glsl: GLSL,
    regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR, etat: function () { return { version: VERSION, voulu: voulu() }; } };
  global.KwFX_SOLS = API;
  if (global.KwFX) global.KwFX.sols = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
