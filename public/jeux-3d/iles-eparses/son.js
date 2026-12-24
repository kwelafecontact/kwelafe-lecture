/* Le son des îles Éparses, sur la carte et sous l'eau. Bruitages fabriqués (ElevenLabs), pas enregistrés sur place ; aucune voix.
 * Rien ne se charge ni ne joue avant un toucher ; page cachée ou arrêtée, silence. ?son=0 coupe.
 * window.KwSonEparses(bouton) rend { fond(nom, niveau), coup(nom, niveau, cote, hauteur), tic(), actif(), etat() }. */
window.KwSonEparses = function (bouton) {
  const SONS = {vagues:[0,125178],vent:[125178,112222],sternes:[237400,160287],fou1:[397687,7105],fou2:[404792,3970],recif:[408762,176378],nage:[585140,5433],broute:[590573,4179]};
  const Q = new URLSearchParams(location.search), E = { voulu: Q.get('son') !== '0', c: null, g: null, b: {}, fonds: {}, niveaux: {}, joues: {}, dernier: 0, dort: false, erreur: null };
  const ecrire = () => { if (!bouton) return; bouton.textContent = E.voulu ? 'Son : oui' : 'Son : non'; bouton.setAttribute('aria-pressed', E.voulu); };
  async function charger() {
    const b = await (await fetch('sons/eparses.mp3')).arrayBuffer();
    await Promise.all(Object.keys(SONS).map(async n => { E.b[n] = await E.c.decodeAudioData(b.slice(SONS[n][0], SONS[n][0] + SONS[n][1])); }));
  }
  function lancer() {
    if (!E.voulu) return; if (E.c) { if (E.c.state !== 'running') E.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { E.c = new C(); } catch (e) { return; }
    E.c.resume(); E.g = E.c.createGain(); E.g.gain.value = 0.8; E.g.connect(E.c.destination); E.dernier = performance.now();
    charger().catch(e => { E.erreur = String(e); console.warn('Son des îles absent', e); });
  }
  /* une nappe en boucle : deux lectures se relaient en fondu, le raccord ne s'entend pas */
  function nappe(n) {
    const c = E.c, B = E.b[n], g = c.createGain(), d = B.duration, f = Math.min(1.6, d / 5), F = { g, suite: 0 };
    g.gain.value = 0; g.connect(E.g);
    F.tour = t => { const s = c.createBufferSource(), v = c.createGain(); s.buffer = B; s.connect(v); v.connect(g); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(1, t + f); v.gain.setValueAtTime(1, t + d - f); v.gain.linearRampToValueAtTime(0, t + d); s.start(t); s.onended = () => v.disconnect(); F.suite = t + d - f; };
    F.tour(c.currentTime + 0.05); return F;
  }
  const api = {
    fond(n, v) {
      E.niveaux[n] = v; if (!E.c || !E.voulu || !E.b[n]) return;
      const F = E.fonds[n] || (v > 0.005 ? (E.fonds[n] = nappe(n)) : null); if (!F) return;
      F.g.gain.setTargetAtTime(v, E.c.currentTime, 0.3);
    },
    coup(n, v, cote, hauteur) {
      const c = E.c, B = E.b[n]; if (!c || !E.voulu || !B || c.state !== 'running' || v < 0.02) return false;
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = B; s.playbackRate.value = (hauteur || 1) * (0.95 + 0.1 * Math.random()); g.gain.value = v; s.connect(g); let q = g;
      if (c.createStereoPanner) { q = c.createStereoPanner(); q.pan.value = Math.max(-0.8, Math.min(0.8, cote || 0)); g.connect(q); }
      q.connect(E.g); s.onended = () => q.disconnect(); s.start(); E.joues[n] = (E.joues[n] || 0) + 1; return true;
    },
    /* à appeler à chaque image : relance les boucles et dit que la page vit */
    tic() {
      E.dernier = performance.now(); const c = E.c; if (!c || !E.voulu) return; if (E.dort && c.state === 'suspended') { E.dort = false; c.resume(); }
      Object.values(E.fonds).forEach(F => { if (c.currentTime > F.suite - 1) F.tour(Math.max(c.currentTime + 0.02, F.suite)); });
    },
    actif: () => !!E.c && E.voulu && E.c.state === 'running',
    etat: () => ({ voulu: E.voulu, contexte: E.c && E.c.state, charges: Object.keys(E.b), niveaux: { ...E.niveaux }, joues: { ...E.joues }, erreur: E.erreur })
  };
  if (bouton) bouton.addEventListener('click', () => { if (E.voulu && !E.c) { lancer(); return; } E.voulu = !E.voulu; ecrire(); if (E.voulu) lancer(); else if (E.c) E.c.suspend(); });
  ['pointerup', 'click', 'keydown'].forEach(n => document.addEventListener(n, e => { if (!bouton || !bouton.contains(e.target)) lancer(); }, { passive: true }));
  setInterval(() => { if (E.c && E.voulu && E.c.state === 'running' && (document.hidden || performance.now() - E.dernier > 1500)) { E.dort = true; E.c.suspend(); } }, 500);
  ecrire(); return api;
};
