// Les secours en mission, le bus et le taxi (1er janvier 2027, demande de KWélafé).
// Les véhicules sont ceux de « Véhicules péi » ; leur route est calculée dans circulation.js sur les vraies rues, dans le bon sens.
// Les interventions, les courses et l'ordre des rondes sont imaginés. Les bus suivent les vraies lignes (GTFS) ; leurs horaires ne sont pas suivis.
// Longueurs : la ville en kilomètres, les véhicules et les sons en mètres. ?secours=0 retire les missions.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, angle = d => Math.atan2(Math.sin(d), Math.cos(d));
const ROLES = {
  samu: { nom: 'Le SAMU', alerte: 'Le SAMU part vers un blessé.', attend: [22, 38], hopital: 1, son: 'ambulance' },
  ambulance: { nom: 'L’ambulance', alerte: 'L’ambulance part chercher un malade.', attend: [28, 45], hopital: 1, son: 'ambulance' },
  gendarmerie: { nom: 'La gendarmerie', alerte: 'La gendarmerie part sur un accident.', attend: [25, 50], garde: 1, son: 'police' },
  'police-break': { nom: 'La police', alerte: 'La police est appelée en renfort.', attend: [20, 40], garde: 1, son: 'police' }
};
const SONS = { police: .42, ambulance: .36, pompiers: .5 };
const sonDe = id => /^(police|gendarmerie|montagne)/.test(id) ? 'police' : /^(ambulance|medecin|samu)/.test(id) ? 'ambulance' : 'pompiers';
const VUES = ['Passager', 'Derrière', 'Ciel', 'Cinéma'];

export function creerMobilite({ PARC, ville, cam, E, $, info, petit, tablette, lieux, sol, sonOui, contexte, libre }) {
  const Q = new URLSearchParams(location.search), MISSIONS = Q.get('secours') !== '0';
  let g = 7919; const h = () => (g = (g * 16807) % 2147483647) / 2147483647, entre = (a, b) => a + h() * (b - a);
  let CI = PARC.CI, U = [], attente = 6, pret = false, T = 0, TR = null, panneau = '';
  let hop_ = null; const hopital = () => hop_ || (hop_ = lieux().find(l => /CHU|Bellepierre|[Hh]ôpital/.test(l.n)) || null);
  const dist = (x, z) => Math.hypot(x - E.x, z - E.z);
  const ici = () => ville.dans(E.x, E.z);
  // ---------- l'écran : un bandeau pour la course ou la mission, et les boutons
  const css = document.createElement('style'); css.textContent = `
#mobi{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--b) + 10px);z-index:6;background:rgba(20,32,38,.88);color:#fff;border-radius:16px;padding:10px 14px;display:flex;flex-direction:column;gap:8px;align-items:center;max-width:min(560px,calc(100vw - 24px));text-align:center;font-size:15px}
#mobi[hidden]{display:none}#mobi b{font-size:17px}#mobi .b{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}#mobi button{min-height:46px}
#bTaxi,#bBus{position:fixed;right:var(--d);z-index:5;min-height:48px}#bTaxi{top:calc(var(--h) + 170px)}#bBus{top:calc(var(--h) + 226px);background:#f2b632;color:#17252a;font-weight:750}#bTaxi[hidden],#bBus[hidden]{display:none}
@media(max-width:700px){#bTaxi{right:auto;left:var(--g);top:calc(var(--h) + 150px)}#bBus{right:auto;left:var(--g);top:calc(var(--h) + 206px)}}
@media(max-height:480px){#bTaxi{right:auto;left:var(--g);top:calc(var(--h) + 112px)}#bBus{right:auto;left:var(--g);top:calc(var(--h) + 166px)}#mobi{font-size:13px;padding:6px 10px;gap:4px}#mobi button{min-height:40px}}
@media(max-width:700px) and (orientation:portrait){body:has(#bSirene:not([hidden])) #fiche{top:auto;bottom:calc(var(--b) + 232px)}#mobi{bottom:calc(var(--b) + 208px);max-width:calc(100vw - 24px)}}
.enbus #bas,.enbus #corps,.enbus #agir,.enbus #bVeh,.enbus #manche,.enbus #aide,.enbus #bKaz,.enbus #bCanne{display:none!important}
#taxiListe{max-height:46vh;overflow:auto;list-style:none;padding:0;margin:8px 0}#taxiListe button{width:100%;text-align:left;margin:0 0 6px;min-height:48px}#taxiCherche{width:100%;box-sizing:border-box;min-height:46px;font-size:16px;border-radius:10px;padding:0 12px}`;
  document.head.append(css);
  const el = (tag, id, txt) => { const e = document.createElement(tag); if (id) e.id = id; if (txt) e.textContent = txt; return e; };
  const bTaxi = el('button', 'bTaxi', 'Taxi'), bBus = el('button', 'bBus', 'Bus'), box = el('div', 'mobi'), voile = el('div', 'taxi'), bSir = el('button', 'bSirene', 'Sirène');
  bTaxi.type = bBus.type = bSir.type = 'button'; bTaxi.hidden = bBus.hidden = bSir.hidden = box.hidden = voile.hidden = true; voile.className = 'voile';
  voile.innerHTML = '<div class="carton"><h1 id="taxiT">Appeler un taxi</h1><p id="taxiP">Choisis où aller. Le taxi vient te chercher, puis roule par les vraies rues, en temps réel.</p><input id="taxiCherche" type="search" placeholder="Chercher un lieu" aria-label="Chercher un lieu"><ul id="taxiListe"></ul><button id="taxiFerme" type="button">Reprendre</button></div>';
  document.body.append(bTaxi, bBus, box, voile); $('gestes').append(bSir);
  const montrerPanneau = (titre, texte, boutons) => {
    if (!titre) { box.hidden = true; panneau = ''; return; }
    const cle = titre + '|' + boutons.map(b => b[0]).join('|');
    if (cle !== panneau) { panneau = cle; const b = el('div'); b.className = 'b'; b.append(...boutons.map(([n, f]) => { const x = el('button', null, n); x.type = 'button'; x.onclick = f; return x; })); box.replaceChildren(el('b', null, titre), el('span'), b); box.hidden = false; }
    const s = box.children[1]; if (s.textContent !== texte) s.textContent = texte;
  };
  $('taxiFerme').onclick = () => { voile.hidden = true; };
  const liste = (titre, sous, L, cherche) => {
    $('taxiT').textContent = titre; $('taxiP').textContent = sous; const q = $('taxiCherche'); q.hidden = !cherche; q.value = '';
    const ecrire = () => { const m = q.value.trim().toLowerCase(); $('taxiListe').replaceChildren(...L.filter(l => !m || l[0].toLowerCase().includes(m)).slice(0, 60).map(([n, f]) => { const li = el('li'), b = el('button', null, n); b.type = 'button'; b.onclick = () => { voile.hidden = true; f(); }; li.append(b); return li; })); };
    q.oninput = ecrire; ecrire(); voile.hidden = false;
  };
  addEventListener('keydown', e => { if (e.target && e.target.tagName === 'INPUT') { e.stopImmediatePropagation(); return; } if (e.repeat) return; const k = (e.key || '').toLowerCase(); if (k === 'g') PARC.sirene(); if (TR && TR.monte && (k === 'c' || k === 'v')) { e.stopImmediatePropagation(); vueSuivante(); } }, true);
  bSir.onclick = () => { PARC.sirene(); };

  // ---------- les secours : une ronde, un appel, l'intervention, l'hôpital
  function lancerSecours() {
    const L = ['samu', 'gendarmerie', 'ambulance', 'police-break'].slice(0, petit ? 2 : tablette ? 3 : 4);
    PARC.servir().then(() => { U = L.map((id, i) => ({ id, c: CI.ajouter({ id, special: 'secours' }), etat: 'ronde', t: 6 + i * 14 })); pret = true; }).catch(e => console.warn('secours', e));
  }
  const pointAutour = (a, b) => { const q = h() * 6.283, d = entre(a, b); return [E.x + Math.cos(q) * d, E.z + Math.sin(q) * d]; };
  function viser(c, a, b) { for (let i = 0; i < 6; i++) { const [x, z] = pointAutour(a, b); if (CI.aller(c, x, z)) return true; } return false; }
  const allume = (u, deux, gyro) => { u.c.urg = deux ? 1 : 0; u.c.gyro = gyro ? 1 : 0; };
  function majSecours(dt) {
    for (const u of U) {
      const c = u.c, R = ROLES[u.id];
      if (!c.r || c.perdu || dist(c.x, c.z) > 1.3) { u.att = (u.att || 0) - dt; if (u.att > 0) continue; u.att = 1.5; if (CI.semerPres(c, E.x, E.z, .16, .45)) { u.etat = 'ronde'; u.t = entre(8, 30); c.halte = 0; allume(u, 0, 0); } continue; }
      u.t -= dt;
      if (u.etat === 'ronde') {
        if (!c.plan || c.arrive) viser(c, .2, .7);
        if (u.t <= 0 && !c.k) { if (viser(c, .15, .55)) { u.etat = 'appel'; u.t = 150; allume(u, 1, 1); if (dist(c.x, c.z) < .3) info(R.alerte); } else u.t = 5; }
      } else if (u.etat === 'appel') {
        if (c.arrive) { u.etat = 'place'; u.t = entre(...R.attend); c.halte = 1; allume(u, 0, 1); }
        else if (u.t <= 0) { u.etat = 'ronde'; u.t = 10; allume(u, 0, 0); }
      } else if (u.etat === 'place') {
        if (u.t <= 0) { c.halte = 0; const hop = hopital(); if (R.hopital && hop && CI.aller(c, hop.x, hop.z)) { u.etat = 'hopital'; u.t = 240; allume(u, 1, 1); } else { u.etat = 'ronde'; u.t = entre(30, 70); allume(u, 0, 0); viser(c, .2, .7); } }
      } else if (u.etat === 'hopital') {
        if (c.arrive || u.t <= 0) { u.etat = 'depose'; u.t = 10; c.halte = 1; allume(u, 0, 0); }
      } else if (u.t <= 0) { c.halte = 0; u.etat = 'ronde'; u.t = entre(30, 70); viser(c, .2, .7); }
    }
  }

  // ---------- les deux-tons : les plus proches seulement, avec la place et l'éloignement
  const BUF = {}, voix = new Map(); let fiches = null, sorti = null;
  function son(ac, n) { if (!BUF[n]) { BUF[n] = { b: null }; fetch('sons/vehicules/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { BUF[n].b = b; }).catch(e => console.warn('sirène', e)); } return BUF[n].b; }
  function sirenes(dt) {
    const ac = contexte(); if (!ac || ac.state !== 'running') return;
    if (!fiches) { fiches = 1; fetch('sons/vehicules/sons.json').then(r => r.json()).then(j => { fiches = j; }).catch(() => { }); }
    if (!sorti) { sorti = ac.createGain(); sorti.gain.value = .7; sorti.connect(ac.destination); }
    const ox = PARC.mx(cam.position.x), oz = PARC.mz(cam.position.z), L = [];
    if (sonOui() && !document.hidden && fiches !== 1) {
      for (const u of U) if (u.c.urg && u.c.r && u.c.veh) L.push({ cle: u.c, id: u.id, x: PARC.mx(u.c.x), z: PARC.mz(u.c.z) });
      if (PARC.sireneOn()) { const v = PARC.J.v; L.push({ cle: 'moi', id: v.id, x: v.x, z: v.z }); }
    }
    for (const q of L) q.d = Math.hypot(q.x - ox, q.z - oz); L.sort((a, b) => a.d - b.d); L.length = Math.min(L.length, 2);
    for (const [k, v] of voix) if (!L.some(q => q.cle === k)) { v.g.gain.setTargetAtTime(0, ac.currentTime, .15); const s = v.s; setTimeout(() => { try { s.stop(); } catch (e) { } }, 800); voix.delete(k); }
    for (const q of L) {
      const n = sonDe(q.id); let v = voix.get(q.cle);
      if (!v) { const b = son(ac, n); if (!b) continue; const s = ac.createBufferSource(), gn = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; s.buffer = b; s.loop = true; s.loopStart = fiches.marge; s.loopEnd = fiches.marge + fiches.boucles[n].duree; gn.gain.value = 0; s.connect(gn); if (p) { gn.connect(p); p.connect(sorti); } else gn.connect(sorti); s.start(0, fiches.marge); v = { s, g: gn, p, d: q.d }; voix.set(q.cle, v); }
      const vr = dt > 0 ? clamp((q.d - v.d) / dt, -30, 30) : 0; v.d = q.d;
      v.s.playbackRate.setTargetAtTime(343 / (343 + vr), ac.currentTime, .12); v.g.gain.setTargetAtTime(SONS[n] / (1 + Math.pow(q.d / 32, 1.6)), ac.currentTime, .12);
      if (v.p) { const m = cam.matrixWorld.elements, dx = q.x - ox, dz = q.z - oz; v.p.pan.setTargetAtTime(q.d < 1 ? 0 : clamp((dx * m[0] + dz * m[2]) / q.d, -1, 1) * .7, ac.currentTime, .1); }
    }
  }

  // ---------- monter comme passager : le taxi et le bus
  const vitesse = c => Math.max(0, c.v) * 3600;
  function minutes(km) { const m = km / 22 * 60; return m < 1 ? 'moins d’une minute' : 'environ ' + Math.round(m) + ' min'; }
  const metres = km => km > .95 ? km.toFixed(1).replace('.', ',') + ' km' : Math.max(0, Math.round(km * 100) * 10) + ' m';
  const porte = c => c.veh ? Math.hypot(PARC.kx(c.veh.x) - E.x, PARC.kz(c.veh.z) - E.z) : 9;
  function monter() {
    const c = TR.c; if (!PARC.asseoirPassager(c, transport)) { info('Impossible de monter ici.'); return; }
    TR.monte = true; TR.vue = 1; TR.tVue = 0; TR.plan = 0; TR.fov = cam.fov; TR.near = cam.near; TR.pos = null; document.body.classList.add('enbus');
    if (TR.genre === 'taxi') { TR.etat = 'route'; c.halte = 0; if (!CI.aller(c, TR.dest.x, TR.dest.z)) { info('Le taxi ne trouve pas de route jusque-là.'); descendre(); } } else TR.etat = 'route';
  }
  function descendre() {
    if (!TR) return; const c = TR.c, etaitMonte = TR.monte;
    if (etaitMonte) { cam.fov = TR.fov; cam.near = TR.near; cam.updateProjectionMatrix(); document.body.classList.remove('enbus'); PARC.leverPassager(); }
    c.halte = 0; c.passager = false;
    if (TR.genre === 'taxi') { c.plan = null; const vieux = c; viser(c, .4, .9); setTimeout(() => { if (!TR || TR.c !== vieux) CI.enlever(vieux); }, 25000); }
    TR = null; montrerPanneau(null);
  }
  const vueSuivante = () => { if (!TR) return; TR.vue = (TR.vue + 1) % VUES.length; TR.tVue = 0; TR.plan = 0; TR.pos = null; TR.fixe = null; panneau = ''; };
  const transport = { camera, descendre, quitter: () => { if (!TR) return; if (TR.monte) { cam.fov = TR.fov; cam.near = TR.near; cam.updateProjectionMatrix(); document.body.classList.remove('enbus'); } const c = TR.c; c.passager = false; c.halte = 0; if (TR.genre === 'taxi') CI.enlever(c); TR = null; montrerPanneau(null); } };
  function annuler() { if (!TR) return; if (TR.monte) descendre(); else { if (TR.genre === 'taxi') CI.enlever(TR.c); else { TR.c.halte = 0; } TR = null; montrerPanneau(null); } }

  // le taxi
  function appeler(l) {
    if (TR) annuler();
    const c = CI.ajouter({ id: 'taxi', special: 'taxi' });
    let ok = false; for (let i = 0; i < 5 && !ok; i++) ok = CI.semerPres(c, E.x, E.z, .09 + i * .02, .2 + i * .04) && CI.aller(c, E.x, E.z);
    if (!ok) { CI.enlever(c); info('Aucun taxi ne peut venir ici. Rapproche-toi d’une rue.'); return; }
    TR = { genre: 'taxi', c, dest: l, etat: 'vient', monte: false, t: 0 };
  }
  bTaxi.onclick = () => {
    const L = lieux().filter(l => ville.dans(l.x, l.z) && dist(l.x, l.z) > .12).sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z));
    liste('Appeler un taxi', 'Choisis où aller. Le taxi vient te chercher, puis roule par les vraies rues, en temps réel.', L.map(l => [l.n + ' · ' + metres(dist(l.x, l.z)), () => appeler(l)]), true);
  };

  // le bus : à un arrêt, ou quand un car est arrêté à côté de nous
  function arretProche() { const B = CI.bus; if (!B) return null; let m = .016, o = null; for (const a of B.D.arrets) { if (a.sn === undefined || a.retire || !a.l.length) continue; const d = dist(a.x, a.z); if (d < m) { m = d; o = a; } } return o; }
  const busLa = () => CI.AUT.find(c => c.r && c.ligne && c.tr && c.auArret && porte(c) < .012);
  const ligne = c => { const B = CI.bus, t = B && c.tr && B.T[c.tr.k]; if (!t) return null; const l = B.D.lignes[t.l]; return { num: l[1], vers: (t.vers || l[2] || '').replace(/\s+/g, ' ') }; };
  function attendre(a, n) {
    if (TR) annuler(); const c = CI.appelerBus(a, n); if (!c) { info('Pas de car sur cette ligne ici.'); return; }
    TR = { genre: 'bus', c, etat: 'vient', monte: false, t: 0, arret: a };
  }
  bBus.onclick = () => {
    const la = busLa(); if (la) { TR = { genre: 'bus', c: la, etat: 'vient', monte: false, t: 0 }; monter(); return; }
    const a = arretProche(); if (!a) return; const B = CI.bus, vu = new Set(), L = [];
    B.T.forEach(t => { const i = t.L.indexOf(a.sn); if (!a.l.includes(t.l) || i < 0 || i > t.L.length - 3) return; const l = B.D.lignes[t.l], nom = 'Ligne ' + l[1] + ' vers ' + (t.vers || l[2] || '').replace(/\s+/g, ' '); if (vu.has(nom)) return; vu.add(nom); L.push([nom, () => attendre(a, t.l)]); });
    if (!L.length) { info('Aucune ligne du jeu ne passe à cet arrêt.'); return; }
    liste('Arrêt ' + a.nom, 'Choisis ta ligne : le car arrive dans un instant. Les horaires ne sont pas suivis.', L, false);
  };

  function majTransport(dt) {
    if (!TR) return; const c = TR.c; TR.t += dt;
    // un taxi qui se perd avant d'arriver : un autre prend la course, sans rien demander
    if (TR.genre === 'taxi' && !TR.monte && (!c.r || c.perdu) && (TR.essais = (TR.essais || 0) + 1) < 4) { if (CI.semerPres(c, E.x, E.z, .09, .2)) CI.aller(c, E.x, E.z); return; }
    if (!c.r || c.perdu || c.veh === null) { if (TR.monte) info(TR.genre === 'bus' ? 'Terminus : tout le monde descend.' : 'La course s’arrête ici.'); else info('Le ' + (TR.genre === 'bus' ? 'car' : 'taxi') + ' n’a pas pu venir.'); descendre(); return; }
    if (TR.genre === 'taxi') {
      if (!TR.monte) {
        const la = porte(c);
        if (c.arrive || la < .008 || la < .07 && c.v < .0003 && (TR.arr = (TR.arr || 0) + dt) > 8 || TR.la) { TR.la = 1; c.halte = 1; montrerPanneau('Ton taxi est là', 'Vers ' + TR.dest.n, [['Monter', monter], ['Annuler', annuler]]); if (la > .06) { montrerPanneau('Ton taxi t’attend', 'À ' + metres(la) + ' de toi', [['Monter', monter], ['Annuler', annuler]]); } }
        else montrerPanneau('Ton taxi arrive', 'Encore ' + metres(CI.reste(c)) + ', ' + minutes(CI.reste(c)), [['Annuler', annuler]]);
      } else if (c.arrive) { const n = TR.dest.n; descendre(); info('Te voilà : ' + n + '.'); }
      else montrerPanneau('Taxi vers ' + TR.dest.n, metres(CI.reste(c)) + ', ' + minutes(CI.reste(c)) + ' · ' + Math.round(vitesse(c)) + ' km/h', [['Vue : ' + VUES[TR.vue], vueSuivante], ['Descendre ici', () => { if (TR) TR.stop = true; }]]);
      if (TR && TR.stop) { c.halte = 1; if (c.v < .0006) { descendre(); } }
    } else {
      const l = ligne(c), nom = l ? 'Ligne ' + l.num + ' vers ' + l.vers : 'Le car', pro = c.vaVers && c.vaVers.a ? c.vaVers.a.nom : '';
      if (!c.tr) { info('Terminus : tout le monde descend.'); descendre(); return; }
      if (!TR.monte) {
        if (c.auArret && porte(c) < .03) { c.arretT = Math.min(c.arretT || 0, 2); montrerPanneau(nom, 'Le car est là.', [['Monter', monter], ['Laisser passer', annuler]]); }
        else { montrerPanneau(nom, porte(c) < .5 ? 'Il arrive : ' + metres(porte(c)) : 'En route vers l’arrêt', [['Annuler', annuler]]); if (TR.t > 150 || porte(c) > .8) annuler(); }
      } else {
        montrerPanneau(nom, (c.auArret ? 'Arrêt : ' : 'Prochain arrêt : ') + pro + ' · ' + Math.round(vitesse(c)) + ' km/h', [['Vue : ' + VUES[TR.vue], vueSuivante], [TR.stop ? 'Arrêt demandé' : 'Descendre au prochain arrêt', () => { if (TR) { TR.stop = true; panneau = ''; } }]]);
        if (TR.stop && c.auArret && c.v < .0003) { const a = pro; descendre(); info('Tu descends à l’arrêt ' + a + '.'); }
      }
    }
  }

  // ---------- les quatre regards, à bord
  const PLANS = ['trottoir', 'flanc', 'devant', 'drone', 'roue', 'grue'];
  const mur = (X, Z, y) => ville.toitEn(X, Z) > y - .0002;
  function voit(ax, ay, az, bx, by, bz) { for (let i = 1; i < 8; i++) { const t = i / 8; if (mur(ax + (bx - ax) * t, az + (bz - az) * t, ay + (by - ay) * t)) return false; } return true; }
  function poser(x, y, z, tx, ty, tz, fov, doux, dt, assis) {
    // tout en mètres dans le repère des véhicules, sauf la hauteur y (mètres)
    let X = PARC.kx(x), Y = y * .001, Z = PARC.kz(z); const s = sol(X, Z) + .00045; if (Y < s) Y = s;
    if (doux && TR.pos) { const k = 1 - Math.exp(-dt * doux); X = TR.pos[0] + (X - TR.pos[0]) * k; Y = TR.pos[1] + (Y - TR.pos[1]) * k; Z = TR.pos[2] + (Z - TR.pos[2]) * k; }
    TR.pos = [X, Y, Z]; cam.position.set(X, Y, Z); cam.up.set(0, 1, 0); cam.lookAt(PARC.kx(tx), ty * .001, PARC.kz(tz));
    const near = assis ? .00018 : Y * 1000 - sol(X, Z) * 1000 < 6 ? .0003 : .001; if (Math.abs(cam.fov - fov) > .05 || cam.near !== near) { cam.fov = fov; cam.near = near; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
  }
  function camera(dt) {
    const c = TR && TR.c, v = c && c.veh; if (!v) return;
    const s = Math.sin(v.cap), k = Math.cos(v.cap), W = (cote, haut, avant) => [v.x - k * cote + s * avant, v.y + haut, v.z + s * cote + k * avant], J = PARC.J, long = c.bus ? 12 : 4.4;
    const vue = VUES[TR.vue], voir = (p, q, fov, doux, assis) => poser(p[0], p[1], p[2], q[0], q[1], q[2], fov, doux, dt, assis);
    if (vue === 'Passager') {
      // l'œil est sur le siège : sa place dans le véhicule, tournée avec lui
      const q = PARC.K.habitacle(v.id).places[J.p.place] || [0, .6, 0], ay = angle(v.cap + J.regard), ah = clamp(-J.site - .05, -.9, .7), oeil = [v.x + q[0] * k + q[2] * s, v.y + q[1] + (c.bus ? .74 : .62), v.z - q[0] * s + q[2] * k];
      voir(oeil, [oeil[0] + Math.sin(ay) * Math.cos(ah) * 8, oeil[1] + Math.sin(ah) * 8, oeil[2] + Math.cos(ay) * Math.cos(ah) * 8], 72, 0, true); return;
    }
    if (vue === 'Derrière') { const a = angle(v.cap + J.regard), d = long + 5, p = [v.x - Math.sin(a) * d, v.y + (c.bus ? 5 : 3) + J.site * 5, v.z - Math.cos(a) * d]; let f = 1; while (f > .35 && mur(PARC.kx(v.x + (p[0] - v.x) * f), PARC.kz(v.z + (p[2] - v.z) * f), p[1] * .001)) f -= .12; if (f < 1) { p[0] = v.x + (p[0] - v.x) * f; p[2] = v.z + (p[2] - v.z) * f; p[1] += (1 - f) * 4; } voir(p, W(0, 1.2, 2), 58, 6); return; }
    if (vue === 'Ciel') { const a = angle(v.cap + J.regard); voir([v.x - Math.sin(a) * 24, v.y + 34, v.z - Math.cos(a) * 24], W(0, 0, 6), 50, 3); return; }
    // cinéma : un plan toutes les six secondes et demie ; un plan caché par un mur est remplacé
    TR.tVue -= dt; const nom = PLANS[TR.plan % PLANS.length];
    const place = n => { const t = 6.5 - Math.max(0, TR.tVue); if (n === 'trottoir') { const f = TR.fixe; return [f, W(0, 1, 0), 38]; } if (n === 'flanc') return [W(long * .5 + 3.4, .85, 1.5 - t * .5), W(0, .9, .3), 52]; if (n === 'devant') return [W(1.6, 1.4, long * .5 + 6), W(0, 1.1, 0), 40]; if (n === 'drone') { const a = v.cap + 2.2 + t * .16; return [[v.x + Math.sin(a) * 17, v.y + 11, v.z + Math.cos(a) * 17], W(0, .8, 2), 45]; } if (n === 'roue') return [W(long * .2 + 1.15, .5, -long * .55 - .6), W(.6, .45, 4), 62]; return [W(2.5, 2 + t * 2.4, -long - 4 - t * 1.4), W(0, 1, 6), 50]; };
    const cache = p => p[0] && (() => { const a = p[0], b = p[1]; return mur(PARC.kx(a[0]), PARC.kz(a[2]), a[1] * .001) || !voit(PARC.kx(a[0]), a[1] * .001, PARC.kz(a[2]), PARC.kx(b[0]), (b[1] + .6) * .001, PARC.kz(b[2])); })();
    if (TR.tVue <= 0) {
      let i = 0; do { TR.plan++; TR.tVue = 6.5; TR.pos = null; const n = PLANS[TR.plan % PLANS.length]; if (n === 'trottoir') TR.fixe = W(h() < .5 ? 4.5 : -4.5, 1.6, 24); } while (++i < PLANS.length && cache(place(PLANS[TR.plan % PLANS.length])));
    }
    const n = PLANS[TR.plan % PLANS.length]; if (n === 'trottoir' && !TR.fixe) TR.fixe = W(4.5, 1.6, 24);
    const p = place(n); if (cache(p)) { TR.tVue = 0; } voir(p[0], p[1], p[2]);
  }

  let visible = 0;
  function maj(dt, o) {
    T += dt; if (!o.actif) { sirenes(0); return; }
    if (PARC.CI !== CI) { if (TR) transport.quitter(); CI = PARC.CI; U = []; pret = false; attente = 4; }
    if (MISSIONS && attente > 0 && ici() && (attente -= dt) <= 0) lancerSecours();
    if (pret && ici()) majSecours(dt);
    majTransport(dt); sirenes(dt);
    if ((visible -= dt) < 0) {
      visible = .4; const pied = o.pied && ici() && PARC.J.etat === 'pied' && !TR;
      bTaxi.hidden = !pied; const b = pied && (busLa() ? 'Monter dans le car' : arretProche() ? 'Prendre le bus' : ''); bBus.hidden = !b; if (b) bBus.textContent = b;
      const s = PARC.J.etat === 'volant' && PARC.prioritaire(PARC.J.v); bSir.hidden = !s; if (s) bSir.textContent = PARC.J.v.gyro ? 'Couper la sirène' : 'Sirène';
    }
  }
  return { maj, appeler, attendre, annuler, monter, vueSuivante, get TR() { return TR; }, get unites() { return U; }, arretProche, busLa, voix };
}
