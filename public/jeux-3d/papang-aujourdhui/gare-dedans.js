// Entrer dans la gare de Saint-Denis pour prendre le Ti train (27 déc. 2026, demande de KWélafé) : hall, guichet, bagages, chef de gare, salles d'attente, puis le quai.
// La visite elle-même vient du labo (gare/interieur.js, copié par outils/papang-aujourdhui/ranger_gare.cjs). Ici : la porte, le billet, le train que l'on voit arriver par les portes.
// C'est la gare d'aujourd'hui, remise en service pour la balade : aucun retour dans le passé. Même façon de marcher et mêmes gestes que la kaz. ?dedans=0 le retire.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { paquet } from './lib/octets.js';
import { defiltrer } from './lib/defiltrer.js';
import { creerInterieur } from './gare/interieur.js';
const X0 = -.8, Z0 = 4.5, TOUR = Math.PI / 180; // milieu de la façade et angle du bâtiment, comme outils/gare-blender/gare2026.py
export function creerGareDedans({ GR, sc, cam, E, sol, info, fiche, jouer, garde, ui }) {
  const base = new T.Group(); base.name = 'gare-dedans'; base.matrixAutoUpdate = false; base.matrix.copy(GR.MAT).multiply(new T.Matrix4().makeTranslation(X0, 0, Z0)).multiply(new T.Matrix4().makeRotationY(-TOUR)); sc.add(base);
  async function lire() { const d = await paquet('gare/interieur.png'), n = d.getUint32(0, true), o = d.byteOffset + 4, t = JSON.parse(new TextDecoder().decode(new Uint8Array(d.buffer, o, n))), R = {}; for (const k in t) R[k] = new Uint8Array(d.buffer, o + n + t[k][0], t[k][1]); const m = defiltrer(R.glb); return { glb: m.slice().buffer, jour: new Blob([R.jour], { type: 'image/jpeg' }), nuit: new Blob([R.nuit], { type: 'image/jpeg' }), plan: JSON.parse(new TextDecoder().decode(R.plan)) }; }
  const I = creerInterieur({ THREE: T, GLTFLoader, parent: base, unite: .001, ligne: GR.J, lire }), vus = new Set(garde.lire('papAuj_gare', [])), inv = new T.Matrix4(), v = new T.Vector3();
  const S = { dedans: false, billet: false, poinconne: false, occupe: false }; let hN = 0, cH = 0, sortie = null;
  const loc = (x, z) => { inv.copy(base.matrix).invert(); v.set(x, 0, z).applyMatrix4(inv); return [v.x, v.z]; }, monde = (a, b) => { v.set(a, 0, b).applyMatrix4(base.matrix); return [v.x, v.z]; };
  // de quel côté est-on, dehors ? sur le trottoir de la rue ou sur la terrasse du quai
  const cote = (x, z) => { const [a, b] = loc(x, z); return Math.abs(a) < 13 && b > -1.1 && b < 16 ? 'rue' : a > -7.7 && a < 7.6 && b < -8.4 && b > -15.6 ? 'quai' : null; };
  // le bâtiment vu de dehors s'efface quand on est dedans ; la terrasse, rangée après lui dans le modèle, reste
  const batiment = vu => { const m = GR.essai.PLA && GR.essai.PLA[0][0]; if (m) m.geometry.setDrawRange(vu ? 0 : I.plan.batiment, Infinity); };
  const teinte = new T.Color(1, 1, 1), heure = nu => { hN = nu; if (!I.plan) return; if (nu > .9) teinte.setRGB(1, 1, 1); else if (nu > .2) teinte.setRGB(1, .84, .68); else teinte.setRGB(1, 1, 1); I.eclairer(nu > .9, teinte); };
  function suivre() { const [x, z] = monde(I.J.a, I.J.b); E.x = x; E.z = z; E.y = base.matrix.elements[13] + (I.plan.sol) / 1000; const [p, q] = monde(I.J.a + Math.sin(I.J.cap), I.J.b + Math.cos(I.J.cap)); E.cap = Math.atan2(p - x, q - z); E.tangage = E.roulis = 0; }
  async function entrer() {
    if (S.dedans || S.occupe) return false; const c = cote(E.x, E.z) || 'rue'; S.occupe = true; try { if (!I.plan) info('On ouvre les portes de la gare…'); await I.charger(); } catch (e) { S.occupe = false; console.warn('intérieur de la gare', e); info('La porte ne s’ouvre pas. Vérifie la connexion et réessaie.'); return false; }
    S.occupe = false; S.dedans = true; sortie = null; I.placer(c); heure(hN); batiment(false); I.G.visible = true; suivre(); ui(true); etat();
    if (!garde.lire('papAuj_gareVue', false)) { garde.ecrire('papAuj_gareVue', true); fiche('L’intérieur de la gare', 'Les cinq pièces sont celles que cite le ministère de la Culture. Aucune photo des salles n’a été trouvée : leur place, leurs meubles et leurs couleurs sont imaginés. Le guichet est à gauche.'); } else info(c === 'rue' ? 'Le guichet est à gauche, le quai est en face.' : 'Le hall de la gare. La ville est en face.'); return true;
  }
  // sortir par la rue ou par le quai ; on se retrouve devant la porte que l'on a passée
  function sortir(vers) { if (!S.dedans) return; const c = typeof vers === 'string' ? vers : -I.J.b > 4.7 ? 'quai' : 'rue', a = c === 'quai' ? Math.max(.6, Math.min(6, I.J.a)) : Math.max(-6, Math.min(6, I.J.a)); /* là où la caméra, 4,3 m derrière, n'est ni sous la dalle du quai ni sous l'auvent */ S.dedans = false; I.G.visible = false; batiment(true); I.liberer(); const [x, z] = monde(a, c === 'quai' ? -14 : 1.2), [p, q] = c === 'quai' ? monde(a, -24) : monde(a + 10, 1.2); E.x = x; E.z = z; E.y = sol(x, z); E.cap = Math.atan2(p - x, q - z); cam.fov = cam.aspect < 1 ? 72 : 60; cam.near = .00035; cam.updateProjectionMatrix(); ui(false); return c; }
  const train = () => { const L = GR.essai.L, e = L ? L.etat : 'loin'; return e === 'la' ? 'À quai' : e === 'loin' ? S.billet && GR.voie ? 'En route' : 'Au dépôt' : 'En route'; };
  let av = ''; function etat() { const t = train(); I.ecrire(t); if (t !== av) { if (t === 'À quai' && av && S.dedans) { GR.sonner('cloche', .5); info('Le Ti train est à quai. Passe les portes du fond, côté mer.'); } av = t; } }
  function billet() { if (!GR.essai.ligne()) { fiche('Pas de train aujourd’hui', 'La version légère du jeu n’a pas de véhicules, donc pas de Ti train. La gare se visite quand même.'); return; } const n = garde.lire('papAuj_billets', 0) + 1; garde.ecrire('papAuj_billets', n); S.billet = true; S.poinconne = false; jouer('bonus'); const d = new Date(Date.now() + 4 * 36e5); fiche('Billet n° ' + String(n).padStart(4, '0'), 'Saint-Denis, le tunnel, le pont de la Jamaïque et retour. ' + d.getUTCDate() + '/' + (d.getUTCMonth() + 1) + '/' + d.getUTCFullYear() + '. Gratuit. ' + (GR.essai.L && GR.essai.L.etat === 'la' ? 'Le train est à quai.' : 'Le train arrive : passe ton billet au composteur rouge, près des portes du quai.')); if (!GR.essai.L || GR.essai.L.etat === 'loin') GR.appeler(); etat(); }
  function poinconner() { S.poinconne = true; GR.sonner('joint1', .7); info('Clac ! Ton billet est percé. Bon voyage.'); }
  // le bouton jaune : une seule action à la fois, la plus utile là où l'on est
  const offre = () => !S.dedans ? null : I.pres('guichet') && !S.billet ? 'billet' : I.pres('composteur') && S.billet && !S.poinconne ? 'poinconner' : I.pres('quai') && train() === 'À quai' ? 'train' : null, TXT = { billet: 'Prendre un billet', poinconner: 'Percer le billet', train: 'Monter dans le train' };
  function agir() { const o = offre(); if (o === 'billet') billet(); else if (o === 'poinconner') poinconner(); return o; }
  return { I, S, G: I.G, heure, entrer, sortir, offre, agir, TXT, cote, train, loc, monde,
    get dedans() { return S.dedans; }, devantPorte: (x, z) => cote(x, z) !== null && Math.abs(E.y - sol(x, z)) < .003, monte() { S.billet = S.poinconne = false; },
    avancer(dt, t, a, vite) { const c = I.avancer(dt, t, a, vite); suivre(); I.heure(); if (cH++ % 10 === 0) etat(); if (c) sortie = c; },
    // on passe une porte : le jeu le fait entre deux images, pas au milieu du pas
    passer() { if (S.dedans && sortie) { const c = sortie; sortie = null; sortir(c); return c; } return null; },
    regarder: I.regarder, camera() { I.camera(cam); const f = cam.aspect < 1 ? 78 : 64; if (cam.near !== .00012 || cam.fov !== f) { cam.near = .00012; cam.fov = f; cam.updateProjectionMatrix(); } },
    toucher(px, py) { const id = I.toucher(cam, px / innerWidth, py / innerHeight); if (!id) return false; if (id === 'guichet' && !S.billet && GR.essai.ligne()) { billet(); return true; } if (id === 'composteur' && S.billet && !S.poinconne) { poinconner(); return true; } if (id === 'cloche') GR.sonner('cloche', .6); const neuf = !vus.has(id); if (neuf) { vus.add(id); garde.ecrire('papAuj_gare', [...vus]); jouer('bonus'); } const [t, x] = I.FICHES[id]; fiche(t, x); return true; },
    piece: I.piece, compte: () => vus.size, total: () => Object.keys(I.FICHES).length };
}
