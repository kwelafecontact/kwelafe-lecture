/* Pirates des Mascareignes : défis du jour, série douce et succès (KwGameDesign).
   Références : défis quotidiens de Clash Royale / Genshin (3 petits buts), succès de Stardew Valley,
   série sans punition de Duolingo (on reprend à 1, jamais de reproche). Aucun minuteur, aucun achat. */
export function creerQuetes(C) {
  const { montrer, masquer, msg, celeb, ev, snd, esc, lsGet, lsSet, addLetchis, donnerOr } = C;
  const CLE = 'kw:pirates:quetes';
  const POOL = [
    { id: 'vente', t: 'Vends {n} marchandises', n: [3, 5, 8] },
    { id: 'gain', t: 'Gagne {n} pièces de bénéfice', n: [60, 120, 220] },
    { id: 'butin', t: 'Repêche {n} butins flottants', n: [2, 3, 5] },
    { id: 'peche', t: 'Pêche {n} poissons', n: [2, 3, 4] },
    { id: 'lieu', t: 'Découvre {n} lieu(x)', n: [1, 2, 3] },
    { id: 'bonne', t: 'Réponds juste à {n} questions', n: [3, 5, 8] },
    { id: 'touche', t: 'Touche {n} fois un rival', n: [2, 3, 5] },
    { id: 'escale', t: 'Fais escale dans {n} ports', n: [1, 2, 3] },
    { id: 'niveau', t: 'Réussis {n} niveaux', n: [1, 2, 3] },
  ];
  const SUCCES = [
    { id: 'v10', k: 'vente', n: 10, t: 'Petit marchand', d: 'Vendre 10 marchandises', r: 30 },
    { id: 'v60', k: 'vente', n: 60, t: 'Grand négociant', d: 'Vendre 60 marchandises', r: 90 },
    { id: 'b5', k: 'butin', n: 5, t: 'Pilleur d\'épaves', d: 'Repêcher 5 butins', r: 30 },
    { id: 'b25', k: 'butin', n: 25, t: 'Chasseur de trésors', d: 'Repêcher 25 butins', r: 90 },
    { id: 'p5', k: 'peche', n: 5, t: 'Pêcheur péi', d: 'Pêcher 5 poissons', r: 30 },
    { id: 'p30', k: 'peche', n: 30, t: 'Maître du lagon', d: 'Pêcher 30 poissons', r: 90 },
    { id: 't10', k: 'touche', n: 10, t: 'Bon canonnier', d: 'Toucher 10 fois un rival', r: 40 },
    { id: 'e8', k: 'escale', n: 8, t: 'Marin des cinq îles', d: 'Faire escale 8 fois', r: 40 },
    { id: 'l10', k: 'lieu', n: 10, t: 'Explorateur', d: 'Découvrir 10 lieux', r: 50 },
    { id: 'q30', k: 'bonne', n: 30, t: 'Tête bien faite', d: '30 bonnes réponses', r: 60 },
    { id: 'n10', k: 'niveau', n: 10, t: 'Navigateur', d: 'Réussir 10 niveaux', r: 60 },
    { id: 'g', k: 'gain', n: 500, t: 'Bourse bien garnie', d: 'Gagner 500 pièces de bénéfice', r: 80 },
  ];
  let Q = lsGet(CLE, null) || { jour: '', defis: [], serie: 0, veille: '', stats: {}, succes: {}, bonus: false };
  const sauve = () => lsSet(CLE, Q);
  const auj = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const hier = () => { const d = new Date(Date.now() - 864e5); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function graine(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function nouveauJour() {
    const j = auj(); if (Q.jour === j && Q.defis.length) return;
    Q.serie = Q.veille === hier() || Q.jour === hier() ? Q.serie : 0; /* la série repart à 1, sans reproche */
    let g = graine('pirates' + j); const pris = [], idx = [];
    while (pris.length < 3) { g = Math.imul(g, 1664525) + 1013904223 >>> 0; const i = g % POOL.length; if (idx.indexOf(i) < 0) { idx.push(i); const p = POOL[i]; g = Math.imul(g, 1664525) + 1013904223 >>> 0; pris.push({ id: p.id, t: p.t, but: p.n[pris.length], n: 0, ok: false }); } }
    Q.jour = j; Q.defis = pris; Q.bonus = false; sauve();
  }
  nouveauJour();
  function majHud() {
    const el = document.getElementById('mDefi'); if (!el) return; const f = Q.defis.filter(d => d.ok).length; el.textContent = '🎯 ' + f + '/3'; el.classList.toggle('ok', f === 3);
  }
  function compte(k, n) {
    n = n || 1; Q.stats[k] = (Q.stats[k] || 0) + n; nouveauJour();
    Q.defis.forEach(d => { if (d.id === k && !d.ok) { d.n = Math.min(d.but, d.n + n); if (d.n >= d.but) { d.ok = true; donnerOr(40); addLetchis(2); celeb('Défi réussi : +40 pièces', innerWidth / 2, innerHeight * 0.34); ev('niveau'); snd('bonne', .6); } } });
    if (!Q.bonus && Q.defis.every(d => d.ok)) { Q.bonus = true; Q.serie++; Q.veille = auj(); donnerOr(100); addLetchis(3); setTimeout(() => { msg('Trois défis réussis ! +100 pièces. Série : ' + Q.serie + ' jour' + (Q.serie > 1 ? 's' : ''), 4200); celeb('Série ' + Q.serie, innerWidth / 2, innerHeight * 0.4); ev('niveau'); }, 900); }
    SUCCES.forEach(s => { if (!Q.succes[s.id] && (Q.stats[s.k] || 0) >= s.n) { Q.succes[s.id] = 1; donnerOr(s.r); setTimeout(() => { msg('Succès « ' + s.t + ' » : +' + s.r + ' pièces', 4200); celeb(s.t, innerWidth / 2, innerHeight * 0.3); ev('record'); }, 600); } });
    sauve(); majHud();
  }
  function ecran(retour) {
    nouveauJour(); const fait = SUCCES.filter(s => Q.succes[s.id]).length;
    const L = d => '<div class="df ' + (d.ok ? 'ok' : '') + '"><span>' + (d.ok ? '✔ ' : '') + esc(d.t.replace('{n}', d.but)) + '</span><b>' + d.n + '/' + d.but + '</b></div>';
    montrer('<div id="menu" data-kw-menu><h2>Défis du jour</h2><div class="sub">Sans minuteur : ils changent chaque jour, à ton rythme.</div><div class="liste">'
      + Q.defis.map(L).join('') + '<div class="sub">Série : ' + Q.serie + ' jour' + (Q.serie > 1 ? 's' : '') + (Q.bonus ? ' · bonus pris' : ' · +100 pièces si les trois sont réussis') + '</div>'
      + '<h3>Succès (' + fait + '/' + SUCCES.length + ')</h3>' + SUCCES.map(s => '<div class="df ' + (Q.succes[s.id] ? 'ok' : '') + '"><span>' + (Q.succes[s.id] ? '★ ' : '☆ ') + esc(s.t) + ' <small>' + esc(s.d) + '</small></span><b>' + Math.min(Q.stats[s.k] || 0, s.n) + '/' + s.n + '</b></div>').join('')
      + '</div><button class="alt" id="bT">Retour</button></div>');
    const b = document.getElementById('bT'); if (b) b.onclick = retour;
  }
  return { compte, ecran, majHud, Q: () => Q, SUCCES, POOL };
}
