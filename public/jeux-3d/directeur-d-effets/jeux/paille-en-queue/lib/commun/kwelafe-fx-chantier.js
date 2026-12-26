/*!
 * KwFX Chantier v1.1 : un bâtiment se construit tout seul, des milliers d'éléments tombent du ciel (26 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Demande de KWélafé : « comme si chaque pierre et élément tombait du ciel ». Le bâtiment est fabriqué dans Blender, pièce par pièce
 * (outils/gare-blender/gare.py) : chaque sommet porte le numéro de sa pièce, et une table donne à chaque pièce son centre et son tour d'arrivée.
 * Toute la chute est calculée par la carte graphique : une seule maille, un seul appel de dessin, rien à refaire image par image.
 *
 *   var B = KwFX_CHANTIER.creer({ THREE, scene, maille, table, duree: 9.5, chute: 1.0, hauteur: 26, sens: 'tombe' })
 *        // maille, table : les deux nœuds du GLB ; sens 'tombe' (arrive du ciel) ou 's-envole' (repart au ciel)
 *   B.aller(t)        // t en secondes, de 0 à B.fin ; revenir en arrière fait remonter les pierres
 *   B.posees(t)       // nombre de pièces déjà en place ; B.pieces : le total
 *   B.repere(M, scene, e)   // 1.1 : le chantier passe dans une autre carte (M : THREE.Matrix4 des mètres du modèle vers la scène, e : longueur d'un mètre, .001 pour une carte en km) ; B.repere(null, scene) revient aux mètres
 *   B.poussiere       // les petits nuages de poussière (THREE.Points) ; B.liberer()
 *
 * Honnêteté : c'est une mise en scène, pas un calcul de chocs. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ou iPad.
 */
(function (global) {
  'use strict';
  if (global.KwFX_CHANTIER) return;
  var COMMUN = 'attribute vec4 _teinte;attribute float _piece;uniform sampler2D kTa;uniform vec4 kP;uniform vec2 kL;uniform mat4 kM;varying vec3 kLoc;varying vec3 kNor;varying vec4 kTe;varying float kCh;\n' +
    'vec3 kTourne(vec3 v,vec3 a,float r){float c=cos(r),s=sin(r);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}\n';
  var CALCUL = [
    'vec3 kRep=(modelMatrix*vec4(position,1.)).xyz;',
    '{int i=int(_piece+.5)*2,w=int(kL.x);vec4 A=texelFetch(kTa,ivec2(i%w,i/w),0),B=texelFetch(kTa,ivec2((i+1)%w,(i+1)/w),0);',
    'float g=fract(A.w*91.7+B.w*7.3),d=kP.z*(.82+.36*B.w),p=clamp((kP.x-A.w*kP.y)/d,0.,1.);kCh=p;',
    'vec3 c=A.xyz,q=kRep-c;float an=B.w*6.2832*13.,h=kP.w*(.72+.56*g);',
    'if(kL.y>.5){float m=p*p;float t=smoothstep(1.,.80,p);vec3 ax=normalize(vec3(cos(an),.35,sin(an)));q=kTourne(q,ax,m*(1.5+3.*B.w))*t;c+=vec3(cos(an)*m*3.2,h*m,sin(an)*m*3.2);}',
    /* le mortier ne tombe pas : il monte derrière les pierres */
    'else if(B.x>.5){q.y*=smoothstep(0.,1.,p);q*=step(.001,p);}',
    'else{float r=1.-p,m=1.-p*p;float t=smoothstep(0.,.10,p);vec3 ax=normalize(vec3(cos(an),.35,sin(an)));float f=min(1.,p/.90);m=1.-f*f;',
    /* un tout petit rebond au moment où la pierre se pose */
    'float re=p>.90?sin((p-.90)*31.416)*.05*min(1.,B.z*2.):0.;q=kTourne(q,ax,m*(2.+5.*B.w))*t;c+=vec3(cos(an)*m*2.4,h*m+re,sin(an)*m*2.4);}',
    'kRep=c+q;}'].join('\n');
  var BRUIT = 'float kH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float kB(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(kH(i),kH(i+vec3(1,0,0)),f.x),mix(kH(i+vec3(0,1,0)),kH(i+vec3(1,1,0)),f.x),f.y),mix(mix(kH(i+vec3(0,0,1)),kH(i+vec3(1,0,1)),f.x),mix(kH(i+vec3(0,1,1)),kH(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';

  function creer(o) {
    var T = o.THREE, src = o.maille, tb = o.table, n = tb.geometry.attributes.position.count, w = 512, h = Math.ceil(n * 2 / w), D = new Float32Array(w * h * 4), P = tb.geometry.attributes.position, S = tb.geometry.attributes._suite, i, Ts = new Float32Array(n), jet = [];
    for (i = 0; i < n; i++) { D.set([P.getX(i), P.getY(i), P.getZ(i), S.getX(i), S.getY(i), S.getZ(i), S.getW(i), (i * 1.6180339887) % 1], i * 8); Ts[i] = S.getX(i); }
    var ta = new T.DataTexture(D, w, h, T.RGBAFormat, T.FloatType); ta.needsUpdate = true; jet.push(ta);
    var duree = o.duree || 9.5, chute = o.chute || 1, envol = o.sens === 's-envole', U = { kTa: { value: ta }, kP: { value: new T.Vector4(0, duree, chute, o.hauteur || 26) }, kL: { value: new T.Vector2(w, envol ? 1 : 0) }, kM: { value: new T.Matrix4() }, kE: { value: 1 }, kPat: { value: o.patine || 0 } };
    function injecter(s, vu) {
      s.uniforms.kTa = U.kTa; s.uniforms.kP = U.kP; s.uniforms.kL = U.kL; s.uniforms.kM = U.kM;
      s.vertexShader = COMMUN + s.vertexShader.replace('#include <begin_vertex>', CALCUL + '\nvec3 transformed=(kM*vec4(kRep,1.)).xyz;kTe=_teinte;kLoc=(modelMatrix*vec4(position,1.)).xyz;' + (vu ? '' : 'kNor=vec3(0.);')).replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n{mat3 kV=mat3(viewMatrix);transformedNormal=normalize(kV*(mat3(kM)*(transpose(kV)*transformedNormal)));}').replace('#include <project_vertex>', 'vec4 mvPosition=viewMatrix*vec4(transformed,1.);gl_Position=projectionMatrix*mvPosition;').replace('#include <worldpos_vertex>', 'vec4 worldPosition=vec4(transformed,1.);');
    }
    var m = new T.MeshStandardMaterial({ roughness: .9, metalness: 0, side: T.DoubleSide });
    m.onBeforeCompile = function (s) {
      injecter(s, true); s.uniforms.kPat = U.kPat;
      s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nkNor=normal;');
      s.fragmentShader = 'varying vec3 kLoc;varying vec3 kNor;varying vec4 kTe;varying float kCh;uniform float kPat;float kRu,kMe;vec3 kBo;\n' + BRUIT + s.fragmentShader
        .replace('#include <color_fragment>', [
          'float k=floor(kTe.a+.5);vec3 co=kTe.rgb/255.;co*=co;kRu=.92;kMe=0.;kBo=vec3(0.);float lo=length(fwidth(kLoc)),pr=1.-smoothstep(.01,.10,lo),b1=kB(kLoc*2.7),b2=kB(kLoc*23.),b3=kB(kLoc*61.);',
          /* basalte : grain, petites bulles, usure claire */
          'if(k<.5){co*=.74+.34*b1+.34*(b2-.5)*pr;co=mix(co,co*.42,smoothstep(.66,.80,b3)*pr*.8);co=mix(co,vec3(.36,.35,.32),smoothstep(.62,.9,b1*.6+b2*.4)*.35);kRu=.86+.12*b2;kBo=vec3(1.)*.55;}',
          /* chaux et enduit : coulures au pied et sous les bandeaux */
          'else if(k<1.5){float cl=kB(vec3(kLoc.x*5.,kLoc.y*.6,kLoc.z*5.));co*=.90+.13*b1+.07*(b2-.5);co=mix(co,co*vec3(.62,.58,.50),smoothstep(.55,.92,cl)*(.35+.5*kPat));co=mix(co,co*vec3(.50,.46,.40),smoothstep(.75,.0,kLoc.y)*(.25+.35*kPat));kRu=.95;kBo=vec3(1.)*.12;}',
          'else if(k<2.5){co*=.75+.5*b2;}',
          'else if(k<3.5){float g=kB(kLoc*vec3(31.,2.2,31.));co*=.80+.38*g;kRu=.80;kBo=vec3(1.)*.10;}',
          /* bardeaux : fil du bois, gris, un peu de mousse au nord */
          'else if(k<4.5){float g=kB(kLoc*vec3(47.,7.,9.));co*=.72+.5*g*pr+.28*(1.-pr);co=mix(co,vec3(.105,.125,.060),smoothstep(.56,.86,b1)*.42);kRu=.93;kBo=vec3(1.)*.16;}',
          'else if(k<5.5){kRu=.52;kMe=.35;co*=.85+.3*b1;}',
          'else if(k<6.5){kRu=.50+.2*b1;kMe=.30;co=mix(co,vec3(.24,.105,.05),smoothstep(.60,.86,b1*.65+b2*.35)*(.12+.75*kPat));}',
          'else if(k<7.5){kRu=.07;co=vec3(.012,.018,.022);}',
          'else{co*=.95;kRu=.7;}',
          'diffuseColor.rgb=co;'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kRu;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=kMe;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(kBo.x>0.&&pr>.02&&kCh>.98){vec3 q=kLoc*19.;float e=.35,a=kB(q);vec3 gr=vec3(kB(q+vec3(e,0,0))-a,kB(q+vec3(0,e,0))-a,kB(q+vec3(0,0,e))-a);gr-=kNor*dot(gr,kNor);normal=normalize(normal-(viewMatrix*vec4(gr,0.)).xyz*kBo.x*pr);}');
    };
    var prof = new T.MeshDepthMaterial({ side: T.DoubleSide }); prof.onBeforeCompile = function (s) { injecter(s, false); }; jet.push(m, prof);
    var ma = new T.Mesh(src.geometry, m); src.updateWorldMatrix(true, false); ma.matrixAutoUpdate = false; ma.matrix.copy(src.matrixWorld); ma.frustumCulled = false; ma.castShadow = ma.receiveShadow = true; ma.customDepthMaterial = prof; ma.name = 'chantier'; o.scene.add(ma);

    /* la poussière : un petit nuage là où une pierre se pose (une pièce sur « un ») */
    var pas = o.poussiere || 9, V = [], Q = []; if (!envol) for (i = 0; i < n; i += pas) if (S.getY(i) < .5 && S.getZ(i) < 4.5) { V.push(P.getX(i), P.getY(i), P.getZ(i)); Q.push(S.getX(i), (i * 1.6180339887) % 1); }
    var gp = new T.BufferGeometry(); gp.setAttribute('position', new T.Float32BufferAttribute(V.length ? V : [0, -99, 0], 3)); gp.setAttribute('aQ', new T.Float32BufferAttribute(Q.length ? Q : [9, 0], 2));
    var mp = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { kP: U.kP, kM: U.kM, kE: U.kE, h: { value: 700 }, c: { value: new T.Color(.62, .56, .47) } },
      vertexShader: 'attribute vec2 aQ;uniform vec4 kP;uniform mat4 kM;uniform float h,kE;varying float a;varying float s;void main(){float t=kP.x-aQ.x*kP.y-kP.z*(.82+.36*aQ.y)*.90;a=t<0.||t>1.5?0.:(1.-t/1.5)*smoothstep(0.,.08,t)*.34;s=aQ.y;float an=aQ.y*81.6;vec3 p=position+vec3(cos(an),.25,sin(an))*(.25+t*.55);vec4 c=viewMatrix*kM*vec4(p,1.);gl_Position=projectionMatrix*c;gl_PointSize=a<=0.?0.:clamp((.45+t*1.25)*h*projectionMatrix[1][1]/max(1.,-c.z/kE)*.5,0.,260.);if(a<=0.)gl_Position=vec4(2.,2.,2.,1.);}',
      fragmentShader: 'varying float a;varying float s;uniform vec3 c;float n(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float b(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(n(i),n(i+vec2(1,0)),f.x),mix(n(i+vec2(0,1)),n(i+vec2(1,1)),f.x),f.y);}void main(){vec2 u=gl_PointCoord*2.-1.;float r=length(u),w=b(u*2.2+s*50.)*.6+b(u*5.+s*20.)*.4;gl_FragColor=vec4(c,a*smoothstep(1.,.15,r+.5*(w-.4)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    var pt = new T.Points(gp, mp); pt.frustumCulled = false; pt.renderOrder = 5; pt.visible = !envol; o.scene.add(pt); jet.push(gp, mp);
    var tri = Float32Array.from(Ts).sort(), fin = duree + chute * 1.2;
    return { maille: ma, poussiere: pt, pieces: n, fin: fin, uniformes: U,
      aller: function (t) { U.kP.value.x = t; ma.visible = envol ? t < fin : t > 0; pt.visible = !envol && t > 0 && t < fin + 1.6; return this; },
      posees: function (t) { var a = 0, b = n; while (a < b) { var c = (a + b) >> 1; if (tri[c] * duree + chute * .95 <= t) a = c + 1; else b = c; } return a; },
      repere: function (M, sc, e) { if (M) U.kM.value.copy(M); else U.kM.value.identity(); U.kE.value = M ? e || 1 : 1; if (sc) { sc.add(ma); sc.add(pt); } return this; },
      taille: function (px) { mp.uniforms.h.value = px; },
      liberer: function () { ma.removeFromParent(); pt.removeFromParent(); jet.forEach(function (x) { x.dispose(); }); } };
  }
  global.KwFX_CHANTIER = { version: '1.1', creer: creer };
  var SAVOIR = {
    sujet: 'bâtiment qui se construit pièce par pièce', version: '1.1', date: '2026-12-26', moduleNom: 'kwelafe-fx-chantier.js',
    resume: 'KwFX Chantier fait tomber du ciel les milliers de pièces d\'un bâtiment, ou les fait repartir, dans une seule maille calculée par la carte graphique. KwFX_CHANTIER.creer({ THREE, scene, maille, table }) puis aller(secondes) ; repere(matrice, scene, echelle) pose le chantier dans une carte en kilomètres.',
    regles: ['Ce qui tombe se pose de bas en haut, le toit en dernier.', 'Dire ce qui est relevé et ce qui est estimé dans le bâtiment reconstruit.', 'Ne pas dire en ruine un bâtiment qui existe encore.'] };
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, global.KwFX_CHANTIER); } catch (e) { /* iakwfx absent */ } }
  if (typeof module !== 'undefined' && module.exports) module.exports = global.KwFX_CHANTIER;
})(typeof window !== 'undefined' ? window : globalThis);
