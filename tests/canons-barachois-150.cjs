// Canons du Barachois : les 150 niveaux se lancent sans erreur et le niveau 150 se termine par la victoire finale.
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./serveur-local.cjs');
const R = path.resolve(__dirname, '..'), exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
(async () => {
  const S = await serveur(path.join(R, 'public')), b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), err = [];
  p.on('pageerror', e => err.push(e.message.slice(0, 160)));
  await p.goto(S.url + 'jeux-3d/canons-barachois/index.html?test'); await p.waitForFunction(() => window.PRET, null, { timeout: 60000 });
  await p.click('#jouerZen'); await p.waitForTimeout(1200); await p.click('#btnPos'); await p.waitForTimeout(800); const rap = [];
  for (const L of [1, 10, 30, 60, 100, 149, 150]) {
    await p.evaluate(l => { jeu.lancerNiveau(l); }, L); await p.waitForTimeout(3500);
    const o = await p.evaluate(() => ({ niv: jeu.niveau, etat: jeu.etat, nav: jeu.navires.length, label: document.getElementById('niv').textContent })); rap.push(`niveau ${L} : ${o.label} · état ${o.etat} · ${o.nav} navires`);
    if (o.niv !== L || o.etat !== 'jeu') err.push('niveau ' + L + ' mal lancé');
  }
  await p.evaluate(() => { jeu.finDeNiveau(); }); await p.waitForTimeout(4200);
  const fin = await p.evaluate(() => ({ etat: jeu.etat, titre: document.getElementById('titreFin').textContent, visible: !document.getElementById('fin').classList.contains('cache') }));
  rap.push(`fin : ${JSON.stringify(fin)}`); if (fin.etat !== 'fin' || !/sauvée/.test(fin.titre)) err.push('victoire finale absente');
  const sortie = rap.join('\n') + '\n' + (err.length ? 'ERREURS\n' + err.join('\n') : 'Aucune erreur');
  fs.writeFileSync(path.join(R, 'certification', 'canons-barachois-150-niveaux.txt'), sortie); console.log(sortie); await b.close(); S.fermer(); process.exit(err.length ? 1 : 0);
})();
