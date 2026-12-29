/* Le son à bord : l'air et les moteurs, les volets, le train, le toucher des roues, le carillon et les annonces d'Air Kwélafé (compagnie inventée).
 * Fichier et places : outils/aeroport-sons/ranger.py. Les voix sont fabriquées. Le déroulé (Deroule) est du calcul pur, testé sous Node ; le sous-titre suit le même temps que la voix, son coupé compris. */
export const PLACES = /*<places>*/{"ding":[0.1,1.5],"dong":[1.72,2.05],"volets":[3.89,8.0],"train":[12.01,8.0],"touche":[20.13,14.0],"pilote":[34.25,26.88],"accueil":[61.25,12.96],"h0":[74.33,6.0],"h1":[80.45,6.16],"h2":[86.73,6.96],"h3":[93.81,6.32],"merci":[100.25,14.48],"moteur":[115.0,12.9963,1],"air":[128.4163,9.0,1]}/*</places>*/;
/* [début, fin, texte], en secondes : relevé sur les prises. Température et heure suivent l'heure choisie dans le labo (repères, pas un relevé météo). */
export const ANNONCES = {
  pilote: ['Commandant de bord', [[0, 3.1, 'Mesdames et messieurs, ici votre commandant de bord.'], [3.1, 5.62, 'Nous sommes en descente vers l\'île de La Réunion.'], [5.62, 13.06, 'À droite, la Route du Littoral et son viaduc posé sur la mer, puis Saint-Denis, au pied des montagnes.'], [13.06, 19.86, 'Vent d\'est, ciel dégagé : nous nous poserons dans quelques minutes à l\'aéroport Roland-Garros.'], [19.86, 24, 'Au nom de l\'équipage d\'Air Kwélafé, je vous remercie de votre confiance.'], [24, 27, 'Personnel de cabine, préparez-vous pour l\'atterrissage.']]],
  accueil: ['Hôtesse', [[0, 2.8, 'Mesdames et messieurs, bienvenue à La Réunion !'], [2.8, 5.64, 'Nous venons de nous poser à l\'aéroport Roland-Garros.'], [5.64, 13, 'Restez assis, ceinture attachée, jusqu\'à l\'arrêt complet de l\'appareil et l\'extinction du signal lumineux.']]],
  h0: ['Hôtesse', [[0, 6.1, 'Il est neuf heures, heure locale. Le ciel est clair, et il fait 25 degrés dehors.']]],
  h1: ['Hôtesse', [[0, 6.3, 'Il est midi, heure locale. Le soleil est haut, et il fait 29 degrés dehors.']]],
  h2: ['Hôtesse', [[0, 7.1, 'Il est dix-huit heures, heure locale. Le soleil se couche sur la mer, et il fait 26 degrés dehors.']]],
  h3: ['Hôtesse', [[0, 6.4, 'Il est vingt et une heures, heure locale. La nuit est claire, et il fait 24 degrés dehors.']]],
  merci: ['Hôtesse', [[0, 6.6, 'En ouvrant les coffres, attention aux objets qui pourraient tomber, et n\'oubliez rien à votre place.'], [6.6, 10.5, 'Tout l\'équipage d\'Air Kwélafé vous remercie d\'avoir choisi notre compagnie.'], [10.5, 14.6, 'Nous espérons vous revoir très bientôt à bord. Bon séjour à La Réunion !']]]
};
/* Le bruit d'une cabine en dB(A) : mesures publiées sur un A330 (HAW Hambourg, J. Plaumann) : 68,7 au roulage, 75,7 au décollage, 71,3 en croisière, 72,9 à l'atterrissage. Au poste : repère. */
export const BRUIT = { roulage: 68.7, decollage: 75.7, croisiere: 71.3, atterrissage: 72.9, poste: 62 };
export function bruit(a) { return ['escale', 'attente'].includes(a.phase) ? BRUIT.poste : ['decollage', 'montee'].includes(a.phase) ? BRUIT.decollage : a.phase === 'finale' ? BRUIT.croisiere + (BRUIT.atterrissage - BRUIT.croisiere) * Math.min(1, Math.max(0, (13000 - a.dist) / 9000)) : a.phase === 'freinage' ? BRUIT.atterrissage + 3 * (a.inverse || 0) : BRUIT.roulage; }
export const force = dB => Math.pow(10, (dB - BRUIT.decollage) / 20);
/* Ce qu'on entend et quand. maj(dt réel, avion, heure 0..3) rend la liste des bruits à lancer maintenant ; les annonces font la queue. */
export class Deroule {
  constructor() { this.id = null; this.repartir(); }
  repartir() { this.fait = {}; this.file = []; this.cours = null; this.pause = 0; this.vu = null; }
  maj(dt, a, hi) {
    if (a.id !== this.id) { this.id = a.id; this.repartir(); }
    const o = [], f = this.fait, une = (k, si) => si && !f[k] && (f[k] = true), dit = (...l) => this.file.push(...l);
    if (a.phase === 'finale') {
      if (une('pilote', a.dist < 13000 && a.dist > 5600)) dit('ding', 'pilote');
      const v = this.vu; if (v && v.p === 'finale') { if (a.volets > v.v + 1e-5) une('v' + (a.volets > .72 ? 2 : 1), 1) && o.push('volets'); if (a.train > v.t + 1e-5 && une('train', 1)) o.push('train'); }
      if (une('bas', a.dist < 3300 && a.dist > 900)) dit('dong');
    }
    if (this.vu && this.vu.p === 'finale' && a.phase === 'freinage' && une('touche', 1)) { o.push('touche'); this.file.length = 0; }
    if (a.phase === 'roulage' && a.t > 3 && une('accueil', f.touche || a.d < a.dPiste + 900)) dit('dong', 'accueil', 'h' + hi, 'merci');
    if (a.phase === 'escale' && this.vu && this.vu.p === 'roulage' && une('poste', 1)) dit('dong');
    this.vu = { p: a.phase, v: a.volets, t: a.train };
    if (this.cours) { this.cours.t += dt; if (this.cours.t >= this.cours.d) { this.pause = ANNONCES[this.cours.n] ? .7 : .05; this.cours = null; } } else if (this.pause > 0) this.pause -= dt;
    if (!this.cours && this.pause <= 0 && this.file.length) { const n = this.file.shift(); this.cours = { n, t: 0, d: ANNONCES[n] ? PLACES[n][1] : .9 }; o.push(n); }
    return o;
  }
  get voix() { return !!(this.cours && ANNONCES[this.cours.n]); }
  get texte() { if (!this.voix) return ''; const [q, l] = ANNONCES[this.cours.n], p = l.find(p => this.cours.t < p[1]) || l[l.length - 1]; return q + ' : « ' + p[2] + ' »'; }
}
/* Le lecteur : un seul fichier, une table. `sortie` est réglée par la page (0 = coupé). */
export class Lecteur {
  constructor(ac, tampon) { this.ac = ac; this.b = tampon; this.out = ac.createGain(); this.out.gain.value = 0; this.out.connect(ac.destination); this.lit = ac.createGain(); this.lit.connect(this.out); this.sources = new Set(); this.L = {}; for (const n of ['moteur', 'air']) { const s = ac.createBufferSource(), g = ac.createGain(), [a, d] = PLACES[n]; s.buffer = tampon; s.loop = true; s.loopStart = a; s.loopEnd = a + d; g.gain.value = 0; s.connect(g).connect(this.lit); s.start(0, a); this.L[n] = { g: g.gain, r: s.playbackRate }; } }
  jouer(n, depuis) { const [a, d] = PLACES[n], q = depuis || 0; if (q >= d - .05) return; const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = this.b; g.gain.value = ANNONCES[n] ? 1.35 : n === 'volets' ? .55 : n === 'ding' || n === 'dong' ? .5 : 1; s.connect(g).connect(ANNONCES[n] ? this.out : this.lit); s.start(0, a + q, d - q); this.sources.add(s); s.onended = () => this.sources.delete(s); }
  taire() { for (const s of this.sources) try { s.stop(); } catch (e) { /* déjà fini */ } this.sources.clear(); }
  regler(a, oui, voix) { const c = this.ac.currentTime, R = (p, v, k) => p.setTargetAtTime(v, c, k || .25), F = force(bruit(a)), g = a.regime || 0; R(this.out.gain, oui ? 1 : 0, .15); R(this.lit.gain, voix ? .55 : 1, .3); R(this.L.air.g, F * 1.1); R(this.L.moteur.g, F * (.45 + 1.1 * g + .6 * (a.inverse || 0))); R(this.L.moteur.r, .84 + .34 * g, .8); }
}
