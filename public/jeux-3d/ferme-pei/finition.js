// Fèrm Péi : couche de finition (v4)
// Bouton muet, « Lé vré ! » (infos culturelles vérifiées + album à compléter), lien kwelafeproduction.com,
// petits réglages du menu. Ne touche pas à la logique de jeu : tout passe par window.FermeAPI (jeu.js).

const API = () => window.FermeAPI;
const CLE = 'fermepei_levre_v1';
const SITE = 'https://kwelafeproduction.com';

/* ------------------------------------------------------------------ Lé vré ! */
// Chaque fait a été recoupé avec au moins une source officielle ou scientifique (voir « src »).
// Les chiffres qui divergeaient d'une source à l'autre (tonnage de letchis, altitude du Piton des Neiges) sont volontairement laissés de côté.
const FAITS = [
  { id: 'albius', cultures: ['vanilie'], texte: "En 1841, Edmond Albius, 12 ans, né à Sainte-Suzanne, a trouvé comment marier la fleur de vanille à la main. Son geste est encore utilisé aujourd'hui.", src: "Fondation pour la Mémoire de l'esclavage, Département de La Réunion" },
  { id: 'bourbon', cultures: ['vanilie'], texte: "On dit vanille Bourbon, géranium Bourbon ou café Bourbon pointu, parce que La Réunion s'est d'abord appelée l'île Bourbon.", src: 'Île de La Réunion Tourisme, Wikipédia' },
  { id: 'canne', cultures: ['kann'], texte: "La canne à sucre couvre plus de la moitié des terres agricoles de l'île. Deux sucreries, Bois-Rouge et Le Gol, la transforment de fin juin à fin décembre.", src: 'DAAF La Réunion (Agreste, filière canne)' },
  { id: 'letchi', cultures: ['letchi'], texte: "Le letchi mûrit en fin d'année. Pour un Noël lontan, on le déguste après le riz, le cari et le rougail.", src: 'Réussir, France.fr' },
  { id: 'cafe', cultures: [], texte: "Les premiers plants de café sont arrivés de Moka à l'île Bourbon en 1715.", src: 'Ministère de la Culture (archéologie, océan Indien), Futura Sciences' },
  { id: 'pointu', cultures: [], texte: "Le Bourbon pointu est un caféier nain en forme de petit sapin de Noël. Son café est très recherché.", src: 'Euphytica 2009 (IRD), DAAF La Réunion' },
  { id: 'geranium', cultures: [], texte: "Le géranium rosat vient d'Afrique du Sud. Introduit au XIXe siècle, il donne une huile essentielle réputée, distillée dans les Hauts.", src: 'DAAF La Réunion, Département de La Réunion' },
  { id: 'chouchou', cultures: [], texte: "Le chouchou vient du Mexique et est arrivé à La Réunion en 1834. Il pousse surtout sous les treilles du cirque de Salazie.", src: 'ARS La Réunion, Île de La Réunion Tourisme' },
  { id: 'brede', cultures: ['piman'], texte: "Les brèdes sont des feuilles et des tiges cuisinées avec ail, gingembre, oignon et un peu de piment. Les jeunes pousses de chouchou en font de très bonnes.", src: 'Île de La Réunion Tourisme' },
  { id: 'paille', cultures: [], texte: "À Salazie, on tresse aussi la paille de chouchou pour fabriquer de petits objets.", src: 'Île de La Réunion Tourisme' },
  { id: 'vacoa', cultures: [], texte: "Avec les feuilles séchées du vacoa, on tresse des paniers, des chapeaux et des bertels, les sacs plats d'autrefois.", src: 'Ministère de la Culture (inventaire du patrimoine immatériel), Lonely Planet' },
  { id: 'brisevent', cultures: ['vanilie'], texte: "Le vacoa a longtemps servi de brise-vent pour protéger les plantations de vanille.", src: 'Ministère de la Culture (inventaire du patrimoine immatériel)' },
  { id: 'phaeton', cultures: [], texte: "Le paille-en-queue niche au sol ou dans les falaises. On le voit parfois dans les cirques, jusqu'à 1 400 m d'altitude.", src: 'Faune-Réunion, Île de La Réunion Tourisme' },
  { id: 'maloya', cultures: [], texte: "Le maloya associe musique, chant et danse. L'UNESCO l'a inscrit au patrimoine culturel immatériel en 2009.", src: 'UNESCO' },
  { id: 'unesco', cultures: [], texte: "Les Pitons, cirques et remparts de La Réunion sont inscrits au patrimoine mondial de l'UNESCO depuis le 1er août 2010.", src: 'UNESCO, Sud Réunion Tourisme' },
  { id: 'abolition', cultures: [], texte: "Le 20 décembre 1848 marque l'abolition de l'esclavage à La Réunion. On s'en souvient chaque année.", src: 'Préfecture de La Réunion' },
  { id: 'rougail', cultures: ['tomat'], texte: "Le rougail se prépare avec de l'oignon, du piment, du gingembre et de la tomate. Il accompagne le riz et le cari.", src: 'Île de La Réunion Tourisme, France.fr' },
  { id: 'cari', cultures: ['piman'], texte: "Le cari réunionnais s'inspire du curry d'origine indienne. On le sert avec du riz et des grains.", src: 'France.fr' },
  { id: 'ananas', cultures: ['anana'], texte: "L'ananas Victoria fait partie des fruits premium de La Réunion, envoyés frais par avion vers la métropole.", src: 'Réussir' },
];

function lireAlbum() { try { const j = JSON.parse(localStorage.getItem(CLE) || '{}'); return { vus: Array.isArray(j.vus) ? j.vus.filter(id => FAITS.some(f => f.id === id)) : [] }; } catch (e) { return { vus: [] }; } }
function ecrireAlbum(a) { try { localStorage.setItem(CLE, JSON.stringify(a)); } catch (e) { /* stockage plein ou refusé : le jeu continue */ } }
const album = lireAlbum();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = tab => tab[Math.floor(Math.random() * tab.length)];

function choisirFait(cultures) {
  const nonVus = FAITS.filter(f => !album.vus.includes(f.id));
  const lies = nonVus.filter(f => f.cultures.some(c => cultures.includes(c)));
  if (lies.length) return pick(lies);
  if (nonVus.length) return pick(nonVus);
  return pick(FAITS);
}
function noter(f) {
  if (!album.vus.includes(f.id)) {
    album.vus.push(f.id); ecrireAlbum(album);
    if (album.vus.length === FAITS.length) {
      try { const a = API(); a.toast('Album Lé vré complet, bravo ! Tu connais bien La Réunion.', 5200); a.EV('victoire', { x: innerWidth / 2, y: innerHeight * 0.4 }); } catch (e) {}
    }
  }
}
function carteFait(f) {
  return `<div class="lv-carte"><b>Lé vré !</b><p>${esc(f.texte)}</p><small>Source : ${esc(f.src)}</small></div>`;
}

// Petite carte qui apparaît pendant la partie
let carte = null, minuteur = 0;
function creerCarte() {
  carte = document.createElement('div'); carte.id = 'levre'; carte.setAttribute('role', 'status'); carte.setAttribute('aria-live', 'polite');
  carte.innerHTML = '<div class="lv-titre"><i aria-hidden="true">💡</i><span>Lé vré !</span></div><p class="lv-texte"></p><span class="lv-src"></span><button class="lv-ok" aria-label="Fermer">✕</button>';
  document.body.appendChild(carte);
  carte.querySelector('.lv-ok').addEventListener('click', cacherCarte);
}
function cacherCarte() { clearTimeout(minuteur); if (carte) carte.classList.remove('on'); }
function montrerFait(f) {
  if (!carte) creerCarte();
  carte.querySelector('.lv-texte').textContent = f.texte;
  carte.querySelector('.lv-src').textContent = 'Source : ' + f.src;
  carte.classList.add('on'); noter(f);
  try { const a = API(); a.jouerSon('tink', 0.5, 1.15); a.EV('pepite', { x: innerWidth / 2, y: innerHeight * 0.72 }); } catch (e) {}
  clearTimeout(minuteur); minuteur = setTimeout(cacherCarte, 11000);
}

// Quand proposer un Lé vré : après quelques récoltes, jamais pendant un panneau, le tutoriel ou une alerte
let dernierTemps = 0, derniereRecolte = -1, debutPartie = 0;
function sondage() {
  const a = API(); if (!a) return;
  let s = null; try { s = a.etat(); } catch (e) {}
  if (!s || a.phase() !== 'jeu') { debutPartie = 0; derniereRecolte = -1; cacherCarte(); return; }
  const t = Date.now(); if (!debutPartie) { debutPartie = t; dernierTemps = t - 60000; }
  const rec = (s.stats && typeof s.stats.recoltes === 'number') ? s.stats.recoltes : ((s.session && s.session.recoltes) || 0);
  if (derniereRecolte < 0) derniereRecolte = rec;
  const panneauOuvert = !document.getElementById('panneau').classList.contains('cache');
  const coach = document.getElementById('coach'); const coachVisible = coach && !coach.classList.contains('cache');
  const bandeau = document.getElementById('bandeau'); const alerte = bandeau && !bandeau.classList.contains('cache');
  if (panneauOuvert || coachVisible || alerte || document.hidden) return;
  if (rec - derniereRecolte >= 5 && t - dernierTemps >= 150000) {
    const cultures = (s.parcelles || []).map(p => p && p.c).filter(Boolean);
    derniereRecolte = rec; dernierTemps = t;
    montrerFait(choisirFait(cultures));
  }
}
setInterval(sondage, 1500);

/* ------------------------------------------------------------------ album (panneau) */
function ouvrirAlbum() {
  const a = API(); if (!a) return;
  const n = album.vus.length, tot = FAITS.length;
  const cartes = FAITS.map(f => album.vus.includes(f.id) ? carteFait(f) : '<div class="lv-carte lv-verrou"><b>À découvrir</b><p>Continue à jouer : un Lé vré apparaît de temps en temps.</p></div>').join('');
  a.panneau(`<h2>Lé vré ! L'album de La Réunion</h2>
    <p class="sous">${n} sur ${tot} découverts</p>
    <div class="lv-barre" role="progressbar" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${n}"><i style="width:${Math.round(100 * n / tot)}%"></i></div>
    ${cartes}
    <div class="rangee"><button class="bouton vert" id="lvRetour">Retour</button></div>
    ${piedLien()}`);
  const r = document.getElementById('lvRetour'); if (r) r.onclick = () => a.ouvrirMenu();
}
function piedLien() { return `<p class="kw-pied">Kwélafé Production · <a href="${SITE}" target="_blank" rel="noopener">kwelafeproduction.com</a></p>`; }

/* ------------------------------------------------------------------ panneaux : menu et fin de journée */
const panneau = document.getElementById('panneau');
let enCours = false;
new MutationObserver(() => {
  if (enCours) return; enCours = true;
  try {
    const h2 = panneau.querySelector('h2'); const titre = h2 ? h2.textContent.trim() : '';
    // Menu « Ta fèrm » : bouton de l'album + lien
    if (titre === 'Ta fèrm' && !panneau.querySelector('#btnLevre')) {
      const grille = panneau.querySelector('#btnVillage') && panneau.querySelector('#btnVillage').parentElement;
      if (grille) {
        const b = document.createElement('button'); b.className = 'bouton'; b.id = 'btnLevre'; b.textContent = `Lé vré ! (${album.vus.length}/${FAITS.length})`;
        b.addEventListener('click', ouvrirAlbum); grille.appendChild(b);
        const p = document.createElement('button'); p.className = 'bouton'; p.id = 'btnPartage'; p.textContent = 'Partager ma fèrm';
        p.addEventListener('click', async () => {
          const E = window.FermeAPI && window.FermeAPI.etat ? window.FermeAPI.etat() : null;
          const niv = E && E.niveau ? ` (niveau ${E.niveau})` : '';
          const texte = `Ma fèrm péi à La Réunion${niv} : viens jouer à Fèrm Péi sur ${SITE}`;
          try { if (navigator.share) await navigator.share({ text: texte, url: SITE }); else { await navigator.clipboard.writeText(texte); window.FermeAPI.toast('Copié, tu peux le coller où tu veux !'); } } catch (e) { /* annulé : rien à faire */ }
        });
        grille.appendChild(p);
      }
      if (!panneau.querySelector('.kw-pied')) panneau.insertAdjacentHTML('beforeend', piedLien());
    }
    // Fin de journée : un Lé vré + objectifs pour revenir
    if (titre === 'Fin de journée' && !panneau.querySelector('.lv-bilan')) {
      let cultures = []; try { cultures = (API().etat().parcelles || []).map(p => p && p.c).filter(Boolean); } catch (e) {}
      const f = choisirFait(cultures); noter(f);
      const reste = FAITS.length - album.vus.length;
      const bloc = document.createElement('div'); bloc.className = 'lv-bilan';
      bloc.innerHTML = carteFait(f) + `<div class="lv-carte"><b>Pour revenir demain</b>
        <p>Relève le défi du jour dans ton domaine, vise les 3 étoiles et gagne des letchis précieux en terminant ta journée.</p>
        <p>${reste > 0 ? `Il te reste ${reste} Lé vré à découvrir pour compléter ton album.` : 'Ton album Lé vré est complet : bravo !'}</p></div>${piedLien()}`;
      const rangee = panneau.querySelector('.rangee'); panneau.insertBefore(bloc, rangee || null);
    }
  } finally { setTimeout(() => { enCours = false; }, 0); }
}).observe(panneau, { childList: true });

/* ------------------------------------------------------------------ bouton muet */
function icone(on) { return on ? '🔊' : '🔇'; }
function majBoutonsSon() {
  const a = API(); const on = a ? a.son() : true;
  for (const b of document.querySelectorAll('#btnSon, #menuSon')) {
    b.textContent = icone(on); b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Couper le son' : 'Remettre le son'); b.title = on ? 'Couper le son' : 'Remettre le son';
  }
}
function creerBoutonSon(id, parent) {
  if (!parent || document.getElementById(id)) return;
  const b = document.createElement('button'); b.id = id; b.type = 'button'; if (id === 'btnSon') b.className = 'rond';
  b.addEventListener('click', () => { const a = API(); if (a) a.basculerSon(); majBoutonsSon(); });
  parent.appendChild(b);
}
creerBoutonSon('btnSon', document.getElementById('boutonsVue'));
creerBoutonSon('menuSon', document.getElementById('menu'));
document.addEventListener('fp-son', majBoutonsSon);
majBoutonsSon();

/* ------------------------------------------------------------------ menu d'affiche */
const pied = document.querySelector('#menu .pied');
if (pied) pied.innerHTML = `Kwélafé Production · <a href="${SITE}" target="_blank" rel="noopener">kwelafeproduction.com</a>`;
function ajusterReprises() {
  for (const m of ['trankil', 'probleme']) {
    const petit = document.getElementById('reprise-' + m), neuf = document.getElementById('neuf-' + m); if (!petit || !neuf) continue;
    const nouveau = !/^Reprendre/.test(petit.textContent);
    if (nouveau && petit.textContent !== 'Commencer') petit.textContent = 'Commencer';
    neuf.classList.toggle('kw-cache', nouveau);
  }
}
for (const m of ['trankil', 'probleme']) {
  const petit = document.getElementById('reprise-' + m); if (petit) new MutationObserver(ajusterReprises).observe(petit, { childList: true, characterData: true, subtree: true });
}
ajusterReprises();

// Rend l'API de test disponible (jamais utilisée par le jeu)
window.FermeFinition = { faits: FAITS, album: () => album.vus.slice(), montrer: id => { const f = FAITS.find(x => x.id === id) || FAITS[0]; montrerFait(f); }, ouvrirAlbum };
