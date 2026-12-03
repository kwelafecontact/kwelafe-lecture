/* Lance toutes les suites sur Game (et la Reference pour avant/après) ; écrit les résultats bruts dans Results/. Usage : node Tests/run-all.js [--sans-navigateur] */
var cp = require('child_process'), fs = require('fs'), path = require('path');
var R = path.resolve(__dirname, '..'), out = path.join(R, 'Results'), sansNav = process.argv.indexOf('--sans-navigateur') >= 0;
function run(nom, args, fichier, tmax) {
  var t0 = Date.now(), r = cp.spawnSync('node', args, { cwd: R, encoding: 'utf8', maxBuffer: 1 << 28, timeout: tmax || 280000 });
  fs.writeFileSync(path.join(out, fichier), r.stdout || ''); if (r.stderr) fs.writeFileSync(path.join(out, fichier.replace(/\.json$/, '.err')), r.stderr);
  var res = null; try { var d = JSON.parse(r.stdout); res = d.resume || (d.total != null ? { total: d.total, reussis: d.reussis } : (d.stats ? { violations: Object.keys(d.violations || {}).length, echangesValides: d.stats.echangesValides } : d)); } catch (e) { res = { illisible: true }; }
  console.log(nom.padEnd(34), 'code', r.status, Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(res).slice(0, 160));
  return r.status === 0;
}
var ok = true;
ok = run('sim Game (>=10 000 échanges)', ['Tests/sim.js', 'Game/src', '10000'], 'sim-APRES-game.json') && ok;
ok = run('sim Reference', ['Tests/sim.js', 'Reference/src', '10000'], 'sim-AVANT-reference.json') && ok;
ok = run('unit Game', ['Tests/unit.js', 'Game/src'], 'unit-game.json') && ok;
ok = run('persistance Game', ['Tests/persistence.js', 'Game/src'], 'persistence-game.json') && ok;
ok = run('100 niveaux Game vs Reference', ['Tests/levels.js', 'Game', 'Reference'], 'levels-game.json') && ok;
ok = run('modules Game', ['Tests/modules.js', 'Game'], 'modules-game.json') && ok;
ok = run('grilles Game', ['Tests/grilles.js', 'Game/src'], 'grilles-game.json') && ok;
if (!sansNav) { ok = run('navigateur Game', ['Tests/browser.js', 'Game'], 'browser-APRES-game.json') && ok; run('navigateur Reference (avant)', ['Tests/browser.js', 'Reference'], 'browser-AVANT-reference.json'); }
console.log(ok ? 'TOUT PASSE' : 'ÉCHEC'); process.exit(ok ? 0 : 1);
