/* Lave de Volkan la pété en TSL (Three.js r187, WebGPURenderer avec WebGPU ou repli WebGL2).
   Une lave qui vit : croûte sombre, fissures qui s'éclairent, couleurs du corps noir (rouge, orange, jaune),
   écoulement vers la mer. Seulement avec WebGPURenderer ; sans lui, le jeu garde ses matériaux d'origine.
   `?lavetsl=0` coupe tout. Aucun fichier d'image, aucun moteur KwFX modifié.
   Documentation Three.js consultée par Context7 (MeshStandardNodeMaterial.emissiveNode, uniform, mx_fractal_noise_float). */
export function creer(THREE, T) {
  const { uniform, positionWorld, positionLocal, uv, mx_fractal_noise_float, vec3, float, mix, smoothstep, abs, clamp, sin } = T;
  const uT = uniform(0);                       /* temps du jeu, partagé par toutes les laves */

  /* rampe du corps noir : braise, orange, jaune, blanc chaud */
  const rampe = h => {
    const a = mix(vec3(.42, .03, .01), vec3(1.0, .30, .04), smoothstep(0, .45, h));
    const b = mix(a, vec3(1.0, .76, .26), smoothstep(.4, .85, h));
    return mix(b, vec3(1.0, .93, .72), smoothstep(.95, 1.25, h));
  };
  const fissure = n => smoothstep(0, .2, abs(n.sub(.5))).oneMinus();

  /* tuile, ruisseau ou sortie : `maj(a, froid)` règle la quantité de lave (0 à 1) et le refroidissement par la pluie */
  function surface(o) {
    o = o || {};
    const uA = uniform(0), uF = uniform(0);
    const m = new THREE.MeshStandardNodeMaterial({ roughness: .62, metalness: 0 });
    const p = positionWorld.mul(o.echelle || 3.2).sub(vec3(0, 0, uT.mul(o.vitesse || .5)));
    const n1 = mx_fractal_noise_float(p, 1, 2, .5).mul(.5).add(.5);
    const n2 = mx_fractal_noise_float(p.mul(1.9).add(vec3(7, 3, 5)), 1, 2, .5).mul(.5).add(.5);
    const chaleur = uA.mul(float(.42).add(n2.mul(.22)).add(fissure(n1).mul(.3)));
    const croute = mix(vec3(.05, .04, .04), vec3(.17, .075, .045), n1);
    const refroidi = mix(croute, vec3(.30, .36, .43), uF);
    m.colorNode = mix(refroidi, vec3(.45, .11, .04), clamp(chaleur, 0, 1).mul(.55).mul(float(1).sub(uF)));
    m.emissiveNode = rampe(chaleur).mul(smoothstep(.02, .4, chaleur)).mul(float(1).sub(uF.mul(.82))).mul(o.force || .9);
    m.userData.lave = (a, froid) => { uA.value = a; uF.value = froid ? 1 : 0; };
    return m;
  }

  /* flanc du cône : on garde la matière d'origine (texture de gratons) et on ajoute des fissures chaudes vers le sommet */
  function cone(base) {
    const uA = uniform(.35);
    const m = new THREE.MeshStandardNodeMaterial({ map: base.map || null, color: base.color ? base.color.clone() : 0xffffff, roughness: base.roughness, flatShading: !!base.flatShading, side: base.side });
    const alt = positionLocal.y.div(1.15).mul(.5).add(.5);
    const p = positionWorld.mul(2.6).add(vec3(0, uT.mul(.12), 0));
    const n = mx_fractal_noise_float(p, 1, 2, .5).mul(.5).add(.5);
    const chaleur = fissure(n).mul(smoothstep(.3, 1, alt)).mul(uA);
    m.emissiveNode = rampe(chaleur.mul(.9)).mul(smoothstep(.02, .3, chaleur)).mul(1.5);
    m.userData.lave = a => { uA.value = .35 + .65 * a; };
    return m;
  }

  /* lac de lave du cratère : disque qui bouillonne, plus chaud au centre */
  function lac() {
    const m = new THREE.MeshBasicNodeMaterial();
    const c = uv().sub(.5), r = c.length().mul(2);
    const p = vec3(c.x.mul(5), c.y.mul(5), uT.mul(.45));
    const n = mx_fractal_noise_float(p, 1, 2, .5).mul(.5).add(.5);
    const chaleur = float(.55).add(n.mul(.5)).add(float(1).sub(r).mul(.25)).add(sin(uT.mul(3)).mul(.05));
    m.colorNode = rampe(chaleur.mul(.95)).mul(1.15);
    m.userData.lave = () => {};
    return m;
  }

  return { surface: surface, cone: cone, lac: lac, temps: t => { uT.value = t; } };
}
