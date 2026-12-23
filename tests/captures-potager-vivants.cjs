// Mon potager péi : le merle Maurice (vol, posé, qui picore), le ver, les pucerons, la coccinelle et le décor de nuit, dans le vrai jeu.
// Usage : node tests/banc-coulee/construire.cjs && node tests/captures-potager-vivants.cjs [sortie]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./banc-coulee/serveur.cjs');
const R = path.resolve(__dirname, '..'), OUT = process.argv[2] || '/tmp/potager-vivants'; fs.mkdirSync(OUT, { recursive: true });
const NOMS = fs.readdirSync(path.join(R, 'public/jeux/potager/vivant'));
(async () => {
  const S = await serveur(path.join(R, 'public')), b = await pw.chromium.launch({ args: ['--no-sandbox'], ...(fs.existsSync('/usr/bin/google-chrome') ? { executablePath: '/usr/bin/google-chrome' } : {}) }); let ko = 0;
  for (const [nom, vp] of [['paysage', { width: 1024, height: 700 }], ['portrait', { width: 390, height: 780 }]]) {
    const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2 })).newPage(), err = [], vus = new Set();
    p.on('pageerror', e => err.push(e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) err.push(r.status() + ' ' + r.url()); const m = /vivant\/(.*)$/.exec(r.url()); if (m && r.ok()) vus.add(m[1]); });
    await p.goto(S.url + 'banc.html?jeu=potager-pei'); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
    await p.evaluate(() => moteur.lancer(12, 'trankil', false)); await p.waitForTimeout(2000);
    for (const n of NOMS) if (!vus.has(n)) { console.log('KO : image jamais demandée', n); ko++; }
    for (const [vue, pose, nuit] of [['vol', 'vol', 0], ['pique', 'pique', 0], ['nuit', 'pose', 0.4]]) {
      await p.evaluate(([pose, nuit]) => {
        const j = moteur.jeu; j.maj = () => { j.t += 0.016; }; j.update = j.maj; j.nuit = nuit;
        const d = j.dessiner.bind(j); if (!j.__d) j.__d = d;
        for (let i = 0; i < 6; i++) Object.assign(j.cases[i], { e: 'pousse', crop: i % 5, age: 0.3 + i * 0.1, eau: 0.7 }); 
        const z = j.caseZone(2), z4 = j.caseZone(4), s = j.tailleMerle();
        j.dessiner = c => { j.nuit = nuit; j.cases[1].pucerons = 5; j.cases[0].pucerons = 5; j.merle = { x: z.x + z.w * 0.3, y: z.y + z.h * 0.86 - s * 0.52 - (pose === 'vol' ? 60 : 0), tx: 0, ty: 0, ph: pose, t: 0, cible: 2, dir: 1, coups: 0, pk: 0.7, vu: 0 }; j.vers = [{ x: z4.x + z4.w * 0.8, y: z4.y + z4.h * 0.9, t: 1.5, vie: 3.4, sens: 1 }]; const z1 = j.caseZone(3); j.cocc = { x: z1.x + z1.w * 0.5, y: z1.y + 10, tx: 0, ty: 0, ph: pose === 'vol' ? 'arrive' : 'attend', t: 0, cible: 3, ang: 0.3 }; j.__d(c); };
      }, [pose, nuit]);
      await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${nom}-${vue}.png` });
    }
    console.log(nom, 'images', vus.size, 'erreurs', JSON.stringify(err.slice(0, 4))); if (err.length) ko++;
  }
  await b.close(); S.close(); console.log(ko ? 'ECHEC ' + ko : 'OK'); process.exit(ko ? 1 : 0);
})();
