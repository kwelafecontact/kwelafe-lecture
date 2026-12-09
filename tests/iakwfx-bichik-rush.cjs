// Plaisir de jeu de « Bichik Rush v2 » mesuré par le Maître de jeu d'iakwfx, partie jouée en vrais glissés (le joueur automatique fauche les bancs).
// Usage : node tests/iakwfx-bichik-rush.cjs [secondes=75] [paysage|portrait] [zen|classique] [suffixe]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./serveur-local.cjs');
const R = path.resolve(__dirname, '..'), SEC = +(process.argv[2] || 75), FORMAT = process.argv[3] || 'paysage', MODE = process.argv[4] || 'zen', SUF = process.argv[5] ? '-' + process.argv[5] : '';
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
(async () => {
  const S = await serveur(path.join(R, 'public')), b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push('PAGEERR ' + e.message.slice(0, 160)));
  await p.goto(S.url + 'jeux-3d/bichik-rush-v2/index.html?test'); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
  const tap = async (x, y) => { await p.touchscreen.tap(Math.max(2, Math.min(vp.width - 2, x)), Math.max(2, Math.min(vp.height - 2, y))) };
  const tapSel = async sel => { const h = await p.$(sel); if (!h || !(await h.isVisible())) return false; const bb = await h.boundingBox(); if (!bb) return false; await tap(bb.x + bb.width / 2, bb.y + bb.height / 2); return true };
  const cdp = await ctx.newCDPSession(p);
  const swipe = async (x1, y1, x2, y2) => { const pts = 4; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] }); for (let i = 1; i <= pts; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * i / pts, y: y1 + (y2 - y1) * i / pts }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) };
  await tapSel(MODE === 'zen' ? '#jouerZen' : '#jouer'); await p.waitForTimeout(900);
  const t0 = Date.now(); let fin = 0, parPhase = {};
  while (Date.now() - t0 < SEC * 1000) {
    await p.waitForTimeout(60);
    const st = await p.evaluate(() => ({ etat: jeu.etat, phase: jeu.phase, h: innerHeight, w: innerWidth, vh: jeu.viewH, vw: jeu.viewW, bancs: jeu.bancs.filter(b => !b.fini).map(b => ({ x: b.x, y: b.y })) })).catch(() => null); if (!st) continue;
    parPhase[st.phase] = (parPhase[st.phase] || 0) + 1;
    if (st.etat === 'fin') { fin++; if (await tapSel('#rejouer')) await p.waitForTimeout(700); continue }
    if (st.etat !== 'jeu') { await tapSel(MODE === 'zen' ? '#jouerZen' : '#jouer'); continue }
    for (const bc of st.bancs.slice(0, 2)) { const sy = st.h * (0.5 - bc.y / st.vh), sx = st.w * (0.5 + bc.x / st.vw); if (sy < 40 || sy > st.h - 40) continue; await swipe(sx - 70, sy - 8, sx + 70, sy + 8); await swipe(sx + 70, sy + 8, sx - 70, sy - 8); }
    if (st.phase === 'accalmie') await tapSel('#rond');
  }
  const r = await p.evaluate(() => {
    const fx = KwFX._derniere; let m = null; try { m = fx.iakwfx({ jeu: 'bichik-rush' }).maitre({ auto: true, journal: false }) } catch (e) { return { erreur: String(e) } }
    const q = m && m.rapport && m.rapport(); return q ? { plaisir: q.plaisir, naturel: q.plaisirNaturel, verdict: q.verdict, mes: q.mesures && { act: q.mesures.actifMs, ent: q.mesures.entrees, rpm: q.mesures.recompensesParMin, prem: q.mesures.premiereRecompenseMs, silence: q.mesures.plusLongSilenceMs, vari: q.mesures.varietes, serie: q.mesures.meilleureSerie }, insuf: q.mesureInsuffisante, comp: q.composantes.map(x => x.id + ' ' + x.note) } : { erreur: 'pas de rapport' }
  });
  const sortie = `Plaisir de jeu · bichik-rush-v2 · ${MODE} · ${FORMAT} · ${SEC} s jouées · ${new Date().toISOString()}\nPhases vues: ${JSON.stringify(parPhase)} parties finies: ${fin}\n` + JSON.stringify(r, null, 1) + (err.length ? '\n' + err.join('\n') : '\nAucune erreur de page');
  fs.mkdirSync(path.join(R, 'certification'), { recursive: true }); fs.writeFileSync(path.join(R, 'certification', `iakwfx-bichik-rush-${MODE}-${FORMAT}${SUF}.txt`), sortie);
  console.log(sortie); await b.close(); S.fermer(); process.exit(0);
})();
