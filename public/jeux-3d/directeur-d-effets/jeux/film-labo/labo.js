/* Labo « Du carton au film » : un atelier, pas un jeu. Douze étapes de rendu posées une par une sur la même kour, d'après une vidéo montrée par KWélafé (29 déc. 2026).
   1, 2, 3 et 8 : dans la matière (habiller) ; 5 et 6 : ciel et soleil ; 7 : miroir de l'eau ; 9 : poussière ; 4, 10, 11 et 12 : KwFX Cinéma. */
const Q = new URLSearchParams(location.search), $ = i => document.getElementById(i), borne = (v, a, b) => Math.max(a, Math.min(b, v));
const E = { pret: false, erreur: null, pause: Q.get('pause') === '1', images: 0, heure: Q.get('heure') ? +Q.get('heure') : 17.4, on: null, comp: Q.get('comparer') ? borne(+Q.get('comparer'), 0, 1) : null, tour: false, joue: 0, t: 0 };
const ETAPES = [
  ['Bruit procédural', 'Aucune couleur n’est unie : le bois, la terre et la pierre varient.'],
  ['Cartes de relief', 'Le grain des matières accroche la lumière.'],
  ['Rugosité', 'La tôle et les vitres brillent, pas la terre.'],
  ['Occlusion ambiante', 'De l’ombre là où les choses se touchent : sous le toit, au pied des murs.'],
  ['Ciel qui éclaire', 'Le ciel n’est plus un fond : il donne sa couleur aux ombres.'],
  ['Ombres douces', 'Le soleil découpe la varangue sur le sol.'],
  ['Reflet dans l’eau', 'Le bassin devient un miroir.'],
  ['Feuilles à contre-jour', 'La lumière traverse les feuilles.'],
  ['Particules', 'La poussière flotte dans l’air.'],
  ['Lumière volumétrique', 'Le soleil fait des rayons entre les arbres.'],
  ['Flou de mouvement', 'Le décor file quand la caméra bouge. À l’arrêt, il ne se voit pas : fais le tour.'],
  ['Étalonnage', 'Les couleurs sont accordées à l’heure : le jeu devient un film.']];
E.on = ETAPES.map((_, i) => i < (Q.get('etape') == null ? 12 : +Q.get('etape')));
let T, ren, sc, cam, ctrl, soleil, ciel, FILM, eau, poudre, SKY, env, jardin; const MATS = [];
const U = { uBruit: { value: 1 }, uRelief: { value: 1 }, uRug: { value: 1 }, uTrans: { value: 1 }, uSol: { value: null }, uSolC: { value: null } };

/* ---- la matière : bruit, relief, rugosité et contre-jour, chacun avec son interrupteur ---- */
const BRUIT = `varying vec3 vW; uniform float uBruit,uRelief,uRug,uTrans; uniform vec3 uSol,uSolC;
float fh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float fb(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fG=-1.;
float fg(vec3 p){return fb(p*1.3)*.4+fb(p*5.1)*.3+fb(p*19.)*.3;}
`;
function habiller(m, sorte) { /* sorte : 'dur', 'terre' ou 'feuille' */
  if (m.userData.film) return; m.userData.film = sorte; MATS.push(m); m.userData.rug0 = m.roughness; const av = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { if (av) av.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvW=(modelMatrix*w).xyz;}');
    const k = sorte === 'terre' ? ['.55', '.030'] : sorte === 'feuille' ? ['.30', '.0'] : ['.34', '.010'];
    s.fragmentShader = BRUIT + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\nfG=fg(vW); diffuseColor.rgb*=mix(1.,1.+(fG-.5)*2.*' + k[0] + ',uBruit);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(fG<0.){fG=fg(vW);diffuseColor.rgb*=mix(1.,1.+(fG-.5)*.6,uBruit);}roughnessFactor=mix(.95,clamp(roughnessFactor+(fG-.5)*.35,.08,1.),uRug);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=uRug;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{float d=length(vViewPosition),f=uRelief*(1.-smoothstep(9.,26.,d));if(f>0.&&' + k[1] + '>0.){float e=.012;vec3 q=vW;float a=fg(q);vec3 g=vec3(fg(q+vec3(e,0,0))-a,fg(q+vec3(0,e,0))-a,fg(q+vec3(0,0,e))-a)/e*' + k[1] + '*f;g=mat3(viewMatrix)*g;normal=normalize(normal-(g-normal*dot(g,normal)));}}')
      .replace('#include <opaque_fragment>', sorte === 'feuille' ? '{vec3 L=normalize((viewMatrix*vec4(uSol,0.)).xyz);float tr=pow(max(dot(normalize(vViewPosition),-L),0.),3.)*.9+.22*max(-dot(normal,L),0.);outgoingLight+=diffuseColor.rgb*vec3(1.25,1.2,.45)*uSolC*tr*uTrans;}\n#include <opaque_fragment>' : '#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'film-' + sorte; m.needsUpdate = true;
}
const soigner = (o, sorte) => o.traverse(x => { if (!x.isMesh) return; x.castShadow = x.receiveShadow = true; for (const m of [].concat(x.material)) if (m.isMeshStandardMaterial) habiller(m, sorte || (m.alphaTest > 0 || /feuil|palme|herbe|fleur/i.test(m.name) ? 'feuille' : 'dur')); });

/* ---- le lieu : une kour imaginée ---- */
async function lieu(q) {
  const sol = new T.Mesh(new T.CircleGeometry(60, 64).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#8d5a3a', roughness: .95 })); const trou = new T.Shape(); trou.absarc(0, 0, 60, 0, Math.PI * 2); const h = new T.Path(); h.moveTo(-4.2, -10.4); h.lineTo(4.2, -10.4); h.lineTo(4.2, -5.6); h.lineTo(-4.2, -5.6); trou.holes.push(h);
  sol.geometry.dispose(); sol.geometry = new T.ShapeGeometry(trou, 48).rotateX(-Math.PI / 2); habiller(sol.material, 'terre'); sol.receiveShadow = true; sc.add(sol);
  /* le bassin : quatre murets de basalte, des blocs taillés */
  const pierre = new T.MeshStandardMaterial({ color: '#55524f', roughness: .82 }); habiller(pierre, 'dur'); const blocs = []; const o = new T.Object3D();
  for (const [x0, z0, x1, z1] of [[-4.2, 5.6, 4.2, 5.6], [-4.2, 10.4, 4.2, 10.4], [-4.2, 5.6, -4.2, 10.4], [4.2, 5.6, 4.2, 10.4]]) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / .62); for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) { const f = (i + .5 + (c ? .25 : 0)) / n; if (f > 1) continue; const g = (i * .618 + c * .37) % 1; o.position.set(x0 + (x1 - x0) * f, c * .24 - .02, z0 + (z1 - z0) * f); o.rotation.y = (x0 === x1 ? Math.PI / 2 : 0) + (g - .5) * .05; o.scale.set(l / n * (.93 + g * .05), .235, .36 + g * .05); o.updateMatrix(); blocs.push(o.matrix.clone()); } }
  const mur = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), pierre, blocs.length); blocs.forEach((m, i) => mur.setMatrixAt(i, m)); mur.castShadow = mur.receiveShadow = true; sc.add(mur);
  const fond = new T.Mesh(new T.PlaneGeometry(8.4, 4.8).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#2b3a30' })); fond.position.set(0, -.5, 8); sc.add(fond);
  const { Reflector } = await import('three/addons/objects/Reflector.js');
  eau = new Reflector(new T.PlaneGeometry(8.4, 4.8), { textureWidth: [512, 1024, 1536][q], textureHeight: [512, 1024, 1536][q], clipBias: .002, multisample: q ? 4 : 0, shader: { name: 'EauFilm', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: { value: 0 }, uMir: { value: 1 }, uCiel: { value: new T.Color('#7fa6b8') } },
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 vP;varying vec3 vO;void main(){vP=textureMatrix*vec4(position,1.);vO=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D tDiffuse;uniform float uT,uMir;uniform vec3 uCiel;varying vec4 vP;varying vec3 vO;void main(){vec2 r=vec2(sin(vO.x*5.3+uT*.9)+sin(vO.z*8.7-uT*1.3+vO.x*2.),sin(vO.z*6.1+uT*1.1)+sin(vO.x*9.3+uT*.7-vO.z*3.))*.0016;vec3 v=normalize(cameraPosition-vO);float f=.06+.94*pow(1.-max(v.y,0.),4.);vec4 p=vP;p.xy+=r*p.w;vec3 m=texture2DProj(tDiffuse,p).rgb,e=vec3(.030,.060,.052);vec3 c=mix(vec3(.10,.30,.36),mix(e,m,clamp(f*1.25,0.,1.)),uMir);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' } });
  eau.rotation.x = -Math.PI / 2; eau.position.set(0, .16, 8); sc.add(eau);
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js'), L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
  const kaz = (await L.loadAsync('../kwfx-kaz-labo/blender/kaz-bois.glb')).scene; const J = []; kaz.traverse(x => { if (/^(jardin|anim_|rang_)/.test(x.name)) J.push(x); }); J.forEach(x => { x.visible = false; }); /* la kour du labo a ses propres plantes */ sc.add(kaz); kaz.updateMatrixWorld(true); const pl = [], pv = new T.Vector3(); kaz.traverse(x => { if (/^plante_/.test(x.name)) { x.getWorldPosition(pv); if (Math.abs(pv.x) < 5 && pv.z > 5 && pv.z < 11) pl.push(x); } }); pl.forEach(x => x.removeFromParent()); /* rien ne pousse dans le bassin */ E.kaz = new T.Box3().setFromObject(kaz);
  const R = KwFX_RESERVE.creer({ THREE: T, GLTFLoader, base: '../commun/reserve/' });
  try { (await R.habiller(kaz, { promener: false, fumee: false })).maj(.01); J.forEach(x => { x.visible = false; }); } catch (e) { console.warn('kaz', e); } soigner(kaz);
  const B = { bananier: [[-6.4, 0, 6.2, 1, .5], [-7.3, 0, 7.6, .9, 2.2], [6.3, 0, 9.6, 1.05, 4]], bougainvillier: [[7.2, 0, 4.6, 1, 2]], manguier: [[-13, 0, -6, 1.2, 1]], 'cocotier-jeune': [[11, 0, -5, 1.2, 1]], vacoa: [[-9.4, 0, 1.4, .95, 2]] };
  await Promise.all(Object.keys(B).map(async id => { try { const m = (await R.plante(id)).rang(B[id], q > 1 ? 'a' : 'b'); soigner(m, 'feuille'); sc.add(m); } catch (e) { console.warn(id, e); } }));
  try { const f = await R.foret(200, { fog: true }), F = []; for (let i = 0; i < 170; i++) { const a = i * 2.39996, r = 24 + 30 * ((i * .618 + .31) % 1); F.push([Math.sin(a) * r, 0, Math.cos(a) * r, ['tan-rouge', 'flamboyant', 'filao', 'tan-rouge', 'cocotier'][i % 5], .8 + .4 * ((i * .38) % 1), i * 2.4, .8 + .4 * ((i * .414) % 1)]); } f.poser(F.filter(p => !(p[2] > 0 && Math.abs(p[0]) < 11))); sc.add(jardin = f.objet); } catch (e) { console.warn('forêt', e); }
  /* la poussière dans l'air */
  const n = [250, 500, 900][q], P = new Float32Array(n * 3); for (let i = 0; i < n; i++) P.set([((i * .7548) % 1 - .5) * 26, .2 + ((i * .5698) % 1) * 5, ((i * .3247) % 1 - .5) * 26 + 3], i * 3);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); poudre = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: U.uSolC, uSol: U.uSol, uE: { value: 1 } }, vertexShader: 'uniform float uT,uE;varying float vA;uniform vec3 uSol;void main(){vec3 p=position;p+=vec3(sin(uT*.23+p.y*3.),sin(uT*.31+p.x*2.)*.5,cos(uT*.19+p.z*2.))*.35;vec4 m=modelViewMatrix*vec4(p,1.);vec3 v=normalize(m.xyz);vA=.10+.9*pow(max(dot(v,normalize((viewMatrix*vec4(uSol,0.)).xyz)),0.),4.);gl_Position=projectionMatrix*m;gl_PointSize=min(uE*(.6+fract(position.x*7.))*22./-m.z,7.);}', fragmentShader: 'uniform vec3 uC;varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(uC*smoothstep(.5,.0,d)*vA*.42,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); poudre.frustumCulled = false; sc.add(poudre);
}

/* ---- l'heure et les étapes ---- */
function heure() {
  const soir = E.heure > 15, el = soir ? 17 : 42, az = soir ? 138 : 60, p = new T.Vector3().setFromSphericalCoords(1, (90 - el) * Math.PI / 180, az * Math.PI / 180); /* le soir le soleil est derrière la kaz, face à nous */
  U.uSol.value.copy(p); U.uSolC.value.set(soir ? '#ffb066' : '#fff0d8'); soleil.color.set(soir ? '#ffb572' : '#fff1dc'); soleil.position.copy(p).multiplyScalar(40);
  const u = SKY.material.uniforms; u.turbidity.value = soir ? 5 : 3; u.rayleigh.value = soir ? 2.2 : 1.2; u.mieCoefficient.value = .004; u.mieDirectionalG.value = .8; u.sunPosition.value.copy(p);
  if (env) env.dispose(); E.uK.value = 1; const G = new T.PMREMGenerator(ren), s = new T.Scene(); s.add(SKY); SKY.visible = true; const sol = new T.Mesh(new T.CircleGeometry(400, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#5b4230' })); sol.position.y = -4; s.add(sol); env = G.fromScene(s, 0, .1, 1000); G.dispose(); sc.add(SKY); E.uK.value = soir ? .13 : .30; /* le ciel éclaire à pleine force mais se montre moins clair */
}
function poser() {
  const O = E.on, soir = E.heure > 15; U.uBruit.value = +O[0]; U.uRelief.value = +O[1]; U.uRug.value = +O[2]; U.uTrans.value = O[7] ? 1 : 0;
  sc.environment = O[4] ? env.texture : null; sc.environmentIntensity = soir ? .42 : .55; SKY.visible = O[4]; sc.background = O[4] ? null : new T.Color('#8fb6d6'); sc.fog.color.set(O[4] ? (soir ? '#c7ab9a' : '#b9cfdc') : '#8fb6d6'); ciel.intensity = O[4] ? (soir ? 1.5 : .5) : 2.6; ciel.color.set(O[4] ? (soir ? '#ffe3c8' : '#dce8ff') : '#ffffff'); ciel.groundColor.set(O[4] ? '#a06a48' : '#b9b0a6');
  soleil.intensity = O[4] ? (soir ? 4.6 : 3.6) : 2; soleil.castShadow = O[5]; for (const m of MATS) m.needsUpdate = m.userData.omb !== O[5] || (m.userData.omb = O[5], false); MATS.forEach(m => { m.userData.omb = O[5]; });
  eau.material.uniforms.uMir.value = O[6] ? 1 : 0; poudre.visible = O[8];
  if (FILM) { const k = O[11] ? .9 : .001; FILM.heure(E.heure); FILM.regler({ intensite: k, ao: O[3] ? 1.05 / k : 0, bloom: O[4] ? .22 / k : 0, rayons: O[9] ? (soir ? 1 : .6) / k : 0, mouvement: O[10] ? .9 : 0, vignette: O[11] ? .3 : 0, grain: O[11] ? .012 : 0 }); }
  ren.shadowMap.needsUpdate = true;
}
/* une image, avec les étapes demandées ; en comparaison, la même vue sans rien puis avec tout, de part et d'autre du trait */
function tirer() { if (FILM) FILM.rendre(); else ren.render(sc, cam); }
function dessiner(dt) {
  dt = dt || 0; E.t += dt; eau.material.uniforms.uT.value = E.t; poudre.material.uniforms.uT.value = E.t;
  if (E.tour) { const a = dt * .28, x = cam.position.x - ctrl.target.x, z = cam.position.z - ctrl.target.z; E.sens = E.sens || 1; const ang = Math.atan2(x, z); if (ang * E.sens > .62) E.sens = -E.sens; cam.position.x = ctrl.target.x + x * Math.cos(a * E.sens) + z * Math.sin(a * E.sens); cam.position.z = ctrl.target.z - x * Math.sin(a * E.sens) + z * Math.cos(a * E.sens); }
  ctrl.update(); if (cam.position.y < .35) { cam.position.y = .35; cam.lookAt(ctrl.target); }
  if (E.comp != null) { const s = ren.getSize(new T.Vector2()), garde = E.on, w = Math.round(s.x * E.comp); /* deux dessins entiers, l'un recouvert à droite du trait par l'autre */
    E.on = ETAPES.map(() => false); poser(); tirer(); copie(w, s); E.on = garde; poser(); tirer(); recoller(w, s); } else tirer();
  E.images++;
}
let cop, vit, vc; function copie(w, s) { const d = ren.getPixelRatio(), W = Math.floor(s.x * d), H = Math.floor(s.y * d); if (!cop || cop.image.width !== W || cop.image.height !== H) { if (cop) cop.dispose(); cop = new T.FramebufferTexture(W, H); } ren.copyFramebufferToTexture(cop); }
function recoller(w, s) { if (!vit) { vit = new T.Scene(); vc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); vit.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}' }))); } vit.children[0].material.uniforms.t.value = cop; const a = ren.autoClear; ren.autoClear = false; ren.setScissorTest(true); ren.setScissor(0, 0, w, s.y); ren.render(vit, vc); ren.setScissorTest(false); ren.autoClear = a; }

/* ---- les commandes ---- */
const nb = () => { let n = 0; while (n < 12 && E.on[n]) n++; return E.on.slice(n).some(Boolean) ? -1 : n; };
function dire(i) { const n = nb(); document.querySelectorAll('.etape').forEach((b, j) => { b.classList.toggle('fait', E.on[j]); b.setAttribute('aria-pressed', E.on[j]); }); if (n >= 0) $('rEtape').value = n; const k = i != null ? i : n - 1; $('bNom').textContent = E.comp != null ? 'Carton à gauche, film à droite' : k < 0 ? 'Le carton' : ETAPES[k][0]; $('bQuand').textContent = E.comp != null ? '' : k < 0 ? 'Des formes, des aplats' : 'Étape ' + (k + 1) + ' sur 12' + (E.on[k] ? '' : ', enlevée'); $('bDit').textContent = E.comp != null ? 'Glisse le trait.' : k < 0 ? 'Rien n’a encore été posé.' : ETAPES[k][1]; }
function aller(n) { E.on = ETAPES.map((_, i) => i < n); poser(); dire(); if (E.pause) dessiner(0); }
function comparer(v) { E.comp = v; $('comparer').hidden = v == null; $('bComp').setAttribute('aria-pressed', v != null); if (v != null) { $('comparer').style.left = v * 100 + '%'; $('comparer').setAttribute('aria-valuenow', Math.round(v * 100)); } if (E.pret) { poser(); dire(); if (E.pause) dessiner(0); } }
const stop = () => { clearInterval(E.joue); E.joue = 0; $('bJouer').textContent = '▶'; };
function brancher() {
  $('etapes').innerHTML = ETAPES.map((e, i) => `<button type="button" class="etape" data-i="${i}"><i>${i + 1}</i><span><b>${e[0]}</b><small>${e[1]}</small></span></button>`).join('');
  $('etapes').onclick = e => { const b = e.target.closest('[data-i]'); if (!b || !E.pret) return; stop(); const i = +b.dataset.i; E.on[i] = !E.on[i]; poser(); dire(i); if (E.pause) dessiner(0); };
  $('rEtape').oninput = () => { stop(); if (E.pret) aller(+$('rEtape').value); };
  $('bJouer').onclick = () => { if (E.joue) return stop(); comparer(null); aller(0); $('bJouer').textContent = '❚❚'; E.joue = setInterval(() => { const n = nb(); if (n >= 12) return stop(); aller(n + 1); }, 2200); };
  $('bComp').onclick = () => { stop(); comparer(E.comp == null ? .5 : null); }; $('bTourne').onclick = () => { E.tour = !E.tour; $('bTourne').setAttribute('aria-pressed', E.tour); };
  const c = $('comparer'); let tenu = false; c.onpointerdown = e => { tenu = true; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (tenu) { const r = $('scene').getBoundingClientRect(); comparer(borne((e.clientX - r.left) / r.width, .03, .97)); } }; c.onpointerup = c.onpointercancel = () => { tenu = false; }; c.onkeydown = e => { if (/^Arrow(Left|Right)$/.test(e.key)) comparer(borne(E.comp + (e.key === 'ArrowLeft' ? -.04 : .04), .03, .97)); };
  document.querySelectorAll('[data-heure]').forEach(b => { b.setAttribute('aria-pressed', +b.dataset.heure === E.heure); b.onclick = () => { E.heure = +b.dataset.heure; document.querySelectorAll('[data-heure]').forEach(x => x.setAttribute('aria-pressed', x === b)); if (E.pret) { heure(); poser(); if (E.pause) dessiner(0); } }; });
  $('code').textContent = "const film = KwFX_CINEMA.installer({ THREE, renderer, scene, camera, soleil,\n  adaptatif: false, niveauMax: 2,\n  ao: .95, aoFin: true, aoRayon: .5,   // 4. les creux\n  rayons: .6,                         // 10. la lumière dans l'air\n  mouvement: .6, mouvementNet: 4,     // 11. le décor file, le héros reste net\n  heure: 17.4, vignette: .2 });       // 12. l'étalonnage\n// dans la boucle, à la place de renderer.render(scene, camera) :\nfilm.rendre();";
  $('bCopier').onclick = async () => { try { await navigator.clipboard.writeText($('code').textContent); $('bCopier').textContent = 'Copié'; } catch (e) { getSelection().selectAllChildren($('code')); $('bCopier').textContent = 'Texte choisi, copie-le'; } };
}
function taille() { const s = $('scene'), w = s.clientWidth || 640, h = s.clientHeight || 400; ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 58 : 42; cam.updateProjectionMatrix(); }
const qual = () => { const v = Q.get('qualite'); if (v != null) return borne(+v || 0, 0, 2); const c = KwFX_NETTETE.coeurs(); return c <= 2 ? 0 : c <= 4 || Math.min(innerWidth, innerHeight) < 500 ? 1 : 2; };
(async () => {
  brancher(); T = await import('three'); const { OrbitControls } = await import('three/addons/controls/OrbitControls.js'), { Sky } = await import('three/addons/objects/Sky.js'), q = E.qualite = qual();
  ren = new T.WebGLRenderer({ canvas: $('c3'), antialias: true, powerPreference: 'high-performance' }); ren.setPixelRatio(KwFX_NETTETE.finesse([1, 1.5, 2][q])); ren.shadowMap.enabled = true; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = .62;
  sc = new T.Scene(); sc.fog = new T.Fog('#8fb6d6', 30, 130); cam = new T.PerspectiveCamera(42, 1.5, .1, 2000); U.uSol.value = new T.Vector3(0, 1, 0); U.uSolC.value = new T.Color('#fff');
  ciel = new T.HemisphereLight('#fff', '#bbb', 1); soleil = new T.DirectionalLight('#fff', 3); const m = [1024, 2048, 4096][q]; soleil.shadow.mapSize.set(m, m); Object.assign(soleil.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 90 }); soleil.shadow.bias = -.0004; soleil.shadow.normalBias = .04; soleil.shadow.radius = 3; sc.add(ciel, soleil, soleil.target);
  SKY = new Sky(); SKY.scale.setScalar(900); SKY.material.uniforms.uK = E.uK = { value: 1 }; SKY.material.fragmentShader = SKY.material.fragmentShader.replace('void main() {', 'uniform float uK;void main() {').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=min(gl_FragColor.rgb*uK,vec3(6.));\n#include <tonemapping_fragment>'); taille(); await lieu(q); heure();
  FILM = KwFX_CINEMA.installer({ THREE: T, renderer: ren, scene: sc, camera: cam, soleil, cielHDR: true, adaptatif: false, niveauMax: 2, exposition: ren.toneMappingExposure, aoFin: true, aoRayon: .5, aoLoin: 34, brume: 0, seuil: 1.6, intensite: .9 }); if (!FILM.regler || !FILM.actif) FILM = null;
  ctrl = new OrbitControls(cam, $('c3')); ctrl.enableDamping = true; ctrl.minDistance = 5; ctrl.maxDistance = 26; ctrl.maxPolarAngle = Math.PI * .5; cam.position.set(-4.6, 2.0, 15.6); ctrl.target.set(.2, 1.9, 1); ctrl.update();
  E.pret = true; poser(); comparer(E.comp); dire(); dessiner(0); dessiner(0); $('aide').textContent = 'Glisse pour tourner, pince pour approcher.'; setTimeout(() => $('aide').classList.add('vu'), 7000); new ResizeObserver(() => { taille(); if (E.pause) dessiner(0); }).observe($('scene'));
  let t = performance.now(); const N = KwFX_NETTETE.veiller(ren, { taille }); ren.setAnimationLoop(n => { if (E.pause || document.hidden) { t = n; return; } const ms = n - t; t = n; dessiner(borne(ms / 1000, 0, .1)); if (N && N.image && ms < 250) N.image(ms); });
})().catch(e => { E.erreur = String(e && e.message || e); console.error(e); $('aide').textContent = 'Le labo ne s’est pas ouvert : ' + E.erreur; });
window.KwFilmLabo = { pret: () => E.pret, erreur: () => E.erreur, etapes: ETAPES, aller, comparer, dessiner, enlever(i, on) { E.on[i] = !!on; poser(); dire(i); }, heure(h) { E.heure = h; heure(); poser(); }, etat: () => ({ on: E.on.slice(), heure: E.heure, comp: E.comp, qualite: E.qualite, film: !!FILM, images: E.images, triangles: ren ? ren.info.render.triangles : 0 }) };
