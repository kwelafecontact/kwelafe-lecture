// Test du module KwFX Monde 3D : node outils/tester-monde3d.mjs
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'jeux-3d', 'commun');
const M = await import(pathToFileURL(path.join(dir, 'kwelafe-fx-monde3d.js')).href);
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log('ÉCHEC', n); } };
// faux THREE minimal
const C = { fog_pars_vertex: '#ifdef USE_FOG\n\tvarying float vFogDepth;\n#endif', fog_vertex: '#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n#endif',
  fog_pars_fragment: '#ifdef USE_FOG\n\tvarying float vFogDepth;\n#endif',
  fog_fragment: 'float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );' };
class V3 { constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z} setFromMatrixPosition(m){this.x=m.x;this.y=m.y;this.z=m.z;return this} distanceToSquared(o){return (this.x-o.x)**2+(this.y-o.y)**2+(this.z-o.z)**2} }
const THREE = { ShaderChunk: C, FogExp2: class { constructor(c, d) { this.color = c; this.density = d; } }, Vector3: V3,
  LOD: class { constructor(){this.niveaux=[]} addLevel(o,d){this.niveaux.push([o,d])} } };
const scene = {};
M.brouillardHauteur(THREE, scene, { densite: 0.01, base: 2, decroissance: 0.05 });
t('FogExp2 posé', scene.fog.density === 0.01);
t('varying de hauteur (sommets)', C.fog_pars_vertex.includes('vFogWY'));
t('hauteur monde calculée', C.fog_vertex.includes('cameraPosition.y') && C.fog_vertex.includes('viewMatrix[ 1 ]'));
t('varying de hauteur (fragments)', C.fog_pars_fragment.includes('vFogWY'));
t('densité modulée par la hauteur', C.fog_fragment.includes('exp( - 0.050000') && C.fog_fragment.includes('2.000000'));
M.brouillardHauteur(THREE, scene, { densite: 0.01, decroissance: 0 });
t('décroissance 0 : puces d\'origine rétablies', !C.fog_fragment.includes('vFogWY') && !C.fog_vertex.includes('vFogWY'));
M.brouillardHauteur(THREE, scene, { decroissance: 0.1 }); M.brouillardHauteur(THREE, scene, { decroissance: 0.1 });
t('idempotent (pas de double remplacement)', (C.fog_pars_vertex.match(/vFogWY/g) || []).length === 1);
// version de three dont le texte du brouillard diffère (ex. « fogDepth ») : on ne touche à rien
const C2 = { fog_pars_vertex: 'varying float vFogDepth;', fog_vertex: 'vFogDepth = - mvPosition.z;', fog_pars_fragment: 'varying float vFogDepth;', fog_fragment: 'float fogFactor = 1.0 - exp( - fogDensity * fogDensity * fogDepth * fogDepth );' };
const copie = { ...C2 }, THREE2 = { ShaderChunk: C2, FogExp2: THREE.FogExp2 }, sc2 = {};
M.brouillardHauteur(THREE2, sc2, { decroissance: 0.1 });
t('texte inconnu : aucun chunk modifié', Object.keys(copie).every(k => C2[k] === copie[k]) && sc2.fog.userData.hauteur === false);
t('texte reconnu : drapeau hauteur posé', scene.fog.userData.hauteur === true);
// instances
const mk = n => ({ count: n, instanceMatrix: {}, set: [], setMatrixAt(i, m) { this.set[i] = m; } });
const det = mk(0), sim = mk(0), pos = [{x:0,y:0,z:5},{x:0,y:0,z:100},{x:0,y:0,z:42}];
const g = M.instancesParDistance(THREE, { detail: det, simple: sim, positions: pos, rayon: 40 });
let c = g.maj({ position: new V3(0,0,0) });
t('proche en détail, loin en simple (la bande de transition démarre en détail)', c.detail === 2 && c.simple === 1);
c = g.maj({ position: new V3(0,0,-30) });   // 42 est maintenant à 72 : bien au-delà du seuil, passe en simple
t('au-delà du seuil + marge : passe en simple', c.detail === 1 && c.simple === 2);
c = g.maj({ position: new V3(0,0,3) });     // 42 est à 39 : sous le seuil (40) mais dans la marge : reste en simple
t('hystérésis : pas de clignotement dans la marge', c.simple === 2);
const lod = M.creerLOD(THREE, [['b', 120], ['a', 0], ['c', 40]]);
t('LOD trié par distance', lod.niveaux.map(x => x[1]).join() === '0,40,120');
t('savoir : sujet monde3d', M.savoir.sujet === 'monde3d' && M.savoir.regles.length >= 4);
console.log(ko ? `${ko} échec(s), ${ok} réussis` : `${ok} tests réussis`); process.exit(ko ? 1 : 0);
