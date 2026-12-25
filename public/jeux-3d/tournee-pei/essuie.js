/* Les essuie-glaces : deux balais modelés dans Blender (outils/tournee-pei/essuie.py), posés par-dessus la vitre.
   Ils ne sortent que quand il y a de l'eau (pluie ou gué) et essuient vraiment la vitre : gouttes et boue partent sous la lame. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const R0 = .32, R1 = 1.32, A0 = .015, A1 = 1.75;
export async function creerEssuie({ avant, vitre, son }) {
  const R = new THREE.WebGLRenderer({ alpha: true, antialias: true }); R.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const cv = R.domElement; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2;display:none';
  document.body.insertBefore(cv, avant);
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1, 1, 0, 1, 4000); cam.position.z = 2000;
  scene.add(new THREE.HemisphereLight(0xdcebff, 0x2a2a28, 2.2)); const l = new THREE.DirectionalLight(0xffffff, 3.4); l.position.set(-.5, .8, 1); scene.add(l);
  const g = await new GLTFLoader().loadAsync('modeles/essuie.glb');
  const ombre = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .26 });
  const balais = [0, 1].map(() => {
    const o = g.scene.clone(true), om = g.scene.clone(true); om.traverse(m => { if (m.isMesh) m.material = ombre; });
    scene.add(om, o); return { o, om, x: 0, y: 0, avant: null };
  });
  let W = 1, H = 1, s = 1, phase = 0, pause = 0, encore = 0, a = A0;
  function taille() {
    W = innerWidth; H = innerHeight; R.setSize(W, H, false); cam.right = W; cam.top = H; cam.updateProjectionMatrix();
    s = (W < H ? Math.min(H * .7, W * 1.3) : Math.min(H * .84, W * .52)) / R1;
    balais[0].x = W * .05; balais[1].x = W * .54;
    for (const b of balais) { b.y = -s * .055; b.o.scale.setScalar(s); b.om.scale.setScalar(s); b.avant = null; }
  }
  function poser() {
    for (const b of balais) { b.o.position.set(b.x, b.y, 0); b.om.position.set(b.x + s * .022, b.y - s * .03, -s * .12); b.o.rotation.z = b.om.rotation.z = a; }
  }
  /* sous la lame : dix points, chacun essuie le chemin qu'il vient de faire */
  function essuyer() {
    const V = vitre(); if (!V) return;
    const N = 10, demi = (R1 - R0) / N * s * .72 / Math.min(W, H);
    for (const b of balais) {
      if (b.avant != null) for (let i = 0; i < N; i++) {
        const r = (R0 + (R1 - R0) * (i + .5) / N) * s;
        V.essuyer((b.x + Math.cos(a) * r) / W, 1 - (b.y + Math.sin(a) * r) / H, demi, (b.x + Math.cos(b.avant) * r) / W, 1 - (b.y + Math.sin(b.avant) * r) / H);
      }
      b.avant = a;
    }
  }
  taille(); addEventListener('resize', taille);
  return {
    /* mmh : la pluie ; eau : la vitre est mouillée autrement (le gué) */
    maj(dt, mmh, eau) {
      const veut = mmh > .2 || eau; if (veut) encore = 1.2; else encore -= dt;
      pause -= dt;
      const T = mmh >= 10 ? .95 : mmh >= 2.5 || eau ? 1.35 : 1.6;
      if (phase === 0 && encore > 0 && pause <= 0) { phase = 1e-4; son && son(T); }
      if (phase > 0) {
        phase += dt / T;
        if (phase >= 1) { phase = 0; pause = mmh >= 2.5 || eau ? 0 : 2.2; }
        a = A0 + (A1 - A0) * (1 - Math.cos(phase * Math.PI * 2)) / 2;
        cv.style.display = 'block'; poser(); essuyer(); R.render(scene, cam);
      } else if (encore > 0) { if (cv.style.display === 'none') { cv.style.display = 'block'; poser(); R.render(scene, cam); } }
      else if (cv.style.display !== 'none') cv.style.display = 'none';
    },
    etat: () => ({ visibles: cv.style.display !== 'none', angle: a, phase })
  };
}
