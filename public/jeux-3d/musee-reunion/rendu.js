/* L'image du musée (2 janvier 2027) : les six couches demandées par KWélafé d'après une vidéo, dans l'ordre où elles s'empilent.
 * 1 formes détaillées : les pièces Blender (déjà là) · 2 matières : usure.js, un sol ciré qui ne brille pas partout pareil · 3 reflets au sol · 4 halo des lampes et du laiton
 * 5 air en volume (les lampes y dessinent leur faisceau, une brume légère au jardin) · 6 étalonnage, et une averse de temps en temps au jardin, jamais dans les salles.
 * L'image vient de KwFX Cinéma 1.6, réglée pour l'intérieur : pas de KwFX Chaîne, qui apporterait un ciel et un soleil dont le musée a déjà les siens. ?image=0 rend l'image d'avant. */
const melange = (a, b, k) => a + (b - a) * k;
export function creerRendu({ T, ren, sc, cam, soleil, hemi, qual, plan, sol }) {
  const q = new URLSearchParams(location.search).get('image'), K = window.KwFX_CINEMA, C = K && q !== '0' && qual > 0 ? K.installer({ THREE: T, renderer: ren, scene: sc, camera: cam, soleil, heure: 10, intensite: .95, niveauMax: qual > 1 || Math.min(innerWidth, innerHeight) >= 600 ? 2 : 1, small: qual < 2, fxaa: qual < 2, taa: qual > 1, trou: 250,
    tonalite: 'aces', exposition: 1, brume: 0, rayons: 0, flou: 0, bloom: .5, seuil: 1.05, ao: .95, aoFin: true, aoRayon: .34, aoLoin: 45, vignette: .36, grain: .006, reflets: 1, refletsF0: .05, refletsY: [-.02, .03], refletsEtale: .22, refletsEpais: 4.5, refletsLoin: 34, refletsCiel: [.32, .28, .22],
    volume: { densite: .001, base: 0, hauteur: 4, loin: 60, bruit: .6, echelle: .16, derive: [.12, .05], couleur: [.5, .44, .34], soleil: 0, lampes: [] } }) : null;
  const actif = !!(C && C.actif), L = [], v = new T.Vector3(); let dehors = -1, air = 0, mouille = 0;

  /* l'averse : des traits qui tombent autour du visiteur ; rien sous un toit */
  const N = qual > 1 ? 2200 : 900, G = new Float32Array(N * 6), g = new T.BufferGeometry(), V = new Float32Array(N), Y = new Float32Array(N), D = 12; g.setAttribute('position', new T.BufferAttribute(G, 3));
  const gouttes = new T.LineSegments(g, new T.LineBasicMaterial({ color: '#dfe9ee', transparent: true, opacity: 0, depthWrite: false })); gouttes.frustumCulled = false; gouttes.visible = false; const ciel = new T.Scene(); ciel.add(gouttes);
  /* la pluie se dessine par-dessus l'image finie : l'anti-crénelage temporel efface ce qui va trop vite. Seulement les gouttes proches, devant tout le reste. */
  const poserPluie = () => { if (!gouttes.visible) return; const f = cam.far, a = ren.autoClear; cam.far = 5.5; cam.updateProjectionMatrix(); ren.autoClear = false; ren.render(ciel, cam); ren.autoClear = a; cam.far = f; cam.updateProjectionMatrix(); };
  for (let i = 0; i < N; i++) { Y[i] = (i * .618034 % 1) * 9; V[i] = 7.5 + 2.5 * (i * .381966 % 1); }
  const couvert = (x, z) => { const P = plan(); if (z < 3.4 && z > -P.longueur - .3 && Math.abs(x) < Math.max(...P.large) + .6) return true; return !!P.parc && P.parc.lieux.some(l => /serre|vivarium/.test(l.genre) && l.cote * x > l.x0 - .5 && l.cote * x < l.x1 + .5 && Math.abs(z - l.z) < l.w / 2 + .4); };
  const temps = { mode: 'auto', t: 0, force: 0, seche: 0 };
  function pleuvoir(dt, ext) {
    /* tout seul : environ une minute et demie de beau temps, puis quarante secondes d'averse ; l'horloge n'avance que dehors */
    if (ext) temps.t += dt; const c = temps.t % 130, veut = temps.mode === 'pluie' ? 1 : temps.mode === 'beau' ? 0 : c > 90 ? 1 : 0; temps.force += (veut - temps.force) * Math.min(1, dt * .5); temps.seche = Math.max(temps.seche - dt / 45, temps.force); mouille = temps.seche;
    gouttes.visible = ext && temps.force > .03; if (!gouttes.visible) return; gouttes.material.opacity = .5 * temps.force; const n = Math.round(N * melange(.25, 1, temps.force)), cx = cam.position.x, cz = cam.position.z, bas = sol(cx, cz);
    for (let i = 0; i < n; i++) { Y[i] -= V[i] * dt; while (Y[i] < 0) Y[i] += 9; const a = i * .7548777 % 1 * D, b = i * .5698403 % 1 * D, x = cx + ((a - cx) % D + D) % D - D / 2, z = cz + ((b - cz) % D + D) % D - D / 2, k = i * 6, y = bas + Y[i], h = couvert(x, z) ? -50 : 0; G[k] = x; G[k + 1] = y + h; G[k + 2] = z; G[k + 3] = x + .03; G[k + 4] = y + .5 + h; G[k + 5] = z; }
    g.setDrawRange(0, n * 2); g.attributes.position.needsUpdate = true;
  }
  /* lieu : -2 devant le musée, -3 jardin vivant, -1 galerie, 0 et plus une salle ; spots : les lampes qui suivent le visiteur */
  function maj(dt, lieu, spots) {
    const ext = lieu <= -2; pleuvoir(dt, ext); if (!actif) return; const p = temps.force, y = ext ? sol(cam.position.x, cam.position.z) : 0;
    const cle = ext ? 1 : 0; if (cle !== dehors) { dehors = cle; C.reprendre(); air = -1; }
    L.length = 0; if (!ext) spots.forEach(s => { const I = s.l.intensity; if (I < .5 || L.length > 5) return; v.copy(s.l.target.position).sub(s.l.position); L.push({ p: s.l.position.toArray(), d: v.toArray(), c: [I * 1.05, I * .84, I * .5], portee: 6.2, ouvre: Math.cos(.6), plein: Math.cos(.2) }); });
    const d = ext ? .0022 + .011 * p : lieu === -1 ? .009 : .0058; air = air < 0 ? d : air + (d - air) * Math.min(1, dt * 1.5);
    C.volume({ densite: air, base: ext ? y : 0, hauteur: ext ? 3.5 : 6, loin: ext ? 90 : 45, bruit: ext ? .8 : .5, couleur: ext ? [melange(.85, .62, p), melange(.82, .62, p), melange(.7, .58, p)] : lieu === -1 ? [.62, .56, .44] : [.2, .165, .11], soleil: ext ? .5 * (1 - p) : 0, lampes: L });
    C.regler(ext ? { reflets: mouille > .02 ? 1.3 : 0, flaques: mouille > .02 ? .12 + .42 * mouille : 0, flaquesEchelle: 1.1, refletsY: y < -.3 ? [-.3795, -.36] : [y - .004, y + .03], refletsCiel: [.62, .7, .78], refletsEtale: 0, refletsF0: .08, exposition: melange(1.14, .85, p), vignette: .16, ao: .8, aoRayon: .5, rayons: 0 }
      : { reflets: 1.35, flaques: 0, refletsY: [-.02, .03], refletsCiel: lieu === -1 ? [.5, .48, .42] : [.3, .25, .18], refletsEtale: .07, refletsF0: lieu === -1 ? .13 : .1, exposition: lieu === -1 ? .96 : 1.1, vignette: .32, ao: .62, aoRayon: .34 });
    /* dans les salles, la lumière d'ambiance baisse pour laisser parler les lampes posées sur les pièces */
    if (lieu >= 0) { hemi.intensity *= .62; sc.environmentIntensity *= .72; } else if (lieu === -1) hemi.intensity *= .85;
    soleil.intensity *= 1 - .6 * p * cle;
  }
  return { actif, maj, temps, rendre: () => { if (actif) C.rendre(); else ren.render(sc, cam); poserPluie(); }, reprendre: () => actif && C.reprendre(), etat: () => ({ actif, pluie: temps.force, mouille, mode: temps.mode, image: actif ? C.etat() : null }) };
}
/* l'usure d'un sol ciré : la brillance suit le dessin du bois ou du carreau et le passage des gens, elle n'est plus la même partout */
export function user(m, creux, large) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vUse;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 u = vec4(transformed, 1.); \n#ifdef USE_INSTANCING\n u = instanceMatrix * u;\n#endif\n vUse = (modelMatrix * u).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vUse; float uh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float un(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(uh(i), uh(i + vec2(1., 0.)), f.x), mix(uh(i + vec2(0., 1.)), uh(i + vec2(1., 1.)), f.x), f.y); }')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)), w = un(vUse.xz * ' + large.toFixed(2) + ') * .6 + un(vUse.xz * ' + (large * 4.3).toFixed(2) + ' + 9.) * .4; roughnessFactor = clamp(roughnessFactor * (.62 + .75 * w) + ' + creux.toFixed(2) + ' * (1. - smoothstep(.02, .22, l)), .12, 1.); }');
  };
  m.customProgramCacheKey = () => 'usure' + creux + '|' + large; m.needsUpdate = true;
}
