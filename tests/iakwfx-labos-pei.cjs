// Plaisir de jeu des « Labos péi » mesuré par le Maître de jeu d'iakwfx : un joueur curieux touche curseurs, boutons, onglets et cartes « Pourquoi ? ».
// Usage : node tests/iakwfx-labos-pei.cjs [labo=geranium] [secondes=60] [paysage|portrait] [suffixe]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), http = require('node:http');
const R = path.resolve(__dirname, '..'), LAB = process.argv[2] || 'geranium', SEC = +(process.argv[3] || 60), FORMAT = process.argv[4] || 'paysage', SUF = process.argv[5] ? '-' + process.argv[5] : '';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(R, 'public', decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) });
srv.listen(0, '127.0.0.1', async () => {
  const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push('PAGEERR ' + e.message.slice(0, 160)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/jeux-3d/labos-pei/${LAB}.html`);
  await p.waitForTimeout(3000);
  const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < SEC * 1000) {
    n++;
    await p.evaluate((n) => {
      const vis = e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden' };
      const curs = [...document.querySelectorAll('.volet.on input[type=range]')].filter(vis);
      const bt = [...document.querySelectorAll('.volet.on button:not([disabled]), .onglets button, .carte > button')].filter(vis);
      const k = Math.random() < 0.4 ? 0 : 1;
      if (k === 0 && curs.length) { const i = curs[(n >> 2) % curs.length]; const lo = +i.min, hi = +i.max; i.value = lo + (hi - lo) * (0.2 + 0.6 * Math.abs(Math.sin(n))); i.dispatchEvent(new Event('input', { bubbles: true })) }
      else if (bt.length) { const c = bt[(n * 7) % bt.length]; c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); c.click() }
    }, n).catch(() => {});
    await p.waitForTimeout(600 + Math.random() * 900);
  }
  const rep = await p.evaluate((lab) => { const L = window.Labo; if (!L || !L.ia) return { erreur: 'ia absente' }; const m = L.ia.maitre({ auto: true, journal: false, sans: ['barreObjectif'] }); const q = m && m.rapport && m.rapport(); return q ? { plaisir: q.plaisir, verdict: q.verdict, insuf: q.mesureInsuffisante, naturel: q.naturel && q.naturel.plaisir, appliques: q.appliques, mesures: q.mesures, comp: q.composantes.map(x => x.id + ' ' + x.note + (x.conseil ? ' | ' + x.conseil : '')) } : { erreur: 'pas de rapport' } }, LAB).catch(e => ({ erreur: String(e) }));
  const sortie = `Plaisir de jeu · labo-${LAB} · ${FORMAT} · ${SEC} s · ${new Date().toISOString()}\nActions: ${n}\n` + JSON.stringify(rep, null, 1) + '\nErreurs: ' + JSON.stringify(err) + '\n';
  fs.mkdirSync(path.join(R, 'certification'), { recursive: true }); fs.writeFileSync(path.join(R, 'certification', `iakwfx-labos-${LAB}-${FORMAT}${SUF}.txt`), sortie);
  console.log(sortie); await b.close(); srv.close(); process.exit(0);
});
