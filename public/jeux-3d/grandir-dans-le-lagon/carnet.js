/* « Le carnet du lagon » : chaque espèce que l'on croise de près entre dans le carnet, avec son image et sa petite fiche. Rien n'arrête la nage : une étiquette passe en haut, puis s'en va.
   Fiches : jeux/lagon-labo/poissons.js. Images : img/carnet.webp (outils/lagon-blender/vignettes_reunion.py), même ordre. */
import { VIES, LIEU, PROIES, VISITES, PAGES, PALIERS, INVITES } from './donnees.js';
const COL = 15, RANGS = 12, borne = (x, a, b) => Math.max(a, Math.min(b, x));
export function creerCarnet(o) {
  const { E, L, POI, lire, ecrire, mpos, projeter, esc, $ } = o, V = L.vie, NP = POI.length, ORD = {}, S = Object.assign({ e: {}, b: {}, but: null, prix: {} }, lire('kw:grandir:carnet', null));
  POI.forEach((f, i) => { ORD[f.id] = i; }); const BETES = ['tortue', 'raie', 'requin']; BETES.forEach((k, i) => { ORD[k] = NP + i; });
  const lots = new Set(), etiq = $('#trouve'), file = []; let tic = 0, repos = 3, cand = null, vue = null, bul = null, page = 'j', haut = 0;
  const garder = () => ecrire('kw:grandir:carnet', S), base = f => f.de || f.id, connu = id => !!S.e[id], n = () => Object.keys(S.e).filter(id => id in ORD).length, img = id => { const i = ORD[id]; return '<i class="pois" style="background-position:' + ((i % COL) / (COL - 1) * 100).toFixed(3) + '% ' + (Math.floor(i / COL) / (RANGS - 1) * 100).toFixed(3) + '%"></i>'; };
  const de = p => p === 'x' ? BETES : POI.filter(f => f.zones[0] === p).map(f => f.id), nPage = p => p === 'x' ? BETES.filter(k => S.b[k]).length : de(p).filter(connu).length;
  /* ce que l'on gagne : un titre à chaque palier, des letchis quand une page est pleine */
  function primes() { const k = n(), t = PALIERS.find(x => x.n <= k && !S.prix['n' + x.n]); if (t) { S.prix['n' + t.n] = 1; o.letchis(3); file.push({ titre: t.nom, dit: t.n + ' espèces rencontrées : 3 letchis !' }); }
    for (const p of Object.keys(PAGES)) if (!S.prix[p] && nPage(p) === de(p).length) { S.prix[p] = 1; o.letchis(5); file.push({ titre: 'Page complète : ' + PAGES[p].nom, dit: 'Tu as tout trouvé ici : 5 letchis !' }); } }
  function noter(id, bit, toi) { const neuf = !S.e[id]; S.e[id] = (S.e[id] || 0) | bit; if (neuf) { const f = POI[ORD[id]]; file.push({ id, titre: f.nom, dit: toi ? 'C\'est toi ! Dans ton carnet : ' + n() : 'Nouveau dans ton carnet : ' + n() }); if (S.but === id) { S.but = null; oterBulle(); } repos = 5.5 + Math.min(8, n() * 0.2); o.trouve(id); primes(); } garder(); }
  function bete(k) { const neuf = !S.b[k]; S.b[k] = (S.b[k] || 0) + 1; if (neuf) { file.push({ id: k, titre: PAGES.x.betes[k].nom, dit: 'Nouveau dans ton carnet' }); primes(); } garder(); }
  function oterBulle() { if (bul) { o.oter(bul); bul = null; } }
  /* on regarde autour cinq fois par seconde : assez près, bien dans l'image, un court instant. Ceux qui vivent derrière la barrière, où l'on ne va pas, se reconnaissent de plus loin */
  function chercher() {
    const m = mpos(), W = innerWidth, H = innerHeight, moi = V.especes[V.espece[E.moi]].f; let b = -1, bd = 9, t = -1, td = 6.5;
    if (!connu(base(moi))) { noter(base(moi), moi.stade === 'jeune' ? 2 : 1, true); return; } if (!(S.e[base(moi)] & (moi.stade === 'jeune' ? 2 : 1))) { S.e[base(moi)] |= moi.stade === 'jeune' ? 2 : 1; garder(); }
    for (let i = 0; i < V.nombre; i++) { if (V.cache[i] || i === E.moi) continue; const x = V.x[i] - m[0], z = V.z[i] - m[2]; if (x > 6.5 || x < -6.5 || z > 6.5 || z < -6.5) continue; const f = V.especes[V.espece[i]].f; if (!lots.has(f.lot)) continue; const id = base(f), bit = f.stade === 'jeune' ? 2 : 1, d = Math.hypot(x, V.y[i] - m[1], z);
      if (id === S.but && d < td) { td = d; t = i; } if ((S.e[id] || 0) & bit) continue; const l = V.longueur[i]; if (d > 0.75 + l * 3.2 + (V.z[i] > 33 ? 3 : 0) || d >= bd || (connu(id) ? false : repos > 0)) continue; const q = projeter(L.position(i)); if (!q.devant || q.x < W * 0.08 || q.x > W * 0.92 || q.y < H * 0.16 || q.y > H * 0.88) continue; b = i; bd = d; }
    if (b < 0) cand = null; else if (!cand || cand.i !== b) cand = { i: b, t: 0 }; else if ((cand.t += 0.2) > 0.55) { const f = V.especes[V.espece[b]].f; cand = null; noter(base(f), f.stade === 'jeune' ? 2 : 1); }
    /* le poisson que l'on a choisi de chercher porte un repère quand il est dans les parages */
    if (t < 0 || (E.jeu && E.jeu.savoir)) oterBulle(); else { if (!bul || !bul.e.isConnected) bul = o.bulle([0, 0, 0], 'à trouver', '#f3a6ff'); bul.i = t; }
  }
  const C = {
    get n() { return n(); }, get total() { return NP; }, S, lots, noter, bete, file, get vue() { return vue; }, lotPret(l) { lots.add(l); },
    maj(dt) {
      if (!dt || E.moi < 0) return; repos -= dt; tic -= dt; if (bul) { const p = L.position(bul.i); bul.p[0] = p[0]; bul.p[1] = p[1]; bul.p[2] = p[2]; } if (tic <= 0) { tic = 0.2; chercher(); }
      if (vue) { vue.t += dt; if (vue.t > 2.8) { vue = null; etiq.classList.remove('vu'); } }
      else if (file.length && !o.occupe()) { vue = Object.assign(file.shift(), { t: 0 }); etiq.innerHTML = (vue.id ? img(vue.id) : '') + '<div><b>' + esc(vue.titre) + '</b><span>' + esc(vue.dit) + '</span></div>'; etiq.classList.add('vu'); }
    },
    /* une consigne passe toujours avant : l'étiquette lui laisse la place, et revient si on n'a pas eu le temps de la lire */
    ceder() { if (!vue) return; if (vue.t < 1.5) file.unshift(vue); vue = null; etiq.classList.remove('vu'); },
    vider() { C.ceder(); oterBulle(); cand = null; },
    ecran(ouvrir, retour) {
      const k = n(), t = PALIERS.filter(x => x.n <= k).pop(), s = PALIERS.find(x => x.n > k);
      ouvrir('<div class="tete"><div><h2>Le carnet du lagon</h2><p class="small">' + k + ' espèces sur ' + NP + (t ? ' · ' + esc(t.nom) : '') + (s ? ' · encore ' + (s.n - k) + ' pour « ' + esc(s.nom) + ' »' : '') + '</p></div><button class="alt" data-a="t">Retour</button></div><nav class="onglets">' + Object.keys(PAGES).map(p => '<button data-a="p" data-p="' + p + '"' + (p === page ? ' class="la"' : '') + '>' + esc(PAGES[p].nom) + '<small>' + nPage(p) + ' / ' + de(p).length + '</small></button>').join('') + '</nav><p class="small">' + esc(PAGES[page].dit) + (C.invites && page !== 'x' ? '<br>Aujourd\'hui, en plus : ' + esc(C.invites) + '.' : '') + '</p><div class="planches">' + de(page).map(id => { const ok = page === 'x' ? S.b[id] : connu(id); return '<button data-a="f" data-id="' + id + '" class="' + (ok ? 'la' : 'non') + (S.but === id ? ' but' : '') + '" aria-label="' + (ok ? esc(page === 'x' ? PAGES.x.betes[id].nom : POI[ORD[id]].nom) : 'À découvrir') + '">' + img(id) + '<span>' + (ok ? esc(page === 'x' ? PAGES.x.betes[id].nom : POI[ORD[id]].nom) : '?') + '</span></button>'; }).join('') + '</div>',
        { t: retour, p: b => { page = b.dataset.p; haut = 0; C.ecran(ouvrir, retour); }, f: b => { haut = $('#screen .card').scrollTop; C.fiche(b.dataset.id, ouvrir, retour); } });
      const c = $('#screen .card'); c.classList.add('large'); c.scrollTop = haut; const a = c.querySelector('.onglets .la'); if (a) a.parentNode.scrollLeft = a.offsetLeft - 60;
    },
    fiche(id, ouvrir, retour) {
      const revenir = () => C.ecran(ouvrir, retour), act = { r: revenir, c: () => { S.but = S.but === id ? null : id; garder(); if (!S.but) oterBulle(); C.fiche(id, ouvrir, retour); } }; let h;
      if (page === 'x') { const w = PAGES.x.betes[id], v = S.b[id] || 0; h = v ? '<div class="fiche">' + img(id) + '<div><h2>' + esc(w.nom) + '</h2><p class="small"><i>' + esc(w.latin) + '</i></p>' + (VISITES[id] ? VISITES[id].faits : w.faits).map(x => '<p>' + esc(x) + '</p>').join('') + '<p class="small">Croisé ' + v + ' fois</p></div></div>' : '<div class="fiche ombre">' + img(id) + '<div><h2>À découvrir</h2><p>' + esc(w.indice) + '</p></div></div>'; }
      else {
        const f = POI[ORD[id]], ou = [...f.zones].map(z => LIEU[z]).filter(Boolean), pres = lots.has(f.lot), vie = VIES.some(v => v[0] === id), mange = [...(f.mange || '')].map(c => PROIES[c]);
        if (!connu(id)) h = '<div class="fiche ombre">' + img(id) + '<div><h2>À découvrir</h2><p>Cherche-le ' + esc(ou[0]) + '. Il mesure environ ' + taille(f.cm) + '.</p>' + (f.zones[0] === 'r' ? '<p>Vas-y à marée haute : le passage est ouvert.</p>' : '') + (f.lot === 'nuit' ? '<p>Le jour, il se repose à l\'ombre du corail.</p>' : '') + '<p class="small">' + (pres ? 'Il est dans ton lagon aujourd\'hui.' : 'Il n\'est pas dans ton lagon aujourd\'hui. Les visiteurs changent chaque jour : reviens voir.') + '</p></div></div>' + (pres ? '<button class="big" data-a="c">' + (S.but === id ? 'Ne plus le chercher' : 'Le chercher') + '</button>' : '');
        else h = '<div class="fiche">' + img(id) + '<div><h2>' + esc(f.nom) + '</h2><p class="small"><i>' + esc(f.latin) + '</i> · environ ' + taille(f.cm) + '</p>' + (f.pei ? '<p>À La Réunion, on dit aussi : <b>' + esc(f.pei) + '</b></p>' : '') + '<p>' + esc(f.dit) + '</p><p>Il vit ' + esc(ou.join(', ')) + '.' + (mange.length ? '<br>Il mange : ' + esc(mange.join(', ')) + '.' : '') + '</p>' + (f.lr === 'NT' || f.lr === 'VU' ? '<p class="soin">' + (f.lr === 'VU' ? 'Vulnérable' : 'Presque menacé') + ' à La Réunion : il a besoin de toi.</p>' : '') + '<p class="small">' + (S.e[id] === 3 ? 'Vu jeune et adulte ★' : S.e[id] === 2 ? 'Vu jeune' : 'Vu adulte') + (vie ? ' · tu peux vivre sa vie' : '') + '</p></div></div>';
      }
      ouvrir(h + '<button class="alt" data-a="r">Retour au carnet</button>', act);
    }
  };
  const taille = cm => String(cm).replace('.', ',') + ' cm';
  return C;
}
/* le lagon n'est pas le même tous les jours : quelques familles de plus, à tour de rôle selon la date */
export function invitesDuJour(prets, combien, jour) { const l = Object.keys(INVITES).filter(x => !prets.includes(x)), d = jour == null ? Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) : jour, r = []; for (let i = 0; i < Math.min(combien, l.length); i++) r.push(l[(d * combien + i) % l.length]); return [...new Set(r)]; }
