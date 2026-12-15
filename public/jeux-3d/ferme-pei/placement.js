// Fèrm Péi : règle d'écran « jamais de chevauchement ».
// Règle : deux éléments d'interface ne se superposent jamais. Les éléments fixes (niveau, pièces, menu, commandes,
// outils, barre de graines) ont leur place ; l'horloge et les messages passagers (toast, sauvegarde, ouvriers,
// alerte) se rangent dans la première place libre, du haut vers le bas, au plus près du centre ; l'aide est posée
// au-dessus de la barre de graines. Si un conflit persiste, l'élément le moins important s'efface un instant.
export function creerPlacement() {
  const $ = id => document.getElementById(id);
  const FIXES = ['niveau', 'journee', 'pastPieces', 'pastGrenier', 'btnMarche', 'btnMenu', 'commandes', 'outils', 'barre'];
  const PASSAGERS = ['vie-horloge', 'vie-alerte', 'toast', 'ouvriers-pastille', 'sauveOk'];   // du plus important au moins important
  const vis = e => { if (!e) return false; const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; const r = e.getBoundingClientRect(); return r.width > 8 && r.height > 8; };
  const inter = (a, b, m = 3) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > m && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > m;
  const rect = (l, t, w, h) => ({ left: l, top: t, right: l + w, bottom: t + h });
  const P = {};
  function poser(e, obst, y0) {                         // première place libre, au plus près du centre
    const r = e.getBoundingClientRect(), w = r.width, h = r.height, W = innerWidth, cx = (W - w) / 2;
    for (let y = y0; y < innerHeight - h - 4; y += 6) {
      let best = null;
      for (let x = 4; x <= W - w - 4; x += 6) { const c = rect(x, y, w, h); if (obst.some(o => inter(c, o))) continue; if (best == null || Math.abs(x - cx) < Math.abs(best - cx)) best = x; }
      if (best != null) { e.style.right = 'auto'; e.style.bottom = 'auto'; e.style.transform = 'none'; e.style.left = best + 'px'; e.style.top = y + 'px'; return rect(best, y, w, h); }
    }
    return null;
  }
  P.passe = () => {
    const co = $('coach'), ba = $('barre');
    if (vis(co) && vis(ba)) co.style.bottom = Math.max(4, innerHeight - ba.getBoundingClientRect().top + 8) + 'px';
    { const j = $('journee'), c = $('commandes'); if (vis(j) && vis(c) && inter(j.getBoundingClientRect(), c.getBoundingClientRect())) c.style.top = (j.getBoundingClientRect().bottom + 8) + 'px'; }
    const obst = []; for (const id of FIXES) { const e = $(id); if (vis(e)) obst.push(e.getBoundingClientRect()); }
    if (vis(co)) obst.push(co.getBoundingClientRect());
    let y0 = 8;
    for (const id of PASSAGERS) {
      const e = $(id); if (!e) continue; e.classList.remove('ecarte'); if (!vis(e)) continue;
      const c = poser(e, obst, id === 'vie-horloge' ? 8 : y0); if (c) { obst.push(c); if (id !== 'vie-horloge') y0 = Math.min(y0, c.top); }
    }
    if (co) co.classList.remove('ecarte');   // sinon le bandeau du but, une fois effacé, ne revenait jamais (invisible, donc jamais réexaminé)
    const ordre = [...FIXES, 'vie-horloge', 'vie-alerte', 'toast', 'coach', 'ouvriers-pastille', 'sauveOk'], gardes = [];
    for (const id of ordre) { const e = $(id); if (!vis(e)) continue; const r = e.getBoundingClientRect(); if (!FIXES.includes(id) && gardes.some(g => inter(r, g.r))) { e.classList.add('ecarte'); continue; } gardes.push({ id, r }); }
  };
  P.audit = () => { const v = [...FIXES, ...PASSAGERS, 'coach'].map(id => ({ id, e: $(id) })).filter(o => vis(o.e) && !o.e.classList.contains('ecarte')), out = [];
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (inter(v[i].e.getBoundingClientRect(), v[j].e.getBoundingClientRect())) out.push([v[i].id, v[j].id]);
    return out; };
  let t = 0; P.maj = dt => { t -= dt; if (t > 0) return; t = 0.3; P.passe(); };
  const st = document.createElement('style'); st.textContent = '.ecarte{opacity:0!important;pointer-events:none!important}'; document.head.appendChild(st);
  return P;
}
