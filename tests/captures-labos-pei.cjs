// Captures des Labos péi en paysage et en portrait. Usage : node tests/captures-labos-pei.cjs <dossier> [labos...]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), http = require('node:http');
const R = path.resolve(__dirname, '..'), OUT = process.argv[2] || '/tmp/lp', LABS = process.argv.slice(3).length ? process.argv.slice(3) : ['index', 'geranium', 'sel', 'chocolat'];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const f = path.join(R, 'public', decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) });
srv.listen(0, '127.0.0.1', async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const [nom, vp] of [['paysage', { width: 844, height: 390 }], ['portrait', { width: 390, height: 780 }]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message.slice(0, 120)));
    for (const l of LABS) { await p.goto(`http://127.0.0.1:${srv.address().port}/jeux-3d/labos-pei/${l}.html`); await p.waitForTimeout(2200); await p.screenshot({ path: path.join(OUT, `${l}-${nom}.png`) }); }
    console.log(nom, 'erreurs:', err);
  }
  await b.close(); srv.close(); process.exit(0);
});
