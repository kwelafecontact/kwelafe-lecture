// Plaisir de jeu de « Kar Péi » mesuré par le Maître de jeu d'iakwfx : le joueur automatique touche vraiment les voyageurs, les bancs et le car.
// Usage : node tests/iakwfx-kar-pei.cjs [secondes=75] [paysage|portrait] [trankil|anime] [suffixe]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./serveur-local.cjs');
const R = path.resolve(__dirname, '..'), SEC = +(process.argv[2] || 75), FORMAT = process.argv[3] || 'paysage', MODE = process.argv[4] || 'trankil', SUF = process.argv[5] ? '-' + process.argv[5] : '';
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
(async () => {
  const S = await serveur(path.join(R, 'public')), b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push('PAGEERR ' + e.message.slice(0, 160)));
  await p.goto(S.url + 'jeux-3d/kar-pei/index.html?debug'); await p.waitForFunction(() => window.PRET, null, { timeout: 40000 });
  const tap = async (x, y) => { if (x > 2 && y > 2 && x < vp.width - 2 && y < vp.height - 2) await p.touchscreen.tap(x, y); };
  const tapSel = async sel => { const h = await p.$(sel); if (!h || !(await h.isVisible())) return false; const bb = await h.boundingBox(); if (!bb) return false; await tap(bb.x + bb.width / 2, bb.y + bb.height / 2); return true; };
  await p.waitForTimeout(800);
  const bts = await p.$$('.k-bouton'); await bts[MODE === 'anime' ? 1 : 0].tap(); await p.waitForTimeout(1200);
  const t0 = Date.now(); let niveaux = 0, derniere = 1, actions = 0;
  const ecran = async o => p.evaluate(o => { const v = __kar.monde.versEcran(new __kar.THREE.Vector3(o.p.x, o.p.y, o.p.z)); return v ? { x: v.x, y: v.y } : null; }, o).catch(() => null);
  while (Date.now() - t0 < SEC * 1000) {
    await p.waitForTimeout(90);
    if (await p.$('.k-voile.ouvert')) { await tapSel('.k-voile.ouvert .k-bouton'); await p.waitForTimeout(500); continue; }
    const cible = await p.evaluate(() => {
      const K = __kar, k = K.kar(), pt = o => ({ x: o.position.x, y: o.position.y + 1, z: o.position.z });
      if (K.voiture() && K.voiture().gare) return { agent: true };
      if (k && k.pret && !k.parti && k.pretDepart) return { p: pt(k.obj) };
      if (k && k.pret && !k.parti) {
        const as = K.banc().find(q => q && q.assis && q.ville === k.ville && !q.occupe); if (as && k.reserves < k.capacite) return { p: pt(as.obj) };
        const lst = K.voyageurs().filter(v => !v.obstacle && !v.parti && !v.monte && !v.expulse && !v.faim && !v.occupe && K.chemin(v));
        lst.sort((a, b) => (a.ville === k.ville ? 0 : 1) - (b.ville === k.ville ? 0 : 1) || a.r - b.r);
        const bon = lst[0]; return bon ? { p: pt(bon.obj) } : null;
      }
      const lst = K.voyageurs().filter(v => !v.obstacle && !v.parti && !v.monte && !v.expulse && !v.faim && !v.occupe && K.chemin(v));
      return lst.length ? { p: pt(lst[0].obj) } : null;
    }).catch(() => null);
    if (!cible) continue;
    if (cible.agent) { await tapSel('#kp-actions .kp-agent'); await p.waitForTimeout(1500); continue; }
    const e = await ecran(cible); if (e) { await tap(e.x, e.y); actions++; }
    const n = await p.evaluate(() => __kar.gare.pieces >= 0 ? document.querySelector('.k-stat-niveau, [data-stat="niveau"]') && 0 : 0).catch(() => 0); void n;
  }
  const r = await p.evaluate(() => {
    const fx = KwFX._derniere; let m = null; try { m = fx.iakwfx({ jeu: 'kar-pei' }).maitre({ auto: true, journal: false }); } catch (e) { return { erreur: String(e) }; }
    const q = m && m.rapport && m.rapport(); return q ? { plaisir: q.plaisir, naturel: q.plaisirNaturel, verdict: q.verdict, mes: q.mesures && { act: q.mesures.actifMs, ent: q.mesures.entrees, rpm: q.mesures.recompensesParMin, prem: q.mesures.premiereRecompenseMs, silence: q.mesures.plusLongSilenceMs, vari: q.mesures.varietes, serie: q.mesures.meilleureSerie }, insuf: q.mesureInsuffisante, comp: q.composantes.map(x => x.id + ' ' + x.note) } : { erreur: 'pas de rapport' };
  });
  const niv = await p.evaluate(() => __kar.gare.total).catch(() => 0);
  const sortie = `Plaisir de jeu · kar-pei · ${MODE} · ${FORMAT} · ${SEC} s jouées · ${new Date().toISOString()}\nActions: ${actions} · pièces gagnées au total: ${niv}\n` + JSON.stringify(r, null, 1) + (err.length ? '\n' + err.join('\n') : '\nAucune erreur de page');
  fs.mkdirSync(path.join(R, 'certification'), { recursive: true }); fs.writeFileSync(path.join(R, 'certification', `iakwfx-kar-pei-${MODE}-${FORMAT}${SUF}.txt`), sortie);
  await p.screenshot({ path: `/tmp/kp/fin-${MODE}-${FORMAT}.png` });
  console.log(sortie); await b.close(); S.fermer(); process.exit(0);
})();
