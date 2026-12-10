// =====================================================================
// Kwélafé Production - Letchis précieux : le module commun des jeux
// Onglet en haut (letchis + série de jours), éclats aspirés vers l'onglet,
// envoi de la partie au serveur et écran des gains.
//
//   import { brancherLetchis } from '../commun/letchis-jeu.js';
//   const lt = brancherLetchis({ jeu: 'koup-kann-v2', THREE, camera, taille: () => ({ W, H }),
//                                boiteFin: document.querySelector('#fin .voile'), avant: document.querySelector('#fin .modes') });
//   ... briserLetchi(THREE, scene, p, { ...lt.retourVersCompteur(p.z) })
//   ... à la fin : lt.envoyerPartie({ score, coupes, precieux, multi })
// Les letchis se gagnent en jouant ; ils ne s'achètent pas.
// =====================================================================

import { installerObjectifs } from './objectifs-ui.js';

const IMG = '/visuels/letchi-precieux.webp';
const ATTENTE = 'kw_letchis_attente';

const CSS = `
#ltPastille{position:fixed;z-index:20;top:max(22px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);height:44px;padding:0 16px 0 6px;border-radius:999px;display:none;align-items:center;gap:7px;background:linear-gradient(180deg,rgba(70,8,28,.85),rgba(26,4,12,.85));border:1.5px solid rgba(255,140,180,.55);box-shadow:0 0 18px rgba(255,60,120,.35),inset 0 1px 0 rgba(255,255,255,.22);color:#fff;font:800 19px/1 "Baloo 2",system-ui,sans-serif;pointer-events:none;white-space:nowrap}
#ltPastille.on{display:flex}
#ltPastille img{width:36px;height:36px;filter:drop-shadow(0 0 6px rgba(255,90,140,.8));animation:ltBrille 2.6s ease-in-out infinite}
#ltPastille .serie{font-size:15px;opacity:.95;padding-left:9px;margin-left:2px;border-left:1px solid rgba(255,255,255,.25)}
#ltPastille.gagne img{animation:ltSaute .5s ease-out 3}
#ltPastille.aspire{box-shadow:0 0 30px rgba(255,90,150,.95),inset 0 1px 0 rgba(255,255,255,.3);border-color:#ffc0d6}
#ltPastille.tic b{animation:ltTic .22s ease-out}
#ltPastille{transition:scale .25s ease-out,box-shadow .2s}
#ltPastille.absorbe{scale:1.16;box-shadow:0 0 34px rgba(255,90,150,1),0 0 70px rgba(255,60,130,.55),inset 0 1px 0 rgba(255,255,255,.35);border-color:#ffd0e0}
#ltPastille.absorbe img{animation:ltVibre .12s linear infinite}
#ltPastille.final{animation:ltFinal .6s cubic-bezier(.2,1.6,.4,1)}
@keyframes ltVibre{50%{transform:scale(1.12) rotate(6deg);filter:drop-shadow(0 0 14px #fff) brightness(1.4)}}
@keyframes ltFinal{0%{scale:1.16}35%{scale:1.45;filter:brightness(1.6)}100%{scale:1}}
@media (max-width:420px){#ltPastille{height:40px;padding:0 11px 0 4px;gap:4px;font-size:16px}#ltPastille img{width:30px;height:30px}#ltPastille .serie{font-size:13px;padding-left:6px}}
@keyframes ltTic{50%{transform:scale(1.35);color:#ffd0e0}}
@keyframes ltBrille{50%{filter:drop-shadow(0 0 12px rgba(255,140,190,1)) brightness(1.18)}}
@keyframes ltSaute{40%{transform:scale(1.35) rotate(-10deg)}}
#ltGains{display:none;pointer-events:auto;margin:12px auto 0;width:min(90vw,410px);padding:10px 16px 12px;border-radius:18px;background:rgba(32,6,16,.8);border:1.5px solid rgba(255,140,180,.45);box-shadow:0 0 24px rgba(255,60,120,.25);text-align:left;font:700 15px/1.3 "Baloo 2",system-ui,sans-serif;color:#fff}
#ltGains.on{display:block}
#ltGains .g-total{display:flex;justify-content:center;font-size:32px;font-weight:800;color:#ffd0e0;text-shadow:0 0 16px rgba(255,80,140,.8)}
#ltGains .lt{display:inline-flex;align-items:center;gap:6px}#ltGains .lt img{width:44px;height:44px;filter:drop-shadow(0 0 8px rgba(255,90,140,.9))}
#ltGains .g-ligne{display:flex;justify-content:space-between;gap:12px;opacity:0;animation:ltEntre .4s ease-out forwards}
#ltGains .g-ligne b{color:#ff9cc0}
#ltGains .g-info,#ltGains .g-charge{margin-top:6px;font-size:13.5px;color:#ffe2ec;opacity:.9;text-align:center}
#ltGains .g-missions{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.15);display:grid;gap:5px;font-size:13.5px}
#ltGains .g-m span{display:block;opacity:.92}#ltGains .g-m.fait span{color:#9cf0a8}
#ltGains .g-m i{display:block;height:6px;margin-top:2px;border-radius:6px;background:linear-gradient(90deg,#ff5a8e calc(var(--p)*100%),rgba(255,255,255,.16) 0)}
#ltGains .g-m.fait i{background:#5fd46e}
#ltGains .g-album{display:block;margin-top:8px;text-align:center;color:#ffd0e0;font-size:14px}
@keyframes ltEntre{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
`;

function compterVers(el, de, a, duree) {
  if (!el) return; const t0 = performance.now();
  const pas = () => { const k = Math.min(1, (performance.now() - t0) / duree); el.textContent = Math.round(de + (a - de) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(pas); };
  requestAnimationFrame(pas);
}

export function brancherLetchis({ jeu, THREE, camera, taille, boiteFin, avant, etoiles, tic, son, mode }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const p = document.createElement('div'); p.id = 'ltPastille'; p.setAttribute('aria-label', 'Tes letchis précieux'); document.body.appendChild(p);
  const box = document.createElement('div'); box.id = 'ltGains'; box.setAttribute('aria-live', 'polite');
  if (boiteFin) boiteFin.insertBefore(box, avant && avant.parentNode === boiteFin ? avant : null);
  let etat = null, soldeVu = 0;
  const ob = installerObjectifs(); ob.maj(null, mode || 'probleme');

  function afficher(solde) {
    if (!etat) return;
    soldeVu = solde;
    p.innerHTML = `<img src="${IMG}" alt=""><b>${solde}</b>` + (etat.serie > 0 ? `<span class="serie">🌋 ${etat.serie} j</span>` : '');
    p.setAttribute('aria-label', `${solde} letchis précieux, série de ${etat.serie} jours`);
    p.classList.add('on');
  }
  const poster = async corps => {
    const r = await fetch('/api/letchis', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
    if (r.status === 401) return { actif: false };
    // 400 : le serveur ne connaît pas ce jeu ou refuse la partie ; la renvoyer ne servirait à rien, on ne la garde pas en attente
    if (r.status === 400) return { actif: false };
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };
  const mettreEnAttente = c => { try { const a = JSON.parse(localStorage.getItem(ATTENTE) || '[]'); a.push(c); localStorage.setItem(ATTENTE, JSON.stringify(a.slice(-5))); } catch (e) {} };

  const pret = (async () => {
    // une partie jouée sans réseau est comptée dès que la connexion revient
    try {
      const attente = JSON.parse(localStorage.getItem(ATTENTE) || '[]');
      if (attente.length) { localStorage.removeItem(ATTENTE); for (const c of attente.slice(-5)) { try { await poster(c); } catch (e) { mettreEnAttente(c); } } }
    } catch (e) {}
    try {
      const r = await fetch('/api/letchis?jeu=' + encodeURIComponent(jeu), { credentials: 'same-origin' });
      if (r.status === 401) { etat = { solde: 0, serie: 0, horsCompte: true }; afficher(0); return; }
      if (!r.ok) return; const j = await r.json(); if (!j.actif) return;
      etat = j; afficher(j.solde); if (j.objectifs) ob.maj(j.objectifs); if (j.pousse) ob.majPousse(j.pousse);
    } catch (e) {}
  })();

  /** Point de la scène 3D sous l'onglet, à la profondeur z. */
  function versMonde(x, y, z) {
    const { W, H } = taille();
    const v = new THREE.Vector3(x / W * 2 - 1, -(y / H) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
    return camera.position.clone().addScaledVector(v, (z - camera.position.z) / v.z);
  }

  /** Options à donner à briserLetchi : les éclats filent vers l'onglet et le compteur monte de 3. */
  function retourVersCompteur(z) {
    if (!p.classList.contains('on')) return {};
    const depart = soldeVu; let donnes = 0, dernierTic = 0;
    return {
      cible: () => { const r = (p.querySelector('img') || p).getBoundingClientRect(); return versMonde(r.left + r.width / 2, r.top + r.height / 2, z); },
      onAspiration: () => { if (son) son('aspire'); p.classList.add('absorbe'); },
      onArrivee: (n, total) => {
        p.classList.add('aspire'); clearTimeout(p._aspire); p._aspire = setTimeout(() => p.classList.remove('aspire'), 350);
        const t = performance.now(); if (tic && t - dernierTic > 38) { dernierTic = t; tic(n, total); }
        const dus = Math.floor(3 * n / total);
        if (dus > donnes) { donnes = dus; soldeVu = depart + dus; const b = p.querySelector('b'); if (b) b.textContent = soldeVu; p.classList.remove('tic'); void p.offsetWidth; p.classList.add('tic'); }
        if (n === total) {
          p.classList.remove('absorbe', 'final'); void p.offsetWidth; p.classList.add('final'); setTimeout(() => p.classList.remove('final'), 650);
          if (son) son('absorbe');
          if (etoiles) { const r = p.getBoundingClientRect(); etoiles(r.left + 22, r.top + r.height / 2); }
        }
      },
    };
  }

  async function envoyerPartie(stats) {
    if (!etat || etat.horsCompte) return;
    const avantSolde = soldeVu;
    // identifiant propre à cette partie : si elle est renvoyée (réseau coupé après coup), le serveur ne la paie qu'une fois
    const idPartie = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    const corps = { action: 'partie', jeu, mode: ob.mode(), idPartie, ...stats };
    box.innerHTML = '<div class="g-charge">Les letchis arrivent…</div>'; box.classList.add('on');
    let j;
    try { j = await poster(corps); }
    catch (e) { mettreEnAttente(corps); box.innerHTML = '<div class="g-charge">Pas de réseau pour le moment : les letchis de cette partie seront comptés à ton prochain passage.</div>'; return; }
    if (!j.actif) { box.classList.remove('on'); return; }
    if (j.deja) { etat = j.etat; box.classList.remove('on'); afficher(j.etat.solde); return; }
    etat = j.etat;
    const g = j.gains, e = j.etat, lignes = [];
    if (g.partie) lignes.push(['Ta partie', g.partie]);
    if (g.premiere) lignes.push(['Première partie du jour', g.premiere]);
    if (g.eruption) lignes.push([`Éruption du volcan : ${e.serie} jours de suite !`, g.eruption]);
    if (g.serie) lignes.push([`Série : ${e.serie} jour${e.serie > 1 ? 's' : ''} de suite${g.cyclone ? ' (jour cyclone utilisé)' : ''}`, g.serie]);
    for (const m of g.missions) lignes.push(['Mission : ' + m.texte, m.gain]);
    if (g.bonusMissions) lignes.push(['Les 3 missions du jour !', g.bonusMissions]);
    if (j.objectif && (j.objectif.gainEtoiles + j.objectif.gainCommunes)) lignes.push(['Étoiles et tour de l\'île', j.objectif.gainEtoiles + j.objectif.gainCommunes]);
    if (j.saison && j.saison.gain) lignes.push(['Palier de saison', j.saison.gain]);
    if (j.pousse && j.pousse.gain) lignes.push([j.pousse.recolte || 'Récolte de ton absence', j.pousse.gain]);
    if (j.pousse) ob.majPousse(j.pousse);
    let h = ob.htmlFin(j.objectif) + ob.htmlSaison(j.saison) + `<div class="g-total"><span class="lt"><img src="${IMG}" alt="">+<span class="g-nb">0</span></span></div>`;
    h += lignes.map(([t, n], i) => `<div class="g-ligne" style="animation-delay:${0.25 + i * 0.18}s"><span>${t}</span><b>+${n}</b></div>`).join('');
    if (g.jokerGagne) h += '<div class="g-info">Cadeau : un jour cyclone. Si tu manques un jour, ta série est gardée.</div>';
    if (g.plein) h += '<div class="g-info">Tu as gagné tous les letchis de parties pour aujourd\'hui. Les missions restent ouvertes, et demain tout repart.</div>';
    h += '<div class="g-missions">' + e.missions.map(m => `<div class="g-m${m.fait ? ' fait' : ''}"><span>${m.fait ? '✓ ' : ''}${m.texte} · ${m.valeur}/${m.cible}</span><i style="--p:${(m.valeur / m.cible).toFixed(3)}"></i></div>`).join('') + '</div>';
    h += '<a class="g-album" href="/jeux/album" target="_top">Ouvrir mon album péi ›</a>';
    box.innerHTML = h;
    compterVers(box.querySelector('.g-nb'), 0, g.total, 1100);
    afficher(avantSolde);
    soldeVu = e.solde;
    if (g.total > 0) setTimeout(() => {
      p.classList.remove('gagne'); void p.offsetWidth; p.classList.add('gagne');
      compterVers(p.querySelector('b'), avantSolde, e.solde, 1400);
      if (etoiles) { const r = p.getBoundingClientRect(); etoiles(r.left + r.width / 2, r.top + r.height / 2); }
    }, 1300);
  }

  /** Jeux 2D : un letchi précieux vient d'être libéré. L'onglet vibre et monte de n (provisoire, le serveur a le dernier mot). */
  function gagnerVisuel(n = 3) {
    if (!p.classList.contains('on')) return null;
    soldeVu += n; const b = p.querySelector('b'); if (b) b.textContent = soldeVu;
    p.classList.remove('tic'); void p.offsetWidth; p.classList.add('tic', 'aspire'); clearTimeout(p._aspire); p._aspire = setTimeout(() => p.classList.remove('aspire'), 450);
    const r = (p.querySelector('img') || p).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  /** Centre de l'onglet à l'écran (pour envoyer des éclats vers lui). */
  const positionOnglet = () => { if (!p.classList.contains('on')) return null; const r = (p.querySelector('img') || p).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

  return { pret, boite: box, retourVersCompteur, gagnerVisuel, positionOnglet, envoyerPartie, cacherGains: () => box.classList.remove('on'), actif: () => !!etat && !etat.horsCompte,
    /** Le joueur a choisi « trankil » ou « probleme » : la pastille montre l'objectif de cette piste. */
    mode: m => ob.maj(null, m), objectifs: ob };
}
