/* KwFX Pédagogie (RC7) : une mission par niveau et une révision espacée des questions ratées.
   Le jeu apprend en faisant : chaque mission fait pratiquer une munition ou une idée d'histoire, puis débloque la fiche du carnet qui l'explique.
   Règles seulement. La répétition espacée est une file simple : une question ratée revient plus tôt, une question réussie en sort. */

/** Missions : but selon le niveau, activée par des événements du jeu. fait = fiche du carnet qui explique la notion. */
export const MISSIONS = [
  { id: 'coule', min: 1, but: L => 3 + Math.min(5, Math.floor(L / 6)), txt: n => `Coule ${n} navires`, aide: 'Vise devant le navire : le boulet met du temps à arriver.', fait: null },
  { id: 'serie', min: 1, but: L => 2 + Math.min(3, Math.floor(L / 10)), txt: n => `Enchaîne ${n} tirs réussis`, aide: 'Un tir raté casse la série. Prends ton temps.', fait: null },
  { id: 'paix', min: 2, but: () => 1, txt: () => "Ne laisse aucun navire accoster", aide: "Un navire qui accoste abîme les remparts.", fait: 'batterie' },
  { id: 'rame', min: 4, but: L => 2 + Math.min(2, Math.floor(L / 15)), txt: n => `Touche ${n} navires au boulet ramé`, aide: 'Le boulet ramé déchire les voiles et ralentit le navire.', fait: 'mun_rame', mun: 'rame' },
  { id: 'rouge', min: 4, but: L => 2 + Math.min(2, Math.floor(L / 15)), txt: n => `Touche ${n} navires au boulet rouge`, aide: 'Le boulet rouge met le feu au bois du navire.', fait: 'mun_rouge', mun: 'rouge' },
  { id: 'mit', min: 3, but: L => 2 + Math.min(2, Math.floor(L / 12)), txt: n => `Coule ${n} petits navires à la mitraille`, aide: 'La mitraille se disperse : parfaite contre les petits bateaux.', fait: 'mun_mit', mun: 'mit', petit: true },
  { id: 'convoi', min: 6, but: () => 1, txt: () => 'Laisse passer un convoi marchand', aide: 'Les marchands sont des amis : ne tire pas dessus.', fait: 'nav_marchand', besoin: 'convoi' },
];

/** H : { rng():[0,1[, munDispo(type):bool, convoiPossible(niveau):bool, majTexte(txt|null), fait(id,montrer), recompense(txt) } */
export function creerMissions(H) {
  const S = { cur: null, histo: [], reussies: 0, tentees: 0, vusMun: new Set() };
  const choisir = (L, rng) => {
    const pool = MISSIONS.filter(m => L >= m.min && (!m.besoin || H.convoiPossible(L)) && !(S.cur && S.cur.id === m.id));
    const poids = pool.map(m => (S.histo.slice(-3).includes(m.id) ? 0.3 : 1) * (m.mun && !S.vusMun.has(m.mun) ? 2.2 : 1));
    let k = rng() * poids.reduce((a, b) => a + b, 0); for (let i = 0; i < pool.length; i++) { k -= poids[i]; if (k <= 0) return pool[i]; } return pool[0];
  };
  function nouvelle(L, rng) {
    const m = choisir(L, rng || H.rng), but = m.but(L);
    S.cur = { id: m.id, def: m, but, prog: 0, fini: false, rate: false, txt: m.txt(but), aide: m.aide, fait: m.fait, niveau: L };
    S.histo.push(m.id); S.tentees++; if (m.mun) S.vusMun.add(m.mun); H.majTexte(texteChip()); return S.cur;
  }
  const texteChip = () => S.cur ? `🎯 ${S.cur.fini ? '✔ ' : ''}${S.cur.prog}/${S.cur.but} · ${S.cur.txt}` : null;
  function avancer(n = 1) { const c = S.cur; if (!c || c.fini || c.rate) return; c.prog = Math.min(c.but, c.prog + n); if (c.prog >= c.but) { c.fini = true; H.recompense && H.recompense(c); } H.majTexte(texteChip()); }
  function evt(type, d) {
    const c = S.cur; if (!c) return; d = d || {}; const m = c.def;
    if (m.id === 'coule' && type === 'coule') avancer();
    else if (m.id === 'serie' && type === 'serie') { if (d.n > c.prog) avancer(d.n - c.prog); }
    else if (m.id === 'serie' && type === 'raterTir') { if (!c.fini) { c.prog = 0; H.majTexte(texteChip()); } }
    else if (m.id === 'paix') { if (type === 'aborde' && !c.fini) { c.rate = true; c.prog = 0; H.majTexte(texteChip()); } else if (type === 'niveauFini' && !c.rate) { c.prog = 1; c.fini = true; H.recompense && H.recompense(c); H.majTexte(texteChip()); } }
    else if ((m.id === 'rame' || m.id === 'rouge') && type === 'touche' && d.mun === m.mun) avancer();
    else if (m.id === 'mit' && type === 'coule' && d.mun === 'mit' && !d.lourd) avancer();
    else if (m.id === 'convoi' && type === 'convoi') avancer();
  }
  /** Fin de niveau : la mission est-elle réussie ? Débloque la fiche du carnet si oui. */
  function fin() { const c = S.cur; if (!c) return { reussie: false }; evt('niveauFini'); const ok = !!c.fini; if (ok) { S.reussies++; if (c.fait) H.fait(c.fait, false); } H.majTexte(null); const r = { reussie: ok, mission: c }; return r; }
  function reset() { S.cur = null; S.histo = []; S.reussies = 0; S.tentees = 0; S.vusMun.clear(); H.majTexte(null); }
  return { nouvelle, evt, fin, reset, etat: () => ({ cur: S.cur && { id: S.cur.id, prog: S.cur.prog, but: S.cur.but, fini: S.cur.fini, rate: S.cur.rate, txt: S.cur.txt }, reussies: S.reussies, tentees: S.tentees, chip: texteChip() }), get cur() { return S.cur; } };
}

/** Révision espacée : file des fiches ratées (par id de fiche). Une réussite sort la fiche de la file, un échec l'y remet. */
export function creerRevision(liste, sauvegarde) {
  const lire = () => Array.isArray(liste()) ? liste() : [];
  return {
    ratee(id) { const l = lire().filter(x => x !== id); l.push(id); sauvegarde(l.slice(-12)); },
    reussie(id) { sauvegarde(lire().filter(x => x !== id)); },
    /** Choisit l'index d'une question : une ratée d'abord (60 %), sinon une question jamais vue, sinon au hasard. */
    choisir(questions, vus, rng) {
      const dues = lire(); const idxDue = questions.map((q, i) => dues.includes(q.f) && !vus.includes(i) ? i : -1).filter(i => i >= 0);
      if (idxDue.length && rng() < 0.6) return { i: idxDue[Math.floor(rng() * idxDue.length)], revoir: true };
      const libres = questions.map((_, i) => i).filter(i => !vus.includes(i)); const src = libres.length ? libres : questions.map((_, i) => i);
      return { i: src[Math.floor(rng() * src.length)], revoir: false };
    },
    get file() { return lire().slice(); },
  };
}
