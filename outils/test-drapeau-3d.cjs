// Lo Mahavéli dans le menu de chaque jeu 3D : présence, taille, absence de chevauchement, captures paysage + portrait.
// Usage : node outils/test-drapeau-3d.cjs [jeu …]   (sert public/ en local, écrit docs/drapeau/*.jpg et docs/drapeau/rapport.txt)
const path = require('node:path'), fs = require('node:fs'), http = require('node:http');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const R = path.resolve(__dirname, '..'), PUB = path.join(R, 'public'), OUT = path.join(R, 'docs', 'drapeau');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary' };
const jeux = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(PUB, 'jeux-3d')).filter(j => fs.existsSync(path.join(PUB, 'jeux-3d', j, 'index.html')) && j !== 'commun');
const FORMATS = { paysage: { width: 1180, height: 820 }, portrait: { width: 430, height: 932 } };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(PUB, u); if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await pw.chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const lignes = []; let echecs = 0;
  for (const j of jeux) for (const [fmt, vp] of Object.entries(FORMATS)) {
    const p = await b.newPage({ viewport: vp }); const err = []; p.on('pageerror', e => err.push(e.message.slice(0, 100)));
    try { await p.goto(base + '/jeux-3d/' + j + '/index.html', { waitUntil: 'load', timeout: 30000 }); } catch (e) { err.push('goto ' + e.message.slice(0, 60)); }
    await p.waitForTimeout(3500); await p.waitForSelector('[data-kw-drapeau]', { state: 'attached', timeout: 8000 }).catch(() => {});
    const r = await p.evaluate(() => {
      const D = window.KwFX_DRAPEAU; if (!D) return { ok: false, raison: 'module absent' };
      const v = D.verifier(), f = [...document.querySelectorAll('[data-kw-drapeau]')].filter(e => { const q = e.getBoundingClientRect(), s = getComputedStyle(e); return q.width > 0 && s.display !== 'none' && s.visibility !== 'hidden'; })[0];
      if (!f) return { ok: false, raison: 'aucun drapeau visible', verif: v };
      const q = f.getBoundingClientRect(), dedans = q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight, chev = [];
      document.querySelectorAll('button,h1,h2,h3,p,a,.btn,[role=button]').forEach(e => { if (f.contains(e) || e.contains(f)) return; const t = e.getBoundingClientRect(); if (t.width < 4 || t.height < 4) return; const st = getComputedStyle(e); if (st.visibility === 'hidden' || st.display === 'none' || +st.opacity === 0) return; const ix = Math.min(q.right, t.right) - Math.max(q.left, t.left), iy = Math.min(q.bottom, t.bottom) - Math.max(q.top, t.top); if (ix > 2 && iy > 2) chev.push((e.id ? '#' + e.id : e.tagName) + ':' + (e.textContent || '').trim().slice(0, 20)); });
      return { ok: dedans && chev.length === 0 && q.width >= 40, w: Math.round(q.width), x: Math.round(q.left), y: Math.round(q.top), dedans, chev: chev.slice(0, 3), verif: v };
    });
    await p.screenshot({ path: path.join(OUT, j + '-' + fmt + '.jpg'), type: 'jpeg', quality: 55 });
    if (!r.ok) echecs++; lignes.push((r.ok ? 'OK    ' : 'ECHEC ') + j.padEnd(26) + fmt.padEnd(9) + JSON.stringify(r) + (err.length ? ' ERR ' + err.join(' | ') : '')); await p.close();
  }
  fs.writeFileSync(path.join(OUT, process.env.KW_RAPPORT || 'rapport.txt'), lignes.join('\n') + '\n'); console.log(lignes.filter(l => !l.startsWith('OK')).join('\n')); console.log((lignes.length - echecs) + '/' + lignes.length + ' OK');
  await b.close(); srv.close(); process.exit(echecs ? 1 : 0);
})();
