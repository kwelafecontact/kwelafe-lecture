// Mon potager péi : un robot joue une vraie parcelle avec de vrais touchers (désherber, gratter, trouer, semer, reboucher, arroser, récolter),
// puis revient planter le même légume (terre fatiguée) et vérifie le bilan Gardiens, le pas fixe KwFX Perf et la question du jardinier.
// Usage : node tests/banc-coulee/construire.cjs && node tests/iakwfx-potager-pei.cjs [paysage|portrait]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./banc-coulee/serveur.cjs');
const R = path.resolve(__dirname, '..'), FORMAT = process.argv[2] || 'paysage', DIR = '/tmp/potager-robot'; fs.mkdirSync(DIR, { recursive: true });
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
let ko = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'KO   ') + m); if (!c) ko++; };
(async () => {
  const S = await serveur(path.join(R, 'public'));
  const b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push(e.message.slice(0, 200)));
  await p.addInitScript(() => { window.__kwPotagerMois = 5; });
  await p.goto(S.url + 'banc.html?jeu=potager-pei'); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
  const cdp = await ctx.newCDPSession(p);
  await p.evaluate(() => moteur.lancer(1, 'trankil', false)); await p.waitForTimeout(2500);
  const g = await p.evaluate(() => ({ dx: (innerWidth - moteur.jeu.L) / 2, dy: innerHeight - moteur.jeu.H }));
  const tp = (t, x, y) => cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x: x + g.dx, y: y + g.dy }] });
  const tap = async (x, y) => { await tp('touchStart', x, y); await tp('touchEnd'); await p.waitForTimeout(120); };
  const zone = (i) => p.evaluate((i) => { const z = moteur.jeu.caseZone(i); return { x: z.x, y: z.y, w: z.w, h: z.h }; }, i);
  const etat = (i) => p.evaluate((i) => { const k = moteur.jeu.cases[i]; return { e: k.e, crop: k.crop, hist: k.hist, fat: k.fat, age: k.age }; }, i);
  const outil = async (id) => { const r = await p.evaluate((id) => { const j = moteur.jeu; const k = j.outils.indexOf(id); return k < 0 ? null : j.boutons[k]; }, id); if (!r) throw new Error('outil absent ' + id); await tap(r.x + r.w / 2, r.y + r.h / 2); };
  const brosse = async (i) => { const z = await zone(i); await tp('touchStart', z.x + 4, z.y + 4); for (let l = 0; l < 9; l++) { const y = z.y + 4 + (z.h - 8) * l / 8; await tp('touchMove', l % 2 ? z.x + 4 : z.x + z.w - 4, y); await tp('touchMove', l % 2 ? z.x + z.w - 4 : z.x + 4, y); } await tp('touchEnd'); await p.waitForTimeout(150); };
  const semer = async (i, crop) => {   // jusqu'au bout : désherber, gratter, trouer, semer, reboucher, arroser
    let guard = 0;
    while (guard++ < 14) {
      const e = (await etat(i)).e, z = await zone(i), cx = z.x + z.w / 2, cy = z.y + z.h / 2;
      if (e === 'herbes') { await outil('herbes'); await brosse(i); await brosse(i); }
      else if (e === 'dure') { await outil('gratter'); await brosse(i); await brosse(i); }
      else if (e === 'meuble') { await outil('trouer'); await tap(cx, cy); await tap(cx, cy); }
      else if (e === 'trou') { await p.evaluate((c) => { moteur.jeu.graineSel = c; }, crop); await outil('semer'); await tap(cx, cy); }
      else if (e === 'semee') { await outil('reboucher'); await brosse(i); await brosse(i); }
      else if (e === 'graine') { await outil('arroser'); await tap(cx, cy); await p.waitForTimeout(800); }
      else break;
    }
  };
  const poussee = async (i) => { await outil('arroser'); const z = await zone(i); for (let n = 0; n < 60; n++) { const e = await etat(i); if (e.e === 'mur') return true; if (n % 4 === 0) await tap(z.x + z.w / 2, z.y + z.h / 2); await p.waitForTimeout(1200); } return false; };
  const j0 = await p.evaluate(() => ({ pas: !!moteur.jeu.pas, perf: !!window.KwFX_PERF, gard: !!window.KwFX_GARDIENS }));
  await p.waitForTimeout(500); const j1 = await p.evaluate(() => ({ pas: !!moteur.jeu.pas, perf: !!window.KwFX_PERF, gard: !!window.KwFX_GARDIENS }));
  ok(j1.perf && j1.pas, 'KwFX Perf chargé et pas fixe actif ' + JSON.stringify(j1)); ok(j1.gard, 'KwFX Gardiens chargé');
  const mois = await p.evaluate(() => moteur.jeu.mois); ok(mois === 5, 'le niveau 1 tombe en juin (mois ' + mois + ')');
  await semer(0, 0); let e = await etat(0); ok(e.e === 'graine' || e.e === 'pousse', 'carotte semée de A à Z avec de vrais touchers (' + e.e + ')');
  await p.screenshot({ path: `${DIR}/${FORMAT}-semee.png` });
  const mur = await poussee(0); ok(mur, 'la carotte arrive à maturité (saison fraîche)');
  const z0 = await zone(0); await outil('recolter'); await tap(z0.x + z0.w / 2, z0.y + z0.h / 2);
  e = await etat(0); ok(e.e === 'meuble' && e.hist.length === 1, 'récolte : la parcelle garde son historique ' + JSON.stringify(e.hist));
  ok(await p.evaluate(() => moteur.jeu.qDispo), 'la pastille « ? » apparaît après la première récolte');
  await p.evaluate(() => { moteur.jeu.msgT = 0; }); await p.waitForTimeout(400); await p.screenshot({ path: `${DIR}/${FORMAT}-statut.png` });
  // la même carotte une 2e fois : terre fatiguée
  await semer(0, 0); e = await etat(0); ok(e.fat === 'fatigue', 'même légume deux fois de suite : terre fatiguée (' + e.fat + ')');
  await p.screenshot({ path: `${DIR}/${FORMAT}-fatiguee.png` });
  // la pastille : un vrai toucher ouvre la question
  const q = await p.evaluate(() => { moteur.jeu.dessiner(document.createElement('canvas').getContext('2d')); return moteur.jeu.qBtn; });
  await tap(q.x + q.w / 2, q.y + q.h / 2); ok(await p.evaluate(() => moteur.jeu.carte && moteur.jeu.carte.kind === 'question'), 'toucher la pastille ouvre la question');
  await p.evaluate(() => moteur.jeu.dessiner(document.createElement('canvas').getContext('2d')));
  const zq = await p.evaluate(() => moteur.jeu.carte.zones[1]); await tap(zq.x + zq.w / 2, zq.y + zq.h / 2);
  await p.evaluate(() => moteur.jeu.dessiner(document.createElement('canvas').getContext('2d')));
  const f = await p.evaluate(() => moteur.jeu.carte.fermer); await tap(f.x + f.w / 2, f.y + f.h / 2);
  ok(await p.evaluate(() => !moteur.jeu.carte && moteur.jeu.qRepondues === 1), 'question répondue puis fermée');
  // bilan
  await p.evaluate(() => moteur.jeu.terminer(true)); await p.waitForTimeout(1500);
  const fin = await p.evaluate(() => window.__fin); const L = (fin && fin.lignes) || [];
  console.log(L.join('\n  | '));
  ok(L.some(l => /Gardiens|protégé|🌿/.test(l)), 'le bilan contient les lignes Gardiens de l\'île');
  ok(L.some(l => /Juin|juin/.test(l)), 'le bilan dit le mois et la saison');
  ok(L.some(l => /fatigue/.test(l)), 'le bilan parle de la terre fatiguée');
  ok(err.length === 0, 'aucune erreur : ' + JSON.stringify(err.slice(0, 3)));
  const r = await p.evaluate(() => { const fx = KwFX._derniere; let m = null; try { m = fx.iakwfx({ jeu: 'potager-pei' }).maitre({ auto: true, journal: false }); } catch (e) { return { erreur: String(e) }; } const q = m && m.rapport && m.rapport(); return q ? { plaisir: q.plaisir, naturel: q.plaisirNaturel, verdict: q.verdict, insuf: q.mesureInsuffisante, comp: q.composantes.map(x => x.id + ' ' + x.note), faib: q.faiblesses } : { erreur: 'pas de rapport' }; });
  const sortie = `Plaisir de jeu · potager-pei · ${FORMAT} · ${new Date().toISOString()}\n` + JSON.stringify(r, null, 1) + '\nErreurs : ' + (err.length ? err.join(' | ') : 'aucune') + '\n';
  fs.mkdirSync(path.join(R, 'certification'), { recursive: true }); fs.writeFileSync(path.join(R, 'certification', `iakwfx-potager-pei-${FORMAT}.txt`), sortie); console.log(sortie);
  await b.close(); S.close(); console.log(ko ? 'ECHEC ' + ko : 'OK'); process.exit(ko ? 1 : 0);
})();
