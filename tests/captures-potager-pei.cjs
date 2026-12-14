// Mon potager péi : captures paysage et portrait (niveau, mois, Loupe, question du jardinier, sécheresse) et contrôle des erreurs.
// Usage : node tests/banc-coulee/construire.cjs && node tests/captures-potager-pei.cjs [sortie]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./banc-coulee/serveur.cjs');
const R = path.resolve(__dirname, '..'), OUT = process.argv[2] || '/tmp/potager'; fs.mkdirSync(OUT, { recursive: true });
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
(async () => {
  const S = await serveur(path.join(R, 'public'));
  const b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
  let ko = 0;
  for (const [nom, vp] of [['paysage', { width: 844, height: 390 }], ['portrait', { width: 390, height: 780 }]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage(); const err = [];
    p.on('pageerror', e => err.push(e.message.slice(0, 200))); p.on('response', r => { if (r.status() === 404 && !/favicon/.test(r.url())) err.push('404 ' + r.url().slice(-80)); });
    await p.addInitScript(() => { window.__kwPotagerMois = 5; });   // juin : saison fraîche
    await p.goto(S.url + 'banc.html?jeu=potager-pei'); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
    const lancer = async (n, m = 'trankil') => { await p.evaluate(([n, m]) => moteur.lancer(n, m, false), [n, m]); await p.waitForTimeout(2200); };
    const geo = () => p.evaluate(() => { const j = moteur.jeu; return { dx: (innerWidth - j.L) / 2, dy: innerHeight - j.H }; });
    const tap = async (x, y) => { const g = await geo(); await p.touchscreen.tap(x + g.dx, y + g.dy); await p.waitForTimeout(150); };
    await lancer(12); await p.screenshot({ path: `${OUT}/${nom}-niv12.png` });
    // Loupe : on prend l'outil et on touche une case
    const info = await p.evaluate(() => { const j = moteur.jeu; return { mois: j.mois, outils: j.outils, nb: j.cases.length, seche: j.seche }; });
    console.log(nom, JSON.stringify(info));
    if (!info.outils.includes('loupe')) { console.log('KO : pas de Loupe'); ko++; }
    await p.evaluate(() => { const j = moteur.jeu; j.outil = 'loupe'; j.cases[0].e = 'pousse'; j.cases[0].crop = 1; j.cases[0].age = 0.4; j.cases[0].eau = 0.6; j.cases[0].hist = [1]; j.cases[0].fat = 'fatigue'; });
    const z = await p.evaluate(() => { const j = moteur.jeu, zz = j.caseZone(0); return { x: zz.x + zz.w / 2, y: zz.y + zz.h / 2 }; });
    await tap(z.x, z.y); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/${nom}-loupe.png` });
    const carte = await p.evaluate(() => moteur.jeu.carte && moteur.jeu.carte.kind); if (carte !== 'fiche') { console.log('KO : fiche Loupe absente', carte); ko++; }
    await tap(10, 10); await p.waitForTimeout(200);
    if (await p.evaluate(() => !!moteur.jeu.carte)) { console.log('KO : la fiche ne se ferme pas'); ko++; }
    // question du jardinier
    await p.evaluate(() => { const j = moteur.jeu; j.qDispo = true; }); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/${nom}-pastille.png` });
    await p.evaluate(() => moteur.jeu.ouvrirQuestion()); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/${nom}-question.png` });
    const t0 = await p.evaluate(() => moteur.jeu.t); await p.waitForTimeout(800); const t1 = await p.evaluate(() => moteur.jeu.t); if (t1 !== t0) { console.log('KO : le jeu ne s\'arrête pas pendant la question'); ko++; }
    const zq = await p.evaluate(() => { moteur.jeu.dessiner(document.createElement('canvas').getContext('2d')); return moteur.jeu.carte.zones[0]; });
    await tap(zq.x + zq.w / 2, zq.y + zq.h / 2); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/${nom}-reponse.png` });
    const rep = await p.evaluate(() => moteur.jeu.qRepondues); if (rep !== 1) { console.log('KO : réponse non comptée', rep); ko++; }
    const f = await p.evaluate(() => { const c = moteur.jeu.carte; return c && c.fermer; }); await tap(f.x + f.w / 2, f.y + f.h / 2);
    if (await p.evaluate(() => !!moteur.jeu.carte)) { console.log('KO : la question ne se ferme pas'); ko++; }
    // sécheresse : niveau 9 en juin
    await p.evaluate(() => { window.__kwPotagerMois = 6; }); await lancer(9); console.log(nom, 'niveau 9 (août) sécheresse', await p.evaluate(() => moteur.jeu.seche)); await p.screenshot({ path: `${OUT}/${nom}-seche.png` });
    // niveau 150 et 101 existent
    await lancer(150); await p.screenshot({ path: `${OUT}/${nom}-niv150.png` });
    console.log(nom, 'niveaux', await p.evaluate(() => def.niveaux), 'erreurs', JSON.stringify(err.slice(0, 5))); if (err.length) ko++;
    await ctx.close();
  }
  await b.close(); S.close(); console.log(ko ? 'ECHEC ' + ko : 'OK'); process.exit(ko ? 1 : 0);
})();
