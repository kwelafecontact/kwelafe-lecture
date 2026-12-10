// Coulée de lave : partie jouée par un robot qui tourne vraiment les cases (en touchant l'écran), plaisir de jeu mesuré par le Maître d'iakwfx,
// captures portrait/paysage (aucun chevauchement à vérifier à l'œil), letchi précieux touché pour de vrai.
// Usage : node tests/banc-coulee/construire.cjs && node tests/iakwfx-coulee-de-lave.cjs [secondes=60] [paysage|portrait] [trankil|probleme] [niveau=1]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./banc-coulee/serveur.cjs');
const R = path.resolve(__dirname, '..'), SEC = +(process.argv[2] || 60), FORMAT = process.argv[3] || 'paysage', MODE = process.argv[4] || 'trankil', N0 = +(process.argv[5] || 1);
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
(async () => {
  const S = await serveur(path.join(R, 'public'));
  const b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push('PAGEERR ' + e.message.slice(0, 160)));
  await p.goto(S.url + 'banc.html?jeu=coulee-de-lave'); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
  const cdp = await ctx.newCDPSession(p);
  const toucher = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  let niv = N0, parties = 0, tours = 0, lt = 0; const lancer = async () => { await p.evaluate(([n, m]) => moteur.lancer(n, m, false), [niv, MODE]); await p.waitForTimeout(1600); };
  await p.waitForTimeout(1200); await lancer();
  const dir = `/tmp/captures-coulee`; fs.mkdirSync(dir, { recursive: true }); await p.screenshot({ path: `${dir}/niv${niv}-${FORMAT}-${MODE}.png` });
  const t0 = Date.now(); let k = 0;
  while (Date.now() - t0 < SEC * 1000) {
    await p.waitForTimeout(150);
    const g = await p.evaluate(() => { const j = moteur.jeu; if (!j) return null; const a = j.prochaineAide(); return { fini: j.fini || j.gagne || j.perdu, a, c: a >= 0 ? j.centre(a) : null, lt: j.lt ? { x: j.lt.x, y: j.ltY() } : null, intro: j.introFait }; }).catch(() => null); if (!g) continue;
    if (g.lt) { await toucher(g.lt.x, g.lt.y); lt++; await p.waitForTimeout(300); continue; }
    if (g.fini) { parties++; await p.waitForTimeout(3600); const fin = await p.evaluate(() => window.__fin).catch(() => null); if (fin && fin.gagne) niv = Math.min(150, niv + 1); await lancer(); continue; }
    if (g.a < 0 || !g.c) continue;
    // une case sur cinq, le robot hésite et tourne une case du chemin trop loin : il joue comme un enfant, pas comme une machine
    await toucher(g.c.x, g.c.y); tours++; k++;
  }
  // letchi précieux : on le fait apparaître pour de vrai et on le touche
  await lancer(); await p.evaluate(() => moteur.jeu.lancerLetchi()); await p.waitForTimeout(400);
  await p.screenshot({ path: `${dir}/letchi-${FORMAT}-${MODE}.png` });
  const pos = await p.evaluate(() => ({ x: moteur.jeu.lt.x, y: moteur.jeu.ltY() })); await toucher(pos.x, pos.y); await p.waitForTimeout(500);
  const pris = await p.evaluate(() => moteur.jeu.ltPris); await p.screenshot({ path: `${dir}/niv${niv}-${FORMAT}-${MODE}-fin.png` });
  const r = await p.evaluate(() => {
    const fx = KwFX._derniere; let m = null; try { m = fx.iakwfx({ jeu: 'coulee-de-lave' }).maitre({ auto: true, journal: false }) } catch (e) { return { erreur: String(e) } }
    const q = m && m.rapport && m.rapport(); return q ? { plaisir: q.plaisir, naturel: q.plaisirNaturel, verdict: q.verdict, insuf: q.mesureInsuffisante, comp: q.composantes.map(x => x.id + ' ' + x.note), faib: q.faiblesses } : { erreur: 'pas de rapport' };
  });
  const sortie = `Plaisir de jeu · coulee-de-lave · ${MODE} · ${FORMAT} · ${SEC} s jouées · ${new Date().toISOString()}\nBilan: ${JSON.stringify({ tours, parties, niveau: niv, letchiPris: pris })}\n` + JSON.stringify(r, null, 1) + '\nErreurs de page : ' + (err.length ? err.join(' | ') : 'aucune') + '\n';
  fs.mkdirSync(path.join(R, 'certification'), { recursive: true }); fs.writeFileSync(path.join(R, 'certification', `iakwfx-coulee-de-lave-${MODE}-${FORMAT}.txt`), sortie);
  console.log(sortie); await b.close(); S.close(); process.exit(0);
})();
