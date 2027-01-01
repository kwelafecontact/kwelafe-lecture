/* KwFX Tournage 1.0 (30 décembre 2026) : filmer une scène image par image et en faire un MP4, dans le navigateur.
   Demande de KWélafé : le décor de la route du littoral apparaissait pendant que la caméra avançait. Ici l'horloge de la scène est arrêtée :
   chaque image attend que tout soit chargé et dessiné. Un ordinateur lent met plus de temps, la vidéo reste fluide.
   KwFX_TOURNAGE.possible(largeur, hauteur, ips) -> le codec trouvé, ou null (WebCodecs manque)
   KwFX_TOURNAGE.durees(plans, secondes) -> la durée de chaque plan (calcul pur)
   KwFX_TOURNAGE.camera({ largeur, hauteur, ips, debit, Muxer, ArrayBufferTarget }) -> { image(canvas), finir() -> Blob, annuler() }
   HORLOGE : à poser dans une page avant ses propres scripts (jeux/film-labo/plateau.html). Pas de son, pas de voix. */
(function (racine) {
  'use strict';
  const FONDU = .17, MIN = 2.5;
  /* avc1 : profil haut, puis principal, puis de base ; le niveau 5.1 couvre le 1080 et le 1440 verticaux à 60 images */
  const CODECS = [['avc1.640033', 'avc'], ['avc1.4d0033', 'avc'], ['avc1.42e033', 'avc'], ['hvc1.1.6.L153.B0', 'hevc'], ['vp09.00.51.08', 'vp9'], ['av01.0.12M.08', 'av1']];
  const debitDe = (l, h, ips) => Math.round(l * h * ips * .2); /* 1080 × 1920 à 30 : 12 Mbit/s */
  async function possible(l, h, ips) {
    if (typeof racine.VideoEncoder !== 'function') return null;
    for (const [codec, sorte] of CODECS) for (const hardwareAcceleration of ['no-preference', 'prefer-software']) {
      const c = { codec, width: l, height: h, bitrate: debitDe(l, h, ips), framerate: ips, hardwareAcceleration, ...(sorte === 'avc' ? { avc: { format: 'avc' } } : {}) };
      try { const r = await racine.VideoEncoder.isConfigSupported(c); if (r.supported) return { ...c, sorte }; } catch (e) { /* codec inconnu ici */ }
    }
    return null;
  }
  /* partage le temps demandé entre les plans : aucun sous 2,5 s ni au-delà de son maximum ; on enlève des plans si le film est trop court pour tous */
  function durees(plans, secondes) {
    const n = Math.max(1, Math.min(plans.length, Math.floor((secondes + FONDU) / (MIN + FONDU)) || 1)), P = plans.slice(0, n).map(p => ({ plan: p, s: 0 }));
    let reste = secondes + (n - 1) * FONDU, libres = P.slice(); /* un fondu montre deux plans à la fois */
    while (libres.length) { const part = reste / libres.length, pleins = libres.filter(p => (p.plan.max || 12) <= part); if (!pleins.length) { libres.forEach(p => { p.s = part; }); reste = 0; break; } pleins.forEach(p => { p.s = p.plan.max || 12; reste -= p.s; }); libres = libres.filter(p => !pleins.includes(p)); }
    if (reste > .01) { const k = 1 + reste / P.reduce((a, p) => a + p.s, 0); P.forEach(p => { p.s *= k; }); } /* film plus long que ses plans : la caméra va plus lentement */
    return P;
  }
  const total = P => P.reduce((a, p) => a + p.s, 0) - Math.max(0, P.length - 1) * FONDU;
  async function camera(o) {
    const conf = await possible(o.largeur, o.hauteur, o.ips); if (!conf) throw new Error('Ce navigateur ne sait pas fabriquer de vidéo.');
    if (o.debit) conf.bitrate = o.debit; const { sorte, ...reglage } = conf, cible = new o.ArrayBufferTarget();
    const boite = new o.Muxer({ target: cible, video: { codec: sorte, width: o.largeur, height: o.hauteur, frameRate: o.ips }, fastStart: 'in-memory' });
    let erreur = null, n = 0; const enc = new racine.VideoEncoder({ output: (m, meta) => boite.addVideoChunk(m, meta), error: e => { erreur = e; } }); enc.configure(reglage);
    return { codec: conf.codec, get images() { return n; },
      async image(c, cle) { if (erreur) throw erreur; const f = new racine.VideoFrame(c, { timestamp: Math.round(n * 1e6 / o.ips), duration: Math.round(1e6 / o.ips) }); enc.encode(f, { keyFrame: !!cle || n % (o.ips * 2) === 0 }); f.close(); n++; while (enc.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 4)); },
      async finir() { await enc.flush(); if (erreur) throw erreur; enc.close(); boite.finalize(); return new Blob([cible.buffer], { type: 'video/mp4' }); },
      annuler() { try { enc.close(); } catch (e) { /* déjà fermé */ } } };
  }
  /* l'horloge du plateau : elle avance seule pendant le chargement, puis seulement quand on l'appelle. __pas(ms) joue une image de la page. */
  const HORLOGE = `(()=>{let now=0,q=[],n=0,fige=false,D0=Date.now(),av=D0;const vrai=Date.now.bind(Date);performance.now=()=>now;Date.now=()=>D0+now;
window.requestAnimationFrame=f=>{q.push([++n,f]);return n};window.cancelAnimationFrame=i=>{q=q.filter(x=>x[0]!==i)};
window.__pas=ms=>{now+=ms;const l=q;q=[];for(const x of l){try{x[1](now)}catch(e){console.error(e)}}};window.__fige=v=>{fige=v};window.__vrai=vrai;
setInterval(()=>{if(!fige)window.__pas(16)},16);let s=7;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647}})();`;
  racine.KwFX_TOURNAGE = { version: '1.0', FONDU, CODECS, HORLOGE, possible, debitDe, durees, total, camera };
  const SAVOIR = { sujet: 'tournage', version: '1.0', moduleNom: 'kwelafe-fx-tournage.js', resume: 'Mode Film : la scène est filmée image par image, horloge arrêtée et décor chargé, puis un MP4 est fabriqué dans le navigateur.',
    regles: ['Filmer hors du temps réel : l\'horloge de la page n\'avance que d\'une image à la fois.', 'Avant de filmer un plan, jouer tout le trajet de la caméra sans enregistrer, pour que son décor se charge.', 'Prendre l\'image juste après le dessin, dans le même tour, sinon la toile est vide.', 'Un nouveau lieu s\'ajoute dans jeux/film-labo/plans.js.', 'Une vidéo publiée ne nomme ni le moteur, ni les outils, ni les données.'],
    pieges: ['L\'onglet caché ralentit le tournage.', 'La vidéo n\'a pas de son.', 'Sans WebCodecs (vieux navigateur), pas de vidéo.'] };
  if (racine.KwFX_SAVOIRS) try { racine.KwFX_SAVOIRS.ajouter(SAVOIR, racine.KwFX_TOURNAGE); } catch (e) { /* registre absent */ }
  if (typeof module !== 'undefined') module.exports = racine.KwFX_TOURNAGE;
})(typeof window !== 'undefined' ? window : globalThis);
