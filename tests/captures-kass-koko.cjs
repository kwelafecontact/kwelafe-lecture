// Captures de Kass Koko (menu, jeu, accalmie avec respiration) en paysage et portrait : node tests/captures-kass-koko.cjs [sortie]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), http = require('node:http');
const R = path.resolve(__dirname, '..'), OUT = process.argv[2] || '/tmp/kk'; fs.mkdirSync(OUT, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(R, 'public', decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) });
srv.listen(0, '127.0.0.1', async () => {
  const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [nom, vp] of [['paysage', { width: 844, height: 390 }], ['portrait', { width: 390, height: 780 }]]) {
    const c = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(e.message));
    await p.goto(`http://127.0.0.1:${srv.address().port}/jeux-3d/kass-koko-v2/index.html?test`); await p.waitForFunction(() => window.PRET, null, { timeout: 40000 });
    await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}/${nom}-menu.png` });
    await p.tap('#jouerZen'); await p.waitForTimeout(7000); await p.screenshot({ path: `${OUT}/${nom}-jeu.png` });
    await p.evaluate(() => jeu.finDeNiveau()); await p.waitForTimeout(5200); await p.screenshot({ path: `${OUT}/${nom}-accalmie.png` });
    console.log(nom, 'erreurs:', JSON.stringify(err.slice(0, 4))); await c.close();
  }
  await b.close(); srv.close(); process.exit(0);
});
