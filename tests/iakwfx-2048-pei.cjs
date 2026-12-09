// Plaisir de jeu de « 2048 péi » mesuré par le Maître de jeu d'iakwfx (banc autonome tests/banc-2d), partie jouée en vrais glissés.
// Usage : node tests/banc-2048/construire.cjs && node tests/iakwfx-2048-pei.cjs [secondes=60] [paysage|portrait] [zen|classique] [suffixe]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./banc-2048/serveur.cjs');
const R = path.resolve(__dirname, '..'), SEC = +(process.argv[2] || 60), FORMAT = process.argv[3] || 'paysage', MODE = process.argv[4] || 'zen', SUF = process.argv[5] ? '-' + process.argv[5] : '';
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
(async () => {
  const S = await serveur(path.join(R, 'public')), b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push('PAGEERR ' + e.message.slice(0, 160)));
  await p.goto(S.url + 'banc.html?jeu=2048-pei'); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
  const cdp = await ctx.newCDPSession(p);
  const swipe = async (x1, y1, x2, y2) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] }); for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * i / 6, y: y1 + (y2 - y1) * i / 6 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const mode = MODE === 'zen' ? 'trankil' : 'probleme';
  let niv = 1, parties = 0, coups = 0, k = 0;
  await p.waitForTimeout(1200); await p.evaluate(([n, m]) => moteur.lancer(n, m, false), [niv, mode]); await p.waitForTimeout(500);
  const SENS = [[-1, 0], [0, 1], [-1, 0], [0, 1], [1, 0], [0, -1]];
  const t0 = Date.now();
  while (Date.now() - t0 < SEC * 1000) {
    await p.waitForTimeout(160);
    const g = await p.evaluate(() => { const j = moteur.jeu; return j ? { fini: j.fini, ox: j.ox, oy: j.oy, cell: j.cell, N: j.N, choix: j.choix && j.choix.ouvert } : null; }).catch(() => null); if (!g) continue;
    if (g.fini) { parties++; niv = Math.min(150, niv + 1); await p.waitForTimeout(900); await p.evaluate(([n, m]) => moteur.lancer(n, m, false), [niv, mode]); await p.waitForTimeout(1500); continue; }
    if (g.choix) { await p.evaluate(() => { const c = moteur.jeu.choix; c.ouvert = false; }).catch(() => {}); continue; }
    const cx = g.ox + g.cell * g.N / 2, cy = g.oy + g.cell * g.N / 2, d = g.cell * 1.1;
    const [dx, dy] = SENS[(k++ + (Math.random() < 0.25 ? 1 : 0)) % SENS.length];
    await swipe(cx - dx * d, cy - dy * d, cx + dx * d, cy + dy * d); coups++;
  }
  const r = await p.evaluate(() => {
    const fx = KwFX._derniere; let m = null; try { m = fx.iakwfx({ jeu: '2048-pei' }).maitre({ auto: true, journal: false }) } catch (e) { return { erreur: String(e) } }
    const q = m && m.rapport && m.rapport(); return q ? { plaisir: q.plaisir, naturel: q.plaisirNaturel, verdict: q.verdict, insuf: q.mesureInsuffisante, comp: q.composantes.map(x => x.id + ' ' + x.note) } : { erreur: 'pas de rapport' };
  });
  const sortie = `Plaisir de jeu · 2048-pei · ${MODE} · ${FORMAT} · ${SEC} s jouées · ${new Date().toISOString()}\nBilan: ${JSON.stringify({ coups, parties, niveau: niv })}\n` + JSON.stringify(r, null, 1) + '\n' + (err.length ? err.join('\n') : 'Aucune erreur de page') + '\n';
  fs.mkdirSync(path.join(R, 'certification'), { recursive: true }); fs.writeFileSync(path.join(R, 'certification', `iakwfx-2048-pei-${MODE}-${FORMAT}${SUF}.txt`), sortie);
  console.log(sortie); await b.close(); S.close(); process.exit(0);
})();
