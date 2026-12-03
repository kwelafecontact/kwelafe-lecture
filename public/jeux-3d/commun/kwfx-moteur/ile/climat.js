/* KwClimat 1.0 — météo tropicale réunionnaise simulée, déterministe et pilotable.
   Calibrée sur KwReunion.climat (températures côtières mensuelles, gradient d'altitude, saisons, alizés).
   C'est un modèle de jeu plausible, pas une prévision météorologique. */
(function (g, f) { const m = f(g.KwReunion || (typeof require === 'function' ? require('./reunion-data.js') : null), g.KwRuntime || (typeof require === 'function' ? require('./runtime.js') : null)); if (typeof module === 'object' && module.exports) module.exports = m; else g.KwClimat = m; })(typeof globalThis !== 'undefined' ? globalThis : this, function (R, RT) {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const METEOS = ['soleil', 'nuageux', 'averse', 'pluie', 'orage', 'cyclone'];

  /* Hauteur du soleil (°) : latitude 21° S, déclinaison selon le jour de l'année. */
  function soleil(heure, jour, lat = -21.1) {
    const decl = -23.44 * Math.cos(2 * Math.PI * (jour + 10) / 365), H = (heure - 12) * 15, d2r = Math.PI / 180;
    const s = Math.sin(lat * d2r) * Math.sin(decl * d2r) + Math.cos(lat * d2r) * Math.cos(decl * d2r) * Math.cos(H * d2r);
    return Math.asin(clamp(s, -1, 1)) / d2r;
  }
  const moisDe = jour => clamp(Math.floor(((jour % 365) + 365) % 365 / 30.42), 0, 11);
  const saisonDe = mois1 => R.climat.saisons.find(s => s.mois.includes(mois1)).id;

  function create(opts = {}) {
    const rnd = RT.rng(opts.graine || 974), gust = RT.noise1((opts.graine || 974) + 7);
    const st = {
      jour: opts.jour ?? 15, heure: opts.heure ?? 9, altitude: opts.altitude ?? 0, cote: opts.cote || 'ouest',
      meteo: 'soleil', forceMeteo: 0, nuages: 0.2, pluie: 0, vent: 0.25, ventDir: -2.4, rafale: 0,
      temperature: 26, humidite: 0.7, lumiere: 1, soleil: 40, sol: 0.5, alerte: null, eclair: 0, manuel: null, t: 0
    };
    const listeners = [];
    function climatBase() {
      const mois = moisDe(st.jour), mm = R.climat.cote[mois];
      const amp = (mm[1] - mm[0]) / 2, moy = (mm[0] + mm[1]) / 2;
      const diurne = Math.cos((st.heure - 14) / 24 * 2 * Math.PI); /* maximum vers 14 h */
      let t = moy + amp * diurne - R.climat.gradient * st.altitude / 100;
      if (st.cote === 'est') t -= 1;
      return { mois, saison: saisonDe(mois + 1), t };
    }
    function choisirMeteo(saison) {
      const humideCote = st.cote === 'est' ? 0.25 : st.cote === 'ouest' ? -0.2 : 0;
      const hauts = clamp(st.altitude / 2500, 0, 1) * 0.15, apresMidi = st.heure > 12 && st.heure < 18 ? 0.12 : 0;
      const p = (saison === 'ete' ? 0.42 : 0.18) + humideCote + hauts + apresMidi;
      const r = rnd();
      if (saison === 'ete' && r < 0.006) return 'cyclone';
      if (r < p * 0.25) return saison === 'ete' ? 'orage' : 'pluie';
      if (r < p * 0.6) return 'pluie';
      if (r < p) return 'averse';
      return r < p + 0.25 ? 'nuageux' : 'soleil';
    }
    let prochainChangement = 0;
    function update(dt, vitesseHeures = 1 / 60) {
      st.t += dt;
      st.heure += dt * vitesseHeures; while (st.heure >= 24) { st.heure -= 24; st.jour = (st.jour + 1) % 365; }
      const b = climatBase();
      if (st.manuel) { st.meteo = st.manuel; }
      else if (st.t >= prochainChangement) { st.meteo = choisirMeteo(b.saison); prochainChangement = st.t + 20 + rnd() * 40; }
      const cible = { soleil: [0.15, 0, 0.2], nuageux: [0.6, 0, 0.3], averse: [0.75, 0.45, 0.35], pluie: [0.9, 0.75, 0.4], orage: [1, 1, 0.65], cyclone: [1, 1, 1] }[st.meteo];
      const k = 1 - Math.exp(-dt * 0.8);
      st.nuages = lerp(st.nuages, cible[0], k); st.pluie = lerp(st.pluie, cible[1], k);
      const base = lerp(st.vent, cible[2] + (st.altitude > 1500 ? 0.1 : 0), k);
      st.rafale = Math.max(0, gust(st.t * 0.6)) * (0.3 + base);
      st.vent = base; st.ventDir = -2.4 + gust(st.t * 0.05 + 50) * 0.4; /* alizés d'est-sud-est */
      st.soleil = soleil(st.heure, st.jour);
      st.lumiere = clamp((st.soleil + 6) / 30, 0, 1) * (1 - st.nuages * 0.55);
      st.temperature = b.t - st.nuages * 2.5 - st.pluie * 2;
      st.humidite = clamp(0.55 + st.pluie * 0.4 + (st.cote === 'est' ? 0.1 : 0) - (st.temperature - 25) * 0.01, 0.2, 1);
      st.sol = clamp(st.sol + (st.pluie * 0.08 - (0.004 + Math.max(0, st.temperature - 20) * 0.0012) * st.lumiere) * dt, 0, 1);
      st.alerte = st.meteo === 'cyclone' ? (st.vent > 0.9 ? 'rouge' : 'orange') : null;
      st.eclair = Math.max(0, st.eclair - dt * 3);
      if ((st.meteo === 'orage' || st.meteo === 'cyclone') && rnd() < dt * 0.25) { st.eclair = 1; listeners.forEach(fn => fn('eclair', st)); }
      st.saison = b.saison; st.mois = b.mois + 1;
      return st;
    }
    return {
      state: st, METEOS,
      update,
      forcer(meteo) { st.manuel = meteo && METEOS.includes(meteo) ? meteo : null; if (!st.manuel) prochainChangement = 0; },
      regler(o) { Object.assign(st, o); return st; },
      on(fn) { listeners.push(fn); },
      ventVecteur() { const f = st.vent + st.rafale; return { x: Math.cos(st.ventDir) * f, y: Math.sin(st.ventDir) * f, force: f }; },
      resume() { return { meteo: st.meteo, saison: st.saison, mois: st.mois, heure: +st.heure.toFixed(2), temperature: +st.temperature.toFixed(1), humidite: +st.humidite.toFixed(2), vent: +(st.vent + st.rafale).toFixed(2), sol: +st.sol.toFixed(2), lumiere: +st.lumiere.toFixed(2), alerte: st.alerte }; }
    };
  }
  return { VERSION: '1.0.0', create, soleil, moisDe, saisonDe, METEOS };
});
