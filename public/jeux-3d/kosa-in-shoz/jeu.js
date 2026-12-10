// =====================================================================
// KOSA IN SHOZ ? - devinettes rapides façon « Brain Puzzle »
// « Kosa in shoz ? » est la formule qui lance les devinettes créoles.
// Lis la devinette et touche le bon objet de La Réunion avant la fin du temps.
// Les devinettes sont écrites en français par Kwélafé (ce ne sont pas des
// sirandanes traditionnelles).
// Les effets, sons, séries et récompenses sont gérés par le moteur KwFX.
// Deux modes : « Mi vé zoué trankil » (temps large, effets doux) et
// « Mi rode problèm » (temps court qui diminue, les socles changent de place).
// =====================================================================
import { THREE, creerMonde, anime, ease, son, ui, stock, melanger, attendre, protegerZones } from '../commun/kwelafe.js';
import * as D from '../commun/decor.js';
import { creerLetchiPrecieux, environnementBijoutier, briserLetchi, cadencePrecieux } from '../commun/letchi-precieux.js';
import { brancherLetchis } from '../commun/letchis-jeu.js';

const OBJETS = {
  letchi: { nom: 'Le letchi', faire: () => D.grappeLetchis(8), echelle: 1.1,
    devinette: 'Ma coque rouge est toute rugueuse, ma chair blanche est sucrée, et on me mange surtout pour Noël et le jour de l’an.',
    info: 'Le letchi est le fruit des fêtes de fin d’année à La Réunion.' },
  payanke: { nom: 'Le paille-en-queue', faire: () => D.payanke(), echelle: 1.1, y: 1.0,
    devinette: 'Je suis tout blanc, j’ai deux longues plumes au bout de la queue et je niche dans les falaises. Je suis l’oiseau emblème de l’île.',
    info: 'En créole, on l’appelle « payanké ».' },
  piton: { nom: 'Le Piton de la Fournaise', faire: () => D.piton(0.82, 0.85, true), echelle: 1,
    devinette: 'De temps en temps, je crache de la lave dans le sud-est de l’île, et l’on vient de loin pour me voir gronder.',
    info: 'C’est l’un des volcans les plus actifs du monde.' },
  kaz: { nom: 'La kaz créole', faire: () => D.kaz({ mur: '#f4c95d' }), echelle: 0.24,
    devinette: 'J’ai un toit en tôle, une varangue pour prendre le frais, et des lambrequins qui me font une jolie dentelle.',
    info: 'Les lambrequins sont des frises de bois découpé, en bord de toiture.' },
  canne: { nom: 'La canne à sucre', faire: () => D.canne(), echelle: 0.62,
    devinette: 'Je pousse en grandes tiges dans les champs. Coupée puis broyée à l’usine, je donne du sucre et du rhum.',
    info: 'La coupe de la canne a lieu chaque année de juillet à décembre environ.' },
  tangue: { nom: 'Le tangue', faire: () => D.tangue(), echelle: 1.1,
    devinette: 'Je suis un petit mammifère au museau pointu et au dos piquant. Mes ancêtres sont venus de Madagascar.',
    info: 'Le tangue est un tenrec, originaire de Madagascar.' },
  cocotier: { nom: 'Le cocotier', faire: () => D.cocotier(5, 0.4), echelle: 0.3,
    devinette: 'Mon tronc est long et souvent penché vers la mer, et mes fruits renferment une eau bien fraîche.',
    info: 'On en voit le long des plages de l’ouest et du sud.' },
  kar: { nom: 'Le car jaune', faire: () => D.kar('Saint-Pierre', '#e8402a'), echelle: 0.36,
    devinette: 'Je suis jaune, je roule d’une ville à l’autre tout autour de l’île et je m’arrête dans les gares routières.',
    info: 'Les cars jaunes forment le réseau qui relie les villes de l’île.' },
  flamboyant: { nom: 'Le flamboyant', faire: () => D.flamboyant(0.32), echelle: 1,
    devinette: 'À l’approche de Noël, je me couvre de fleurs rouges, comme un grand parasol en feu.',
    info: 'Sa floraison annonce l’été austral et les fêtes.' },
  vanille: { nom: 'La vanille', faire: () => D.vanille(), echelle: 0.8,
    devinette: 'Je suis une longue gousse brune et parfumée. Pour que je naisse, il faut féconder ma fleur à la main.',
    info: 'En 1841, Edmond Albius, un jeune esclave de 12 ans, a trouvé à La Réunion comment polliniser la fleur de vanille à la main.' },
  ananas: { nom: 'L’ananas Victoria', faire: () => D.ananas(), echelle: 0.85,
    devinette: 'Je suis un petit fruit très sucré, couronné de feuilles. Je porte le nom d’une reine.',
    info: 'L’ananas Victoria est réputé pour son parfum et sa douceur.' },
  piment: { nom: 'Le piment', faire: () => D.piment(), echelle: 0.9,
    devinette: 'Je suis petit, rouge et brillant. Dans le rougail, je mets le feu à la bouche !',
    info: 'On l’écrase souvent avec un peu de sel pour faire un rougail piment.' },
  chouchou: { nom: 'Le chouchou', faire: () => D.chouchou(), echelle: 1.1,
    devinette: 'Je suis vert pâle et tout plissé. Je pousse en liane, et le cirque de Salazie est célèbre pour moi.',
    info: 'On le cuisine en gratin, en salade ou en daube.' },
  tectec: { nom: 'Le tec-tec', faire: () => D.tecTec(), echelle: 1.3, y: 0.45,
    devinette: 'Je suis un petit oiseau rond des hauts, très curieux. J’aime suivre les randonneurs sur les sentiers.',
    info: 'Le tec-tec est endémique : il ne vit qu’à La Réunion.' },
  galet: { nom: 'Le galet', faire: () => D.galet(0.55), echelle: 1, y: 0.3,
    devinette: 'Je suis noir et rond, poli par l’eau. On a même donné mon nom à une rivière de l’île.',
    info: 'La Rivière des Galets se jette dans la mer près du Port.' },
};
const CLES = Object.keys(OBJETS);
const socles = [];

const monde = creerMonde({
  soleil: { elevation: 30, azimut: 230, intensite: 2.0 }, exposition: 0.85,
  ombre: { taille: 8 },
  cadrer(cam, ratio) {
    const portrait = ratio < 1;
    const dist = portrait ? Math.max(10.5, 8 / ratio) : 8.5;
    cam.position.set(0, portrait ? 5.2 : 4.2, dist);
    cam.lookAt(0, portrait ? 2.2 : 1.6, 0);
    disposer(portrait);
  },
});
const { scene } = monde;
// décor : place de village au bord de la mer
const sable = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: 0xb89c6c, roughness: 1 }));
sable.rotation.x = -Math.PI / 2; sable.receiveShadow = true; scene.add(sable);
const mer = D.ocean(600); mer.position.set(0, -0.6, -330); scene.add(mer);
monde.chaque((dt, t) => mer.maj(t));
for (const [x, z] of [[-7, -5], [7, -6], [-10, 0], [10, 1]]) { const c = D.cocotier(7, 0.6); c.position.set(x, 0, z); scene.add(c); }
const k = D.kaz({ mur: '#8fd3e8', toit: '#b8352a', volets: '#ffffff' }); k.position.set(-2, 0, -12); k.rotation.y = 0.2; scene.add(k);

// 4 socles
const matSocle = new THREE.MeshPhysicalMaterial({ color: 0xfff6e6, roughness: 0.4, clearcoat: 0.6 });
for (let i = 0; i < 4; i++) {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.5, 40), matSocle.clone()); s.position.y = 0.25; s.castShadow = s.receiveShadow = true; g.add(s);
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 8, 40), new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.7, roughness: 0.3 }));
  anneau.rotation.x = Math.PI / 2; anneau.position.y = 0.5; g.add(anneau);
  g.userData.socle = i; g.traverse(m => { m.userData.socle = i; });
  scene.add(g); socles.push({ g, objet: null, cle: null });
}
disposer(window.innerWidth / window.innerHeight < 1);
function disposer(portrait) {
  socles.forEach((s, i) => {
    if (portrait) s.g.position.set((i % 2 ? 1 : -1) * 1.45, 0, (i < 2 ? -1.5 : 1.5));
    else s.g.position.set((i - 1.5) * 2.4, 0, 0);
  });
}

// ---------- Modes ----------
const MODES = {
  trankil: { nom: 'Mi vé zoué trankil', temps: 22, mini: 22, vies: 5, mult: 1, bonus: 0, change: 99 },
  probleme: { nom: 'Mi rode problèm', temps: 12, mini: 7, vies: 3, mult: 1.5, bonus: 1.5, change: 3 },
};
let mode = stock.lire('kosa-mode', 'trankil'); if (!MODES[mode]) mode = 'trankil';
const M = () => MODES[mode];

// Une petite fête propre à chaque objet quand on le trouve
const FETE = {
  letchi: ['etoiles', '#e0314b'], payanke: ['plumes'], piton: ['eruption'], kaz: ['poussiereOr'], canne: ['feuilles'],
  tangue: ['poussiere'], cocotier: ['feuilles'], kar: ['fumee'], flamboyant: ['petales'], vanille: ['poussiereOr'],
  ananas: ['jus', '#f2c230'], piment: ['feu'], chouchou: ['feuilles'], tectec: ['plumes'], galet: ['bulles'],
};

// ---------- Effets KwFX ----------
let fx = null;
function E(type, opts) { if (!fx) return null; try { fx.regler({ sons: son.actif() }); return fx.evenement(type, opts); } catch (e) { return null; } }
function J(nom, opts) { if (fx) try { fx.joue(nom, opts); } catch (e) { /* rien */ } }
const ecran = v => monde.versEcran(v);
const posSocle = (i, y = 1.3) => ecran(socles[i].g.position.clone().setY(y));
function demarrerFx() {
  if (!window.KwFX) return;
  if (fx) { try { fx.regler({ mode }); } catch (e) { /* rien */ } return; }
  try {
    fx = KwFX.init({
      theme: 'reunion', public: 'enfant', mode, support: 'web', manga: 1, jeu: 'kosa-in-shoz',
      secousses: false, ambiance: false,
      sons: true, sonsPack: '../commun/kwfx-sons/', sonsEvenements: ['pepite', 'niveau', 'record', 'presque', 'victoire', 'defaite'],
      messages: true, messagesTypes: ['serie', 'record'], echelleMessages: 0.6, hautMessages: '24%',
      cibleScore: ui.valeurs.score, dprMax: Math.min(2, innerWidth < 700 ? 1.5 : 2),
    });
    if (fx && fx.calque) fx.calque.style.zIndex = '5';
  } catch (e) { fx = null; }
}
function pointsPlus(n) {
  score += Math.round(n);
  if (ui.valeurs.score && fx) { try { fx.compteur(ui.valeurs.score, score); return; } catch (e) { /* repli */ } }
  ui.maj('score', score);
}

// ---------- Carte de devinette ----------
const style = document.createElement('style');
style.textContent = `.devinette{position:fixed;z-index:11;left:50%;transform:translateX(-50%);top:calc(max(18px,env(safe-area-inset-top)) + 146px);width:min(560px,calc(100% - 2*var(--marge) - 20px));background:rgba(255,250,236,.96);color:#2b1a0c;border-radius:22px;padding:14px 18px 16px;box-shadow:0 12px 30px rgba(0,0,0,.3);transition:box-shadow .2s}
.devinette b{display:block;font:800 22px var(--titre);color:#c0392b;margin-bottom:2px}.devinette p{margin:0;font:700 16px/1.45 var(--corps)}
.devinette.bon{box-shadow:0 0 0 3px #5fd16a,0 0 34px rgba(95,209,106,.7)}.devinette.mauvais{box-shadow:0 0 0 3px #ff8a80,0 0 30px rgba(255,100,90,.55)}
.devinette.urgent{animation:kzUrgent .5s ease-in-out infinite alternate}
@keyframes kzUrgent{to{transform:translateX(-50%) scale(1.025)}}
.temps{height:8px;border-radius:9px;background:rgba(0,0,0,.1);margin-top:10px;overflow:hidden}.temps div{height:100%;background:linear-gradient(90deg,#2fa84f,#ffc928,#e8402a);background-size:300% 100%;border-radius:9px}
.kz-niveau{position:fixed;z-index:11;left:50%;transform:translateX(-50%);top:calc(max(18px,env(safe-area-inset-top)) + 116px);font:800 13px var(--corps);color:#fff;background:rgba(20,40,60,.7);padding:2px 12px;border-radius:99px;pointer-events:none;white-space:nowrap}
body.urgence::after{content:'';position:fixed;inset:0;pointer-events:none;z-index:9;box-shadow:inset 0 0 130px rgba(232,64,42,.6);animation:kzPouls .5s ease-in-out infinite alternate}
@keyframes kzPouls{from{opacity:.35}to{opacity:1}}`;
document.head.appendChild(style);
const carte = ui.el('div', 'devinette', '<b>Kosa in shoz ?</b><p></p><div class="temps"><div></div></div>');
document.body.appendChild(carte);
const texte = carte.querySelector('p'), barre = carte.querySelector('.temps div');
const etiquette = ui.el('div', 'kz-niveau', ''); document.body.appendChild(etiquette);

// ---------- Partie ----------
let statsPartie = { coupes: 0, multi: 0, precieux: 0 }, apparus = 0;
let pioche = [], bonne, score = 0, vies = 3, serie = 0, restant = 0, temps = 12, actif = false, bonnes = 0, niveau = 1, tictac = 0, change = false;
let meilleur = stock.lire('kosa-meilleur-' + mode, 0);
const portrait = () => innerWidth / innerHeight < 1;
const viesTxt = () => '♥'.repeat(Math.max(vies, 0)) || '0';
const tempsDuNiveau = () => mode === 'probleme' ? Math.max(M().mini, M().temps - (niveau - 1) * 0.6) : M().temps;
function majEtiquette() { etiquette.textContent = `${M().nom} · niveau ${niveau}`; }

function echanger() {
  // mode « problème » : deux socles échangent leur place en cours de réflexion
  const a = Math.floor(Math.random() * 4); let b = Math.floor(Math.random() * 4); if (b === a) b = (a + 1) % 4;
  const pa = socles[a].g.position.clone(), pb = socles[b].g.position.clone();
  anime(0.6, t => { socles[a].g.position.lerpVectors(pa, pb, t); socles[b].g.position.lerpVectors(pb, pa, t); socles[a].g.position.y = socles[b].g.position.y = Math.sin(t * Math.PI) * 0.7; }, ease.lin);
  J('poussiere', { x: posSocle(a, 0.3).x, y: posSocle(a, 0.3).y, intensite: 0.6 });
  ui.bulle('Ils changent de place !', '#ffd76e');
}

function nouvelleQuestion() {
  disposer(portrait());
  if (!pioche.length) pioche = melanger(CLES.slice());
  const cle = pioche.pop();
  const autres = melanger(CLES.filter(c => c !== cle)).slice(0, 3);
  const choix = melanger([cle, ...autres]);
  bonne = choix.indexOf(cle);
  carte.classList.remove('bon', 'mauvais', 'urgent'); document.body.classList.remove('urgence');
  socles.forEach((s, i) => {
    if (s.objet) s.g.remove(s.objet);
    const o = OBJETS[choix[i]];
    const obj = o.faire();
    obj.scale.multiplyScalar(o.echelle * 1.25);
    obj.position.y = 0.52 + (o.y ?? 0);
    obj.traverse(m => { m.userData.socle = i; });
    s.g.add(obj); s.objet = obj; s.cle = choix[i];
    s.g.children[0].material.color.set(0xfff6e6);
    obj.scale.multiplyScalar(0.01);
    const cible = obj.scale.clone().multiplyScalar(100);
    setTimeout(() => {
      anime(0.4, t => obj.scale.copy(cible).multiplyScalar(Math.max(t, 0.01)), ease.rebond);
      J('etincelles', { x: posSocle(i, 0.9).x, y: posSocle(i, 0.9).y, intensite: 0.35 });
    }, i * 80);
  });
  texte.textContent = OBJETS[cle].devinette;
  tenterLetchi();
  temps = restant = tempsDuNiveau(); tictac = Math.ceil(restant); change = false;
  majEtiquette(); actif = true;
}
monde.chaque((dt, t) => {
  socles.forEach((s, i) => { if (s.objet) { s.objet.rotation.y += dt * 0.6; } });
  if (!actif) return;
  restant -= dt;
  barre.style.width = Math.max(0, restant / temps * 100) + '%';
  barre.style.backgroundPosition = `${(1 - restant / temps) * 100}% 0`;
  if (mode === 'probleme' && niveau >= M().change && !change && restant < temps * 0.55) { change = true; echanger(); }
  if (restant <= 3.5) {
    carte.classList.add('urgent'); document.body.classList.add('urgence');
    if (Math.ceil(restant) < tictac) { tictac = Math.ceil(restant); son.clic(); }
  }
  if (restant <= 0) repondre(-1);
});
monde.renderer.domElement.addEventListener('pointerdown', e => {
  if (touchePrecieux(e)) return;
  if (!actif) return;
  const hit = monde.toucher(e, socles.map(s => s.g));
  if (hit && hit.object.userData.socle !== undefined) repondre(hit.object.userData.socle);
});
async function repondre(i) {
  actif = false; carte.classList.remove('urgent'); document.body.classList.remove('urgence');
  const s = socles[bonne], o = OBJETS[s.cle], p = posSocle(bonne);
  if (i === bonne) {
    serie++; bonnes++; statsPartie.coupes++; statsPartie.multi = Math.max(statsPartie.multi, serie);
    const gain = Math.round((100 + restant * 10) * Math.min(serie, 5) * M().mult);
    const justeLa = restant < 2;
    son.succes(); if (serie > 1) son.combo(serie);
    s.g.children[0].material.color.set(0x8be08f); carte.classList.add('bon');
    const d = E(justeLa ? 'presque' : 'bonne', { x: p.x, y: p.y, points: gain });
    if (justeLa) E('bonne', { x: p.x, y: p.y, points: gain });
    pointsPlus(gain);
    const [nomFete, couleur] = FETE[s.cle] || ['etoiles'];
    J(nomFete, { x: p.x, y: p.y, intensite: 1, couleur });
    J('etoiles', { x: p.x, y: p.y, intensite: 0.8 });
    monde.particules.confettis(s.g.position.clone().setY(1.5), 40);
    if (d && d.pepite) { pointsPlus(300); ui.bulle('Pépite ! +300', '#ffe066'); J('pepite', { x: p.x, y: p.y }); }
    anime(0.8, t => { s.objet.position.y = 0.52 + (o.y ?? 0) + Math.sin(t * Math.PI) * 0.8; s.objet.rotation.y += 0.25; });
    ui.bulle(serie > 1 ? `${o.nom} ! x${Math.min(serie, 5)}` : `${o.nom} !`);
    if (justeLa) ui.bulle('De justesse !', '#ffd76e');
    // récompense de temps en mode problème : une bonne série rend du souffle
    if (M().bonus && serie % 3 === 0) { vies = Math.min(vies + 1, M().vies); ui.maj('vies', viesTxt()); ui.bulle('Une vie en plus !', '#8be08f'); }
    if (bonnes % 5 === 0) {
      niveau++; E('niveau', { niveau }); ui.bulle(`Niveau ${niveau} !`, '#ffd76e');
      J('anneau', { x: innerWidth / 2, y: innerHeight * 0.45, intensite: 1 });
    }
  } else {
    serie = 0; vies--; ui.maj('vies', viesTxt());
    son.erreur();
    if (i >= 0) {
      const m = socles[i], pm = posSocle(i);
      m.g.children[0].material.color.set(0xff8a80);
      const x0 = m.g.position.x; anime(0.4, t => { m.g.position.x = x0 + Math.sin(t * 30) * 0.08 * (1 - t); });
      E('erreur', { x: pm.x, y: pm.y });
    } else E('erreur', { x: p.x, y: p.y });
    s.g.children[0].material.color.set(0x8be08f); carte.classList.add('mauvais');
    J('halo', { x: p.x, y: p.y, intensite: 1 }); J('anneau', { x: p.x, y: p.y, intensite: 0.8 });
    ui.bulle(i < 0 ? 'Temps écoulé !' : 'Presque, regarde la bonne réponse !', '#ff8a80');
  }
  texte.innerHTML = `<b style="color:#2fa84f;font:800 18px var(--titre);display:inline">${o.nom}</b> : ${o.info}`;
  ui.maj('serie', serie);
  await attendre(2.6);
  if (vies <= 0) { finPartie(); return; }
  nouvelleQuestion();
}
async function finPartie() {
  const record = score > meilleur;
  if (record) { meilleur = score; stock.ecrire('kosa-meilleur-' + mode, meilleur); }
  E(record ? 'record' : 'defaite', { x: innerWidth / 2, y: innerHeight * 0.4 });
  let bilan = null; try { if (fx) bilan = fx.finPartie(score); } catch (e) { bilan = null; }
  let extra = `Meilleur score (${M().nom}) : ${meilleur}`;
  if (bilan) {
    if (bilan.defi && bilan.defi.nouveau) extra += `<br>Défi du jour réussi : ${bilan.defi.texte}`;
    if (bilan.collection) extra += `<br>Collection d'objets rares péi : ${bilan.collection.obtenus}/${bilan.collection.total}`;
  }
  const carteFin = ui.ecran({
    titre: record ? 'Nouveau record !' : 'Fin de partie', sousTitre: `Score : ${score} · ${bonnes} bonne${bonnes > 1 ? 's' : ''} réponse${bonnes > 1 ? 's' : ''}`,
    etoiles: score >= 4000 ? 3 : score >= 1500 ? 2 : 1, texte: extra,
    boutons: [{ id: 'ok', texte: 'Rejouer' }, { id: 'mode', texte: mode === 'trankil' ? 'Essayer « Mi rode problèm »' : 'Passer à « Mi vé zoué trankil »' }],
  });
  gainsLetchis();
  const choix = await carteFin;
  if (choix === 'mode') changerMode(mode === 'trankil' ? 'probleme' : 'trankil');
  nouvellePartie();
}
function changerMode(m) {
  mode = m; stock.ecrire('kosa-mode', m); meilleur = stock.lire('kosa-meilleur-' + m, 0);
  if (fx) { try { fx.regler({ mode: m }); } catch (e) { /* rien */ } }
  try { lt.mode(m); } catch (e) { /* rien */ }
}
function nouvellePartie() {
  score = 0; vies = M().vies; serie = 0; bonnes = 0; niveau = 1; statsPartie = { coupes: 0, multi: 0, precieux: 0 }; apparus = 0; retirerLetchi();
  ui.maj('score', 0); ui.maj('vies', viesTxt()); ui.maj('serie', 0);
  nouvelleQuestion();
}

ui.init({ titre: 'Kosa in shoz ?' });
ui.stat('score', 'Score', 0);
ui.stat('serie', 'Série', 0);
ui.stat('vies', 'Vies', '♥♥♥');

// ---------- Letchis précieux : un letchi de rubis flotte entre les socles, un toucher le brise ----------
const PETIT = innerWidth < 700;
const actx = new (window.AudioContext || window.webkitAudioContext)();
const tampons = {};
['diamant', 'absorbe', 'aspire', 'tink'].forEach(n => fetch(`sons/${n}.mp3`).then(r => r.arrayBuffer()).then(b => new Promise((ok, ko) => actx.decodeAudioData(b, ok, ko))).then(d => { tampons[n] = d; }).catch(() => {}));
function sfx(nom, vol = 0.8, vitesse = 1) {
  if (!son.actif() || !tampons[nom]) return;
  try { if (actx.state === 'suspended') actx.resume(); const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = tampons[nom]; s.playbackRate.value = vitesse; g.gain.value = vol; s.connect(g).connect(actx.destination); s.start(); } catch (e) { /* rien */ }
}
const envBijoutier = environnementBijoutier(THREE, monde.renderer);
const boiteGains = document.createElement('div'); // le module y range l'écran des gains ; on le déplace dans la carte de fin
const lt = brancherLetchis({
  jeu: 'kosa-in-shoz', THREE, camera: monde.camera, taille: () => ({ W: innerWidth, H: innerHeight }), boiteFin: boiteGains, mode,
  tic: (n, total) => sfx('tink', 0.32, 0.9 + 0.9 * n / (total || 1)),
  son: n => sfx(n === 'absorbe' ? 'absorbe' : 'aspire', n === 'absorbe' ? 1 : 0.85, 1),
  etoiles: (x, y) => J('etoiles', { x, y, intensite: 0.6 }),
});
const boxLt = boiteGains.firstElementChild;
const stylePre = document.createElement('style');
stylePre.textContent = `.k-titre{display:none}#ltObjectif{top:auto!important;bottom:76px;z-index:12}#ltPousse{display:none!important}#ltGains{width:auto!important;max-width:100%;box-sizing:border-box;margin-top:10px}.k-carte .k-boutons{position:sticky;bottom:-24px;margin-top:10px;padding:12px 0 2px;background:linear-gradient(rgba(12,26,62,0),rgba(12,26,62,.97) 35%)}`;
document.head.appendChild(stylePre);
let lp = null; const brisures = [];
function retirerLetchi() { if (lp) { lp.obj.liberer(); lp = null; } }
function tenterLetchi() {
  if (lp || apparus >= 2 || !boxLt || !cadencePrecieux.permis()) return;
  if (apparus === 0 ? bonnes >= 3 : (bonnes >= 8 && Math.random() < 0.3)) {
    apparus++; cadencePrecieux.utilise();
    const obj = creerLetchiPrecieux(THREE, { qualite: PETIT ? 1 : 2, envMap: envBijoutier, tourne: 1.1, tailleEclats: 0.8 });
    obj.objet.scale.setScalar(0.01); scene.add(obj.objet);
    lp = { obj, t: 0 };
    sfx('tink', 0.5, 1.4); ui.bulle('Un letchi précieux !', '#ffb0cc');
  }
}
function touchePrecieux(e) {
  if (!lp || lp.t < 0.3) return false;
  const q = monde.versEcran(lp.obj.objet.position);
  if (Math.hypot(e.clientX - q.x, e.clientY - q.y) > 64) return false;
  const pos = lp.obj.objet.position.clone();
  retirerLetchi();
  brisures.push(briserLetchi(THREE, scene, pos, { envMap: envBijoutier, echelle: 0.6, qualite: PETIT ? 1 : 2, direction: new THREE.Vector3(0, 1, 0), ...lt.retourVersCompteur(pos.z) }));
  statsPartie.precieux++; sfx('diamant', 0.9, 1);
  ui.bulle('Letchi précieux ! +3', '#ffb0cc'); pointsPlus(30);
  return true;
}
monde.chaque(dt => {
  if (lp) {
    lp.t += dt;
    const apparition = lp.t < 0.5 ? ease.rebond(lp.t / 0.5) : 1, depart = lp.t > 11 ? Math.max(0, 1 - (lp.t - 11) / 0.8) : 1;
    lp.obj.objet.scale.setScalar(Math.max(0.01, 0.6 * apparition * depart));
    lp.obj.objet.position.set(Math.sin(lp.t * 1.1) * 0.25, 1.75 + Math.sin(lp.t * 2) * 0.12, 0.2);
    lp.obj.maj(dt);
    if (lp.t > 11.8) retirerLetchi();
  }
  for (let i = brisures.length - 1; i >= 0; i--) if (!brisures[i].maj(dt)) brisures.splice(i, 1);
});
// écran de fin : le module y range les gains de letchis, puis envoie la partie au serveur
function gainsLetchis() {
  retirerLetchi();
  const carte = ui.voile.querySelector('.k-carte');
  if (carte && boxLt) carte.insertBefore(boxLt, carte.querySelector('.k-boutons'));
  lt.envoyerPartie({ score, coupes: statsPartie.coupes, precieux: statsPartie.precieux, multi: statsPartie.multi });
}
protegerZones();
son.ambiance('mer');
ui.chargementFini();
ui.ecran({
  titre: 'Kosa in shoz ?', sousTitre: 'Devinettes de La Réunion',
  texte: 'Lis la devinette et touche le bon objet avant la fin du temps. Plus tu réponds vite, plus tu gagnes de points. Enchaîne les bonnes réponses pour multiplier ton score !',
  info: '<b>Mi vé zoué trankil</b> : beaucoup de temps, 5 vies, effets doux.<br><b>Mi rode problèm</b> : temps court qui diminue, les objets changent de place, points × 1,5.<br><br>« Kosa in shoz ? » est la formule qui lance traditionnellement les devinettes créoles. Les devinettes de ce jeu ont été écrites pour Kwélafé.',
  boutons: [{ id: 'trankil', texte: 'Mi vé zoué trankil' }, { id: 'probleme', texte: 'Mi rode problèm' }],
}).then(id => {
  changerMode(id === 'probleme' ? 'probleme' : 'trankil');
  demarrerFx();
  try { actx.resume(); } catch (e) { /* rien */ }
  E('debut', { x: innerWidth / 2, y: innerHeight * 0.4 });
  nouvellePartie();
});
