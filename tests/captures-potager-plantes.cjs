// Mon potager péi : les vraies plantes du Directeur dans le jeu. Chaque culture à trois âges, la soif, le légume mûr et la cueillette (jamais tranchée), paysage et portrait.
// Usage : node tests/banc-coulee/construire.cjs && node tests/captures-potager-plantes.cjs [sortie]
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./banc-coulee/serveur.cjs');
const R = path.resolve(__dirname, '..'), OUT = process.argv[2] || '/tmp/potager-plantes'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const S = await serveur(path.join(R, 'public')), exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f)), b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], ...(exe ? { executablePath: exe } : {}) }); let ko = 0; const dit = (ok, t) => { console.log(ok ? 'OK' : 'KO', t); if (!ok) ko++; };
  for (const [nom, vp] of [['paysage', { width: 1180, height: 820 }], ['portrait', { width: 390, height: 844 }]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage(), err = [], vues = new Set(); p.on('pageerror', e => err.push(e.message.slice(0, 200))); p.on('response', r => { const u = r.url(); if (/\/(vivant|terre|fond|outils)\//.test(u)) return; if (u.includes('/jeux/potager/')) vues.add(u.split('/').pop() + ' ' + r.status()); if (r.status() === 404 && !/favicon/.test(u)) err.push('404 ' + u.slice(-80)); });
    await p.addInitScript(() => { window.__kwPotagerMois = 5; }); await p.goto(S.url + 'banc.html?jeu=potager-pei'); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 }); await p.evaluate(() => moteur.lancer(60, 'trankil', false)); await p.waitForTimeout(3000);
    const poser = (deb, age, sec) => p.evaluate(([deb, age, sec]) => { const j = moteur.jeu; j.guepe && (j.guepe = null); j.cases.forEach((k, i) => { const c = (deb + i) % 10, m = age >= 1; Object.assign(k, { e: m ? 'mur' : 'pousse', crop: c, age: m ? 1 : age, eau: sec ? 0 : 0.8, herbe: 0, pucerons: 0, sec: 0, envahie: 0 }); }); return j.cases.length; }, [deb, age, sec]);
    for (const [n, a, s] of [['jeune', .25], ['milieu', .6], ['soif', .6, true], ['mur', 1]]) { await poser(0, a, s); await p.waitForTimeout(250); await p.screenshot({ path: `${OUT}/${nom}-${n}.jpg`, type: 'jpeg', quality: 88 }); }
    dit([...vues].filter(v => v.endsWith(' 200')).length === 20, nom + ' : 20 images de plantes reçues (' + vues.size + ')');
    const r = await p.evaluate(async () => { const j = moteur.jeu; j.recolter(1); await new Promise(f => setTimeout(f, 330)); return { envol: j.coupes.length, etat: j.cases[1].e }; }); await p.screenshot({ path: `${OUT}/${nom}-cueillette.jpg`, type: 'jpeg', quality: 88 }); dit(r.etat === 'meuble', nom + ' : la case est vidée par la cueillette');
    const ms = await p.evaluate(async () => { const j = moteur.jeu, c = document.createElement('canvas'); c.width = 1200; c.height = 800; const x = c.getContext('2d'), t = performance.now(); for (let i = 0; i < 60; i++) j.dessiner(x); x.getImageData(0, 0, 1, 1); return (performance.now() - t) / 60; }); console.log(nom, 'dessin d\'une image du jeu :', ms.toFixed(1), 'ms (rendu logiciel)');
    dit(!err.length, nom + ' : aucune erreur ' + err.slice(0, 3).join(' | ')); await ctx.close();
  }
  await b.close(); S.close ? S.close() : S.fermer && S.fermer(); console.log(ko ? ko + ' KO' : 'TOUT PASSE'); process.exit(ko ? 1 : 0);
})();
