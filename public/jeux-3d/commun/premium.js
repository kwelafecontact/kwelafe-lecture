/* Réglages « premium » partagés par les jeux 3D (mêmes clés que les jeux 2D du cadre commun).
   Ne touche pas à KwFX : il fournit seulement la qualité d'image, les vibrations, l'option animations et des pictogrammes. */
(function () {
  var CLE_P = "kw-profil-jeu", CLE_V = "kw-vibrations", CLE_R = "kw-reglages";
  var PROFILS = [
    ["auto", "Auto", "S'adapte à ton appareil", null],
    ["eco", "Éco", "Économise la batterie", 1],
    ["equilibre", "Équilibré", "Bon compromis", 1.25],
    ["eleve", "Élevé", "Image nette", 1.75],
    ["ultra", "Ultra", "Netteté maximale", 2]
  ];
  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ecrire(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var P = {
    profils: PROFILS,
    profil: function () { var v = lire(CLE_P); for (var i = 0; i < PROFILS.length; i++) if (PROFILS[i][0] === v) return v; return "auto"; },
    setProfil: function (v) { ecrire(CLE_P, v); },
    /** Plafond de résolution : le plus bas entre celui du jeu et celui du profil choisi. */
    dpr: function (base) { var p = this.profil(), m = null; PROFILS.forEach(function (x) { if (x[0] === p) m = x[3]; }); return m ? Math.min(base, m) : base; },
    vibrationsPossibles: function () { return typeof navigator !== "undefined" && typeof navigator.vibrate === "function"; },
    vibrations: function () { return lire(CLE_V) !== "0"; },
    setVibrations: function (v) { ecrire(CLE_V, v ? "1" : "0"); },
    vibrer: function (m) { try { if (this.vibrations() && this.vibrationsPossibles()) navigator.vibrate(m); } catch (e) {} },
    /** Réglage global « Animations » du site (oui par défaut). */
    animations: function () { try { var r = JSON.parse(lire(CLE_R) || "null"); return !(r && r.animations === false); } catch (e) { return true; } },
    picto: function (nom, t) {
      var d = {
        son: '<path d="M4 9.5v5h3.6l4.6 3.8V5.7L7.6 9.5H4Z" fill="currentColor"/><path d="M15.6 9.2a4 4 0 0 1 0 5.6M18.2 6.8a7.5 7.5 0 0 1 0 10.4"/>',
        sonCoupe: '<path d="M4 9.5v5h3.6l4.6 3.8V5.7L7.6 9.5H4Z" fill="currentColor"/><path d="m16 9.5 5 5m0-5-5 5"/>',
        pause: '<path d="M8 5v14M16 5v14"/>',
        lecture: '<path d="M8 5.5v13l10-6.5Z" fill="currentColor"/>',
        etoile: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8Z" fill="currentColor"/>',
        panier: '<path d="M3.5 9.5h17l-1.7 9a2 2 0 0 1-2 1.6H7.2a2 2 0 0 1-2-1.6Z"/><path d="m8 9.5 3-5m5 5-3-5"/>',
        livre: '<path d="M12 6.5C10.3 5.2 8 4.8 4.5 5v13c3.5-.2 5.8.2 7.5 1.5 1.7-1.3 4-1.7 7.5-1.5V5c-3.5-.2-5.8.2-7.5 1.5Z"/><path d="M12 6.5v13"/>',
        reglages: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9M4 12h5M13 12h7"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/><circle cx="11" cy="12" r="2"/>',
        vague: '<path d="M3 9.5c2.3-2 4.500-2 6 0s3.700 2 6 0 3.500-1.500 6 0M3 15c2.300-2 4.500-2 6 0s3.700 2 6 0 3.500-1.500 6 0"/>',
        flamme: '<path d="M12 3.5c.8 3-1.600 4.200-1.600 6.600 0 .9.4 1.700 1.100 2.200-.1-1.400.7-2.300 1.500-3 1.700 1.700 3.600 3.300 3.600 6a5.100 5.100 0 0 1-10.200 0c0-2.300 1.100-3.700 2.200-5C9.700 8.400 11.700 6.800 12 3.500Z" fill="currentColor"/>',
        rejouer: '<path d="M5 12a7 7 0 1 0 2.400-5.300"/><path d="M4.500 4.500v4h4"/>'
      }[nom] || "";
      t = t || 24;
      return '<svg viewBox="0 0 24 24" width="' + t + '" height="' + t + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
    }
  };
  /** Remplace les emojis de boutons (data-picto="nom") par des pictogrammes. */
  P.appliquer = function (racine) { (racine || document).querySelectorAll("[data-picto]").forEach(function (e) { if (e.dataset.fait) return; e.dataset.fait = "1"; e.insertAdjacentHTML("afterbegin", P.picto(e.dataset.picto, 20) + " "); }); };

  /** Résolution adaptative (RC8). Mesure le temps de chaque image et baisse la résolution du rendu quand l'appareil peine,
      puis la remonte quand il a de la marge. N'agit qu'en profil « Auto » : un profil choisi par le joueur est respecté.
      cfg : { base (résolution voulue, ou fonction qui la donne), cible (images/s visées, 55 par défaut), min (part mini de la résolution, 0.6), appliquer(dpr) }.
      Appeler tick(dt) à chaque image (dt en secondes). Les images très longues (onglet caché, pause) sont ignorées. */
  P.resolutionAdaptative = function (cfg) {
    var base = typeof cfg.base === "function" ? cfg.base : function () { return cfg.base; }, cible = cfg.cible || 55, mini = cfg.min || 0.6, part = 1, somme = 0, n = 0, bon = 0, delai = 2.5;
    return {
      get part() { return part; },
      tick: function (dt) {
        if (P.profil() !== "auto") { if (part !== 1) { part = 1; cfg.appliquer(base()); } somme = n = bon = 0; return; }
        if (!(dt > 0) || dt > 0.25) return;
        if (delai > 0) { delai -= dt; return; }
        somme += dt; n++;
        if (somme < 1.5) return;
        var fps = n / somme, nouv = part; somme = n = 0;
        if (fps < cible * 0.75) { nouv = Math.max(mini, part - 0.15); bon = 0; }
        else if (fps > cible * 0.97) { if (++bon >= 3) { nouv = Math.min(1, part + 0.1); bon = 0; } }
        else bon = 0;
        if (Math.abs(nouv - part) > 1e-6) { part = nouv; cfg.appliquer(base() * part); }
      },
      /** Après un changement de profil ou de taille : repartir d'une mesure propre. */
      reset: function () { part = 1; somme = n = bon = 0; delai = 2.5; }
    };
  };
  window.KwPremium = P;
})();
