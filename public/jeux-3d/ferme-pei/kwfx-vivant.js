// Fèrm Péi : le paysage vivant de nuit, branché sur KwFX (moteur commun intact).
// Lucioles qui éclairent la ferme à la tombée de la nuit, grillons (son de synthèse, aucune voix),
// gouttes qui rident le sol sous la pluie. Tout est léger, jamais bloquant, et se coupe seul sur un appareil lent.
export function creerVivant(o) {
  const fx = o.fx;
  const heure = o.heure || (() => 12), meteo = o.meteo || (() => 'soleil'), palier = o.palier || (() => 5);
  const mobile = o.mobile || (() => false), contexte = o.audio || (() => null), sonOn = o.son || (() => true), goutte = o.goutte || (() => {});
  const etat = { lucioles: false, grillons: false, gouttes: 0, erreurs: 0 };
  let ml = null, tm = 0, tg = 0, grillon = null;
  // 0 en plein jour, 1 en pleine nuit (même courbe que les lampadaires du village)
  const nuit = h => h >= 17.6 ? Math.min(1, (h - 17.6) / 1.2) : h < 6.4 ? Math.min(1, (6.4 - h) / 1.0) : 0;
  const garde = f => { try { f(); } catch (e) { etat.erreurs++; } };

  function lucioles(voulu) {
    if (!fx || typeof fx.megaLumieres !== 'function') return;
    if (voulu && !etat.lucioles) {
      garde(() => {
        if (!ml) ml = fx.megaLumieres({ nuit: 0, duree: 1 });
        ml.lucioles(mobile() ? 9 : 20, { rayon: 26, force: 0.6, couleur: '#D8FF7A', vitesse: 22 });
        etat.lucioles = true;
      });
    } else if (!voulu && etat.lucioles) garde(() => { ml.lucioles(0); etat.lucioles = false; });
  }

  // grillons : deux notes aiguës qui pulsent, très douces ; démarrent et s'arrêtent en fondu
  function grillons(voulu, n) {
    const ac = contexte();
    if (voulu && ac && !grillon && sonOn()) {
      garde(() => {
        const sortie = ac.createGain(); sortie.gain.value = 0; sortie.connect(ac.destination);
        const notes = [4350, 4620].map((f, i) => {
          const osc = ac.createOscillator(), pulse = ac.createGain(), lfo = ac.createOscillator(), prof = ac.createGain();
          osc.type = 'sine'; osc.frequency.value = f; lfo.type = 'square'; lfo.frequency.value = 13 + i * 2.3;
          prof.gain.value = 0.5; pulse.gain.value = 0.5; lfo.connect(prof).connect(pulse.gain); osc.connect(pulse).connect(sortie);
          osc.start(); lfo.start(); return [osc, lfo];
        });
        grillon = { sortie, notes };
      });
    }
    if (grillon) {
      const cible = voulu && sonOn() ? 0.012 * n : 0;
      garde(() => grillon.sortie.gain.setTargetAtTime(cible, ac.currentTime, 0.9));
      etat.grillons = cible > 0;
      if (!voulu && ac && grillon.sortie.gain.value < 0.0005) garde(() => { for (const [a, b] of grillon.notes) { a.stop(); b.stop(); } grillon.sortie.disconnect(); grillon = null; });
    }
  }

  function maj(dt) {
    if (!fx) return;
    tm -= dt; tg -= dt;
    const m = meteo(), mouille = m === 'pluie' || m === 'orage';
    if (mouille && palier() >= 2 && tg <= 0) { tg = mobile() ? 0.7 : 0.4; etat.gouttes++; garde(() => goutte()); }
    if (tm > 0) return; tm = 1.5;
    const n = nuit(heure());
    lucioles(n > 0.6 && !mouille && m !== 'alize' && palier() >= 3);
    grillons(n > 0.6 && !mouille, n);
  }
  function liberer() { garde(() => { lucioles(false); grillons(false, 0); }); }
  return { maj, liberer, etat: () => ({ ...etat }) };
}
