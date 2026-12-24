// Ma fèrm péi · Kwélafé Production · kwelafeproduction.com
// La logique du jeu : parcelles, arrosage, récolte, animaux, atelier, marché (70 niveaux), cyclone, letchi précieux.
import * as THREE from 'three';
import { Monde, POS_PARCELLE, MARE } from './monde.js';
import { CULTURES, ORDRE_CULTURES, PRODUITS, RECETTES, ANIMAUX, EMPLACEMENTS, NB_PARCELLES, PARCELLES_DEPART, prixParcelle,
  NB_NIVEAUX, niveau as niveauDonnees, SAVOIRS, DEPART, TACHES, nomObjet, valeurObjet, COMMUNES } from './donnees.js';

const $ = s => document.querySelector(s);
const CLE = 'kw_ma_ferm_pei_v1';
const EAU_DUREE = 45, ARROSOIR_MAX = 12, HEURE_S = 15;
const ORDRE_OUVERTURE = [7, 12, 6, 8, 11, 13, 9, 10, 5, 14, 2, 1, 3, 0, 4, 17, 16, 15, 18, 19]; // parcelles : du centre vers les bords
const DEPART_PARCELLES = [6, 7, 8, 11, 12, 13];

// ------------------------------------------------------------------ KwFX (effets et sons), jamais bloquant
let RFX = null;
try { if (window.KwFX) RFX = KwFX.init({ theme: 'reunion', public: 'enfant', mode: 'trankil', support: 'web', jeu: 'ma-ferm-pei', manga: 0, conteneur: $('#fx'), sonotheque: 'kwfx-sons/biblio/', sonsEvenements: ['bonne', 'niveau', 'victoire', 'pepite'], messagesTypes: ['victoire'], collection: false, bonusRares: false }); } catch (e) { RFX = null; }
const fx = (n, o) => { try { RFX && RFX.evenement(n, o); } catch (e) { /* rien */ } };
const son = (n, o) => { try { RFX && RFX.joue && RFX.joue(n, o); } catch (e) { /* rien */ } };

// ------------------------------------------------------------------ état et sauvegarde
function neuf() {
  const p = [];
  for (let i = 0; i < NB_PARCELLES; i++) p.push({ ouv: DEPART_PARCELLES.includes(i), c: null, prog: 0, eau: 0, pret: false });
  return {
    v: 1, niveau: 1, termine: false, pieces: DEPART.pieces, letchis: 0, inv: {}, parcelles: p,
    animaux: EMPLACEMENTS.map((e, k) => ({ acq: e.prix === 0 && e.niv <= 1 && k === 0, faim: true, prod: 0, pret: false })),
    atelier: [], arr: ARROSOIR_MAX, t: 0, tachesProg: {}, tachesPalier: {}, vus: [], son: true, qualite: 'auto', aideFaite: {}, oiseau: false,
  };
}
let E = neuf();
try { const s = JSON.parse(localStorage.getItem(CLE) || 'null'); if (s && s.v === 1 && s.parcelles && s.parcelles.length === NB_PARCELLES) E = Object.assign(neuf(), s); } catch (e) { /* départ neuf */ }
const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(E)); } catch (e) { /* rien */ } };

// ------------------------------------------------------------------ monde 3D
const monde = new Monde($('#scene'));
monde.construire();
let perf = null;
function redim() { const w = innerWidth, h = innerHeight; monde.ajuster(w, h); }
redim(); addEventListener('resize', redim); addEventListener('orientationchange', () => setTimeout(redim, 150));
try { if (window.KwFX_PERF && KwFX_PERF.installer) perf = KwFX_PERF.installer({ renderer: monde.R, nom: 'ma-ferm-pei', min: 0.7, max: 1, cibleMs: 24 }); } catch (e) { perf = null; }

// pastilles des bâtiments cliquables
function pickBoite(x, y, z, w, h, d, cible) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); m.layers.set(1); m.userData.cible = cible; monde.scene.add(m); monde.pick.push(m); return m; }
pickBoite(11.5, 1.0, -5.5, 3.2, 2.2, 2.8, { type: 'bat', nom: 'commande' });
pickBoite(10.4, 0.7, -1.0, 2.0, 1.4, 2.2, { type: 'bat', nom: 'boutique' });
pickBoite(-9.6, 1.2, 9.0, 3.0, 2.4, 2.6, { type: 'bat', nom: 'atelier' });
pickBoite(-1, 1.6, -9.2, 4.0, 3.2, 3.2, { type: 'bat', nom: 'kaz' });
const TOLES = [[-1, -9.2], [-13.3, -3.0], [11.5, -5.5], [-9.6, 9.0]].map(([x, z], k) => ({ x, z, k, ok: false, pk: pickBoite(x, 2.0, z, 3.4, 3.2, 3.2, { type: 'tole', k }) }));
TOLES.forEach(t => { t.pk.userData.cible.actif = false; });

// ------------------------------------------------------------------ interface
const objets = id => monde.icone(id, 96).url;
let toastT = 0;
function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
let aideT = 0;
function aide(msg, ms = 6000) { const a = $('#aide'); if (!msg) { a.classList.add('cache'); return; } a.textContent = msg; a.classList.remove('cache'); clearTimeout(aideT); aideT = setTimeout(() => a.classList.add('cache'), ms); }
function flottant(x, y, id, texte) {
  const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${x}px;top:${y}px;z-index:31;pointer-events:none;font:800 22px system-ui;color:#fff;text-shadow:0 2px 4px rgba(0,0,0,.8),0 0 3px #000;display:flex;align-items:center;gap:2px;transform:translate(-50%,-50%);transition:transform .9s ease-out,opacity .9s ease-in`;
  d.innerHTML = (id ? `<img src="${objets(id)}" width="34" height="34" alt="">` : '') + `<span>${texte}</span>`; $('#fx').appendChild(d);
  requestAnimationFrame(() => { d.style.transform = 'translate(-50%,-190%)'; d.style.opacity = '0'; }); setTimeout(() => d.remove(), 1000);
}
const piece = '<i class="pi"></i>';
function maj_hud() {
  $('#nbPieces').textContent = E.pieces; $('#nbLetchis').textContent = E.letchis; $('#niv').textContent = E.niveau;
  const n = niveauDonnees(Math.min(NB_NIVEAUX, E.niveau)); let a = 0, b = 0; n.lignes.forEach(l => { a += Math.min(E.inv[l.id] || 0, l.q); b += l.q; });
  $('#xpFill').style.width = (E.termine ? 100 : b ? a / b * 100 : 0) + '%';
  $('#xpTxt').textContent = E.termine ? 'Les 70 marchés sont faits' : `Marché ${E.niveau} sur ${NB_NIVEAUX}`;
  $('#bCommande').classList.toggle('alerte', !E.termine && a === b && b > 0);
  const lib = E.atelier.some(j => j.pret); $('#bAtelier').classList.toggle('alerte', lib);
  $('#bTaches').classList.toggle('alerte', tachesPretes());
}
function ajout(id, q) { E.inv[id] = (E.inv[id] || 0) + q; }
const aEnAssez = (id, q) => (E.inv[id] || 0) >= q;

// barre d'outils
function barre() {
  const o = $('#outils'); const sel = outil; o.innerHTML = '';
  const mk = (id, icone, bas, cls, badge) => { const b = document.createElement('button'); b.className = 'outil ' + (cls || '') + (sel === id ? ' sel' : ''); b.dataset.id = id; b.setAttribute('aria-label', bas); b.innerHTML = `<img src="${icone}" alt="">${badge != null ? `<span class="b">${badge}</span>` : ''}<span class="n">${bas}</span>`; o.appendChild(b); };
  mk('arrosoir', objets('arrosoir'), 'Arroser', '', E.arr);
  ORDRE_CULTURES.forEach(id => { const c = CULTURES[id], ok = c.niv <= E.niveau; mk(id, objets(id), ok ? (id === 'mais' ? 'Offert' : `${piece} ${c.graine}`) : 'Niv ' + c.niv, ok ? '' : 'ver'); });
}
let outil = null;
function choisirOutil(id) {
  if (id && id !== 'arrosoir' && CULTURES[id].niv > E.niveau) { toast(`${CULTURES[id].nom} : marché ${CULTURES[id].niv}`); return; }
  outil = (outil === id) ? null : id; barre();
  if (outil === 'arrosoir') aide(E.arr > 0 ? 'Glisse le doigt sur les parcelles pour arroser.' : 'Arrosoir vide : touche la mare.');
  else if (outil) aide(`${CULTURES[outil].nom} : glisse sur les parcelles libres.`);
  else aide(null);
}

// ------------------------------------------------------------------ panneaux
let panneauOuvert = null;
function ouvrir(html, nom) { const v = $('#voile'), p = $('#panneau'); p.innerHTML = `<button class="fermer" data-act="fermer" aria-label="Fermer">×</button>` + html; v.classList.remove('cache'); panneauOuvert = nom; p.scrollTop = 0; if (nom === 'menu') try { KwFX_DRAPEAU.placer(); } catch (e) { /* rien */ } }
function fermer() { $('#voile').classList.add('cache'); panneauOuvert = null; }
const ligneObjet = (id, q, have) => `<div class="ligne ${have >= q ? 'ok' : ''}"><img src="${objets(id)}" alt=""><div class="t">${nomObjet(id)}<small>${have >= q ? 'Prêt' : 'Il en manque ' + (q - have)}</small></div><b>${Math.min(have, q)} / ${q}</b></div>`;

function panneauCommande() {
  if (E.termine) { ouvrir(`<h2>Bravo !</h2><div class="sous">Tu as fait les ${NB_NIVEAUX} marchés de l'île.</div><div class="savoir"><b>Savoir péi</b>${SAVOIRS[NB_NIVEAUX - 1]}</div><p style="font-weight:700">Ta ferme reste ouverte : plante, élève et fabrique à ton rythme.</p>`, 'commande'); return; }
  const n = niveauDonnees(E.niveau), tout = n.lignes.every(l => aEnAssez(l.id, l.q));
  ouvrir(`<h2>${n.titre}</h2><div class="sous">Marché ${n.n} sur ${NB_NIVEAUX} · ${n.numChapitre}. ${n.chapitre}</div>` +
    n.lignes.map(l => ligneObjet(l.id, l.q, E.inv[l.id] || 0)).join('') +
    `<div class="ligne"><div class="t">Récompense<small>${n.pieces} pièces et ${n.letchis} letchi${n.letchis > 1 ? 's' : ''}</small></div></div>` +
    `<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button class="btn" data-act="livrer" ${tout ? '' : 'disabled'}>Livrer la commande</button></div>`, 'commande');
}
function livrer() {
  if (E.termine) return; const n = niveauDonnees(E.niveau); if (!n.lignes.every(l => aEnAssez(l.id, l.q))) return;
  n.lignes.forEach(l => { E.inv[l.id] -= l.q; }); E.pieces += n.pieces; E.letchis += n.letchis;
  try { window.KwLetchisSite && KwLetchisSite.partie(3, 'trankil'); } catch (e) { /* rien */ }
  fx('niveau', { x: innerWidth / 2, y: innerHeight / 2 }); son('pepite');
  const fait = E.niveau; if (E.niveau >= NB_NIVEAUX) { E.termine = true; fx('victoire'); } else E.niveau++;
  if (!E.vus.includes(fait)) E.vus.push(fait);
  const nouveaux = ORDRE_CULTURES.filter(id => CULTURES[id].niv === E.niveau).map(id => CULTURES[id].nom);
  const emp = EMPLACEMENTS.filter(e => e.niv === E.niveau && e.prix >= 0).map(e => ANIMAUX[e.type].nom);
  const rec = Object.keys(RECETTES).filter(id => RECETTES[id].niv === E.niveau).map(id => PRODUITS[id].nom);
  const nouv = [...nouveaux.map(x => 'Graines : ' + x), ...emp.map(x => 'Animal : ' + x), ...rec.map(x => 'Atelier : ' + x)];
  verifierOiseau(); barre(); maj_hud(); sauver();
  ouvrir(`<h2>Commande livrée !</h2><div class="sous">+${n.pieces} pièces · +${n.letchis} letchi${n.letchis > 1 ? 's' : ''}</div><div class="savoir"><b>Savoir péi</b>${n.savoir}</div>` +
    (nouv.length ? `<div class="ligne ok"><div class="t">Nouveau<small>${nouv.join(' · ')}</small></div></div>` : '') +
    `<div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="btn" data-act="suite">${E.termine ? 'Terminer' : 'Marché suivant'}</button></div>`, 'savoir');
}

function tachesPretes() { return TACHES.some(t => (E.tachesProg[t.id] || 0) >= cible(t)); }
const cible = t => t.base * (1 + (E.tachesPalier[t.id] || 0)) + (E.tachesPalier[t.id] || 0) * t.base * 0.5 | 0;
function compter(id, n = 1) { E.tachesProg[id] = (E.tachesProg[id] || 0) + n; const t = TACHES.find(x => x.id === id); if (t && E.tachesProg[id] >= cible(t)) toast('Tâche accomplie ! Ouvre « Tâches »'); }
function panneauTaches() {
  ouvrir('<h2>Tâches de la ferme</h2><div class="sous">Elles se répètent, un peu plus grandes à chaque fois.</div>' + TACHES.map(t => {
    const c = cible(t), p = Math.min(c, E.tachesProg[t.id] || 0), pret = p >= c, pal = E.tachesPalier[t.id] || 0;
    return `<div class="ligne ${pret ? 'ok' : ''}"><div class="t">${t.texte.replace('{n}', c)}<small>${p} / ${c} · ${15 * (pal + 1)} pièces${pal % 3 === 2 ? ' + 1 letchi' : ''}</small><div class="barreP"><i style="width:${p / c * 100}%"></i></div></div><button class="btn or" data-act="tache" data-id="${t.id}" ${pret ? '' : 'disabled'}>Prendre</button></div>`;
  }).join(''), 'taches');
}
function prendreTache(id) {
  const t = TACHES.find(x => x.id === id); if (!t) return; const c = cible(t); if ((E.tachesProg[id] || 0) < c) return;
  const pal = E.tachesPalier[id] || 0; E.pieces += 15 * (pal + 1); if (pal % 3 === 2) E.letchis += 1;
  E.tachesProg[id] -= c; E.tachesPalier[id] = pal + 1; fx('bonne', { x: innerWidth / 2, y: innerHeight / 2 }); maj_hud(); sauver(); panneauTaches();
}

function nbPostes() { return 1 + (E.niveau >= 20 ? 1 : 0) + (E.niveau >= 40 ? 1 : 0); }
function panneauAtelier() {
  if (E.niveau < 8) { ouvrir(`<h2>Atelier</h2><div class="sous">L'usine de la ferme ouvre au marché 8.</div><div class="ligne"><div class="t">Là, tu transformeras tes récoltes en farine, rougail, sirop de canne et bien d'autres produits.</div></div>`, 'atelier'); return; }
  const jobs = E.atelier.map((j, k) => {
    const r = RECETTES[j.id];
    return `<div class="ligne ${j.pret ? 'ok' : ''}"><img src="${objets(j.id)}" alt=""><div class="t">${PRODUITS[j.id].nom}<small>${j.pret ? 'Terminé' : 'Encore ' + Math.ceil(j.t) + ' s'}</small>${j.pret ? '' : `<div class="barreP"><i style="width:${(1 - j.t / r.duree) * 100}%"></i></div>`}</div>${j.pret ? `<button class="btn or" data-act="recup" data-k="${k}">Récupérer</button>` : ''}</div>`;
  }).join('');
  const libres = nbPostes() - E.atelier.length;
  const rec = Object.keys(RECETTES).filter(id => RECETTES[id].niv <= E.niveau).map(id => {
    const r = RECETTES[id], ok = Object.entries(r.entree).every(([i, q]) => aEnAssez(i, q)) && libres > 0;
    return `<div class="ligne"><img src="${objets(id)}" alt=""><div class="t">${PRODUITS[id].nom}<small>${Object.entries(r.entree).map(([i, q]) => `${q} ${nomObjet(i).toLowerCase()}`).join(' + ')} · ${r.duree} s · vaut ${PRODUITS[id].prix}</small></div><button class="btn" data-act="fabrique" data-id="${id}" ${ok ? '' : 'disabled'}>Fabriquer</button></div>`;
  }).join('');
  ouvrir(`<h2>Atelier</h2><div class="sous">${E.atelier.length} sur ${nbPostes()} postes occupés</div>${jobs}<h2 style="font-size:17px;margin-top:10px">Recettes</h2>${rec}`, 'atelier');
}
function fabriquer(id) {
  const r = RECETTES[id]; if (!r || E.atelier.length >= nbPostes() || !Object.entries(r.entree).every(([i, q]) => aEnAssez(i, q))) return;
  Object.entries(r.entree).forEach(([i, q]) => { E.inv[i] -= q; }); E.atelier.push({ id, t: r.duree, pret: false }); son('clic'); maj_hud(); panneauAtelier();
}

function panneauSac() {
  const ids = Object.keys(E.inv).filter(i => E.inv[i] > 0);
  ouvrir(`<h2>Sac</h2><div class="sous">Vends ce que tu n'utilises pas : les pièces servent à défricher et à acheter.</div>` + (ids.length ? ids.map(id => `<div class="ligne"><img src="${objets(id)}" alt=""><div class="t">${nomObjet(id)}<small>${E.inv[id]} en stock · ${valeurObjet(id)} pièces pièce</small></div><button class="btn gris" data-act="vendre" data-id="${id}" data-n="1">Vendre 1</button></div>`).join('') : '<div class="ligne"><div class="t">Le sac est vide. Récolte tes premières cultures !</div></div>'), 'sac');
}
function vendre(id, n) { n = Math.min(n, E.inv[id] || 0); if (n <= 0) return; E.inv[id] -= n; E.pieces += n * valeurObjet(id); son('pepite'); maj_hud(); sauver(); panneauSac(); }

function panneauBoutique() {
  const nb = E.parcelles.filter(p => p.ouv).length;
  ouvrir(`<h2>Construire</h2><div class="sous">Touche une friche dans le champ pour la défricher. Prochaine parcelle : ${nb < NB_PARCELLES ? prixParcelle(nb) + ' pièces' : 'toutes ouvertes'}.</div><h2 style="font-size:17px">Animaux</h2>` + EMPLACEMENTS.map((e, k) => {
    const a = E.animaux[k], an = ANIMAUX[e.type], ok = E.niveau >= e.niv;
    return `<div class="ligne ${a.acq ? 'ok' : ''}"><div class="t">${an.nom}<small>${a.acq ? 'Dans l\'enclos' : ok ? 'Mange ' + nomObjet(an.mange).toLowerCase() + ' · donne ' + nomObjet(an.produit).toLowerCase() : 'Marché ' + e.niv}</small></div>${a.acq ? '' : `<button class="btn or" data-act="acheter" data-k="${k}" ${ok && E.pieces >= e.prix ? '' : 'disabled'}>${e.prix} ${piece}</button>`}</div>`;
  }).join('') + `<h2 style="font-size:17px;margin-top:10px">Papang, le paille-en-queue</h2><div class="ligne ${E.oiseau ? 'ok' : ''}"><div class="t">Il arrose pour toi<small>${E.oiseau ? 'Au travail dans ta ferme' : 'Il arrive au marché 10'}</small></div></div>`, 'boutique');
}
function acheter(k) {
  const e = EMPLACEMENTS[k], a = E.animaux[k]; if (a.acq || E.niveau < e.niv || E.pieces < e.prix) return;
  E.pieces -= e.prix; a.acq = true; a.faim = true; monde.ajouterAnimal(k, e.type); son('bonne'); fx('bonne', { x: innerWidth / 2, y: innerHeight / 2 }); maj_hud(); sauver(); panneauBoutique();
}

function panneauMenu() {
  ouvrir(`<div data-kw-menu id="menuJeu"><div id="drap"></div><h2>Menu</h2><div id="menuListe">
    <button class="btn" data-act="aideJeu">Comment jouer</button>
    <button class="btn gris" data-act="son">Son : ${E.son ? 'oui' : 'non'}</button>
    <button class="btn gris" data-act="qualite">Qualité : ${E.qualite === 'auto' ? 'automatique' : E.qualite === 'haute' ? 'haute' : 'légère'}</button>
    <button class="btn gris" data-act="recommencer">Recommencer à zéro</button>
    <a class="btn gris" href="../../index.html" style="text-decoration:none;text-align:center">Retour au Studio</a></div></div>`, 'menu');
  try { KwFX_DRAPEAU.placer(); } catch (e) { /* rien */ }
}
function panneauAide() {
  ouvrir(`<h2>Comment jouer</h2><div class="sous">Cinq gestes pour une ferme péi</div>
  <div class="ligne"><div class="t">1. Planter<small>Choisis une graine en bas, puis glisse le doigt sur les parcelles libres.</small></div></div>
  <div class="ligne"><div class="t">2. Arroser<small>Prends l'arrosoir et glisse sur les cultures. Il se remplit à la mare.</small></div></div>
  <div class="ligne"><div class="t">3. Récolter<small>Quand une bulle apparaît, glisse le doigt sur les cultures mûres.</small></div></div>
  <div class="ligne"><div class="t">4. Les animaux<small>Donne-leur à manger, puis récupère leurs œufs et leur lait.</small></div></div>
  <div class="ligne"><div class="t">5. Le marché<small>Livre la commande pour passer au marché suivant, sur 70.</small></div></div>`, 'aide');
}

// ------------------------------------------------------------------ gestes du jeu
function posEcran(i) { const p = POS_PARCELLE(i); return monde.ecran(p.x, 0.8, p.z); }
function remplirArrosoir() { if (E.arr >= ARROSOIR_MAX) return; E.arr = ARROSOIR_MAX; const m = monde.ecran(MARE.x, 0.3, MARE.z); monde.etincelles(MARE.x, 0.4, MARE.z, '#7acbff', 18); son('plouf'); toast('Arrosoir plein !'); barre(); }
function planter(i, id) {
  const p = E.parcelles[i], c = CULTURES[id]; if (!p.ouv || p.c || !c) return false;
  if (c.niv > E.niveau) return false;
  const prix = id === 'mais' ? 0 : c.graine; if (E.pieces < prix) { toast('Il manque des pièces. Vends des récoltes dans le sac.'); return false; }
  E.pieces -= prix; p.c = id; p.prog = 0; p.eau = 0; p.pret = false; monde.poserCulture(i, id, 0); monde.colorerSol(i, 'sec');
  const q = POS_PARCELLE(i); monde.etincelles(q.x, 0.3, q.z, '#c89050', 8, 1.4); compter('plante'); son('clic'); maj_hud(); return true;
}
function arroser(i) {
  const p = E.parcelles[i]; if (!p.ouv || !p.c || p.pret || p.eau > 0.85) return false;
  if (E.arr <= 0) { toast('Arrosoir vide : touche la mare.'); return false; }
  E.arr--; p.eau = 1; monde.colorerSol(i, 'humide'); const q = POS_PARCELLE(i); monde.etincelles(q.x, 1.1, q.z, '#7acbff', 12, 1.5); compter('arrose'); son('plouf'); barre(); return true;
}
function recolter(i) {
  const p = E.parcelles[i]; if (!p.ouv || !p.c || !p.pret) return false; const c = CULTURES[p.c], q = POS_PARCELLE(i);
  ajout(p.c, c.rend); compter('recolte', c.rend); monde.etincelles(q.x, 0.9, q.z, c.couleur, 16, 2.6);
  const s = posEcran(i); flottant(s.x, s.y, p.c, '+' + c.rend); fx('bonne', { x: s.x, y: s.y, couleur: c.couleur });
  if (c.arbre) { p.prog = Math.max(0, c.duree - c.repousse); p.pret = false; monde.poserCulture(i, p.c, 1); } else { p.c = null; p.prog = 0; p.pret = false; monde.poserCulture(i, null, 0); monde.colorerSol(i, 'sec'); }
  maj_hud(); return true;
}
function ouvrirParcelle(i) {
  const nb = E.parcelles.filter(p => p.ouv).length, prix = prixParcelle(nb);
  ouvrir(`<h2>Défricher cette parcelle ?</h2><div class="sous">Tu pourras y planter tes graines.</div><div class="ligne"><div class="t">Prix<small>${prix} pièces</small></div><button class="btn or" data-act="defricher" data-i="${i}" ${E.pieces >= prix ? '' : 'disabled'}>Défricher</button></div>`, 'parcelle');
}
function defricher(i) {
  const nb = E.parcelles.filter(p => p.ouv).length, prix = prixParcelle(nb); const p = E.parcelles[i]; if (p.ouv || E.pieces < prix) return;
  E.pieces -= prix; p.ouv = true; monde.colorerSol(i, 'sec'); const q = POS_PARCELLE(i); monde.etincelles(q.x, 0.4, q.z, '#ffe08a', 26, 3); fx('bonne', { x: innerWidth / 2, y: innerHeight / 2 }); son('bonne'); maj_hud(); sauver(); fermer();
}

// animaux
function toucherAnimal(k) {
  const a = E.animaux[k], an = ANIMAUX[EMPLACEMENTS[k].type]; if (!a.acq) return; const ob = monde.animal(k);
  if (a.pret) { ajout(an.produit, 1); a.pret = false; a.faim = true; a.prod = 0; const s = monde.ecran(ob.cx, 0.9, ob.cz); flottant(s.x, s.y, an.produit, '+1'); monde.etincelles(ob.cx, 0.9, ob.cz, '#fff4c0', 12); fx('bonne', { x: s.x, y: s.y, couleur: '#fff4c0' }); maj_hud(); return; }
  if (a.faim) { if (aEnAssez(an.mange, 1)) { E.inv[an.mange]--; a.faim = false; a.prod = 0; compter('animaux'); monde.etincelles(ob.cx, 0.8, ob.cz, '#9ae25a', 10); son('clic'); maj_hud(); } else toast(`${an.nom} a faim : il lui faut ${nomObjet(an.mange).toLowerCase()}.`); }
}

// cyclone
let cyclone = null, prochainCyclone = 260 + Math.random() * 80, prochainePluie = 120 + Math.random() * 60, pluieFin = 0;
function lancerCyclone() {
  cyclone = { t: 32, fait: 0 }; TOLES.forEach(t => { t.ok = false; t.pk.userData.cible.actif = true; }); monde.meteo('cyclone'); son('vent');
  $('#alerte').classList.remove('cache'); toast('Alerte cyclone ! Touche les 4 bâtiments pour poser les tôles.', 3500);
}
function toleOk(k) {
  const t = TOLES[k]; if (!cyclone || t.ok) return; t.ok = true; t.pk.userData.cible.actif = false; cyclone.fait++; monde.etincelles(t.x, 2.6, t.z, '#cfd8e0', 22, 3); son('clic');
  if (cyclone.fait >= TOLES.length) finCyclone(true);
}
function finCyclone(ok) {
  const c = cyclone; cyclone = null; $('#alerte').classList.add('cache'); TOLES.forEach(t => { t.pk.userData.cible.actif = false; });
  monde.meteo('pluie'); pluieFin = 14;
  if (ok) { E.pieces += 60; compter('cyclone'); fx('victoire'); toast('Ferme à l\'abri ! +60 pièces', 3000); }
  else { const l = E.parcelles.map((p, i) => ({ p, i })).filter(x => x.p.c && x.p.ouv); for (let k = 0; k < 2 && l.length; k++) { const x = l.splice(Math.floor(Math.random() * l.length), 1)[0]; x.p.c = null; x.p.prog = 0; x.p.pret = false; monde.poserCulture(x.i, null, 0); } toast('Le vent a abîmé deux parcelles. Prépare-toi mieux la prochaine fois.', 3500); }
  prochainCyclone = 280 + Math.random() * 90; maj_hud();
}

// paille-en-queue
let oiseauT = 0;
function verifierOiseau() { if (E.niveau >= 10 && !E.oiseau) { E.oiseau = true; toast('Papang le paille-en-queue arrose pour toi !', 3500); } monde.paille.visible = E.oiseau; if (E.oiseau && monde.paille.position.lengthSq() === 0) monde.paille.position.set(0, 5, 0); }

// ------------------------------------------------------------------ bulles et mise à jour du monde
function bulles() {
  E.parcelles.forEach((p, i) => {
    const q = POS_PARCELLE(i), cle = 'p' + i;
    if (!p.ouv) { monde.bulle(cle, monde.etiquette(String(prixParcelle(E.parcelles.filter(x => x.ouv).length)), '#ffe08a'), q.x, 1.25, q.z, 0.85); return; }
    if (!p.c) { monde.bulle(cle, null); return; }
    if (p.pret) monde.bulle(cle, monde.canvasBulle(p.c), q.x, CULTURES[p.c].arbre ? 2.6 : 1.9, q.z);
    else if (p.eau <= 0) monde.bulle(cle, monde.canvasBulle('eau', 'eau'), q.x, CULTURES[p.c].arbre ? 2.4 : 1.6, q.z);
    else monde.bulle(cle, null);
  });
  E.animaux.forEach((a, k) => {
    const ob = monde.animal(k), cle = 'a' + k; if (!ob) return;
    if (a.pret) monde.bulle(cle, monde.canvasBulle(ANIMAUX[EMPLACEMENTS[k].type].produit), ob.cx, 1.6, ob.cz, 0.85);
    else if (a.faim) monde.bulle(cle, monde.canvasBulle(ANIMAUX[EMPLACEMENTS[k].type].mange, 'nourrir'), ob.cx, 1.6, ob.cz, 0.8);
    else monde.bulle(cle, null);
  });
  TOLES.forEach((t, k) => { const c = tole(); monde.bulle('t' + k, cyclone && !t.ok ? c : null, t.x, 4.6, t.z, 1.2); });
}
let _tole = null;
function tole() { if (_tole) return _tole; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff6e0'; x.strokeStyle = '#d8402a'; x.lineWidth = 8; x.beginPath(); x.arc(64, 60, 50, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#aab4bf'; x.strokeStyle = '#6a7480'; x.lineWidth = 3; x.beginPath(); x.moveTo(30, 82); x.lineTo(46, 36); x.lineTo(98, 36); x.lineTo(82, 82); x.closePath(); x.fill(); x.stroke(); x.beginPath(); for (let k = 0; k < 5; k++) { x.moveTo(44 + k * 10, 38 + 0); x.lineTo(30 + k * 10 + 14, 80); } x.stroke(); c.dataset.k = 'tole'; return (_tole = c); }

let ancienneEtat = '';
function appliquerEtat() {
  E.parcelles.forEach((p, i) => { monde.colorerSol(i, !p.ouv ? 'verrou' : p.eau > 0 ? 'humide' : 'sec'); if (p.c) monde.poserCulture(i, p.c, p.pret ? 2 : (p.prog / CULTURES[p.c].duree >= 0.33 ? 1 : 0)); });
  E.animaux.forEach((a, k) => { if (a.acq && !monde.animal(k)) monde.ajouterAnimal(k, EMPLACEMENTS[k].type); });
  verifierOiseau();
}

let precieux = null, effets = [], lt = null;
async function chargerPrecieux() { try { lt = await import('../commun/letchi-precieux.js'); } catch (e) { lt = null; } }
function lancerPrecieux() {
  if (!lt || precieux) return; if (!lt.cadencePrecieux.demander()) return;
  const env = (() => { try { return lt.environnementBijoutier(THREE, monde.R); } catch (e) { return null; } })();
  const o = lt.creerLetchiPrecieux(THREE, { qualite: 1, envMap: env }); o.objet.scale.setScalar(0.6); monde.scene.add(o.objet);
  precieux = { o, t: 0, dur: 12, env, y0: 0.15 + Math.random() * 0.3, sens: Math.random() < 0.5 ? 1 : -1 }; toast('Un letchi précieux passe ! Touche-le vite.', 3000);
}
function posPrecieux() {
  if (!precieux) return; const k = precieux.t / precieux.dur, x = (-1.15 + k * 2.3) * precieux.sens, y = precieux.y0 + Math.sin(k * Math.PI * 2) * 0.12;
  const v = new THREE.Vector3(x, y, 0.5).unproject(monde.cam), d = v.sub(monde.cam.position).normalize(); precieux.o.objet.position.copy(monde.cam.position).addScaledVector(d, 24);
}
function toucherPrecieux(cx, cy) {
  if (!precieux) return false; const r = $('#scene').getBoundingClientRect(), p = precieux.o.objet.position.clone().project(monde.cam), sx = r.left + (p.x * 0.5 + 0.5) * r.width, sy = r.top + (-p.y * 0.5 + 0.5) * r.height;
  if (Math.hypot(cx - sx, cy - sy) > 60) return false;
  try { const e = lt.briserLetchi(THREE, monde.scene, precieux.o.objet.position.clone(), { qualite: 1, envMap: precieux.env, echelle: 0.6 }); effets.push(e); } catch (er) { /* rien */ }
  E.letchis += 3; try { window.KwLetchisSite && KwLetchisSite.partie(0, 'trankil', { precieux: 1 }); } catch (e) { /* rien */ }
  monde.scene.remove(precieux.o.objet); precieux.o.liberer && precieux.o.liberer(); precieux = null; fx('pepite', { x: sx, y: sy }); flottant(sx, sy, null, '+3 letchis'); maj_hud(); return true;
}

// ------------------------------------------------------------------ boucle de jeu
let jeuActif = false, dernierSave = 0, dernierHud = 0, dernierPanneau = 0;
function tick(dt) {
  E.t += dt; const h = (8 + E.t / HEURE_S) % 24, jour = Math.floor((8 + E.t / HEURE_S) / 24) + 1; monde.heure(h);
  const mois = (10 + Math.floor((jour - 1) / 6)) % 12, ete = mois >= 10 || mois <= 3, meteoNom = monde.meteoNom;
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  $('#meteoHeure').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  $('#meteoJour').textContent = `Jour ${jour} · ${ete ? 'été' : 'hiver'} austral`;
  $('#meteoIc').textContent = meteoNom === 'cyclone' ? '🌀' : meteoNom === 'pluie' ? '🌧️' : (h < 6 || h >= 19.5) ? '🌙' : '☀️';
  const pluie = meteoNom === 'pluie' || meteoNom === 'cyclone';
  E.parcelles.forEach((p, i) => {
    if (!p.ouv || !p.c) return; const c = CULTURES[p.c];
    if (pluie && !p.pret) { if (p.eau < 1) monde.colorerSol(i, 'humide'); p.eau = 1; }
    if (p.pret) return;
    if (p.eau > 0) {
      p.prog += dt; p.eau -= dt / EAU_DUREE; if (p.eau <= 0) { p.eau = 0; monde.colorerSol(i, 'sec'); }
      const k = p.prog / c.duree, st = k >= 1 ? 2 : k >= 0.33 ? 1 : 0;
      if (k >= 1) { p.pret = true; p.prog = c.duree; monde.poserCulture(i, p.c, 2); const q = POS_PARCELLE(i); monde.etincelles(q.x, 1.2, q.z, '#ffe08a', 12, 1.6); son('bonne'); }
      else if (st !== p.st) { p.st = st; monde.poserCulture(i, p.c, st); }
    }
  });
  E.animaux.forEach((a, k) => { if (!a.acq || a.faim || a.pret) return; const an = ANIMAUX[EMPLACEMENTS[k].type]; a.prod += dt; if (a.prod >= an.duree) { a.pret = true; son('oiseau'); } });
  E.atelier.forEach(j => { if (!j.pret) { j.t -= dt; if (j.t <= 0) { j.pret = true; j.t = 0; son('bonne'); } } });
  // météo
  if (!cyclone) {
    if (pluieFin > 0) { pluieFin -= dt; if (pluieFin <= 0) monde.meteo('beau'); }
    else { prochainePluie -= dt; if (prochainePluie <= 0 && E.niveau >= 2) { monde.meteo('pluie'); pluieFin = 18 + Math.random() * 10; prochainePluie = 150 + Math.random() * 90; toast('Il pleut : la pluie arrose toute la ferme.'); } }
    if (E.niveau >= 5) { prochainCyclone -= dt; if (prochainCyclone <= 0 && pluieFin <= 0) lancerCyclone(); }
  } else { cyclone.t -= dt; $('#alerte').textContent = `Cyclone : ${cyclone.fait} sur ${TOLES.length} tôles · ${Math.max(0, Math.ceil(cyclone.t))} s`; if (cyclone.t <= 0) finCyclone(false); }
  // assistant
  if (E.oiseau) { oiseauT -= dt; const u = monde.paille.userData; if (oiseauT <= 0 && !u.cible) { const l = E.parcelles.map((p, i) => ({ p, i })).filter(x => x.p.ouv && x.p.c && !x.p.pret && x.p.eau <= 0.1); if (l.length) { const x = l[Math.floor(Math.random() * l.length)], q = POS_PARCELLE(x.i); u.cible = { x: q.x, z: q.z }; u.attente = 0.5; u.fini = () => { const p = E.parcelles[x.i]; if (p.c && !p.pret) { p.eau = 1; monde.colorerSol(x.i, 'humide'); monde.etincelles(q.x, 1.2, q.z, '#7acbff', 12, 1.5); son('plouf'); } }; } oiseauT = E.niveau >= 25 ? 3.5 : 6.5; } }
  // letchi précieux
  if (precieux) { precieux.t += dt; precieux.o.maj && precieux.o.maj(dt); posPrecieux(); if (precieux.t >= precieux.dur) { monde.scene.remove(precieux.o.objet); precieux.o.liberer && precieux.o.liberer(); precieux = null; } }
  else if (jeuActif && lt && E.niveau >= 2 && lt.cadencePrecieux.permis()) lancerPrecieux();
  effets = effets.filter(e => { let v = false; try { v = e.maj(dt); } catch (er) { v = false; } return v; });
}

let derniere = performance.now();
function boucle(t) {
  requestAnimationFrame(boucle); const dt = Math.min(0.05, (t - derniere) / 1000); derniere = t;
  if (perf) { try { perf.image(t); } catch (e) { /* rien */ } }
  if (jeuActif) tick(dt); monde.maj(dt); if (!jeuActif) { monde.az += dt * 0.02; }
  bulles(); monde.rendre();
  dernierHud += dt; if (dernierHud > 0.4) { dernierHud = 0; maj_hud(); }
  dernierPanneau += dt; if (dernierPanneau > 1 && panneauOuvert === 'atelier') { dernierPanneau = 0; const s = $('#panneau').scrollTop; panneauAtelier(); $('#panneau').scrollTop = s; }
  dernierSave += dt; if (dernierSave > 6) { dernierSave = 0; sauver(); }
}

// ------------------------------------------------------------------ entrées : doigt et souris
const cv = $('#scene'), ptrs = new Map(); let geste = null, dragBarre = null;
const dist2 = () => { const a = [...ptrs.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
function agirSur(c, mode) {
  if (!c) return;
  if (c.type === 'mare') { if (outil === 'arrosoir' || mode === 'tap') remplirArrosoir(); return; }
  if (c.type !== 'parcelle') return;
  const i = c.i;
  if (mode === 'arroser') { if (arroser(i)) monde.survol(POS_PARCELLE(i), 0x7acbff); }
  else if (mode === 'planter') planter(i, outil);
  else if (mode === 'recolter') recolter(i);
}
cv.addEventListener('pointerdown', e => {
  if (!jeuActif || panneauOuvert) return; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* rien */ }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { geste = { type: 'pince', d0: dist2(), z0: monde.zoom }; return; }
  if (toucherPrecieux(e.clientX, e.clientY)) { geste = { type: 'fini' }; return; }
  const c = monde.choisir(e.clientX, e.clientY); geste = { type: 'pan', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, c, bouge: false, vus: new Set() };
  if (c && c.type === 'parcelle') {
    const p = E.parcelles[c.i];
    if (outil === 'arrosoir') { geste.type = 'arroser'; geste.vus.add(c.i); agirSur(c, 'arroser'); }
    else if (outil && p.ouv) { geste.type = 'planter'; geste.vus.add(c.i); agirSur(c, 'planter'); }
    else if (!outil && p.ouv && p.pret) { geste.type = 'recolter'; geste.vus.add(c.i); agirSur(c, 'recolter'); }
  } else if (c && c.type === 'mare' && outil === 'arrosoir') { geste.type = 'arroser'; remplirArrosoir(); }
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (geste && geste.type === 'pince' && ptrs.size === 2) { monde.zoom = Math.max(0.55, Math.min(1.35, geste.z0 * geste.d0 / dist2())); return; }
  if (!geste) return;
  if (geste.type === 'arroser' || geste.type === 'planter' || geste.type === 'recolter') {
    const c = monde.choisir(e.clientX, e.clientY);
    if (c && c.type === 'parcelle') { if (!geste.vus.has(c.i)) { geste.vus.add(c.i); agirSur(c, geste.type); } } else if (c && c.type === 'mare' && geste.type === 'arroser') remplirArrosoir();
    return;
  }
  if (geste.type === 'pan') {
    const dx = e.clientX - geste.x, dy = e.clientY - geste.y; if (Math.hypot(e.clientX - geste.x0, e.clientY - geste.y0) > 8) geste.bouge = true;
    if (geste.bouge) monde.deplacer(dx, dy); geste.x = e.clientX; geste.y = e.clientY;
  }
});
function finDoigt(e) {
  ptrs.delete(e.pointerId); if (!geste) return;
  if (geste.type === 'pan' && !geste.bouge) toucher(geste.c);
  if (ptrs.size === 0) { geste = null; monde.survol(null); }
}
cv.addEventListener('pointerup', finDoigt); cv.addEventListener('pointercancel', finDoigt);
cv.addEventListener('wheel', e => { e.preventDefault(); monde.zoomer(e.deltaY > 0 ? 1.08 : 0.92); }, { passive: false });
function toucher(c) {
  if (!c) return;
  if (c.type === 'parcelle') { const p = E.parcelles[c.i]; if (!p.ouv) { ouvrirParcelle(c.i); return; } if (p.c && !p.pret && p.eau <= 0.85) { if (arroser(c.i)) return; } if (!p.c) aide('Choisis une graine en bas, puis glisse sur la parcelle.'); }
  else if (c.type === 'mare') remplirArrosoir();
  else if (c.type === 'animal') toucherAnimal(c.slot);
  else if (c.type === 'tole') { if (c.actif) toleOk(c.k); }
  else if (c.type === 'bat') { if (c.nom === 'commande') panneauCommande(); else if (c.nom === 'atelier') panneauAtelier(); else if (c.nom === 'boutique') panneauSac(); else if (c.nom === 'kaz') panneauTaches(); }
}

// barre d'outils : toucher = choisir, glisser = déposer sur le champ
const fant = $('#fantome');
$('#outils').addEventListener('pointerdown', e => {
  const b = e.target.closest('.outil'); if (!b || !jeuActif) return; const id = b.dataset.id;
  dragBarre = { id, b, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, mode: 'attente', sl: $('#outils').scrollLeft, pid: e.pointerId };
  try { b.setPointerCapture(e.pointerId); } catch (er) { /* rien */ }
});
addEventListener('pointermove', e => {
  const d = dragBarre; if (!d || e.pointerId !== d.pid) return; const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
  if (d.mode === 'attente') {
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.4) d.mode = 'defile';
    else if (Math.hypot(dx, dy) > 12 && (id => id)(d.id)) { d.mode = 'glisse'; if (d.id !== 'arrosoir' && CULTURES[d.id].niv > E.niveau) { d.mode = 'defile'; } else { fant.src = objets(d.id); fant.classList.remove('cache'); } }
  }
  if (d.mode === 'defile') $('#outils').scrollLeft = d.sl - dx;
  if (d.mode === 'glisse') {
    fant.style.left = e.clientX + 'px'; fant.style.top = (e.clientY - 30) + 'px';
    const c = monde.choisir(e.clientX, e.clientY - 30); if (c && c.type === 'parcelle') monde.survol(POS_PARCELLE(c.i), d.id === 'arrosoir' ? 0x7acbff : 0xb8ff80); else if (c && c.type === 'mare' && d.id === 'arrosoir') monde.survol(MARE, 0x7acbff, 2.8); else monde.survol(null);
  }
});
function finBarre(e) {
  const d = dragBarre; if (!d || e.pointerId !== d.pid) return; dragBarre = null; fant.classList.add('cache'); monde.survol(null);
  if (d.mode === 'attente') choisirOutil(d.id);
  else if (d.mode === 'glisse') {
    const c = monde.choisir(e.clientX, e.clientY - 30); if (!c) return;
    if (d.id === 'arrosoir') { if (c.type === 'mare') remplirArrosoir(); else if (c.type === 'parcelle') arroser(c.i); }
    else if (c.type === 'parcelle') { const p = E.parcelles[c.i]; if (!p.ouv) ouvrirParcelle(c.i); else planter(c.i, d.id); }
  }
}
addEventListener('pointerup', finBarre); addEventListener('pointercancel', finBarre);

// ------------------------------------------------------------------ boutons et panneaux
$('#voile').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) { if (e.target.id === 'voile') fermer(); return; }
  const a = b.dataset.act;
  if (a === 'fermer') fermer();
  else if (a === 'livrer') livrer();
  else if (a === 'suite') { fermer(); barre(); }
  else if (a === 'tache') prendreTache(b.dataset.id);
  else if (a === 'fabrique') fabriquer(b.dataset.id);
  else if (a === 'recup') { const j = E.atelier[+b.dataset.k]; if (j && j.pret) { ajout(j.id, 1); compter('fabrique'); E.atelier.splice(+b.dataset.k, 1); son('pepite'); maj_hud(); panneauAtelier(); } }
  else if (a === 'vendre') vendre(b.dataset.id, +b.dataset.n);
  else if (a === 'acheter') acheter(+b.dataset.k);
  else if (a === 'defricher') defricher(+b.dataset.i);
  else if (a === 'aideJeu') panneauAide();
  else if (a === 'son') { E.son = !E.son; try { RFX && RFX.sonActif && RFX.sonActif(E.son); } catch (er) { /* rien */ } panneauMenu(); }
  else if (a === 'qualite') { E.qualite = E.qualite === 'auto' ? 'haute' : E.qualite === 'haute' ? 'legere' : 'auto'; appliquerQualite(); panneauMenu(); }
  else if (a === 'recommencer') { if (confirm('Tout recommencer à zéro ?')) { localStorage.removeItem(CLE); location.reload(); } }
});
$('#bCommande').onclick = panneauCommande; $('#bTaches').onclick = panneauTaches; $('#bAtelier').onclick = panneauAtelier; $('#bBoutique').onclick = panneauBoutique;
$('#sacBtn').onclick = panneauSac; $('#menuBtn').onclick = panneauMenu;
addEventListener('keydown', e => { if (e.key === 'Escape') fermer(); });
function appliquerQualite() {
  const q = E.qualite; monde.R.shadowMap.enabled = q !== 'legere'; monde.soleil.castShadow = q !== 'legere';
  monde.R.setPixelRatio(q === 'legere' ? 1 : Math.min(devicePixelRatio || 1, q === 'haute' ? 2 : 1.75)); monde.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); redim();
}

// ------------------------------------------------------------------ démarrage
let boot = 0;
function demarrer() {
  if (jeuActif) return; jeuActif = true; document.body.classList.add('en-jeu'); $('#titre').classList.add('cache'); monde.az = Math.PI / 4;
  verifierOiseau(); barre(); maj_hud();
  if (!E.aideFaite.debut) { E.aideFaite.debut = 1; aide('Choisis une graine de maïs en bas, puis glisse sur une parcelle.', 9000); }
}
$('#jouer').onclick = () => { demarrer(); son('clic'); };
if (E.niveau > 1 || E.t > 30) $('#reprise').textContent = `Marché ${E.niveau} sur ${NB_NIVEAUX} · ${E.pieces} pièces`;
appliquerEtat(); appliquerQualite(); barre(); maj_hud(); chargerPrecieux();
monde.chargerCultures().then(ok => { if (ok) { barre(); maj_hud(); } });          // les vraies plantes et leurs récoltes remplacent les dessins dès qu'elles sont là
document.addEventListener('visibilitychange', () => { if (document.hidden) sauver(); });
addEventListener('pagehide', sauver);
requestAnimationFrame(t => { derniere = t; boucle(t); });
// accès pour les tests
window.__ferme = { E, monde, planter, arroser, recolter, tick, livrer, panneauCommande, panneauAtelier, panneauTaches, panneauSac, panneauBoutique, panneauMenu, demarrer, barre, lancerCyclone, fermer, choisirOutil, lancerPrecieux, ouvrir: (n) => 0, get actif() { return jeuActif; } };
