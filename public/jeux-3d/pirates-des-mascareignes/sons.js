/* Sons ElevenLabs (effets sonores v3) de Pirates des Mascareignes : canon, plouf, pièces, voile, ancre, récif,
   bouteille, fanfare, houle. Chargés à la demande, jamais de voix, jamais de son sans geste du joueur. */
export function creerSons(base, actif) {
  const NOMS = ['canon', 'plouf', 'pieces', 'voile', 'ancre', 'recif', 'bouteille', 'fanfare', 'houle'];
  let ctx = null, bus = null; const buf = {}, charge = {}; let houle = null;
  function init() {
    if (ctx) return ctx; try { const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC(); bus = ctx.createGain(); bus.gain.value = 1; bus.connect(ctx.destination); } catch (e) { ctx = null; } return ctx;
  }
  function charger(n) {
    if (buf[n] || charge[n] || !init()) return charge[n] || Promise.resolve();
    return charge[n] = fetch(base + n + '.mp3').then(r => r.arrayBuffer()).then(a => new Promise((ok, ko) => ctx.decodeAudioData(a, ok, ko))).then(b => { buf[n] = b; }).catch(() => {});
  }
  function jouer(n, vol, varier) {
    if (!actif() || !NOMS.includes(n) || !init()) return false;
    if (ctx.state === 'suspended') ctx.resume();
    if (!buf[n]) { charger(n); return false; }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; g.gain.value = vol == null ? 0.6 : vol;
    if (varier !== false) s.playbackRate.value = 0.94 + Math.random() * 0.12;
    s.connect(g); g.connect(bus); s.start(); return true;
  }
  function ambiance(on) {
    if (!init()) return;
    if (!on) { if (houle) { try { houle.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); houle.s.stop(ctx.currentTime + 1.5); } catch (e) {} houle = null; } return; }
    if (houle || !actif()) return;
    charger('houle').then(() => { if (houle || !buf.houle) return; if (ctx.state === 'suspended') ctx.resume(); const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf.houle; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(0.16, ctx.currentTime, 1.2); s.connect(g); g.connect(bus); s.start(); houle = { s, g }; });
  }
  const precharger = () => NOMS.forEach(charger);
  return { jouer, ambiance, precharger, NOMS };
}
