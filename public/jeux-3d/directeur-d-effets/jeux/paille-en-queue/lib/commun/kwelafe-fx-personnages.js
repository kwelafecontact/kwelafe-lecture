/*! KwFX Personnages 1.0 (27 décembre 2026), Kwélafé Production.
 * Les cinq personnages péi (héroïne, porteur de Mafate, marchande, gramoun, jeune d'aujourd'hui) pour tous les jeux : ils marchent, regardent, font des gestes et réagissent.
 * Deux couches : 1. les mouvements capturés (ACCAD, Ohio State University, Female1, CC BY 3.0) rangés dans les modèles ;
 *                2. par-dessus, un calcul qui corrige et complète : pas calé sur la vitesse, pieds posés sur la pente, regard, paupières, souffle, gestes, réactions, caractère.
 * Les gestes et les réactions sont calculés, pas capturés : ce sont des repères à faire valider. Longueurs en mètres, y vers le haut, le personnage regarde vers +z.
 *   KwFX_PERSONNAGES.installer({ THREE, GLTFLoader, MeshoptDecoder, scene, base }).brancher(fx);
 *   const p = fx.personnages.creer({ qui: 'gramoun', position: [0, 0, 0] }); await p.pret; p.aller(3, 2); p.geste('saluer'); p.reagir('sursaut'); // et p.maj(dt) à chaque image */
(function (racine, usine) { if (typeof module === 'object' && module.exports) module.exports = usine(); else racine.KwFX_PERSONNAGES = usine(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const VERSION = '1.0', PI = Math.PI, borne = (x, a, b) => x < a ? a : x > b ? b : x, doux = x => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); }, vers = (a, b, k) => a + (b - a) * k, angle = a => Math.atan2(Math.sin(a), Math.cos(a));
  const lisser = (vitesse, dt) => 1 - Math.exp(-vitesse * dt);          // même douceur à 30 ou à 120 images par seconde

  /* ===== qui ils sont. Le caractère s'ajoute au mouvement capturé, qui est le même pour tous. Tailles : repères, les modèles sont mis à l'échelle. ===== */
  const CARACTERE = { taille: 1.7, allure: 1, voute: 0, bras: 1, souffle: 1, curieux: 0.7, vif: 1, balance: 1 };
  const REGLAGES = { taille: [1.4, 2, 'Taille'], allure: [0.5, 1.5, 'Allure'], voute: [-0.1, 0.6, 'Dos voûté'], bras: [0, 1.6, 'Balancement des bras'], balance: [0, 2.5, 'Balancement du bassin'], souffle: [0, 2.5, 'Souffle'], curieux: [0, 1, 'Curiosité du regard'], vif: [0.4, 1.8, 'Vivacité des réactions'] };
  const QUI = {
    heroine: { nom: 'L’héroïne', fichier: 'modele', caractere: { taille: 1.70, allure: 1.05, curieux: 0.8 } },
    porteur: { nom: 'Le porteur de Mafate', fichier: 'porteur', tient: 'r', caractere: { taille: 1.78, allure: 1.1, voute: 0.14, bras: 0.85, souffle: 1.2, curieux: 0.55 } },
    marchande: { nom: 'La marchande', fichier: 'marchande', tient: 'l', caractere: { taille: 1.64, allure: 0.85, bras: 0.6, balance: 1.5, curieux: 0.9 } },
    gramoun: { nom: 'Le gramoun', fichier: 'gramoun', caractere: { taille: 1.66, allure: 0.68, voute: 0.38, bras: 0.6, souffle: 1.4, curieux: 0.6, vif: 0.65 } },
    jeune: { nom: 'La jeune d’aujourd’hui', fichier: 'jeune', caractere: { taille: 1.67, allure: 1.12, voute: 0.03, bras: 1.2, balance: 1.2, curieux: 0.85, vif: 1.25 } }
  };

  /* ===== calcul pur (testé sans image : tests/kwfx-personnages.test.cjs) ===== */
  /** deux os vers une cible : où passe le coude (ou le genou). a, cible, cote : points ; l1, l2 : longueurs. */
  function pli(a, l1, l2, cible, cote) {
    let u = [cible[0] - a[0], cible[1] - a[1], cible[2] - a[2]], n = Math.hypot(...u) || 1e-6; const d = borne(n, Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.998); u = u.map(x => x / n);
    let p = [cote[0] - a[0], cote[1] - a[1], cote[2] - a[2]]; const k = p[0] * u[0] + p[1] * u[1] + p[2] * u[2]; p = p.map((x, i) => x - k * u[i]); let m = Math.hypot(...p); if (m < 1e-6) { p = Math.abs(u[1]) < 0.9 ? [-u[0] * u[1], 1 - u[1] * u[1], -u[2] * u[1]] : [1, 0, 0]; m = Math.hypot(...p); }
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); return { milieu: a.map((v, i) => v + u[i] * x + p[i] / m * h), bout: a.map((v, i) => v + u[i] * d), atteint: n <= (l1 + l2) * 0.998 };
  }
  /** ressort amorti (une secousse qui revient) : pas exact, stable quelle que soit la cadence. e = { x, v } */
  function ressort(e, raideur, amorti, dt) { const w = Math.sqrt(raideur), z = Math.min(0.99, amorti), q = w * Math.sqrt(1 - z * z), c = Math.cos(q * dt), s = Math.sin(q * dt), f = Math.exp(-z * w * dt), b = (e.v + z * w * e.x) / q, x = f * (e.x * c + b * s); e.v = -z * w * x + f * q * (b * c - e.x * s); e.x = x; return x; }
  /** fatigue : monte quand on court (surtout en montée), redescend au repos. 0 frais, 1 épuisé. */
  function fatigue(f, vitesse, pente, dt) { const effort = Math.max(0, vitesse - 2) * 0.012 + Math.max(0, pente) * Math.abs(vitesse) * 0.06; return borne(f + (effort > 0 ? effort : -0.035) * dt, 0, 1); }
  const souffleParMinute = f => 14 + 26 * f;                               // 14 au repos, une quarantaine après l'effort : repères
  /** quel mouvement capturé montrer */
  const mouvement = (posture, v) => posture === 'couche' ? (Math.abs(v) > 0.05 ? 'Ramper' : 'Couchee') : posture === 'accroupi' ? (Math.abs(v) > 0.1 ? 'AccroupiMarche' : 'AccroupiRepos') : Math.abs(v) < 0.12 ? 'Repos' : v < 0 ? 'MarcheArriere' : v < 2.3 ? 'Marche' : 'Course';

  /* ===== les gestes. Chaque main : ancre + place, coude (direction), doigts et paume (directions), doigts refermés (0 à 1).
     x va vers l'extérieur du corps, y vers le haut, z devant ; ancre 'epaule' : en longueurs de bras ; ancres 'tete', 'hanche' et 'sol' : en mètres pour une personne de 1,70 m. ===== */
  const S = Math.sin;
  const GESTES = {
    saluer: { nom: 'Saluer', duree: 2.6, entree: 0.45, sortie: 0.5, regarde: true, pose: t => { const o = S(t * 11.5); return { d: { p: [0.5 + 0.09 * o, 0.42, 0.34], coude: [0.7, -1, 0.1], doigts: [0.32 * o, 1, 0.1], paume: [0, -0.1, 1], ferme: 0.05 }, tronc: [0, 0, -0.03], tete: [0.03, 0, 0.06] }; } },
    oui: { nom: 'Dire oui', duree: 1.5, entree: 0.2, sortie: 0.3, regarde: true, pose: t => ({ tete: [0.05 + 0.2 * S(t * 9.4), 0, 0], tronc: [0.03, 0, 0] }) },
    non: { nom: 'Dire non', duree: 1.9, entree: 0.25, sortie: 0.35, regarde: true, pose: t => ({ tete: [0.03, 0.36 * S(t * 8.6), 0], d: { p: [0.22 + 0.07 * S(t * 8.6), -0.12, 0.62], coude: [0.6, -1, -0.2], doigts: [0.35 * S(t * 8.6), 1, 0.25], paume: [0, -0.2, 1], ferme: 0.1 } }) },
    montrer: { nom: 'Montrer', duree: 2.6, entree: 0.4, sortie: 0.55, pose: () => ({ d: { p: [0.42, 0.12, 0.88], coude: [0.8, -1, 0], doigts: [0.42, 0.12, 0.9], paume: [-0.4, -1, 0], ferme: 1, index: 0 }, tronc: [0, -0.18, 0], tete: [0, -0.42, 0] }) },
    appeler: { nom: 'Appeler', duree: 2.5, entree: 0.4, sortie: 0.5, regarde: true, pose: t => { const k = doux((t - 0.45) * 5) * doux((1.9 - t) * 5); return { d: { ancre: 'tete', p: [0.085, -0.075, 0.115], coude: [1, -0.8, 0.5], doigts: [-0.12, 0.85, 0.55], paume: [-1, 0, 0.1], ferme: 0.12 }, g: { ancre: 'tete', p: [0.085, -0.075, 0.115], coude: [1, -0.8, 0.5], doigts: [-0.12, 0.85, 0.55], paume: [-1, 0, 0.1], ferme: 0.12 }, tronc: [0.10 * k - 0.05, 0, 0], tete: [-0.12, 0, 0], poitrine: 0.5 * k }; } },
    applaudir: { nom: 'Applaudir', duree: 2.6, entree: 0.35, sortie: 0.4, regarde: true, pose: t => { const o = Math.pow(0.5 + 0.5 * S(t * 19), 0.7) * 0.15, m = { ancre: 'poitrine', p: [0.032 + o, -0.02, 0.30], coude: [1, -0.9, -0.1], doigts: [-0.15, 0.75, 0.65], paume: [-1, 0, 0], ferme: 0.05 }; return { d: m, g: { ...m, doigts: [-0.02, 0.5, 0.85] }, tete: [0.03, 0, 0.04] }; } },
    etirer: { nom: 'S’étirer', duree: 3.6, entree: 0.9, sortie: 0.8, pose: t => { const k = S(borne((t - 0.6) / 2.4, 0, 1) * PI); const m = c => ({ ancre: 'epaule', p: [0.12 - 0.05 * k, 0.94, 0.05 - 0.1 * k], coude: [1, 0.1, 0.35], doigts: [-0.25, 1, 0], paume: [0, 0, 1], ferme: 0.15 }); return { d: m(), g: m(), tronc: [-0.13 * k, 0, 0.10 * S(t * 1.7) * k], tete: [-0.2 * k, 0, 0], bassin: [0, 0.012 * k, 0.03 * k], poitrine: 0.8 * k }; } },
    hanches: { nom: 'Mains sur les hanches', duree: 4.5, entree: 0.5, sortie: 0.55, pose: t => { const m = { ancre: 'hanche', p: [0.195, 0.10, -0.03], coude: [1, 0.1, -0.75], doigts: [-0.2, -0.5, 0.8], paume: [-1, 0, -0.25], ferme: 0.3 }; return { d: m, g: m, tronc: [-0.05, 0, 0], tete: [0, 0.1 * S(t * 0.9), 0.05], bassin: [0.022, 0, 0] }; } },
    lancer: { nom: 'Lancer', duree: 1.9, entree: 0.35, sortie: 0.55, pose: t => { const a = doux(t / 0.55), l = doux((t - 0.68) / 0.2), f = doux((t - 0.88) / 0.35); const p = [vers(vers(0.62, 0.35, l), -0.15, f), vers(vers(0.3, 0.45, l), -0.42, f), vers(vers(-0.38, 0.78, l), 0.62, f)]; return { d: { p, coude: [1, vers(0.1, -0.6, l), vers(-0.6, 0.1, l)], doigts: [0, vers(1, -0.5, l), vers(-0.2, 1, l)], paume: [0, vers(0, -1, l), vers(1, -0.5, l)], ferme: vers(0.85, 0.1, l) }, g: { p: [0.35, vers(-0.1, -0.7, l), vers(0.72, 0.2, l)], coude: [1, -0.8, 0], doigts: [0.1, vers(0, -1, l), 1 - 0.8 * l], paume: [0, -1, 0], ferme: 0.3 }, tronc: [vers(-0.1, 0.22, l), vers(-0.55 * a, 0.42, l), 0], bassin: [0, -0.02 - 0.03 * l, vers(-0.05 * a, 0.08, l)], tete: [-0.05, vers(0.35 * a, -0.25, l), 0] }; } },
    ramasser: { nom: 'Ramasser', duree: 3, entree: 0.7, sortie: 0.8, pose: t => { const k = doux(t / 1.05) * doux((2.75 - t) / 0.9), pris = doux((t - 1.2) / 0.25); return { d: { ancre: 'sol', p: [0.06, 0.10, 0.34], coude: [1, 0.2, -0.3], doigts: [-0.1, -0.85, 0.45], paume: [-0.75, -0.2, -0.4], ferme: 0.1 + 0.75 * pris }, g: { ancre: 'genou', p: [0.0, 0.055, 0.045], coude: [1, 0.1, -0.2], doigts: [-0.35, -0.35, 0.9], paume: [0, -1, -0.2], ferme: 0.35 }, tronc: [1.2 * k, 0, 0], tete: [-0.1 * k, 0, 0], bassin: [0, -0.56 * k, -0.17 * k] }; } }
  };

  /* ===== les réactions brèves ; les états qui durent (pluie, vent, froid, chaleur) sont dans TEMPS ===== */
  const REACTIONS = {
    sursaut: { nom: 'Sursauter', duree: 1.7, entree: 0.09, sortie: 0.75, pose: t => { const k = Math.exp(-t * 1.1), m = { p: [0.32, -0.02, 0.5], coude: [1, -0.7, -0.4], doigts: [0.15, 1, 0.15], paume: [0, 0, 1], ferme: 0.05 }; return { d: m, g: m, epaules: 0.42 * k, tronc: [-0.16 * k, 0, 0], tete: [-0.06, 0, 0], bassin: [0, -0.05 * k, -0.05 * k], cils: -0.4 }; } },
    trebucher: { nom: 'Trébucher', duree: 1.5, entree: 0.12, sortie: 0.5, pose: t => { const k = Math.exp(-t * 2.2) * S(Math.min(1, t * 5) * PI / 2), o = S(t * 13) * Math.exp(-t * 2); return { d: { p: [0.7, 0.05 + 0.2 * o, 0.45], coude: [0.5, -1, -0.5], doigts: [0.6, 0.2, 0.7], paume: [0, -1, 0.2], ferme: 0.05 }, g: { p: [0.78, 0.1 - 0.2 * o, 0.22], coude: [0.5, -1, -0.5], doigts: [0.8, 0.2, 0.4], paume: [0, -1, 0.2], ferme: 0.05 }, tronc: [0.95 * k, 0.12 * o, 0.1 * o], tete: [-0.15 * k, 0, 0], bassin: [0.02 * o, -0.09 * k, 0.09 * k] }; } },
    front: { nom: 'S’essuyer le front', duree: 2.5, entree: 0.55, sortie: 0.6, pose: t => { const g = doux((t - 0.5) / 1.1); return { d: { ancre: 'tete', p: [vers(0.03, 0.13, g), 0.085, 0.165], coude: [1, -0.25, 0.55], doigts: [-1, 0.15, vers(0.15, -0.25, g)], paume: [0.05, 0, 1], ferme: 0.25 }, tete: [0.12, 0.1 - 0.2 * g, 0], tronc: [0.05, 0, 0] }; } },
    genoux: { nom: 'Reprendre son souffle', duree: 5, entree: 0.7, sortie: 0.9, souffle: 1, pose: () => { const m = { ancre: 'genou', p: [0, 0.075, 0.035], coude: [1, 0.1, -0.35], doigts: [-0.25, -0.75, 0.6], paume: [0, -0.45, -0.9], ferme: 0.3 }; return { d: m, g: m, tronc: [0.72, 0, 0], tete: [-0.38, 0, 0], bassin: [0, -0.12, -0.15] }; } },
    tete: { nom: 'Touché à la tête', duree: 1.9, entree: 0.3, sortie: 0.6, regarde: true, pose: () => ({ d: { ancre: 'tete', p: [0.15, 0.09, 0.01], coude: [1, -0.1, 0.35], doigts: [-0.35, 0.9, -0.25], paume: [-1, -0.1, 0], ferme: 0.15 }, tete: [0.04, 0, -0.16] }) },
    ventre: { nom: 'Touché au ventre', duree: 1.5, entree: 0.16, sortie: 0.6, regarde: true, pose: t => { const k = Math.exp(-t * 1.4), m = { ancre: 'hanche', p: [0.045, 0.17, 0.165], coude: [1, -0.4, -0.2], doigts: [-1, 0, 0.2], paume: [0, 0, -1], ferme: 0.2 }; return { d: m, g: { ...m, p: [0.03, 0.225, 0.165] }, tronc: [0.32 * k, 0, 0], bassin: [0, -0.03 * k, -0.06 * k] }; } },
    epaule: { nom: 'Touché à l’épaule', duree: 1.4, entree: 0.2, sortie: 0.6, regarde: true, pose: () => ({ tronc: [0, 0, 0] }) },
    pied: { nom: 'Touché au pied', duree: 1.5, entree: 0.2, sortie: 0.5, pose: () => ({ tete: [0.55, 0, 0], tronc: [0.16, 0, 0] }) },
    assez: { nom: 'Touché trop souvent', duree: 2.8, entree: 0.4, sortie: 0.5, regarde: true, pose: t => ({ ...GESTES.hanches.pose(t), tete: [0.08, 0.26 * S(t * 6.5) * doux((2.2 - t) * 3), 0] }) }
  };
  const TEMPS = {
    beau: { nom: 'Beau temps' },
    pluie: { nom: 'Averse', pose: () => ({ d: { ancre: 'tete', p: [0.045, 0.235, 0.13], coude: [1, 0.05, 0.5], doigts: [-0.75, 0.1, 0.35], paume: [0, -1, -0.1], ferme: 0.1 }, tronc: [0.14, 0, 0], tete: [0.16, 0, 0], epaules: 0.28, cils: 0.35 }) },
    vent: { nom: 'Grand vent', pose: t => ({ d: { ancre: 'tete', p: [0.105, 0.175, 0.045], coude: [1, 0.1, 0.4], doigts: [-0.55, 0.75, -0.1], paume: [-0.75, -0.6, 0], ferme: 0.35 }, tronc: [0.02 * S(t * 3.1), 0, 0.02 * S(t * 2.3)], epaules: 0.12, cils: 0.42 }), penche: 0.13 },
    froid: { nom: 'Froid des Hauts', pose: t => { const f = 0.012 * S(t * 7) * doux(S(t * 0.7) * 3), g = 0.0035 * S(t * 61); return { d: { ancre: 'poitrine', p: [-0.135, 0.01 + f, 0.15], coude: [0.6, -1, 0.35], doigts: [-1, 0.25, -0.25], paume: [0, 0, -1], ferme: 0.25 }, g: { ancre: 'poitrine', p: [-0.12, -0.05 - f, 0.19], coude: [0.6, -1, 0.35], doigts: [-1, 0.25, -0.3], paume: [0, 0, -1], ferme: 0.25 }, epaules: 0.4 + g * 6, tronc: [0.15, g * 1.6, 0], tete: [0.13, g * 2, 0], bassin: [g, -0.012, 0] }; } },
    chaleur: { nom: 'Grosse chaleur', tous: 7, reaction: 'front', pose: () => ({ tronc: [0.06, 0, 0], tete: [0.04, 0, 0] }), lent: 0.8 }
  };

  /* ===== le modèle voyage dans un PNG sans perte (RVB, 8 bits) : relu sans canevas, que l'iPhone limite ===== */
  async function depaqueter(url) {
    const r = await fetch(url); if (!r.ok) throw new Error(url + ' : ' + r.status); const b = new Uint8Array(await r.arrayBuffer()), v = new DataView(b.buffer); if (v.getUint32(0) !== 0x89504e47) throw new Error(url + ' n’est pas un PNG');
    const l = v.getUint32(16), h = v.getUint32(20), D = []; if (b[24] !== 8 || b[25] !== 2 || b[28]) throw new Error(url + ' : PNG inattendu');
    for (let i = 8; i < b.length;) { const n = v.getUint32(i); if (v.getUint32(i + 4) === 0x49444154) D.push(b.subarray(i + 8, i + 8 + n)); i += n + 12; }
    const lu = new Uint8Array(await new Response(new Blob(D).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), W = l * 3, o = new Uint8Array(W * h);
    for (let y = 0, s = 0; y < h; y++) { const f = lu[s++], a = y * W; for (let x = 0; x < W; x++, s++) { const A = x > 2 ? o[a + x - 3] : 0, B = y ? o[a + x - W] : 0, C = x > 2 && y ? o[a + x - W - 3] : 0; let p = 0; if (f === 1) p = A; else if (f === 2) p = B; else if (f === 3) p = (A + B) >> 1; else if (f === 4) { const q = A + B - C, pa = Math.abs(q - A), pb = Math.abs(q - B), pc = Math.abs(q - C); p = pa <= pb && pa <= pc ? A : pb <= pc ? B : C; } o[a + x] = lu[s] + p; } }
    const n = new DataView(o.buffer).getUint32(0, true); return o.slice(4, 4 + n).buffer;
  }

  const UNE = { Saut: 1.15, Accroupir: 1, Relever: 1, SeCoucher: 2.2, SeRedresser: 2 };          // mouvements joués une fois, et leur vitesse
  const LIBRE = /^(Repos|Marche|Course|MarcheArriere)$/;                                          // mouvements sur lesquels les gestes et la pente s'ajoutent
  const CHARGE = /^(vacoa|tresse|panier(_anse)?|bois|letchi\d|feuille)(\.\d+)?$/;                            // bertel, panier, bâton

  function installer(cfg) {
    const T = cfg.THREE, L = new cfg.GLTFLoader(); if (cfg.MeshoptDecoder) L.setMeshoptDecoder(cfg.MeshoptDecoder); const tous = [], V = () => new T.Vector3(), Qn = () => new T.Quaternion(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);

    function creer(o) {
      o = o || {}; const corps = new T.Group(), dedans = new T.Group(), P = { corps, pretOui: false, posture: 'debout', vitesse: 0, cap: o.cap || 0, fatigue: 0, ameliore: true, temps: 'beau', vent: [0, 0], nomGeste: null, nomReaction: null, visible: true, clip: 'Repos' };
      corps.add(dedans); (o.scene || cfg.scene).add(corps); const pos = new T.Vector3(...(o.position || [0, 0, 0])), sol = () => (o.sol || cfg.sol || (() => 0)); let qui = o.qui || 'heroine', C = { ...CARACTERE }, os = {}, listeOs = [], anim = [], mix = null, A = {}, cour = null, pas = {}, passe = null, doigts = [], mesures = null, demande = 0, U = null;
      let but = null, manche = null, regard = null, auto = false, heure = 0, tAuto = 2, cil = 0, prochainCil = 2, pendu = null, souffleT = 0, touches = [], poidsTemps = 0, tempsMontre = 'beau', tTemps = 0, prochainTemps = 3, vAng = 0, accel = 0; const courants = []; // gestes et réactions en cours, le dernier au-dessus
      const secousse = { tete: [{ x: 0, v: 0 }, { x: 0, v: 0 }], tronc: [{ x: 0, v: 0 }, { x: 0, v: 0 }], bassin: [{ x: 0, v: 0 }, { x: 0, v: 0 }] }, tourneTete = { x: 0, y: 0 }, yeux = { x: 0, y: 0 }, pied = { l: 0, r: 0, b: 0, pl: 0, pr: 0 }, penche = { x: 0, z: 0 }, allonge = { a: 0, z: 0 };

      /* ---- outils du squelette : tout se passe en mètres dans le repère du personnage (dedans est détaché du monde le temps du calcul) ---- */
      const ou = (n, v) => (v || V()).setFromMatrixPosition(os[n].matrixWorld), frais = b => b.updateWorldMatrix(false, true), q1 = Qn(), q2 = Qn(), q3 = Qn(), v1 = V(), v2 = V(), v3 = V();
      const tournerMonde = (n, dq) => { const b = os[n]; b.getWorldQuaternion(q1); b.parent.getWorldQuaternion(q2); b.quaternion.copy(q2.invert().multiply(q3.copy(dq).multiply(q1))); frais(b); };
      const tournerAxes = (n, x, y, z) => { if (!os[n] || (Math.abs(x) + Math.abs(y) + Math.abs(z)) < 1e-5) return; tournerMonde(n, Qn().setFromEuler(new T.Euler(x, y, z, 'YXZ'))); };
      const viser = (n, fils, dir) => tournerMonde(n, Qn().setFromUnitVectors(ou(fils, V()).sub(ou(n, v1)).normalize(), dir.clone().normalize()));
      function membre(a, b, c, cible, cote) { const pa = ou(a, V()), pb = ou(b, V()), pc = ou(c, V()), r = pli(pa.toArray(), pa.distanceTo(pb), pb.distanceTo(pc), cible.toArray(), cote.toArray()), m = V().fromArray(r.milieu); viser(a, b, m.clone().sub(pa)); viser(b, c, V().fromArray(r.bout).sub(ou(b, v2))); return r.atteint; }
      const repere = (f, n) => { const y = f.clone().normalize(), z = n.clone().addScaledVector(y, -n.dot(y)).normalize(), x = y.clone().cross(z); return Qn().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
      /* sens de la main : vers où pointent les doigts, vers où regarde la paume */
      const mainDe = c => { const h = ou('hand_' + c, V()), f = ou('middle_01_' + c, V()).sub(h), s = ou('index_01_' + c, V()).sub(ou('pinky_01_' + c, V())); return repere(f, c === 'l' ? f.clone().cross(s) : s.clone().cross(f)); };

      function vider() { if (mix) mix.stopAllAction(); for (const c of [...dedans.children]) { dedans.remove(c); c.traverse(x => { if (x.isMesh) { x.geometry.dispose(); for (const m of [].concat(x.material)) { for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) m[k] && m[k].dispose(); m.dispose(); } } }); } os = {}; listeOs = []; A = {}; cour = null; passe = null; doigts = []; courants.length = 0; }

      /* ---- paupières et yeux : le modèle n'a ni os ni forme pour le visage. L'œil tourne sur son centre et la paupière glisse sur l'œil, dans le programme de dessin. ---- */
      function visage(sc) {
        U = { kwCil: { value: 0 }, kwYeux: { value: new T.Vector2() }, kwSourcil: { value: new T.Vector2(0, 0.3) } }; let yx = null, tetes = [], sourcils = []; sc.traverse(m => { if (!m.isSkinnedMesh) return; if (/high-poly/.test(m.name)) yx = m; else if (/eyebrow/.test(m.material.name)) sourcils.push(m); else if (/\.?body|eyelashes/.test(m.material.name)) tetes.push(m); }); if (!yx) return;
        const inv = (m) => m.skeleton.boneInverses[m.skeleton.bones.indexOf(os.head)], bb = new T.Box3().setFromBufferAttribute(yx.geometry.attributes.position), r = (bb.max.y - bb.min.y) / 2, cx = (bb.max.x - bb.min.x) / 2 - r, mx = (bb.max.x + bb.min.x) / 2, my = (bb.max.y + bb.min.y) / 2, mz = bb.max.z - r, g = new T.Vector3(mx + cx, my, mz), d = new T.Vector3(mx - cx, my, mz);
        const greffe = (m, cle, tete, corpsV, uni) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U, uni); s.vertexShader = tete + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + corpsV); }; m.customProgramCacheKey = () => cle; m.needsUpdate = true; };
        greffe(yx.material, 'kw-yeux', 'uniform vec2 kwYeux; uniform vec3 kwG; uniform vec3 kwD;\n', '{ vec3 c = transformed.x > (kwG.x + kwD.x) * .5 ? kwG : kwD; vec3 p = transformed - c; float a = kwYeux.y, b = kwYeux.x; p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz; p.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.xz; transformed = c + p; }', { kwG: { value: g }, kwD: { value: d } });
        /* sourcils : le bout intérieur se lève un peu (le modèle d'origine avait l'air fâché), et tout le sourcil monte quand on est surpris */
        for (const m of sourcils) { if (!inv(m)) continue; const M = new T.Matrix4().copy(inv(yx)).invert().multiply(inv(m)), a = m.geometry.attributes.position, w = new Float32Array(a.count), p = V(), L_ = []; for (let i = 0; i < a.count; i++) L_.push(Math.abs(p.fromBufferAttribute(a, i).applyMatrix4(M).x - mx)); const n = Math.min(...L_), x = Math.max(...L_); L_.forEach((v, i) => { w[i] = 1 - 1.35 * (v - n) / (x - n || 1); }); m.geometry.setAttribute('kwLid', new T.BufferAttribute(w, 1)); const e = r / new T.Vector3().setFromMatrixScale(M).y; greffe(m.material, 'kw-sourcils', 'attribute float kwLid; uniform vec2 kwSourcil; uniform float kwE;\n', 'transformed.y += kwE * (kwSourcil.x + kwSourcil.y * kwLid); transformed.z -= kwE * .12 * kwSourcil.x;', { kwE: { value: e } }); }
        for (const m of tetes) {
          if (!inv(m)) continue; const M = new T.Matrix4().copy(inv(yx)).invert().multiply(inv(m)), Mi = M.clone().invert(), a = m.geometry.attributes.position, w = new Float32Array(a.count), p = V(); let n = 0;
          for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(M); const c = p.x > mx ? g : d, x = (p.x - c.x) / r, y = (p.y - c.y) / r, z = (p.z - c.z) / r, R = Math.hypot(x, y, z); if (R > 1.7 || z < 0.05) continue; const e = Math.atan2(y, z) * 180 / PI, k = doux((e + 4) / 12) * (1 - doux((e - 34) / 38)) * (1 - doux((R - 1.2) / 0.5)) * (1 - doux((Math.abs(x) - 0.75) / 0.5)); if (k > 0.002) { w[i] = c === g ? k : -k; n++; } }
          if (!n) continue; m.geometry.setAttribute('kwLid', new T.BufferAttribute(w, 1)); greffe(m.material, 'kw-cils', 'attribute float kwLid; uniform float kwCil; uniform vec3 kwG; uniform vec3 kwD;\n', 'if (abs(kwLid) > .001) { vec3 c = kwLid > 0. ? kwG : kwD; vec3 p = transformed - c; float a = abs(kwLid) * kwCil; p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz; transformed = c + p * (1. + .04 * abs(kwLid) * max(kwCil, 0.)); }', { kwG: { value: g.clone().applyMatrix4(Mi) }, kwD: { value: d.clone().applyMatrix4(Mi) } });
        }
      }

      /* ---- à l'ouverture, on mesure le modèle : sa taille, et l'avance réelle de chaque marche (le pied posé recule d'autant) ---- */
      function mesurer(sc) {
        const regle = V(); let haut = 0; mix.stopAllAction(); A.Repos.play(); mix.setTime(0); sc.updateMatrixWorld(true); sc.traverse(m => { if (m.isSkinnedMesh && /\.?body/.test(m.material.name)) { const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i += 7) { m.getVertexPosition(i, regle).applyMatrix4(m.matrixWorld); if (regle.y > haut) haut = regle.y; } } });
        /* la plante des pieds touche le sol : certains modèles étaient posés quelques centimètres trop haut */
        let bas = 1; sc.traverse(m => { if (!m.isSkinnedMesh || !/\.?body|chaussure|savate|semelle/.test(m.material.name)) return; const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i += 3) { m.getVertexPosition(i, regle).applyMatrix4(m.matrixWorld); if (regle.y < bas) bas = regle.y; } }); sc.position.y -= bas; sc.updateMatrixWorld(true); haut -= bas; P.releve = bas;
        const bras = ou('upperarm_r', V()).distanceTo(ou('lowerarm_r', V())) + ou('lowerarm_r', V()).distanceTo(ou('hand_r', V())); mesures = { haut, bras, cheville: ou('foot_r', V()).y, k: haut / 1.7 }; pas = {};
        for (const n of ['Marche', 'Course', 'MarcheArriere']) { mix.stopAllAction(); const a = A[n], d = a.getClip().duration, N = 40, Pp = []; a.reset().play(); for (let i = 0; i <= N; i++) { mix.setTime(d * i / N * 0.9999); sc.updateMatrixWorld(true); Pp.push([ou('ball_r', V()), ou('ball_l', V())]); } const vs = [0, 1].flatMap(c => { const bas = Math.min(...Pp.map(q => q[c].y)), r = []; for (let i = 1; i <= N; i++) if (Pp[i][c].y < bas + 0.014 && Pp[i - 1][c].y < bas + 0.014) r.push(-(Pp[i][c].z - Pp[i - 1][c].z) / (d / N)); return r; }).sort((x, y) => x - y); pas[n] = Math.abs(vs[vs.length >> 1]) || { Marche: 1, Course: 4.4, MarcheArriere: 0.9 }[n]; }
        pas.AccroupiMarche = pas.Marche; pas.Ramper = 0.5; mix.stopAllAction();
      }

      /* l'anse du panier était soudée aux bretelles du bertel (même tresse) : ce qui tient à la main redevient une pièce à part */
      function separer(sc) { const L_ = []; sc.traverse(m => { if (m.isSkinnedMesh && /^tresse/.test(m.material.name)) L_.push(m); }); for (const m of L_) { const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, h = m.skeleton.bones.findIndex(b => b.name === 'hand_l'), A_ = [], B = [], sur = i => { let w = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === h) w += sw.getComponent(i, k); return w > 0.5; }; if (!g.index) continue; for (let t = 0; t < g.index.count; t += 3) { const f = [0, 1, 2].map(k => g.index.getX(t + k)); (f.every(sur) ? B : A_).push(...f); } if (!B.length || !A_.length) continue; const g2 = g.clone(), mat = m.material.clone(); mat.name = 'panier_anse'; g2.setIndex(B); g.setIndex(A_); const n = new T.SkinnedMesh(g2, mat); n.name = 'panier_anse'; n.bind(m.skeleton, m.bindMatrix); m.parent.add(n); } }
      function monter(g) {
        vider(); const sc = g.scene; sc.traverse(x => { if (x.isBone) { os[x.name] = x; listeOs.push(x); } if (!x.isMesh) return; x.frustumCulled = false; x.castShadow = !/cheveux_\w*[12]$/.test(x.name); x.receiveShadow = true; const m = x.material; if (m.transparent && !/high-poly/.test(m.name)) { m.transparent = false; m.alphaTest = 0.35; m.depthWrite = true; m.side = T.DoubleSide; } });
        separer(sc); dedans.add(sc); dedans.parent = null; mix = new T.AnimationMixer(sc); for (const c of g.animations) { const n = c.name.replace(/\.\d+$/, ''), a = mix.clipAction(c); if (n in UNE) { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; } A[n] = a; }
        dedans.updateMatrixWorld(true); mesurer(sc); visage(sc);
        /* le panier pend à la main : il a son propre os, qui garde l'aplomb et se balance */
        pendu = null; const pend = []; sc.traverse(x => { if (x.isSkinnedMesh && /^(panier|letchi|feuille)/.test(x.material.name)) pend.push(x); }); if (pend.length) { A.Repos.reset().play(); mix.setTime(0); dedans.updateMatrixWorld(true); const main = os.hand_l, b = new T.Bone(), prise = ou('middle_01_l', V()).lerp(ou('hand_l', v1), 0.1); prise.y -= 0.03 * mesures.k; main.add(b); for (const x of pend) { const i = x.skeleton.bones.indexOf(main); if (i < 0) continue; const L_ = x.skeleton.bones.slice(); L_[i] = b; x.bind(new T.Skeleton(L_, x.skeleton.boneInverses), x.bindMatrix); } pendu = { b, main, g: main.worldToLocal(prise), w0: main.getWorldQuaternion(Qn()), x: { x: 0, v: 0 }, z: { x: 0, v: 0 }, av: null }; mix.stopAllAction(); }
        const poing = {}; A.Course.reset().play(); mix.setTime(0); for (const n in os) if (/^(index|middle|ring|pinky|thumb)/.test(n)) poing[n] = os[n].quaternion.clone(); mix.stopAllAction(); A.Repos.reset().play(); mix.setTime(0); for (const n in poing) { const b = os[n].quaternion.clone(), dq = b.clone().invert().multiply(poing[n]); doigts.push([os[n], n, b, b.clone().multiply(dq).multiply(/thumb/.test(n) ? Qn() : dq)]); } /* la main de la course est à demi fermée : le poing va deux fois plus loin */
        mix.stopAllAction(); mix.setTime(0); anim = listeOs.map(b => [b, b.quaternion.clone(), b.position.clone()]); dedans.parent = corps; P.posture = 'debout'; jouer('Repos', 0); charge(P.porte !== false); P.pretOui = true; P.qui = qui; maj(0);
      }
      const tenus = []; const charge = v => { P.porte = v; tenus.length = 0; dedans.traverse(x => { if (x.isMesh && CHARGE.test(x.material.name)) { x.visible = v; if (/^(bois|panier|letchi|feuille)/.test(x.material.name)) tenus.push(x); } }); };
      function changer(id) { qui = QUI[id] ? id : 'heroine'; const moi = ++demande; C = { ...CARACTERE, ...QUI[qui].caractere, ...(o.caractere || {}) }; return depaqueter((o.base || cfg.base || '') + QUI[qui].fichier + '.png').then(b => L.parseAsync(b, '')).then(g => { if (moi === demande) monter(g); return P; }); }

      /* ---- mouvement capturé ---- */
      function jouer(n, fondu) { const a = A[n]; if (!a || a === cour) return a; a.reset().setEffectiveWeight(1).play(); if (cour) { if (fondu) cour.crossFadeTo(a, fondu, false); else cour.stop(); } cour = a; P.clip = n; return a; }
      function passer(n, apres) { const a = jouer(n, 0.15); if (!a) return; a.timeScale = UNE[n]; passe = { n, apres, t: 0, duree: a.getClip().duration / UNE[n] }; but = null; }
      function posture(p) { if (!P.pretOui || passe || p === P.posture) return; if (p === 'debout') passer(P.posture === 'couche' ? 'SeRedresser' : 'Relever', 'debout'); else if (P.posture !== 'debout') { posture('debout'); if (passe) passe.suite = p; } else passer(p === 'couche' ? 'SeCoucher' : 'Accroupir', p); courants.length = 0; }
      function lancer(t, table, nom, dq) { const G = table[nom]; if (!G || !P.pretOui || passe || P.posture !== 'debout') return false; courants.push({ G, nom, t: 0, genre: t, dq }); if (courants.length > 3) courants.shift(); P['nom' + t] = nom; return true; }
      const geste = n => { const c = courants.find(x => x.nom === n && x.t < x.G.duree - x.G.sortie); if (c) return true; courants.forEach(x => { x.t = Math.max(x.t, x.G.duree - x.G.sortie); }); if (n === 'ramasser') { manche = null; but = null; } return lancer('Geste', GESTES, n); };
      /** nom, puis d'où vient la cause [x, z] (dans le monde) : la tête s'y tourne */
      function reagir(n, ici) { if (!REACTIONS[n]) return false; const f = C.vif; courants.forEach(x => { x.t = Math.max(x.t, x.G.duree - x.G.sortie); }); if (!lancer('Reaction', REACTIONS, n, ici)) return false; const rel = ici ? angle(Math.atan2(ici[0] - pos.x, ici[1] - pos.z) - P.cap) : 0; if (n === 'sursaut') { secousse.tronc[0].v -= 2.2 * f * Math.cos(rel); secousse.tronc[1].v += 1.6 * f * Math.sin(rel); secousse.bassin[0].v += 0.55 * f; cil = Math.max(cil, 0.1); } return true; }
      /** touché : partie ('tete', 'epaule', 'ventre', 'pied'), côté (-1 à droite, 1 à gauche), sens de la poussée dans le repère du personnage [x, z] */
      function toucher(partie, cote, sens) { if (!P.pretOui) return null; touches = touches.filter(t => heure - t < 6); touches.push(heure); const f = C.vif, s = sens || [0, -1]; const [sx, sz] = s; if (partie === 'tete') { secousse.tete[0].v += 5 * f * sz; secousse.tete[1].v += -5 * f * sx; } else if (partie === 'epaule') { secousse.tronc[0].v += 1.1 * f * sz; secousse.tronc[1].v += -1.3 * f * sx; P.vrille = { x: (P.vrille ? P.vrille.x : 0), v: 3.4 * f * -cote * (sz < 0 ? -1 : 1) * -1 }; } else if (partie === 'ventre') secousse.bassin[0].v += 0.5 * f; const n = touches.length >= 4 ? 'assez' : partie; if (n === 'assez') touches = []; reagir(n); if (cil <= 0) cil = 1; return n; }

      /* ---- la couche calculée ---- */
      const mains = { r: { p: V(), q: Qn(), w: 0 }, l: { p: V(), q: Qn(), w: 0 } };
      /* une main tient quelque chose (bâton, panier) : le geste d'une seule main se fait avec l'autre ; pour un geste à deux mains l'objet est posé ; dans une réaction, la main garde ce qu'elle tient */
      let pose2 = 0; function ajouter(R, pose, w, genre) { const t = P.porte && QUI[qui].tient; if (t) { if (pose.d && pose.g) { if (genre === 'Geste') { if (w > 0.25) pose2 = 2; } else pose = { ...pose, [t === 'r' ? 'd' : 'g']: null }; } else if (pose.d && t === 'r') pose = { ...pose, d: null, g: pose.d, tronc: pose.tronc && [pose.tronc[0], -pose.tronc[1], -pose.tronc[2]], tete: pose.tete && [pose.tete[0], -pose.tete[1], -pose.tete[2]] }; } for (const k of ['tronc', 'tete', 'bassin']) if (pose[k]) for (let i = 0; i < 3; i++) R[k][i] += pose[k][i] * w; R.epaules += (pose.epaules || 0) * w; R.poitrine += (pose.poitrine || 0) * w; R.cils += (pose.cils || 0) * w; if (pose.d) R.r.push([pose.d, w]); if (pose.g) R.l.push([pose.g, w]); }
      function couche(dt) {
        const k = mesures.k, R = { tronc: [0, 0, 0], tete: [0, 0, 0], bassin: [0, 0, 0], epaules: 0, poitrine: 0, cils: 0, r: [], l: [] }, libre = LIBRE.test(P.clip) && !passe, bouge = borne(Math.abs(P.vitesse) / 1.2, 0, 1); pose2 = Math.max(0, pose2 - 1); let suit = false, eff = P.fatigue;
        /* le temps qu'il fait : une pose de fond, qui s'efface sous un geste */
        if (tempsMontre !== P.temps) { poidsTemps -= dt * 2.5; if (poidsTemps <= 0) { poidsTemps = 0; tempsMontre = P.temps; tTemps = 0; prochainTemps = 1.2; } } else poidsTemps = Math.min(1, poidsTemps + dt * 1.8); tTemps += dt; const W = TEMPS[tempsMontre]; let occupe = 0;
        for (let i = courants.length - 1; i >= 0; i--) { const c = courants[i]; c.t += dt * (c.genre === 'Reaction' ? 0.6 + 0.4 * C.vif : 1); if (c.t >= c.G.duree) { courants.splice(i, 1); if (P['nom' + c.genre] === c.nom) P['nom' + c.genre] = null; continue; } if (!libre) continue; const w = doux(c.t / c.G.entree) * doux((c.G.duree - c.t) / c.G.sortie); occupe = Math.max(occupe, w); if (c.G.regarde && w > 0.3) suit = true; if (c.G.souffle) eff = Math.max(eff, 0.85 * w); ajouter(R, c.G.pose(c.t), w, c.genre); }
        if (W.pose && libre) ajouter(R, W.pose(tTemps), poidsTemps * (1 - occupe) * (P.vitesse > 2.3 ? 0.35 : 1)); if (W.reaction && tTemps > prochainTemps && !courants.length && Math.abs(P.vitesse) < 0.2) { prochainTemps = tTemps + W.tous; lancer('Reaction', REACTIONS, W.reaction); }
        for (const x of tenus) x.visible = P.porte && !pose2 && P.posture !== 'couche' && !(passe && /Coucher|Redresser/.test(passe.n));
        if (!libre) { for (const e of Object.values(secousse)) for (const x of e) ressort(x, 90, 0.4, dt); }

        /* caractère, allure, vent, pente */
        const voute = C.voute * (libre ? 1 : 0.25), vx = P.vent[0], vz = P.vent[1], ca = Math.cos(P.cap), sa = Math.sin(P.cap), rx = vx * ca - vz * sa, rz = vx * sa + vz * ca, kv = libre ? borne(Math.hypot(vx, vz) / 14, 0, 1.4) * 0.13 : 0, nv = Math.hypot(vx, vz) || 1; const m = lisser(5, dt);
        penche.x += ((libre ? borne(accel * 0.035, -0.12, 0.12) + P.pente * 0.32 * bouge : 0) - kv * rz / nv - penche.x) * m; penche.z += ((libre ? borne(vAng * P.vitesse * -0.03, -0.16, 0.16) : 0) + kv * rx / nv - penche.z) * m;
        souffleT += dt * souffleParMinute(eff) / 60 * 2 * PI; const amp = (0.012 + 0.05 * eff) * C.souffle, ins = S(souffleT) * amp + R.poitrine * 0.06, tr = secousse.tronc, sb = secousse.bassin, st = secousse.tete; if (libre) { ressort(tr[0], 70, 0.32, dt); ressort(tr[1], 70, 0.32, dt); ressort(st[0], 130, 0.3, dt); ressort(st[1], 130, 0.3, dt); ressort(sb[0], 80, 0.45, dt); } if (P.vrille) ressort(P.vrille, 60, 0.35, dt); const vr = P.vrille ? P.vrille.x : 0;

        /* où vont les pieds : relevés avant de bouger le bassin */
        const pieds = {}; let baisse = 0; for (const c of ['l', 'r']) { const p = ou('foot_' + c, V()), b = ou('ball_' + c, V()); pieds[c] = { p, b, q: os['foot_' + c].getWorldQuaternion(Qn()), g: ou('calf_' + c, V()) }; let h = 0, pe = 0; if (P.posture === 'debout') { const e = corps.scale.x, au = (x, z) => (sol()(pos.x + (x * ca + z * sa) * e, pos.z + (-x * sa + z * ca) * e) - pos.y) / e; const hp = au(p.x, p.z), hb = au(b.x, b.z); h = (hp + hb) / 2; pe = Math.atan2(hb - hp, Math.hypot(b.x - p.x, b.z - p.z) || 0.1) * (1 - doux((Math.min(p.y - mesures.cheville, b.y - 0.02) - 0.02) / 0.12)); } const s = dt ? lisser(16, dt) : 1; pied[c] += (borne(h, -0.45, 0.45) - pied[c]) * s; pied['p' + c] += (borne(pe, -0.6, 0.6) - pied['p' + c]) * s; baisse = Math.min(baisse, pied[c]); }
        pied.b += (baisse - pied.b) * (dt ? lisser(10, dt) : 1);
        const oscil = (C.balance - 1) * 0.5, bas = os.pelvis, dbx = R.bassin[0] * k + (libre ? oscil * (ou('pelvis', v3).x) : 0), dby = R.bassin[1] * k + pied.b - Math.abs(sb[0].x) * 0.3 * k, dbz = R.bassin[2] * k - sb[0].x * k; const boiter = Math.abs(dbx) + Math.abs(dby) + Math.abs(dbz) + Math.abs(pied.l) + Math.abs(pied.r) + Math.abs(pied.pl) + Math.abs(pied.pr) > 0.0008;
        if (boiter) { const q = ou('pelvis', V()).add(new T.Vector3(dbx, dby, dbz)); bas.position.copy(bas.parent.worldToLocal(q)); frais(bas); }
        if (libre && Math.abs(C.balance - 1) > 0.01) { const a = ou('thigh_l', V()).sub(ou('thigh_r', v1)); tournerAxes('pelvis', 0, 0, Math.atan2(a.y, Math.abs(a.x)) * (C.balance - 1) * bouge); }

        /* allongé : le mouvement capturé laissait les jambes en l'air ; on couche le corps autour des mains, en suivant la pente */
        { let a = 0; if (P.posture === 'couche' && !passe) { const h = ou('hand_l', V()).add(ou('hand_r', v1)).multiplyScalar(0.5), fy = Math.min(ou('ball_l', v1).y, ou('foot_l', v2).y, ou('ball_r', v3).y, ou('foot_r', V()).y, ou('calf_l', V()).y, ou('calf_r', V()).y) - 0.045 * k, fz = Math.min(ou('foot_l', v1).z, ou('foot_r', v2).z); a = -Math.atan2(fy, Math.max(0.4, h.z - fz)) - Math.atan(P.pente); allonge.z = h.z; } allonge.a += (a - allonge.a) * lisser(4, dt); if (Math.abs(allonge.a) > 0.002) { const q = ou('pelvis', V()), c = Math.cos(allonge.a), s = S(allonge.a), y = q.y, z = q.z - allonge.z; q.y = y * c - z * s; q.z = allonge.z + y * s + z * c; tournerAxes('pelvis', allonge.a, 0, 0); os.pelvis.position.copy(os.pelvis.parent.worldToLocal(q)); frais(os.pelvis); } }

        /* dos, épaules */
        const px = R.tronc[0] + voute * 0.62 + penche.x + tr[0].x * 0.12, py = R.tronc[1] + vr * 0.12, pz = R.tronc[2] + penche.z + tr[1].x * 0.12; tournerAxes('spine_01', px * 0.42, py * 0.3, pz * 0.4); tournerAxes('spine_02', px * 0.33 , py * 0.35, pz * 0.35); tournerAxes('spine_03', px * 0.25 - ins, py * 0.35, pz * 0.25);
        const ep = R.epaules * 0.5 + ins * 0.8; tournerAxes('clavicle_l', 0, 0, ep); tournerAxes('clavicle_r', 0, 0, -ep);
        if (libre && Math.abs(C.bras - 1) > 0.01) for (const c of ['l', 'r']) { const ha = ou('upperarm_' + c, V()), d = ou('hand_' + c, V()).sub(ha), a = Math.atan2(d.z, -d.y); tournerAxes('upperarm_' + c, -(a - 0.12) * (C.bras - 1) * bouge * 0.8, 0, 0); }

        /* jambes : les pieds gardent leur place, le genou plie */
        if (boiter) for (const c of ['l', 'r']) { const f = pieds[c], cible = f.p.clone(); cible.y += pied[c]; const cote = f.g.clone(); cote.y += dby; cote.z += 0.45; if (R.bassin[1] < -0.05) cote.x += (c === 'l' ? 1 : -1) * 0.14; membre('thigh_' + c, 'calf_' + c, 'foot_' + c, cible, cote); const b = os['foot_' + c]; b.parent.getWorldQuaternion(q2); const lac = f.b.clone().sub(f.p).setY(0).normalize(); b.quaternion.copy(q2.invert().multiply(Qn().setFromAxisAngle(V().set(lac.z, 0, -lac.x), -pied['p' + c]).multiply(f.q))); frais(b); }

        /* mains */
        const tq = os.head.getWorldQuaternion(Qn()); for (const c of ['r', 'l']) {
          const M = R[c], s = c === 'l' ? 1 : -1; if (!M.length) { mains[c].w = 0; continue; } let wT = 0, cible = V(), coude = V(), f = V(), n = V(), ferme = 0, index = null; const h0 = ou('hand_' + c, V()), eps = ou('upperarm_' + c, V()), buste = ou('spine_03', V());
          for (const [m1, w] of M) { const p = m1.p, a = V(), ex = m1.ancre || 'epaule'; if (ex === 'epaule') a.copy(eps).add(v1.set(p[0] * s, p[1], p[2]).multiplyScalar(mesures.bras * 1.0)); else { const q = v1.set(p[0] * s, p[1], p[2]).multiplyScalar(k); if (ex === 'tete') a.copy(ou('head', V())).add(q.applyQuaternion(tq.clone().multiply(P.tete0i))); else if (ex === 'poitrine') { a.copy(ou('clavicle_l', V()).add(ou('clavicle_r', v2)).multiplyScalar(0.5)); a.y -= 0.17 * k; a.add(q); } else if (ex === 'hanche') a.copy(ou('pelvis', V())).add(q); else if (ex === 'genou') a.copy(ou('calf_' + c, V())).add(q); else if (ex === 'sol') { a.copy(q); a.y += pied[c]; } } cible.addScaledVector(a, w); coude.addScaledVector(v1.set(m1.coude[0] * s, m1.coude[1], m1.coude[2]), w); f.addScaledVector(v1.set(m1.doigts[0] * s, m1.doigts[1], m1.doigts[2]).normalize(), w); n.addScaledVector(v1.set(m1.paume[0] * s, m1.paume[1], m1.paume[2]).normalize(), w); ferme += m1.ferme * w; if (m1.index != null) index = m1.index; wT += w; }
          cible.multiplyScalar(1 / wT); const w = Math.min(1, wT); cible.lerpVectors(h0, cible, w); const milieu = ou('lowerarm_' + c, V()), cote = milieu.clone().lerp(eps.clone().addScaledVector(coude.normalize(), 0.5), w); const avant = os['hand_' + c].getWorldQuaternion(Qn()); membre('upperarm_' + c, 'lowerarm_' + c, 'hand_' + c, cible, cote);
          /* la main tourne ; l'avant-bras prend la moitié de la torsion, comme le vrai */
          const actuelle = mainDe(c), voulue = repere(f, n), dq = voulue.multiply(actuelle.invert()); const part = Qn().slerp(dq, w), axe = ou('hand_' + c, V()).sub(ou('lowerarm_' + c, v2)).normalize(), tw = 2 * Math.atan2(part.x * axe.x + part.y * axe.y + part.z * axe.z, part.w); const torsion = Qn().setFromAxisAngle(axe, angle(tw) * 0.55); tournerMonde('lowerarm_' + c, torsion); tournerMonde('hand_' + c, part.multiply(torsion.invert()));
          ferme /= wT; for (const [b, nom, ouvert, poing] of doigts) if (nom.endsWith('_' + c)) b.quaternion.slerp(q1.copy(ouvert).slerp(poing, index != null && /^index/.test(nom) ? index : ferme), w); frais(os['hand_' + c]); mains[c].w = w;
        }

        balancer(dt);

        /* regard : la tête suit, les yeux d'abord, sans dépasser ce que le cou permet */
        const th = ou('head', V()); let ax = 0, ay = 0, wR = 0; const vise = suit && P.oeil ? P.oeil : regard; if (vise && P.posture !== 'couche') { const e = corps.scale.x, dx = (vise.x - pos.x) / e, dz = (vise.z - pos.z) / e, lx = dx * ca - dz * sa - th.x, lz = dx * sa + dz * ca - th.z, ly = (vise.y - pos.y) / e - th.y - 0.09 * k; ay = Math.atan2(lx, lz); ax = -Math.atan2(ly, Math.hypot(lx, lz)); wR = Math.abs(ay) > 2.3 ? 0 : suit ? 1 : C.curieux; }
        const tx = borne(ax, -0.6, 0.6) * 0.8 * wR, ty = borne(ay, -1.15, 1.15) * 0.8 * wR, mt = lisser(5.5 * C.vif, dt || 1), my = lisser(22, dt || 1); tourneTete.x += (tx - tourneTete.x) * mt; tourneTete.y += (ty - tourneTete.y) * mt;
        const hx = tourneTete.x * (wR || 1) + R.tete[0] - px * (vise || C.voute > 0 ? 0.75 : 0.35) + st[0].x * 0.14, hy = tourneTete.y + R.tete[1] - py * 0.6, droit = v1.set(0, 1, 0).applyQuaternion(os.head.getWorldQuaternion(q1).multiply(P.tete0i)), hz = R.tete[2] - pz * 0.5 + st[1].x * 0.14 + (libre ? Math.atan2(droit.x, droit.y) * 0.55 : 0); /* la tête du mouvement capturé penchait beaucoup sur le côté */ tournerAxes('neck_01', hx * 0.42, hy * 0.42, hz * 0.4); tournerAxes('head', hx * 0.58, hy * 0.58, hz * 0.6);
        const zx = borne(ay * wR - tourneTete.y, -0.5, 0.5), zy = borne(ax * wR - tourneTete.x, -0.35, 0.35); yeux.x += (zx - yeux.x) * my; yeux.y += (zy - yeux.y) * my; if (U) U.kwYeux.value.set(yeux.x, yeux.y);
        if (U) { const u = U.kwSourcil.value, k2 = lisser(10, dt || 1), n = P.nomReaction; u.x += ((n === 'sursaut' ? 0.5 : n === 'assez' ? -0.12 : suit ? 0.16 : 0) - u.x) * k2; u.y += ((n === 'assez' ? -0.1 : n === 'tete' || n === 'ventre' || tempsMontre === 'froid' ? 0.6 : 0.36) - u.y) * k2; }
        /* paupières */
        prochainCil -= dt; if (prochainCil <= 0) { cil = 1; prochainCil = 2.2 + 3.6 * ((heure * 0.618) % 1); } if (cil > 0) cil = Math.max(0, cil - dt / 0.17); if (U) U.kwCil.value = 0.62 * borne(Math.max(S(cil * PI), P.yeuxFermes || 0) + R.cils * (1 - S(cil * PI)), -0.25, 1);
      }

      /* le panier : un pendule tiré par l'accélération de la main */
      function balancer(dt) { if (!pendu) return; const D = pendu, m = D.main.localToWorld(D.g.clone()), v = D.av ? m.clone().sub(D.av).multiplyScalar(1 / Math.max(dt, 1e-3)) : V(); if (dt && D.av && D.vit) { D.x.v += borne((v.z - D.vit.z) * 1.1, -0.8, 0.8) + accel * dt * 1.1; D.z.v -= borne((v.x - D.vit.x) * 1.1, -0.8, 0.8); } D.av = m; D.vit = v; ressort(D.x, 80, 0.38, dt); ressort(D.z, 80, 0.38, dt); D.x.x = borne(D.x.x, -0.45, 0.45); D.z.x = borne(D.z.x, -0.45, 0.45);
        const R = D.main.getWorldQuaternion(Qn()).invert().multiply(Qn().setFromEuler(new T.Euler(D.x.x, 0, D.z.x))).multiply(D.w0); D.b.quaternion.copy(R); D.b.position.copy(D.g).sub(D.g.clone().applyQuaternion(R)); frais(D.b); }

      /* ---- à chaque image ---- */
      function maj(dt) {
        if (!P.pretOui) return; dt = borne(dt || 0, 0, 0.1) /* une première image datée d'avant l'ouverture donnait un temps négatif, et les ressorts s'emballaient */; heure += dt; const f = sol(), e = C.taille / mesures.haut; corps.scale.setScalar(e);
        if (auto) penserSeul(dt);
        /* où aller */
        let vx = 0, vz = 0, veut = 0; const lent = TEMPS[P.temps].lent || 1, vMax = P.posture === 'couche' ? 0.4 : P.posture === 'accroupi' ? 0.85 : 0; if (manche) { vx = manche.x; vz = manche.z; veut = Math.hypot(vx, vz); veut = manche.recule ? -0.95 : veut < 0.05 ? 0 : manche.vite ? 4.3 : veut < 0.6 ? 0.9 : 1.4; } else if (but) { vx = but.x - pos.x; vz = but.z - pos.z; const d = Math.hypot(vx, vz); if (d < 0.12) { but = null; const g = P.arrive; P.arrive = null; if (g) g(); } else veut = Math.min(but.vite ? 4.3 : 1.4, 0.25 + d * 1.6); }
        const retenu = courants.some(c => c.nom === 'ramasser' || c.nom === 'genoux' || (c.nom === 'sursaut' && c.t < 0.7)); if (passe || retenu) veut = 0; veut *= vMax ? 0 : C.allure * lent * (1 - 0.35 * P.fatigue); if (vMax && (manche || but) && !passe) veut = manche && manche.recule ? -vMax * 0.6 : vMax; if (P.essai && !passe && P.posture === 'debout') veut = P.essai;
        if (veut !== 0 && !(manche && manche.recule) && !P.essai) { const cap = Math.atan2(vx, vz), d = angle(cap - P.cap), va = borne(d * 7, -4.4, 4.4); vAng += (va - vAng) * lisser(12, dt); veut *= borne(1.25 - Math.abs(d) * 0.9, 0.08, 1); } else vAng += (0 - vAng) * lisser(12, dt); P.cap = angle(P.cap + vAng * dt);
        const dirx = S(P.cap), dirz = Math.cos(P.cap); P.pente = (f(pos.x + dirx * 0.35, pos.z + dirz * 0.35) - f(pos.x - dirx * 0.35, pos.z - dirz * 0.35)) / 0.7; veut *= borne(1 - P.pente * 0.9, 0.45, 1.1); const av = P.vitesse, acc = Math.abs(veut) > Math.abs(av) ? 3.6 : 6; P.vitesse += borne(veut - av, -acc * dt, acc * dt); if (dt) accel += ((P.vitesse - av) / dt - accel) * lisser(8, dt); P.fatigue = fatigue(P.fatigue, P.vitesse, P.pente, dt);
        if (!P.essai && dt) { const nx = pos.x + dirx * P.vitesse * dt, nz = pos.z + dirz * P.vitesse * dt; if (!o.libre || o.libre(nx, nz)) { pos.x = nx; pos.z = nz; } else { if (P.vitesse > 2.6 && !courants.length) reagir('trebucher'); P.vitesse = 0; but = null; } } const y = f(pos.x, pos.z); pos.y += (y - pos.y) * (dt ? lisser(18, dt) : 1); corps.position.copy(pos); corps.rotation.y = P.cap;
        if (P.fatigue > 0.75 && Math.abs(P.vitesse) < 0.15 && veut === 0 && !courants.length && !P.repris) { P.repris = true; lancer('Reaction', REACTIONS, 'genoux'); } if (P.fatigue < 0.4) P.repris = false;

        /* mouvement capturé : on rend d'abord sa pose à chaque os (le mélangeur ne réécrit pas une valeur inchangée) */
        for (const [b, q, p] of anim) { b.quaternion.copy(q); b.position.copy(p); }
        if (passe) { passe.t += dt; if (passe.t >= passe.duree - 0.12) { const s = passe.suite; if (passe.apres) P.posture = passe.apres; passe = null; if (s) posture(s); } }
        if (!passe) { const n = mouvement(P.posture, P.vitesse), a = jouer(n, 0.24), re = Math.abs(P.vitesse) / e; if (a) a.timeScale = pas[n] ? (P.ameliore ? borne(re / pas[n], n === 'Course' ? 0.75 : 0.35, 2) : 1) : 1; }
        mix.update(dt); for (const x of anim) { x[1].copy(x[0].quaternion); x[2].copy(x[0].position); }
        if (!P.ameliore) { if (pendu) { pendu.b.quaternion.identity(); pendu.b.position.set(0, 0, 0); pendu.av = null; } if (U) { U.kwCil.value = 0; U.kwYeux.value.set(0, 0); U.kwSourcil.value.set(0, 0); } return; }
        dedans.parent = null; dedans.updateMatrixWorld(true); if (!P.tete0i) P.tete0i = os.head.getWorldQuaternion(Qn()).invert(); couche(dt); dedans.parent = corps;
      }

      /* ---- quand on le laisse vivre : il regarde, se pose, marche un peu. Suite tirée du nombre d'or, la même à chaque fois ---- */
      let nA = Math.abs(Object.keys(QUI).indexOf(qui)) * 3; function penserSeul(dt) { tAuto -= dt; if (tAuto > 0 || but || courants.length || passe || P.posture !== 'debout') return; nA++; const u = (nA * 0.6180339887) % 1, L_ = ['hanches', 'etirer', 'oui', 'montrer']; if (u < 0.55) { const a = nA * 2.399963, r = 1.2 + 2.6 * ((nA * 0.754877) % 1), c = P.maison || [0, 0]; but = { x: c[0] + S(a) * r, z: c[1] + Math.cos(a) * r }; tAuto = 1.5 + 3 * u; } else { if (u > 0.68) geste(L_[nA % 4]); tAuto = 3 + 3 * u; } }

      Object.assign(P, { changer, maj, geste, reagir, toucher, prendre: posture, charge, position: pos, os: n => os[n], place: n => os[n] && os[n].getWorldPosition(V()), squelette: () => { let r = null; dedans.traverse(x => { if (!r && x.isBone && !x.parent.isBone) r = x; }); return r; },
        sauter: () => { if (P.pretOui && !passe) { if (P.posture !== 'debout') posture('debout'); else { courants.length = 0; passer('Saut', null); } } },
        aller: (x, z, vite) => new Promise(r => { manche = null; but = { x, z, vite: !!vite }; P.arrive = r; }), diriger: (x, z, vite, recule) => { if (x || z || recule) { manche = { x, z, vite, recule }; but = null; } else manche = null; }, arreter: () => { manche = null; but = null; P.essai = 0; },
        regarder: p => { regard = p || null; }, vivre: b => { auto = !!b; if (!b) but = null; else tAuto = 0.5; }, enMarche: () => !!(but || manche), occupe: () => courants.length > 0 || !!passe,
        regler: r => { Object.keys(r || {}).forEach(n => { if (n in CARACTERE && isFinite(r[n])) C[n] = borne(+r[n], REGLAGES[n][0], REGLAGES[n][1]); }); return { ...C }; }, caractere: () => ({ ...C }), origine: () => { C = { ...CARACTERE, ...QUI[qui].caractere }; return { ...C }; },
        etat: () => ({ qui, clip: P.clip, posture: P.posture, vitesse: P.vitesse, cap: P.cap, fatigue: P.fatigue, geste: P.nomGeste, reaction: P.nomReaction, souffle: souffleParMinute(P.fatigue), taille: C.taille, pas: { ...pas }, modele: mesures && mesures.haut, releve: P.releve, passe: passe && passe.n, pied: { ...pied } }),
        liberer: () => { demande++; vider(); corps.removeFromParent(); P.pretOui = false; const i = tous.indexOf(P); if (i >= 0) tous.splice(i, 1); } });
      P.pret = changer(qui); tous.push(P); return P;
    }

    const api = { creer, tous: () => tous.slice(), maj: dt => tous.forEach(p => p.maj(dt)), qui: () => Object.keys(QUI), brancher: fx => { fx.personnages = api; return api; } }; return api;
  }
  const noms = t => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.nom]));
  const API = { VERSION, installer, qui: () => Object.fromEntries(Object.entries(QUI).map(([k, v]) => [k, { nom: v.nom, caractere: { ...CARACTERE, ...v.caractere } }])), gestes: () => noms(GESTES), reactions: () => noms(REACTIONS), temps: () => noms(TEMPS), reglages: () => ({ ...REGLAGES }), pli, ressort, fatigue, souffleParMinute, mouvement, _GESTES: GESTES, _REACTIONS: REACTIONS, _TEMPS: TEMPS };
  const SAVOIR = {
    sujet: 'personnages : mouvements, gestes, réactions, caractère', version: VERSION, date: '2026-12-27', moduleNom: 'kwelafe-fx-personnages.js',
    resume: 'Les cinq personnages péi pour tous les jeux : mouvements capturés dessous, calcul par-dessus (cadence calée sur la vitesse, pieds sur la pente, regard, paupières, souffle, gestes, réactions, panier qui pend). fx.personnages.creer({ qui, position }).',
    quand: ['jeu où l\'on marche', 'habitant qu\'on croise', 'personnage qui parle, salue ou réagit', 'ville ou marché à peupler'],
    regles: [
      'Rendre la pose capturée à chaque os avant mix.update : Three.js ne réécrit pas une valeur inchangée, et les corrections s\'ajouteraient d\'image en image.',
      'Mesurer l\'avance de la marche sur le modèle (recul du pied posé) et régler la cadence dessus : le pied ne glisse plus.',
      'Un temps négatif ou très long entre deux images se borne à 0 et 0,1 seconde avant tout ressort.',
      'Une main qui tient un objet ne fait pas le geste : c\'est l\'autre ; un panier pend toujours d\'aplomb.',
      'Une danse ou un geste de l\'île ne s\'invente pas : il faut une vraie référence.',
      'Créditer ACCAD (Ohio State University, CC BY 3.0) dès qu\'un de ces personnages est à l\'écran.' ] };
  { const g = typeof window !== 'undefined' ? window : globalThis; if (g.KwFX_SAVOIRS) { try { g.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } }
  return API;
});
