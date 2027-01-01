/*!
 * KwFX Spectacle v1.0 : ce qui fait passer une scène juste à une image de film (1er janvier 2027), d'après trois vidéos envoyées par KWélafé.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Cinq effets, qui marchent aussi sur tablette et téléphone (aucun post-traitement) :
 *   1. KwFX_SPECTACLE.GLSL_MIROIR : sur la route mouillée, la nuit, les lampadaires s'étirent en longs reflets (à coller dans un shader de sol).
 *   1 bis. KwFX_SPECTACLE.miroirEau(materiau, ...) : rivières, ravines et bassins renvoient le ciel, le soleil et les lampes (l'écume non).
 *   2. KwFX_SPECTACLE.faisceaux(...) : le cône de lumière sous chaque lampadaire, plus visible quand il pleut.
 *   3. KwFX_SPECTACLE.orage(...) : un plafond de nuages sombres calculé, des éclairs, et le moment où le tonnerre doit se faire entendre.
 *   4. KwFX_SPECTACLE.cascade(...) : les gouttes qui tombent et la vapeur au pied d'une chute d'eau ; à contre-jour, la lumière les traverse.
 * La bibliothèque three.js est donnée par l'appelant. « unite » : combien d'unités de la scène font un mètre (0,001 pour une carte en kilomètres).
 * Aucun son, aucun fichier, aucun moteur modifié. Les éclairs sont doux et espacés (jamais plus de deux lueurs en une demi-seconde).
 */
(function (global) {
  'use strict';
  var borne = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var PHI = 0.6180339887498949;
  var suite = function (i) { return (i * PHI) % 1; };
  /* un tirage sans hasard mais sans motif : la suite d'or en trois axes dessinait des rangées dans la chute */
  var alea = function (n) { var x = Math.sin(n * 91.345 + 47.853) * 43758.5453; return x - Math.floor(x); };
  var grisDe = function (c) { return 0.3 * c.r + 0.55 * c.g + 0.15 * c.b; };
  var BRUIT = 'float kwsH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}' +
    'float kwsN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kwsH(i),kwsH(i+vec2(1.,0.)),f.x),mix(kwsH(i+vec2(0.,1.)),kwsH(i+1.),f.x),f.y);}';

  /* ---------- 1. reflets des lampes sur le sol mouillé. uLM : têtes de lampe (xyz en unités de scène, w = force) ----------
     Un sol mouillé est un miroir fripé : le reflet d'une lampe reste étroit en largeur et s'allonge vers l'œil. */
  var NB = 24;
  var GLSL_MIROIR = 'uniform vec4 uLM[' + NB + '];\n' + BRUIT + '\n' +
    'vec3 kwsMiroir(vec3 P,vec3 O,float mou){if(mou<.02)return vec3(0.);vec3 V=normalize(O-P);vec2 q=P.xz*1000.;' +
    'float rid=kwsN(q*vec2(2.3,2.1))-.5,gr=kwsN(q*11.)-.5;vec3 R=vec3(-V.x+rid*.018+gr*.012,V.y,-V.z+gr*.018-rid*.012);' +
    'vec2 rh=normalize(R.xz+1e-6);float ry=normalize(R).y,s=0.;' +
    'for(int i=0;i<' + NB + ';i++){if(uLM[i].w<.001)continue;vec3 L=normalize(uLM[i].xyz-P);vec2 lh=normalize(L.xz+1e-6);' +
    'float dh=1.-dot(rh,lh),dv=ry-L.y;s+=uLM[i].w*exp(-dh*2600.-dv*dv*(dv>0.?14.:42.));}' +
    'float fr=.12+.88*pow(1.-clamp(V.y,0.,1.),3.);return vec3(1.,.70,.34)*min(s,2.2)*fr*smoothstep(.02,.5,mou)*(.75+.5*kwsN(q*.7))*1.1;}\n';
  function uniformeMiroir(T) { var a = []; for (var i = 0; i < NB; i++) a.push(new T.Vector4(0, -9, 0, 0)); return { value: a }; }
  /* lampes : [[x,y,z],...] déjà triées de la plus proche à la plus loin de l'œil */
  function poserMiroir(uni, lampes, ex, ez, force, portee) {
    uni.value.forEach(function (v, i) {
      var p = lampes[i];
      if (!p || force <= 0) { v.set(0, -9, 0, 0); return; }
      var d = Math.hypot(p[0] - ex, p[2] - ez);
      v.set(p[0], p[1], p[2], force * (1 - borne((d - portee * 0.65) / (portee * 0.35), 0, 1)));
    });
  }

  /* ---------- 1 bis. l'eau fait miroir : le ciel (Fresnel), l'éclat du soleil et, la nuit, les lampes. P, O, n et les lampes dans le même repère ---------- */
  var GLSL_EAU = 'uniform vec4 uLM[' + NB + '];\n' +
    'vec3 kwsLampesEau(vec3 P,vec3 O,vec3 n){vec3 V=normalize(O-P),R=reflect(-V,normalize(vec3(n.x*.4,n.y,n.z*.4)));vec2 rh=normalize(R.xz+1e-6);float ry=normalize(R).y,s=0.;' +
    'for(int i=0;i<' + NB + ';i++){if(uLM[i].w<.001)continue;vec3 L=normalize(uLM[i].xyz-P);float dh=1.-dot(rh,normalize(L.xz+1e-6)),dv=ry-L.y;s+=uLM[i].w*exp(-dh*1500.-dv*dv*45.);}' +
    'return vec3(1.,.70,.34)*min(s,2.2)*(.14+.86*pow(1.-clamp(V.y,0.,1.),3.))*1.4;}\n';
  /* rend miroir une eau douce faite avec un matériau three.js (Lambert ou Phong). K : les uniformes du ciel (kHor, kZen, kLum, kSol) ; lampes : uniforme de uniformeMiroir */
  function miroirEau(mat, o) {
    var avant = mat.onBeforeCompile, cle = mat.customProgramCacheKey, K = o.K, uT = o.uT || { value: 0 };
    mat.onBeforeCompile = function (s, r) {
      if (avant) avant.call(mat, s, r);
      s.uniforms.uLM = o.lampes; s.uniforms.kwsHor = K.kHor; s.uniforms.kwsZen = K.kZen; s.uniforms.kwsLum = K.kLum; s.uniforms.kwsSol = K.kSol; s.uniforms.kwsT = uT; s.uniforms.kwsCv = o.couvert || (mat.userData.kwsCv = mat.userData.kwsCv || { value: 0 });
      s.vertexShader = 'varying vec3 vKws;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvKws=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = 'uniform vec3 kwsHor,kwsZen,kwsLum,kwsSol;uniform float kwsT,kwsCv;varying vec3 vKws;\n' + BRUIT + '\n' + GLSL_EAU + s.fragmentShader.replace('#include <opaque_fragment>',
        '{vec3 V=normalize(cameraPosition-vKws);vec2 q=mod(vKws.xz*1000.,2048.);float pres=1.-smoothstep(.03,.4,distance(cameraPosition,vKws));' +
        'vec2 o1=q*1.6+vec2(kwsT*.35,kwsT*.2),o2=q*.55-vec2(kwsT*.17,-kwsT*.12);float a=.035+.09*pres;' +
        'vec3 N=normalize(vec3((kwsN(o1)-kwsN(o1+vec2(.35,0.))+kwsN(o2)-kwsN(o2+vec2(.5,0.)))*a,1.,(kwsN(o1)-kwsN(o1+vec2(0.,.35))+kwsN(o2)-kwsN(o2+vec2(0.,.5)))*a));' +
        'float F=.1+.9*pow(1.-max(0.,dot(N,V)),3.);vec3 R=reflect(-V,N);vec3 ciel=mix(kwsHor,kwsZen,pow(clamp(R.y,0.,1.),.45));ciel=mix(ciel,mix(vec3(.20,.23,.27),vec3(.085,.10,.135),clamp(R.y*2.,0.,1.))*dot(kwsLum,vec3(.3,.55,.15)),kwsCv);' +  /* sous l\'orage, l\'eau renvoie le plafond sombre */
        'float calme=1.-clamp(dot(diffuseColor.rgb,vec3(.33))*1.6-.5,0.,1.);' +  /* l'écume blanche ne fait pas miroir */
        'outgoingLight=mix(outgoingLight,ciel,F*.85*calme)+kwsLum*pow(max(0.,dot(R,normalize(kwsSol))),420.)*.9*calme*(1.-kwsCv)+kwsLampesEau(vKws,cameraPosition,N)*calme;' +
        'diffuseColor.a=max(diffuseColor.a,F*calme*.9*step(.05,diffuseColor.a));}\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = function () { return (cle ? cle.call(mat) : '') + '|kws-eau|' + (o.nom || ''); };
    return mat;
  }

  /* ---------- 2. faisceaux des lampadaires ---------- */
  function faisceaux(o) {
    var T = o.THREE, u = o.unite || 1, N = o.nombre || 16, H = 4.0 * u, R = 2.3 * u;
    var g = new T.ConeGeometry(R, H, 20, 1, true); g.translate(0, -H / 2, 0);
    var U = { uF: { value: 0 }, uT: { value: 0 }, uPluie: { value: 0 }, uU: { value: 1 / u }, uH: { value: H } };
    var M = new T.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'uniform float uH;varying float vH,vB;varying vec3 vL,vNv,vVv;void main(){vH=-position.y/uH;vec4 w=instanceMatrix*vec4(position,1.);vL=position;vB=instanceMatrix[3].x*37.+instanceMatrix[3].z*71.;vec4 mv=modelViewMatrix*w;vNv=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vVv=-mv.xyz;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform float uF,uT,uPluie,uU;varying float vH,vB;varying vec3 vL,vNv,vVv;\n' + BRUIT +
        'void main(){float bord=pow(abs(dot(normalize(vNv),normalize(vVv))),2.2),haut=pow(1.-vH,1.5)*smoothstep(0.,.06,vH)*(1.-smoothstep(.55,.92,vH))*smoothstep(4.,14.,length(vVv)*uU);' +
        'float a=atan(vL.z,vL.x);float goutte=uPluie*smoothstep(.78,.98,kwsN(vec2(a*22.+vB,vL.y*uU*3.+uT*26.)))*smoothstep(.1,.35,vH);' +
        'float f=uF*bord*(haut*(.85+.3*kwsN(vec2(a*3.+vB,vL.y*uU*.8+uT*.7)))+goutte*.9);gl_FragColor=vec4(1.,.74,.42,clamp(f,0.,.6));\n#include <colorspace_fragment>\n}'
    });
    var m = new T.InstancedMesh(g, M, N); m.count = 0; m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.name = 'spectacle-faisceaux';
    o.scene.add(m);
    var mat = new T.Matrix4();
    return {
      mesh: m, nombre: N,
      /* lampes : têtes de lampe, les plus proches d'abord ; nuit, mouille, pluie de 0 à 1 */
      maj: function (dt, lampes, nuit, mouille, pluie) {
        var f = borne((nuit - 0.15) / 0.6, 0, 1) * (0.17 + 0.26 * (mouille || 0) + 0.24 * (pluie || 0));
        var n = f > 0.004 ? Math.min(N, lampes.length) : 0;
        for (var i = 0; i < n; i++) { mat.makeTranslation(lampes[i][0], lampes[i][1], lampes[i][2]); m.setMatrixAt(i, mat); }
        m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true;
        U.uF.value = f; U.uPluie.value = pluie || 0; U.uT.value = (U.uT.value + dt) % 600;
      }
    };
  }

  /* ---------- 3. orage ---------- */
  /* la lueur d'un éclair, t secondes après son début : deux pics brefs, puis rien */
  function lueur(t) {
    if (t < 0 || t > 0.55) return 0;
    var a = t < 0.03 ? t / 0.03 : Math.exp(-(t - 0.03) * 16);
    var b = t < 0.2 ? 0 : 0.65 * Math.exp(-(t - 0.2) * 11);
    return borne(a + b, 0, 1);
  }
  /* le prochain éclair : attente en secondes selon la force de l'orage (0..1), sans hasard pour être rejouable */
  function attente(i, force) { return 5 + (1 - borne(force, 0, 1)) * 9 + suite(i + 3) * 7; }

  function orage(o) {
    var T = o.THREE, u = o.unite || 1, cam = o.camera;
    var U = { uT: { value: 0 }, uC: { value: 0 }, uFlash: { value: 0 }, uDir: { value: new T.Vector2(1, 0) }, uLum: { value: new T.Color(1, 1, 1) }, uVent: { value: new T.Vector2(1, 0) } };
    var ciel = new T.Mesh(new T.SphereGeometry(1, 32, 16), new T.ShaderMaterial({
      uniforms: U, side: T.BackSide, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;gl_Position.z*=.99999;}',
      fragmentShader: 'uniform float uT,uC,uFlash;uniform vec2 uDir,uVent;uniform vec3 uLum;varying vec3 vD;\n' + BRUIT +
        'float f5(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*kwsN(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}' +
        'void main(){vec3 d=normalize(vD);float h=d.y;if(h<-.02)discard;vec2 p=d.xz/(max(h,0.)+.16)*1.7+uVent*uT;' +
        'float n=f5(p+f5(p*.5-uVent*uT*.6)*1.4),epais=smoothstep(.34,.72,n);' +
        'vec3 sombre=vec3(.055,.065,.085),clair=vec3(.30,.33,.37);vec3 c=mix(clair,sombre,epais)*uLum;' +
        'c=mix(c,vec3(.20,.23,.27)*uLum,1.-smoothstep(0.,.22,h));' +
        'float pres=pow(max(0.,dot(normalize(d.xz+1e-5),uDir)),6.);c+=vec3(.55,.62,.85)*uFlash*(.16+pres*1.1)*(.35+.65*(1.-epais));' +
        'gl_FragColor=vec4(c,uC*smoothstep(-.02,.03,h));\n#include <colorspace_fragment>\n}'
    }));
    ciel.frustumCulled = false; ciel.renderOrder = -9; ciel.visible = false; ciel.name = 'spectacle-nuages'; o.scene.add(ciel);
    /* l'éclair : un ruban brisé et ses branches, refait à chaque coup */
    var MAX = 120, pos = new Float32Array(MAX * 18), gB = new T.BufferGeometry();
    gB.setAttribute('position', new T.BufferAttribute(pos, 3)); gB.setDrawRange(0, 0);
    var mB = new T.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false });
    var eclair = new T.Mesh(gB, mB); eclair.frustumCulled = false; eclair.renderOrder = 6; eclair.visible = false; eclair.name = 'spectacle-eclair'; o.scene.add(eclair);
    var n = 0, coup = 0, t = -1, reste = 2.2, force = 0, doux = 0;
    function segment(ax, ay, az, bx, by, bz, l, rx, rz) {
      if (n >= MAX) return;
      var k = n * 18, x = rx * l, z = rz * l;
      pos.set([ax - x, ay, az - z, ax + x, ay, az + z, bx + x, by, bz + z, ax - x, ay, az - z, bx + x, by, bz + z, bx - x, by, bz - z], k); n++;
    }
    function dessiner(k, cap, dist) {
      var sx = Math.sin(cap), sz = Math.cos(cap), rx = sz, rz = -sx;
      var x = cam.position.x + sx * dist * u, z = cam.position.z + sz * dist * u, y = 1300 * u, sol = o.sol ? o.sol(x, z) : 0;
      var N = 22, px = x, py = y, pz = z, larg = Math.max(3.5, dist * 0.0022) * u;
      eclair.position.set(0, 0, 0); n = 0;
      for (var i = 1; i <= N; i++) {
        var e = (suite(k * 31 + i * 7) - 0.5) * 150 * u, f = (suite(k * 13 + i * 11) - 0.5) * 90 * u;
        var qx = px + rx * e + sx * f, qz = pz + rz * e + sz * f, qy = y + (sol - y) * i / N;
        segment(px, py, pz, qx, qy, qz, larg * (1 - 0.55 * i / N), rx, rz);
        if (i % 5 === 2) {
          var bx = qx, by = qy, bz = qz, sens = suite(k + i) > 0.5 ? 1 : -1;
          for (var j = 0; j < 5; j++) {
            var cx = bx + rx * sens * (40 + 70 * suite(i * 3 + j)) * u, cy = by - (45 + 40 * suite(j * 5 + k)) * u, cz = bz + sz * (suite(j + i) - 0.5) * 60 * u;
            segment(bx, by, bz, cx, cy, cz, larg * 0.35 * (1 - j / 6), rx, rz); bx = cx; by = cy; bz = cz;
          }
        }
        px = qx; py = qy; pz = qz;
      }
      gB.setDrawRange(0, n * 6); gB.attributes.position.needsUpdate = true;
    }
    var api = {
      ciel: ciel, eclair: eclair,
      /* couvert 0..1 (plafond de nuages), force 0..1 (éclairs, 0 = aucun), lum : couleur de la lumière du moment, vent : cap en radians.
         Rend la lueur de l'éclair (0..1), à ajouter à la lumière de la scène. */
      maj: function (dt, q) {
        var c = borne(((q.couvert || 0) - 0.3) / 0.55, 0, 1); force = q.force || 0;
        doux += (c - doux) * Math.min(1, dt * 0.7); if (Math.abs(c - doux) < 0.01 || q.net) doux = c;
        ciel.visible = doux > 0.005; U.uC.value = doux * 0.97; U.uT.value = (U.uT.value + dt) % 2000;
        if (q.lum) { var g = grisDe(q.lum); U.uLum.value.setRGB(q.lum.r + (g - q.lum.r) * 0.75, q.lum.g + (g - q.lum.g) * 0.75, q.lum.b + (g - q.lum.b) * 0.75); } /* un plafond d'orage est gris, même au soleil bas */
        var v = q.vent || 0; U.uVent.value.set(Math.sin(v) * 0.035, Math.cos(v) * 0.035);
        var l = 0;
        if (t >= 0) { t += dt; l = lueur(t); if (t > 0.6) t = -1; }
        if (force > 0) { reste -= dt; if (reste <= 0) { api.frapper(q.cap); l = lueur(0.04); } } else if (t < 0) reste = 2.2;
        U.uFlash.value = l; eclair.visible = t >= 0 && l > 0.08; mB.opacity = borne(l * 1.3, 0, 1);
        return l;
      },
      /* un éclair tout de suite, dans la direction regardée (cap, en radians) à un écart près */
      frapper: function (cap) {
        coup++; var a = (cap || 0) + (suite(coup * 5) - 0.5) * 1.1, dist = 900 + suite(coup * 9) * 3600;
        dessiner(coup, a, dist); U.uDir.value.set(Math.sin(a), Math.cos(a)); t = 0.04; reste = attente(coup, force);
        if (o.tonnerre) o.tonnerre(dist, dist / 340);
      },
      etat: function () { return { coups: coup, nuages: doux }; }
    };
    return api;
  }

  /* ---------- 4. gouttes et vapeur d'une cascade ---------- */
  /* chemin : [[x,y,z],...] du haut vers le bas, en unités de scène ; large en mètres */
  function cascade(o) {
    var T = o.THREE, u = o.unite || 1, P = o.chemin, NP = 8, i, j;
    var L = [0]; for (i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
    var tot = L[L.length - 1] || 1, pts = [];
    for (i = 0; i < NP; i++) {
      var s = tot * i / (NP - 1); j = 1; while (j < P.length - 1 && L[j] < s) j++;
      var f = (s - L[j - 1]) / ((L[j] - L[j - 1]) || 1), a = P[j - 1], b = P[j];
      pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
    }
    var base = pts[0].slice(), pied = pts[NP - 1], chute = Math.max(2, (pts[0][1] - pied[1]) / u);
    var dx = pied[0] - base[0], dz = pied[2] - base[2], ld = Math.hypot(dx, dz) || 1;
    var uni = {
      uP: { value: pts.map(function (p) { return new T.Vector3(p[0] - base[0], p[1] - base[1], p[2] - base[2]); }) },
      uC: { value: new T.Vector3(-dz / ld, 0, dx / ld) }, uAv: { value: new T.Vector3(dx / ld, 0, dz / ld) },
      uT: { value: 0 }, uH: { value: 600 }, uL: { value: (o.large || 3) * u }, uU: { value: u }, uDuree: { value: Math.max(0.9, Math.sqrt(2 * chute / 9.8) * 1.15) },
      uLum: { value: new T.Color(1, 1, 1) }, uSol: o.soleil || { value: new T.Vector3(0, 1, 0) }
    };
    var nG = o.gouttes || 1400, nV = o.vapeur || 150, n = nG + nV, A = new Float32Array(n * 4);
    for (i = 0; i < n; i++) A.set([alea(i * 3 + 1), alea(i * 3 + 2), alea(i * 3 + 3), i < nG ? 0 : 1], i * 4);
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aQ', new T.BufferAttribute(A, 4));
    var M = new T.ShaderMaterial({
      uniforms: uni, transparent: true, depthWrite: false,
      vertexShader: 'uniform vec3 uP[' + NP + '],uC,uAv;uniform float uT,uH,uL,uU,uDuree;uniform vec3 uSol;attribute vec4 aQ;varying float vA,vV,vTr;' +
        'vec3 ch(float s){float k=clamp(s,0.,1.)*' + (NP - 1) + '.;int i=int(min(floor(k),' + (NP - 2) + '.));return mix(uP[i],uP[i+1],k-float(i));}' +
        'void main(){vec3 p;float taille;vV=aQ.w;' +
        'if(aQ.w<.5){float t=fract(aQ.x+uT/uDuree*(.85+.3*aQ.z)),s=mix(t,t*t,.65);p=ch(s)+uC*(aQ.y-.5)*uL*(1.+s*.9)+uAv*uU*(.15+1.6*aQ.z*s*s)+vec3(0.,(aQ.z-.5)*uU*.5,0.);' +
        'taille=uU*(.35+1.1*aQ.z*aQ.z)*(.6+s);vA=(.16+.26*s)*smoothstep(0.,.05,t)*(1.-smoothstep(.94,1.,t));}' +
        'else{float t=fract(aQ.x+uT*(.11+.07*aQ.z)),an=aQ.y*6.2831;p=uP[' + (NP - 1) + ']+vec3(cos(an),0.,sin(an))*uL*(.25+t*(1.2+aQ.z))+uAv*uU*t*3.+vec3(0.,uU*(.3+t*t*7.*aQ.z+t*2.),0.);' +
        'taille=uU*(2.+t*7.);vA=.1*smoothstep(0.,.18,t)*(1.-t);}' +
        'vec4 mv=modelViewMatrix*vec4(p,1.);vec3 w=(modelMatrix*vec4(p,1.)).xyz;vTr=pow(max(0.,dot(normalize(w-cameraPosition),normalize(uSol))),5.);gl_PointSize=clamp(taille*uH/max(1e-5,-mv.z),1.,aQ.w<.5?26.:260.);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform vec3 uLum;varying float vA,vV,vTr;void main(){vec2 q=gl_PointCoord-.5;if(vV<.5)q.x*=3.4;float d=length(q)*2.;if(d>1.)discard;float a=vA*(1.-smoothstep(vV<.5?.35:0.,1.,d));gl_FragColor=vec4((vec3(.90,.95,.98)+vec3(1.,.86,.55)*vTr*1.4)*uLum,min(1.,a*(1.+vTr*1.1)));\n#include <colorspace_fragment>\n}'
    });
    var m = new T.Points(g, M); m.position.set(base[0], base[1], base[2]); m.frustumCulled = false; m.renderOrder = 5; m.name = 'spectacle-cascade';
    m.onBeforeRender = function (ren, sc, cam) { var h = ren.getDrawingBufferSize(v2).y; uni.uH.value = h / (2 * Math.tan((cam.fov || 60) * Math.PI / 360)); };
    var v2 = new T.Vector2();
    return {
      mesh: m, points: n,
      maj: function (t, lum) { uni.uT.value = t % 1000; if (lum) uni.uLum.value.copy(lum); }
    };
  }

  var API = {
    version: '1.0', NB_MIROIR: NB, GLSL_MIROIR: GLSL_MIROIR, GLSL_EAU: GLSL_EAU, miroirEau: miroirEau, uniformeMiroir: uniformeMiroir, poserMiroir: poserMiroir,
    faisceaux: faisceaux, orage: orage, cascade: cascade, lueur: lueur, attente: attente
  };
  global.KwFX_SPECTACLE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  var SAVOIR = {
    sujet: 'spectacle', version: '1.0', date: '2027-01-01', moduleNom: 'kwelafe-fx-spectacle.js',
    resume: 'Nuit, pluie, orage, eau douce et cascades : reflets des lampadaires, miroir de l’eau, faisceaux, plafond d’orage et éclairs, gouttes et vapeur. Sans post-traitement.',
    regles: ['Sur une route mouillée la nuit, les lampes s’étirent en longs reflets vers l’œil.', 'L’écume blanche ne fait pas miroir : miroirEau la laisse mate.',
      'Éclairs doux et espacés d’au moins cinq secondes, jamais plus de deux lueurs en une demi-seconde.', 'Sous un plafond d’orage, la mer et les rivières renvoient un ciel sombre.'],
    pieges: ['Déclarer deux fois un uniforme (uEch, uDec) empêche tout le shader de compiler : lire la console.', 'Des tirages en suite d’or sur trois axes dessinent des rangées dans une chute d’eau.'],
    sources: ['Réflexion de Fresnel de l’eau (F0 = 0,02) ; forces des reflets réglées à l’œil sur captures.']
  };
  API.savoir = SAVOIR;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
})(typeof window !== 'undefined' ? window : globalThis);
