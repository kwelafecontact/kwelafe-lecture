// Mon potager péi : le vrai paysage du fond, matin, soir, nuit et ciel couvert, en quatre formats, avec le temps de dessin.
// Usage : node tests/banc-coulee/construire.cjs && node tests/captures-potager-fond.cjs [sortie]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./banc-coulee/serveur.cjs');
const R = path.resolve(__dirname, '..'), OUT = process.argv[2] || '/tmp/potager-fond', NOMS = fs.readdirSync(path.join(R, 'public/jeux/potager/fond')); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const S = await serveur(path.join(R, 'public')), b = await pw.chromium.launch({ args: ['--no-sandbox'], ...(fs.existsSync('/usr/bin/google-chrome') ? { executablePath: '/usr/bin/google-chrome' } : {}) }); let ko = 0;
  for (const [nom, vp] of [['ipad-paysage', { width: 1180, height: 820 }], ['ipad-portrait', { width: 820, height: 1180 }], ['iphone-portrait', { width: 390, height: 780 }], ['iphone-paysage', { width: 844, height: 390 }]]) {
    const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2 })).newPage(), err = [], vus = new Set();
    p.on('pageerror', e => err.push(e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) err.push(r.status() + ' ' + r.url()); const m = /potager\/fond\/(.*)$/.exec(r.url()); if (m && r.ok()) vus.add(m[1]); });
    await p.goto(S.url + 'banc.html?jeu=potager-pei'); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 }); await p.evaluate(() => moteur.lancer(12, 'trankil', false)); await p.waitForTimeout(3200);
    for (const n of NOMS) if (!vus.has(n)) { console.log('KO : image jamais demandée', n); ko++; }
    await p.evaluate(() => { const j = moteur.jeu, d = j.dessiner.bind(j); j.maj = () => { j.t += 0.016; }; j.update = j.maj; window.L0 = { soleil: 0.1, nuit: 0, couvert: 0 }; j.dessiner = c => { Object.assign(j, L0); d(c); }; });
    for (const [vue, l] of [['matin', { soleil: 0.1, nuit: 0, couvert: 0 }], ['soir', { soleil: 0.95, nuit: 0, couvert: 0 }], ['nuit', { soleil: 0.4, nuit: 0.4, couvert: 0 }], ['couvert', { soleil: 0.3, nuit: 0, couvert: 0.75 }]]) { await p.evaluate(l => { L0 = l; }, l); await p.waitForTimeout(250); await p.screenshot({ path: `${OUT}/${nom}-${vue}.jpg`, type: 'jpeg', quality: 86 }); }
    const ms = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = innerWidth * 2; c.height = innerHeight * 2; const g = c.getContext('2d'); g.scale(2, 2); const j = moteur.jeu; for (let k = 0; k < 3; k++) j.dessiner(g); g.getImageData(0, 0, 1, 1); const t = performance.now(); for (let k = 0; k < 20; k++) { j.dessiner(g); g.getImageData(0, 0, 1, 1); } return +((performance.now() - t) / 20).toFixed(1); });
    console.log(nom, 'images', vus.size, 'dessin', ms, 'ms (rendu logiciel) erreurs', JSON.stringify(err.slice(0, 3))); if (err.length) ko++; await p.close();
  }
  await b.close(); S.close(); console.log(ko ? 'ECHEC ' + ko : 'OK'); process.exit(ko ? 1 : 0);
})();
