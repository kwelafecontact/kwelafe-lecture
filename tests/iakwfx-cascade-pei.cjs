// Plaisir de jeu de « Cascade Péi v2 » mesuré par le Maître de jeu d'iakwfx, partie jouée en vrais touchers.
// Usage : node tests/iakwfx-koup-kann.cjs [secondes=75] [paysage|portrait] [zen|classique] [suffixe]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('/home/claude/kwelafe-game-studio/tests/serveur-local.cjs');
const R = path.resolve(__dirname, '..'), SEC = +(process.argv[2] || 75), FORMAT = process.argv[3] || 'paysage', MODE = process.argv[4] || 'zen', SUF = process.argv[5] ? '-' + process.argv[5] : '';
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
(async () => {
  const S = await serveur(path.join(R, 'public')), b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push('PAGEERR ' + e.message.slice(0, 160)));
  await p.goto(S.url + 'jeux-3d/cascade-pei-v2/index.html?test&perf=0.6'); await p.waitForFunction(() => window.jeu, null, { timeout: 30000 });
  const tap = async (x, y) => { await p.touchscreen.tap(Math.max(2, Math.min(vp.width - 2, x)), Math.max(2, Math.min(vp.height - 2, y))) };
  const tapSel = async sel => { const h = await p.$(sel); if (!h || !(await h.isVisible())) return false; const bb = await h.boundingBox(); if (!bb) return false; await tap(bb.x + bb.width / 2, bb.y + bb.height / 2); return true };
  const cdp = await ctx.newCDPSession(p);
  const swipe = async (x1, y1, x2, y2) => { const pts = 8; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] }); for (let i = 1; i <= pts; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * i / pts, y: y1 + (y2 - y1) * i / pts }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) };
  await p.waitForTimeout(1500); await tapSel(MODE === 'zen' ? '#bJouer' : '#bDefi'); await p.waitForTimeout(900); await tapSel('#bAideOk'); await p.waitForTimeout(250);
  const t0 = Date.now(); let fin = 0, coups = 0, parEtat = {};
  while (Date.now() - t0 < SEC * 1000) {
    await p.waitForTimeout(220);
    const st = await p.evaluate(() => ({ mode: jeu.mode, etat: jeu.G && jeu.G.state, fin: jeu.G && jeu.G.fin })).catch(() => null); if (!st) continue;
    parEtat[st.mode + '/' + st.etat] = (parEtat[st.mode + '/' + st.etat] || 0) + 1;
    if (st.mode !== 'play') { fin++; for (const s of ['#bAideOk', '#bRejouer', '#bNivSuite', '#bSuivant', '#bMenu']) { if (s === '#bMenu') break; if (await tapSel(s)) { await p.waitForTimeout(600); break } } continue }
    if (st.fin || st.etat !== 'idle') continue;
    const m = await p.evaluate(() => { const c = jeu.trouveCoup(); return c ? { a: c[0], b: c[1], OX: jeu.OX, OY: jeu.OY, C: jeu.CELL } : null }); if (!m) { await p.evaluate(() => jeu.melange && jeu.melange()); continue }
    const cx = (c) => m.OX + m.C * (c + 0.5), cy = (r) => m.OY + m.C * (r + 0.5);
    await swipe(cx(m.a[0]), cy(m.a[1]), cx(m.b[0]), cy(m.b[1])); coups++;
  }
  const parPhase = { coups, etats: parEtat };
  const r = await p.evaluate(() => {
    const fx = KwFX._derniere; let m = null; try { m = fx.iakwfx({ jeu: 'cascade-pei' }).maitre({ auto: true, journal: false }) } catch (e) { return { erreur: String(e) } }
    const q = m && m.rapport && m.rapport(); return q ? { plaisir: q.plaisir, naturel: q.plaisirNaturel, verdict: q.verdict, insuf: q.mesureInsuffisante, comp: q.composantes.map(x => x.id + ' ' + x.note) } : { erreur: 'pas de rapport' }
  });
  const sortie = `Plaisir de jeu · cascade-pei-v2 · ${MODE} · ${FORMAT} · ${SEC} s jouées · ${new Date().toISOString()}\nBilan: ${JSON.stringify(parPhase)} parties finies: ${fin}\n` + JSON.stringify(r, null, 1) + (err.length ? '\n' + err.join('\n') : '\nAucune erreur de page');
  fs.mkdirSync(path.join(R, 'certification'), { recursive: true }); fs.writeFileSync(path.join(R, 'certification', `iakwfx-cascade-pei-${MODE}-${FORMAT}${SUF}.txt`), sortie);
  console.log(sortie); await b.close(); S.fermer(); process.exit(0);
})();
