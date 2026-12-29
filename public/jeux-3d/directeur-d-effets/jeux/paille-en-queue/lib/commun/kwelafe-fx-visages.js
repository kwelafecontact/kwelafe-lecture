/* KwFX Visages 1.0 : les expressions et les paroles, pour tous les personnages (KwFX_VISAGES).
 * Un visage = dix-sept muscles, entre 0 et 1. Le calcul (expressions, paroles, vitesses) est pur et se teste sans image ; le dessin déplace les points du visage dans la carte graphique, avec une seule petite table commune à toute la foule.
 * KwFX_PERSONNAGES s'en sert tout seul quand ce fichier est chargé avant lui : P.exprimer('sourire'), P.parler('Bonzour ! Koman i lé ?'), P.humeur = 'content'. Aucun son, aucune voix : seules les lèvres bougent.
 * Table : jeux/commun/visage/ (outils/personnages/visages.py, formes d'expression de MakeHuman, CC0). */
(function (G) {
  'use strict';
  const VERSION = '1.0', borne = (x, a, b) => x < a ? a : x > b ? b : x, doux = x => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); };
  const MUSCLES = ['ouvre', 'coins', 'tire', 'avance', 'pince', 'serre', 'leve', 'baisse', 'entrouvre', 'sourcil_g', 'sourcil_d', 'interieur', 'fronce', 'plisse', 'ecarquille', 'ferme', 'nez'], N = MUSCLES.length, I = Object.fromEntries(MUSCLES.map((m, i) => [m, i]));
  /* ===== les expressions : quels muscles, et combien ===== */
  const EXPRESSIONS = {
    neutre: { nom: 'Tranquille', m: {} },
    content: { nom: 'Petit sourire', m: { coins: 0.36, plisse: 0.12 } },
    sourire: { nom: 'Sourire', m: { coins: 0.8, plisse: 0.34, leve: 0.12, sourcil_g: 0.12, sourcil_d: 0.12 } },
    rire: { nom: 'Rire', m: { coins: 1, ouvre: 0.34, leve: 0.4, plisse: 0.72, nez: 0.2, sourcil_g: 0.2, sourcil_d: 0.2 }, vague: 5.2 },
    surprise: { nom: 'Surprise', m: { sourcil_g: 1, sourcil_d: 1, interieur: 0.45, ecarquille: 0.85, ouvre: 0.42, avance: 0.22 } },
    souci: { nom: 'Inquiétude', m: { interieur: 1, fronce: 0.2, baisse: 0.4, serre: 0.15 } },
    triste: { nom: 'Tristesse', m: { interieur: 1, baisse: 0.85, plisse: 0.25, ferme: 0.12 } },
    agace: { nom: 'Agacement', m: { fronce: 1, serre: 0.45, plisse: 0.35, nez: 0.25 } },
    degout: { nom: 'Ça sent mauvais', m: { nez: 1, leve: 0.4, fronce: 0.55, plisse: 0.4, baisse: 0.35 } },
    reflexion: { nom: 'Réflexion', m: { sourcil_d: 0.85, fronce: 0.2, pince: 0.28, plisse: 0.12 } },
    soleil: { nom: 'Soleil dans les yeux', m: { plisse: 0.72, fronce: 0.6, leve: 0.22, nez: 0.25 } },
    effort: { nom: 'Effort', m: { fronce: 0.75, plisse: 0.65, tire: 0.55, entrouvre: 0.4, nez: 0.3 } }
  };
  /* vitesse de chaque muscle (par seconde) : les sourcils et les paupières partent vite, un sourire monte en une demi-seconde environ */
  const VITE = Float32Array.from(MUSCLES, m => ({ ferme: 60, sourcil_g: 15, sourcil_d: 15, interieur: 13, ecarquille: 20, coins: 7.5, leve: 8, plisse: 8, ouvre: 11 }[m] || 9));
  const BOUCHE = new Set(['ouvre', 'coins', 'tire', 'avance', 'pince', 'serre', 'leve', 'baisse', 'entrouvre'].map(m => I[m]));

  /* ===== les paroles : on lit les lettres du français et du créole, et on en tire des formes de bouche ===== */
  const FORMES = { a: { ouvre: 0.64, tire: 0.08 }, e: { ouvre: 0.37, tire: 0.36 }, eu: { ouvre: 0.24, avance: 0.32 }, i: { ouvre: 0.11, tire: 0.6, coins: 0.12 }, o: { ouvre: 0.34, avance: 0.5, pince: 0.12 }, ou: { ouvre: 0.12, avance: 0.66, pince: 0.6 }, an: { ouvre: 0.55, avance: 0.14 }, on: { ouvre: 0.22, avance: 0.55, pince: 0.25 }, in: { ouvre: 0.44, tire: 0.32 },
    mbp: { serre: 0.95 }, fv: { ouvre: 0.05, serre: 0.3, leve: 0.32 }, dent: { ouvre: 0.13, tire: 0.2, entrouvre: 0.2 }, ch: { ouvre: 0.12, avance: 0.5, entrouvre: 0.2 }, fond: { ouvre: 0.22, tire: 0.05 }, w: { ouvre: 0.12, avance: 0.6, pince: 0.35 }, rien: {} };
  const DUREE = { voyelle: 0.115, consonne: 0.062, ferme: 0.078 }, VOYELLES = new Set(['a', 'e', 'eu', 'i', 'o', 'ou', 'an', 'on', 'in']);
  /* du plus long au plus court ; (?![…]) : « an » devant une voyelle ou un second n n'est pas nasal */
  const SONS = [[/^(eaux?|aux?)/, ['o']], [/^(oin)(?![aeiouyéèêh])/, ['w', 'in']], [/^(oi|wa)/, ['w', 'a']], [/^(oui|wi)/, ['w', 'i']], [/^(ou|oo)/, ['ou']], [/^(ain|ein|in|im|un|yn)(?![aeiouyàâéèêhnm])/, ['in']], [/^(an|am|en|em)(?![aeiouyàâéèêhnm])/, ['an']], [/^(on|om)(?![aeiouyàâéèêhnm])/, ['on']], [/^(ai|ei|é|è|ê|ë|er\b|ez\b|et\b)/, ['e']], [/^(eu|œu|œ)/, ['eu']], [/^(es?|ent)$/, []], [/^e/, ['eu']], [/^[aàâ]/, ['a']], [/^[iîïy]/, ['i']], [/^[oôö]/, ['o']], [/^[uùûü]/, ['ou']],
    [/^(mm?|bb?|pp?)(?!h)/, ['mbp']], [/^(ph|ff?|v)/, ['fv']], [/^(ch|sh|j|g(?=[eiéè]))/, ['ch']], [/^(qu|kk?|gu|g|c(?![eiéèç])|x|rr?|h)/, ['fond']], [/^(ss?|ç|c|zz?|tt?|dd?|nn?|ll?)/, ['dent']], [/^w/, ['w']]];
  /** découpe un texte en sons : [{ f, t, d, v }], t en secondes. Lecture simplifiée : elle sert à bouger les lèvres, pas à prononcer */
  function lire(texte, debit) {
    const L = [], k = 1 / (debit || 1); let t = 0.04; const mots = String(texte).toLowerCase().replace(/[’‘`]/g, "'").match(/[a-zàâäçéèêëîïôöùûüœñ]+|[.!?…]+|[,;:]|\d+/g) || [];
    for (const mot of mots) {
      if (/^[.!?…]/.test(mot)) { L.push({ f: 'rien', t, d: 0.34 * k, ton: mot[0] }); t += 0.34 * k; continue; } if (/^[,;:]/.test(mot)) { L.push({ f: 'rien', t, d: 0.2 * k }); t += 0.2 * k; continue; }
      let r = /\d/.test(mot) ? 'kat' .repeat(Math.min(4, mot.length)) : mot; if (r.length > 3) r = r.replace(/(?<=[aeiouéè])[tsdxp]$/, ''); /* finale muette, le plus souvent */
      while (r) { let trouve = null; for (const [re, s] of SONS) { const m = re.exec(r); if (m) { trouve = [m[0].length, s]; break; } } if (!trouve) { r = r.slice(1); continue; } for (const f of trouve[1]) { const v = VOYELLES.has(f), d = (v ? DUREE.voyelle : f === 'mbp' ? DUREE.ferme : DUREE.consonne) * k; L.push({ f, t, d, v }); t += d; } r = r.slice(trouve[0]); } t += 0.018 * k;
    }
    return { sons: L, duree: t + 0.12 };
  }
  /** parler sans texte : des syllabes en l'air, toujours différentes, pendant tant de secondes */
  function babiller(s, graine) { const C = ['dent', 'mbp', 'fond', 'dent', 'fv', 'ch', 'dent', 'mbp', 'fond', 'dent'], V = ['a', 'e', 'i', 'o', 'ou', 'an', 'e', 'a', 'on', 'eu'], L = []; let t = 0.05, i = (graine || 1) * 7, reste = 5; while (t < s - 0.3) { i++; const u = (i * 0.6180339887) % 1, w = (i * 0.7548776662) % 1; if (--reste < 0) { L.push({ f: 'rien', t, d: 0.24 + 0.3 * u }); t += 0.24 + 0.3 * u; reste = 4 + Math.floor(w * 7); continue; } const a = C[Math.floor(u * 10)], b = V[Math.floor(w * 10)], d = 0.095 + 0.07 * ((i * 0.569840291) % 1); L.push({ f: a, t, d: 0.065 }); t += 0.065; L.push({ f: b, t, d, v: true }); t += d; } return { sons: L, duree: Math.max(s, t + 0.1) }; }
  /** la bouche à l'instant t : chaque son déborde un peu sur ses voisins ; un m, un b ou un p ferme toujours les lèvres */
  function bouche(P, t, W) { W.fill(0); let s = 0, n = 0; for (let i = P.i || 0; i < P.sons.length; i++) { const x = P.sons[i]; if (x.t > t + 0.16) break; if (x.t + x.d < t - 0.16) { if (i === (P.i || 0)) P.i = i + 1; continue; } const c = x.t + x.d / 2, l = x.f === 'mbp' ? 0.036 : 0.03 + x.d * 0.42, e = Math.exp(-((t - c) ** 2) / (2 * l * l)) * (x.f === 'mbp' ? 5 : x.f === 'rien' ? 1.4 : x.v ? 1.15 : 0.8), f = FORMES[x.f]; if (e < 1e-3) continue; s += e; n++; for (const m in f) W[I[m]] += e * f[m]; } const d = s + 0.05; for (let i = 0; i < N; i++) W[i] /= d; return n; }

  /* ===== un visage qui vit ===== */
  function creer(o) {
    o = o || {}; const w = new Float32Array(N), x = new Float32Array(N), v = new Float32Array(N), but = new Float32Array(N), par = new Float32Array(N), V = { w, force: o.force == null ? 1 : o.force, humeur: null, humeurForce: 1, tete: [0, 0, 0] }; let cour = null, paroles = null, tp = 0, fp = 1, heure = (o.graine || 0) * 1.7, n = o.graine || 1, relance = 0;
    const cible = (nom, k) => { const e = EXPRESSIONS[nom]; if (!e || !k) return; const g = e.vague ? 0.78 + 0.22 * Math.sin(heure * e.vague * 6.283) : 1; for (const m in e.m) but[I[m]] = Math.max(but[I[m]], e.m[m] * k * (m === 'ouvre' ? g : 1)); };
    /** montre une expression ; duree en secondes, sans durée elle reste */
    V.exprimer = (nom, r) => { r = r || {}; if (!nom || nom === 'neutre') { cour = null; return true; } if (!EXPRESSIONS[nom]) return false; cour = { nom, k: r.force == null ? 1 : r.force, reste: r.duree == null ? Infinity : r.duree }; return true; };
    /** bouge les lèvres sur un texte, ou pendant un nombre de secondes ; rend la durée. null pour se taire */
    V.parler = (t, r) => { r = r || {}; if (t == null || t === '' || t === 0) { paroles = null; return 0; } n++; paroles = typeof t === 'number' ? babiller(t, n) : lire(t, r.debit); if (!paroles.sons.length) { paroles = null; return 0; } paroles.i = 0; tp = 0; fp = r.force == null ? 1 : r.force; return paroles.duree; };
    V.parle = () => !!paroles; V.expression = () => cour ? cour.nom : V.humeur || 'neutre'; V.reste = () => paroles ? paroles.duree - tp : 0;
    /** plus : muscles ajoutés par le corps à cet instant (soleil, essoufflement, paupières), { ouvre: 0.1 } */
    V.maj = (dt, plus) => {
      heure += dt; but.fill(0); if (V.humeur) cible(V.humeur, V.humeurForce); if (cour) { cour.reste -= dt; if (cour.reste <= 0) cour = null; else cible(cour.nom, cour.k); } if (plus) for (const m in plus) if (m !== 'ferme') but[I[m]] = Math.max(but[I[m]], plus[m]);
      let p = 0; const T = V.tete; T[0] = T[1] = T[2] = 0; if (paroles) { tp += dt; p = Math.min(1, tp / 0.12, Math.max(0, paroles.duree - tp) / 0.12); bouche(paroles, tp, par); const suite = paroles.sons.find(s => s.ton && s.t > tp - 0.12); if (suite && suite.ton === '?') { const m = doux((tp - suite.t + 0.6) / 0.35); but[I.sourcil_g] = Math.max(but[I.sourcil_g], 0.62 * m); but[I.sourcil_d] = Math.max(but[I.sourcil_d], 0.62 * m); T[0] -= 0.05 * m; } else if (suite && suite.ton === '!') { const m = 0.35 * doux((tp - suite.t + 0.7) / 0.3); but[I.sourcil_g] = Math.max(but[I.sourcil_g], m); but[I.sourcil_d] = Math.max(but[I.sourcil_d], m); but[I.ecarquille] = Math.max(but[I.ecarquille], m * 0.5); } /* la tête marque la phrase, sans hocher à chaque mot */ T[0] += p * (0.028 * Math.sin(tp * 4.1 + n) + 0.05 * (par[0] - 0.2) * 0.5); T[1] += p * 0.035 * Math.sin(tp * 1.7 + n * 2.4); T[2] += p * 0.022 * Math.sin(tp * 2.3 + n); const s = 0.22 * Math.max(0, Math.sin(tp * 1.9 + n * 1.3)); but[I.sourcil_g] = Math.max(but[I.sourcil_g], s); but[I.sourcil_d] = Math.max(but[I.sourcil_d], s); if (tp >= paroles.duree) paroles = null; }
      const f = p * fp; for (let i = 0; i < N; i++) { const a = VITE[i] * (but[i] < x[i] ? 0.7 : 1), h = Math.min(dt, 0.05); /* ressort sans rebond, exact quel que soit le pas */ const e = Math.exp(-a * 1.6 * h), d = x[i] - but[i], q = (v[i] + a * 1.6 * d) * h; x[i] = but[i] + (d + q) * e; v[i] = (v[i] - a * 1.6 * q) * e; const m = BOUCHE.has(i) ? x[i] * (1 - f * (i === I.coins ? 0.3 : 0.65)) + par[i] * f : x[i]; w[i] = borne(m * V.force, 0, 1.15); }
      if (f > 0 && par[I.serre] > 0.35) w[I.ouvre] *= 1 - f * doux((par[I.serre] - 0.35) / 0.25); if (plus && plus.ferme != null) w[I.ferme] = borne(plus.ferme + x[I.ferme], 0, 1); return w;
    };
    return V;
  }

  /* ===== le dessin : la table des muscles va dans une texture, commune à tous ===== */
  const tables = new Map();
  /** lit la table ; { THREE, base: '../commun/visage/', depaqueter } */
  function charger(c) {
    if (!tables.has(c.base)) tables.set(c.base, Promise.all([fetch(c.base + 'muscles.json').then(r => { if (!r.ok) throw new Error('muscles.json : ' + r.status); return r.json(); }), c.depaqueter(c.base + 'muscles.png')]).then(([j, b]) => {
      const T = c.THREE, nc = j.colonnes, place = new Int16Array(b, ...j.place), nor = new Int8Array(b, ...j.normale), peau = new Uint16Array(b, ...j.peau), W = 1024, H = Math.ceil(N * nc * 2 / W), d = new Uint16Array(W * H * 4), h = T.DataUtils.toHalfFloat; if (j.muscles.join() !== MUSCLES.join()) throw new Error('muscles.json : autre liste de muscles');
      for (let i = 0, a = N * nc; i < a; i++) for (let k = 0; k < 3; k++) { /* les trois axes sont rangés l'un après l'autre */ const x = place[k * a + i], y = nor[k * a + i]; if (x) d[i * 8 + k] = h(x * j.pas); if (y) d[i * 8 + 4 + k] = h(y / 63.5); }
      const tex = new T.DataTexture(d, W, H, T.RGBAFormat, T.HalfFloatType); tex.needsUpdate = true; const col = new Int32Array(13380).fill(-1); peau.forEach((p, i) => { col[p] = i; }); const uv = {}; for (const n in j.pieces) uv[n] = new Float32Array(b, ...j.pieces[n].uv); return { tex, nc, W, col, pieces: j.pieces, uv, coins: [new Float32Array(b, ...j.coins[0]), new Uint16Array(b, ...j.coins[1])], j };
    }).catch(e => { tables.delete(c.base); throw e; })); return tables.get(c.base);
  }
  /* un point = son numéro sur le corps commun, ou 20000 × (rang de la pièce + 1) + son numéro dans la pièce */
  const PIECES = ['teeth_base', 'eyelashes02', 'eyebrow002', 'eyebrow007', 'eyebrow010'], code = n => PIECES.indexOf(n) < 0 ? -1 : 20000 * (PIECES.indexOf(n) + 1);
  const colonne = (D, p) => { if (p < 0) return -1; if (p < 20000) return p < 13380 ? D.col[p] : -1; const q = D.pieces[PIECES[Math.floor(p / 20000) - 1]], i = p % 20000; return q && i < q.n ? q.de + i : -1; };
  /** retrouve les points d'un modèle par leur place dans l'image de la peau : cherche(u, v) rend le rang du plus proche */
  function grille(U) { const m = new Map(), n = 512; for (let i = 0; i < U.length / 2; i++) { const c = Math.floor(U[i * 2] * n) + '_' + Math.floor(U[i * 2 + 1] * n); if (!m.has(c)) m.set(c, []); m.get(c).push(i); } return (u, v, tol) => { let b = -1, e = tol * tol; const a = Math.floor(u * n), c = Math.floor(v * n); for (let x = a - 1; x <= a + 1; x++) for (let y = c - 1; y <= c + 1; y++) for (const i of m.get(x + '_' + y) || []) { const d = (U[i * 2] - u) ** 2 + (U[i * 2 + 1] - v) ** 2; if (d < e) { e = d; b = i; } } return b; }; }
  /** les numéros des points d'un modèle qui vient du même corps mais dont l'ordre a changé, par leur place dans l'image */
  function numeroter(D, nom, uv) { const q = PIECES.find(p => nom.includes(p)), c = q ? code(q) : 0, g = D['g_' + (q || 'peau')] = D['g_' + (q || 'peau')] || grille(q ? D.uv[q] : D.coins[0]), n = uv.count, L = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) { const k = g(uv.getX(i), uv.getY(i), 0.0018); if (k >= 0) L[i] = q ? c + k : D.coins[1][k]; } return L; }
  const TETE = 'attribute float kwVis; uniform highp sampler2D kwMusT; uniform float kwMus[' + N + ']; uniform float kwVe; uniform int kwVn; vec3 kwDp;\n', NORMALE = '\nkwDp = vec3(0.); if (kwVis > .5) { int c = int(kwVis + .5) - 1; vec3 n0 = objectNormal; for (int k = 0; k < ' + N + '; k++) { float w = kwMus[k]; if (w < .004) continue; int i = (k * kwVn + c) * 2; kwDp += w * texelFetch(kwMusT, ivec2(i % 1024, i / 1024), 0).xyz; n0 += w * texelFetch(kwMusT, ivec2((i + 1) % 1024, (i + 1) / 1024), 0).xyz; } kwDp *= kwVe; objectNormal = normalize(n0); }\n';
  /** branche les muscles sur une maille ; points : le numéro de chaque point (voir PIECES), echelle : longueurs de la maille pour un mètre */
  function greffer(T, D, mesh, points, w, echelle) {
    const g = mesh.geometry, n = g.attributes.position.count, a = new Float32Array(n); let vus = 0; for (let i = 0; i < n; i++) { const c = colonne(D, points[i]); if (c >= 0) { a[i] = c + 1; vus++; } } if (!vus) return 0; g.setAttribute('kwVis', new T.BufferAttribute(a, 1));
    const m = mesh.material, av = m.onBeforeCompile, cle = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : ''; m.onBeforeCompile = (s, r) => { if (av) av.call(m, s, r); Object.assign(s.uniforms, { kwMusT: { value: D.tex }, kwMus: { value: w }, kwVe: { value: echelle }, kwVn: { value: D.nc } }); s.vertexShader = TETE + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + NORMALE).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += kwDp;'); }; m.customProgramCacheKey = () => cle + '|visage'; m.needsUpdate = true; return vus;
  }
  const API = { VERSION, MUSCLES, EXPRESSIONS, FORMES, expressions: () => Object.fromEntries(Object.entries(EXPRESSIONS).map(([k, e]) => [k, e.nom])), lire, babiller, bouche: (P, t) => { const W = new Float32Array(N); bouche(P, t, W); return Object.fromEntries(MUSCLES.map((m, i) => [m, W[i]])); }, creer, charger, greffer, numeroter, code, PIECES };
  const SAVOIR = { sujet: 'visages : expressions et lèvres qui parlent, sans voix', version: VERSION, date: '2026-12-28', moduleNom: 'kwelafe-fx-visages.js',
    resume: 'Dix-sept muscles du visage dans une seule petite table, lue par la carte graphique : toute une foule sourit et parle sans copie de visage. p.exprimer(\'sourire\'), p.parler(\'Bonzour !\'), p.humeur = \'content\'.',
    regles: ['Aucune voix : les lèvres bougent, le texte s\'écrit à l\'écran.', 'La table est la moyenne de plusieurs visages : une mimique ne dépend jamais du teint ni des traits.', 'Un m, un b ou un p ferme toujours les lèvres : c\'est ce que l\'œil remarque en premier.', 'Les sourcils partent avant la bouche, un sourire monte en une demi-seconde et retombe plus lentement.', 'Un vrai sourire plisse aussi les yeux.', 'Regarder chaque muscle seul, à fond, sur une capture avant de composer une expression.', 'Les dents du bas restent derrière la lèvre : réglées à part de la mâchoire.'] };
  if (G.KwFX_SAVOIRS) { try { G.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } API.SAVOIR = SAVOIR;
  if (typeof module !== 'undefined' && module.exports) module.exports = API; G.KwFX_VISAGES = API;
})(typeof window !== 'undefined' ? window : globalThis);
