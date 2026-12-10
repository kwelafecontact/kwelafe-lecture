// Kwélafé Production : le letchi précieux qui passe, pour les jeux qui n'en ont pas dans leur décor.
// Toutes les 3 à 5 minutes de jeu (cadencePrecieux), un letchi précieux traverse l'écran pendant 12 secondes.
// Le toucher le brise : +3 letchis dans le portefeuille du site (action « partie », precieux: 1, idPartie unique).
// Jamais de perte : s'il passe sans être touché, rien n'est retiré. Inerte hors du site ou sans compte.
//   <script type="module" src="../commun/letchi-precieux-flottant.js" data-jeu="mon-jeu"></script>
import { cadencePrecieux } from './letchi-precieux.js';

const IMG = '/visuels/letchi-precieux.webp';
const balise = document.querySelector('script[data-jeu][src*="letchi-precieux-flottant"]');
const jeu = (balise && balise.dataset.jeu) || (location.pathname.split('/').filter(Boolean).filter(x => !/\.html?$/.test(x)).slice(-1)[0]);
const DUREE = 12;

if (location.pathname.includes('/jeux-3d/') && !window.__ltFlottant) {
  window.__ltFlottant = true;
  const css = document.createElement('style');
  css.textContent = `.ltFlot{position:fixed;z-index:60;left:0;top:0;width:78px;height:78px;margin:-39px 0 0 -39px;padding:0;border:0;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;filter:drop-shadow(0 0 14px rgba(255,90,140,.95));will-change:transform}
.ltFlot img{width:100%;height:100%;display:block;pointer-events:none}
.ltFlot::before{content:"";position:absolute;inset:-18px;border-radius:50%}
.ltFlotToast{position:fixed;z-index:61;left:50%;top:max(78px,calc(env(safe-area-inset-top) + 66px));transform:translateX(-50%);padding:9px 18px;border-radius:999px;background:rgba(32,6,16,.86);border:1.5px solid #ff9cc0;color:#ffd0e0;font:800 17px/1.2 system-ui,sans-serif;pointer-events:none;box-shadow:0 0 22px rgba(255,90,140,.7);animation:ltFlotT 2.8s ease-out forwards}
.ltFlotEclat{position:fixed;z-index:61;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#ff9cc0;box-shadow:0 0 10px #ff5a8e;pointer-events:none}
@keyframes ltFlotT{0%{opacity:0;transform:translate(-50%,-10px) scale(.9)}12%{opacity:1;transform:translate(-50%,0) scale(1.08)}20%{transform:translate(-50%,0) scale(1)}85%{opacity:1}100%{opacity:0}}`;
  document.head.appendChild(css);

  let actif = false, enCours = false;
  const solde = async () => { try { const r = await fetch('/api/letchis?jeu=' + encodeURIComponent(jeu), { credentials: 'same-origin' }); if (!r.ok) return false; const j = await r.json(); return !!j.actif; } catch (e) { return false; } };
  solde().then(v => { actif = v; });

  const toast = t => { const d = document.createElement('div'); d.className = 'ltFlotToast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2900); };
  const eclats = (x, y) => {
    for (let i = 0; i < 14; i++) {
      const e = document.createElement('div'); e.className = 'ltFlotEclat'; e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.appendChild(e);
      const a = (i / 14) * Math.PI * 2, d = 60 + Math.random() * 60;
      e.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(.2)`, opacity: 0 }], { duration: 650 + Math.random() * 300, easing: 'ease-out' }).onfinish = () => e.remove();
    }
  };
  async function crediter() {
    const idPartie = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    try {
      const r = await fetch('/api/letchis', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'partie', jeu, mode: 'probleme', idPartie, score: 0, coupes: 0, precieux: 1, multi: 0 }) });
      if (!r.ok) return;
      const j = await r.json(); if (!j.actif || !j.etat) return;
      const b = document.querySelector('#ltPastille b'); if (b) b.textContent = j.etat.solde;
      if (j.gains && j.gains.total > 0) toast('Letchi précieux ! +' + j.gains.total);
    } catch (e) { /* hors connexion : pas de gain, rien n'est perdu */ }
  }
  function lancer() {
    enCours = true;
    const W = innerWidth, H = innerHeight, y0 = H * (0.28 + Math.random() * 0.3), amp = 18 + Math.random() * 22, ph = Math.random() * 6.28;
    const droite = Math.random() < 0.5;
    const b = document.createElement('button'); b.className = 'ltFlot'; b.setAttribute('aria-label', 'Letchi précieux : touche-le'); b.innerHTML = `<img src="${IMG}" alt="">`;
    document.body.appendChild(b);
    const t0 = performance.now(); let pris = false, raf = 0;
    const fin = () => { cancelAnimationFrame(raf); b.remove(); enCours = false; };
    const pas = t => {
      if (pris) return;
      const k = (t - t0) / 1000 / DUREE; if (k >= 1) { fin(); return; }
      const x = droite ? -50 + (W + 100) * k : W + 50 - (W + 100) * k;
      const y = y0 + Math.sin(k * 12 + ph) * amp;
      b.style.transform = `translate(${x}px,${y}px) rotate(${Math.sin(k * 9) * 14}deg) scale(${1 + Math.sin(k * 20) * 0.06})`;
      raf = requestAnimationFrame(pas);
    };
    const prendre = e => {
      if (pris) return; pris = true; if (e && e.preventDefault) e.preventDefault();
      const r = b.getBoundingClientRect(); eclats(r.left + r.width / 2, r.top + r.height / 2);
      b.animate([{ opacity: 1 }, { opacity: 0, transform: b.style.transform + ' scale(1.7)' }], { duration: 260 }).onfinish = fin;
      try { if (window.KwLetchisFin && KwLetchisFin.lt && KwLetchisFin.lt.gagnerVisuel) KwLetchisFin.lt.gagnerVisuel(3); } catch (err) {}
      crediter();
    };
    b.addEventListener('pointerdown', prendre); b.addEventListener('click', prendre);
    raf = requestAnimationFrame(pas);
  }
  setInterval(() => { if (actif && !enCours && !document.hidden && cadencePrecieux.demander()) lancer(); }, 1000);
  window.KwLetchiFlottant = { lancer: () => { if (!enCours) lancer(); } };
}
