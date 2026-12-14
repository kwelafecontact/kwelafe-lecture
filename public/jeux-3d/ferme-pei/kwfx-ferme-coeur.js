// Fèrm Péi : branchement du Cœur de KwFX (14 décembre 2026)
// Module séparé : il lit l'état du jeu (FermeAPI.etat()) sans rien changer à la logique. Tout est facultatif et ne bloque jamais le jeu.
//   - KwFX Gardiens : fiche déclarée, gestes comptés pour de vrai (récolte, livraison, pêche, Lé vré…), bilan « Ce que tu as protégé »
//   - KwFX Perf : pool de pastilles de gestes, vent doux (curl noise) pour les pétales du bilan
//   - KwFX Unreal : profileur « stat unit » avec ?stat=1, échelle de qualité ?q=0..4 (variable de console)
//   - KwFX Boucles : défis du jour sans pression, indices temporisés
// ?coeur=0 coupe tout ce module. Aucun achat, aucune voix, aucun minuteur qui presse.

(function () {
  'use strict';
  if (/[?&]coeur=0/.test(location.search)) return;
  const G = () => window.KwFX_GARDIENS, API = () => window.FermeAPI;
  const essaye = (f, d) => { try { return f(); } catch (e) { return d; } };

  const FICHE = {
    nom: 'Fèrm Péi',
    richesse: "La Réunion agricole d'hier et d'aujourd'hui : canne, vanille, café Bourbon pointu, letchi, géranium, pêche, élevage, et les villages qui font vivre l'île.",
    menace: "L'oubli des cultures lontan et des gestes de la terre, la fragilité des récoltes face aux cyclones et à la sécheresse.",
    action: "Semer, soigner, récolter, pêcher, livrer les villageois et protéger la fèrm des cyclones : chaque geste fait vivre un savoir de l'île.",
    savoir: "Les cultures et savoir-faire de La Réunion, chaque fait « Lé vré ! » étant accompagné de sa source. Il retient des mots créoles et des gestes de la terre.",
    responsabilite: "Il veille sur une fèrm, nourrit un village et transmet les cultures de l'île à ceux qui viendront après lui.",
    piliers: {
      nature: "Les cultures et la météo : prendre soin du sol, de l'eau et des animaux, et protéger les récoltes des cyclones.",
      patrimoine: "Canne, vanille, café Bourbon pointu, géranium, vacoa : les cultures et métiers lontan se découvrent en les pratiquant.",
      richesse: "Six zones de l'île à explorer, du littoral aux Hauts, avec leurs paysages et leurs productions.",
      histoire: "Chaque fait « Lé vré ! » raconte un morceau d'histoire agricole, avec sa source, par exemple Edmond Albius et la vanille.",
      langue: "Le créole réunionnais est présent dans les consignes, les paroles des villageois et les noms des lieux.",
      gardien: "Le joueur reçoit une fèrm et un village à faire vivre : il veille, livre, remercie et transmet."
    },
    sources: ['Lé vré ! (album de Fèrm Péi : DAAF, Ministère de la Culture, Cirad, Euphytica 2009)', 'kwelafeproduction.com']
  };

  // Gestes réels : (compteur du jeu) -> (pilier, libellé)
  const GESTES = [
    ['recoltes', 'patrimoine', 'cultures lontan récoltées'],
    ['livrees', 'gardien', 'commandes livrées aux villageois'],
    ['peches', 'nature', 'poissons pêchés avec soin'],
    ['meubles', 'patrimoine', 'meubles en bois local fabriqués'],
    ['foyers', 'gardien', 'foyers approvisionnés en eau'],
    ['eauPortee', 'nature', 'seaux d\'eau portés'],
    ['pepites', 'richesse', 'pépites de l\'île trouvées'],
  ];

  let dernier = {}, vusFaits = -1, niveauVu = -1, pool = null, bouton = null, quiz = null;

  function lireAlbumFaits() {
    return essaye(() => (JSON.parse(localStorage.getItem('fermepei_levre_v1') || '{}').vus || []).length, 0);
  }

  function pastille(txt) {            // petite pastille « +1 » qui monte, venue d'un pool (KwFX Perf)
    const P = window.KwFX_PERF; if (!P || !P.pool) return;
    if (!pool) pool = P.pool(() => { const d = document.createElement('div'); d.className = 'kwf-pastille'; d.setAttribute('aria-hidden', 'true'); document.body.appendChild(d); return d; }, d => { d.style.display = 'none'; }, 12);
    const d = pool.prendre(); if (!d) return;
    d.textContent = txt; d.style.display = 'block'; d.style.animation = 'none'; void d.offsetWidth; d.style.animation = 'kwfMonte 1.8s ease-out forwards';
    setTimeout(() => { try { pool.rendre(d); } catch (e) { /* rien */ } }, 1900);
  }

  function lire(S) {
    const st = (S && S.stats) || {};
    GESTES.forEach(([cle, pilier, txt]) => {
      const v = +st[cle] || 0, avant = dernier[cle] == null ? v : dernier[cle]; dernier[cle] = v;
      if (v > avant) { G().geste(pilier, txt, v - avant); if (pilier !== 'patrimoine' || v - avant > 0) pastille('+' + (v - avant) + ' ' + txt); }
    });
    const faits = lireAlbumFaits();
    if (vusFaits >= 0 && faits > vusFaits) { G().geste('histoire', 'faits Lé vré ! appris', faits - vusFaits); pastille('+1 fait appris'); }
    vusFaits = faits;
    const niv = +S.niv || 1;
    if (niveauVu >= 0 && niv > niveauVu) { G().geste('richesse', 'nouvelles cultures et zones ouvertes', niv - niveauVu); }
    niveauVu = niv;
  }

  function ajouterStyles() {
    const s = document.createElement('style');
    s.textContent = '.kwf-pastille{position:fixed;left:50%;bottom:22%;transform:translateX(-50%);z-index:60;display:none;max-width:78vw;padding:6px 14px;border-radius:999px;background:rgba(255,250,240,.94);color:#1f3b2a;font:600 14px/1.2 "Baloo 2",system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.25);pointer-events:none;text-align:center}' +
      '@keyframes kwfMonte{0%{opacity:0;transform:translate(-50%,10px)}15%{opacity:1}100%{opacity:0;transform:translate(-50%,-70px)}}' +
      '#kwfGardien{position:fixed;right:28px;bottom:calc(112px + env(safe-area-inset-bottom,0px));z-index:55;min-width:48px;min-height:48px;padding:6px 12px;border:2px solid #fff;border-radius:24px;background:rgba(36,98,60,.92);color:#fff;font:700 14px/1 "Baloo 2",system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3)}' +
      '#kwfQuiz{position:fixed;right:28px;bottom:calc(168px + env(safe-area-inset-bottom,0px));z-index:55;min-width:48px;min-height:48px;padding:6px 12px;border:2px solid #fff;border-radius:24px;background:rgba(120,70,160,.92);color:#fff;font:700 14px/1 "Baloo 2",system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3)}' +
      '#kwfGardien:active{transform:scale(.96)}' +
      '#kwfStat{position:fixed;left:28px;top:calc(12px + env(safe-area-inset-top,0px));z-index:70;max-width:46vw;padding:6px 10px;border-radius:10px;background:rgba(0,0,0,.72);color:#9f9;font:11px/1.35 monospace;white-space:pre;pointer-events:none}';
    document.head.appendChild(s);
  }

  function boutonGardien() {
    bouton = document.createElement('button'); bouton.id = 'kwfGardien'; bouton.type = 'button'; bouton.setAttribute('aria-label', 'Ce que tu as protégé aujourd\'hui');
    bouton.textContent = '🌿 Gardien';
    bouton.addEventListener('click', () => {
      const ancien = document.querySelector('.kw-gardiens-bilan'); if (ancien) { ancien.remove(); return; }
      const conteneur = document.createElement('div'); conteneur.style.cssText = 'position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35)';
      document.body.appendChild(conteneur);
      const el = G().afficherBilan(conteneur, () => conteneur.remove());
      if (!el) conteneur.remove();
    });
    document.body.appendChild(bouton);
  }

  // Quiz facultatif : banques sourcées du Cœur (agriculture, canne, nature), sans minuteur ni obligation
  const BANQUES = ['agriculture', 'canne', 'nature'];
  function baseCommun() {
    const c = document.querySelector('script[src*="kwelafe-fx-coeur.js"]'); return c ? c.src.replace(/[^/]*$/, '') : '../commun/';
  }
  function chargerScript(src) {
    return new Promise(res => { const e = document.createElement('script'); e.src = src; e.onload = () => res(true); e.onerror = () => res(false); document.head.appendChild(e); });
  }
  let quizPret = null;
  function preparerQuiz() {
    if (quizPret) return quizPret; const b = baseCommun();
    quizPret = (async () => {
      if (!window.KwFX_QUIZ) await chargerScript(b + 'kwelafe-fx-quiz.js');
      for (const n of BANQUES) await chargerScript(b + 'kwelafe-quiz-' + n + '.js');
      return !!window.KwFX_QUIZ;
    })();
    return quizPret;
  }
  function boutonQuiz() {
    const q = document.createElement('button'); q.id = 'kwfQuiz'; q.type = 'button'; q.setAttribute('aria-label', 'Quiz sur les savoirs de l\'île'); q.textContent = '🧠 Quiz';
    q.addEventListener('click', async () => {
      if (!(await preparerQuiz())) { try { API().toast('Le quiz n\'est pas disponible pour le moment.', 3000); } catch (e) { /* rien */ } return; }
      window.KwFX_QUIZ.ouvrir({ jeu: 'ferme-pei', banques: BANQUES, n: 5, mode: 'libre', titre: 'Questions de la fèrm',
        onFin: r => { if (r && r.bonnes) { G().geste('patrimoine', 'questions réussies sur les savoirs de l\'île', r.bonnes); pastille('+' + r.bonnes + ' réussies'); } } });
    });
    document.body.appendChild(q); quiz = q;
    essaye(() => preparerQuiz().then(() => { window.FermeCoeur.questions = window.KwFX_QUIZ ? window.KwFX_QUIZ.total(BANQUES) : 0; }));
  }

  function profileur() {                        // ?stat=1 : « stat unit » d'Unreal, version KwFX
    const U = window.KwFX_UNREAL; if (!U || !U.profil) return;
    if (U.cvars && U.cvars.appliquerURL) essaye(() => U.cvars.appliquerURL(location.search));   // ?q=0..4 : échelle de qualité
    if (!/[?&]stat=1/.test(location.search)) return;
    const prof = U.profil(), zone = document.createElement('div'); zone.id = 'kwfStat'; document.body.appendChild(zone);
    let t0 = performance.now(), n = 0;
    (function boucle(t) { prof.image(t - t0); t0 = t; if (++n % 30 === 0) zone.textContent = essaye(() => prof.texte(), ''); requestAnimationFrame(boucle); })(t0);
  }

  function defisEtIndices() {
    const B = window.KwFX_BOUCLES; if (!B) return;
    window.FermeCoeur.defis = essaye(() => B.defisDuJour(new Intl.DateTimeFormat('fr-CA', { timeZone: 'Indian/Reunion' }).format(new Date()), { nombre: 3 }), null);
    window.FermeCoeur.indices = essaye(() => B.creerIndices({ delai: 12000 }), null);
  }

  let pret = false, base = false;
  function demarrer() {
    if (!G() || !API()) return false;
    if (!pret) {
      pret = true;
      window.FermeCoeur = { version: '1.0', fiche: G().declarer(FICHE), gestes: () => G().bilan() };
      ajouterStyles(); boutonGardien(); boutonQuiz(); profileur(); defisEtIndices();
      setInterval(() => {
        const ap = essaye(() => API().phase(), 'menu') === 'jeu' ? '' : 'none'; if (bouton) bouton.style.display = ap; if (quiz) quiz.style.display = ap;
        if (document.hidden) return; const S = essaye(() => API().etat(), null); if (!S || !S.stats) return;
        if (!base) { base = true; GESTES.forEach(([c]) => { dernier[c] = +S.stats[c] || 0; }); vusFaits = lireAlbumFaits(); niveauVu = +S.niv || 1; return; }
        essaye(() => lire(S));
      }, 700);
    }
    return true;
  }

  function attendre(n) {
    const coeur = window.KwFX_COEUR;
    if (!window.KwFX_GARDIENS && coeur && coeur.charger && n === 0) { coeur.charger().then(() => attendre(1), () => attendre(1)); return; }
    if (demarrer()) return;
    if (n < 80) setTimeout(() => attendre(n + 1), 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => attendre(0)); else attendre(0);
})();
