// Bouton « Télécharger » : garde un jeu entier sur l'appareil pour y jouer sans connexion, et propose la mise à jour
// quand une nouvelle version est en ligne. Les fichiers sont ensuite servis par /sw.js.
//   <script src="../commun/telecharger-jeu.js" data-jeu="papang-news" defer></script>
(() => {
  const jeu = document.currentScript && document.currentScript.dataset.jeu, cote = jeu && document.currentScript.dataset.cote; // data-cote="droite" : le bouton laisse libre le milieu du haut (drapeau)
  if (!jeu || !window.caches || !('serviceWorker' in navigator) || !location.pathname.startsWith('/jeux-3d/')) return;
  const PREFIXE = `kwelafe-jeu-${jeu}--`;
  const MARQUE = `/jeux-3d/${jeu}/__installe.json`;
  const Mo = (n) => `${Math.max(1, Math.round(n / 1e6))} Mo`;

  async function installe() {
    for (const nom of await caches.keys()) {
      if (!nom.startsWith(PREFIXE)) continue;
      const r = await (await caches.open(nom)).match(MARQUE);
      if (r) return { nom, ...(await r.json()) };
    }
    return null;
  }
  async function enLigne() {
    try {
      const r = await fetch(`/jeux-3d/${jeu}/hors-ligne.json`, { cache: 'no-store', credentials: 'same-origin' });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  }

  async function telecharger(liste, ancien, progres) {
    try { await navigator.storage?.persist?.(); } catch {}
    const nom = PREFIXE + liste.version;
    const neuf = await caches.open(nom);
    const avant = ancien ? await caches.open(ancien.nom) : null;
    const file = [...liste.fichiers];
    let fait = 0;
    const un = async (f) => {
      if (await neuf.match(f.u)) return; // reprise après une coupure
      if (avant && ancien.empreintes[f.u] === f.h) {
        const r = await avant.match(f.u);
        if (r) { await neuf.put(f.u, r); return; }
      }
      for (let essai = 1; ; essai++) {
        try {
          const r = await fetch(f.u, { cache: 'reload', credentials: 'same-origin' });
          if (!r.ok || r.redirected) throw new Error(`réponse ${r.status}`);
          const b = await r.blob();
          if (b.size !== f.t) throw new Error('fichier incomplet');
          await neuf.put(f.u, new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } }));
          return;
        } catch (e) { if (essai >= 3 || e.name === 'QuotaExceededError') throw e; await new Promise((ok) => setTimeout(ok, 1500 * essai)); }
      }
    };
    let panne = null;
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (file.length && !panne) {
        const f = file.shift();
        try { await un(f); fait += f.t; progres(fait / liste.taille); } catch (e) { panne = e; }
      }
    }));
    if (panne) throw panne;
    const empreintes = Object.fromEntries(liste.fichiers.map((f) => [f.u, f.h]));
    await neuf.put(MARQUE, new Response(JSON.stringify({ version: liste.version, taille: liste.taille, empreintes }), { headers: { 'Content-Type': 'application/json' } }));
    for (const n of await caches.keys()) if (n.startsWith(PREFIXE) && n !== nom) await caches.delete(n);
    // La page du site qui entoure le jeu doit aussi s'ouvrir sans connexion.
    const sw = (await navigator.serviceWorker.ready).active;
    sw?.postMessage({ kw: 'prechauffer', urls: [`/jeux/3d/${jeu}`] });
  }

  async function demarrer() {
    try { await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }); } catch { return; }
    let la = await installe();
    const liste = await enLigne();
    if (!la && !liste) return;

    const hote = document.createElement('div');
    hote.id = 'kwTelecharger';
    const racine = hote.attachShadow({ mode: 'open' });
    racine.innerHTML = `<style>
      .puce,.carte{position:fixed;z-index:2147483000;font-family:system-ui,-apple-system,sans-serif;color:#fff;background:rgba(10,20,45,.92);border:1px solid rgba(255,216,77,.8)}
      .puce{left:50%;transform:translateX(-50%);top:max(8px,env(safe-area-inset-top));border-radius:999px;padding:8px 14px;font-size:14px;font-weight:700;cursor:pointer;white-space:nowrap}
      .puce.droite{left:auto;right:max(12px,env(safe-area-inset-right));transform:none}
      .carte{left:50%;top:50%;transform:translate(-50%,-50%);width:min(360px,calc(100vw - 32px));box-sizing:border-box;border-radius:18px;padding:18px;text-align:center;font-size:15px;line-height:1.45}
      .carte button{font:inherit;font-weight:800;border-radius:999px;border:0;padding:11px 18px;margin:6px 4px 0;cursor:pointer;background:#ffc400;color:#16264a}
      .carte button.doux{background:transparent;color:#fff;border:1px solid #fff8}
      progress{width:100%;height:14px;margin-top:10px;accent-color:#ffc400}
      [hidden]{display:none}
    </style><button class="puce" type="button"></button><div class="carte" role="dialog" aria-label="Version hors ligne" hidden></div>`;
    for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click', 'wheel']) hote.addEventListener(t, (e) => e.stopPropagation());
    document.body.appendChild(hote);
    const puce = racine.querySelector('.puce');
    if (cote) puce.classList.add(cote);
    const carte = racine.querySelector('.carte');
    let enCours = false;
    const nouvelle = () => !!(la && liste && la.version !== liste.version);

    const majPuce = () => { puce.textContent = nouvelle() ? '🔄 Mettre à jour' : la ? '✓ Hors ligne' : '⬇️ Télécharger'; };
    const montrer = (texte, boutons) => {
      carte.hidden = false;
      carte.innerHTML = `<div>${texte}</div>`;
      for (const [nom, action, doux] of boutons) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = nom; if (doux) b.className = 'doux';
        b.onclick = action; carte.appendChild(b);
      }
    };
    const fermer = () => { carte.hidden = true; };

    async function lancer() {
      enCours = true;
      montrer('<strong>Téléchargement en cours…</strong><br>Garde le jeu ouvert.<progress max="1" value="0"></progress><div class="pc">0 %</div>', []);
      // Le jeu attend pendant ce temps : le téléchargement va bien plus vite et l'appareil chauffe moins.
      const raf = window.requestAnimationFrame;
      const enAttente = [];
      window.requestAnimationFrame = (f) => { enAttente.push(f); return 0; };
      let veille = null;
      try { veille = await navigator.wakeLock?.request('screen'); } catch {}
      try {
        await telecharger(liste, la, (p) => {
          const barre = carte.querySelector('progress');
          if (barre) { barre.value = p; carte.querySelector('.pc').textContent = `${Math.floor(p * 100)} %`; }
        });
        la = await installe();
        montrer('<strong>C’est prêt.</strong><br>Le jeu est sur cet appareil. Relance-le pour jouer depuis la version enregistrée.', [
          ['Relancer', () => location.reload()], ['Plus tard', fermer, true]]);
      } catch (e) {
        montrer(e.name === 'QuotaExceededError'
          ? 'Il n’y a pas assez de place sur cet appareil.'
          : 'Le téléchargement s’est arrêté. Vérifie la connexion : il reprendra où il en était.', [['Réessayer', lancer], ['Fermer', fermer, true]]);
      }
      try { await veille?.release(); } catch {}
      window.requestAnimationFrame = raf;
      for (const f of enAttente) raf.call(window, f);
      enCours = false; majPuce();
    }

    const proposer = () => {
      if (nouvelle()) montrer('<strong>Une nouvelle version est disponible.</strong><br>Mettre à jour la version hors ligne ?', [['Mettre à jour', lancer], ['Plus tard', fermer, true]]);
      else if (la) montrer(`Ce jeu est enregistré sur cet appareil (${Mo(la.taille)}).`, [['Fermer', fermer], ['Supprimer', async () => {
        await caches.delete(la.nom); la = null; majPuce(); fermer();
      }, true]]);
      else montrer(`<strong>Télécharger le jeu</strong><br>${Mo(liste.taille)} à enregistrer. Le Wi-Fi est conseillé. Ensuite, il se joue sans connexion.`, [['Télécharger', lancer], ['Plus tard', fermer, true]]);
    };
    puce.onclick = () => { if (!enCours) proposer(); };
    majPuce();
    // Dès qu'on touche le jeu (image ou bouton), le bouton s'efface : il ne cache rien pendant la partie.
    addEventListener('pointerdown', (e) => { if (!e.composedPath().includes(hote) && !enCours && carte.hidden) puce.hidden = true; }, true);
    if (nouvelle()) proposer();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', demarrer, { once: true }); else demarrer();
})();
