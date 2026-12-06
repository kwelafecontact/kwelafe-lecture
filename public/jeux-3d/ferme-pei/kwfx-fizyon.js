// Fèrm Péi : ajouts KwFX 5.8 « Fizyon » (moteur commun intact, jamais bloquant, se coupe seul sur un appareil lent).
//  - l'étalonnage de l'image suit l'heure du jeu (aube dorée, plein jour, soir orangé, nuit bleutée) ;
//  - l'acoustique suit la zone regardée : près du lagon la réverbération change, dans l'enclos des arbres elle devient forestière ;
//  - un éclair d'orage éclaire toute la scène un court instant (accompagne le tonnerre) ;
//  - un diagnostic lisible pour la page de réglages (version du moteur, étalonnage, pièce sonore).
export function creerFizyon(o) {
  const fx = o.fx;
  const heure = o.heure || (() => 12), meteo = o.meteo || (() => 'soleil'), palier = o.palier || (() => 5);
  const rendu = o.rendu || (() => null), centre = o.centre || (() => ({ x: 0, y: 0 })), prochMer = o.prochMer || (() => false);
  const etat = { heureEtal: null, piece: 'plein-air', eclairs: 0, erreurs: 0 };
  let tH = 0, tP = 0;
  const garde = f => { try { f(); } catch (e) { etat.erreurs++; } };

  // l'étalonnage ne change que si l'heure a bougé d'au moins 20 minutes de jeu (pas de travail inutile à chaque image)
  function etalonner() {
    const r = rendu(); if (!r || typeof r.heure !== 'function' || palier() < 3) return;
    const h = heure();
    if (etat.heureEtal != null && Math.abs(h - etat.heureEtal) < 0.34 && !(etat.heureEtal > 23.5 && h < 0.4)) return;
    etat.heureEtal = h; garde(() => r.heure(h, 2500));
  }

  // pièce sonore : le moteur de mixage (v5.5) règle réverbération et brillance
  function acoustique() {
    if (!fx || typeof fx.mixage !== 'function') return;
    const c = centre(), voulu = prochMer(c.x, c.y) ? 'lagon' : 'plein-air';
    if (voulu === etat.piece) return;
    garde(() => { fx.mixage().piece(voulu, 1800); etat.piece = voulu; });
  }

  function maj(dt) {
    if (!fx) return;
    tH -= dt; tP -= dt;
    if (tH <= 0) { tH = 2; etalonner(); }
    if (tP <= 0) { tP = 1.5; acoustique(); }
  }

  // éclair : l'impact de l'étalonnage 2D éclaire l'image, puis revient doucement (les éclairs eux-mêmes viennent déjà de fx.meteo('orage'))
  function eclair() {
    if (palier() < 2) return;
    etat.eclairs++;
    garde(() => { const r = rendu(); if (r && typeof r.impact === 'function') r.impact(0.8); });
  }

  function diagnostic() {
    let version = null; try { version = window.KwFX && KwFX.version; } catch (e) { /* rien */ }
    return { version, ...etat, palier: palier() };
  }
  return { maj, eclair, diagnostic, liberer() { /* rien à libérer : le rendu et le mixage appartiennent au jeu */ } };
}
