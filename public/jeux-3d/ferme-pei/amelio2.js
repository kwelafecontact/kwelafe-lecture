import {exportSave} from './persistence.js';
/* Fèrm Péi : 100 améliorations de plus (numéros 51 à 150), proposées par iakwfx.
 * Même esprit que amelio.js : douceur, aucun achat, aucune pression, jamais de voix.
 * creerAmelio2(A, g) reçoit les fonctions du jeu (A) et l'objet d'amelio.js (g). */

export const AMELIORATIONS2 = [
  /* Apparence : 51 à 64 */
  '51 Teintes chaudes', '52 Teintes fraîches', '53 Teintes douces', '54 Couleurs adaptées', '55 Luminosité réduite', '56 Lumière de nuit automatique',
  '57 Bords adoucis', '58 Police très lisible', '59 Interlignes larges', '60 Boutons très grands', '61 Masquer la barre d’expérience',
  '62 Masquer la pastille météo', '63 Masquer la pastille d’eau', '64 Panneaux plus nets',
  /* Sons et messages : 65 à 72 */
  '65 Sons des boutons coupés', '66 Vibration à la récolte', '67 Vibration au niveau gagné', '68 Ambiance coupée la nuit', '69 Petit son quand une parcelle est prête',
  '70 Messages automatiques coupés', '71 Messages plus longs', '72 Messages plus courts',
  /* Ma fèrm, les chiffres : 73 à 92 */
  '73 Temps de jeu de la session', '74 Récoltes de la session', '75 Pièces gagnées de la session', '76 Récoltes depuis le début', '77 Livraisons depuis le début',
  '78 Progression du niveau', '79 Culture la plus récoltée', '80 Record de récoltes en une minute', '81 Jours passés à la fèrm', '82 Premier jour à la fèrm',
  '83 Parcelles en culture', '84 Parcelles prêtes', '85 Place dans le grenier', '86 Place libre du grenier', '87 Stock par produit', '88 Recherche dans le stock',
  '89 Copier la sauvegarde', '90 Coller une sauvegarde', '91 Télécharger la sauvegarde', '92 Vérification de la partie',
  /* Souvenirs : 93 à 110 */
  '93 Souvenir 10 récoltes', '94 Souvenir 50 récoltes', '95 Souvenir 100 récoltes', '96 Souvenir 500 récoltes', '97 Souvenir 1000 récoltes',
  '98 Souvenir 5 livraisons', '99 Souvenir 25 livraisons', '100 Souvenir 100 livraisons', '101 Souvenir niveau 5', '102 Souvenir niveau 10', '103 Souvenir niveau 20',
  '104 Souvenir grenier plein', '105 Souvenir 3 jours', '106 Souvenir 7 jours', '107 Souvenir photo', '108 Souvenir réglages', '109 Souvenir mode zen', '110 Souvenir clavier',
  /* Aide : 111 à 124 */
  '111 Page d’aide', '112 Petit glossaire', '113 Infobulles', '114 Noms accessibles pour les boutons', '115 Langue de la page', '116 Titres des boutons de la carte',
  '117 Touche ? pour l’aide', '118 Touche S pour le grenier', '119 Touche T pour le marché', '120 Touche P pour la photo', '121 Touche Z pour le zen', '122 Touche G pour les réglages',
  '123 Touche H pour la maison', '124 Touche V pour la vue',
  /* Navigation : 125 à 134 */
  '125 Touche N : prochaine parcelle prête', '126 Touche J : prochaine parcelle libre', '127 Position de la caméra retrouvée', '128 Zoom retrouvé', '129 Recentrage doux après une longue pause',
  '130 Touche Début pour recentrer', '131 Double clic pour zoomer', '132 Pas de défilement de la page', '133 Pas de menu de clic droit', '134 Carte accessible au clavier',
  /* Résilience : 135 à 144 */
  '135 Message hors ligne', '136 Message de retour en ligne', '137 Sauvegarde avant de quitter', '138 Sauvegarde toutes les 30 secondes', '139 Trois sauvegardes de secours qui tournent',
  '140 Contrôle de la place de stockage', '141 Fèrm ouverte dans un autre onglet', '142 Écran très petit', '143 Conseil de tourner l’appareil', '144 Batterie faible',
  /* Performance : 145 à 150 */
  '145 Qualité douce au choix', '146 Mouvements réduits si l’appareil le demande', '147 Nettoyage des petits textes volants', '148 Messages identiques regroupés',
  '149 Diagnostic iakwfx à copier', '150 Journal des petits soucis',
];

const META = 'fp-meta-v1';

export function creerAmelio2(A, g) {
  const d = {}, doc = document, body = doc.body, R = A.reglages, $ = id => doc.getElementById(id), S = () => A.S();
  const SOUV = [
    ['rec10', 'Dix récoltes', s => s.stats.recoltes >= 10], ['rec50', 'Cinquante récoltes', s => s.stats.recoltes >= 50], ['rec100', 'Cent récoltes', s => s.stats.recoltes >= 100],
    ['rec500', 'Cinq cents récoltes', s => s.stats.recoltes >= 500], ['rec1000', 'Mille récoltes', s => s.stats.recoltes >= 1000],
    ['liv5', 'Cinq commandes livrées', s => s.stats.livrees >= 5], ['liv25', 'Vingt-cinq commandes livrées', s => s.stats.livrees >= 25], ['liv100', 'Cent commandes livrées', s => s.stats.livrees >= 100],
    ['niv5', 'Niveau 5', s => s.niv >= 5], ['niv10', 'Niveau 10', s => s.niv >= 10], ['niv20', 'Niveau 20', s => s.niv >= 20],
    ['plein', 'Un grenier bien rempli', () => A.total() >= A.cap()], ['j3', 'Trois jours à la fèrm', () => m.jours.length >= 3], ['j7', 'Sept jours à la fèrm', () => m.jours.length >= 7],
    ['photo', 'Une photo souvenir', () => !!m.fait.photo], ['reg', 'Des réglages à ton goût', () => !!m.fait.reg], ['zen', 'Un moment de zen', () => !!m.fait.zen], ['clavier', 'Un raccourci au clavier', () => !!m.fait.clavier],
  ];
  let m = { jours: [], premier: null, souv: {}, fait: {}, cam: null, rec: 0, cult: {}, sauvegardes: 0 };
  try { Object.assign(m, JSON.parse(localStorage.getItem(META) || '{}')); } catch (x) {}
  const garde = () => { try { localStorage.setItem(META, JSON.stringify(m)); } catch (x) { } };
  const jour = new Date().toISOString().slice(0, 10);
  if (!m.premier) m.premier = jour; if (!m.jours.includes(jour)) m.jours.push(jour); garde();                       /* 81 82 */
  const debut = A.now();

  /* ---------- réglages en trois pages (51 à 72, 145) ---------- */
  const PAGES = {
    apparence: ['Apparence', [
      ['teinteChaud', 'Teintes chaudes'], ['teinteFrais', 'Teintes fraîches'], ['teinteDouce', 'Teintes douces'], ['adapte', 'Couleurs adaptées'], ['sombre', 'Luminosité réduite'],
      ['nuitAuto', 'Lumière de nuit automatique'], ['vignette', 'Bords adoucis'], ['police', 'Police très lisible'], ['interligne', 'Interlignes larges'], ['gros', 'Boutons très grands'],
    ]],
    confort: ['Confort', [
      ['cacheXp', 'Masquer la barre d’expérience'], ['cacheMeteo', 'Masquer la pastille météo'], ['cacheEau', 'Masquer la pastille d’eau'], ['net', 'Panneaux plus nets'],
      ['recentre', 'Recentrer après une longue pause'], ['qualiteDouce', 'Qualité douce (appareil lent)'],
    ]],
    sons: ['Sons et messages', [
      ['sonsBoutons', 'Sons des boutons coupés'], ['vibreRecolte', 'Vibration à la récolte'], ['vibreNiveau', 'Vibration au niveau gagné'], ['ambNuit', 'Ambiance coupée la nuit'],
      ['sonPret', 'Petit son quand une parcelle est prête'], ['silence', 'Messages automatiques coupés'], ['msgLong', 'Messages plus longs'], ['msgCourt', 'Messages plus courts'],
    ]],
  };
  const tousLesReglages = Object.values(PAGES).flatMap(p => p[1].map(l => l[0]));
  for (const k of tousLesReglages) { if (R[k] === undefined) R[k] = false; g.defauts[k] = false; }
  if (R.sonPret === false && !m.fait.initSon) { R.sonPret = true; g.defauts.sonPret = true; m.fait.initSon = 1; garde(); }
  if (!m.fait.initCalme) { m.fait.initCalme = 1; garde(); }
  /* Les animations ne suivent plus le réglage système : on retire une éventuelle valeur posée automatiquement par l'ancienne version. */
  if (!m.fait.libereCalme) { m.fait.libereCalme = 1; garde(); if (R.calme) { R.calme = false; A.sauverReglages(); } }   /* 146 */

  d.page = nom => {
    const [titre, lignes] = PAGES[nom];
    let h = `<h2>${titre}</h2><div class="reglages">`;
    for (const [k, t] of lignes) h += `<button class="bouton reg ${R[k] ? 'on' : ''}" data-r="${k}" role="switch" aria-checked="${!!R[k]}">${t} : ${R[k] ? 'oui' : 'non'}</button>`;
    h += '</div><div class="rangee"><button class="bouton" id="rRet">Retour aux réglages</button></div>';
    A.panneau(h);
    $('panneau').querySelectorAll('[data-r]').forEach(b => b.onclick = () => { R[b.dataset.r] = !R[b.dataset.r]; A.sauverReglages(); d.appliquer(); m.fait.reg = 1; garde(); d.verifSouvenirs(); A.son('tink', 0.35, 1.2); d.page(nom); });
    $('rRet').onclick = g.ouvrirReglages;
  };
  g.plusReglages = () => '<div class="rangee"><button class="bouton" id="pgA">Apparence</button><button class="bouton" id="pgC">Confort</button><button class="bouton" id="pgS">Sons et messages</button></div>';
  g.plusReglagesBind = () => { $('pgA').onclick = () => d.page('apparence'); $('pgC').onclick = () => d.page('confort'); $('pgS').onclick = () => d.page('sons'); };

  /* ---------- apparence : classes et filtre (51 à 64) ---------- */
  d.appliquer = () => {
    const c = body.classList, t = k => c.toggle(k, !!R[k]);
    ['teinteChaud', 'teinteFrais', 'teinteDouce', 'adapte', 'sombre', 'vignette', 'police', 'interligne', 'gros', 'cacheXp', 'cacheMeteo', 'cacheEau', 'net'].forEach(t);
    const h = new Date().getHours(); c.toggle('nuitAutoOn', !!R.nuitAuto && (h >= 20 || h < 6));
    $('toile').style.filter = '';
  };

  /* ---------- 65 à 72 sons, vibrations, messages ---------- */
  d.vibre = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (x) {} };
  d.dureeToast = () => R.msgLong ? 1.7 : R.msgCourt ? 0.6 : 1;
  d.autoOk = () => !R.silence;
  d.recolteFaite = () => { if (R.vibreRecolte) d.vibre(15); };
  d.niveauGagne = () => { if (R.vibreNiveau) d.vibre([20, 40, 20]); };
  d.sonsBoutonsOk = () => !R.sonsBoutons;

  /* ---------- 148 messages identiques regroupés ---------- */
  let dernierMsg = '', dernierT = 0;
  d.toastOk = msg => { const n = performance.now(); if (msg === dernierMsg && n - dernierT < 1500) return false; dernierMsg = msg; dernierT = n; return true; };

  /* ---------- suivi des parcelles : 69, 79, 80 ---------- */
  let etat = [], fenetre = [];
  d.suivi = () => {
    const s = S(), n = A.nbParcelles(s.niv), neuf = [];
    for (let i = 0; i < n; i++) {
      const p = s.parcelles[i], pret = !!(p.c && A.prog(p) >= 1), avant = etat[i] || {};
      if (pret && !avant.pret && R.sonPret && d.vivant) A.son('tink', 0.18, 1.5);                                  /* 69 */
      if (!p.c && avant.c && avant.pret) {                                                                          /* 79 : une récolte a eu lieu */
        m.cult[avant.c] = (m.cult[avant.c] || 0) + 1; fenetre.push(performance.now());
      }
      neuf[i] = { c: p.c, pret };
    }
    etat = neuf; const t = performance.now(); fenetre = fenetre.filter(x => t - x < 60000);
    if (fenetre.length > m.rec) { m.rec = fenetre.length; }                                                         /* 80 */
  };

  /* ---------- 73 à 88 panneau « Ma fèrm » ---------- */
  const mmss = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), mi = Math.floor(s % 3600 / 60); return (h ? h + ' h ' : '') + mi + ' min'; };
  d.ma = (filtre = '') => {
    const s = S(), n = A.nbParcelles(s.niv); let cult = 0, prets = 0;
    for (let i = 0; i < n; i++) { const p = s.parcelles[i]; if (p.c) { cult++; if (A.prog(p) >= 1) prets++; } }
    const fav = Object.entries(m.cult).sort((a, b) => b[1] - a[1])[0];
    const nom = id => (A.CULTURES[id] && A.CULTURES[id].nom) || id;
    const stock = Object.entries(s.stock).filter(([k, v]) => v > 0 && (!filtre || k.toLowerCase().includes(filtre.toLowerCase()))).sort((a, b) => b[1] - a[1]);
    const xp = ($('xpTxt') && $('xpTxt').textContent) || '';
    let h = `<h2>Ma fèrm</h2><div class="carte-j">
      <p>Cette session : ${mmss(A.now() - debut)}, ${s.session.recoltes} récolte${s.session.recoltes > 1 ? 's' : ''}, ${s.session.coins} pièces gagnées.</p>
      <p>Depuis le début : ${s.stats.recoltes} récoltes et ${s.stats.livrees} livraisons.</p>
      <p>Niveau ${s.niv}${xp ? ' (' + xp + ')' : ''}.</p>
      <p>Parcelles : ${cult} en culture sur ${n}, ${prets} prête${prets > 1 ? 's' : ''}.</p>
      <p>Grenier : ${A.total()} sur ${A.cap()}, il reste de la place pour ${Math.max(0, A.cap() - A.total())}.</p>
      ${fav ? `<p>Ta culture préférée : ${nom(fav[0])} (${fav[1]} récoltes).</p>` : ''}
      <p>Ton record : ${m.rec} récolte${m.rec > 1 ? 's' : ''} en une minute.</p>
      <p>Tu es venu(e) ${m.jours.length} jour${m.jours.length > 1 ? 's' : ''} à la fèrm, depuis le ${m.premier}.</p></div>
      <label class="sous" for="rechStock">Chercher dans le stock</label><input id="rechStock" class="champ" value="${filtre.replace(/"/g, '')}" autocomplete="off" style="width:100%;min-height:44px;font-size:16px;border-radius:12px;border:2px solid #c9b48a;padding:0 10px">
      <p class="astuce">${stock.length ? stock.map(([k, v]) => nom(k) + ' ' + v).join(', ') : 'Rien à afficher.'}</p>
      <div class="rangee"><button class="bouton" id="sCop">Copier la sauvegarde</button><button class="bouton" id="sTel">Télécharger</button></div>
      <div class="rangee"><button class="bouton" id="sCol">Coller une sauvegarde</button><button class="bouton" id="sVer">Vérifier ma partie</button></div>`;
    A.panneau(h);
    $('rechStock').oninput = ev => { const v = ev.target.value; d.ma(v); const e = $('rechStock'); e.focus(); e.setSelectionRange(v.length, v.length); };
    $('sCop').onclick = d.copier; $('sTel').onclick = d.telecharger; $('sCol').onclick = d.coller; $('sVer').onclick = d.verifier;
  };
  d.exporter = () => exportSave(S());
  d.copier = async () => { try { await navigator.clipboard.writeText(d.exporter()); A.toast('Sauvegarde copiée. Garde-la bien au chaud.'); } catch (x) { A.toast('La copie n’a pas marché, essaie « Télécharger ».'); } };            /* 89 */
  d.telecharger = () => { try { const b = new Blob([d.exporter()], { type: 'application/json' }), a = doc.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'ma-ferme-pei-sauvegarde.json'; doc.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); A.toast('Sauvegarde enregistrée.'); } catch (x) { A.toast('Le téléchargement n’a pas pu se faire.'); } };   /* 91 */
  d.coller = async () => {                                                                                         /* 90 */
    try {
      const t = await navigator.clipboard.readText(); A.importerSauvegarde(t);
    } catch (x) { A.toast('Je n’ai pas trouvé de sauvegarde valide dans le presse-papiers.'); }
  };
  d.verifier = () => {                                                                                             /* 92 */
    const s = S(), avant = JSON.stringify(s); g.reparer(s); const change = JSON.stringify(s) !== avant;
    A.toast(change ? 'Ta partie avait un petit défaut, je l’ai réparée.' : 'Ta partie est en bonne santé.'); if (change) A.sauver();
  };

  /* ---------- 93 à 110 souvenirs ---------- */
  d.verifSouvenirs = () => {
    const s = S(); if (!s || !s.stats) return;
    for (const [id, nom, ok] of SOUV) { if (m.souv[id]) continue; let v = false; try { v = ok(s); } catch (x) {} if (v) { m.souv[id] = jour; garde(); A.toast('Nouveau souvenir : ' + nom + ' !', 3200); g.annoncer('Nouveau souvenir : ' + nom); A.FX('etoiles', { x: innerWidth / 2, y: innerHeight * 0.3, intensite: 0.5 * g.intensite() }); break; } }
  };
  d.souvenirs = () => {
    let h = '<h2>Mes souvenirs</h2><p class="sous">Ils se ramassent doucement, sans se presser, et ne se perdent jamais.</p><div class="carte-j">';
    for (const [id, nom] of SOUV) h += `<p>${m.souv[id] ? '★' : '☆'} ${nom}${m.souv[id] ? ' <small>(' + m.souv[id] + ')</small>' : ''}</p>`;
    A.panneau(h + '</div>');
  };

  /* ---------- 111 à 124 aide, glossaire, raccourcis ---------- */
  d.aide = () => {
    A.panneau(`<h2>Aide</h2><div class="carte-j"><p><b>Semer</b> : glisse une graine d’en bas sur une parcelle libre.</p><p><b>Récolter</b> : touche une parcelle mûre, ou « Tout récolter ».</p>
      <p><b>Se déplacer</b> : glisse le doigt, ou les flèches. <b>Zoomer</b> : pince, double toucher, + et −.</p></div>
      <h3>Raccourcis clavier</h3><p class="astuce">1 à 9 : graine · Espace : tout récolter · N : prochaine parcelle prête · J : parcelle libre · + − 0 : zoom · Début : recentrer · S : grenier · T : marché · M : menu · G : réglages · P : photo · Z : zen · H : maison · V : vue · C : conseil · ? : aide</p>
      <h3>Petit glossaire</h3><p class="astuce"><b>Parcelle</b> : un carré de terre où pousse une culture. <b>Grenier</b> : l’endroit où se range ce que tu récoltes. <b>Zerbaz</b> : les herbes qui reviennent sur une parcelle laissée un peu seule. <b>Commande</b> : ce qu’un villageois te demande. <b>Fèrm</b> : ta ferme.</p>
      <div class="rangee"><button class="bouton" id="aSouv">Mes souvenirs</button><button class="bouton" id="aDiag">Diagnostic</button></div>`);
    $('aSouv').onclick = d.souvenirs; $('aDiag').onclick = d.diagnostic;
  };
  g.menuPlus = () => '<div class="rangee"><button class="bouton" id="mMa">Ma fèrm</button><button class="bouton" id="mAide">Aide</button></div>';
  g.menuPlusBind = () => { $('mMa').onclick = () => d.ma(); $('mAide').onclick = d.aide; };

  /* ---------- 113 à 116 infobulles, noms accessibles, langue, titres ---------- */
  d.accessibilite = () => {
    doc.documentElement.lang = 'fr';                                                                                 /* 115 */
    const noms = { btnMenu: 'Menu', btnMarche: 'Marché', pastGrenier: 'Grenier', pastPieces: 'Pièces', zPlus: 'Zoomer', zMoins: 'Dézoomer', zMaison: 'Revenir à la maison', btnVue: 'Vue de la carte', btnPret: 'Aller aux parcelles prêtes', btnDomaine: 'Mon domaine', pastPret: 'Parcelles prêtes', puceEau: 'Eau', puceMeteo: 'Météo' };
    for (const id in noms) { const e = $(id); if (!e) continue; if (!e.getAttribute('aria-label')) e.setAttribute('aria-label', noms[id]); if (!e.title) e.title = noms[id]; }   /* 113 114 116 */
    doc.querySelectorAll('button:not([aria-label])').forEach(b => { if (!b.textContent.trim() && b.title) b.setAttribute('aria-label', b.title); });
    A.toile.tabIndex = 0;                                                                                            /* 134 */
  };

  /* ---------- 117 à 126, 130 raccourcis et navigation ---------- */
  const cliquer = id => { const e = $(id); if (e) e.click(); };
  const cherche = (pred) => {
    const s = S(), n = A.nbParcelles(s.niv), cam = A.cam(); const c = { x: (cam.W / 2 - cam.ox) / cam.E, y: (cam.H / 2 - cam.oy) / cam.E }; let best = -1, bd = 1e12;
    for (let i = 0; i < n; i++) { if (!pred(s.parcelles[i])) continue; const p = A.parcPos(i), dd = (p.x - c.x) ** 2 + (p.y - c.y) ** 2; if (dd > 400 && dd < bd) { bd = dd; best = i; } }
    if (best < 0) for (let i = 0; i < n; i++) if (pred(s.parcelles[i])) { best = i; break; }
    return best;
  };
  d.allerParcelle = pred => { const i = cherche(pred); if (i < 0) { A.toast('Aucune parcelle comme ça pour le moment.'); return; } const p = A.parcPos(i); A.allerA(p.x + 40, p.y + 40, Math.max(A.cam().E, A.cam().EF)); };
  doc.addEventListener('keydown', ev => {
    if (A.phase() !== 'jeu' || ev.ctrlKey || ev.metaKey || ev.altKey) return; if (/INPUT|TEXTAREA|SELECT/.test((ev.target && ev.target.tagName) || '')) return;
    const k = ev.key, K = k.length === 1 ? k.toLowerCase() : k; let pris = true;
    if (K === '?') d.aide(); else if (K === 's') cliquer('pastGrenier'); else if (K === 't') cliquer('btnMarche'); else if (K === 'p') g.photo(); else if (K === 'z') g.zen(!body.classList.contains('zen'));
    else if (K === 'g') g.ouvrirReglages(); else if (K === 'h') cliquer('zMaison'); else if (K === 'v') cliquer('btnVue');
    else if (K === 'n') d.allerParcelle(p => p.c && A.prog(p) >= 1); else if (K === 'j') d.allerParcelle(p => !p.c && !p.zerbaz); else if (K === 'Home') cliquer('zMaison');
    else pris = false;
    if (pris) { m.fait.clavier = 1; garde(); d.verifSouvenirs(); ev.preventDefault(); }
  });
  d.zenFait = () => { m.fait.zen = 1; garde(); d.verifSouvenirs(); };
  d.photoFaite = () => { m.fait.photo = 1; garde(); d.verifSouvenirs(); };

  /* ---------- 127 128 129 caméra retrouvée, recentrage ---------- */
  d.restaurerCam = () => { try { if (m.cam && Number.isFinite(m.cam.x) && Number.isFinite(m.cam.y) && Number.isFinite(m.cam.e)) setTimeout(() => A.allerA(m.cam.x, m.cam.y, m.cam.e), 900); } catch (x) {} };
  d.memoriserCam = () => { const c = A.cam(); if (!c.E) return; m.cam = { x: (c.W / 2 - c.ox) / c.E, y: (c.H / 2 - c.oy) / c.E, e: c.E }; garde(); };
  addEventListener('pagehide', d.memoriserCam);

  /* ---------- 131 double clic, 132 pas de défilement, 133 pas de clic droit ---------- */
  A.toile.addEventListener('dblclick', ev => { const p = A.monde(ev), c = A.cam(); A.allerA(p.x, p.y, c.E < c.EF * 1.6 ? c.E * 1.5 : c.EF); });
  A.toile.addEventListener('contextmenu', ev => ev.preventDefault());
  doc.documentElement.style.overscrollBehavior = 'none'; body.style.overscrollBehavior = 'none';

  /* ---------- 135 à 144 résilience ---------- */
  addEventListener('offline', () => A.toast('Plus de réseau, mais tu peux continuer à jouer. Ta fèrm reste sur ton appareil.', 3600));   /* 135 */
  addEventListener('online', () => A.toast('Le réseau est revenu.', 2200));                                          /* 136 */
  addEventListener('beforeunload', () => { try { d.memoriserCam(); A.sauver(); } catch (x) {} });                    /* 137 */
  setInterval(() => { if (A.phase() === 'jeu' && !doc.hidden) { try { A.sauver(); } catch (x) {} } }, 30000);       /* 138 */
  d.slot = () => { m.sauvegardes = (m.sauvegardes + 1) % 3; garde(); return m.sauvegardes; };                        /* 139 */
  d.sauvegardeTournante = mode => { try { const v = localStorage.getItem(A.cle(mode)); if (v) localStorage.setItem('fp-secours-tour-' + mode + '-' + d.slot(), v); } catch (x) {} };
  d.stockage = () => { try { let n = 0; for (const k of Object.keys(localStorage)) n += (localStorage.getItem(k) || '').length; if (n > 3.5e6) A.toast('La mémoire de ton appareil se remplit. Pense à faire un peu de place.', 4200); } catch (x) {} };   /* 140 */
  addEventListener('storage', ev => { if (ev.key && ev.key.startsWith('fermepei_v1_')) A.toast('Ta fèrm est ouverte dans un autre onglet. Garde-en un seul pour ne rien perdre.', 4600); });    /* 141 */
  d.ecran = () => {
    if (innerWidth < 320) A.toast('L’écran est très petit : tourne l’appareil ou agrandis la fenêtre.', 4200);       /* 142 */
    else if (innerHeight > innerWidth * 1.15 && innerWidth < 700 && !m.fait.tourne) { m.fait.tourne = 1; garde(); setTimeout(() => A.toast('Astuce : tourne ton téléphone pour voir plus grand.', 4200), 4200); }   /* 143 */
  };
  d.batterie = () => { try { if (navigator.getBattery) navigator.getBattery().then(b => { const f = () => { if (b.level < 0.15 && !b.charging) { g.eco = true; body.classList.add('eco'); } }; f(); b.addEventListener('levelchange', f); }); } catch (x) {} };   /* 144 */

  /* ---------- 147 nettoyage des textes volants ---------- */
  d.nettoie = () => { const v = $('vols'); if (v && v.children.length > 40) while (v.children.length > 25) v.removeChild(v.firstChild); };

  /* ---------- 149 diagnostic, 150 journal ---------- */
  const journal = []; const noter = t => { journal.push(new Date().toLocaleTimeString('fr-FR') + ' ' + String(t).slice(0, 120)); if (journal.length > 5) journal.shift(); };
  addEventListener('error', ev => noter(ev.message)); addEventListener('unhandledrejection', ev => noter(ev.reason));
  d.diagnostic = async () => {
    let t = 'Fèrm Péi, diagnostic\nÉcran : ' + innerWidth + 'x' + innerHeight + ' ratio ' + devicePixelRatio + '\nQualité douce : ' + (g.eco ? 'oui' : 'non');
    try { if (A.IA) { const r = await A.IA.auditer(); t += '\niakwfx : ' + r.total + '/100, ' + r.verdict; } } catch (x) { t += '\niakwfx : indisponible'; }
    try { if (window.KwFX && KwFX.sante) { const s = KwFX.sante(); t += '\nKwFX : ' + (s && s.version ? 'v' + s.version : '') + (s && s.palier != null ? ' · palier ' + s.palier : '') + (s && s.fps != null ? ' · ' + s.fps + ' i/s' : ''); } } catch (x) { t += '\nKwFX : bilan indisponible'; }
    t += '\nPetits soucis : ' + (journal.length ? '\n' + journal.join('\n') : 'aucun');
    A.panneau('<h2>Diagnostic</h2><pre class="astuce" style="white-space:pre-wrap;font-size:14px">' + t.replace(/</g, '&lt;') + '</pre><div class="rangee"><button class="bouton" id="dCop">Copier</button></div>');
    $('dCop').onclick = async () => { try { await navigator.clipboard.writeText(t); A.toast('Diagnostic copié.'); } catch (x) { A.toast('La copie n’a pas marché.'); } };
  };

  /* ---------- 56 68 129 tour d'horloge ---------- */
  let derniereAct = performance.now(); ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { derniereAct = performance.now(); }, { passive: true }));
  d.vivant = false;
  setInterval(() => {
    if (A.phase() !== 'jeu' || doc.hidden) return;
    d.vivant = true; try { d.suivi(); d.nettoie(); } catch (x) { noter(x); }
    d.appliquer(); d.verifSouvenirs();
    const h = new Date().getHours(); if (R.ambNuit && (h >= 21 || h < 6)) A.coupeAmbiance();                         /* 68 */
    if (R.recentre && performance.now() - derniereAct > 180000) { derniereAct = performance.now(); cliquer('zMaison'); }  /* 129 */
  }, 1000);
  setInterval(() => { if (A.phase() === 'jeu') { d.stockage(); garde(); } }, 60000);

  d.debut = () => { d.accessibilite(); d.appliquer(); d.restaurerCam(); d.ecran(); d.batterie(); d.verifSouvenirs(); };
  return d;
}
