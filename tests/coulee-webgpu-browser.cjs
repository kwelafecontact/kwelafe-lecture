// Coulée de lave (Volkan la pété) : mer WebGPU (lib/jeux/commun/kwmer-webgpu.ts) et ses replis.
// Usage : node tests/banc-coulee/construire.cjs && node tests/coulee-webgpu-browser.cjs [tsl|webgpu|coupe|perdu] [paysage|portrait]
//   tsl    : comme webgpu, mais la mer est celle du module KwFX_TSL (lib/jeux/commun/kwmer-tsl.ts, three.js WebGPU) : premier choix du jeu
//   (le cas webgpu ajoute ?tsl=0 pour retrouver la mer WebGPU brute)
//   webgpu : Chrome avec WebGPU logiciel (Vulkan SwiftShader) : la mer WebGPU doit se poser, rendre de vraies couleurs, rougeoyer quand la lave arrive
//   coupe  : ?webgpu=0 : le jeu doit garder sa mer KwFX / dessinée, sans aucun canvas WebGPU
//   perdu  : WebGPU présent mais le périphérique est détruit (cas de ce Chrome avec SwiftShader/ANGLE) : le jeu doit retomber tout seul sur l'ancienne mer
// Une capture d'écran ne voit pas un canvas WebGPU : l'image de la mer est relue dans la carte graphique (`instantane()`) puis collée sur la capture.
const pw = require('/opt/npm-tools/node_modules/playwright'), path = require('node:path'), fs = require('node:fs'), serveur = require('./banc-coulee/serveur.cjs');
const R = path.resolve(__dirname, '..'), CAS = process.argv[2] || 'webgpu', FORMAT = process.argv[3] || 'paysage';
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
const GPU = CAS === 'webgpu' || CAS === 'tsl';
const ARGS = { tsl: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--disable-vulkan-surface'], webgpu: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--disable-vulkan-surface'], coupe: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'], perdu: ['--enable-unsafe-webgpu', '--use-angle=swiftshader', '--use-webgpu-adapter=swiftshader'] };
const echec = []; const verif = (ok, msg) => { console.log((ok ? 'OK    ' : 'ECHEC ') + msg); if (!ok) echec.push(msg); };
(async () => {
  const S = await serveur(path.join(R, 'public'));
  const b = await pw.chromium.launch({ args: ['--no-sandbox', ...ARGS[CAS]], ...(exe ? { executablePath: exe } : {}) });
  const vp = FORMAT === 'portrait' ? { width: 390, height: 780 } : { width: 844, height: 390 };
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push('PAGEERR ' + e.message.slice(0, 160)));
  p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) err.push('CONSOLE ' + m.text().slice(0, 160)); });
  await p.goto(S.url + 'banc.html?jeu=coulee-de-lave' + (CAS === 'coupe' ? '&webgpu=0' : CAS === 'webgpu' ? '&tsl=0' : '')); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
  const cdp = await ctx.newCDPSession(p);
  const toucher = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  await p.waitForTimeout(800);
  await p.evaluate(() => moteur.lancer(1, 'trankil', false)); await p.waitForTimeout(2500);
  if (CAS === 'tsl') await p.waitForFunction(() => moteur.jeu && (moteur.jeu.eau || moteur.jeu.tslEchec), null, { timeout: 120000 }).catch(() => {});
  const dir = '/tmp/captures-coulee-webgpu'; fs.mkdirSync(dir, { recursive: true });

  const etat = await p.evaluate(() => { const j = moteur.jeu; return { webgpu: !!j.eauWebGPU, eau: !!j.eau, canvasWebGPU: document.querySelectorAll('canvas').length, gpuNav: !!navigator.gpu, echec: !!j.webgpuEchec }; });
  console.log(CAS, FORMAT, JSON.stringify(etat));
  if (CAS === 'tsl') {
    verif(etat.webgpu && etat.eau, 'la mer TSL est posée');
    const info = await p.evaluate(() => moteur.jeu.eau.etat());
    verif(info.tsl === true && info.qualite === 2, `état TSL annoncé (qualité ${info.qualite})`);
    verif(await p.evaluate(() => !!window.KwFX_TSL && KwFX_TSL.version === '1.1'), 'module KwFX_TSL 1.1 chargé depuis /jeux-3d/commun/');
  } else if (CAS === 'webgpu') {
    verif(etat.webgpu && etat.eau, 'la mer WebGPU est posée');
    verif(await p.evaluate(() => !window.KwFX_TSL), '?tsl=0 : three.js et KwFX_TSL ne sont pas chargés');
    const info = await p.evaluate(() => moteur.jeu.eau.etat());
    verif(info.webgpu === true && info.particules >= 64, `état WebGPU annoncé (${info.particules} particules)`);
  } else if (CAS === 'coupe') {
    verif(!etat.webgpu, '?webgpu=0 : aucune mer WebGPU');
    const nb = await p.evaluate(() => [...document.querySelectorAll('canvas')].filter(c => { try { return !!c.getContext('webgpu'); } catch { return false; } }).length);
    verif(nb === 0, 'aucun canvas WebGPU dans la page');
  } else if (CAS === 'perdu') {
    await p.waitForTimeout(2500);
    const e2 = await p.evaluate(() => { const j = moteur.jeu; return { webgpu: !!j.eauWebGPU, echec: !!j.webgpuEchec, eau: !!j.eau }; });
    console.log('après perte du périphérique', JSON.stringify(e2));
    verif(!e2.webgpu, 'périphérique perdu : le jeu ne croit plus avoir de mer WebGPU');
    verif(e2.echec, 'périphérique perdu : le jeu a noté l\'échec et retombe sur l\'ancienne mer');
  }

  // relit l'image de la mer dans la carte graphique et compte les pixels de couleur lave
  const mesure = async () => {
    const r = await p.evaluate(async () => {
      const j = moteur.jeu, d = j.eauDiv.getBoundingClientRect(), im = await j.eau.instantane();
      let s = ''; for (let i = 0; i < im.data.length; i += 8192) s += String.fromCharCode.apply(null, im.data.subarray(i, i + 8192));
      return { w: im.w, h: im.h, f: im.format, b64: btoa(s), rect: [d.x, d.y, d.width, d.height] };
    });
    const brut = Buffer.from(r.b64, 'base64'), bgra = r.f.startsWith('bgra'); let s = [0, 0, 0], n = 0, orange = 0, opaque = 0;
    for (let i = 0; i < brut.length; i += 4) { const R_ = bgra ? brut[i + 2] : brut[i], G = brut[i + 1], B_ = bgra ? brut[i] : brut[i + 2]; n++; if (brut[i + 3] > 200) opaque++; s[0] += R_; s[1] += G; s[2] += B_; if (R_ > 200 && G > 70 && B_ < 140 && R_ > B_ + 90) orange++; }
    return { w: r.w, h: r.h, f: r.f, rect: r.rect, brut, orange, opaque: opaque / n, moy: s.map(v => Math.round(v / n)) };
  };
  let avant = null; if (GPU) { await p.waitForTimeout(600); avant = await mesure(); }
  // partie jouée jusqu'à la mer (niveau 1) par le robot
  let touches = 0; const t0 = Date.now();
  while (Date.now() - t0 < 40000) {
    const g = await p.evaluate(() => { const j = moteur.jeu; if (!j) return null; const a = j.prochaineAide(); return { fini: j.fini || j.gagne || j.perdu, celebre: j.celebre, a, c: a >= 0 ? j.centre(a) : null }; });
    if (!g) break; if (g.celebre) break;
    if (g.a >= 0 && g.c) { await toucher(g.c.x, g.c.y); touches++; }
    await p.waitForTimeout(180);
  }
  await p.waitForTimeout(900);   // la lueur de la mer monte en une demi-seconde ; le niveau se ferme environ 2 s après l'arrivée
  const fin = await p.evaluate(() => { const j = moteur.jeu; return j ? { gagne: j.gagne, celebre: j.celebre } : { gagne: false, celebre: false }; });
  verif(fin.gagne && fin.celebre, `niveau 1 gagné par le robot en ${touches} touchers : la lave a rejoint la mer`);

  if (GPU) {
    const apres = await mesure();
    console.log(`mer ${apres.w}x${apres.h} (${apres.f}) moyenne RVB ${apres.moy.join(',')} · pixels orange de lave : avant ${avant.orange}, après ${apres.orange}`);
    verif(apres.opaque > 0.95, 'la mer WebGPU remplit son canvas (alpha opaque)');
    verif(avant.moy[2] > avant.moy[0] + 20, 'la mer calme est bleue (le bleu domine le rouge)');
    verif(avant.orange < 5, 'avant l\'arrivée de la lave : pas de lueur orange');
    verif(apres.orange > 60, 'la lave arrivée à la mer rougeoie (pixels orange présents)');
    fs.writeFileSync(path.join(dir, `mer-${CAS}-${FORMAT}-apres.raw`), apres.brut); fs.writeFileSync(path.join(dir, `mer-${CAS}-${FORMAT}-avant.raw`), avant.brut);
    fs.writeFileSync(path.join(dir, `mer-${CAS}-${FORMAT}.json`), JSON.stringify({ w: apres.w, h: apres.h, f: apres.f, rect: apres.rect }));
  }
  await p.screenshot({ path: path.join(dir, `${CAS}-${FORMAT}.png`) });
  verif(err.length === 0, 'aucune erreur de page' + (err.length ? ' : ' + err.join(' | ') : ''));
  await b.close(); S.close();
  console.log(echec.length ? `\n${echec.length} échec(s)` : '\nTout est bon'); process.exit(echec.length ? 1 : 0);
})();
