/* Lave de Volkan la pété en TSL (Three.js r187, WebGPURenderer avec WebGPU ou repli WebGL2).
   Une lave qui vit : croûte sombre, fissures qui s'éclairent, couleurs du corps noir (rouge, orange, jaune),
   écoulement vers la mer. Seulement avec WebGPURenderer ; sans lui, le jeu garde ses matériaux d'origine.
   `?lavetsl=0` coupe tout. Aucun fichier d'image, aucun moteur KwFX modifié.
   Documentation Three.js consultée par Context7 (MeshStandardNodeMaterial.emissiveNode, uniform, mx_fractal_noise_float). */
export function creer(THREE, T) {
  const { uniform, positionWorld, positionLocal, uv, mx_fractal_noise_float, vec3, vec2, float, mix, smoothstep, abs, clamp, sin, dot, pow, normalView, positionViewDirection } = T;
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

  /* sol volcanique : matière d'origine (texture de basalte) avec des fissures chaudes qui s'éteignent loin du volcan */
  function sol(base, zv) {
    const m = new THREE.MeshStandardNodeMaterial({ map: base.map || null, color: base.color ? base.color.clone() : 0xffffff, roughness: .95 });
    const p = vec3(positionLocal.x.mul(.45), positionLocal.z.mul(.45), 0);
    const n = mx_fractal_noise_float(p, 1, 2, .5).mul(.5).add(.5);
    const d = vec2(positionLocal.x, positionLocal.z.sub(zv)).length();
    const chaleur = smoothstep(0, .07, abs(n.sub(.5))).oneMinus().mul(smoothstep(10, 2.5, d)).mul(float(.7).add(sin(uT.mul(.8).add(n.mul(6))).mul(.3)));
    m.emissiveNode = rampe(chaleur.mul(.85)).mul(smoothstep(.02, .3, chaleur)).mul(.28);
    return m;
  }

  /* mer : turquoise qui s'éclaircit vers la falaise, crêtes claires, éclats de soleil couchant, reflet du ciel selon l'angle, écume au pied du rocher */
  function mer() {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: .16, metalness: 0 });
    const x = positionLocal.x, z = positionLocal.z, t = uT;
    const n1 = mx_fractal_noise_float(vec3(x.mul(.5).add(t.mul(.10)), z.mul(.5).sub(t.mul(.08)), t.mul(.12)), 2, 2, .5).mul(.5).add(.5);
    const n2 = mx_fractal_noise_float(vec3(x.mul(1.6).sub(t.mul(.22)), z.mul(1.6).add(t.mul(.17)), t.mul(.3)), 2, 2, .5).mul(.5).add(.5);
    const prof = smoothstep(0, 7, z.add(8));
    const eau = mix(vec3(.06, .60, .66), vec3(.01, .20, .34), prof);
    const crete = smoothstep(.60, .86, n1.mul(.6).add(n2.mul(.4)));
    const mer0 = mix(eau, vec3(.30, .72, .76), crete.mul(.45));
    const fres = pow(float(1).sub(clamp(dot(normalView, positionViewDirection), 0, 1)), 3);
    const ciel = vec3(.98, .58, .46);
    const ecume = smoothstep(1.2, 0, z.add(8)).mul(smoothstep(.55, .85, n2.add(sin(x.mul(2.1).add(t.mul(1.6))).mul(.12))));
    const col = mix(mix(mer0, ciel, fres.mul(.3)), vec3(.96, .98, .96), ecume.mul(.7));
    m.colorNode = col;
    const eclat = smoothstep(.80, .96, n2.mul(n1).mul(1.6)).mul(float(.35).add(fres));
    m.emissiveNode = vec3(1, .78, .5).mul(eclat).mul(.35);
    return m;
  }

  return { sol: sol, mer: mer, surface: surface, cone: cone, lac: lac, temps: t => { uT.value = t; } };
}
