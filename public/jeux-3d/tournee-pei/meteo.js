/* La météo dynamique de la tournée : une seule simulation, KwFX_METEO. Elle enchaîne les temps toute seule ; le bouton permet d'en choisir un.
   Pas de cyclone ici : pendant une alerte, on ne prend pas la route. */
const SUITE = [['beau', 'Soleil', 30], ['nuageux', 'Nuages', 16], ['farine', 'Farine', 18], ['averse', 'Averse', 30], ['eclaircie', 'Éclaircie', 22], ['brume', 'Brouillard', 26], ['ventFort', 'Vent fort', 18], ['orage', 'Orage', 32]];
export function creerMeteo(sur) {
  const W = window.KwFX_METEO, M = W.creer({ graine: 974, heure: 16.7, jour: 358, cote: 'ouest', echelle: 240, temps: 'beau' });
  const amb = W.ambiance(M, { fichiers: './voisins/kwfx-meteo-labo/kwfx-sons/biblio/meteo/', volume: .55 });
  let auto = true, i = 0, t = 0, e = M.etat(), son = true, touche = false;
  const poser = () => { M.forcer(SUITE[i][0], { garder: true }); t = 0; sur(nom(), auto); };
  const nom = () => SUITE[i][1];
  const ecouter = () => { if (!touche) return; if (son && !document.hidden) amb.demarrer(); else amb.couper(); };
  M.forcer('beau', { garder: true });
  document.addEventListener('visibilitychange', ecouter);
  return {
    maj(dt) { t += dt; if (auto && t > SUITE[i][2]) { i = (i + 1) % SUITE.length; poser(); } M.regler({ heure: 16.7 }); M.avancer(dt); e = M.etat(); amb.maj(dt); return e; },
    etat: () => e, nom, auto: () => auto,
    /* le bouton : chaque toucher passe au temps suivant ; après le dernier, la météo reprend la main */
    suivant() { if (auto) { auto = false; i = (i + 1) % SUITE.length; } else if (i === SUITE.length - 1) { auto = true; i = 0; } else i++; poser(); },
    choisir(id) { const k = SUITE.findIndex(s => s[0] === id); if (k < 0) return; auto = false; i = k; poser(); },
    eveiller() { if (touche) return; touche = true; ecouter(); },
    son(oui) { son = oui; touche = true; ecouter(); }
  };
}
