/*!
 * KwFX Gardiens de l'île v1.0 : la charte de préservation et de valorisation (10 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Décision de KWélafé : tous les jeux reconstruits portent une thématique de préservation et de valorisation de La Réunion :
 * la nature, le patrimoine, la richesse de l'île, l'histoire, la langue, et notre place de premiers protecteurs du passé
 * et de l'avenir de l'île. Ce module est le socle de cette charte. Il ne décore rien : il garde la fiche du jeu, compte les
 * gestes de protection réellement faits par le joueur et prépare le bilan « Ce que tu as protégé aujourd'hui ».
 *
 *   KwFX_GARDIENS.PILIERS                      // les 6 piliers (nature, patrimoine, richesse, histoire, langue, gardien)
 *   KwFX_GARDIENS.QUESTIONS                    // les 5 questions à remplir avant de construire un jeu
 *   KwFX_GARDIENS.declarer(fiche)              // enregistre la fiche du jeu, rend { ok, note, manques, message }
 *   KwFX_GARDIENS.evaluer(fiche)               // même contrôle, sans rien enregistrer
 *   KwFX_GARDIENS.geste(pilier, libelle, n)    // le joueur protège, restaure, transmet ou célèbre quelque chose (compté pour de vrai)
 *   KwFX_GARDIENS.mot(motCreole, sens)         // un mot du créole gagné (graphie de l'Académie de La Réunion)
 *   KwFX_GARDIENS.bilan()                      // { titre, lignes, total, phrase, piliers }
 *   KwFX_GARDIENS.afficherBilan(conteneur)     // dessine le bilan dans un élément (ton doux, bouton toujours visible)
 *   KwFX_GARDIENS.album()                      // la mémoire de l'île : tout ce que ce joueur a protégé (stockage local)
 *   KwFX_GARDIENS.verifierTexte(texte)         // { ok, remarques } : pas de tiret long, pas de ton sec ou culpabilisant
 *   KwFX_GARDIENS.note(piliersTouches)         // 0 à 100 : part des 6 piliers réellement servis par au moins un geste
 *
 * Honnêteté : le module mesure des gestes réellement faits dans la partie, pas l'effet sur un vrai joueur. Il n'ajoute aucune
 * récompense cachée, aucune voix, aucun minuteur culpabilisant. Les faits d'histoire et les noms d'espèces restent à sourcer
 * et à faire valider par des spécialistes (AVE2M, Parc national, associations) avant la sortie d'un jeu.
 */
(function (global) {
  'use strict';
  if (global.KwFX_GARDIENS) return;
  var VERSION = '1.0';
  var CLE = 'kw_gardiens_ile';

  var PILIERS = [
    { id: 'nature', nom: 'Nature à préserver', verbe: 'protéger',
      sens: 'Faune et flore endémiques et indigènes. Le joueur protège, replante, soigne, observe, recense. La menace existe, mais le joueur a toujours le pouvoir d\'agir.' },
    { id: 'patrimoine', nom: 'Patrimoine à valoriser', verbe: 'transmettre',
      sens: 'Savoir-faire, objets, cases créoles, cuisine, plantes médicinales, fêtes, métiers lontan. Le joueur apprend à faire, à reconnaître, à transmettre.' },
    { id: 'richesse', nom: 'Richesse de l\'île', verbe: 'célébrer',
      sens: 'Cirques, remparts, lagon, volcan, Hauts, côtes, et les peuples qui ont fait La Réunion. Chaque décor fait sentir la fierté d\'un territoire exceptionnel.' },
    { id: 'histoire', nom: 'Histoire à transmettre', verbe: 'se souvenir',
      sens: 'Faits vérifiés, lieux et personnages réels, respect des mémoires, y compris les plus douloureuses (esclavage, engagisme). Toujours sourcé.' },
    { id: 'langue', nom: 'Langue à faire vivre', verbe: 'faire vivre',
      sens: 'Le créole réunionnais est présent dans le jeu (consignes, mots à découvrir, proverbes, sirandanes), toujours dans la graphie de l\'Académie de La Réunion.' },
    { id: 'gardien', nom: 'Place du joueur : gardien', verbe: 'veiller',
      sens: 'Le joueur reçoit un héritage et le transmet. Le vocabulaire du jeu parle de protéger, transmettre, relever, remercier, jamais de simplement consommer ou détruire.' }
  ];
  var QUESTIONS = [
    { id: 'richesse', texte: 'Quelle richesse de l\'île ce jeu fait-il découvrir ?' },
    { id: 'menace', texte: 'Quelle menace ou quel oubli le joueur aide-t-il à éviter ?' },
    { id: 'action', texte: 'Quelle action concrète du joueur protège, restaure, transmet ou célèbre quelque chose ?' },
    { id: 'savoir', texte: 'Qu\'apprend-il de vrai, et que retient-il en partant ?' },
    { id: 'responsabilite', texte: 'En quoi se sent-il responsable de l\'île à la fin de la partie ?' }
  ];
  var PHRASE = 'Préserver aujourd\'hui ce que nous voulons transmettre demain.';
  /* Mots qui font du joueur un consommateur ou un destructeur, ou qui culpabilisent : à éviter dans les textes du jeu. */
  var A_EVITER = [
    { re: /—|–/, dit: 'Tiret long : utiliser la ponctuation ordinaire.' },
    { re: /\b(tu dois|vous devez)\b/i, dit: 'Ton trop sec : préférer « tu peux » ou « essayons ensemble ».' },
    { re: /\b(c'est (ta|votre) faute|honte à)\b/i, dit: 'Ton culpabilisant : on invite, on remercie, on encourage.' },
    { re: /\b(détruis|massacre|extermine|élimine)\b/i, dit: 'Vocabulaire de destruction : préférer protéger, relever, soigner, arracher une envahissante.' }
  ];

  var etat = { fiche: null, gestes: [], mots: [], appels: 0 };
  var memoire = {};

  function essaye(f, d) { try { return f(); } catch (e) { return d; } }
  function vide(s) { return !s || String(s).replace(/\s+/g, '').length < 12; }
  function pilier(id) { for (var i = 0; i < PILIERS.length; i++) if (PILIERS[i].id === id) return PILIERS[i]; return null; }

  /* Les 5 questions ont une vraie réponse, et au moins un pilier est servi. Un jeu sans réponse est repensé avant d'être produit. */
  function evaluer(fiche) {
    fiche = fiche || {};
    var manques = [];
    if (!fiche.nom) manques.push('La fiche n\'a pas de nom de jeu.');
    QUESTIONS.forEach(function (q) { if (vide(fiche[q.id])) manques.push('Question sans réponse : ' + q.texte); });
    var piliers = fiche.piliers || {};
    var servis = PILIERS.filter(function (p) { return !vide(piliers[p.id]); });
    PILIERS.forEach(function (p) { if (vide(piliers[p.id])) manques.push('Pilier non servi : ' + p.nom); });
    if (!fiche.sources || !fiche.sources.length) manques.push('Aucune source citée pour les faits du jeu (espèces, histoire, savoir-faire).');
    var textes = [fiche.richesse, fiche.menace, fiche.action, fiche.savoir, fiche.responsabilite];
    PILIERS.forEach(function (p) { textes.push(piliers[p.id]); });
    textes.forEach(function (t) { if (t) verifierTexte(t).remarques.forEach(function (r) { manques.push('Ton de la fiche : ' + r); }); });
    var note = Math.round(100 * servis.length / PILIERS.length);
    var ok = manques.length === 0;
    return { ok: ok, note: ok ? 100 : Math.min(note, 99), servis: servis.map(function (p) { return p.id; }), manques: manques,
      message: ok ? 'Fiche « Gardiens de l\'île » complète : les 6 piliers sont servis.' : 'Fiche incomplète : ' + manques[0] };
  }
  function declarer(fiche) { etat.appels++; var r = evaluer(fiche); etat.fiche = fiche || null; return r; }

  function verifierTexte(texte) {
    var remarques = [];
    A_EVITER.forEach(function (r) { if (r.re.test(String(texte || ''))) remarques.push(r.dit); });
    return { ok: remarques.length === 0, remarques: remarques };
  }

  /* Un geste est un vrai acte du joueur : planter, soigner, arracher une envahissante, recenser, réparer, transmettre, célébrer. */
  function geste(idPilier, libelle, n) {
    etat.appels++;
    if (!pilier(idPilier)) return false;
    n = Math.max(1, Math.floor(+n || 1));
    var trouve = null;
    etat.gestes.forEach(function (g) { if (g.pilier === idPilier && g.libelle === libelle) trouve = g; });
    if (trouve) trouve.n += n; else etat.gestes.push({ pilier: idPilier, libelle: String(libelle || pilier(idPilier).verbe), n: n });
    sauver(idPilier, libelle, n);
    return true;
  }
  function mot(creole, sens) {
    etat.appels++;
    if (!creole) return false;
    if (etat.mots.some(function (m) { return m.creole === creole; })) return false;
    etat.mots.push({ creole: String(creole), sens: String(sens || '') });
    geste('langue', 'mot créole appris', 1);
    return true;
  }

  function note(piliersTouches) {
    etat.appels++;
    var touches = piliersTouches || etat.gestes.map(function (g) { return g.pilier; });
    var uniques = PILIERS.filter(function (p) { return touches.indexOf(p.id) >= 0; });
    return Math.round(100 * uniques.length / PILIERS.length);
  }

  function bilan() {
    etat.appels++;
    var lignes = etat.gestes.map(function (g) { var p = pilier(g.pilier); return { pilier: g.pilier, texte: g.libelle + (g.n > 1 ? ' (' + g.n + ')' : ''), n: g.n, verbe: p.verbe }; });
    var total = etat.gestes.reduce(function (s, g) { return s + g.n; }, 0);
    return {
      titre: 'Ce que tu as protégé aujourd\'hui', lignes: lignes, total: total, mots: etat.mots.slice(),
      piliers: PILIERS.map(function (p) { return { id: p.id, nom: p.nom, touche: etat.gestes.some(function (g) { return g.pilier === p.id; }) }; }),
      phrase: PHRASE,
      message: total ? 'Merci, gardien de l\'île. ' + total + ' geste' + (total > 1 ? 's' : '') + ' pour La Réunion.' : 'Pas encore de geste aujourd\'hui. L\'île t\'attend, doucement.'
    };
  }

  /* Le bilan à l'écran : texte seul, bouton « Continuer » toujours visible, aucune voix, aucun minuteur. */
  function afficherBilan(conteneur, surContinuer) {
    var d = global.document; if (!d || !conteneur) return null;
    var b = bilan(), el = d.createElement('div');
    el.className = 'kw-gardiens-bilan'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', b.titre);
    el.style.cssText = 'box-sizing:border-box;max-width:min(92vw,520px);max-height:86vh;overflow:auto;margin:auto;padding:16px 18px 76px;border-radius:18px;background:rgba(255,250,240,.96);color:#1f3b2d;font:16px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.28);position:relative';
    var h = '<h2 style="margin:0 0 6px;font-size:1.25em">' + b.titre + '</h2><p style="margin:0 0 10px">' + b.message + '</p><ul style="margin:0 0 10px;padding-left:1.1em">';
    b.lignes.forEach(function (l) { h += '<li>' + esc(l.texte) + '</li>'; });
    h += '</ul>';
    if (b.mots.length) { h += '<p style="margin:0 0 6px"><b>Mots gagnés :</b> ' + b.mots.map(function (m) { return esc(m.creole) + (m.sens ? ' (' + esc(m.sens) + ')' : ''); }).join(', ') + '</p>'; }
    h += '<p style="margin:10px 0 0;font-style:italic">' + esc(b.phrase) + '</p>';
    h += '<div style="position:sticky;bottom:-60px;margin-top:12px;text-align:center"><button type="button" class="kw-gardiens-suite" style="min-height:48px;min-width:160px;padding:10px 22px;border:0;border-radius:24px;background:#2f7a4d;color:#fff;font:600 16px system-ui,sans-serif">Continuer</button></div>';
    el.innerHTML = h;
    var bt = el.querySelector('.kw-gardiens-suite');
    bt.addEventListener('click', function () { if (el.parentNode) el.parentNode.removeChild(el); if (typeof surContinuer === 'function') essaye(surContinuer); });
    conteneur.appendChild(el);
    etat.appels++;
    return el;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* La mémoire de l'île : stockage local par joueur, jamais envoyé ailleurs. */
  function lire() { return essaye(function () { return JSON.parse(global.localStorage.getItem(CLE) || '{}'); }, memoire); }
  function sauver(idPilier, libelle, n) {
    var m = lire(); m[idPilier] = m[idPilier] || {}; var k = String(libelle || 'geste');
    m[idPilier][k] = (m[idPilier][k] || 0) + n; memoire = m;
    essaye(function () { global.localStorage.setItem(CLE, JSON.stringify(m)); });
  }
  function album() { etat.appels++; return lire(); }
  function remettre() { etat = { fiche: null, gestes: [], mots: [], appels: etat.appels }; return true; }

  var API = {
    version: VERSION, PILIERS: PILIERS, QUESTIONS: QUESTIONS, PHRASE: PHRASE,
    declarer: declarer, evaluer: evaluer, geste: geste, mot: mot, bilan: bilan, afficherBilan: afficherBilan,
    album: album, verifierTexte: verifierTexte, note: note, remettre: remettre,
    fiche: function () { return etat.fiche; }
  };
  Object.defineProperty(API, '_appels', { get: function () { return etat.appels; }, set: function (v) { etat.appels = v; }, enumerable: false, configurable: true });
  global.KwFX_GARDIENS = API;
  if (global.KwFX) global.KwFX.gardiens = API;
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
