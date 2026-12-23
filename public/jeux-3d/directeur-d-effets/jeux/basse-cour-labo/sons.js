/* sons.js : ce que chaque bête fait entendre quand elle fait un geste. Bruitages (outils/basse-cour-sons), jamais de voix. Le son part d'un toucher, jamais tout seul. */
const RACINE = new URL('./sons/', import.meta.url).href;
/* nom du bruit donné par le module -> son selon la bête ; [son, force, hauteur] */
const VOL = { poule: ['poule-alerte', .9, 1], coq: ['poule-alerte', .95, .84], kanar: ['kanar-souffle', .8, 1], zwa: ['zwa-cri', .9, 1], dinde: ['dinde-glouglou', .7, 1.05], pintade: ['pintade-cri', .8, 1], pigeon: ['aile-petite', .8, 1], poussin: ['poussin-piaille', .9, 1], caneton: ['poussin-piaille', .8, .86] };
const famille = id => id.startsWith('coq') ? 'coq' : id.split('-')[0];
function choix(nom, a) {
  const f = famille(a.id), petit = a.ana.m < .2, L = { bec: ['pas-oiseau', petit ? .12 : .3, petit ? 1.7 : 1.15], eau: ['eau-bec', petit ? .25 : .6, 1], alerte: VOL[f], fuite: VOL[f], ailes: a.ana.m < 1 ? ['aile-petite', .8, 1] : ['aile-grande', .9, a.ana.m > 4 ? .8 : 1], gratte: ['tangue-fouille', .5, 1.1], poussiere: ['tortue-sable', .5, 1.15], chant: ['kok-chant', 1, 1], danse: ['aile-grande', .5, 1.2], appel: ['kok-appel', .9, 1], roue: ['tortue-sable', .35, .8], glouglou: ['dinde-glouglou', 1, 1], cri: f === 'zwa' ? ['zwa-cri', 1, 1] : ['pintade-cri', 1, 1], barbote: ['eau-nage', .7, 1], souffle: ['kanar-souffle', .9, 1], siffle: ['zwa-siffle', 1, 1], broute: ['tortue-broute', .35, 1.25], roucoule: ['pigeon-roucoule', .9, 1], piaille: ['poussin-piaille', .8, f === 'caneton' ? .86 : 1], glousse: ['poule-glousse', .7, 1] };
  if (a.sabot) { const cab = a.cabri, ti = !!a.leader || a.ana.m < 8, cri = cab ? [ti ? 'ti-kabri-bele' : 'kabri-bele', .9, a.ana.m > 40 ? .84 : 1] : null, gr = ['koshon-grogne', ti ? .6 : .9, ti ? 1.75 : 1], S_ = { bele: cri, appelle: cri || gr, alerte: cab ? null : ['koshon-alerte', .7, ti ? 1.6 : 1], fuite: cri || ['koshon-alerte', .9, ti ? 1.6 : 1], grogne: gr, broute: ['tortue-broute', .6, cab ? 1.25 : .9], fouit: ['tangue-fouille', .7, .75], boue: ['boue', .8, 1], eau: ['eau-bec', .6, .75], saut: ['pas-oiseau', .5, .7] }; return S_[nom] || null; }
  return L[nom] || null;
}
export async function creerSons(o = {}) {
  const C = window.AudioContext || window.webkitAudioContext; if (!C) throw new Error('Pas de son sur cet appareil'); const ctx = o.ctx || new C(), sortie = ctx.createGain(), tampon = {}, joue = {}; sortie.gain.value = .75; sortie.connect(ctx.destination); if (ctx.resume) ctx.resume();
  const idx = await (await fetch(RACINE + 'index.json')).json(), tout = await (await fetch(RACINE + idx.fichier)).arrayBuffer(); let actif = true, fond = null;
  const lire = n => tampon[n] = tampon[n] || new Promise((ok, ko) => { const q = idx.sons[n]; if (!q) return ko(new Error(n)); ctx.decodeAudioData(tout.slice(q[0], q[0] + q[1]), ok, ko); });
  await Promise.all(Object.keys(idx.sons).map(n => lire(n).catch(() => { S.manque.push(n); })));
  async function jouer(nom, a, force = 1, cote = 0) {
    if (!actif) return false; const q = choix(nom, a); if (!q) return false; const t = ctx.currentTime, cle = a.n + q[0]; if (joue[cle] > t) return false; const b = await lire(q[0]).catch(() => null); if (!b) return false; joue[cle] = t + b.duration / q[2] * .9;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; /* chaque bête garde sa hauteur de voix : quelques pour cent selon son numéro, par la suite d'or */ s.playbackRate.value = q[2] * (1 + .07 * ((a.n * .6180339887) % 1 - .5)); g.gain.value = Math.min(1, q[1] * force); let fin = g; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, cote)); g.connect(p); fin = p; } s.connect(g); fin.connect(sortie); s.start(); S.joues.push(nom + ':' + q[0]); return true;
  }
  const S = { ctx, sortie, manque: [], joues: [], jouer, get actif() { return actif; }, basculer() { actif = !actif; sortie.gain.setTargetAtTime(actif ? .75 : 0, ctx.currentTime, .05); return actif; } };
  lire('ambiance-jardin').then(b => { fond = ctx.createBufferSource(); const g = ctx.createGain(); g.gain.value = .10; fond.buffer = b; fond.loop = true; fond.connect(g); g.connect(sortie); fond.start(); }).catch(() => {}); return S;
}
