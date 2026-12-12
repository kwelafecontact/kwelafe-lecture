/* Labos péi : gestionnaire de performances commun (performances.js, copie locale non modifiée).
 * Expose window.KwPerf, note le démarrage dans le journal et suit l'audio quand la page passe en arrière-plan. */
import * as P from './performances.js';
window.KwPerf = P;
try { P.journal('labo', document.title); } catch (e) { /* jamais bloquant */ }
