/*!
 * KwFX Vol Son v1.0 : le paysage sonore d'un jeu de vol, fabriqué en direct (aucun fichier à charger).
 * Kwélafé Production · kwelafeproduction.com
 *
 *   const S = KwFX_VOL_SON.creer();          // après un geste de l'utilisateur (toucher, clic)
 *   S.demarrer();                            // reprend le contexte audio (iPhone, iPad)
 *   S.maj(dt, { vit, haut, mer, foret, altitude, bat, marche, pas, pose, nuit, cascade })   // à chaque image
 *   S.cri('paille', {pan, vol})   S.plouf()   S.pas()   S.coup()      S.muet(true)  S.etat()
 *
 * Ce que l'on entend :
 *   - le vent : un souffle filtré dont la hauteur et le volume suivent la vitesse et l'altitude, avec des rafales lentes ;
 *   - les cascades : un grondement qui monte quand on s'en approche ;
 *   - la mer : un ressac au rythme des vagues, d'autant plus fort que l'on vole bas près de la côte ;
 *   - la forêt : cigales (bourdonnement aigu rythmé) et petits chants d'oiseaux quand on survole la végétation, plus calme la nuit ;
 *   - les cris de chaque oiseau (paille-en-queue, papangue, pétrel, merle, tec-tec, oiseau blanc, oiseau la vierge), placés à gauche ou à droite ;
 *   - le plongeon (éclaboussure), les ailes qui battent, les petits pas posés.
 * Tout reste doux : jamais de voix, jamais de bruit soudain fort ; le volume général est plafonné.
 * Non Stable. Les timbres sont des synthèses simples inspirées des cris réels, pas des enregistrements ; non écouté sur iPhone ou iPad.
 */
(function (global) {
  'use strict';
  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }

  // forme de chaque cri : suite de notes [début s, durée s, fréquence départ Hz, fréquence fin Hz], timbre, volume, vibrato
  var CRIS = {
    paille: { notes: [[0, .09, 2300, 3000], [.12, .08, 2500, 3200], [.23, .08, 2600, 3300], [.33, .12, 2400, 3000]], onde: 'sawtooth', vol: .5, grain: 60, filtre: 3200 },
    papangue: { notes: [[0, .55, 1900, 1500], [.6, .4, 1750, 1150]], onde: 'sine', vol: .5, grain: 0, filtre: 3500, vibrato: 7 },
    petrel: { notes: [[0, .09, 520, 380], [.16, .09, 520, 380], [.32, .09, 540, 390], [.48, .16, 560, 330]], onde: 'square', vol: .32, grain: 0, filtre: 1500 },
    merle: { notes: [[0, .16, 1500, 1900], [.2, .12, 2100, 1700], [.36, .2, 1600, 2300], [.62, .12, 2200, 1800]], onde: 'sine', vol: .42, grain: 0, filtre: 4000, vibrato: 10 },
    tectec: { notes: [[0, .035, 3400, 3000], [.13, .035, 3500, 3100], [.26, .035, 3300, 2900]], onde: 'triangle', vol: .5, grain: 0, filtre: 5000 },
    zoizo: { notes: [[0, .07, 3900, 4600], [.09, .06, 4400, 3900], [.18, .07, 4000, 4700], [.28, .06, 4500, 4000], [.37, .08, 3900, 4800]], onde: 'sine', vol: .32, grain: 0, filtre: 6500 },
    vierge: { notes: [[0, .22, 2700, 2500], [.3, .1, 2900, 2500]], onde: 'sine', vol: .3, grain: 0, filtre: 5000, vibrato: 14 }
  };
  var ALIAS = { 'paille-en-queue': 'paille', 'oiseau-blanc': 'zoizo', 'oiseau-la-vierge': 'vierge', 'tec-tec': 'tectec', 'petrel-de-barau': 'petrel', 'merle-pays': 'merle' };

  function creer(opt) {
    opt = opt || {};
    var A = global.AudioContext || global.webkitAudioContext;
    var inerte = { demarrer: function () {}, maj: function () {}, cri: function () {}, plouf: function () {}, pas: function () {}, coup: function () {}, tonnerre: function () {}, muet: function () {}, etat: function () { return { actif: false }; }, actif: false };
    if (!A) return inerte;
    var ctx = null, maitre = null, analyseur = null, bruit = null, nodes = null, mute = !!opt.muet, ok = false, t = 0, dernier = { pas: 0, coup: 0 };
    var cigaleT = 0, oiseauT = 3, volMax = borne(num(opt.volume, .75), 0, 1);

    function init() {
      if (ctx) return;
      try { ctx = new A(); } catch (e) { ctx = null; return; }
      maitre = ctx.createGain(); maitre.gain.value = mute ? 0 : volMax;
      var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 6;   // plafonne les pics : rien ne surprend
      analyseur = ctx.createAnalyser(); analyseur.fftSize = 512;
      maitre.connect(comp); comp.connect(analyseur); analyseur.connect(ctx.destination);
      // 2 s de bruit rose
      var n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0), b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (var i = 0; i < n; i++) {
        var w = Math.random() * 2 - 1;
        b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926;
      }
      bruit = buf;
      function boucle() { var s = ctx.createBufferSource(); s.buffer = bruit; s.loop = true; s.start(0, Math.random()); return s; }
      // vent
      var ventS = boucle(), ventF = ctx.createBiquadFilter(); ventF.type = 'bandpass'; ventF.frequency.value = 500; ventF.Q.value = .6;
      var ventG = ctx.createGain(); ventG.gain.value = 0; ventS.connect(ventF); ventF.connect(ventG); ventG.connect(maitre);
      // mer : ressac
      var merS = boucle(), merF = ctx.createBiquadFilter(); merF.type = 'lowpass'; merF.frequency.value = 650;
      var merG = ctx.createGain(); merG.gain.value = 0; merS.connect(merF); merF.connect(merG); merG.connect(maitre);
      var merS2 = boucle(), merF2 = ctx.createBiquadFilter(); merF2.type = 'highpass'; merF2.frequency.value = 2200;   // l'écume
      var merG2 = ctx.createGain(); merG2.gain.value = 0; merS2.connect(merF2); merF2.connect(merG2); merG2.connect(maitre);
      // cascade : grondement large et écume
      var casS = boucle(), casF = ctx.createBiquadFilter(); casF.type = 'bandpass'; casF.frequency.value = 700; casF.Q.value = .35;
      var casG = ctx.createGain(); casG.gain.value = 0; casS.connect(casF); casF.connect(casG); casG.connect(maitre);
      // pluie : crépitement large, plus aigu quand elle est forte
      var plS = boucle(), plF = ctx.createBiquadFilter(); plF.type = 'bandpass'; plF.frequency.value = 3200; plF.Q.value = .5;
      var plG = ctx.createGain(); plG.gain.value = 0; plS.connect(plF); plF.connect(plG); plG.connect(maitre);
      // cigales : bruit aigu haché
      var cigS = boucle(), cigF = ctx.createBiquadFilter(); cigF.type = 'bandpass'; cigF.frequency.value = 5200; cigF.Q.value = 9;
      var cigAM = ctx.createGain(); cigAM.gain.value = 0; var cigG = ctx.createGain(); cigG.gain.value = 0;
      cigS.connect(cigF); cigF.connect(cigAM); cigAM.connect(cigG); cigG.connect(maitre);
      var lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 34; var lfoG = ctx.createGain(); lfoG.gain.value = .5; lfo.connect(lfoG); lfoG.connect(cigAM.gain); cigAM.gain.value = .5; lfo.start();
      nodes = { plG: plG, plF: plF, casG: casG, casF: casF, ventF: ventF, ventG: ventG, merF: merF, merG: merG, merG2: merG2, cigG: cigG, cigF: cigF, lfo: lfo };
      ok = true;
    }
    // Reprise du son (8 déc. 2026) : sur iPhone/iPad le contexte passe en « interrupted » (appel, changement d'onglet, verrouillage) et ne reprenait jamais, d'où un jeu muet.
    // On reprend donc dans tous les états sauf « running », à chaque geste et au retour sur la page.
    function reprendre() { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') { try { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} } }
    function demarrer() { init(); reprendre(); return !!ctx; }
    try { global.document.addEventListener('visibilitychange', function () { if (!global.document.hidden) reprendre(); }); global.addEventListener('pageshow', reprendre); global.addEventListener('focus', reprendre); } catch (e) {}
    var repT = 0;
    function regler(p, v, tc) { try { p.setTargetAtTime(v, ctx.currentTime, tc || .25); } catch (e) { p.value = v; } }

    // une note : oscillateur filtré, enveloppe douce, placée à gauche/droite
    function note(onde, f0, f1, debut, dur, vol, pan, filtre, vibrato) {
      var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, T0 = ctx.currentTime + debut;
      o.type = onde; o.frequency.setValueAtTime(f0, T0); o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), T0 + dur);
      if (vibrato) { var v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = vibrato; vg.gain.value = f0 * .025; v.connect(vg); vg.connect(o.frequency); v.start(T0); v.stop(T0 + dur + .05); }
      f.type = 'lowpass'; f.frequency.value = filtre || 4000;
      g.gain.setValueAtTime(0, T0); g.gain.linearRampToValueAtTime(vol, T0 + Math.min(.02, dur * .3)); g.gain.exponentialRampToValueAtTime(.0001, T0 + dur);
      o.connect(f); f.connect(g); if (p) { p.pan.value = borne(pan || 0, -1, 1); g.connect(p); p.connect(maitre); } else g.connect(maitre);
      o.start(T0); o.stop(T0 + dur + .05);
    }
    function cri(id, o) {
      if (!ctx || mute || ctx.state !== 'running') return false;
      o = o || {}; var c = CRIS[ALIAS[id] || id]; if (!c) return false;
      var v = borne(num(o.vol, 1), 0, 1) * c.vol, pan = num(o.pan, 0), dec = 1 + (Math.random() - .5) * .08;
      c.notes.forEach(function (n) { note(c.onde, n[2] * dec, n[3] * dec, n[0], n[1], v, pan, c.filtre, c.vibrato); });
      return true;
    }
    function bruitCourt(debut, dur, freq, q, vol, type, pan) {
      var s = ctx.createBufferSource(); s.buffer = bruit; var f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || .7;
      var g = ctx.createGain(), T0 = ctx.currentTime + debut; g.gain.setValueAtTime(0, T0); g.gain.linearRampToValueAtTime(vol, T0 + .012); g.gain.exponentialRampToValueAtTime(.0001, T0 + dur);
      s.connect(f); f.connect(g); var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (p) { p.pan.value = pan || 0; g.connect(p); p.connect(maitre); } else g.connect(maitre);
      s.start(T0, Math.random()); s.stop(T0 + dur + .05);
    }
    function plouf() {
      if (!ctx || mute || ctx.state !== 'running') return;
      bruitCourt(0, .55, 900, .5, .55); bruitCourt(.02, .9, 380, .6, .4, 'lowpass'); bruitCourt(.12, .5, 2600, 1, .12, 'highpass');
      note('sine', 160, 55, 0, .35, .35, 0, 400);
    }
    function pas() { if (!ctx || mute || ctx.state !== 'running') return; bruitCourt(0, .07, 700, 1.2, .08, 'bandpass', (Math.random() - .5) * .2); }
    // tonnerre : grondement grave qui roule, plus ou moins lointain (vol 0..1)
    function tonnerre(vol, pan) {
      if (!ctx || mute || ctx.state !== 'running') return;
      vol = borne(num(vol, .5), 0, 1); pan = num(pan, 0);
      bruitCourt(0, 1.6 + 1.6 * vol, 170, .5, .55 * vol, 'lowpass', pan); bruitCourt(.35, 2.2, 110, .6, .4 * vol, 'lowpass', pan); bruitCourt(.9, 1.6, 240, .5, .22 * vol, 'lowpass', pan);
    }
    function coup() { if (!ctx || mute || ctx.state !== 'running') return; bruitCourt(0, .22, 420, .8, .1, 'bandpass'); }

    // état : vit (km/s), haut (km au-dessus du sol), altitude (km), mer 0..1, foret 0..1, nuit 0..1, bat 0..1, marche 0..1, pas (phase), pose
    function maj(dt, s) {
      if (ctx && ok && ctx.state !== 'running') { repT += dt; if (repT > 1.5) { repT = 0; reprendre(); } }
      if (!ctx || !ok || ctx.state !== 'running') return;
      s = s || {}; dt = Math.min(dt, .2); t += dt;
      var vit = borne(num(s.vit, 0) / .35, 0, 1.4), haut = Math.max(0, num(s.haut, 0)), alt = Math.max(0, num(s.altitude, 0));
      var rafale = .75 + .25 * Math.sin(t * .37) * Math.sin(t * .91 + 1.3), posee = !!s.pose;
      var vent = posee ? .05 + .05 * rafale : (.06 + .5 * vit * vit + .12 * borne(alt / 2.5, 0, 1)) * rafale;
      regler(nodes.ventG.gain, borne(vent, 0, .8) * .5);
      regler(nodes.ventF.frequency, 260 + 1500 * vit + 250 * borne(alt / 2.5, 0, 1) + 120 * Math.sin(t * .6));
      // mer : rythme des vagues (~8 s), plus fort bas et près de la côte
      var bas = Math.exp(-haut / .32), mer = borne(num(s.mer, 0), 0, 1) * (posee ? .8 : bas), vague = .55 + .45 * Math.sin(t * .78 + Math.sin(t * .21) * 1.5);
      regler(nodes.merG.gain, mer * vague * .55, .35); regler(nodes.merG2.gain, mer * Math.pow(vague, 3) * .2, .3); regler(nodes.merF.frequency, 380 + 500 * vague);
      var cas = borne(num(s.cascade, 0), 0, 1); regler(nodes.casG.gain, cas * cas * .5, .4); regler(nodes.casF.frequency, 520 + 500 * cas);
      // pluie (0..1) : étouffe un peu les cigales
      var pluie = borne(num(s.pluie, 0), 0, 1); regler(nodes.plG.gain, pluie * .22, .6); regler(nodes.plF.frequency, 2400 + 1800 * pluie);
      // forêt : cigales le jour, plus doux la nuit ; seulement près de la végétation
      var nuit = borne(num(s.nuit, 0), 0, 1), foret = borne(num(s.foret, 0), 0, 1) * Math.exp(-haut / .09) * (1 - nuit * .75) * (1 - pluie * .85);
      regler(nodes.cigG.gain, foret * .07, .5); nodes.cigF.frequency.value = 4800 + 700 * Math.sin(t * .13); nodes.lfo.frequency.value = 30 + 8 * Math.sin(t * .2);
      oiseauT -= dt * foret;
      if (oiseauT <= 0 && foret > .25) { oiseauT = 4 + Math.random() * 7; cri(Math.random() < .5 ? 'zoizo' : (Math.random() < .5 ? 'merle' : 'tectec'), { vol: .45 * foret, pan: (Math.random() - .5) * 1.4 }); }
      // ailes et pas
      if (num(s.bat, 0) > .3 && !posee && t - dernier.coup > .26) { dernier.coup = t; coup(); }
      if (posee && num(s.marche, 0) > .3) { var ph = Math.floor(num(s.pas, 0) / Math.PI); if (ph !== dernier.pas) { dernier.pas = ph; pas(); } }
    }
    return {
      actif: true, version: '1.0', demarrer: demarrer, maj: maj, cri: cri, plouf: plouf, pas: pas, coup: coup, tonnerre: tonnerre,
      muet: function (b) { mute = b !== false; if (maitre) regler(maitre.gain, mute ? 0 : volMax, .1); return mute; },
      estMuet: function () { return mute; },
      niveau: function () { if (!analyseur) return 0; var d = new Uint8Array(analyseur.fftSize); analyseur.getByteTimeDomainData(d); var s = 0; for (var i = 0; i < d.length; i++) { var x = (d[i] - 128) / 128; s += x * x; } return Math.sqrt(s / d.length); },
      etat: function () { return { actif: ok, etat: ctx ? ctx.state : 'absent', muet: mute, volume: volMax }; }
    };
  }

  var SAVOIR = {
    sujet: 'paysage sonore de vol', version: '1.0', date: '2026-12-06', moduleNom: 'kwelafe-fx-vol-son.js',
    resume: 'Un jeu de vol sonne juste quand le vent suit la vitesse et l\'altitude, que la mer ne s\'entend que près de la côte et à basse hauteur, que la forêt chante seulement quand on la survole, et que chaque oiseau a son cri, placé à gauche ou à droite.',
    regles: [
      'Le son démarre après un geste de l\'utilisateur (règle d\'iPhone et d\'iPad) ; un réglage « Son » permet de couper.',
      'Jamais de voix ni de bruit soudain fort : un compresseur plafonne les pics, les cris sont courts et doux.',
      'La distance éloigne les sons : volume du cri réduit avec la distance, panoramique selon la direction de l\'oiseau.'
    ],
    pieges: ['Les timbres sont des synthèses inspirées des cris réels, pas des enregistrements : à remplacer par de vrais enregistrements libres de droits si l\'on en dispose.']
  };
  var API = { version: '1.0', creer: creer, CRIS: CRIS, savoir: SAVOIR };
  global.KwFX_VOL_SON = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) {} }
})(typeof window !== 'undefined' ? window : globalThis);
