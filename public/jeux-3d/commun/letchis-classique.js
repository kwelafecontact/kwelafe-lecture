// Kwélafé Production : letchis précieux pour les jeux écrits en script classique
// (sans import). Charger avec <script type="module" src="../commun/letchis-classique.js" data-jeu="mon-jeu"></script>
// puis, à la fin de la partie : window.KwLetchisFin && KwLetchisFin.envoyer(etoiles, 'probleme' | 'trankil', conteneur?)
import { brancherLetchis } from './letchis-jeu.js';

// document.currentScript est toujours null dans un module : on retrouve la balise par son adresse.
const balise = document.querySelector('script[data-jeu][src*="letchis-classique"]');
const jeu = (balise && balise.dataset.jeu) || (location.pathname.split('/').filter(Boolean).filter(x => !/\.html?$/.test(x)).slice(-1)[0]);
const lt = brancherLetchis({ jeu, THREE: null, camera: null, taille: () => ({ W: window.innerWidth, H: window.innerHeight }), boiteFin: null, mode: 'probleme' });
window.__ltBranche = true;
window.KwLetchisFin = {
  lt,
  /** etoiles : 0 à 3. cible : élément où ranger la boîte des gains (avant son premier bouton si besoin). */
  envoyer(etoiles, mode, cible, avant) {
    try {
      if (!lt.actif()) return;
      if (cible) cible.insertBefore(lt.boite, avant && avant.parentNode === cible ? avant : null);
      lt.mode(mode || 'probleme');
      const e = Math.max(0, Math.min(3, etoiles | 0));
      document.body.classList.add('kw-lt-fin');
      lt.envoyerPartie({ score: e * 60, coupes: e, precieux: 0, multi: 0 });
    } catch (err) { /* le jeu continue sans les letchis */ }
  },
  cacher() { try { lt.cacherGains(); document.body.classList.remove('kw-lt-fin'); } catch (e) {} },
};
