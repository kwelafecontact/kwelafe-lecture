/* Les sons du Ti train (labo « La gare renaît », repris par Papang). Un seul fichier de bruitages, sons/train.mp3, fabriqué par outils/train-sons/ranger.py.
   Rien n'est joué au hasard : les bouffées tombent quand les bielles tournent (quatre par tour de roue), les joints de rail quand un essieu passe dessus,
   les freins quand le train ralentit vraiment. Tout est posé un peu en avance sur l'horloge du son : le rythme reste régulier même si l'image saccade.
   Repères, pas des relevés : un joint de rail tous les 8 m, volumes, échos. Aucune voix. */
const PLACES = /*<places>*/{"bouffee1":[0.1,0.44],"bouffee2":[0.66,0.44],"bouffee3":[1.22,0.44],"bouffee4":[1.78,0.44],"joint1":[2.34,0.26],"joint2":[2.72,0.26],"joint3":[3.1,0.26],"joint4":[3.48,0.26],"sifflet":[3.86,3.7],"sifflet-court":[7.68,1.35],"freins":[9.15,3.4],"freins2":[12.67,3.3],"purge":[16.09,3.0],"attelages":[19.21,2.2],"portiere":[21.53,0.9],"cloche":[22.55,2.6],"chaudiere":[25.42,9.9704,1],"caisse":[35.8104,8.2248,1],"roulement":[44.4552,7.0211,1],"pont":[51.8963,4.4013,1],"tunnel":[56.7176,9.4681,1]}/*</places>*/;
const JOINT = 8, borne = (v, a, b) => Math.max(a, Math.min(b, v)), mod = (a, b) => ((a % b) + b) % b, h1 = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export function creerSonsTrain({ adresse = 'sons/train.mp3', actif = () => true } = {}) {
  let ac = null, buf = null, B = null, demande = null, v0 = 0, ral = 0, frein = false, roule = null, calme = 0, cBou = -1, cJ = new Map(), tLa = 0, journal = null;
  const S = { get pret() { return !!buf; }, get ac() { return ac; }, places: PLACES };
  const noter = (n, t, vol) => { if (journal && journal.length < 4000) journal.push([n, +t.toFixed(3), +vol.toFixed(3)]); }; S.noter = j => { journal = j; };

  function monter() { // les bus : train entendu dehors ou à travers la voiture, coups, écho de la roche, garde-fou des crêtes
    const g = v => { const x = ac.createGain(); x.gain.value = v; return x; }, f = v => { const x = ac.createBiquadFilter(); x.type = 'lowpass'; x.frequency.value = v; x.Q.value = .4; return x; };
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 3.5; comp.attack.value = .004; comp.release.value = .18; const tout = g(1); tout.connect(comp); comp.connect(ac.destination);
    const pan = ac.createStereoPanner ? ac.createStereoPanner() : g(1), loin = f(16000), mach = g(1), voie = g(1), nappe = g(0), coups = g(1), echo = g(0), rev = ac.createConvolver(), n = Math.floor(ac.sampleRate * 2.4), ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate, k = .55 * Math.exp(-t * 2.2) + .03; y += (Math.random() * 2 - 1 - y) * k; d[i] = y * Math.exp(-t * 2.5) * Math.min(1, t / .012); } for (const [t, a] of [[.019 + c * .004, .5], [.037 - c * .005, .38], [.061 + c * .006, .28]]) d[Math.floor(t * ac.sampleRate)] += a; } rev.buffer = ir;
    mach.connect(loin); loin.connect(pan); pan.connect(tout); coups.connect(tout); voie.connect(tout); nappe.connect(tout); for (const x of [pan, coups, voie]) x.connect(echo); echo.connect(rev); rev.connect(tout);
    B = { tout, pan, loin, mach, voie, nappe, coups, echo, L: {} };
    for (const k of ['chaudiere', 'caisse', 'roulement', 'pont', 'tunnel']) { const p = PLACES[k]; if (!p) continue; const q = ac.createBufferSource(), x = g(0); q.buffer = buf; q.loop = true; q.loopStart = p[0]; q.loopEnd = p[0] + p[1]; q.connect(x); x.connect(k === 'chaudiere' ? mach : nappe); q.start(0, p[0] + p[1] * h1(k.length)); B.L[k] = { q, g: x }; }
  }
  S.ouvrir = () => { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {}); if (!demande) demande = fetch(adresse).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { buf = b; monter(); }).catch(e => { console.warn('sons du Ti train', e); demande = null; }); return ac; };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume().catch(() => {}); });

  function poser(n, quand, vol, vit, bus, grave) { const p = PLACES[n]; if (!B || !p || vol < .002) return; const q = ac.createBufferSource(), x = ac.createGain(); q.buffer = buf; q.playbackRate.value = vit || 1; x.gain.value = vol; if (grave) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = grave; q.connect(f); f.connect(x); } else q.connect(x); x.connect(bus); q.start(Math.max(ac.currentTime, quand), p[0], p[1]); noter(n, Math.max(ac.currentTime, quand), vol); }
  /* un coup isolé ; dans = secondes d'attente, grave = coupure des aigus en Hz */
  S.coup = (n, vol = .6, vit = 1, grave = 0, dans = 0) => { if (!ac || !actif()) return; const f = () => poser(n, ac.currentTime + dans, vol, vit, B.coups, grave); if (B) f(); else if (demande) { const t = ac.currentTime; demande.then(() => { if (B && ac.currentTime - t < 1.5) f(); }); } };
  const vers = (p, v, t = .15) => p.setTargetAtTime(v, ac.currentTime, t);
  S.silence = () => { if (B) { vers(B.nappe.gain, 0, .12); vers(B.mach.gain, 0, .12); } v0 = 0; frein = false; roule = null; calme = 0; };

  /* à chaque image. o.tn : le train de KwFX Conduite ; o.dist : mètres jusqu'à la locomotive ; o.voiture : mètres jusqu'à la voiture la plus proche ;
     o.dedans : 0 dehors, 1 assis à la fenêtre ; o.sombre : sous la roche 0 à 1 ; o.pont : sur le pont 0 à 1 ; o.cote : -1 à gauche, 1 à droite */
  S.maj = (dt, o) => {
    if (!B) return; const tn = o.tn, v = Math.abs(tn.vf), T = ac.currentTime, on = actif() ? .85 : 0, ded = o.dedans || 0, so = o.sombre || 0, po = o.pont || 0, d = Math.max(0, o.dist), dv = Math.max(0, o.voiture == null ? d : o.voiture), pres = 14 / Math.max(14, d), pv = 7 / Math.max(7, dv), gaz = Math.max(tn.commande.gaz || 0, 0);
    vers(B.tout.gain, on, .05); if (!on) { v0 = v; return; }
    // sans nouvelle image (jeu en pause, menu), les sons continus s'éteignent d'eux-mêmes
    for (const g of [B.nappe.gain, B.mach.gain]) { g.cancelScheduledValues(T); g.setTargetAtTime(1, T, .08); g.setTargetAtTime(0, T + .5, .15); }
    vers(B.loin.frequency, Math.max(1100, (ded ? 9000 - 5200 * ded : 16000) * Math.exp(-d / 420))); vers(B.echo.gain, .75 * so, .25); if (B.pan.pan) vers(B.pan.pan, borne((o.cote || 0) * .7, -.7, .7), .12);
    const a = v / 13, L = B.L, nap = (k, x) => L[k] && vers(L[k].g.gain, x);
    nap('chaudiere', .55 * pres * (1 - .55 * Math.min(1, a)) * (ded ? .5 : 1)); nap('roulement', Math.min(1, a) * pv * (ded ? .42 + .2 * (1 - ded) : .5) * (1 - .35 * po)); nap('caisse', ded * (.05 + .5 * Math.min(1, a))); nap('pont', po * Math.min(1, a) * pv * .85); nap('tunnel', so * (.12 + .75 * Math.min(1, a)));
    if (L.roulement) vers(L.roulement.q.playbackRate, .74 + .34 * Math.min(1.2, a), .3); if (L.caisse) vers(L.caisse.q.playbackRate, .9 + .14 * Math.min(1, a), .3);
    const av = T + borne(dt * 2.5, .1, .25);
    // la vapeur : quatre bouffées par tour de roue ; la première du tour est la plus forte
    if (tn.fiches && v > .05) { const R1 = tn.fiches[0].D / 2, q = Math.PI / 2, ph = tn.vf < 0 ? -tn.tours : tn.tours /* en marche arrière aussi */, n0 = Math.floor(ph / q), f = v / (R1 * q), gr = 1 / Math.sqrt(1 + f * .3); if (cBou < n0 - 3 || cBou > n0 + 12) cBou = n0; for (let k = cBou + 1; ; k++) { const t = T + ((k * q - ph) * R1) / v; if (t > av) break; cBou = k; const m = mod(k, 4); poser('bouffee' + (m + 1), t, (.26 + .74 * gaz) * [.95, .74, .86, .7][m] * (.92 + .16 * h1(k)) * gr * pres * (ded ? .62 : 1), (.96 + .1 * Math.min(1, f / 18)) * (.985 + .03 * h1(k + 9)), B.mach); } }
    // les roues sur les joints : deux essieux par voiture ; on entend surtout la sienne
    if (tn.fiches && v > .4) { let tete = 0; const sn = tn.vf < 0 ? -tn.sens : tn.sens, E = tn.fiches.map(f => { const c = tete + f.nez; tete += f.L; return [c - f.E / 2, c + f.E / 2]; }), moi = ded ? (o.rang == null ? 2 : o.rang) : -1;
      E.forEach((e, i) => { if (!i) return; const vol = ded ? (i === moi ? 1 : .34 / Math.abs(i - moi)) : pv * .8; e.forEach((r, j) => { const p = tn.s - r * tn.sens, n = Math.floor(p / JOINT), id = i * 2 + j; for (let k = 1; k <= 3; k++) { const but = sn > 0 ? n + k : n + 1 - k, x = (but * JOINT - p) * sn; if (x < 0) continue; const t = T + x / v; if (t > av) break; const cle = but * sn; if (cJ.get(id) >= cle && cJ.get(id) - cle < 4) continue; cJ.set(id, cle); poser('joint' + (1 + mod(but * 2 + id, 4)), t, vol * (.2 + .4 * Math.min(1, a)) * (.85 + .3 * h1(but * 3 + id)) * (j ? .8 : 1), (.9 + .16 * Math.min(1, a)) * (1 - .1 * po), B.voie, ded ? 3000 + 3000 * (1 - ded) : 0); } }); }); }
    // partir, freiner, s'arrêter
    const saut = Math.abs(v - v0) > .8; if (!saut && dt > 0) ral += ((v0 - v) / dt - ral) * Math.min(1, dt * 6); else ral = 0;
    const ex = (ded ? .5 : 1) * Math.max(.05, ded ? 1 : pv);
    /* un départ ou un arrêt ne compte qu'une fois, même si la vitesse hésite */ calme = v < .06 ? calme + dt : 0; if (roule === null) roule = v > .12; else if (saut && v > .5) roule = true;
    if (!roule && v > .12) { roule = true; S.coup('attelages', .34 * ex, 1, ded ? 3500 : 0); S.coup('purge', .5 * (ded ? .45 : pres), .95, ded ? 4200 : 0, .15); frein = false; }
    if (!frein && ral > .4 && v < 2.75 && v > 1.2) { frein = true; S.coup(ded ? 'freins2' : 'freins', .4 * ex, .94 + .08 * h1(++tLa), ded ? 3200 : 0); }
    if (roule && calme > .1) { roule = false; S.coup('attelages', .26 * ex, .86, ded ? 3000 : 0); S.coup('purge', .4 * (ded ? .45 : pres), 1.06, ded ? 4200 : 0, .7); } if (v > 4) frein = false;
    v0 = v;
  };
  return S;
}
