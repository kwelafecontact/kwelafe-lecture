/* Les sons de la tournée : ceux du Studio (moteur et gravier du labo Véhicules, sonothèque du Directeur). Rien ne joue avant un toucher ; page cachée, silence. */
const borne = (x, a, b) => x < a ? a : x > b ? b : x, NOMS = ['moteur', 'boue', 'klaxon', 'ferme', 'foret', 'gue', 'splat', 'letchi', 'cote', 'canne', 'volcan', 'cascade', 'ville', 'vent', 'grill', 'plouf', 'cahot'], AMB = ['cote', 'canne', 'foret', 'volcan', 'cascade', 'ville', 'vent', 'grill'];
export function creerSons() {
  let ac = null, bus = null, actif = true; const S = {}, V = {}, dernier = {};
  function boucle(n, filtre) { const b = S[n]; if (!b) return null; const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = filtre || 9000; g.gain.value = 0; s.connect(f).connect(g).connect(bus); s.start(0, (n.length * .37) % 1 * b.duration); return { s, g, f }; }
  function eveiller() {
    if (ac) { if (ac.state === 'suspended' && actif) ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    bus = ac.createGain(); bus.gain.value = actif ? .8 : 0; bus.connect(ac.destination);
    Promise.all(NOMS.map(n => fetch('sons/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { S[n] = b; }).catch(e => console.warn('son', n, e.message)))).then(() => { V.moteur = boucle('moteur'); V.boue = boucle('boue', 5000); AMB.forEach(n => { V[n] = boucle(n); }); });
  }
  function coup(n, vol, vit, repos, grave) { if (!ac || !actif || !S[n]) return; const t = ac.currentTime; if (repos && t - (dernier[n] || -9) < repos) return; dernier[n] = t; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = S[n]; s.playbackRate.value = vit || 1; g.gain.value = vol; if (grave) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = grave; s.connect(f).connect(g).connect(bus); } else s.connect(g).connect(bus); s.start(); }
  /* le balai sur le verre mouillé : un souffle filtré qui monte puis redescend, et la butée (son fabriqué, aucun fichier) */
  let souffle = null;
  function essuie(T) {
    if (!ac || !actif) return;
    if (!souffle) { souffle = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = souffle.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    for (let k = 0; k < 2; k++) {
      const t = ac.currentTime + k * T / 2, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = souffle; f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(k ? 1900 : 800, t); f.frequency.exponentialRampToValueAtTime(k ? 800 : 1900, t + T / 2);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.11, t + T * .2); g.gain.linearRampToValueAtTime(0, t + T * .48);
      s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + T / 2);
    }
  }
  function maj(v, gaz, pluie, amb) {
    if (!ac || !V.moteur) return; const t = ac.currentTime, p = (a, x, k) => a.setTargetAtTime(x, t, k || .12);
    /* la boîte : le régime monte, retombe au rapport suivant */
    const r = v < 2.6 ? v / 2.6 : v < 12.2 ? .35 + ((v - 2.6) % 3.2) / 3.2 * .65 : v < 20 ? .45 + (v - 12.2) / 7.8 * .55 : .55 + borne((v - 20) / 11, 0, 1) * .4;
    p(V.moteur.s.playbackRate, .72 + r * .55 + gaz * .08); p(V.moteur.g.gain, .3 + gaz * .25 + r * .1);
    if (V.boue) { p(V.boue.g.gain, borne(v / 8, 0, 1) * .5); p(V.boue.s.playbackRate, .75 + v * .035); }
    for (const n of AMB) if (V[n]) p(V[n].g.gain, ((amb && amb[n]) || 0) * (pluie ? .4 : 1), 1.2);
  }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : actif && ac.resume(); });
  return { eveiller, coup, maj, essuie, basculer() { actif = !ac ? true : !actif; eveiller(); if (bus) bus.gain.value = actif ? .8 : 0; return actif; }, etat: () => ({ pret: !!V.moteur, charges: Object.keys(S).length }) };
}
