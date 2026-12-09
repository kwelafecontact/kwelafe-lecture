// Plaisir de jeu de « Nouvel an » (pete-petard-v3) mesuré par le Maître de jeu d'iakwfx, partie jouée en vrais touchers sur les fusées.
// Usage : node tests/iakwfx-nouvel-an.cjs [secondes=75] [paysage|portrait] [zen|classique] [suffixe]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./serveur-local.cjs');
const R = path.resolve(__dirname, '..'), SEC = +(process.argv[2] || 75), FORMAT = process.argv[3] || 'paysage', MODE = process.argv[4] || 'classique', SUF = process.argv[5] ? '-' + process.argv[5] : '';
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
(async () => {
  const S = await serveur(path.join(R, 'public')), b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push('PAGEERR ' + e.message.slice(0, 160)));
  await p.goto(S.url + 'jeux-3d/pete-petard-v3/index.html?test&perf=0.65'); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
  const tap = async (x, y) => { await p.touchscreen.tap(Math.max(2, Math.min(vp.width - 2, x)), Math.max(2, Math.min(vp.height - 2, y))) };
  const tapSel = async sel => { const h = await p.$(sel); if (!h || !(await h.isVisible())) return false; const bb = await h.boundingBox(); if (!bb) return false; await tap(bb.x + bb.width / 2, bb.y + bb.height / 2); return true };
  await p.click(MODE === 'zen' ? '#jouerZen' : '#jouer', { force: true }); await p.waitForTimeout(900);
  // le joueur automatique vit dans la page (le rendu logiciel est trop lent pour le piloter à distance) : vrais événements pointeur sur les fusées qui montent
  await p.evaluate(() => { window.__auto = setInterval(() => { try { if (jeu.etat !== 'jeu') return;
    const cibles = jeu.engins.filter(e => e.vivant && !e.eteinte && !['dynamite', 'bombe'].includes(e.type)).map(e => ({ s: jeu.toScreen(e.obj.position), vy: e.vy })).sort((a, b) => a.vy - b.vy).slice(0, 2);
    const K = jeu.constel; if (K && !K.fini && K.pts[K.i]) { const [kx, ky] = K.pts[K.i]; document.body.dispatchEvent(new PointerEvent('pointerdown', { clientX: kx, clientY: ky, bubbles: true, pointerType: 'touch' })); document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); }
    for (const c of cibles) { if (c.s.y < 30 || c.s.y > innerHeight - 20) continue; document.body.dispatchEvent(new PointerEvent('pointerdown', { clientX: c.s.x, clientY: c.s.y, bubbles: true, pointerType: 'touch' })); document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); } } catch (e) {} }, 90); });
  const t0 = Date.now(); let fin = 0, parPhase = {}, niveauMax = 1, questions = 0;
  while (Date.now() - t0 < SEC * 1000) {
    await p.waitForTimeout(400);
    const st = await p.evaluate(() => ({ etat: jeu.etat, phase: jeu.phase, niv: jeu.niveauJeu })).catch(() => null); if (!st) continue;
    parPhase[st.phase] = (parPhase[st.phase] || 0) + 1; niveauMax = Math.max(niveauMax, st.niv || 1);
    if (st.etat === 'fin') { fin++; if (await tapSel('#rejouer')) await p.waitForTimeout(700); continue }
    if (st.etat === 'menu') { await tapSel(MODE === 'zen' ? '#jouerZen' : '#jouer'); continue }
    if (await tapSel('#bQuestion')) { questions++; await p.waitForTimeout(500); await p.evaluate(() => { const b = document.querySelector('#kwqC button'); if (b) b.click(); }); await p.waitForTimeout(300); await p.evaluate(() => { const n = document.getElementById('kwqN'); if (n) n.click(); }); await p.waitForTimeout(300); await p.evaluate(() => { const f = document.getElementById('kwqFe'); if (f) f.click(); }); }
  }
  const r = await p.evaluate(() => {
    const fx = KwFX._derniere; let m = null; try { m = fx.iakwfx({ jeu: 'nouvel-an' }).maitre({ auto: true, journal: false }) } catch (e) { return { erreur: String(e) } }
    const q = m && m.rapport && m.rapport(); return q ? { score: jeu.score, vies: jeu.vies, niv: jeu.niveauJeu, plaisir: q.plaisir, naturel: q.plaisirNaturel, verdict: q.verdict, mes: q.mesures && { act: q.mesures.actifMs, ent: q.mesures.entrees, rpm: q.mesures.recompensesParMin, prem: q.mesures.premiereRecompenseMs, silence: q.mesures.plusLongSilenceMs, vari: q.mesures.varietes, serie: q.mesures.meilleureSerie }, insuf: q.mesureInsuffisante, comp: q.composantes.map(x => x.id + ' ' + x.note) } : { erreur: 'pas de rapport' }
  });
  const sortie = `Plaisir de jeu · nouvel-an (pete-petard-v3) · ${MODE} · ${FORMAT} · ${SEC} s jouées · ${new Date().toISOString()}\nPhases vues: ${JSON.stringify(parPhase)} parties finies: ${fin} niveau max: ${niveauMax} questions ouvertes: ${questions}\n` + JSON.stringify(r, null, 1) + (err.length ? '\n' + err.join('\n') : '\nAucune erreur de page');
  fs.mkdirSync(path.join(R, 'certification'), { recursive: true }); fs.writeFileSync(path.join(R, 'certification', `iakwfx-nouvel-an-${MODE}-${FORMAT}${SUF}.txt`), sortie);
  console.log(sortie); await b.close(); S.fermer(); process.exit(0);
})();
