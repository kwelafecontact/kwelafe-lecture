/* Les bruits du labo : des bruitages d'ElevenLabs (abonnement payant), rangés par outils/vehicules-sons/ranger.py.
   Ce fichier dit quel véhicule fait quel bruit, pour l'atelier comme pour la conduite, et joue ceux de l'atelier. */
import { MOTEURS, cleDe, sonsDe, creerMoteurCouches } from './moteur.js';
const FAMILLE = { coupe: 'v8', supercar: 'v10', limousine: 'v8', benar: 'v8', bardzour: 'v10', dolomie: 'v8', kapnwar: 'v8', raid: 'diesel', autorail: 'diesel', kano: 'horsbord', barque: 'horsbord', vedette: 'horsbord', palangrier: 'diesel' };
/* la boucle du moteur, ou null quand rien ne tourne (bœufs, porteurs, pédales, câble, vapeur, remorques) */
export function moteur(v) { if (!v || v.attelage || v.pedale || v.cable || v.vapeur || v.sansMoteur) return null; if (v.air) return 'helico'; if (v.bateau) return 'horsbord'; if (v.moto) return 'moto'; return FAMILLE[v.base] || (v.famille === 'camions' || v.famille === 'champs' || /fourgon|pickup|fpt|ccf|car|depanneuse|benne|camion/.test(v.base) ? 'diesel' : 'petite'); }
/* l'avertisseur : [son, volume, vitesse, nom sur le bouton] */
export function avertisseur(v) { if (!v) return null; if (v.pedale) return ['cloche', .5, 1, 'Sonnette']; if (v.attelage === 'boeuf') return ['meugle', .8, 1, 'Faire meugler']; if (v.attelage || v.air || v.cable || v.bateau || v.sansMoteur) return null; if (v.vapeur) return ['sifflet', .6, 1, 'Sifflet']; return ['klaxon', .5, v.famille === 'camions' || /fpt|ccf|depanneuse|benne-|camion/.test(v.base) ? .72 : v.moto ? 1.3 : 1, 'Klaxon']; }
export function sirene(id, v) { if (!v || !v.gyro || v.ambre) return null; return /^(police|gendarmerie|montagne)/.test(id) ? 'police' : /^(ambulance|medecin|samu)$/.test(id) ? 'ambulance' : 'pompiers'; }
export const VOLUME_SIRENE = { police: .42, ambulance: .36, pompiers: .5 };

export function creerSonsAtelier() {
  let ac = null, bus, fiches = null, pret = null; const tampons = {}; let m = null, s = null, jeton = 0;
  function charger(n) { if (!tampons[n]) tampons[n] = fetch('sons/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => b && ac.decodeAudioData(b)).catch(() => null); return tampons[n]; }
  function ouvrir() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } bus = ac.createGain(); bus.gain.value = .6; bus.connect(ac.destination); pret = fetch('sons/sons.json').then(r => r.json()).then(j => { fiches = j; }).catch(() => { }); document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else ac.resume(); }); } if (ac.state === 'suspended') ac.resume(); return pret; }
  function source(b, vol, vit) { const q = ac.createBufferSource(), g = ac.createGain(); q.buffer = b; q.playbackRate.value = vit || 1; g.gain.value = vol; q.connect(g); g.connect(bus); return { q, g }; }
  async function coup(n, vol = .6, vit = 1) { const p = ouvrir(); if (!p) return; const b = await charger(n); if (b) source(b, vol, vit).q.start(); }
  async function boucle(n, vol, apres = 0, vit = 1) { const p = ouvrir(); if (!p) return null; const [, b] = await Promise.all([p, charger(n)]); if (!b || !fiches) return null; const o = source(b, 0, vit), L = fiches.boucles[n]; o.q.loop = true; o.q.loopStart = fiches.marge; o.q.loopEnd = fiches.marge + L.duree; o.q.start(0, fiches.marge); o.g.gain.setTargetAtTime(vol, ac.currentTime + apres, .12); o.vol = vol; o.vit = vit; return o; }
  function couper(o) { if (!o) return; o.g.gain.cancelScheduledValues(ac.currentTime); o.g.gain.setTargetAtTime(0, ac.currentTime, .08); setTimeout(() => { try { o.q.stop(); } catch (e) { } }, 500); }
  /* à l'arrêt, le moteur en couches : le ralenti, et au coup d'accélérateur une montée, un passage de rapport, puis le pied levé */
  let z = null;
  function eteindre() { if (!z) return; clearInterval(z.h); z.m.couper(); z = null; }
  function tourner(mc, reg, attente) {
    const de = ac.currentTime + attente, e = { regime: reg[0], charge: 0, rapport: 1 };
    z = { m: mc, coup: -9, h: setInterval(() => { const t = ac.currentTime; if (t < de) return; const u = t - z.coup, A = reg[3] - reg[0];
      if (u >= 0 && u < .9) { e.charge = 1; e.rapport = 1; e.regime = reg[0] + A * (.25 + .7 * u / .9); } else if (u >= .9 && u < 1.8) { e.charge = 1; e.rapport = 2; e.regime = reg[0] + A * (.62 + .3 * (u - .9) / .9); } else { e.charge = 0; e.regime = reg[0] + (e.regime - reg[0]) * .955; if (u > 5) e.rapport = 1; }
      mc.maj(e, t); }, 30) };
  }
  return {
    coup,
    /* allumer ou couper le moteur : le démarreur d'abord, puis le ralenti */
    async moteur(n, v, reg) { const t = ++jeton; couper(m); m = null; eteindre(); if (!n) return; const lourd = n === 'diesel', demarreur = n !== 'helico' && n !== 'horsbord'; if (demarreur) coup('demarre', .7, lourd ? .8 : 1); const vit = n === 'helico' ? 1 : n === 'diesel' ? .9 : .5; const d = reg && MOTEURS[cleDe(v, n)]; if (d) { const p = ouvrir(); if (!p) return; const noms = sonsDe(d), L = await Promise.all(noms.map(charger)); await p; if (t !== jeton || !fiches || L.some(b => !b)) return; const T = Object.fromEntries(noms.map((k, i) => [k, L[i]])); tourner(creerMoteurCouches(ac, bus, T, fiches, d, reg), reg, demarreur ? 1.3 : 0); return; } const o = await boucle(n, n === 'helico' ? .6 : .45, demarreur ? 1.5 : 0, vit); if (t !== jeton) couper(o); else m = o; },
    /* un coup d'accélérateur : le moteur monte puis retombe */
    gaz() { if (z) { z.coup = ac.currentTime; return; } if (!m) return; const t = ac.currentTime, p = m.q.playbackRate, g = m.g.gain; p.cancelScheduledValues(t); g.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(m.vit * 1.9, t + .55); p.setTargetAtTime(m.vit, t + .7, .35); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(m.vol * 1.5, t + .4); g.setTargetAtTime(m.vol, t + .7, .35); },
    async sirene(n) { couper(s); s = null; if (!n) return; const t = n, o = await boucle(n, VOLUME_SIRENE[n]); if (!o) return; if (s) couper(s); s = o; s.nom = t; },
    taire() { jeton++; couper(m); couper(s); m = s = null; eteindre(); },
    etat: () => ({ contexte: ac ? ac.state : null, couches: !!z, moteur: !!m || !!z, sirene: s ? s.nom : null })
  };
}
