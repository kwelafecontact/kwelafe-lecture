/* Fèrm Péi : les 50 améliorations proposées par iakwfx (le gardien AAA de KwFX).
 * Tout est doux : aucun achat, aucune pression, jamais de voix. Chaque amélioration est numérotée dans le code et dans AMELIORATIONS.
 * creerAmelio(A) reçoit les fonctions du jeu (même principe que saga.js). */

import { creerAmelio2, AMELIORATIONS2 } from './amelio2.js';

export const AMELIORATIONS = [
  /* Réglages et confort (panneau « Réglages ») */
  '1 Texte plus grand', '2 Contraste renforcé', '3 Effets doux', '4 Moins de mouvements', '5 Ambiance sonore séparée des effets',
  '6 Conseils automatiques au choix', '7 Confirmer avant de refuser une commande', '8 Mode zen (interface cachée)', '9 Grandes graines',
  '10 Resemer automatiquement', '11 Réinitialiser les réglages', '12 Photo souvenir de la fèrm',
  /* Raccourcis */
  '13 Tout récolter', '14 Tout semer', '15 Double toucher pour zoomer', '16 Clavier : + − 0 pour le zoom', '17 Clavier : flèches pour se déplacer',
  '18 Clavier : 1 à 9 pour choisir une graine', '19 Clavier : espace pour tout récolter', '20 Clavier : Échap pour fermer', '21 Clavier : M pour le menu',
  '22 Clavier : C pour un conseil', '23 Bouton retour du téléphone ferme le panneau',
  /* Informations */
  '24 Pastille de la prochaine récolte', '25 Alerte douce du grenier presque plein', '26 Conseil du moment', '27 Conseil automatique si on hésite',
  '28 Résumé du jour dans le menu', '29 Titre de l’onglet avec le nombre de choses prêtes', '30 Indicateur « Sauvegardé »', '31 Compteur d’images par seconde (éditeur)',
  /* Stabilité et performance */
  '32 Sauvegarde de secours', '33 Réparation d’une partie abîmée', '34 Horloge de l’appareil qui recule ou saute', '35 Ambiance coupée quand l’onglet est caché',
  '36 Qualité adaptative si l’appareil peine', '37 Erreur douce avec ta fèrm sauvegardée', '38 Message si la mémoire de l’appareil est pleine',
  /* Tactile et accessibilité */
  '39 Pas de zoom de page au double toucher', '40 Pas de sélection ni de menu contextuel sur l’interface', '41 Contour visible au clavier', '42 Carte annoncée aux lecteurs d’écran',
  '43 Niveau gagné annoncé aux lecteurs d’écran',
  /* Contenu et douceur */
  '44 Vingt astuces de plus', '45 Quatorze mercis de plus', '46 Salutation selon l’heure', '47 Petit son doux sur les boutons', '48 Mot doux tous les dix récoltes',
  '49 Pause bien-être après 45 minutes', '50 Rappel doux d’arroser quand la sécheresse arrive',
];

export const TOUTES = () => AMELIORATIONS.concat(AMELIORATIONS2);
const CLE_BAK = 'fp-sauvegarde-secours';

export function creerAmelio(A) {
  const g = {}, doc = document, body = doc.body, R = A.reglages;
  const $ = id => doc.getElementById(id);
  const S = () => A.S();
  const reste = ms => { const s = Math.max(0, Math.round(ms / 1000)); return s >= 60 ? Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0') + ' s' : s + ' s'; };
  const defauts = { grand: false, contraste: false, doux: false, calme: false, amb: true, conseils: true, confirme: false, grosGraines: false, resemer: false, ouvriers: true, maitre: true };
  g.defauts = defauts;
  for (const k in defauts) if (R[k] === undefined) R[k] = defauts[k];

  /* ---------- classes d'apparence (1, 2, 4, 9) ---------- */
  g.appliquer = () => {
    body.classList.toggle('grand', !!R.grand); body.classList.toggle('contraste', !!R.contraste);
    body.classList.toggle('calme', !!R.calme); body.classList.toggle('gros-graines', !!R.grosGraines);
    if (g.deux) g.deux.appliquer();
  };

  /* ---------- 3 effets doux : le jeu appelle g.intensite() avant chaque effet ---------- */
  g.intensite = () => (R.doux || R.qualiteDouce || g.eco ? 0.5 : 1) * (R.calme ? 0.6 : 1);

  /* ---------- panneau Réglages (1 à 12) ---------- */
  const LIGNES = [
    ['grand', 'Texte plus grand'], ['contraste', 'Contraste renforcé'], ['doux', 'Effets doux'], ['calme', 'Moins de mouvements'],
    ['amb', 'Ambiance sonore'], ['conseils', 'Conseils automatiques'], ['confirme', 'Confirmer avant de refuser une commande'],
    ['ouvriers', 'Les villageois font les gestes pour moi'], ['maitre', 'Maître d’œuvre : les villageois récoltent et livrent seuls'], ['grosGraines', 'Grandes graines'], ['resemer', 'Resemer automatiquement après la récolte'],
  ];
  g.ouvrirReglages = () => {
    let h = '<h2>Réglages</h2><p class="sous">Tout se règle en douceur, tu peux changer quand tu veux.</p><div class="reglages">';
    for (const [k, nom] of LIGNES) h += `<button class="bouton reg ${R[k] ? 'on' : ''}" data-r="${k}" role="switch" aria-checked="${!!R[k]}">${nom} : ${R[k] ? 'oui' : 'non'}</button>`;
    h += '</div><div class="rangee"><button class="bouton" id="rZen">Mode zen</button><button class="bouton" id="rPhoto">Photo souvenir</button><button class="bouton" id="rRaz">Réinitialiser</button></div>' + (g.plusReglages ? g.plusReglages() : '');
    A.panneau(h);
    $('panneau').querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
      const k = b.dataset.r; R[k] = !R[k]; A.sauverReglages(); g.appliquer();
      if (k === 'amb') { if (R.amb && R.son) A.lancerAmbiance(); else A.coupeAmbiance(); }
      A.son('tink', 0.35, 1.2); g.ouvrirReglages();
    });
    if (g.plusReglagesBind) g.plusReglagesBind();
    $('rZen').onclick = () => { A.fermerPanneau(); g.zen(true); };               /* 8 */
    $('rPhoto').onclick = () => g.photo();                                       /* 12 */
    $('rRaz').onclick = () => { for (const k in defauts) R[k] = defauts[k]; A.sauverReglages(); g.appliquer(); if (g.deux) g.deux.appliquer(); A.toast('Réglages remis comme au début.'); g.ouvrirReglages(); }; /* 11 */
  };
  /* 5 : l'ambiance suit son propre réglage, en plus du son général */
  g.ambianceVoulue = () => R.son !== false && R.amb !== false;

  /* 8 mode zen */
  g.zen = on => {
    body.classList.toggle('zen', on);
    if (on && g.deux) g.deux.zenFait();
    if (on) { A.toast('Mode zen : touche l’écran avec deux doigts ou appuie sur Échap pour revenir.', 3200); }
  };
  doc.addEventListener('touchstart', ev => { if (body.classList.contains('zen') && ev.touches.length > 1) g.zen(false); }, { passive: true });

  /* 12 photo souvenir */
  g.photo = () => {
    try {
      const c = A.toile, u = c.toDataURL('image/png'), a = doc.createElement('a');
      a.href = u; a.download = 'ma-ferme-pei.png'; doc.body.appendChild(a); a.click(); a.remove();
      A.toast('Photo enregistrée, bravo pour ta jolie fèrm !'); if (g.deux) g.deux.photoFaite();
    } catch (x) { A.toast('La photo n’a pas pu être enregistrée, essaie encore.'); }
  };

  /* ---------- 13 tout récolter, 14 tout semer ---------- */
  g.toutRecolter = () => {
    const s = S(), n = A.nbParcelles(s.niv); let k = 0;
    for (let i = 0; i < n; i++) { const p = s.parcelles[i]; if (p.c && A.prog(p) >= 1) { if (A.toucherParcelle(i, true) === 2) k++; else break; } }
    A.toast(k ? `${k} parcelle${k > 1 ? 's' : ''} récoltée${k > 1 ? 's' : ''}.` : 'Rien n’est mûr pour le moment.'); return k;
  };
  g.toutSemer = () => {
    const s = S(); if (!A.graine()) { A.toast('Choisis d’abord une graine en bas.'); return 0; }
    const n = A.nbParcelles(s.niv); let k = 0;
    for (let i = 0; i < n; i++) { const p = s.parcelles[i]; if (!p.c && !p.zerbaz && A.toucherParcelle(i, true) === 1) k++; }
    A.toast(k ? `${k} parcelle${k > 1 ? 's' : ''} semée${k > 1 ? 's' : ''}.` : 'Aucune parcelle libre pour cette graine.'); return k;
  };
  /* 10 resemer : appelé par le jeu juste après une récolte */
  g.apresRecolte = i => {
    if (!R.resemer || !A.graine()) return;
    setTimeout(() => { const p = S().parcelles[i]; if (p && !p.c && !p.zerbaz) A.toucherParcelle(i, true); }, 350);
  };

  /* ---------- 15 double toucher : zoom sur le point touché ---------- */
  let dernierTap = { t: 0, x: 0, y: 0 };
  A.toile.addEventListener('pointerup', ev => {
    if (ev.pointerType === 'mouse') return;
    const t = performance.now(), d = Math.hypot(ev.clientX - dernierTap.x, ev.clientY - dernierTap.y);
    if (t - dernierTap.t < 320 && d < 28 && !A.drag()) { const p = A.monde(ev), cam = A.cam(); A.allerA(p.x, p.y, cam.E < cam.EF * 1.6 ? cam.E * 1.5 : cam.EF); dernierTap.t = 0; }
    else dernierTap = { t, x: ev.clientX, y: ev.clientY };
  });

  /* ---------- 16 à 22 clavier ---------- */
  doc.addEventListener('keydown', ev => {
    if (A.phase() !== 'jeu' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const tag = (ev.target && ev.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    const k = ev.key, cam = A.cam(), pas = 90;
    if (k === '+' || k === '=') A.zoomer(1.25);
    else if (k === '-' || k === '_') A.zoomer(0.8);
    else if (k === '0') A.allerA((cam.W / 2 - cam.ox) / cam.E, (cam.H / 2 - cam.oy) / cam.E, cam.EF);
    else if (k.startsWith('Arrow')) { const c = { x: (cam.W / 2 - cam.ox) / cam.E, y: (cam.H / 2 - cam.oy) / cam.E }, d = pas / cam.E; A.allerA(c.x + (k === 'ArrowRight' ? d : k === 'ArrowLeft' ? -d : 0), c.y + (k === 'ArrowDown' ? d : k === 'ArrowUp' ? -d : 0)); ev.preventDefault(); }
    else if (/^[1-9]$/.test(k)) { const ids = A.ORDRE_CULTURES.filter(id => A.CULTURES[id].niv <= S().niv); const id = ids[+k - 1]; if (id) { A.setGraine(id); A.majGraines(); A.son('tink', 0.4, 1.2); } }
    else if (k === ' ') { g.toutRecolter(); ev.preventDefault(); }
    else if (k === 'Escape') { if (body.classList.contains('zen')) g.zen(false); else A.fermerPanneau(); }
    else if (k === 'm' || k === 'M') A.ouvrirMenu();
    else if (k === 'c' || k === 'C') g.conseil(true);
  });

  /* 23 bouton retour du téléphone : ferme le panneau au lieu de quitter le jeu */
  const panneauOuvert = () => !$('panneau').classList.contains('cache');
  let silence = false;
  new MutationObserver(() => {
    if (panneauOuvert() && !g._hist) { g._hist = true; try { history.pushState({ fp: 1 }, ''); } catch (x) { g._hist = false; } }
    else if (!panneauOuvert() && g._hist) { g._hist = false; silence = true; try { history.back(); } catch (x) { silence = false; } setTimeout(() => { silence = false; }, 600); }
  }).observe($('panneau'), { attributes: true, attributeFilter: ['class'] });
  addEventListener('popstate', () => { if (silence) { silence = false; return; } if (panneauOuvert()) { g._hist = false; A.fermerPanneau(); } });

  /* ---------- 24 pastille de la prochaine récolte ---------- */
  g.prochaine = () => {
    const s = S(), n = A.nbParcelles(s.niv); let mini = Infinity, prets = 0;
    for (let i = 0; i < n; i++) { const p = s.parcelles[i]; if (!p.c) continue; const gr = A.prog(p); if (gr >= 1) prets++; else { const ms = (1 - gr) * A.CULTURES[p.c].temps * 1000; if (ms < mini) mini = ms; } }
    return { prets, mini };
  };
  const pastille = doc.createElement('span'); pastille.id = 'puceProchaine'; pastille.className = 'puce'; pastille.setAttribute('role', 'status'); pastille.style.display = 'none';
  $('puces').appendChild(pastille);

  /* ---------- 25 grenier presque plein, 26 conseil du moment ---------- */
  let grenierDit = false;
  g.conseil = (demande) => {
    const s = S(), n = A.nbParcelles(s.niv), p = g.prochaine(); let vides = 0, zerb = 0;
    for (let i = 0; i < n; i++) { const q = s.parcelles[i]; if (!q.c) { if (q.zerbaz) zerb++; else vides++; } }
    let t = '';
    if (p.prets) t = `${p.prets} parcelle${p.prets > 1 ? 's sont mûres' : ' est mûre'} : touche espace ou le bouton « Tout récolter » du menu.`;
    else if (A.total() >= A.cap() * 0.85) t = 'Le grenier se remplit. Vends un peu ou livre une commande pour faire de la place.';
    else if (vides && A.graine()) t = `Tu as ${vides} parcelle${vides > 1 ? 's libres' : ' libre'} : glisse une graine dessus pour semer.`;
    else if (vides) t = 'Choisis une graine en bas, puis glisse-la sur une parcelle libre.';
    else if (zerb) t = 'Du zerbaz a poussé sur une parcelle : défriche-la avec ta faucille pour la remettre en culture.';
    else if (s.commandes.some(c => c)) t = 'Regarde les commandes à gauche : un villageois t’attend peut-être.';
    else t = A.choix(A.ASTUCES);
    if (demande || (R.conseils && (!g.deux || g.deux.autoOk()))) A.toast(t, 3600); return t;
  };
  let derniereAction = A.now();
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { derniereAction = A.now(); }, { passive: true }));

  /* ---------- 28 résumé du jour pour le menu ---------- */
  g.menuHtml = () => {
    const s = S(), ss = s.session;
    return `<div class="carte-j"><b>Aujourd’hui : ${ss.recoltes} récolte${ss.recoltes > 1 ? 's' : ''}, ${ss.coins} pièces gagnées</b></div>
    <div class="rangee"><button class="bouton vert" id="aRec">Tout récolter</button><button class="bouton" id="aSem">Tout semer</button></div>
    <div class="rangee"><button class="bouton" id="aReg">Réglages</button><button class="bouton" id="aCon">Un conseil</button></div>${g.menuPlus ? g.menuPlus() : ''}`;
  };
  g.menuBind = () => {
    $('aRec').onclick = () => { A.fermerPanneau(); g.toutRecolter(); };
    $('aSem').onclick = () => { A.fermerPanneau(); g.toutSemer(); };
    if (g.menuPlusBind) g.menuPlusBind(); $('aReg').onclick = g.ouvrirReglages; $('aCon').onclick = () => { A.fermerPanneau(); g.conseil(true); };
  };

  /* ---------- 30 « Sauvegardé » discret, 32 sauvegarde de secours, 38 mémoire pleine ---------- */
  const sauve = doc.createElement('div'); sauve.id = 'sauveOk'; sauve.setAttribute('aria-hidden', 'true'); sauve.textContent = 'Sauvegardé ✓'; body.appendChild(sauve);
  let dernierBak = 0;
  g.apresSauvegarde = ok => {
    if (!ok) { A.toast('La mémoire de ton appareil est pleine : libère un peu de place pour que ta fèrm reste sauvegardée.', 4200); return; }
    sauve.classList.add('on'); clearTimeout(g._sv); g._sv = setTimeout(() => sauve.classList.remove('on'), 1200);
    const n = performance.now();
    if (n - dernierBak > 60000) { dernierBak = n; try { const m = S().mode; localStorage.setItem(CLE_BAK + '-' + m, localStorage.getItem(A.cle(m)) || ''); } catch (x) {} }
  };
  g.secours = mode => { try { const j = JSON.parse(localStorage.getItem(CLE_BAK + '-' + mode) || 'null'); if (j && j.v === 1) return j; } catch (x) {} return null; };

  /* ---------- 33 réparation d'une partie abîmée, 34 horloge qui recule ou saute ---------- */
  g.reparer = s => {
    if (!s) return s;
    const num = (v, d, mn = 0) => (Number.isFinite(v) && v >= mn ? v : d);
    s.coins = num(s.coins, 60); s.xp = num(s.xp, 0); s.niv = Math.min(A.NIV_MAX, Math.max(1, Math.floor(num(s.niv, 1, 1))));
    s.stock = s.stock && typeof s.stock === 'object' ? s.stock : {};
    for (const k of Object.keys(s.stock)) if (!Number.isFinite(s.stock[k]) || s.stock[k] < 0) s.stock[k] = 0;
    if (!Array.isArray(s.parcelles)) s.parcelles = [];
    while (s.parcelles.length < A.NB_PARCELLES_MAX) s.parcelles.push({ c: null, t0: 0 });
    if (!Array.isArray(s.commandes)) s.commandes = []; if (!Array.isArray(s.attente)) s.attente = [];
    const n = A.now();
    if (!Number.isFinite(s.derniere) || s.derniere > n + 60000) s.derniere = n;                  /* horloge qui a reculé */
    return s;
  };

  /* ---------- 29 titre de l'onglet, 35 ambiance coupée quand l'onglet est caché ---------- */
  const titre0 = doc.title;
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) A.coupeAmbiance(); else if (A.phase() === 'jeu' && g.ambianceVoulue()) A.lancerAmbiance();
  });

  /* ---------- 36 qualité adaptative, 31 compteur d'images par seconde (éditeur) ---------- */
  let nImg = 0, t0Img = performance.now(), lent = 0;
  const fpsEl = doc.createElement('div'); fpsEl.id = 'fpsIa'; body.appendChild(fpsEl);
  const editeur = /[?&]iakwfx=1/.test(location.search);
  g.image = () => {
    nImg++; const t = performance.now();
    if (t - t0Img >= 2000) {
      const fps = nImg * 1000 / (t - t0Img); nImg = 0; t0Img = t;
      if (editeur) { fpsEl.style.display = 'block'; fpsEl.textContent = Math.round(fps) + ' i/s' + (g.eco ? ' · doux' : ''); }
      if (!doc.hidden && fps < 34) { if (++lent >= 3 && !g.eco) { g.eco = true; body.classList.add('eco'); } } else lent = Math.max(0, lent - 1);
    }
  };

  /* ---------- 37 erreur douce ---------- */
  let erreurDite = 0;
  const douce = () => { const n = performance.now(); if (n - erreurDite < 15000) return; erreurDite = n; try { A.sauver(); } catch (x) {} A.toast('Un petit souci est passé, mais ta fèrm est sauvegardée. Si le jeu se fige, recharge la page.', 4200); };
  addEventListener('error', douce); addEventListener('unhandledrejection', douce);

  /* ---------- 42 carte annoncée, 43 niveau annoncé ---------- */
  A.toile.setAttribute('role', 'application'); A.toile.setAttribute('aria-label', 'Ta fèrm. Glisse une graine sur une parcelle pour la semer. Flèches pour te déplacer, plus et moins pour zoomer.');
  const annonce = doc.createElement('div'); annonce.id = 'annonceIa'; annonce.setAttribute('aria-live', 'polite'); body.appendChild(annonce);
  g.niveauGagne = () => { if (g.deux) g.deux.niveauGagne(); };
  g.annoncer = t => { annonce.textContent = ''; setTimeout(() => { annonce.textContent = t; }, 50); };

  /* ---------- 44 astuces, 45 mercis ---------- */
  A.ASTUCES.push(
    'Un doigt qui glisse sur la carte la déplace, deux doigts la zooment.', 'Touche deux fois la carte pour zoomer, encore deux fois pour revenir.',
    'Le menu contient « Tout récolter » et « Tout semer » pour aller plus vite.', 'Dans les Réglages, tu peux agrandir le texte et adoucir les effets.',
    'Ta fèrm se sauvegarde toute seule, tu peux la quitter quand tu veux.', 'Le foin et le fumier aident tes parcelles à mieux pousser.',
    'Pense à arroser quand le ciel reste dégagé trop longtemps.', 'Les animaux heureux donnent un peu plus de produits.',
    'Une commande qui ne te plaît pas peut être refusée, une autre arrive vite.', 'Prends ton temps : rien ne meurt jamais pour de bon dans ta fèrm.',
    'Le mode zen cache l’interface pour admirer ta fèrm.', 'La photo souvenir se trouve dans les Réglages.',
    'Un cyclone se prépare toujours à l’avance : regarde les prévisions.', 'Chaque zone de l’île s’ouvre avec ton niveau.',
    'Sur un clavier, les touches 1 à 9 choisissent ta graine.', 'Un conseil du moment t’attend dans le menu.',
    'Le grenier a une taille limite : livre et vends sans te presser.', 'Plus tu varies les cultures, plus tes commandes sont variées.',
    'Les ateliers travaillent même quand tu fais autre chose.', 'Reviens quand tu veux : ta fèrm avance doucement en ton absence.',
  );
  A.MERCI.push('Que Dié te garde !', 'Tu es un trésor.', 'Quelle belle récolte !', 'Ça fait plaisir.', 'Tu es toujours là quand il faut.', 'Merci du fond du cœur.',
    'Bravo, c’est parfait.', 'Voilà du bon travail.', 'Tu régales tout le village.', 'Je repasserai avec plaisir.', 'On a de la chance de t’avoir.', 'Quelle générosité !', 'C’est exactement ce qu’il me fallait.', 'Le village te remercie.');

  /* ---------- 46 salutation, 47 son doux, 48 mot doux, 49 pause bien-être, 50 rappel d'arroser ---------- */
  g.salut = () => { const sm = S() && S().sim, h = sm ? Math.floor(sm.h) % 24 : new Date().getHours();   // l'heure du jeu, pas celle du téléphone
    return h < 5 ? 'Bonne nuit de travail à la fèrm !' : h < 12 ? 'Bonjour, ta fèrm t’attend.' : h < 18 ? 'Bon après-midi à la fèrm !' : 'Bonsoir, ta fèrm est paisible.'; };
  doc.addEventListener('pointerdown', ev => { const b = ev.target.closest && ev.target.closest('#hud button, #outils button, #puces button'); if (b && A.phase() === 'jeu' && !R.sonsBoutons) A.son('tink', 0.2, 1.3, 120, 160); }, true);
  let recoltesVues = 0, debutJeu = 0, pauseDite = false, arroseDit = 0;
  g.debut = () => { if (g.deux) g.deux.debut(); debutJeu = A.now(); recoltesVues = S().stats ? S().stats.recoltes : 0; pauseDite = false; setTimeout(() => A.toast(g.salut(), 2600), 1800); };

  /* ---------- tour d'horloge : une fois par seconde, très léger ---------- */
  setInterval(() => {
    if (A.phase() !== 'jeu' || doc.hidden) return; const s = S(), n = A.now();
    const p = g.prochaine();
    pastille.style.display = (p.prets || p.mini < Infinity) ? '' : 'none';                       /* 24 */
    if (p.prets || p.mini < Infinity) pastille.textContent = p.prets ? `${p.prets} prêt${p.prets > 1 ? 's' : ''}` : `Prochain : ${reste(p.mini)}`;
    doc.title = (p.prets ? `(${p.prets}) ` : '') + titre0;                                         /* 29 */
    if (A.total() >= A.cap() * 0.9) { if (!grenierDit) { grenierDit = true; A.toast('Ton grenier est presque plein. Vends ou livre quand tu veux.', 3200); } } else if (A.total() < A.cap() * 0.7) grenierDit = false; /* 25 */
    if (R.conseils && (!g.deux || g.deux.autoOk()) && n - derniereAction > 45000 && !panneauOuvert() && !body.classList.contains('zen')) { derniereAction = n; g.conseil(false); }     /* 27 */
    const r = s.stats ? s.stats.recoltes : 0;
    if (r > recoltesVues && Math.floor(r / 10) > Math.floor(recoltesVues / 10)) { A.toast(A.choix(['Déjà dix récoltes de plus, quel beau travail.', 'Tes mains vertes font des merveilles.', 'La terre te dit merci.']), 2800); A.FX('etoiles', { x: innerWidth / 2, y: innerHeight * 0.35, intensite: 0.5 * g.intensite() }); }
    recoltesVues = r;                                                                              /* 48 */
    if (!pauseDite && debutJeu && n - debutJeu > 45 * 60000) { pauseDite = true; A.toast('Tu joues depuis un moment : pense à boire un peu d’eau et à t’étirer.', 5000); }  /* 49 */
    if (s.meteo && (s.meteo.etat === 'secheresse' || s.meteo.etat === 'canicule') && n - arroseDit > 120000) { arroseDit = n; A.toast('Le soleil tape fort : pense à arroser tes cultures.', 3600); } /* 50 */
  }, 1000);

  g.appliquer();
  g.deux = creerAmelio2(A, g); g.deux.appliquer();
  return g;
}
