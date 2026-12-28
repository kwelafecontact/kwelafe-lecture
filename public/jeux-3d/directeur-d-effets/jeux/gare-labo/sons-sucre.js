/* Les sons du chemin du sucre. Un seul fichier de bruitages, sons/sucre.mp3, fabriqué par outils/sucre-sons/ranger.py ; le train a les siens (sons-train.js).
   Rien n'est joué au hasard : un pas sonne quand le pied se pose, un sac quand il touche la pile, une rame quand la pelle entre dans l'eau, un sabot quand il se pose, la poulie quand la corde bouge.
   Repères, pas des relevés : volumes et distances. Bruitages fabriqués, aucune voix. */
const PLACES = /*<places>*/{"pas1":[0.1,0.34],"pas2":[0.56,0.34],"pas3":[1.02,0.34],"pas4":[1.48,0.34],"sac1":[1.94,0.62],"sac2":[2.68,0.62],"sac3":[3.42,0.62],"planche1":[4.16,0.7],"planche2":[4.98,0.7],"planche3":[5.8,0.7],"sabot1":[6.6199,0.3],"sabot2":[7.0399,0.3],"sabot3":[7.4599,0.3],"sabot4":[7.8799,0.3],"essieu1":[8.2999,1.0],"essieu2":[9.4199,1.0],"essieu3":[10.5399,1.0],"essieu4":[11.6599,1.0],"rame1":[12.7799,1.45],"rame2":[14.3499,1.45],"rame3":[15.9199,1.45],"rame4":[17.4899,1.45],"tolet1":[19.0599,0.4],"tolet2":[19.5799,0.4],"tresse":[20.0999,0.8],"bef":[21.0199,1.8713],"roues":[23.1612,8.6,1],"poulie":[32.1812,5.6,1],"coque":[38.2012,11.6,1],"mer":[50.2212,14.0,1],"clapot":[64.6412,7.6,1]}/*</places>*/;
const h1 = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, VAR = { pas: 4, sac: 3, planche: 3, sabot: 4, essieu: 4, rame: 4, tolet: 2 };
export function creerSonsSucre({ adresse = 'sons/sucre.mp3', actif = () => true } = {}) {
  let ac = null, buf = null, B = null, demande = null, n_ = 0, journal = null; const M = new Map(), S = { get pret() { return !!buf; }, get ac() { return ac; }, places: PLACES, noter(j) { journal = j; } };
  function monter() {
    const g = v => { const x = ac.createGain(); x.gain.value = v; return x; }, comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 3.5; comp.attack.value = .004; comp.release.value = .18; const tout = g(.9), nappe = g(0); nappe.connect(tout); tout.connect(comp); comp.connect(ac.destination); B = { tout, nappe, L: {} };
    for (const [k, p] of Object.entries(PLACES)) if (p[2]) { const q = ac.createBufferSource(), x = g(0); q.buffer = buf; q.loop = true; q.loopStart = p[0]; q.loopEnd = p[0] + p[1]; q.connect(x); x.connect(nappe); q.start(0, p[0] + p[1] * h1(k.length)); B.L[k] = { q, g: x }; }
  }
  S.ouvrir = () => { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {}); if (!demande) demande = fetch(adresse).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { buf = b; monter(); }).catch(e => { console.warn('sons du chemin du sucre', e); demande = null; }); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume().catch(() => {}); });
  const vers = (p, v, t = .15) => p.setTargetAtTime(v, ac.currentTime, t);
  /* un compte qui avance (pas, sacs, coups de rame) : vrai à l'image où il passe au suivant, jamais après un saut dans le temps */
  S.compte = (id, n) => { const a = M.get(id); M.set(id, n); return a !== undefined && n > a && n - a <= 2; };
  S.oublier = () => M.clear();
  /* un coup : volume, place gauche-droite, vitesse, attente en secondes, coupure des aigus */
  S.coup = (nom, vol = .5, { cote = 0, vit = 1, dans = 0, grave = 0 } = {}) => {
    if (!B || !actif() || vol < .012) return; const k = ++n_, n = VAR[nom] ? nom + (1 + (k * 2 + Math.floor(h1(k) * 2)) % VAR[nom]) : nom, p = PLACES[n]; if (!p) return; const q = ac.createBufferSource(), x = ac.createGain(), t = ac.currentTime + dans; q.buffer = buf; q.playbackRate.value = vit * (.95 + .10 * h1(k + 3)); x.gain.value = vol * (.85 + .3 * h1(k + 7)); let b = q;
    if (grave) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = grave; b.connect(f); b = f; } b.connect(x); if (ac.createStereoPanner) { const s = ac.createStereoPanner(); s.pan.value = Math.max(-.8, Math.min(.8, cote)); x.connect(s); s.connect(B.tout); } else x.connect(B.tout); q.start(t, p[0], p[1]); if (journal && journal.length < 9000) journal.push([nom, +t.toFixed(3), +vol.toFixed(3)]);
  };
  /* les sons continus, à chaque image ; sans nouvelle image (pause, menu), ils s'éteignent d'eux-mêmes */
  S.nappes = o => { if (!B) return; const T = ac.currentTime, g = B.nappe.gain; g.cancelScheduledValues(T); if (!actif()) { g.setTargetAtTime(0, T, .06); return; } g.setTargetAtTime(1, T, .1); g.setTargetAtTime(0, T + .5, .15); for (const k in B.L) { const v = o[k] || 0; vers(B.L[k].g.gain, Array.isArray(v) ? v[0] : v, .2); if (Array.isArray(v)) vers(B.L[k].q.playbackRate, v[1], .2); } };
  return S;
}
