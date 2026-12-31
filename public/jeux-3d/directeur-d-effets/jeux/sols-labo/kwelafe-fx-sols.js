/* KwFX Sols 2.0 (31 décembre 2026) : le sol de La Réunion en seize matières modelées dans Blender, à la place de la photo aérienne.
 *
 * Avant (1.x), la photo aérienne (80 cm par point à Papang) donnait sa clarté au sol : ses ombres figées, ses flous et ses blancs brûlés restaient visibles.
 * Maintenant la photo ne dit plus que deux choses : quelle matière il y a là, et si l'endroit est un peu plus clair ou plus sec que ce qui l'entoure.
 * La couleur, le grain et le relief viennent de la matière.
 *
 * Trois économies, pour garder la même mémoire qu'avant avec le relief en plus :
 *   1. un point de matière = quatre nombres (clarté, teinte, deux pentes) : une lecture donne couleur et relief, là où il en faut trois ou quatre d'habitude ;
 *   2. la répétition est cassée par deux décalages du même carreau fondus selon la clarté, sans image de plus ; au-delà de 60 m, une seule lecture ;
 *   3. trois tailles de fichiers : 512 points sur ordinateur (22 Mo sur la carte graphique), 384 sur tablette (13 Mo), 256 sur téléphone (6 Mo).
 *
 *   KwFX_SOLS.charger({ THREE, base, unite: 1, taille: 512|384|256 })  -> Promise<S>   (unite : mètres par unité de la scène ; 1000 pour une scène en km)
 *   S.uniforms, S.glsl : à ajouter au matériau (onBeforeCompile)
 *   vec3 kwSolM(sampler2D photo, vec2 uv, float largeur, vec3 P, float d)  couleur du sol (linéaire) ; largeur : mètres couverts par la photo ; après <color_fragment>
 *   vec3 kwSolBosse(vec3 normale)  normale (repère de l'œil) avec le relief de la matière ; après <normal_fragment_maps>
 *   vec3 kwSol(vec3 photo, vec3 P, float d, float ct)  l'ancien appel, pour qui n'a que la couleur
 *   S.maj(camera) à chaque image ; S.force(0..1) ; S.mouiller(0..1) ; S.ouest(x0, x1) ; S.volcan(x0, z0, x1, z1) ; S.carreau(id, taille) ; S.liberer()
 *   S.carte({...}) végétation et ravines relevées ; S.littoral(base, nom) estran relevé (IGN) ; S.falaise ; S.paroi : comme en 1.x
 *   KwFX_SOLS.classer(r, g, b, { relief, alt, plage, lit, pente, falaise, carte, sec, volcan }) -> 16 poids, même calcul que le shader
 *   ?sols=0 : charger() rend null, le jeu garde son ancien sol.
 *
 * La nature du sol reste déduite de la photo (niveau C) quand rien ne la relève. Le dire à l'écran.
 */
(function (global) {
  'use strict';
  var VERSION = '2.0';
  var NOMS = ['gazon', 'friche', 'terre-rouge', 'litiere', 'gratons', 'enrobe', 'beton', 'sable', 'galets', 'sable-noir', 'galets-plage', 'rocher', 'savane', 'mousse', 'lave', 'terre-canne'];
  var N = NOMS.length;
  /* période commune de tous les carreaux (et de leur échelle × 4) : décaler l'origine d'un multiple ne change rien à l'image */
  var PERIODE = 96;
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
    var beige = ss(0.02, 0.06, r - b) * ss(0.56, 0.68, l) * (1 - ss(0.1, 0.16, r - g)) * (1 - vg) * (1 - ss(plage, plage + 15, alt))
      * (opt.sec == null ? 1 : 1 - ss(2.5 + 2.5 * opt.sec, 5 + 4 * opt.sec, alt)); /* sur la vraie carte (sec : 1 côte Ouest, 0 ailleurs), du sable deviné seulement au ras de la mer : une cour claire n'est pas une plage */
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
    w.push(0, 0, 0, 0);
    if (opt.carte) selonCarte(w, opt.carte.veg || 0, opt.carte.lit || 0);
    selonLieu(w, r, g, b, l, alt, opt.sec || 0, opt.volcan || 0, opt.pente || 0, Math.max(opt.berge || 0, (opt.carte && opt.carte.lit) || 0), opt.libre);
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

  /* 2.0 : la même couleur ne veut pas dire la même chose partout. L'herbe jaune de la côte sous le vent est de la savane, la litière des Hauts est moussue,
     le noir de l'Enclos et du Grand Brûlé est de la lave, une terre brune est un champ, et ni une pente ni le bord d'un lit de ravine ne sont en béton.
     En ville, le bord flou d'une cour sur la photo a le même contraste que du gravier : galets et gratons devinés seulement près d'un lit relevé (libre : partout, comme en 1.x). Un sol passe dans un autre, la somme ne change pas.
     Écrit deux fois à l'identique (ici et kwSolLieu dans le shader). */
  function selonLieu(w, r, g, b, l, alt, sec, volcan, pente, berge, libre) {
    var a, d = ss(0.22, 0.55, pente), k = 1 - (1 - d) * (1 - berge); a = (w[5] + w[6]) * k; w[5] *= 1 - k; w[6] *= 1 - k; w[8] += a * berge; w[4] += a * (1 - berge) * 0.35; w[1] += a * (1 - berge) * 0.65;
    if (!libre) { a = w[8] * (1 - berge); w[8] -= a; w[6] += a; a = w[4] * (1 - berge) * (1 - d); w[4] -= a; w[5] += a; }
    a = w[1] * sec * ss(0, 0.05, r - g) * ss(0.06, 0.16, g - b) * (1 - ss(400, 600, alt)); w[1] -= a; w[12] += a;
    a = w[3] * ss(600, 1000, alt); w[3] -= a; w[13] += a;
    a = w[5] * volcan; w[5] -= a; w[14] += a; a = w[4] * volcan * 0.6; w[4] -= a; w[14] += a;
    a = w[2] * (1 - ss(0.1, 0.17, r - g)) * (1 - ss(0.42, 0.55, l)); w[2] -= a; w[15] += a;
  }

  var GLSL = [
    'precision highp sampler2DArray;uniform sampler2DArray tSol;uniform vec3 uSolT[16],uSolA[16],uSolK[16];uniform vec4 uSolM[16];uniform float uSolForce,uSolU,uSolPres,uSolLoin,uSolPlage,uSolCarteOn,uSolQ,uSolEau,uSolSeul,uSolLibre;uniform vec3 uSolFalaise;uniform float uSolParoi;uniform vec2 uSolO,uSolSec;uniform vec4 uSolVol;uniform sampler2D tSolCarte;uniform vec4 uSolCarteB;',
    'vec3 kwSolG=vec3(0.);float kwSolSombre=1.;',
    'uniform sampler2D tLitI,tLitA;uniform vec4 uLitB,uLitG;uniform vec2 uLitP;',
    'float kwSs(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}',
    /* masque du bord de mer : quadrillage (uLitB : x0, z0, case, marche) de tuiles rangées dans un atlas (uLitG : nx, nz, colonnes, points par tuile) */
    'vec3 kwLit(vec2 f){if(uLitB.w<.5)return vec3(0.);vec2 c=(f-uLitB.xy)/uLitB.z;if(c.x<0.||c.y<0.||c.x>=uLitG.x||c.y>=uLitG.y)return vec3(0.);',
    ' vec4 e=texelFetch(tLitI,ivec2(c),0);float id=floor(e.r*255.+.5)+256.*floor(e.g*255.+.5);if(id<.5)return vec3(0.);id-=1.;',
    ' float n=uLitG.w+2.;vec2 o=vec2(mod(id,uLitG.z),floor(id/uLitG.z))*n+1.+fract(c)*uLitG.w;return texture(tLitA,o/uLitP).rgb;}',
    'float kwSolCote=1.;',
    'void kwSolPoids(vec3 c,float ct,float alt,vec3 lit,float pente,out float w[16]){float r=c.r,g=c.g,b=c.b,l=.3*r+.59*g+.11*b,sat=max(r,g)-min(r,min(g,b));',
    ' float vg=kwSs(0.,.12,(g-max(r,b))/max(l,.04)),sombre=1.-kwSs(.28,.4,l),noir=1.-kwSs(.06,.14,l),rouge=kwSs(.04,.13,r-g)*kwSs(0.,.05,g-b)*(1.-vg);',
    ' float beige=kwSs(.02,.06,r-b)*kwSs(.56,.68,l)*(1.-kwSs(.1,.16,r-g))*(1.-vg)*(1.-kwSs(uSolPlage,uSolPlage+15.,alt))*kwSolCote,neutre=(1.-kwSs(.05,.11,sat))*(1.-vg),fr=kwSs(.06,.12,sat),clair=neutre*kwSs(.48,.58,l),rel=kwSs(.015,.05,ct),moyen=neutre*kwSs(.24,.32,l)*(1.-kwSs(.46,.56,l));',
    ' w[0]=vg*(1.-sombre)*fr;w[1]=vg*(1.-sombre)*(1.-fr)+(1.-vg)*(1.-neutre)*(1.-rouge)*(1.-beige)*.35;w[2]=rouge;w[3]=vg*sombre+noir*.8;',
    ' w[4]=moyen*rel;w[5]=neutre*(1.-kwSs(.22,.32,l))*(1.-noir)+moyen*(1.-rel);w[6]=clair*(1.-rel);w[7]=beige;w[8]=clair*rel;',
    ' float eau=kwSs(.04,.12,b-max(r,g*.9)),roc=max(lit.b*(1.-eau),kwSs(uSolFalaise.y,uSolFalaise.z,pente)*(1.-vg))*(1.-kwSs(.56,.7,l)),gal=lit.r*(1.-eau),sab=lit.g*(1.-eau),mm=max(max(gal,sab),roc),fo=1.-kwSs(.5,.64,l);',
    ' for(int i=0;i<9;i++)w[i]*=1.-mm;w[7]+=sab*(1.-fo);w[9]=sab*fo;w[10]=gal;w[11]=roc;w[12]=w[13]=w[14]=w[15]=0.;}',
    'void kwSolCarte(float v,float L,inout float w[16]){float m=1.-.85*v,k=1.-.75*L;for(int i=2;i<9;i++)if(i!=3)w[i]*=m;w[11]*=m;w[0]+=v*.15;w[1]+=v*.2;w[3]+=v*.15;',
    ' for(int i=0;i<9;i++)if(i!=8&&i!=4)w[i]*=k;w[8]+=L*1.1;w[4]+=L*.35;}',
    'float kwH1(float n){return fract(sin(n*12.9898)*43758.5453);}float kwN1(float x){float i=floor(x),f=fract(x);return mix(kwH1(i),kwH1(i+1.),f*f*(3.-2.*f));}',
    'float kwLum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}',
    'float kwSolH(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}',
    'float kwSolN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kwSolH(i),kwSolH(i+vec2(1.,0.)),f.x),mix(kwSolH(i+vec2(0.,1.)),kwSolH(i+vec2(1.,1.)),f.x),f.y);}',
    /* 2.0 : une matière. m : place en mètres sur le plan de projection ; rend clarté, teinte, deux pentes. Deux décalages du même carreau, choisis par un bruit lent et
     * fondus là où la clarté le permet : aucun motif ne revient. De loin (pres = 0), un seul. Les dérivées sont prises avant les décalages. */
    'vec4 kwCarreau(vec2 m,int k,float pres){vec2 u=m/uSolM[k].x,dx=dFdx(u)*.72,dy=dFdy(u)*.72;vec4 g=vec4(0.);if(pres<.99){float gr=k==11||k==14?.16:.37;g=textureGrad(tSol,vec3(u.yx*gr+.31,float(k)),dx.yx*gr,dy.yx*gr);g.zw=g.wz;if(pres<.01)return g;}', /* de loin, le même carreau près de trois fois plus grand et tourné : la répétition ne se voit plus sur une falaise */
    ' float q=kwSolN(m*.41+float(k)*17.)*7.,i=floor(q),f=q-i;vec4 a=textureGrad(tSol,vec3(u+fract(sin(vec2(3.,7.)*(i+float(k)))*43.7),float(k)),dx,dy);if(f<.18||uSolQ<.5)return mix(g,a,pres);',
    ' vec4 b=textureGrad(tSol,vec3(u+fract(sin(vec2(3.,7.)*(i+1.+float(k)))*43.7),float(k)),dx,dy);return mix(g,mix(a,b,kwSs(.25,.75,f+.35*(b.x-a.x))),pres);}',
    'vec3 kwSolCouleur(vec4 t,int k){return t.x*t.x*uSolM[k].y*max(uSolT[k]+uSolA[k]*(t.y*2.-1.),vec3(0.));}',
    /* normale du relief d'après les dérivées de la position monde : rien à fournir par le jeu ; pente = hauteur sur longueur */
    'vec3 kwSolNormale(vec3 P){vec3 n=cross(dFdx(P),dFdy(P));float q=length(n);return q<1e-20?vec3(0.,1.,0.):n/q;}',
    'float kwSolPente(vec3 n){return length(n.xz)/max(abs(n.y),1e-6);}',
    /* sur une paroi, le carreau est vu de face (et non du dessus) ; pente : le relief rendu dans le repère de la scène */
    'vec4 kwCarreauT(vec3 M,vec3 n,int k,float pres,out vec3 pente){float a=abs(n.y),e=uSolM[k].z*uSolM[k].w;if(a>.62){vec4 t=kwCarreau(M.xz,k,pres);vec2 p=(t.zw*2.-1.)*e;pente=vec3(p.x,0.,p.y);return t;}',
    ' bool X=abs(n.x)>abs(n.z);vec4 t=kwCarreau(X?M.zy:M.xy,k,pres);vec2 p=(t.zw*2.-1.)*e;pente=X?vec3(0.,p.y,p.x):vec3(p.x,p.y,0.);return t;}',
    /* 1.6 : sur une paroi, une image vue du dessus (photo aérienne, normale ou ciel visible du relief) n'a qu'un point pour toute la hauteur de roche, d'où des traînées
     * verticales. kwSolLisse la lit lissée le long de la courbe de niveau (seule direction où elle porte encore de l'information), sur 20 m, sans mélanger le haut et le bas
     * de la falaise ; alpha = part de paroi. L'image doit être liée à la position par une transformation affine (u = a·x + b, v = c·z + d), comme les dalles de Papang.
     * kwSolDeplie l'applique à la photo, avant kwSol ; le grain vient ensuite du carreau vu de face (kwCarreauT). */
    'vec4 kwSolLisse(sampler2D m,vec2 uv,vec3 P,float lod){vec3 n=kwSolNormale(P);vec2 ux=dFdx(uv),uy=dFdy(uv);vec3 px=dFdx(P),py=dFdy(P);',
    ' float sx=(ux.x*px.x+uy.x*py.x)/max(px.x*px.x+py.x*py.x,1e-14),sz=(ux.y*px.z+uy.y*py.z)/max(px.z*px.z+py.z*py.z,1e-14);',
    ' float pv=(1.-kwSs(.35,.8,abs(n.y)))*min(uSolParoi,1.);if(pv<.01||length(n.xz)<1e-4)return vec4(0.);vec2 d=normalize(vec2(-n.z,n.x)),du=vec2(d.x*sx,d.y*sz)*(2.5/uSolU);',
    ' vec3 c=vec3(0.);float w=0.;for(int k=-4;k<=4;k++){float g=exp(-float(k*k)/8.);c+=textureLod(m,uv+du*float(k),lod).rgb*g;w+=g;}return vec4(c/w,pv);}',
    'vec3 kwSolDeplie(vec3 photo,sampler2D m,vec2 uv,vec3 P){vec4 L=kwSolLisse(m,uv,P,1.);vec3 o=textureLod(m,uv,1.).rgb;return L.a<.01?photo:mix(photo,photo*clamp(L.rgb/max(o,vec3(.004)),vec3(.25),vec3(4.)),L.a);}',
    'void kwSolLieu(vec3 c,float l,float alt,float sec,float volcan,float pente,float berge,inout float w[16]){float r=c.r,g=c.g,b=c.b,k=1.-(1.-kwSs(.22,.55,pente))*(1.-berge),a=(w[5]+w[6])*k;w[5]*=1.-k;w[6]*=1.-k;w[8]+=a*berge;w[4]+=a*(1.-berge)*.35;w[1]+=a*(1.-berge)*.65;if(uSolLibre<.5){a=w[8]*(1.-berge);w[8]-=a;w[6]+=a;a=w[4]*(1.-berge)*(1.-kwSs(.22,.55,pente));w[4]-=a;w[5]+=a;}a=w[1]*sec*kwSs(0.,.05,r-g)*kwSs(.06,.16,g-b)*(1.-kwSs(400.,600.,alt));w[1]-=a;w[12]+=a;',
    ' a=w[3]*kwSs(600.,1000.,alt);w[3]-=a;w[13]+=a;a=w[5]*volcan;w[5]-=a;w[14]+=a;a=w[4]*volcan*.6;w[4]-=a;w[14]+=a;a=w[2]*(1.-kwSs(.1,.17,r-g))*(1.-kwSs(.42,.55,l));w[2]-=a;w[15]+=a;}',
    /* tous les poids d'un point : photo débouchée s (sRGB), contraste local, place, normale du relief ; sert aussi à l'herbe (KwFX Herbes) */
    'void kwSolTout(vec3 s,float ct,vec3 P,vec3 nn,out float w[16]){if(uSolSeul>-.5){for(int i=0;i<16;i++)w[i]=i==int(uSolSeul+.5)?1.:0.;return;}float alt=P.y*uSolU,be=0.,sec=uSolSec.x==uSolSec.y?0.:1.-kwSs(uSolSec.x,uSolSec.y,P.x);kwSolCote=uSolSec.x==uSolSec.y?1.:1.-kwSs(2.5+2.5*sec,5.+4.*sec,alt);kwSolPoids(s,ct,alt,kwLit(P.xz),uSolFalaise.x>.5?kwSolPente(nn):0.,w);',
    ' if(uSolCarteOn>.5){vec2 q=(P.xz-uSolCarteB.xy)/(uSolCarteB.zw-uSolCarteB.xy);if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){vec4 C=texture(tSolCarte,q);if(C.g>.5)kwSolCarte(C.r,C.b,w);be=min(1.,C.b*1.4);}}',
    ' vec2 v=min(P.xz-uSolVol.xy,uSolVol.zw-P.xz);kwSolLieu(s,.3*s.r+.59*s.g+.11*s.b,alt,sec,uSolVol.x==uSolVol.z?0.:step(0.,min(v.x,v.y)),kwSolPente(nn),be,w);}',
    /* une ombre de la photo aérienne n'est pas une matière : là où elle est bouchée, la couleur est prise autour (à 10 m), remontée à la lumière */
    'vec3 kwSolDebouche(vec3 p0,vec3 p1){float l0=kwLum(p0),l1=kwLum(p1),o=1.-kwSs(.018,.07,l0);vec3 q=p1*max(1.,.075/max(l1,.004));q.b=min(q.b,q.g*.95);return mix(p0,q,o*.85);}',
    /* p0 : photo sur place, p1 : moyenne autour (10 m), d : distance à l'œil */
    'vec3 kwSolC(vec3 p0,vec3 p1,vec3 P,float d,float ct){float dm=d*uSolU;kwSolG=vec3(0.);if(uSolForce<.004)return p0;vec3 nn=kwSolNormale(P);if(nn.y<0.)nn=-nn;',
    ' vec3 ph=kwSolDebouche(p0,p1),s=pow(max(ph,vec3(0.)),vec3(1./2.2));vec3 M=vec3(P.x-uSolO.x,P.y,P.z-uSolO.y)*uSolU;float w[16];kwSolTout(s,ct,P,nn,w);if(uSolSeul<-.5&&uSolQ>.5){float v[16];kwSolTout(pow(max(kwSolDebouche(p1,p1),vec3(0.)),vec3(1./2.2)),ct,P,nn,v);for(int i=0;i<16;i++)w[i]=mix(w[i],v[i],.42);}', /* la matière dominante des 10 m autour entre dans le mélange : plus de taches de camouflage */
    ' int i1=0;float w1=-1.;for(int i=0;i<16;i++)if(w[i]>w1){w1=w[i];i1=i;}int i2=i1==0?1:0;float w2=-1.;for(int i=0;i<16;i++)if(i!=i1&&w[i]>w2){w2=w[i];i2=i;}',
    ' float t=w2/max(w1+w2,1e-4),pres=1.-kwSs(30.,62.,dm),pv=1.-kwSs(.4,.85,abs(nn.y));vec3 g1,g2;vec4 a=kwCarreauT(M,nn,i1,pres,g1);vec3 c=kwSolCouleur(a,i1);kwSolG=g1;float lu=(a.x-uSolK[i1].y)/uSolK[i1].z;',
    /* deux matières se mêlent par les creux : l'herbe garde ses brins, la terre remplit entre eux */
    ' if(t>.08){vec4 b=kwCarreauT(M,nn,i2,pres,g2);float lb=(b.x-uSolK[i2].y)/uSolK[i2].z,h=kwSs(.08,.92,t+(lb-lu)*.13*pres);c=mix(c,kwSolCouleur(b,i2),h);kwSolG=mix(g1,g2,h);lu=mix(lu,lb,h);}',
    /* ce que la photo garde : un peu plus clair ou plus sec qu'autour, et une part de sa teinte ; jamais ses noirs ni ses blancs */
    ' float l0=max(kwLum(ph),.004),l1=max(kwLum(kwSolDebouche(p1,p1)),.004),la=pow(clamp(l0/l1,.55,1.8),.3)*(.86+.28*(.6*kwSolN(M.xz/7.3)+.4*kwSolN(M.xz/29.+5.)));vec3 te=clamp(ph/l0,vec3(.45),vec3(1.7)),tc=c/max(kwLum(c),1e-4);',
    ' float vert=i1<2||i1==3||i1>11&&i1!=14?1.:.45;c=mix(c,kwLum(c)*mix(tc,te,.75),.34*vert)*la;',
    ' vec3 sc=c;float rk=i1==11?1.-t:0.,sp=pv*rk*min(uSolParoi,1.);if(sp>.01){float y=P.y*uSolU+2.2*kwN1((P.x+P.z)*uSolU/37.)+1.1*kwN1((P.x-P.z)*uSolU/11.),',
    '  b=.5*kwN1(y/5.2)+.3*kwN1(y/1.9+7.)+.2*kwN1(y/13.+3.),r=kwSs(.72,.95,kwN1(y/5.7+11.));sc*=mix(vec3(1.),(.68+.64*b)*mix(vec3(1.),vec3(1.1,.94,.84),r),.85*sp);}',
    /* pluie : la matière fonce, l'eau reste dans les creux des sols plats et renvoie le ciel */
    ' if(uSolEau>.01){float dur=i1==5||i1==6?1.:.55,fl=uSolEau*(1.-kwSs(.02,.09,1.-nn.y))*kwSs(.1,.55,dur*(kwSolN(M.xz/2.6+3.)*.7+kwSolN(M.xz/.9)*.3)-.12*lu-.28);sc*=mix(1.,.56,uSolEau);vec3 V=normalize(cameraPosition-P);float fr=.04+.96*pow(1.-max(V.y,0.),5.);sc=mix(sc,mix(sc*.6,vec3(.40,.47,.55),fr),fl);kwSolG*=1.-fl;}',
    /* de très loin, la photo reprend la main, débouchée : elle seule sait où sont les champs et les bois ; ses clartés extrêmes sont ramenées */
    ' kwSolG*=(1.-kwSs(35.,140.,dm))*uSolForce;float lp=kwLum(ph);vec3 loin=ph*mix(1.,clamp(.14/max(lp,.004),.6,1.5),.3);loin=mix(loin,sc*clamp(lp/max(kwLum(sc),.004),.8,1.25),.45);',
    ' return mix(p0,mix(sc,loin,kwSs(uSolPres,uSolLoin,dm)),uSolForce);}',
    'vec3 kwSol(vec3 photo,vec3 P,float d,float ct){return kwSolC(photo,photo,P,d,ct);}',
    /* la photo est lue un peu à côté (30 cm à 1 m, au hasard) : la limite entre deux matières devient irrégulière au lieu de suivre les carrés de la photo */
    'vec3 kwSolM(sampler2D m,vec2 uv,float largeur,vec3 P,float d){float n=float(textureSize(m,0).x),px=largeur/n,dm=d*uSolU;vec2 q=(P.xz-uSolO)*uSolU,e=(vec2(kwSolN(q*1.7),kwSolN(q*1.7+31.))+.5*vec2(kwSolN(q*5.1+7.),kwSolN(q*5.1+57.))-.75)*1.1/largeur*(1.-kwSs(60.,200.,dm));',
    ' float b=log2(max(1.,1.2/px)),l=max(b,log2(max(1.,dm*.0016/px)));vec3 a=textureLod(m,uv+e,l).rgb,p1=textureLod(m,uv,max(l,log2(10./px))).rgb;float ct=length(pow(textureLod(m,uv,1.).rgb,vec3(.4545))-pow(textureLod(m,uv,3.).rgb,vec3(.4545)));',
    ' vec2 bo=min(uv,1.-uv)*largeur;p1=mix(a,p1,kwSs(0.,16.,min(bo.x,bo.y)));a=kwSolDeplie(a,m,uv,P);return kwSolC(a,p1,P,d,ct);}' /* au bord d'une photo, la moyenne autour ne voit pas la photo voisine : on s'en passe, sinon la limite se voit */,
    'vec3 kwSolBosse(vec3 n){if(dot(kwSolG,kwSolG)<1e-6)return n;vec3 g=(viewMatrix*vec4(kwSolG,0.)).xyz;return normalize(n+g-n*dot(g,n));}'
  ].join('\n') + '\n';

  function charger(o) {
    o = o || {};
    if (!voulu()) return Promise.resolve(null);
    var T = o.THREE, base = o.base || 'textures/', unite = o.unite || 1;
    if (!T || !T.DataArrayTexture) return Promise.resolve(null);
    var petit = Math.min(global.innerWidth || 1e4, global.innerHeight || 1e4) < 600, voulue = o.taille || (petit ? 256 : 512), x, cv;
    /* un sol après l'autre, dans un petit canevas : jamais toutes les images décodées en même temps */
    function plan(t, i, D) {
      return new Promise(function (ok, ko) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ko(new Error('sols-' + t + '-' + i)); }; im.src = base + 'sols-' + t + '-' + i + '.webp'; }).then(function (im) {
        for (var k = 0; k < 4; k++) for (var q = 0; q < 4; q++) { x.drawImage(im, q * t, k * t, t, t, 0, 0, t, t); var d = x.getImageData(0, 0, t, t).data, s = (i * 4 + k) * t * t * 4 + q; for (var j = 0, n = t * t; j < n; j++) D[s + j * 4] = d[j * 4]; }
      });
    }
    return fetch(base + 'sols.json').then(function (r) { if (!r.ok) throw new Error('sols.json ' + r.status); return r.json(); }).then(function (info) {
      /* la taille voulue d'abord ; si elle n'est pas livrée avec cette page, une autre prend sa place */
      var suite = [voulue].concat(info.tailles).filter(function (v, i, L) { return info.tailles.indexOf(v) >= 0 && L.indexOf(v) === i; });
      return (function essai(n) {
        var t = suite[n], D = new Uint8Array(t * t * 4 * N); cv = document.createElement('canvas'); cv.width = cv.height = t; x = cv.getContext('2d', { willReadFrequently: true });
        return plan(t, 0, D).then(function () { return plan(t, 1, D); }).then(function () { return plan(t, 2, D); }).then(function () { return plan(t, 3, D); }).then(function () { cv.width = cv.height = 1; return [info, D, t]; }, function (e) { if (n + 1 < suite.length) return essai(n + 1); throw e; });
      })(0);
    }).then(function (r) {
      var info = r[0], D = r[1], t = r[2], n = info.sols.length;
      var A = new T.DataArrayTexture(D, t, t, n);
      A.format = T.RGBAFormat; A.wrapS = A.wrapT = T.RepeatWrapping; A.magFilter = T.LinearFilter; A.minFilter = T.LinearMipmapLinearFilter;
      A.generateMipmaps = true; A.anisotropy = o.anisotropie || 4; A.colorSpace = T.NoColorSpace; A.needsUpdate = true; A.garde = true; /* quatre nombres sans rapport entre eux : la compression ASTC de Papang les mélangerait */
      var V3 = function (a) { return new T.Vector3(a[0], a[1], a[2]); };
      var U = {
        tSol: { value: A }, uSolT: { value: info.sols.map(function (s) { return V3(s.teinte); }) }, uSolA: { value: info.sols.map(function (s) { return V3(s.axe); }) }, uSolK: { value: info.sols.map(function (s) { return V3(s.clair); }) },
        uSolM: { value: info.sols.map(function (s) { return new T.Vector4(s.metres, s.clarte, s.pente, s.relief); }) }, uSolQ: { value: o.qualite === 0 ? 0 : 1 }, uSolEau: { value: 0 }, uSolSeul: { value: -1 }, uSolLibre: { value: o.libre ? 1 : 0 }, uSolSec: { value: new T.Vector2() }, uSolVol: { value: new T.Vector4() },
        uSolForce: { value: o.force == null ? 1 : o.force }, uSolU: { value: unite },
        uSolPres: { value: o.pres == null ? 250 : o.pres }, uSolLoin: { value: o.loin == null ? 900 : o.loin },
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
        /* 2.0 : pluie 0..1 ; côte sous le vent (l'herbe jaune y est de la savane) : entière à l'ouest de x0, plus rien à l'est de x1 ; coulées récentes : rectangle */
        mouiller: function (v) { U.uSolEau.value = Math.max(0, Math.min(1, v || 0)); }, ouest: function (x0, x1) { U.uSolSec.value.set(x0, x1); }, volcan: function (x0, z0, x1, z1) { U.uSolVol.value.set(x0, z0, x1, z1); }, qualite: function (q) { U.uSolQ.value = q ? 1 : 0; },
        seul: function (id) { U.uSolSeul.value = id == null ? -1 : info.sols.findIndex(function (s) { return s.id === id; }); }, /* une seule matière partout, pour un atelier */
        memoire: function () { return Math.round(t * t * 4 * n * 4 / 3); }, taille: t,
        /* un carreau seul, en couleurs, en canevas (taille en points, 256 par défaut), pour un outil qui a ses propres textures */
        carreau: function (id, taille) {
          var k = info.sols.findIndex(function (s) { return s.id === id; }); if (k < 0 || !D) return null; var s = info.sols[k], n2 = taille || 256, c = document.createElement('canvas'); c.width = c.height = t; var g = c.getContext('2d'), I = g.createImageData(t, t), o = k * t * t * 4;
          for (var j = 0; j < t * t; j++) { var l = D[o + j * 4] / 255, q = D[o + j * 4 + 1] / 127.5 - 1; l *= l * s.clarte; for (var e = 0; e < 3; e++) I.data[j * 4 + e] = 255 * Math.pow(Math.min(1, Math.max(0, l * (s.teinte[e] + s.axe[e] * q))), 1 / 2.2); I.data[j * 4 + 3] = 255; }
          g.putImageData(I, 0, 0); if (n2 === t) return c; var c2 = document.createElement('canvas'); c2.width = c2.height = n2; var g2 = c2.getContext('2d'); g2.imageSmoothingQuality = 'high'; g2.drawImage(c, 0, 0, n2, n2); return c2; },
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
    sujet: 'sols : seize matières de La Réunion modelées dans Blender, à la place de la photo aérienne', version: VERSION, date: '2026-12-31', moduleNom: 'kwelafe-fx-sols.js',
    resume: 'La photo aérienne ne dit plus que la nature du sol et ses petites différences ; couleur, grain et relief viennent de seize matières modelées en volume : herbe tondue, friche, terre rouge, litière, gratons, enrobé, béton, sable de corail, galets de rivière, sable noir, galets de plage, rocher, savane, sous-bois moussu, lave cordée, terre de canne. Une lecture d\'image par matière donne la couleur et le relief.',
    quand: ['un sol habillé par une photo aérienne vu à pied, en voiture ou en vol bas', 'abords d\'une route relevée', 'campagne autour d\'une ville', 'un sol sous la pluie (S.mouiller)'],
    regles: [
      'Sur une paroi, le carreau de n\'importe quel sol est projeté sur le côté (1.5) : la photo aérienne s\'y étire, sa clarté y est adoucie ; ne jamais projeter du dessus sur une pente de plus de 30°.',
      'Sans carte, la nature du sol est déduite de la couleur de la photo aérienne (niveau C) : le dire à l\'écran, ne jamais la présenter comme un relevé.',
      'Avec S.carte (1.2), la végétation vient de l\'infrarouge de la BD ORTHO IRC et les lits de ravine de la BD Topage (niveau B) : ce qui pousse n\'est plus pris pour du béton, le lit est en galets ; l\'espèce d\'herbe et la taille des galets restent devinées.',
      'Les carreaux sont modelés dans Blender (outils/kwfx-sols/matieres.py) en regardant de vraies photos, aucune n\'y entre ; grandes taches aplaties ; tous ont une taille qui divise 96 m, pour recaler l\'origine sans saut (S.maj(camera) à chaque image).',
      'Ne jamais redonner au sol la clarté de la photo aérienne : ses ombres et ses blancs brûlés font des taches floues. Seul l\'écart avec les 10 m autour passe, borné.',
      'Un point = clarté, teinte sur l\'axe de la matière, deux pentes : ne pas compresser cette image en ASTC par droite de couleur (drapeau garde).',
      'Deux sols au plus par point et deux décalages par sol : quatre lectures de matière au plus, une ou deux au-delà de 60 m.',
      'Une scène en kilomètres passe unite: 1000 ; les distances pres et loin restent en mètres.',
      'Ne pas l\'empiler avec un autre grain posé par règle sur le même sol (un motif posé partout se voit comme une grille).',
      'Sable noir et galets de plage seulement là où l\'IGN relève une zone d\'estran (S.littoral, outils/voirie-blender/littoral.py) : jamais devinés d\'après la couleur, une route du front de mer est aussi sombre qu\'une plage de sable noir.',
      'Le masque du bord de mer se fabrique dans le repère de la scène du jeu (Papang : kilomètres de cadre.py ; labo : mètres autour du centre de la photo).',
      'Rocher (1.4) : zone d\'estran « Rocher » de l\'IGN, ou pente du relief au-delà de 48° (entier à 63°) ; jamais d\'après la couleur. Le vert de la photo et l\'infrarouge de la carte relevée l\'enlèvent : un rempart boisé reste boisé.',
      'La pente se lit dans le shader (dérivées de la position monde) : elle suit les triangles du relief, un relief grossier adoucit les falaises. Scène sans vrai relief : S.falaise(false).',
      'Sur une paroi (1.6), toute image vue du dessus (photo aérienne, normale et ciel visible du relief fin) se lit lissée le long de la courbe de niveau (kwSolLisse, kwSolDeplie), jamais floue dans tous les sens : un flou rond mélange le haut et le bas de la falaise ; le rocher y reçoit des bancs de coulées empilées (niveau C). ?paroi=0 rend l\'avant.',
      'Sur une paroi, le rocher est projeté sur le côté (vu de face), pas du dessus : la photo aérienne s\'y étire en traînées, le grain du rocher non. Deux lectures de plus, seulement pour le rocher incliné.',
      'L\'ordre des poids ne change pas : neuf poids de base, puis le bord de mer (sable noir, galets de plage, rocher), puis la carte relevée, puis le lieu (savane, mousse, lave, terre de canne), puis la normalisation sur 16 ; même ordre dans classer et dans le shader.'
    ]
  };
  var API = { version: VERSION, noms: NOMS.slice(), periode: PERIODE, falaise: FALAISE.slice(), voulu: voulu, classer: classer, charger: charger, glsl: GLSL,
    regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR, etat: function () { return { version: VERSION, voulu: voulu() }; } };
  global.KwFX_SOLS = API;
  if (global.KwFX) global.KwFX.sols = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
