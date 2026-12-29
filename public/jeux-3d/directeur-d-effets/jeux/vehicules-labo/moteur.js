/* Le moteur en plusieurs couches, comme dans les jeux de course : trois régimes enregistrés (bruitages ElevenLabs) que l'on fond l'un dans l'autre,
   tous accordés sur la même courbe de hauteur ; la charge ouvre le son, le passage de rapport le coupe net, le lever de pied fait pétarader l'échappement.
   maj(etat, t) à chaque image : etat = { regime, charge, rapport } donné par KwFX_CONDUITE. */
/* les couches d'une famille : f0 = la hauteur à laquelle chaque enregistrement est accordé, lue sur son spectre */
const couches = (nom, f0, vols) => [[0, 0, 1500, 2800], [1500, 2800, 4000, 5200], [4000, 5200, 99999, 99999]].map((plage, i) => ({ son: nom + '-' + ['ral', 'mi', 'haut'][i], f0: f0[i], plage, vol: vols[i] }));
const courbe = (a, b, c, d) => [[800, a], [3000, b], [5000, c], [7600, d]];
const V8 = { courbe: courbe(95, 135, 195, 290), couches: couches('v8', [95, 126, 192], [1, .95, .72]), salve: 'salve', coups: ['petard1', 'petard2'], claque: 1, petards: { vol: 1, vit: 1 }, grave: 5, rage: 1 };
export const MOTEURS = {
  v8: V8,
  'v8-doux': Object.assign({}, V8, { claque: .25, petards: null, rage: .55, coups: [], salve: null }),   /* la limousine : le même V8, bien élevé */
  v10: { courbe: courbe(110, 150, 215, 320), couches: couches('v10', [114, 136, 285], [1, .95, .7]), salve: 'salve', coups: ['petard1', 'petard2'], claque: 1, petards: { vol: .9, vit: 1.28 }, grave: 3, rage: 1.1 },
  moto: { courbe: courbe(125, 175, 250, 390), couches: couches('moto', [132, 150, 300], [1, .95, .72]), salve: 'salve', coups: ['petard1', 'petard2'], claque: .8, petards: { vol: .55, vit: 1.55 }, grave: 1, rage: .9 },
  diesel: { courbe: courbe(100, 138, 180, 232), couches: couches('diesel', [131, 130, 135], [1, 1, .95]), salve: null, coups: ['air'], claque: .7, petards: null, grave: 6, rage: .7, air: 1 },
  petite: { courbe: courbe(102, 140, 192, 262), couches: couches('petite', [113, 117, 150], [1, .95, .85]), salve: null, coups: [], claque: .4, petards: null, grave: 2, rage: .55 }
};
export const cleDe = (v, n) => v && (v.base === 'limousine' || v.base === 'benar') ? 'v8-doux' : MOTEURS[n] ? n : null;
export const sonsDe = d => d.couches.map(c => c.son).concat(d.salve ? [d.salve] : [], d.coups);
export const tousLesSons = () => [...new Set(Object.values(MOTEURS).flatMap(sonsDe))];
const borne = (v, a, b) => v < a ? a : v > b ? b : v;
function hauteur(C, rpm) { if (rpm <= C[0][0]) return C[0][1] * rpm / C[0][0]; for (let i = 1; i < C.length; i++) if (rpm <= C[i][0]) { const [a, fa] = C[i - 1], [b, fb] = C[i]; return fa * Math.pow(fb / fa, (rpm - a) / (b - a)); } return C[C.length - 1][1]; }
/* la part d'une couche à ce régime, en fondu à puissance égale */
function part([a, b, c, d], r) { if (r >= b && r <= c) return 1; if (r <= a || r >= d) return 0; return Math.sin((r < b ? (r - a) / (b - a) : (d - r) / (d - c)) * Math.PI / 2); }
/* reg : les régimes du véhicule [ralenti, , , maxi] ; chaque moteur est ramené à la même échelle, de 800 à 7600 */
export function creerMoteurCouches(ac, sortie, tampons, fiches, d, reg = [800, 0, 0, 7600]) {
  const somme = ac.createGain(), attaque = ac.createGain(), sat = ac.createWaveShaper(), grave = ac.createBiquadFilter(), haut = ac.createBiquadFilter(), coupure = ac.createGain(), vol = ac.createGain();
  const k = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; k[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); }
  sat.curve = k; sat.oversample = '2x'; attaque.gain.value = 1.3; grave.type = 'peaking'; grave.frequency.value = 110; grave.Q.value = .9; grave.gain.value = d.grave; haut.type = 'lowpass'; haut.frequency.value = 3000; vol.gain.value = 0;
  somme.connect(attaque); attaque.connect(sat); sat.connect(grave); grave.connect(haut); haut.connect(coupure); coupure.connect(vol); vol.connect(sortie);
  const voix = d.couches.map(c => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = tampons[c.son]; s.loop = true; s.loopStart = fiches.marge; s.loopEnd = fiches.marge + fiches.boucles[c.son].duree; g.gain.value = 0; s.connect(g); g.connect(somme); s.start(0, fiches.marge); return { s, g, c }; });
  let avant = null, leve = -9, prochain = 0, n = 0;
  function coup(nom, t, v, vit) { if (!tampons[nom]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = tampons[nom]; s.playbackRate.value = vit; g.gain.value = v; s.connect(g); g.connect(sortie); s.start(t); }
  return {
    maj(e, t = ac.currentTime) {
      const r = 800 + borne((e.regime - reg[0]) / (reg[3] - reg[0]), 0, 1.05) * 6800, ch = borne(e.charge, 0, 1), f = hauteur(d.courbe, r), x = borne((r - 800) / 6400, 0, 1);
      for (const q of voix) { q.s.playbackRate.setTargetAtTime(borne(f / q.c.f0, .4, 2), t, .025); q.g.gain.setTargetAtTime(part(q.c.plage, r) * q.c.vol, t, .04); }
      vol.gain.setTargetAtTime(.2 + .26 * ch + .12 * x * ch, t, .05); attaque.gain.setTargetAtTime(.8 + 1.5 * ch * d.rage, t, .05); haut.frequency.setTargetAtTime(1300 + 2200 * x + 8500 * ch * (.5 + .5 * x), t, .06);
      if (avant) {
        /* on monte un rapport pied au plancher : le son coupe net, l'échappement claque */
        if (e.rapport > avant.rapport && ch > .5) { const creux = 1 - .82 * d.claque; coupure.gain.cancelScheduledValues(t); coupure.gain.setValueAtTime(1, t); coupure.gain.linearRampToValueAtTime(creux, t + .012); coupure.gain.setValueAtTime(creux, t + .07); coupure.gain.linearRampToValueAtTime(1 + .25 * d.claque, t + .1); coupure.gain.linearRampToValueAtTime(1, t + .26); if (d.air) coup('air', t + .08, .3, 1); else if (d.petards) coup(d.coups[n++ % d.coups.length], t + .06, .5 * d.petards.vol, d.petards.vit * (.95 + .1 * ((n * .618) % 1))); }
        /* le pied se lève dans les tours : la salve, puis quelques claquements */
        if (d.petards && avant.charge > .6 && ch < .15 && r > 3800 && t - leve > 1.2) { leve = t; prochain = t + .7; coup(d.salve, t + .08, .65 * d.petards.vol, d.petards.vit); }
        if (d.petards && ch < .15 && t > prochain && t - leve < 2.6 && r > 2600) { n++; coup(d.coups[n % d.coups.length], t, (.2 + .25 * ((n * .618) % 1)) * d.petards.vol, d.petards.vit * (.85 + .35 * ((n * .7549) % 1))); prochain = t + .12 + .4 * ((n * .618) % 1); }
      }
      avant = { rapport: e.rapport, charge: ch };
    },
    couper(t = ac.currentTime) { vol.gain.setTargetAtTime(0, t, .12); setTimeout(() => voix.forEach(q => { try { q.s.stop(); } catch (er) { } }), 700); }
  };
}
