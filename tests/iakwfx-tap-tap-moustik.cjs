// Tap tap moustik : partie jouée par un robot qui touche vraiment les moustiques et vide les gîtes pleins, plaisir mesuré par le Maître d'iakwfx,
// captures portrait/paysage (aucun chevauchement à vérifier à l'œil), letchi précieux touché pour de vrai.
// Usage : node tests/banc-coulee/construire.cjs && node tests/iakwfx-tap-tap-moustik.cjs [secondes=60] [paysage|portrait] [trankil|probleme] [niveau=1]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./banc-coulee/serveur.cjs');
const R = path.resolve(__dirname, '..'), SEC = +(process.argv[2] || 60), FORMAT = process.argv[3] || 'paysage', MODE = process.argv[4] || 'trankil', N0 = +(process.argv[5] || 1);
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
(async () => {
  const S = await serveur(path.join(R, 'public'));
  const b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push('PAGEERR ' + e.message.slice(0, 160)));
  await p.goto(S.url + 'banc.html?jeu=tap-tap-moustik'); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
  const cdp = await ctx.newCDPSession(p);
  let dx = 0, dy = 0; const toucher = async (x0, y0) => { const x = x0 + dx, y = y0 + dy; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  let niv = N0, parties = 0, gagnees = 0, taps = 0, vides = 0, lt = 0; const lancer = async () => { await p.evaluate(([n, m]) => moteur.lancer(n, m, false), [niv, MODE]); await p.waitForTimeout(1800); };
  await p.waitForTimeout(1200); await lancer();
  { const r0 = await p.evaluate(() => ({ x: (innerWidth - moteur.jeu.L) / 2, y: innerHeight - moteur.jeu.H })); dx = r0.x; dy = r0.y; }
  const dir = `/tmp/captures-moustik`; fs.mkdirSync(dir, { recursive: true }); await p.screenshot({ path: `${dir}/niv${niv}-${FORMAT}-${MODE}.png` });
  const t0 = Date.now(); let vu = false;
  while (Date.now() - t0 < SEC * 1000) {
    await p.waitForTimeout(120);
    const g = await p.evaluate(() => { const j = moteur.jeu; if (!j) return null; return { fini: j.fini, lt: j.lt && { x: j.lt.x, y: j.lt.y }, m: j.moustiques.filter(m => !m.mort && !m.sort && m.x > 34 && m.x < j.L - 34 && m.y > 6).map(m => ({ x: m.x, y: m.y })), g: j.gites.filter(x => x.eau > 0.3).map(x => ({ x: x.x, y: x.y - 14 })), pluie: j.pluieT > 0 }; });
    if (!g) continue;
    if (g.pluie && !vu) { vu = true; await p.screenshot({ path: `${dir}/pluie-${FORMAT}-${MODE}.png` }); }
    if (g.fini) { parties++; await p.waitForTimeout(3600); const fin = await p.evaluate(() => window.__fin).catch(() => null); if (fin && fin.gagne) { gagnees++; niv = Math.min(150, niv + 1); } await lancer(); continue; }
    if (g.lt) { await toucher(g.lt.x, g.lt.y); lt++; continue; }
    // les gîtes pleins d'abord quand un moustique n'est pas tout près de la kaz, sinon le moustique le plus bas
    if (g.g.length && (g.m.length < 2 || Math.random() < 0.4)) { const c = g.g[0]; await toucher(c.x, c.y); vides++; continue; }
    if (g.m.length) { const c = g.m.sort((a, z) => z.y - a.y)[0]; await toucher(c.x, c.y); taps++; }
  }
  // letchi précieux : on le fait apparaître pour de vrai et on le touche
  await lancer(); await p.evaluate(() => moteur.jeu.lancerLetchi()); await p.waitForTimeout(400);
  await p.screenshot({ path: `${dir}/letchi-${FORMAT}-${MODE}.png` });
  const pos = await p.evaluate(() => ({ x: moteur.jeu.lt.x, y: moteur.jeu.lt.y })); await toucher(pos.x, pos.y); await p.waitForTimeout(500);
  const pris = await p.evaluate(() => moteur.jeu.ltPris); await p.screenshot({ path: `${dir}/niv${niv}-${FORMAT}-${MODE}-fin.png` });
  const r = await p.evaluate(() => {
    const fx = KwFX._derniere; let m = null; try { m = fx.iakwfx({ jeu: 'tap-tap-moustik' }).maitre({ auto: true, journal: false }) } catch (e) { return { erreur: String(e) } }
    const q = m && m.rapport && m.rapport(); return q ? { plaisir: q.plaisir, naturel: q.plaisirNaturel, verdict: q.verdict, insuf: q.mesureInsuffisante, comp: q.composantes.map(x => x.id + ' ' + x.note), faib: q.faiblesses } : { erreur: 'pas de rapport' };
  });
  const sortie = `Plaisir de jeu · tap-tap-moustik · ${MODE} · ${FORMAT} · ${SEC} s jouées · ${new Date().toISOString()}\nBilan: ${JSON.stringify({ taps, vides, parties, gagnees, niveau: niv, letchiPris: pris })}\n` + JSON.stringify(r, null, 1) + '\nErreurs de page : ' + (err.length ? err.join(' | ') : 'aucune') + '\n';
  fs.mkdirSync(path.join(R, 'certification'), { recursive: true }); fs.writeFileSync(path.join(R, 'certification', `iakwfx-tap-tap-moustik-${MODE}-${FORMAT}.txt`), sortie);
  console.log(sortie); await b.close(); S.close(); process.exit(0);
})();
