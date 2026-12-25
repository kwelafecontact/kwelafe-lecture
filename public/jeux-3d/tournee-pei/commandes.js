/* Le poste de conduite : un volant qu'on tourne du doigt, deux pédales qu'on tient, un levier avant/arrière.
   Images rendues dans Blender (outils/tournee-pei/commandes.py). Toucher une commande coupe le pilote automatique. */
const COURSE = Math.PI * .75, borne = x => x < -1 ? -1 : x > 1 ? 1 : x;
export function creerCommandes(J, { klaxon }) {
  const $ = id => document.getElementById(id), volant = $('volant'), roue = volant.querySelector('img');
  let tenu = null, vu = 1e9;
  const main = () => { if (J.auto) { J.auto = false; dire(); } };
  function dire() { const a = $('auto'); a.textContent = J.auto ? 'Auto : oui' : 'Auto : non'; a.setAttribute('aria-pressed', String(J.auto)); }
  const rapport = () => { const l = $('levier'); l.querySelector('img').src = 'commandes/levier-' + (J.arriere ? 'ar' : 'av') + '.webp'; l.setAttribute('aria-label', J.arriere ? 'Marche arrière, toucher ou glisser pour avancer' : 'Marche avant, toucher ou glisser pour reculer'); };

  /* le volant : l'angle du doigt autour du moyeu ; un toucher bref au centre klaxonne */
  const autour = e => { const r = volant.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return { a: Math.atan2(y, x), d: Math.hypot(x, y) / r.width }; };
  volant.addEventListener('pointerdown', e => { e.preventDefault(); if (tenu) return; const p = autour(e); tenu = { id: e.pointerId, a: p.a, moyeu: p.d < .17, x: e.clientX, y: e.clientY, t: performance.now(), bouge: false }; try { volant.setPointerCapture(e.pointerId); } catch (_) {} });
  volant.addEventListener('pointermove', e => {
    if (!tenu || e.pointerId !== tenu.id) return;
    if (!tenu.bouge && Math.hypot(e.clientX - tenu.x, e.clientY - tenu.y) < 8) return;
    tenu.bouge = true; main(); const p = autour(e), d = Math.atan2(Math.sin(p.a - tenu.a), Math.cos(p.a - tenu.a)); tenu.a = p.a;
    if (p.d > .08) J.volant = borne(J.volant - d / COURSE); /* 1 : à gauche */
  });
  const lacher = e => { if (!tenu || e.pointerId !== tenu.id) return; if (tenu.moyeu && !tenu.bouge && performance.now() - tenu.t < 400 && e.type === 'pointerup') klaxon(); tenu = null; };
  volant.addEventListener('pointerup', lacher); volant.addEventListener('pointercancel', lacher);

  function pedale(id, champ) {
    const b = $(id); let doigt = null;
    b.addEventListener('pointerdown', e => { e.preventDefault(); main(); doigt = e.pointerId; J[champ] = 1; b.classList.add('appui'); try { b.setPointerCapture(e.pointerId); } catch (_) {} });
    const fin = e => { if (e.pointerId !== doigt) return; doigt = null; J[champ] = 0; b.classList.remove('appui'); };
    b.addEventListener('pointerup', fin); b.addEventListener('pointercancel', fin); b.addEventListener('lostpointercapture', fin);
  }
  pedale('accel', 'gaz'); pedale('frein', 'frein');

  /* le levier : glisser vers le haut ou le bas, ou toucher pour changer */
  const L = $('levier'); let y0 = null;
  const passer = ar => { main(); J.arriere = ar; rapport(); };
  L.addEventListener('pointerdown', e => { e.preventDefault(); y0 = e.clientY; try { L.setPointerCapture(e.pointerId); } catch (_) {} });
  L.addEventListener('pointerup', e => { if (y0 == null) return; const d = e.clientY - y0; y0 = null; passer(Math.abs(d) < 12 ? !J.arriere : d > 0); });
  L.addEventListener('pointercancel', () => { y0 = null; });
  $('auto').onclick = () => { J.auto = !J.auto; if (J.auto) { J.arriere = false; rapport(); } dire(); };

  /* au clavier : flèches */
  const T = {}, clavier = () => { J.gaz = T.ArrowUp ? 1 : 0; J.frein = T.ArrowDown ? 1 : 0; J.touche = (T.ArrowLeft ? 1 : 0) - (T.ArrowRight ? 1 : 0); };
  addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) { e.preventDefault(); main(); T[e.key] = 1; clavier(); } });
  addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) { delete T[e.key]; clavier(); } });
  dire(); rapport();
  return {
    /* à chaque pas : le volant revient seul quand on le lâche */
    pas(dt) { if (J.touche) J.volant = borne(J.volant + J.touche * dt * 3); else if (!tenu) J.volant *= Math.exp(-dt * 4); },
    dessiner(v) { const d = Math.round(-v * 135); if (d !== vu) { vu = d; roue.style.transform = 'rotate(' + d + 'deg)'; } }
  };
}
