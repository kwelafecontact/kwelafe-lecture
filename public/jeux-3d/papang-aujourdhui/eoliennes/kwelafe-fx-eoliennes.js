/* KwFX Éoliennes 1.0 (28 décembre 2026) : les treize éoliennes de La Réunion, V100 de 2,2 MW, neuf à La Perrière (Sainte-Suzanne) et quatre à Piton Sainte-Rose.
 * Deux parties. Le calcul est pur (Node, sans three.js) : puissance, vitesse de rotation, orientation des pales et de la nacelle, mise en drapeau.
 * Le rendu (three.js, WebGLRenderer) : `creer({ THREE, parent, machines, modele, U, air, echelle })`. Modèles : outils/kwfx-eoliennes (Blender).
 * Publié : démarrage à 3 m/s, arrêt à 22 m/s, 2 200 kW, rotor de 100 m, 9,3 à 16,6 tr/min et 14,9 en régime, axe incliné de 6°, rotation dans le sens des aiguilles d'une montre vue de face.
 * Calculé : la courbe de puissance (rendement aérodynamique de 0,44 à 0,45 tiré des valeurs publiées à 6 et 8 m/s) et le régime entre les deux.
 * Repère : vitesse à laquelle la machine change d'allure, décalage du vent d'une machine à l'autre, cadence des feux. Ce n'est pas un outil de prévision.
 * Repère de scène : x vers l'est, y en haut, z vers le sud. Azimut : d'où vient le vent, en radians, 0 au nord, dans le sens des aiguilles d'une montre. */
(function (R) {
  'use strict';
  const COTES = { mat: 77.9, moyeu: 80, avance: 5.4, arbre: 1.55, rotor: 100, tilt: 6, cone: 2, pied: 4.2, haut: 2.4, generatrice: [.42, 1.697, -1.3] };
  const DEMARRE = 3, ARRET = 22, REPRISE = 20, KW = 2200, TR_MIN = 9.3, TR_REG = 14.9, MULTI = 113, DRAPEAU = 88, ALIZE = 112.5 * Math.PI / 180;   // est-sud-est
  const AIRE = Math.PI * 2500, RHO = 1.225, rad = Math.PI / 180, borne = (v, a, b) => v < a ? a : v > b ? b : v;
  const lisse = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // ---------------------------------------------------------------- calcul
  /* rendement de l'air vers l'arbre, puis plafond doux à la puissance nominale */
  function puissance(v) { if (v < DEMARRE || v > ARRET) return 0; const cp = .10 + .345 * lisse(2.8, 6.3, v), p = .5 * RHO * AIRE * cp * v * v * v / 1000, k = 9; return KW * p / Math.pow(Math.pow(p, k) + Math.pow(KW, k), 1 / k); }
  function tours(v) { if (v < DEMARRE || v > ARRET) return 0; return TR_MIN + (TR_REG - TR_MIN) * lisse(DEMARRE, 8.2, v); }
  /* calage des pales : à plat tant qu'on prend tout le vent, puis elles s'ouvrent pour garder 2 200 kW, enfin en drapeau */
  function calage(v) { if (v < DEMARRE) return 70; if (v > ARRET) return DRAPEAU; return 23 * Math.pow(borne((v - 11) / 11, 0, 1), .62); }
  function allure(v, arretee) { return v > ARRET || arretee ? 'drapeau' : v < DEMARRE ? 'calme' : v < 11.6 ? 'production' : 'pleine'; }
  const ecart = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  /* une machine : elle suit le vent à son rythme (deux cents tonnes ne changent pas d'allure d'un coup) */
  function machine(i, vent, azimut) { const m = { i, theta: (i * 2.39996) % (2 * Math.PI), tr: 0, pas: 70, cap: azimut, kw: 0, vent, arretee: false, allure: 'calme', kwh: 0 }; m.tr = tours(vent); m.pas = calage(vent); m.kw = puissance(vent); m.allure = allure(vent); m.arretee = vent > ARRET; return m; }
  /* rafale lente, différente pour chaque machine ; nulle si `rafales` vaut 0 */
  function local(i, t, vent, rafales) { return Math.max(0, vent * (1 + (rafales == null ? 1 : rafales) * (.055 * Math.sin(t * .21 + i * 2.4) + .035 * Math.sin(t * .53 + i * 4.1)))); }
  function avancer(m, dt, t, vent, azimut, rafales) {
    const v = m.vent = local(m.i, t, vent, rafales); if (v > ARRET) m.arretee = true; else if (v < REPRISE) m.arretee = false;
    const cv = m.arretee ? ARRET + 1 : v, vise = tours(cv), k = 1 - Math.exp(-dt / (vise < m.tr ? 7 : 11)); m.tr += (vise - m.tr) * k; if (!vise && m.tr < .02) m.tr = 0;
    const pas = m.arretee ? DRAPEAU : calage(v); m.pas += borne(pas - m.pas, -5 * dt, 5 * dt);
    const e = ecart(azimut, m.cap); if (Math.abs(e) > .10 || m.tourne) { m.tourne = Math.abs(e) > .012; m.cap += borne(e, -.0085 * dt, .0085 * dt) * (Math.abs(e) > .012 ? 1 : 0); }   // un demi-degré par seconde
    m.theta = (m.theta + m.tr * Math.PI / 30 * dt) % (2 * Math.PI); m.kw = m.arretee ? 0 : puissance(v) * borne(m.tr / Math.max(1, vise), 0, 1); m.kwh += m.kw * dt / 3600; m.allure = allure(v, m.arretee); return m;
  }
  /* où est la pointe de la pale k, dans le repère de la scène en mètres, pied de la machine en (0,0,0) */
  function pointe(m, k, r) { r = r || 50; const a = m.theta + k * 2 * Math.PI / 3, ti = COTES.tilt * rad, x = -Math.sin(a) * r, y = Math.cos(a) * r; const y2 = y * Math.cos(ti), z2 = y * Math.sin(ti) - COTES.avance, c = -m.cap; return [x * Math.cos(c) + z2 * Math.sin(c), COTES.moyeu + y2, -x * Math.sin(c) + z2 * Math.cos(c)]; }
  // ---------------------------------------------------------------- rendu
  const BRUIT = `float keH(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float keB(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(keH(i),keH(i+vec3(1,0,0)),f.x),mix(keH(i+vec3(0,1,0)),keH(i+vec3(1,1,0)),f.x),f.y),mix(mix(keH(i+vec3(0,0,1)),keH(i+vec3(1,0,1)),f.x),mix(keH(i+vec3(0,1,1)),keH(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
  /* l'air du labo : même forme que ville.outils.air du jeu Papang */
  function airSimple(U) {
    return (m, cle, vs, fs) => { vs = vs || {}; fs = fs || {}; m.onBeforeCompile = s => { Object.assign(s.uniforms, U, m.userData.u || {});
      s.vertexShader = 'varying vec3 vPw;\n' + (vs.tete || '') + s.vertexShader.replace('#include <project_vertex>', 'vec4 kwP=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nkwP=instanceMatrix*kwP;\n#endif\nvPw=(modelMatrix*kwP).xyz;\n' + (vs.corps || '') + '\n#include <project_vertex>');
      s.fragmentShader = 'varying vec3 vPw;uniform float uNuit,uT;uniform vec3 kLum,kAmb,kHor;uniform float kAir;\n' + (fs.tete || '') + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (fs.couleur || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (fs.emis || '')).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n{float f=1.-exp(-kAir*max(0.,distance(cameraPosition,vPw)-200.));gl_FragColor.rgb=mix(gl_FragColor.rgb,kHor,f);}\n'); };
      m.customProgramCacheKey = () => 'kweol-' + cle; return m; };
  }
  /* machines : [{ x, z, sol }] en mètres (ou dans l'unité `echelle` : unités de scène par mètre) */
  function creer(o) {
    const T = o.THREE, k = o.echelle || 1, N = o.machines.length, U = o.U, air = o.air || airSimple(U), PRES = (o.pres || 900), racine = new T.Group(); racine.name = 'eoliennes'; o.parent.add(racine);
    const geo = {}; o.modele.updateMatrixWorld(true); o.modele.traverse(m => { if (m.isMesh) geo[m.name] = m.geometry; });
    const uFeu = { value: 0 }, uJour = { value: 0 }, uPlie = { value: 0 }, u = { uFeu, uJour, uPlie };
    const VS = { tete: 'varying vec2 vMt;varying vec3 vLc;\n', corps: 'vMt=uv;vLc=transformed;' };
    const FS = { tete: 'varying vec2 vMt;varying vec3 vLc;uniform float uFeu,uJour;\n' + BRUIT, couleur: `
      float kwm=floor(vMt.x*16.);vec3 kwp=vLc;float kwd=length(fwidth(kwp));
      {float f1=1.-smoothstep(.02,.35,kwd),f2=1.-smoothstep(.004,.07,kwd),a=keB(kwp*2.3),b=keB(kwp*13.),c=keB(kwp*71.);
        if(kwm<.5)diffuseColor.rgb*=1.+f1*((a-.5)*.16+(b-.5)*.14)+f2*(c-.5)*.10;
        else if(kwm<1.5)diffuseColor.rgb*=1.+f1*(a-.5)*.05;
        else if(kwm<2.5){float e=keB(vec3(kwp.x*3.1,kwp.y*.35,kwp.z*3.1));diffuseColor.rgb*=1.+f1*((a-.5)*.16+(e-.5)*.16)+f2*((b-.5)*.08+(c-.5)*.12);}
        else if(kwm>3.5&&kwm<4.5){vec2 g=abs(fract(kwp.xz*28.)-.5);float q=smoothstep(.30,.42,max(g.x,g.y));diffuseColor.rgb*=mix(.62,mix(.22,1.05,q),f2);}
        else if(kwm>8.5&&kwm<9.5){ // mât : soudures des viroles tous les 2,9 m, coulures sous la nacelle, pied un peu sali
          float y=kwp.y/2.9,s=abs(fract(y)-.5)*2.9,w=max(.012,fwidth(kwp.y));diffuseColor.rgb*=1.-.07*(1.-smoothstep(w,w*2.2,1.45-s))*(1.-smoothstep(.06,.5,kwd));
          float an=atan(kwp.z,kwp.x),co=keB(vec3(an*5.,kwp.y*.03,2.))*keB(vec3(an*13.,kwp.y*.07,7.));diffuseColor.rgb*=1.-(.05*smoothstep(45.,78.,kwp.y)+.015)*smoothstep(.25,.75,co)*(1.-smoothstep(.1,1.2,kwd));
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.69,.58),(1.-smoothstep(.1,2.6+a*2.,kwp.y))*(.35+.5*b)*f1);}
        else if(kwm>9.5&&kwm<10.5){float e=keB(vec3(kwp.x*1.7,kwp.y*.22,kwp.z*1.7));diffuseColor.rgb*=1.+(e-.5)*.06*(1.-smoothstep(.2,1.5,kwd));}
        else if(kwm>10.5&&kwm<11.5){float e=abs(fract(kwp.x*16.)-.5)*2.;diffuseColor.rgb*=mix(1.,.45+1.1*e,1.-smoothstep(.008,.05,kwd));}
      }
      diffuseColor.rgb*=${(o.clarte || 1).toFixed(3)};`, emis: `
      if(kwm>7.5&&kwm<8.5)totalEmissiveRadiance+=vec3(1.,.90,.72)*(.35+1.5*uNuit);
      if(kwm>11.5){float ro=step(diffuseColor.g*2.,diffuseColor.r);totalEmissiveRadiance+=mix(vec3(1.4,1.45,1.5)*uJour,vec3(3.,.12,.06)*uFeu,ro);}
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.90,.70)*(vMt.y*uNuit*.8);` };
    const brille = m => { const av = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { av(s, r); s.fragmentShader = s.fragmentShader.replace('#include <specularmap_fragment>', 'float specularStrength=vColor.a;'); }; return m; };
    const phong = (cle, vs, plus) => { const m = new T.MeshPhongMaterial(Object.assign({ vertexColors: true, specular: 0x9aa0a4, shininess: 46 }, plus)); m.userData.u = u; return brille(air(m, cle, vs, FS)); };
    // la pale plie sous le vent : elle recule de quelques mètres au bout
    const mFixe = phong('eol', VS), mUn = phong('eolu', VS), mPale = phong('eolp', { tete: 'uniform float uPlie;' + VS.tete, corps: VS.corps + 'transformed.z+=uPlie*pow(clamp(transformed.y/50.,0.,1.),2.2);' });
    const inst = (g, m, n) => { const q = new T.InstancedMesh(g, m, n); q.count = 0; q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.instanceMatrix.setUsage(T.DynamicDrawUsage); q.userData.kwAllege = false; racine.add(q); return q; };
    const I = { mat: inst(geo.mat, mFixe, N), nd: inst(geo.nacelle_d, mFixe, N), ng: inst(geo.nacelle_g, mFixe, N), moyeu: inst(geo.moyeu, mFixe, N), pale: inst(geo.pale, mPale, N * 3), lm: inst(geo.l_mat, mFixe, N), ln: inst(geo.l_nacelle, mFixe, N), lo: inst(geo.l_moyeu, mFixe, N), lp: inst(geo.l_pale, mPale, N * 3) };
    const seul = n => { const q = new T.Mesh(geo[n], mUn); q.matrixAutoUpdate = false; q.visible = false; q.castShadow = q.receiveShadow = true; racine.add(q); return q; }, D = { dedans: seul('dedans_g'), bati: seul('bati'), lent: seul('arbre_lent'), rapide: seul('arbre_rapide') };
    // les feux vus de loin : un point lumineux qui ne descend pas sous quelques pixels
    const pf = new Float32Array(N * 3), gf = new T.BufferGeometry(); gf.setAttribute('position', new T.BufferAttribute(pf, 3).setUsage(T.DynamicDrawUsage));
    const feux = new T.Points(gf, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uFeu, uJour, uK: { value: k }, uH: { value: 900 } },
      vertexShader: 'uniform float uK,uH;varying float vF;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float d=-p.z/uK;gl_PointSize=clamp(uH*5.5/d,6.,46.);vF=smoothstep(26000.,9000.,d);}',
      fragmentShader: 'uniform float uFeu,uJour;varying float vF;void main(){float r=length(gl_PointCoord-.5)*2.,a=max(0.,1.-r);a=a*a*.55+smoothstep(.34,.1,r);vec3 c=vec3(1.9,.20,.10)*uFeu+vec3(.95,.97,1.)*uJour*.55;gl_FragColor=vec4(c*a*vF,1.);}' })); feux.frustumCulled = false; feux.renderOrder = 6; racine.add(feux);
    const M = new T.Matrix4(), NA = new T.Matrix4(), RO = new T.Matrix4(), A = new T.Matrix4(), S = new T.Matrix4(), V = new T.Vector3(), ti = COTES.tilt * rad, co = -COTES.cone * rad;
    const P = o.machines.map(m => ({ x: m.x, z: m.z, y: m.sol }));   // déjà dans l'unité de la scène
    const etats = P.map((_, i) => machine(i, o.vent == null ? 8 : o.vent, o.azimut == null ? ALIZE : o.azimut));
    const api = { racine, etats, places: P, matieres: [mFixe, mUn, mPale], ouverte: null, t: 0, distance: 1e9, cotes: COTES,
      /* repère de la nacelle i, puis de son rotor : pour y accrocher une caméra */
      nacelle(i, m) { const p = P[i]; m = m || new T.Matrix4(); return m.makeTranslation(p.x, p.y, p.z).multiply(A.makeScale(k, k, k)).multiply(A.makeRotationY(-etats[i].cap)).multiply(A.makeTranslation(0, COTES.mat, 0)); },
      rotor(i, m) { m = this.nacelle(i, m); return m.multiply(A.makeTranslation(0, COTES.moyeu - COTES.mat, -COTES.avance)).multiply(A.makeRotationX(ti)).multiply(A.makeRotationZ(etats[i].theta)); },
      /* dt en secondes ; cam : position de la caméra dans la scène ; vent en m/s ; pixel : taille d'un pixel à un mètre */
      maj(dt, cam, w) {
        w = w || {}; this.t += dt; const vent = w.vent == null ? 8 : w.vent, az = w.azimut == null ? ALIZE : w.azimut, px = w.pixel || .0015, nuit = U && U.uNuit ? U.uNuit.value : 0;
        let plie = 0; for (const m of etats) { avancer(m, dt, this.t, vent, az, w.rafales); plie += (m.allure === 'drapeau' ? .3 : 2.9 * lisse(3, 10.5, m.vent) * (1 - .45 * lisse(11, 22, m.vent)) * borne(m.tr / 12, 0, 1)); } uPlie.value = plie / N;
        const ph = (this.t % 3) / 3, ec = Math.exp(-Math.pow((ph - .2) * 11, 2)); uFeu.value = (nuit > .3 ? 1 : 0) * (.10 + .90 * ec); uJour.value = nuit > .3 ? 0 : ec * .9; feux.material.uniforms.uH.value = w.haut || 900;
        let a = 0, b = 0, d0 = 1e9; const L = P.map((p, i) => [Math.hypot(cam.x - p.x, cam.y - p.y - 50 * k, cam.z - p.z) / k, i]); for (const [d] of L) d0 = Math.min(d0, d); this.distance = d0; racine.visible = d0 < (w.portee || 60000); if (!racine.visible) return 0;
        for (const [d, i] of L) { const pr = d < PRES, e = etats[i], p = P[i]; this.nacelle(i, NA); M.makeTranslation(p.x, p.y, p.z).multiply(A.makeScale(k, k, k)).multiply(A.makeRotationY(-ALIZE)); // la porte reste sous le vent dominant
          RO.copy(NA).multiply(A.makeTranslation(0, COTES.moyeu - COTES.mat, -COTES.avance)).multiply(A.makeRotationX(ti)).multiply(A.makeRotationZ(e.theta)); { const c = e.cap, s = COTES.mat + 5.65; pf[i * 3] = p.x - Math.sin(c) * 5.2 * k; pf[i * 3 + 1] = p.y + s * k; pf[i * 3 + 2] = p.z + Math.cos(c) * 5.2 * k; }
          const pale = (q, j, large) => { for (let n = 0; n < 3; n++) { M.copy(RO).multiply(A.makeRotationZ(n * 2 * Math.PI / 3)).multiply(A.makeRotationX(co)).multiply(A.makeRotationY(-e.pas * rad)); if (large > 1) M.multiply(S.makeScale(large, 1, large)); q.setMatrixAt(j * 3 + n, M); } };
          if (pr) { const ou = this.ouverte === i; I.mat.setMatrixAt(a, M); I.nd.setMatrixAt(a, ou ? S.makeScale(0, 0, 0) : NA); I.ng.setMatrixAt(a, NA); I.moyeu.setMatrixAt(a, RO); pale(I.pale, a, 1); a++; }
          else { const g = borne(d * px * .85 / 3.2, 1, 4), h = borne(d * px * .75 / 1.7, 1, 6); I.lm.setMatrixAt(b, M.multiply(S.makeScale(g, 1, g))); I.ln.setMatrixAt(b, NA); I.lo.setMatrixAt(b, RO); pale(I.lp, b, h); b++; } }
        for (const n of ['mat', 'nd', 'ng', 'moyeu']) I[n].count = a; I.pale.count = a * 3; for (const n of ['lm', 'ln', 'lo']) I[n].count = b; I.lp.count = b * 3; for (const n in I) if (I[n].count) I[n].instanceMatrix.needsUpdate = true; gf.attributes.position.needsUpdate = true;
        const j = this.ouverte, vu = j != null && L[j][0] < PRES; for (const n in D) D[n].visible = vu; if (vu) { this.nacelle(j, D.dedans.matrix); D.bati.matrix.copy(D.dedans.matrix); this.rotor(j, D.lent.matrix); const g = COTES.generatrice; D.rapide.matrix.copy(D.bati.matrix).multiply(A.makeTranslation(g[0], g[1], -g[2])).multiply(A.makeRotationZ(-etats[j].theta * 7)); for (const n in D) D[n].matrixWorldNeedsUpdate = true; }
        return a;
      },
      liberer() { o.parent.remove(racine); for (const n in I) I[n].dispose(); gf.dispose(); } };
    return api;
  }
  R.KwFX_EOLIENNES = { version: '1.0', COTES, DEMARRE, ARRET, REPRISE, KW, TR_REG, MULTI, ALIZE, puissance, tours, calage, allure, machine, local, avancer, pointe, creer, airSimple };
  if (typeof module !== 'undefined') module.exports = R.KwFX_EOLIENNES;
})(typeof window !== 'undefined' ? window : globalThis);
