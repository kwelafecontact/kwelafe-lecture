// Mon potager péi : les outils, l'épouvantail, le filet, la graine et la pousse, avec la terre dans tous ses états (herbes, dure, grattée, meuble, trou, graine, rebouchée, paillée, arrosée, fatiguée), paysage et portrait.
// Usage : node tests/banc-coulee/construire.cjs && node tests/captures-potager-outils.cjs [sortie]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./banc-coulee/serveur.cjs');
const R = path.resolve(__dirname, '..'), OUT = process.argv[2] || '/tmp/potager-outils', NOMS = fs.readdirSync(path.join(R, 'public/jeux/potager/outils')); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const S = await serveur(path.join(R, 'public')), b = await pw.chromium.launch({ args: ['--no-sandbox'], ...(fs.existsSync('/usr/bin/google-chrome') ? { executablePath: '/usr/bin/google-chrome' } : {}) }); let ko = 0;
  for (const [nom, vp] of [['paysage', { width: 1024, height: 700 }], ['portrait', { width: 390, height: 780 }]]) {
    const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2 })).newPage(), err = [], vus = new Set();
    p.on('pageerror', e => err.push(e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) err.push(r.status() + ' ' + r.url()); const m = /potager\/outils\/(.*)$/.exec(r.url()); if (m && r.ok()) vus.add(m[1]); });
    await p.goto(S.url + 'banc.html?jeu=potager-pei'); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 }); await p.evaluate(() => moteur.lancer(60, 'trankil', false)); await p.waitForTimeout(2500);
    for (const n of NOMS) if (!vus.has(n)) { console.log('KO : image jamais demandée', n); ko++; }
    await p.screenshot({ path: `${OUT}/${nom}-herbes.png` });
    const mesure = () => p.evaluate(() => { const c = document.createElement('canvas'); c.width = innerWidth * 2; c.height = innerHeight * 2; const g = c.getContext('2d'); g.scale(2, 2); const j = moteur.jeu; for (let k = 0; k < 3; k++) j.dessiner(g); g.getImageData(0, 0, 1, 1); const t = performance.now(); for (let k = 0; k < 20; k++) { j.dessiner(g); g.getImageData(0, 0, 1, 1); } return +((performance.now() - t) / 20).toFixed(1); }), h = await mesure();
    await p.evaluate(() => {
      const j = moteur.jeu, d = j.dessiner.bind(j), C = j.cases, m = (i, o) => Object.assign(C[i], { tfPret: false, tf: [], herbette: 0, eau: 0.6, crop: 0, age: 0.5, fat: '' }, o); j.maj = () => { j.t += 0.016; }; j.update = j.maj;
      const n = Math.round(Math.sqrt(26 * 26)), gr = Array(26 * 26).fill(0);
      m(1, { e: 'dure' }); m(3, { e: 'pousse', filet: true, age: 0.6, crop: 1 }); m(4, { e: 'meuble', fo: 1 }); m(5, { e: 'trou' }); m(6, { e: 'semee', reb: 0 }); m(7, { e: 'semee', reb: 0.5 }); m(8, { e: 'graine', eau: 0.9 }); m(9, { e: 'graine', eau: 0, germe: 1.4 }); m(10, { e: 'pousse', paille: true, age: 0.6, crop: 1 }); m(11, { e: 'pousse', filet: true, fat: 'fatigue', age: 0.5, crop: 3 }); if (C[12]) { m(12, { e: 'meuble', herbette: 1 }); m(13, { e: 'mur', paille: true, crop: 7, age: 1 }); }
      C[2] && Object.assign(C[2], { e: 'dure', tf: [], tfPret: false });
      j.epouv = 10; j.oiseau = { x: j.L * 0.45, y: j.H * 0.09, t: 0.2 }; j.dessiner = c => { if (j.oiseau) j.oiseau.x = j.L * 0.45; j.nuit = 0; d(c); }; window.__gratte = () => { const z = j.caseZone(2); for (let k = 0; k < 3; k++) j.gratterSurface(2, { x: z.x, y: z.y + z.h * (0.2 + k * 0.2) }, { x: z.x + z.w * 0.7, y: z.y + z.h * (0.25 + k * 0.2) }, false); }; __gratte();
    });
    await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/${nom}-etats.png` });
    await p.evaluate(() => { const j = moteur.jeu, z = j.caseZone(0); j.maj = () => {}; j.desherber(0, { x: z.x, y: z.y + z.h * 0.45 }, { x: z.x + z.w, y: z.y + z.h * 0.5 }, false); for (const m of j.miettes) { m.t += 0.2; m.x += m.vx * 0.2; m.y += m.vy * 0.2; m.rot += m.vr * 0.2; } });
    await p.waitForTimeout(60); await p.screenshot({ path: `${OUT}/${nom}-arrache.png` });
    console.log(nom, 'images', vus.size, 'dessin, toutes les herbes', h, 'ms, tous les états', await mesure(), 'ms (rendu logiciel)', 'erreurs', JSON.stringify(err.slice(0, 4))); if (err.length) ko++;
  }
  await b.close(); S.close(); console.log(ko ? 'ECHEC ' + ko : 'OK'); process.exit(ko ? 1 : 0);
})();
