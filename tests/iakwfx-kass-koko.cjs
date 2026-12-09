// Plaisir de jeu de « Kass Koko » mesuré par le Maître de jeu d'iakwfx, partie jouée en vrais gestes.
// Usage : node tests/iakwfx-kass-koko.cjs [secondes=75] [paysage|portrait] [zen|classique] [suffixe]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), http = require('node:http');
const R = path.resolve(__dirname, '..'), SEC = +(process.argv[2] || 75), FORMAT = process.argv[3] || 'paysage', MODE = process.argv[4] || 'zen', SUF = process.argv[5] ? '-' + process.argv[5] : '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
function serveur(dir) { return new Promise(ok => { const s = http.createServer((q, r) => { let f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); return r.end() } fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) }); s.listen(0, '127.0.0.1', () => ok({ url: 'http://127.0.0.1:' + s.address().port + '/', fermer: () => s.close() })) }) }
(async () => {
  const S = await serveur(path.join(R, 'public')), b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: +(process.env.DSF || 1) }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push('PAGEERR ' + e.message.slice(0, 160))); p.on('console', m => { if (m.type() === 'error') err.push('CONSOLE ' + m.text().slice(0, 140)) });
  await p.goto(S.url + 'jeux-3d/kass-koko-v2/index.html?test'); await p.waitForFunction(() => window.PRET, null, { timeout: 40000 });
  const cdp = await ctx.newCDPSession(p);
  const swipe = async (x1, y1, x2, y2) => { const n = 8; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] }); for (let i = 1; i <= n; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * i / n, y: y1 + (y2 - y1) * i / n }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) };
  const tapSel = async sel => { const h = await p.$(sel); if (!h || !(await h.isVisible())) return false; const bb = await h.boundingBox(); if (!bb) return false; await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); return true };
  await tapSel(MODE === 'zen' ? '#jouerZen' : '#jouer'); await p.waitForTimeout(1200);
  // le « joueur » tourne dans la page (toutes les 40 ms) : il tranche les cocos dès qu'ils sont à portée, comme un joueur attentif
  await p.evaluate(() => { window.__bot = { n: 0 }; window.__botId = setInterval(() => { if (jeu.etat !== 'jeu') return; let k = 0; for (const c of jeu.cocos.slice()) { if (!c.vivant || c.t === 'pourri') continue; const s = jeu.toScreen(c.obj.position); if (s.x < (innerWidth > innerHeight ? 150 : 30) || s.x > innerWidth - (innerWidth > innerHeight ? 150 : 90) || s.y < 90 || s.y > innerHeight - 50) continue;
    document.getElementById('gl').dispatchEvent(new PointerEvent('pointerdown', { clientX: s.x - 60, clientY: s.y + 20, bubbles: true })); jeu.trancher({ x: s.x - 60, y: s.y + 20 }, { x: s.x + 60, y: s.y - 20 }); window.__bot.n++; if (++k >= 2) break; } }, 40); });
  const t0 = Date.now(); let fin = 0;
  while (Date.now() - t0 < SEC * 1000) { await p.waitForTimeout(500); const e = await p.evaluate(() => jeu.etat).catch(() => null); if (e === 'fin') { fin++; if (await tapSel('#rejouer')) await p.waitForTimeout(800); } }
  const coupes = await p.evaluate(() => window.__bot.n);
  const r = await p.evaluate(() => { const fx = window.jeu && jeu.fx; if (!fx) return { erreur: 'KwFX._derniere absent' }; let m; try { m = fx.iakwfx({ jeu: 'kass-koko' }).maitre({ auto: true, journal: false }) } catch (e) { return { erreur: String(e) } }
    const q = m && m.rapport && m.rapport(); return q ? { plaisir: q.plaisir, naturel: q.plaisirNaturel, verdict: q.verdict, insuf: q.mesureInsuffisante, comp: q.composantes.map(x => x.id + ' ' + x.note + (x.conseil ? ' | ' + x.conseil : '')) } : { erreur: 'pas de rapport' } });
  const sortie = `Plaisir de jeu · kass-koko · ${MODE} · ${FORMAT} · ${SEC} s · ${new Date().toISOString()}\nParties finies: ${fin} gestes: ${coupes}\n` + JSON.stringify(r, null, 1) + '\nERREURS: ' + JSON.stringify(err.slice(0, 8));
  fs.mkdirSync(path.join(R, 'certification'), { recursive: true }); fs.writeFileSync(path.join(R, 'certification', `iakwfx-kass-koko-${MODE}-${FORMAT}${SUF}.txt`), sortie);
  console.log(sortie); await b.close(); S.fermer(); process.exit(0);
})();
