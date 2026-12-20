/* Décor de Volkan la pété 3D : ciel du soir, panache du cratère, rochers, écume (Three.js r187).
   Avec WebGPURenderer (WebGPU ou WebGL2), le ciel est un dôme en TSL (dégradé, halo de la lave, nuages qui dérivent, étoiles) ;
   sans lui, un dégradé peint sur canevas garde le même esprit. Le panache est fait de sprites (SpriteMaterial), valable partout.
   `?decor=0` coupe tout. Image de fond facultative : `img/fond.webp` (voir PROMPTS-ILLUSTRATIONS.md), chargée si elle existe.
   Aucun moteur KwFX modifié. Documentation Three.js consultée par Context7 (ombres, SpriteMaterial, MeshBasicNodeMaterial). */
export function creer(THREE, T) {
  let uT = null, rayon = 55;

  /* ---------- ciel ---------- */
  function cielTSL() {
    const { uniform, positionLocal, normalize, dot, mx_fractal_noise_float, vec3, float, mix, smoothstep, clamp, pow } = T;
    uT = uniform(0);
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
    const d = normalize(positionLocal), h = clamp(d.y, 0, 1);
    let c = mix(vec3(.95, .38, .14), vec3(.30, .09, .20), smoothstep(0, .16, h));
    c = mix(c, vec3(.04, .03, .15), smoothstep(.1, .55, h));
    c = mix(c, vec3(.10, .045, .07), clamp(d.y.negate().mul(6), 0, 1));
    const v = new THREE.Vector3(0, .14, -1).normalize(), g = clamp(dot(d, vec3(v.x, v.y, v.z)), 0, 1);
    c = c.add(vec3(1, .42, .1).mul(pow(g, 6)).mul(.5));
    const q = d.y.add(.38), p = vec3(d.x.div(q).mul(2.3).add(uT.mul(.015)), d.z.div(q).mul(2.3), uT.mul(.01));
    const n = mx_fractal_noise_float(p, 2, 2, .5).mul(.5).add(.5);
    const couv = smoothstep(.5, .82, n).mul(smoothstep(.03, .3, h)).mul(float(1).sub(smoothstep(.7, 1, h)));
    c = mix(c, mix(vec3(.22, .09, .18), vec3(1, .56, .3), pow(g, 2)), couv.mul(.62));
    const e = mx_fractal_noise_float(d.mul(70), 1, 2, .5).mul(.5).add(.5);
    c = c.add(vec3(1, .95, .85).mul(smoothstep(.66, .74, e)).mul(smoothstep(.5, .95, h)).mul(.85).mul(float(1).sub(couv)));
    m.colorNode = c;
    return m;
  }
  function cielCanevas() {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#0d0a2b'); g.addColorStop(.35, '#2a1240'); g.addColorStop(.62, '#6e2a48'); g.addColorStop(.82, '#e8703a'); g.addColorStop(1, '#2a1520');
    x.fillStyle = g; x.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false });
  }
  function ciel() {
    let mat; try { mat = T ? cielTSL() : cielCanevas(); } catch (e) { mat = cielCanevas(); uT = null; }
    const geo = new THREE.SphereGeometry(rayon, 32, 20), s = new THREE.Mesh(geo, mat);
    s.renderOrder = -10; s.frustumCulled = false; s.userData.dome = true;
    return s;
  }
  /* image peinte facultative (ChatGPT) : remplace le ciel si img/fond.webp existe */
  function chargerFond(url, dome) {
    try {
      new THREE.TextureLoader().load(url, tex => {
        tex.colorSpace = THREE.SRGBColorSpace; dome.material = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
        dome.userData.fondImage = true;
      }, undefined, () => {});
    } catch (e) {}
  }

  /* ---------- panache et halo du cratère ---------- */
  function texRond(couleurs) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    couleurs.forEach(c => g.addColorStop(c[0], c[1])); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function panache(parent, pos, nb) {
    nb = nb || 22;
    const tf = texRond([[0, 'rgba(255,255,255,.95)'], [.45, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
    const th = texRond([[0, 'rgba(255,200,120,1)'], [.3, 'rgba(255,110,30,.55)'], [1, 'rgba(255,60,0,0)']]);
    const g = new THREE.Group(); g.position.copy(pos); parent.add(g);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: th, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.scale.set(2.6, 2.6, 1); halo.position.y = .12; g.add(halo);
    const ps = [];
    for (let i = 0; i < nb; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tf, transparent: true, depthWrite: false, opacity: 0, color: 0x50464a, fog: true }));
      s.userData = { a: i / nb * 5.2, v: .32 + Math.random() * .14, dx: .12 + Math.random() * .1, dz: (Math.random() - .5) * .08, base: .5 + Math.random() * .3 };
      g.add(s); ps.push(s);
    }
    const chaud = new THREE.Color(0xff8a40), froid = new THREE.Color(0x4a4046), c = new THREE.Color();
    return {
      groupe: g, halo: halo,
      maj: (dt, t, force) => {
        const f = force == null ? 1 : force;
        halo.material.opacity = (.42 + Math.sin(t * 3.1) * .1 + Math.sin(t * 7.3) * .04) * (.45 + .55 * f); halo.scale.setScalar(1.5 + Math.sin(t * 2.2) * .12 + f * .35);
        for (const s of ps) {
          const u = s.userData; u.a += dt; if (u.a > 5.2) { u.a -= 5.2; u.dz = (Math.random() - .5) * .08; }
          const k = u.a / 5.2;
          s.position.set(u.dx * u.a * 1.4 + Math.sin(u.a * .9 + u.base * 6) * .06, .1 + u.v * u.a * 1.55, u.dz * u.a);
          s.scale.setScalar((u.base * .32 + k * .95) * (.7 + .3 * f));
          s.material.opacity = Math.min(1, k * 7) * Math.pow(1 - k, 1.4) * .3 * (.35 + .65 * f);
          c.copy(chaud).lerp(froid, Math.min(1, k * 2.6)); s.material.color.copy(c);
        }
      }
    };
  }

  /* ---------- rochers de basalte autour du plateau ---------- */
  function rochers(parent, W, H, mat, graine) {
    let a = graine * 2654435761 >>> 0; const rnd = () => (a = (a + 0x6D2B79F5) >>> 0, ((Math.imul(a ^ a >>> 15, 1 | a) + 1) % 4294967296) / 4294967296);
    const geo = new THREE.IcosahedronGeometry(1, 1), pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) { const k = 1 + (Math.sin(pa.getX(i) * 5.1 + pa.getY(i) * 3.7) + Math.sin(pa.getZ(i) * 4.3)) * .13; pa.setXYZ(i, pa.getX(i) * k, pa.getY(i) * k * .75, pa.getZ(i) * k); }
    geo.computeVertexNormals();
    const nb = 26, im = new THREE.InstancedMesh(geo, mat, nb), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (let i = 0; i < nb; i++) {
      const cote = i % 3, ech = .12 + rnd() * .34 * (cote === 2 ? 1.8 : 1);
      if (cote === 0) p.set(-(W / 2 + .75 + rnd() * 1.6), 0, -H / 2 + rnd() * (H + 1.2));
      else if (cote === 1) p.set(W / 2 + .75 + rnd() * 1.6, 0, -H / 2 + rnd() * (H + 1.2));
      else p.set((rnd() - .5) * (W + 5), 0, -(H / 2) - 1.3 - rnd() * 3.2);
      p.y = ech * .25 - .25; e.set(rnd() * .4, rnd() * 6.28, rnd() * .4); q.setFromEuler(e); s.set(ech * (1 + rnd() * .5), ech * (.8 + rnd() * .5), ech * (1 + rnd() * .5));
      M.compose(p, q, s); im.setMatrixAt(i, M);
    }
    im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; parent.add(im);
    return im;
  }

  return { ciel, chargerFond, panache, rochers, maj: t => { if (uT) uT.value = t; } };
}
