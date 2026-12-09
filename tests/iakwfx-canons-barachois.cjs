// Plaisir de jeu de « Canons du Barachois » mesuré par le Maître de jeu d'iakwfx : le pilote touche vraiment l'écran (viser, puis Feu).
// Usage : node tests/iakwfx-canons-barachois.cjs [secondes=75] [paysage|portrait] [trankil|probleme] [suffixe]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./serveur-local.cjs');
const R = path.resolve(__dirname, '..'), SEC = +(process.argv[2] || 75), FORMAT = process.argv[3] || 'paysage', MODE = process.argv[4] || 'trankil', SUF = process.argv[5] ? '-' + process.argv[5] : '';
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
(async () => {
  const S = await serveur(path.join(R, 'public')), b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push('PAGEERR ' + e.message.slice(0, 160)));
  await p.goto(S.url + 'jeux-3d/canons-barachois/index.html?test'); await p.waitForFunction(() => window.PRET, null, { timeout: 60000 });
  const tap = async (x, y) => { if (x > 2 && y > 2 && x < vp.width - 2 && y < vp.height - 2) await p.touchscreen.tap(Math.round(x), Math.round(y)); };
  const tapSel = async sel => { const h = await p.$(sel); if (!h || !(await h.isVisible())) return false; const bb = await h.boundingBox(); if (!bb) return false; await tap(bb.x + bb.width / 2, bb.y + bb.height / 2); return true; };
  await p.waitForTimeout(800);
  await tapSel(MODE === 'probleme' ? '#jouer' : '#jouerZen'); await p.waitForTimeout(1500);
  const t0 = Date.now(); let actions = 0, niveauMax = 1;
  while (Date.now() - t0 < SEC * 1000) {
    await p.waitForTimeout(120);
    const st = await p.evaluate(() => ({ etat: jeu.etat, niv: jeu.niveau, quiz: document.getElementById('quiz').classList.contains('on'), renf: document.getElementById('renforts').classList.contains('on'), repar: document.getElementById('repar').classList.contains('on'), recon: document.getElementById('recon').classList.contains('on'), pos: !document.getElementById('btnPos').classList.contains('cache') })).catch(() => null);
    if (!st) continue; niveauMax = Math.max(niveauMax, st.niv);
    if (st.etat === 'fin') break;
    if (st.quiz) { if (!(await tapSel('#quizOk'))) await tapSel('#quizR button'); continue; }
    if (st.renf) { await tapSel('#cartesRenfort .carte'); await p.waitForTimeout(400); continue; }
    if (st.pos) { await tapSel('#btnPos'); continue; }
    if (st.repar) { await p.evaluate(() => { const o = document.querySelector('#reparOk, #reparX'); const bt = [...document.querySelectorAll('#repar button')].find(x => /continu|repart|ok/i.test(x.textContent) && x.offsetParent); if (bt) bt.click(); else window.jeu.ouvrirRepar && 0; }); await p.waitForTimeout(300); continue; }
    if (st.recon) { await p.evaluate(() => { const bt = [...document.querySelectorAll('#recon button')].find(x => x.offsetParent); if (bt) bt.click(); }); await p.waitForTimeout(300); continue; }
    if (st.etat !== 'jeu') continue;
    const cible = await p.evaluate(() => {
      const nav = jeu.navires.filter(s => s.etat === 'nav' && !s.ami && !s.demo && s.Z < 10); if (!nav.length) return null;
      nav.sort((a, b) => a.Z - b.Z); const s = nav[0], pr = jeu.predire(s, 1.7);
      const prets = jeu.canons.map((c, i) => ({ i, v: c.userData.verrou, m: c.userData.mT, ok: c.userData.prete })).filter(q => q.v && q.m == null);
      return { x: pr.x, y: pr.y, feu: prets.map(q => q.i) };
    }).catch(() => null);
    if (!cible) continue;
    if (cible.feu.length) { for (const i of cible.feu) { await tapSel(`#recharges .feuC:nth-child(${i + 1})`); actions++; } continue; }
    await tap(cible.x, cible.y); actions++;
  }
  const r = await p.evaluate(() => {
    const fx = KwFX._derniere; let m = null; try { m = fx.iakwfx({ jeu: 'canons-barachois' }).maitre({ auto: true, journal: false }); } catch (e) { return { erreur: String(e) }; }
    const q = m && m.rapport && m.rapport(); return q ? { plaisir: q.plaisir, naturel: q.plaisirNaturel, verdict: q.verdict, mes: q.mesures && { act: q.mesures.actifMs, ent: q.mesures.entrees, rpm: q.mesures.recompensesParMin, prem: q.mesures.premiereRecompenseMs, silence: q.mesures.plusLongSilenceMs, vari: q.mesures.varietes, serie: q.mesures.meilleureSerie }, insuf: q.mesureInsuffisante, comp: q.composantes.map(x => x.id + ' ' + x.note) } : { erreur: 'pas de rapport' };
  });
  const sortie = `Plaisir de jeu · canons-barachois · ${MODE} · ${FORMAT} · ${SEC} s jouées · ${new Date().toISOString()}\nActions: ${actions} · niveau atteint: ${niveauMax}\n` + JSON.stringify(r, null, 1) + (err.length ? '\n' + err.join('\n') : '\nAucune erreur de page');
  fs.mkdirSync(path.join(R, 'certification'), { recursive: true }); fs.writeFileSync(path.join(R, 'certification', `iakwfx-canons-barachois-${MODE}-${FORMAT}${SUF}.txt`), sortie);
  await p.screenshot({ path: `/tmp/cb/fin-${MODE}-${FORMAT}.png` });
  console.log(sortie); await b.close(); S.fermer(); process.exit(0);
})();
