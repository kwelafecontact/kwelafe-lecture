// Plaisir de jeu de « Blocs de kaz » mesuré par le Maître de jeu d'iakwfx, partie jouée par un joueur attentif (une pièce posée toutes les ~1,2 s).
// Usage : node tests/iakwfx-blocs-de-kaz.cjs [secondes=70] [paysage|portrait] [trankil|probleme] [suffixe]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), http = require('node:http');
const R = path.resolve(__dirname, '..'), SEC = +(process.argv[2] || 70), FORMAT = process.argv[3] || 'paysage', MODE = process.argv[4] || 'trankil', SUF = process.argv[5] ? '-' + process.argv[5] : '';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(R, 'public', decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) });
srv.listen(0, '127.0.0.1', async () => {
  const b = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push('PAGEERR ' + e.message.slice(0, 160)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/jeux-3d/blocs-de-kaz/index.html?debug`); 
  const clique = async txt => { const h = p.getByText(txt, { exact: false }).first(); if (await h.count() && await h.isVisible()) { await h.click({ timeout: 3000 }).catch(() => {}); return true } return false };
  await p.waitForTimeout(2500);
  for (let i = 0; i < 30 && !(await clique(MODE === 'trankil' ? 'Mi vé zoué trankil' : 'Mi rode problèm')); i++) await p.waitForTimeout(800);
  await p.waitForTimeout(1500); for (const t of ['Kaz en 3D']) await clique(t);
  await p.waitForFunction(() => window.__blocs, null, { timeout: 30000 }).catch(async () => { console.log('ERR', err, await p.evaluate(() => document.body.innerText.slice(0, 300))); process.exit(1) });
  await p.waitForTimeout(1500);
  const t0 = Date.now(); let coups = 0, fins = 0;
  while (Date.now() - t0 < SEC * 1000) {
    const r = await p.evaluate(() => { const B = window.__blocs; if (B.fini) return 'fini'; if (B.bloque) return false; B.autoCoup(); return true }).catch(() => null);
    if (r === true) coups++;
    if (r === 'fini') { fins++; await clique('Reprendre'); await clique('Kaz suivante'); }
    await clique('Kaz suivante'); await clique('Continuer');
    await p.waitForTimeout(r === true ? 900 : 500);
  }
  const rep = await p.evaluate(() => { const fx = window.__blocs.fx; if (!fx) return { erreur: 'fx absent' }; let m; try { m = fx.iakwfx({ jeu: 'blocs-de-kaz' }).maitre({ auto: true, journal: false }) } catch (e) { return { erreur: String(e) } }
    const q = m && m.rapport && m.rapport(); return q ? { plaisir: q.plaisir, verdict: q.verdict, insuf: q.mesureInsuffisante, comp: q.composantes.map(x => x.id + ' ' + x.note + (x.conseil ? ' | ' + x.conseil : '')) } : { erreur: 'pas de rapport' } });
  const etat = await p.evaluate(() => ({ kaz: window.__blocs.numeroKaz, fini: window.__blocs.fini }));
  const sortie = `Plaisir de jeu · blocs-de-kaz · ${MODE} · ${FORMAT} · ${SEC} s · ${new Date().toISOString()}\nPièces posées: ${coups} fins de partie: ${fins} kaz: ${etat.kaz}\n` + JSON.stringify(rep, null, 1) + '\nERREURS: ' + JSON.stringify(err.slice(0, 6));
  fs.mkdirSync(path.join(R, 'certification'), { recursive: true }); fs.writeFileSync(path.join(R, 'certification', `iakwfx-blocs-de-kaz-${MODE}-${FORMAT}${SUF}.txt`), sortie);
  console.log(sortie); await b.close(); srv.close(); process.exit(0);
});
