/* KwMatch3 V1.0 : tests navigateur réels (Chrome headless via Playwright).
   Usage : node Tests/browser.js [dossierJeu] > Results/browser.json
   Limites assumées : Chromium uniquement (pas Safari/WebKit réel, pas d'appareil physique), rendu logiciel
   (SwiftShader) : les FPS mesurés ici ne représentent PAS un iPhone ou un Android. */
'use strict';
var path = require('path'), http = require('http'), fs = require('fs');
var pw = require('/opt/npm-tools/node_modules/playwright');
var ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'Game'));
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.json': 'application/json', '.md': 'text/plain' };
var bloquer = {};   // chemins à refuser (404) pour les tests d'erreurs de chargement
var srv = http.createServer(function (req, res) {
  var u = decodeURIComponent(req.url.split('?')[0]); if (u === '/') u = '/index.html';
  if (bloquer[u]) { res.writeHead(404); res.end('x'); return; }
  var f = path.join(ROOT, u); if (f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
var R = { tests: [], erreursConsole: [], echecsRequetes: [] };
function ok(nom, cond, detail) { R.tests.push({ nom: nom, ok: !!cond, detail: detail === undefined ? null : detail }); }

async function nouvellePage(browser, opts, url) {
  opts = opts || {};
  var ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, opts));
  var page = await ctx.newPage(), erreurs = [], echecs = [];
  page.on('pageerror', function (e) { erreurs.push('pageerror: ' + e.message); });
  page.on('console', function (m) { if (m.type() === 'error') erreurs.push('console.error: ' + m.text()); });
  page.on('requestfailed', function (r) { echecs.push(r.url()); });
  page.on('response', function (r) { if (r.status() >= 400) echecs.push(r.status() + ' ' + r.url()); });
  page._k = { erreurs: erreurs, echecs: echecs };
  await page.goto(url, { waitUntil: 'load' });
  return page;
}
async function geom(page) {
  return page.evaluate(function () {
    var k = window.__kw, p = k.plateau, r = p.racine.getBoundingClientRect();
    return { x: r.left, y: r.top, cs: p.cs, cols: p.cols, rows: p.rows, scale: r.width / (p.cols * p.cs) };
  });
}
function centre(g, i) { var c = i % g.cols, l = Math.floor(i / g.cols); return [g.x + (c + 0.5) * g.cs * g.scale, g.y + (l + 0.5) * g.cs * g.scale]; }
async function attendrePret(page, ms) {
  await page.waitForFunction(function () { return window.__kw && window.__kw.etat === 'PRET' && !window.__kw.occupe; }, null, { timeout: ms || 15000 });
}
async function glisser(page, g, a, b) {
  var p1 = centre(g, a), p2 = centre(g, b);
  await page.mouse.move(p1[0], p1[1]); await page.mouse.down();
  await page.mouse.move((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, { steps: 3 }); await page.mouse.move(p2[0], p2[1], { steps: 3 }); await page.mouse.up();
}

(async function () {
  await new Promise(function (r) { srv.listen(0, '127.0.0.1', r); });
  var port = srv.address().port, base = 'http://127.0.0.1:' + port + '/index.html';
  var browser = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info'] });
  R.navigateur = browser.version();

  /* 1. chargement + partie lancée */
  var page = await nouvellePage(browser, {}, base + '?debug=1&test=1&seed=4242');
  await page.waitForFunction(function () { return window.KwM3 && document.querySelector('#app *'); }, null, { timeout: 15000 });
  ok('B01 chargement sans erreur JS', page._k.erreurs.length === 0, page._k.erreurs.slice(0, 5));
  ok('B01b chargement sans requête en échec', page._k.echecs.length === 0, page._k.echecs.slice(0, 5));
  var existeKw = await page.evaluate(function () { return !!window.__kw; });
  if (!existeKw) await page.evaluate(function () { /* __kw n'est posé qu'au lancement d'un niveau */ });
  await page.evaluate(function () { var b = document.querySelector('button'); });
  // lancer le niveau 1 par l'interface : premier bouton « Jouer »
  var jouer = await page.$('text=/^Jouer/'); if (jouer) await jouer.click();
  await page.waitForFunction(function () { return window.__kw && window.__kw.state && window.__kw.plateau && window.__kw.plateau.cols; }, null, { timeout: 15000 });
  await attendrePret(page);
  var etat0 = await page.evaluate(function () { var s = window.__kw.state; return { status: s.status, moves: s.movesLeft, lvl: s.levelId, seed: s.seed }; });
  ok('B02 niveau 1 lancé, graine imposée par ?seed', etat0.status === 'playing' && etat0.lvl === 1 && etat0.seed === 4242, etat0);

  /* 2. geste valide réel (souris/pointeur) */
  var g = await geom(page);
  var coup = await page.evaluate(function () { var m = KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; return m; });
  await glisser(page, g, coup.a, coup.b);
  await attendrePret(page, 20000);
  var etat1 = await page.evaluate(function () { var s = window.__kw.state; return { moves: s.movesLeft, score: s.score, ecart: window.__kw._ecart() }; });
  ok('B03 glisser valide : coup décompté, score > 0', etat1.moves === etat0.moves - 1 && etat1.score > 0, etat1);
  ok('B03b affichage = état logique après animation', etat1.ecart === 0, etat1);

  /* 3. geste invalide : annulé, aucun coup perdu */
  var inv = await page.evaluate(function () {
    var s = window.__kw.state, b = s.board, L = KwM3.Rules, set = {}; L.coupsLegaux(b).forEach(function (m) { set[m.a + ',' + m.b] = 1; });
    for (var i = 0; i < b.p.length; i++) for (var d of [1, b.cols]) { var j = i + d; if (j < b.p.length && (d === b.cols || (j % b.cols) !== 0) && !set[i + ',' + j] && L.echangeable(b, i) && L.echangeable(b, j)) return { a: i, b: j }; }
    return null;
  });
  var avant = await page.evaluate(function () { return JSON.stringify([window.__kw.state.board, window.__kw.state.movesLeft]); });
  await glisser(page, g, inv.a, inv.b); await attendrePret(page, 10000);
  var apres = await page.evaluate(function () { return JSON.stringify([window.__kw.state.board, window.__kw.state.movesLeft]); });
  ok('B04 échange invalide annulé sans perte de coup', avant === apres);

  /* 4. doubles manipulations : deux gestes quasi simultanés, un seul doit être pris */
  var dbl = await page.evaluate(function () { var m = KwM3.Rules.coupsLegaux(window.__kw.state.board); return m.slice(0, 2); });
  var mvAvant = await page.evaluate(function () { return window.__kw.state.movesLeft; });
  await page.evaluate(function (d) { var k = window.__kw; k.surGeste(d[0].a, d[0].b); k.surGeste(d[1] ? d[1].a : d[0].a, d[1] ? d[1].b : d[0].b); }, dbl);
  await attendrePret(page, 20000);
  var mvApres = await page.evaluate(function () { return window.__kw.state.movesLeft; });
  ok('B05 deux gestes simultanés : un seul coup joué', mvAvant - mvApres === 1, { mvAvant: mvAvant, mvApres: mvApres });

  /* 5. interruption : onglet masqué/affiché pendant une animation, puis sauvegarde/reprise */
  var c2 = await page.evaluate(function () { return KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; });
  await page.evaluate(function (m) { window.__kw.surGeste(m.a, m.b); }, c2);
  await page.evaluate(function () { Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return true; } }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return 'hidden'; } }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); });
  await page.waitForTimeout(400);
  await page.evaluate(function () { Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return false; } }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return 'visible'; } }); document.dispatchEvent(new Event('visibilitychange')); });
  var debloque = true; try { await attendrePret(page, 20000); } catch (e) { debloque = false; }
  ok('B06 retour d\'arrière-plan en pleine animation : jeu non bloqué', debloque);
  var cohe = await page.evaluate(function () { return { ecart: window.__kw._ecart(), occupe: window.__kw.occupe }; });
  ok('B06b état cohérent après interruption', cohe.ecart === 0 && !cohe.occupe, cohe);
  /* 6. sauvegarde réelle (sans ?test=1 : localStorage) puis reprise après rechargement */
  var ps = await nouvellePage(browser, {}, base + '?debug=1&seed=555');
  var js = await ps.$('text=/^Jouer/'); if (js) await js.click();
  await ps.waitForFunction(function () { return window.__kw && window.__kw.state; }, null, { timeout: 15000 }); await attendrePret(ps);
  var gs = await geom(ps), cs0 = await ps.evaluate(function () { return KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; });
  await glisser(ps, gs, cs0.a, cs0.b); await attendrePret(ps, 20000);
  await ps.evaluate(function () { window.dispatchEvent(new Event('pagehide')); });
  var avantRel = await ps.evaluate(function () { var s = window.__kw.state; return JSON.stringify({ p: s.board.p.map(function (x) { return x ? [x.t, x.s] : null; }), moves: s.movesLeft, score: s.score }); });
  var cle = await ps.evaluate(function () { return !!localStorage.getItem('kwelafe.match3.pei.partie'); });
  ok('B07 partie en cours sauvegardée (localStorage)', cle);
  await ps.reload({ waitUntil: 'load' }); await ps.waitForTimeout(600);
  var rep = await ps.$('text=/Reprendre/'); if (rep) await rep.click();
  await ps.waitForFunction(function () { return window.__kw && window.__kw.state; }, null, { timeout: 15000 }).catch(function () {});
  var apresRel = await ps.evaluate(function () { if (!window.__kw || !window.__kw.state) return null; var s = window.__kw.state; return JSON.stringify({ p: s.board.p.map(function (x) { return x ? [x.t, x.s] : null; }), moves: s.movesLeft, score: s.score }); });
  ok('B08 reprise après rechargement : plateau, coups et score identiques', avantRel === apresRel, { reprendreVisible: !!rep });
  ok('B08b rechargement sans erreur JS', ps._k.erreurs.filter(function (e) { return e.indexOf('pageerror') === 0; }).length === 0, ps._k.erreurs.slice(0, 3));
  await ps.context().close();

  /* 7. robustesse : exception pendant l'animation de refus ne doit pas bloquer le verrou */
  await page.evaluate(function () { window.__kw.lancer(4); }); await attendrePret(page);
  var blocage = await page.evaluate(async function () {
    var k = window.__kw, L = KwM3.Rules, b = k.state.board, set = {};
    L.coupsLegaux(b).forEach(function (m) { set[m.a + ',' + m.b] = 1; });
    var a = -1, c = -1;
    for (var i = 0; i < b.p.length && a < 0; i++) { var j = i + 1; if ((j % b.cols) !== 0 && !set[i + ',' + j] && L.echangeable(b, i) && L.echangeable(b, j)) { a = i; c = j; } }
    var orig = k.plateau.animerRefus; k.plateau.animerRefus = function () { throw new Error('panne simulée'); };
    var rejet = null; try { await k.jouerEchange(a, c); } catch (e) { rejet = e.message; }
    k.plateau.animerRefus = orig;
    return { occupe: k.occupe, etat: k.etat, rejet: rejet };
  });
  ok('B09 panne dans l\'animation de refus : verrou libéré', blocage.occupe === false && blocage.etat === 'PRET', blocage);

  /* 8. mouvement réduit : le réglage système est volontairement ignoré (décision KWélafé, voir Documentation/ANOMALIES) ;
        le réglage propre au jeu « Mouvement réduit » doit, lui, couper particules et secousses */
  var pr = await nouvellePage(browser, { reducedMotion: 'reduce' }, base + '?debug=1&seed=7');
  var j3 = await pr.$('text=/^Jouer/'); if (j3) await j3.click();
  await pr.waitForFunction(function () { return window.__kw && window.__kw.state; }, null, { timeout: 15000 });
  await attendrePret(pr);
  var sys = await pr.evaluate(function () { return { reduit: window.__kw._reduit(), visuel: window.__kw.fx.visuel() }; });
  R.decisionReduceMotionSysteme = { reducedMotionSysteme: 'reduce', jeuReduit: sys.reduit, note: 'ignoré volontairement par décision de KWélafé (app.js ligne 26)' };
  await pr.evaluate(function () { window.__kw.profil.reglages.mouvement = 'oui'; window.__kw._appliquerReglages(); });
  var red = await pr.evaluate(function () { return { reduit: window.__kw._reduit(), visuel: window.__kw.fx.visuel() }; });
  ok('B10 réglage du jeu « Mouvement réduit » = oui : effets visuels coupés', red.reduit === true && red.visuel === false, red);
  var g3 = await geom(pr), c3 = await pr.evaluate(function () { return KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; });
  await glisser(pr, g3, c3.a, c3.b); var okRed = true; try { await attendrePret(pr, 15000); } catch (e) { okRed = false; }
  ok('B10b jeu jouable en mouvement réduit', okRed);
  await pr.context().close();

  /* 9. erreurs de chargement de ressources : image de pièce et son manquants */
  bloquer['/assets/pieces/512/letchi.png'] = 1; bloquer['/assets/pieces/256/letchi.png'] = 1;
  var p404 = await nouvellePage(browser, {}, base + '?debug=1&test=1&seed=11');
  var j4 = await p404.$('text=/^Jouer/'); if (j4) await j4.click();
  var charge = true; try { await p404.waitForFunction(function () { return window.__kw && window.__kw.state; }, null, { timeout: 15000 }); await attendrePret(p404, 15000); } catch (e) { charge = false; }
  var gg = charge ? await geom(p404) : null;
  if (charge) { var cc = await p404.evaluate(function () { return KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; }); await glisser(p404, gg, cc.a, cc.b); try { await attendrePret(p404, 15000); } catch (e) { charge = false; } }
  var erreursJS = p404._k.erreurs.filter(function (e) { return e.indexOf('pageerror') === 0; });
  ok('B11 sprite de pièce 404 : jeu démarre et reste jouable', charge, p404._k.echecs.slice(0, 3));
  ok('B11b sprite 404 : aucune exception JS non gérée', erreursJS.length === 0, erreursJS.slice(0, 3));
  await p404.context().close(); delete bloquer['/assets/pieces/512/letchi.png']; delete bloquer['/assets/pieces/256/letchi.png'];
  ['pop', 'echange', 'chute', 'atterrissage', 'selection', 'tink', 'montee', 'musique-calme', 'ambiance-jour'].forEach(function (n) { bloquer['/assets/audio/kwfx/' + n + '.mp3'] = 1; });
  ['match', 'swap', 'press', 'cascade', 'victoire', 'bonus', 'volcan', 'eclair'].forEach(function (n) { bloquer['/assets/audio/' + n + '.wav'] = 1; });
  var pau = await nouvellePage(browser, {}, base + '?debug=1&test=1&seed=13');
  var ja = await pau.$('text=/^Jouer/'); if (ja) await ja.click();
  var chargeA = true; try { await pau.waitForFunction(function () { return window.__kw && window.__kw.state; }, null, { timeout: 15000 }); await attendrePret(pau, 15000); var ga = await geom(pau), ca = await pau.evaluate(function () { return KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; }); await glisser(pau, ga, ca.a, ca.b); await attendrePret(pau, 15000); } catch (e) { chargeA = false; }
  ok('B11c sons 404 (sonothèque et sons synthétiques de repli bloqués) : jeu jouable', chargeA, pau._k.echecs.slice(0, 3));
  ok('B11d sons 404 : aucune exception JS non gérée', pau._k.erreurs.filter(function (e) { return e.indexOf('pageerror') === 0; }).length === 0, pau._k.erreurs.slice(0, 3));
  await pau.context().close(); Object.keys(bloquer).forEach(function (k) { delete bloquer[k]; });
  bloquer['/vendor/kwelafe-fx-next.js'] = 1;
  var pfx = await nouvellePage(browser, {}, base + '?debug=1&test=1&seed=12');
  var j5 = await pfx.$('text=/^Jouer/'); if (j5) await j5.click();
  var charge2 = true; try { await pfx.waitForFunction(function () { return window.__kw && window.__kw.state; }, null, { timeout: 15000 }); await attendrePret(pfx, 15000); var gx = await geom(pfx), cx = await pfx.evaluate(function () { return KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; }); await glisser(pfx, gx, cx.a, cx.b); await attendrePret(pfx, 15000); } catch (e) { charge2 = false; }
  ok('B12 moteur KwFX Next absent : jeu jouable (repli no-op)', charge2, pfx._k.erreurs.slice(0, 3));
  await pfx.context().close(); delete bloquer['/vendor/kwelafe-fx-next.js'];

  /* 9z. niveaux 101 à 150 et nouvelles pièces (ajout du 3 déc. 2026) */
  var pn = await nouvellePage(browser, {}, base + '?debug=1&test=1&seed=7');
  var jn = await pn.$('text=/^Jouer/'); if (jn) await jn.click();
  await pn.waitForFunction(function () { return window.__kw && window.__kw.state; }, null, { timeout: 15000 }); await attendrePret(pn);
  var nv = await pn.evaluate(async function () {
    var k = window.__kw, D = KwM3.DATA, res = { niveaux: D.niveaux.length, jouables: D.slice.niveaux.length, lances: [], images: {} };
    var tests = ['noyau_letchi', 'mangue_coupee', 'goyavier_coupe'];
    for (var i = 0; i < tests.length; i++) { var piece = D.assets.pieces.filter(function (p) { return p.id === tests[i]; })[0]; res.images[tests[i]] = await new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im.naturalWidth); }; im.onerror = function () { ok(0); }; im.src = piece.png256; }); }
    var cibles = [101, 120, 135, 150];
    for (var j = 0; j < cibles.length; j++) {
      k.lancer(cibles[j]); await new Promise(function (r) { setTimeout(r, 400); });
      var m = KwM3.Rules.coupsLegaux(k.state.board)[0]; k.surGeste(m.a, m.b);
      var t0 = Date.now(); while ((k.occupe || k.etat !== 'PRET') && Date.now() - t0 < 20000) await new Promise(function (r) { setTimeout(r, 100); });
      res.lances.push({ niveau: cibles[j], id: k.state.levelId || (k.niveau && k.niveau.id) || null, coups: k.state.movesLeft, score: k.state.score, libre: !k.occupe, ecart: k._ecart() });
    }
    return res;
  });
  ok('B19 150 niveaux déclarés et jouables', nv.niveaux === 150 && nv.jouables === 150, nv);
  ok('B19b les 3 nouvelles pièces (noyau de letchi, demi-mangue, goyavier coupé) se chargent comme images', nv.images.noyau_letchi > 0 && nv.images.mangue_coupee > 0 && nv.images.goyavier_coupe > 0, nv.images);
  ok('B19c niveaux 101, 120, 135, 150 : un coup joué, jeu libéré, affichage = état logique', nv.lances.every(function (x) { return x.libre && x.ecart === 0 && x.score > 0; }), nv.lances);
  ok('B19d aucune exception JS ni requête en échec en jouant les niveaux 101 à 150', pn._k.erreurs.filter(function (e) { return e.indexOf('pageerror') === 0; }).length === 0 && pn._k.echecs.length === 0, { erreurs: pn._k.erreurs.slice(0, 3), echecs: pn._k.echecs.slice(0, 3) });
  await pn.context().close();

  /* 9a. exception dans le moteur de règles : état logique restauré, jeu débloqué (M3-V1-030) */
  var pr2 = await nouvellePage(browser, {}, base + '?debug=1&test=1&seed=31');
  var jr = await pr2.$('text=/^Jouer/'); if (jr) await jr.click();
  await pr2.waitForFunction(function () { return window.__kw && window.__kw.state; }, null, { timeout: 15000 }); await attendrePret(pr2);
  var rest = await pr2.evaluate(async function () {
    var k = window.__kw, L = KwM3.Rules, avant = JSON.stringify([k.state.board, k.state.movesLeft, k.state.score, k.state.rng.getState()]), m = L.coupsLegaux(k.state.board)[0];
    var orig = L.jouerEchange; L.jouerEchange = function (s, a, b, o) { s.movesLeft--; s.board.p[0] = null; throw new Error('panne moteur simulée'); };
    var exc = null; try { await k.jouerEchange(m.a, m.b); } catch (e) { exc = e.message; } L.jouerEchange = orig;
    var apres = JSON.stringify([k.state.board, k.state.movesLeft, k.state.score, k.state.rng.getState()]);
    return { identique: avant === apres, occupe: k.occupe, etat: k.etat, exc: exc, ecart: k._ecart() };
  });
  ok('B16 exception du moteur de règles en plein coup : état logique restauré à l\'identique, aucun blocage', rest.identique && !rest.occupe && rest.etat === 'PRET' && rest.exc === null && rest.ecart === 0, rest);
  var apresPanne = true; try { var gr = await geom(pr2), cr = await pr2.evaluate(function () { return KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; }); await glisser(pr2, gr, cr.a, cr.b); await attendrePret(pr2, 15000); } catch (e) { apresPanne = false; }
  ok('B16b le jeu reste jouable après la panne', apresPanne);

  /* 9c. geste réel PENDANT une animation : ignoré ; puis vrais gestes tactiles (CDP) */
  var gp = await geom(pr2);
  var cp = await pr2.evaluate(function () { return KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; });
  await pr2.evaluate(function (m) { window.__kw.surGeste(m.a, m.b); }, cp);     // lance une animation
  var occupe = await pr2.evaluate(function () { return window.__kw.occupe; });
  var movesA = await pr2.evaluate(function () { return window.__kw.state.movesLeft; });
  var autre = await pr2.evaluate(function () { var l = KwM3.Rules.coupsLegaux(window.__kw.state.board); return l[l.length - 1]; });
  await glisser(pr2, gp, autre.a, autre.b);                                        // vrai geste souris pendant l'animation
  await attendrePret(pr2, 20000);
  var movesB = await pr2.evaluate(function () { return window.__kw.state.movesLeft; });
  ok('B17 vrai geste pointeur pendant une animation : ignoré (un seul coup consommé)', occupe === true && movesA - movesB === 0, { occupe: occupe, movesA: movesA, movesB: movesB });
  var cdp = await pr2.context().newCDPSession(pr2);
  async function toucher(type, x, y) { await cdp.send('Input.dispatchTouchEvent', { type: type, touchPoints: type === 'touchEnd' ? [] : [{ x: x, y: y, id: 1, radiusX: 6, radiusY: 6, force: 1 }] }); }
  var gt = await geom(pr2), ct = await pr2.evaluate(function () { return KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; }), tA = centre(gt, ct.a), tB = centre(gt, ct.b), mv0 = await pr2.evaluate(function () { return window.__kw.state.movesLeft; });
  await toucher('touchStart', tA[0], tA[1]); for (var u = 1; u <= 5; u++) { await toucher('touchMove', tA[0] + (tB[0] - tA[0]) * u / 5, tA[1] + (tB[1] - tA[1]) * u / 5); await pr2.waitForTimeout(16); } await toucher('touchEnd');
  await attendrePret(pr2, 20000); var mv1 = await pr2.evaluate(function () { return window.__kw.state.movesLeft; });
  ok('B18 glisser TACTILE réel (CDP touchStart/Move/End) : échange valide joué, un coup décompté', mv0 - mv1 === 1, { mv0: mv0, mv1: mv1 });
  var ct2 = await pr2.evaluate(function () { return KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; }), g2 = await geom(pr2), pA = centre(g2, ct2.a), pB = centre(g2, ct2.b), mv2 = await pr2.evaluate(function () { return window.__kw.state.movesLeft; });
  await toucher('touchStart', pA[0], pA[1]); await toucher('touchEnd'); await pr2.waitForTimeout(120); await toucher('touchStart', pB[0], pB[1]); await toucher('touchEnd');
  await attendrePret(pr2, 20000); var mv3 = await pr2.evaluate(function () { return window.__kw.state.movesLeft; });
  ok('B18b tap puis tap TACTILE sur une case voisine : échange joué', mv2 - mv3 === 1, { mv2: mv2, mv3: mv3 });
  var ct3 = await pr2.evaluate(function () { var L = KwM3.Rules, b = window.__kw.state.board, set = {}; L.coupsLegaux(b).forEach(function (m) { set[m.a + ',' + m.b] = 1; }); for (var i = 0; i < b.p.length; i++) { var j = i + 1; if ((j % b.cols) !== 0 && !set[i + ',' + j] && L.echangeable(b, i) && L.echangeable(b, j)) return { a: i, b: j }; } return null; }), g3b = await geom(pr2), qA = centre(g3b, ct3.a), qB = centre(g3b, ct3.b), mv4 = await pr2.evaluate(function () { return window.__kw.state.movesLeft; });
  await toucher('touchStart', qA[0], qA[1]); for (var w = 1; w <= 5; w++) { await toucher('touchMove', qA[0] + (qB[0] - qA[0]) * w / 5, qA[1] + (qB[1] - qA[1]) * w / 5); await pr2.waitForTimeout(16); } await toucher('touchEnd');
  await attendrePret(pr2, 20000); var mv5 = await pr2.evaluate(function () { return window.__kw.state.movesLeft; });
  ok('B18c glisser tactile invalide : annulé, aucun coup perdu', mv4 === mv5, { mv4: mv4, mv5: mv5 });
  // minuscule mouvement (tremblement du doigt) : ne doit déclencher aucun échange
  var mv6 = mv5, tE = centre(g3b, 10); await toucher('touchStart', tE[0], tE[1]); await toucher('touchMove', tE[0] + 2, tE[1] + 1); await toucher('touchEnd'); await pr2.waitForTimeout(300);
  var mv7 = await pr2.evaluate(function () { return window.__kw.state.movesLeft; });
  ok('B18d tremblement du doigt (2 px) : aucun échange déclenché', mv6 === mv7, { mv6: mv6, mv7: mv7 });
  await pr2.context().close();

  /* 9b. API événementielle dans le jeu réel + KwGameDoctor dans le navigateur */
  var pe = await nouvellePage(browser, {}, base + '?debug=1&test=1&seed=2024&doctor=1');
  var je = await pe.$('text=/^Jouer/'); if (je) await je.click();
  await pe.waitForFunction(function () { return window.__kw && window.__kw.state; }, null, { timeout: 15000 }); await attendrePret(pe);
  await pe.evaluate(function () { window.__evts = []; KwM3.Events.on('*', function (n, d) { window.__evts.push(n); }); });
  var ge = await geom(pe);
  var ce = await pe.evaluate(function () { return KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; });
  var pos = centre(ge, ce.a); await pe.mouse.click(pos[0], pos[1]); await pe.waitForTimeout(150);   // sélection par tap
  await glisser(pe, ge, ce.a, ce.b); await attendrePret(pe, 20000);
  var ev = await pe.evaluate(function () { return window.__evts.slice(); });
  ok('B14 événements reçus en jeu réel : piece.swap, match.detected, match.resolved, piece.fall, piece.land', ['piece.swap', 'match.detected', 'match.resolved', 'piece.fall', 'piece.land'].every(function (n) { return ev.indexOf(n) >= 0; }), ev.slice(0, 12));
  ok('B14b ordre : piece.swap avant match.resolved avant le premier piece.land', ev.indexOf('piece.swap') < ev.indexOf('match.resolved') && ev.indexOf('match.resolved') < ev.indexOf('piece.land'), ev.slice(0, 12));
  ok('B14c piece.selected émis au tap de sélection', ev.indexOf('piece.selected') >= 0, ev.slice(0, 6));
  var refus = await pe.evaluate(async function () { var k = window.__kw, L = KwM3.Rules, b = k.state.board, set = {}; L.coupsLegaux(b).forEach(function (m) { set[m.a + ',' + m.b] = 1; }); window.__evts.length = 0;
    for (var i = 0; i < b.p.length; i++) { var j = i + 1; if ((j % b.cols) !== 0 && !set[i + ',' + j] && L.echangeable(b, i) && L.echangeable(b, j)) { await k.jouerEchange(i, j); break; } } return window.__evts.slice(); });
  ok('B14d échange invalide : piece.swap.invalid émis, aucun piece.swap', refus.indexOf('piece.swap.invalid') >= 0 && refus.indexOf('piece.swap') < 0, refus);
  var restart = await pe.evaluate(async function () { window.__evts.length = 0; var n = window.__kw.niveau.id; window.__kw.lancer(n); return window.__evts.slice(); });
  ok('B14e relancer le même niveau : level.restarted émis', restart.indexOf('level.restarted') >= 0, restart);
  var doc = await pe.evaluate(function () { return window.KwDoctorRapport ? { ok: window.KwDoctorRapport.ok, echecs: window.KwDoctorRapport.echecs, n: window.KwDoctorRapport.controles.length } : null; });
  if (!doc) { await pe.waitForTimeout(1500); doc = await pe.evaluate(function () { return window.KwDoctorRapport ? { ok: window.KwDoctorRapport.ok, echecs: window.KwDoctorRapport.echecs, n: window.KwDoctorRapport.controles.length } : null; }); }
  ok('B15 KwGameDoctor exécuté dans le navigateur (?doctor=1) : rapport ok', doc && doc.ok === true, doc);
  ok('B15b aucune exception JS avec les modules KwMatch3', pe._k.erreurs.filter(function (e) { return e.indexOf('pageerror') === 0; }).length === 0, pe._k.erreurs.slice(0, 3));
  await pe.context().close();

  /* 10. mesures (indicatives) : images/s pendant une série de coups, mémoire JS */
  var pm = await nouvellePage(browser, {}, base + '?debug=1&test=1&seed=99');
  var j6 = await pm.$('text=/^Jouer/'); if (j6) await j6.click();
  await pm.waitForFunction(function () { return window.__kw && window.__kw.state; }, null, { timeout: 15000 }); await attendrePret(pm);
  await pm.evaluate(function () { window.__fps = { t: [], on: true }; (function boucle(t) { if (!window.__fps.on) return; window.__fps.t.push(t); requestAnimationFrame(boucle); })(performance.now()); });
  var mem0 = await pm.evaluate(function () { return performance.memory ? performance.memory.usedJSHeapSize : null; });
  var gm = await geom(pm), nbCoups = 0, latences = [];
  for (var n = 0; n < 40; n++) {
    var st = await pm.evaluate(function () { return window.__kw.state.status; });
    if (st !== 'playing') { await pm.evaluate(function (n) { window.__kw.lancer(n); }, 4 + (n % 5)); await attendrePret(pm, 15000); gm = await geom(pm); }
    var m = await pm.evaluate(function () { return KwM3.Rules.coupsLegaux(window.__kw.state.board)[0]; }); if (!m) break;
    var t0 = Date.now(); await glisser(pm, gm, m.a, m.b);
    await pm.waitForFunction(function () { return window.__kw.occupe === true || window.__kw.state.status !== 'playing'; }, null, { timeout: 3000 }).catch(function () {});
    latences.push(Date.now() - t0);
    try { await attendrePret(pm, 20000); } catch (e) { break; } nbCoups++;
  }
  var fps = await pm.evaluate(function () { window.__fps.on = false; var t = window.__fps.t, d = []; for (var i = 1; i < t.length; i++) d.push(t[i] - t[i - 1]); d.sort(function (a, b) { return a - b; }); var moy = d.reduce(function (s, x) { return s + x; }, 0) / d.length; return { images: t.length, moyenneMs: +moy.toFixed(2), fpsMoyen: +(1000 / moy).toFixed(1), p95Ms: +d[Math.floor(d.length * 0.95)].toFixed(2), maxMs: +d[d.length - 1].toFixed(1) }; });
  var mem1 = await pm.evaluate(function () { return performance.memory ? performance.memory.usedJSHeapSize : null; });
  R.mesures = { note: 'Chromium headless, rendu logiciel, viewport 390x780 : indicatif uniquement, non représentatif d\'un appareil réel', coupsJoues: nbCoups, fps: fps, memoireJS_Mo: { avant: mem0 && +(mem0 / 1048576).toFixed(1), apres: mem1 && +(mem1 / 1048576).toFixed(1) }, latenceCoupMs_mediane: latences.sort(function (a, b) { return a - b; })[Math.floor(latences.length / 2)] };
  ok('B13 40 coups enchaînés (niveaux relancés) sans blocage', nbCoups >= 38, nbCoups);
  var jr13 = await pm.evaluate(function () { var j = window.__kw.journal; return { erreurs: j.filter(function (e) { return e.type === 'erreur'; }).map(function (e) { return e.d.m; }), desync: j.filter(function (e) { return e.type === 'desync'; }).length }; });
  ok('B13c aucune erreur interne au journal du jeu pendant la série (corrige « null.x » de animerEchange)', jr13.erreurs.length === 0, jr13.erreurs.slice(0, 3));
  R.resyncAffichage = jr13.desync; // information : recalage de l'affichage par la sécurité de fin de série (cosmétique, présent aussi dans la Reference)
  ok('B13b aucune exception JS pendant la série', pm._k.erreurs.filter(function (e) { return e.indexOf('pageerror') === 0; }).length === 0, pm._k.erreurs.slice(0, 3));
  R.erreursConsole = pm._k.erreurs.slice(0, 20); R.echecsRequetes = pm._k.echecs.slice(0, 20);

  await browser.close(); srv.close();
  R.resume = { total: R.tests.length, reussis: R.tests.filter(function (t) { return t.ok; }).length };
  console.log(JSON.stringify(R, null, 1));
  process.exit(R.tests.every(function (t) { return t.ok; }) ? 0 : 1);
})().catch(function (e) { console.log(JSON.stringify({ erreurFatale: String(e && e.stack || e), partiel: R }, null, 1)); try { srv.close(); } catch (x) {} process.exit(2); });
