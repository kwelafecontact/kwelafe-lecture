/* KwFX Herbes 1.0 (31 décembre 2026) : l'herbe, les mauvaises herbes et les friches de La Réunion, semées toutes seules sur le vrai sol.
 *
 * Douze plantes réelles de l'île (traînasse, kikuyu, petit chiendent, fataque, herbe polisson, herbe rose du Natal, piquant, sensitive, herbe caille, Jean-Robert,
 * brède pariétaire, fougère), modelées dans Blender d'après des photos prises à La Réunion (outils/kwfx-sols/herbes.py). Aucune image, aucune transparence.
 *
 * Le semis : quand le joueur a fait quelques mètres, la scène est regardée du dessus dans une petite image (hauteur exacte du sol dessiné, nature du sol selon
 * KwFX_SOLS, teinte, et tout ce qui le couvre : rues, murs, dalles, eau). L'image revient sans attente, puis chaque plante est posée là où elle pousse : l'herbe
 * tondue sur le gazon, la fataque dans les friches, l'herbe polisson dans la savane, les fougères en altitude, et des touffes au pied des murs et des bordures.
 * Une plante garde sa place : elle dépend du lieu, pas du joueur. Rien ne pousse sur une rue ni dans un mur.
 *
 *   KwFX_HERBES.creer({ THREE, renderer, scene, sols: S, base, unite, sol, obstacle, habiller, qualite: 0|1|2 }) -> Promise<H>
 *     sol(mesh)      -> { map, largeur } si l'objet est un sol à matières (KwFX_SOLS), sinon rien ; la photo et les mètres qu'elle couvre
 *     interdit(x, z) -> vrai si rien ne doit pousser là (x, z en mètres) ; facultatif
 *     obstacle(mesh) -> vrai si l'objet couvre le sol (rue, mur, eau)
 *     fixe(mesh)     -> vrai pour le sol et les rues du décor : s'il en arrive après le semis, on ressème ; facultatif, jamais un véhicule ni un être vivant
 *     habiller(materiau, cle) -> le matériau branché sur la lumière et la brume du jeu (facultatif)
 *   H.maj(camera, temps, vitesse) à chaque image ; H.vent(force) ; H.visible(bool) ; H.refaire() ; H.etat() ; H.liberer()
 *   KwFX_HERBES.choisir(plante, sol, alt, bord, plaque) -> chance 0..1 (calcul pur, pour les tests)
 *   ?herbes=0 coupe. L'espèce posée à un endroit est supposée d'après le sol et l'altitude (niveau C) : le dire à l'écran. */
(function (global) {
  'use strict';
  var VERSION = '1.0';
  var SOLS = ['gazon', 'friche', 'terre-rouge', 'litiere', 'gratons', 'enrobe', 'beton', 'sable', 'galets', 'sable-noir', 'galets-plage', 'rocher', 'savane', 'mousse', 'lave', 'terre-canne'];
  /* pas : une place tous les `pas` mètres ; r : jusqu'où ; pres : distance de la finesse proche ; alt : plus bas, plus haut (fondu de 150 m) ; ou : chance par sol ;
     bord : chance ajoutée au pied d'un mur ou d'une bordure, même sur un sol dur ; plaque : la plante vient par taches (0 partout, 1 très groupée) ; t : tailles ; marge : distance aux obstacles */
  var PLANTES = {
    trainasse: { pas: .30, r: 24, pres: 9, alt: [-50, 900], ou: { gazon: 1, friche: .3, litiere: .05 }, bord: .1, plaque: .25, t: [.55, 1], marge: .12 },
    kikuyu: { pas: .30, r: 24, pres: 9, alt: [800, 2200], ou: { gazon: 1, friche: .4, litiere: .1, mousse: .15 }, bord: .1, plaque: .25, t: [.6, 1.1], marge: .12 },
    chiendent: { pas: .36, r: 18, pres: 8, alt: [-50, 1500], ou: { gazon: .35, friche: .5, 'terre-rouge': .12, sable: .03, 'terre-canne': .12, gratons: .03 }, bord: .35, plaque: .55, t: [.7, 1.25], marge: .06 },
    fataque: { pas: 1.0, r: 62, pres: 16, alt: [-50, 1100], ou: { friche: .42, 'terre-canne': .1, litiere: .05, 'terre-rouge': .07, galets: .02 }, bord: .05, plaque: .8, t: [.55, 1.15], marge: .7 },
    polisson: { pas: .55, r: 48, pres: 12, alt: [-50, 600], ou: { savane: .85 }, bord: 0, plaque: .35, t: [.65, 1.2], marge: .25 },
    natal: { pas: .9, r: 36, pres: 11, alt: [-50, 1400], ou: { friche: .22, savane: .06, gratons: .05, 'terre-rouge': .05, rocher: .02 }, bord: .1, plaque: .75, t: [.7, 1.2], marge: .15 },
    piquant: { pas: .85, r: 32, pres: 10, alt: [-50, 1500], ou: { friche: .26, litiere: .05, 'terre-canne': .12, 'terre-rouge': .04 }, bord: .16, plaque: .7, t: [.6, 1.2], marge: .12 },
    sensitive: { pas: .8, r: 16, pres: 7, alt: [-50, 1000], ou: { friche: .14, gazon: .035 }, bord: .04, plaque: .75, t: [.7, 1.2], marge: .15 },
    tridax: { pas: .7, r: 18, pres: 8, alt: [-50, 900], ou: { friche: .16, gazon: .05, gratons: .025, 'terre-rouge': .06 }, bord: .15, plaque: .65, t: [.75, 1.2], marge: .08 },
    'jean-robert': { pas: .7, r: 14, pres: 7, alt: [-50, 1000], ou: { friche: .1, gratons: .05, 'terre-rouge': .07, 'terre-canne': .05, beton: .004 }, bord: .22, plaque: .45, t: [.7, 1.2], marge: .05 },
    parietaire: { pas: 1.0, r: 26, pres: 9, alt: [-50, 1300], ou: { friche: .08, 'terre-canne': .12, 'terre-rouge': .04 }, bord: .13, plaque: .6, t: [.6, 1.2], marge: .1 },
    fougere: { pas: .8, r: 36, pres: 11, alt: [250, 2300], ou: { mousse: .6, litiere: .22, rocher: .05, friche: .03 }, bord: .04, plaque: .5, t: [.7, 1.3], marge: .25 }
  };
  var PORTEE = 64, N = 384;  /* demi-côté regardé, en mètres ; points de l'image : un tous les 33 cm */
  function ss(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function has(i, j, k) { var h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); h = Math.imul(h ^ (h >>> 15), 1597334677); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function bruit(x, z, k) { var i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (has(i, j, k) * (1 - u) + has(i + 1, j, k) * u) * (1 - v) + (has(i, j + 1, k) * (1 - u) + has(i + 1, j + 1, k) * u) * v; }
  function choisir(id, sol, alt, bord, plaque) {
    var p = PLANTES[id]; if (!p || sol === 'enrobe') return 0; /* jamais sur le goudron, même au pied d'un mur (demande du 1er janvier 2027) */ var a = ss(p.alt[0] - 1, p.alt[0] + (p.alt[0] < 0 ? 0 : 150), alt) * (1 - ss(p.alt[1] - 150, p.alt[1], alt)); if (a <= 0) return 0;
    var c = p.ou[sol] || 0, pl = 1 - p.plaque + p.plaque * 2.2 * ss(.42, .68, plaque == null ? 1 : plaque);
    if (sol !== 'sable' && sol !== 'sable-noir' && sol !== 'galets-plage') c += p.bord * (bord || 0) * (sol === 'beton' ? .55 : 1);
    return Math.min(1, c * pl * a);
  }
  function voulu() { try { return !(global.location && new URLSearchParams(global.location.search).get('herbes') === '0'); } catch (e) { return true; } }

  function creer(o) {
    if (!voulu() || !o.sols || !o.sols.uniforms.uSolM) return Promise.resolve(null);
    var T = o.THREE, R = o.renderer, S = o.sols, gl = R.getContext(), u = o.unite || 1, q = o.qualite == null ? 2 : o.qualite, base = o.base || 'sols/', Rk = [.6, .8, 1][q], Dk = [.45, .7, 1][q];
    if (!gl.getExtension('EXT_color_buffer_float')) return Promise.resolve(null);
    return Promise.all([fetch(base + 'herbes.json').then(function (r) { if (!r.ok) throw new Error('herbes.json ' + r.status); return r.json(); }), fetch(base + 'herbes.bin').then(function (r) { if (!r.ok) throw new Error('herbes.bin ' + r.status); return r.arrayBuffer(); })]).then(function (r) {
      var J = r[0], B = r[1], G = new T.Group(); G.name = 'kw-herbes'; o.scene.add(G);
      var W = { uHt: { value: 0 }, uHv: { value: .35 }, uHm: { value: new T.Vector3() }, uHu: { value: 1 / u } };
      /* ---------- la matière commune : couleur dans les points, vent, naissance en douceur au bord du cercle */
      function matiere(rayon) {
        var m = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }); m.userData.herbe = true; if (o.habiller) m = o.habiller(m, 'herbe') || m;
        var avant = m.onBeforeCompile, cle = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
        m.onBeforeCompile = function (s, re) {
          if (avant) avant.call(m, s, re); Object.assign(s.uniforms, W, { uHr: { value: rayon } });
          s.vertexShader = 'attribute vec4 aC,iA,iB;varying vec3 vH;uniform float uHt,uHv,uHu,uHr;uniform vec3 uHm;\n' + s.vertexShader
            .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(position.x*.5,.9,position.z*.5));')
            .replace('#include <begin_vertex>', ['float hc=cos(iB.x),hs=sin(iB.x),hd=distance(iA.xz,uHm.xz),hn=(1.-smoothstep(uHr*.72,uHr,hd));',
              'vec3 hp=vec3(position.x*hc-position.z*hs,position.y,position.x*hs+position.z*hc)*iA.w*mix(.0,1.,hn);',
              /* le vent : une houle lente qui court sur l'herbe et un frisson propre à chaque touffe */
              'float hw=aC.a*aC.a*uHv,ho=sin(iA.x*.35+iA.z*.22-uHt*1.7)*.6+sin(iA.x*.13-iA.z*.31-uHt*.9)*.4,hf=sin(uHt*6.3+iB.x*9.+position.x*7.)*.18;float hh=position.y*iA.w;hp.xz+=vec2(.86,.5)*(ho*.5+.35+hf)*hw*hh*.75;hp.y-=abs(ho*.5+.35)*hw*hh*.18;',
              'vec3 transformed=(iA.xyz+hp)*uHu;',
              /* le pied est à l'ombre de la touffe et prend la teinte du sol : la plante sort de terre au lieu d'être posée dessus */
              'vec3 hs2=vec3(floor(iB.y/65536.),floor(mod(iB.y,65536.)/256.),mod(iB.y,256.))/255.;hs2*=hs2;vec3 hb=aC.rgb*aC.rgb*(aC.rgb*.305306011+.682171111)+aC.rgb*.012522878;vH=mix(hs2*.75,hb*mix(vec3(1.),hs2/max(dot(hs2,vec3(.2126,.7152,.0722)),.004),.22)*iB.z,smoothstep(0.,.32,aC.a))*(.55+.45*smoothstep(0.,.6,aC.a));'].join('\n'));
          s.fragmentShader = 'varying vec3 vH;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vH;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
        };
        m.customProgramCacheKey = function () { return cle + '-kwherbe'; }; return m;
      }
      var L = J.plantes.map(function (e, k) {
        var P = PLANTES[e.id], ray = Math.min(PORTEE - 2, P.r * Rk), couche = { id: e.id, nom: e.nom, P: P, k: k, ray: ray, n: [0, 0], lots: [] }, mat = matiere(ray), max = Math.ceil(Math.PI * Math.pow(ray / P.pas, 2) * (P.pas < .4 ? .9 : .7)) + 16;
        e.finesses.forEach(function (f, i) {
          var g = new T.InstancedBufferGeometry(); var p16 = new Int16Array(B, f.debuts[0], f.points * 3), p = new Float32Array(p16.length); for (var j = 0; j < p.length; j++) p[j] = p16[j] / 32767 * f.echelle;
          g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', g.getAttribute('position')); /* sans normales, three.js passerait en facettes ; la vraie normale est calculée dans le shader */ g.setAttribute('aC', new T.BufferAttribute(new Uint8Array(B, f.debuts[1], f.points * 4), 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(B, f.debuts[2], f.triangles * 3), 1));
          var cap = i ? max : Math.min(max, Math.ceil(Math.PI * Math.pow(Math.min(ray, P.pres + 5) / P.pas, 2)) + 16);
          ['iA', 'iB'].forEach(function (n) { var a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(T.DynamicDrawUsage); a.garde = true; g.setAttribute(n, a); }); ['position', 'aC'].forEach(function (n) { g.getAttribute(n).garde = true; }); g.index.garde = true;
          g.instanceCount = 0; var me = new T.Mesh(g, mat); me.frustumCulled = false; me.receiveShadow = true; me.castShadow = false; me.name = 'herbe-' + e.id + (i ? '-loin' : ''); me.userData.herbe = true; G.add(me); couche.lots.push({ me: me, g: g, cap: cap, tri: f.triangles });
        }); return couche;
      });

      /* ---------- la vue du dessus */
      var cible = new T.WebGLRenderTarget(N, N, { type: T.FloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: true }), cam = new T.OrthographicCamera(-PORTEE / u, PORTEE / u, PORTEE / u, -PORTEE / u, .0001, 1), COUCHE = 17;
      cam.up.set(0, 0, -1); cam.layers.set(COUCHE);
      var VS = 'varying vec3 vPw;varying vec2 vU;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;vPw=p.xyz;vU=uv;gl_Position=projectionMatrix*viewMatrix*p;}', uH0 = { value: 0 };
      var mur = new T.ShaderMaterial({ uniforms: { uH0: uH0, uSolU: S.uniforms.uSolU }, side: T.DoubleSide, vertexShader: VS, fragmentShader: 'varying vec3 vPw;uniform float uH0,uSolU;void main(){gl_FragColor=vec4((vPw.y-uH0)*uSolU,-1.,0.,1.);}' }), TERRES = new WeakMap(), noir = new T.Color(0), vieille = new T.Color();
      function terre(d, mesh) {
        var m = TERRES.get(mesh.material); if (m && m.uniforms.map.value === d.map) return m; if (m) { m.uniforms.map.value = d.map; return m; }
        m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: Object.assign({ map: { value: d.map }, uLar: { value: d.largeur }, uH0: uH0 }, S.uniforms), vertexShader: VS,
          fragmentShader: 'varying vec3 vPw;varying vec2 vU;uniform sampler2D map;uniform float uLar,uH0;\n' + S.glsl + ['void main(){float px=uLar/float(textureSize(map,0).x);vec3 a=textureLod(map,vU,log2(max(1.,1.2/px))).rgb,b=textureLod(map,vU,log2(max(1.,10./px))).rgb;',
            'float ct=length(pow(textureLod(map,vU,1.).rgb,vec3(.4545))-pow(textureLod(map,vU,3.).rgb,vec3(.4545)));vec3 n=kwSolNormale(vPw);if(n.y<0.)n=-n;float w[16];kwSolTout(pow(max(kwSolDebouche(a,b),vec3(0.)),vec3(1./2.2)),ct,vPw,n,w);',
            'int i=0;float m=-1.;for(int k=0;k<16;k++)if(w[k]>m){m=w[k];i=k;}int j=i==0?1:0;float m2=-1.;for(int k=0;k<16;k++)if(k!=i&&w[k]>m2){m2=w[k];j=k;}',
            'vec3 c=floor(clamp(sqrt(max(kwSolC(a,b,vPw,80./uSolU,ct),vec3(0.))),0.,1.)*255.+.5);gl_FragColor=vec4((vPw.y-uH0)*uSolU,float(i)+float(j)*16.+min(.99,m2/max(m+m2,1e-4)*1.98),c.r*65536.+c.g*256.+c.b,1.);}'].join('\n') });
        TERRES.set(mesh.material, m); return m;
      }
      var D = new Float32Array(N * N * 4), bordure = new Float32Array(N * N), etat = { vue: 0, attente: false, cx: 1e9, cz: 1e9, h0: 0, pret: false, ms: 0, msVue: 0 }, voulue = true, actif = true, faire = null;
      /* le sol qui arrive après le semis (rues construites par tranches) : on compare ce qui est là avec ce qui a été regardé, et on ressème. Avant le 1er janvier 2027,
         l'herbe semée avant les rues restait au milieu de la chaussée tant que le joueur ne bougeait pas. */
      var semee = '', derniere = '', controle = 0, change = 0, centre = new T.Vector3();
      function signature(x, z) {
        var n = 0, s = 0, port = PORTEE / u;
        (function voir(ob) {
          if (!ob.visible || ob === G) return;
          if (ob.isMesh && o.fixe(ob)) {
            var g = ob.geometry, b = g.boundingSphere, p = g.attributes.position, pres = !b;
            if (b) { centre.copy(b.center).applyMatrix4(ob.matrixWorld); pres = Math.hypot(centre.x - x, centre.z - z) - b.radius * ob.matrixWorld.getMaxScaleOnAxis() < port; }
            if (pres) { n++; s = (s + Math.imul(g.id, 2654435761) + (p ? p.count : 0)) >>> 0; }
          }
          for (var i = 0; i < ob.children.length; i++) voir(ob.children[i]);
        })(o.scene);
        return n + ':' + s;
      }
      function guetter(x, z) {
        var t = performance.now(); if (!o.fixe || !semee || etat.sale || t - controle < 1000) return;
        controle = t; var v = signature(x, z);
        if (v === semee) { change = 0; derniere = v; return; }
        if (!change) change = t;
        if (v === derniere || t - change > 4000) { etat.sale = true; change = 0; }  /* dès que ça ne bouge plus, ou toutes les 4 s si la ville n'a pas fini */
        derniere = v;
      }
      function regarder(x, z, y) {
        var t0 = performance.now(), pris = [], dem = PORTEE / u, pasPx = 2 * dem / N; x = Math.round(x / pasPx) * pasPx; z = Math.round(z / pasPx) * pasPx; uH0.value = y; cam.position.set(x, y + 200 / u, z); cam.near = 1 / u; cam.far = 420 / u; cam.lookAt(x, y, z); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        (function voir(ob) { if (!ob.visible || ob === G) return; if (ob.isMesh && ob.material) { var d = o.sol(ob), k = !d && o.obstacle(ob); if (d || k) { if (ob.geometry.boundingSphere === null && !ob.isInstancedMesh) ob.geometry.computeBoundingSphere(); pris.push([ob, ob.material, d ? terre(d, ob) : mur, ob.layers.mask]); } } for (var i = 0; i < ob.children.length; i++) voir(ob.children[i]); })(o.scene);
        if (!pris.some(function (p) { return p[2] !== mur; })) return false;
        if (o.fixe) { semee = derniere = signature(x, z); change = 0; }
        pris.forEach(function (p) { p[0].material = p[2]; p[0].layers.enable(COUCHE); });
        var rt = R.getRenderTarget(), om = R.shadowMap.autoUpdate, xr = R.xr.enabled, au = R.autoClear, al = R.getClearAlpha(), bg = o.scene.background, en = o.scene.environment, fg = o.scene.fog, ob = o.scene.onBeforeRender, oa = o.scene.onAfterRender, inf = R.info.autoReset; R.getClearColor(vieille);
        R.shadowMap.autoUpdate = false; R.autoClear = true; R.info.autoReset = false; o.scene.background = null; o.scene.fog = null; o.scene.onBeforeRender = function () { }; o.scene.onAfterRender = function () { }; R.setClearColor(noir, 0);
        try { S.maj(cam); R.setRenderTarget(cible); R.clear(); R.render(o.scene, cam); }
        finally { R.setRenderTarget(rt); R.shadowMap.autoUpdate = om; R.autoClear = au; R.info.autoReset = inf; R.setClearColor(vieille, al); o.scene.background = bg; o.scene.environment = en; o.scene.fog = fg; o.scene.onBeforeRender = ob; o.scene.onAfterRender = oa; pris.forEach(function (p) { p[0].material = p[1]; p[0].layers.mask = p[3]; }); }
        etat.msVue = performance.now() - t0; etat.attente = true; var h0 = y;
        R.readRenderTargetPixelsAsync(cible, 0, 0, N, N, D).then(function () { etat.attente = false; etat.cx = x; etat.cz = z; etat.h0 = h0; etat.vue++; faire = semer(); }).catch(function (e) { etat.attente = false; actif = false; if (global.console) global.console.warn('[KwFX Herbes]', e); });
        return true;
      }
      /* ---------- le semis, plante par plante, étalé sur plusieurs images */
      function* semer() {
        var x0 = etat.cx * u - PORTEE, z0 = etat.cz * u + PORTEE, pp = N / (2 * PORTEE), t0 = performance.now(), i, j, k, v;
        /* distance au premier obstacle, en points (deux balayages) */
        for (i = 0; i < N * N; i++) bordure[i] = D[i * 4 + 3] > .5 && D[i * 4 + 1] >= 0 ? 99 : 0;
        for (j = 1; j < N; j++) for (i = 1; i < N - 1; i++) { k = j * N + i; v = Math.min(bordure[k], bordure[k - 1] + 1, bordure[k - N] + 1, bordure[k - N - 1] + 1.41, bordure[k - N + 1] + 1.41); bordure[k] = v; }
        for (j = N - 2; j >= 0; j--) for (i = N - 2; i > 0; i--) { k = j * N + i; v = Math.min(bordure[k], bordure[k + 1] + 1, bordure[k + N] + 1, bordure[k + N + 1] + 1.41, bordure[k + N - 1] + 1.41); bordure[k] = v; }
        etat.ms += performance.now() - t0; yield; t0 = performance.now(); var mx = W.uHm.value.x, mz = W.uHm.value.z, total = 0, tri = 0;
        for (var l = 0; l < L.length; l++) {
          var C = L[l], P = C.P, pas = P.pas, ray = C.ray, n0 = 0, n1 = 0, A0 = C.lots[0].g.getAttribute('iA').array, B0 = C.lots[0].g.getAttribute('iB').array, A1 = C.lots[1].g.getAttribute('iA').array, B1 = C.lots[1].g.getAttribute('iB').array, c0 = C.lots[0].cap, c1 = C.lots[1].cap;
          var a0 = Math.floor((mx - ray) / pas), a1 = Math.ceil((mx + ray) / pas), b0 = Math.floor((mz - ray) / pas), b1 = Math.ceil((mz + ray) / pas), rr = ray * ray, pr = P.pres * P.pres * (q ? 1 : .5);
          for (var b = b0; b <= b1; b++) { for (var a = a0; a <= a1; a++) {
            var h1 = has(a, b, l * 7 + 1), x = (a + .08 + .84 * has(a, b, l * 7 + 2)) * pas, z = (b + .08 + .84 * has(a, b, l * 7 + 3)) * pas, dx = x - mx, dz = z - mz, d2 = dx * dx + dz * dz; if (d2 > rr) continue; if (o.interdit && o.interdit(x, z)) continue;
            var fx = (x - x0) * pp - .5, fz = (z0 - z) * pp - .5, ix = Math.round(fx), iz = Math.round(fz); if (ix < 1 || iz < 1 || ix > N - 2 || iz > N - 2) continue; k = iz * N + ix; var code = D[k * 4 + 1]; if (D[k * 4 + 3] < .5 || code < 0) continue;
            var db = (bordure[k] - .5) / pp; if (db < P.marge) continue; var co = Math.floor(code), t2 = (code - co) / 1.98, s = SOLS[has(a, b, l * 7 + 4) < t2 ? co >> 4 : co & 15], hs = D[k * 4], alt = etat.h0 * u + hs;
            var c = choisir(C.id, s, alt, P.bord ? 1 - ss(.25, .9, db) : 0, bruit(x / 4.2 + l * 13, z / 4.2, l + 40) * .7 + bruit(x / 1.3, z / 1.3 + l * 5, l + 60) * .3) * Dk; if (h1 > c) continue;
            /* hauteur du sol dessiné, entre les points voisins ; une pente trop raide ne porte que des fougères */
            var gi = Math.floor(fx), gj = Math.floor(fz), pu = fx - gi, pv = fz - gj, g0 = gj * N + gi, y = 0, w = 0, ok = true, hh, m; for (m = 0; m < 4; m++) { var e = (g0 + (m & 1) + (m >> 1) * N) * 4; if (D[e + 3] > .5 && D[e + 1] >= 0) { hh = ((m & 1) ? pu : 1 - pu) * ((m >> 1) ? pv : 1 - pv); y += D[e] * hh; w += hh; if (Math.abs(D[e] - hs) > (C.id === 'fougere' ? .9 : .42)) ok = false; } }
            if (!ok || w < .2) continue; y = y / w; var ta = P.t[0] + (P.t[1] - P.t[0]) * has(a, b, l * 7 + 5), pe = d2 < pr && n0 < c0, A = pe ? A0 : A1, Bb = pe ? B0 : B1, id = pe ? n0++ : n1 < c1 ? n1++ : -1; if (id < 0) continue; id *= 4;
            A[id] = x; A[id + 1] = etat.h0 * u + y - .004; A[id + 2] = z; A[id + 3] = ta; Bb[id] = has(a, b, l * 7 + 6) * 6.283; Bb[id + 1] = D[k * 4 + 2]; Bb[id + 2] = .82 + .36 * bruit(x / 9, z / 9, 77); Bb[id + 3] = 0;
          } if ((b & 31) === 0 && performance.now() - t0 > 4) { etat.ms += performance.now() - t0; yield; t0 = performance.now(); } }
          [n0, n1].forEach(function (n, i) { var g = C.lots[i].g; ['iA', 'iB'].forEach(function (q2) { var t = g.getAttribute(q2); t.clearUpdateRanges && t.clearUpdateRanges(); t.addUpdateRange && t.addUpdateRange(0, n * 4); t.needsUpdate = true; }); g.instanceCount = n; C.lots[i].me.visible = n > 0; tri += n * C.lots[i].tri; }); C.n = [n0, n1]; total += n0 + n1;
        }
        etat.ms += performance.now() - t0; etat.total = total; etat.triangles = tri; etat.pret = true;
      }
      var H = {
        version: VERSION, groupe: G, plantes: L,
        /* camera : position de l'œil ; vitesse en m/s : au-delà de 30 (voiture rapide) ou à plus de 45 m du sol, on ne sème plus */
        maj: function (camera, temps, vitesse, hauteur) {
          var p = camera.position; W.uHt.value = temps || 0; W.uHm.value.set(p.x * u, p.y * u, p.z * u); var haut = hauteur != null && hauteur > 45; G.visible = voulue && actif && !haut && etat.pret; if (!voulue || !actif || haut) return;
          if (faire) { if (faire.next().done) faire = null; return; }
          if (etat.attente) return; guetter(etat.cx, etat.cz); var d = Math.hypot(p.x - etat.cx, p.z - etat.cz) * u; if (d > ((vitesse || 0) > 12 ? 12 : 4) || etat.sale) { etat.ms = 0; if (regarder(p.x, p.z, p.y - Math.min(hauteur || 0, 60) / u)) etat.sale = false; }
        },
        vent: function (f) { W.uHv.value = Math.max(0, Math.min(1.6, f)); }, visible: function (v) { voulue = !!v; G.visible = voulue; }, refaire: function () { etat.sale = true; },
        etat: function () { var r = { pret: etat.pret, vues: etat.vue, plantes: etat.total || 0, triangles: etat.triangles || 0, msSemis: +etat.ms.toFixed(1), msVue: +etat.msVue.toFixed(1), par: {} }; L.forEach(function (c) { r.par[c.id] = c.n; }); return r; },
        occupe: function () { return !!faire || etat.attente || !!etat.sale; },
        liberer: function () { o.scene.remove(G); cible.dispose(); mur.dispose(); L.forEach(function (c) { c.lots.forEach(function (x) { x.g.dispose(); x.me.material.dispose(); }); }); }
      }; return H;
    }).catch(function (e) { if (global.console) global.console.warn('[KwFX Herbes]', e); return null; });
  }
  var SAVOIR = { sujet: 'herbes : l\'herbe, les mauvaises herbes et les friches de La Réunion, semées toutes seules sur le vrai sol', version: VERSION, date: '2026-12-31', moduleNom: 'kwelafe-fx-herbes.js',
    resume: 'Douze plantes réelles de l\'île modelées dans Blender, posées selon la nature du sol (KwFX_SOLS), l\'altitude et la distance aux murs et aux rues. Une vue du dessus lue sans attente donne la hauteur exacte du sol dessiné et tout ce qui le couvre.',
    quand: ['un jeu où l\'on marche ou roule sur un sol à matières', 'un terrain vague, un talus, une pelouse, une savane', 'casser le bord net entre un mur et le sol'],
    regles: ['Rien ne pousse sur une rue, un trottoir, un mur ou l\'eau : déclarer ces objets dans obstacle(mesh).', 'La place d\'une plante dépend du lieu, jamais du joueur : elle est là quand on revient.', 'Le pied de la touffe prend la teinte du sol : une plante sort de terre, elle n\'est pas posée dessus.', 'Des mauvaises herbes au pied des murs et des bordures : c\'est ce qui fait vrai en ville.', 'Couleur dans les points, ni image ni transparence : pas de pixel dessiné pour rien sur tablette.', 'Toute nouvelle plante est une vraie plante de l\'île, modelée dans Blender d\'après des photos (outils/kwfx-sols/herbes.py).', 'L\'espèce posée à un endroit est supposée (niveau C) : le dire à l\'écran.'] };
  var API = { version: VERSION, plantes: PLANTES, sols: SOLS, choisir: choisir, voulu: voulu, creer: creer, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR, etat: function () { return { version: VERSION, voulu: voulu() }; } };
  global.KwFX_HERBES = API; if (global.KwFX) global.KwFX.herbes = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
