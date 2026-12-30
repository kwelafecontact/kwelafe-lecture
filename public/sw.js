// Service worker Kwélafé Lecture : met en cache l'interface, JAMAIS le contenu des livres.
// v2 (nov. 2026) :
//  - un fichier de la coquille manquant ne bloque plus l'installation ;
//  - seules les réponses valides sont mises en cache (avant, une erreur pendant un déploiement
//    pouvait rester en cache et empêcher un jeu de se charger) ;
//  - le cache est borné et les anciennes versions sont supprimées ;
//  - les jeux (/jeux-3d/) et leurs modèles ne passent jamais par ce cache.
// v3 (26 nov. 2026) : seuls les FICHIERS (images, sons…) de /jeux/ sont gardés « cache d'abord ».
//  Avant, les pages et données des jeux 2D (/jeux/fusion-pei, ?_rsc=…) l'étaient aussi :
//  une mise à jour d'un jeu n'arrivait jamais sur un appareil qui l'avait déjà ouvert.
// v14 (1 déc. 2026) : Kwélafé Studio. Les pages /studio sont gardées pour le hors connexion (jamais une page de connexion
//  atteinte par redirection), avec leur propre page « pas de connexion ». Les jeux 3D restent exclus du cache.
const CACHE = "kwelafe-v14";
const CACHE_PAGES = "kwelafe-pages-v2";
// v5 : livres hors connexion, lus chiffrés depuis IndexedDB (/c/hl/<livre>/<fichier>) // pages et jeux gardés pour le hors connexion (jamais les livres)
const PAGE_HORS_LIGNE = "/hors-ligne"; // servie par Cloudflare à partir de public/hors-ligne.html
const PAGE_HORS_LIGNE_STUDIO = "/studio-hors-ligne"; // public/studio-hors-ligne.html
const COQUILLE = ["/manifest.webmanifest", "/icone-192.png?v=2", "/icone-512.png?v=2", PAGE_HORS_LIGNE, PAGE_HORS_LIGNE_STUDIO];
const MAX_ENTREES = 160;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // un fichier manquant ne doit pas empêcher l'installation
      .then((c) => Promise.all(COQUILLE.map((u) => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== CACHE && k !== CACHE_PAGES && !k.startsWith("kwelafe-jeu-")).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

async function borner(cache) {
  const cles = await cache.keys();
  for (let i = 0; i < cles.length - MAX_ENTREES; i++) await cache.delete(cles[i]);
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/c/hl/")) { e.respondWith(livreHorsLigne(url.pathname)); return; }
  if (url.pathname.startsWith("/c/") || url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;
  if (url.pathname.startsWith("/jeux-3d/")) {
    // hors-ligne.json dit quelle version est en ligne : toujours par le réseau
    if (!url.pathname.endsWith("/hors-ligne.json")) e.respondWith(jeuTelecharge(e, url));
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    // Fichiers versionnés par leur nom : cache d'abord, réseau sinon
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((rep) => {
      if (rep.ok && rep.type === "basic") {
        const copie = rep.clone();
        e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copie).then(() => borner(c))));
      }
      return rep;
    })));
    return;
  }
  // Images des jeux, avatars, marque-pages, logos : cache d'abord
  const fichier = /\.(webp|png|jpe?g|gif|svg|avif|mp3|m4a|ogg|wav|glb|woff2?)$/i.test(url.pathname);
  if ((fichier && /^\/(jeux|avatars|marque-pages)\//.test(url.pathname)) || /^\/logo-/.test(url.pathname)) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((rep) => {
      if (rep.ok && rep.type === "basic") { const copie = rep.clone(); e.waitUntil(caches.open(CACHE_PAGES).then((c) => c.put(e.request, copie))); }
      return rep;
    })));
    return;
  }
  if (e.request.mode === "navigate") {
    // Pages de l'app (jamais le lecteur ni les livres) : réseau d'abord, copie gardée pour le hors connexion
    const gardable = /^\/($|portails|jeux|ecole|classe|catalogue|livres|compte|mes-livres-hors-ligne|studio)/.test(url.pathname);
    const studio = url.pathname.startsWith("/studio");
    e.respondWith(
      fetch(e.request).then((rep) => {
        if (gardable && rep.ok && rep.type === "basic" && !(studio && rep.redirected)) { const copie = rep.clone(); e.waitUntil(caches.open(CACHE_PAGES).then((c) => c.put(url.pathname, copie))); }
        return rep;
      }).catch(() => caches.match(url.pathname, { cacheName: CACHE_PAGES }).then((r) => r || caches.match(studio ? PAGE_HORS_LIGNE_STUDIO : PAGE_HORS_LIGNE)).then((r) => r || Response.error()))
    );
  }
});

// Jeux téléchargés (bouton « Télécharger », public/jeux-3d/commun/telecharger-jeu.js) : servis depuis l'appareil.
// Un fichier partagé (commun/) n'est pris que dans la copie du jeu qui le demande : un jeu non téléchargé reste à jour.
async function jeuTelecharge(e, url) {
  try {
    let id = url.pathname.split("/")[2];
    if (id === "commun" || e.request.mode !== "navigate") {
      const client = e.clientId ? await self.clients.get(e.clientId) : null;
      const m = client && new URL(client.url).pathname.match(/^\/jeux-3d\/([^/]+)\//);
      if (m) id = m[1];
    }
    const prefixe = `kwelafe-jeu-${id}--`;
    for (const nom of await caches.keys()) {
      if (!nom.startsWith(prefixe)) continue;
      const cache = await caches.open(nom);
      const marque = await cache.match(`/jeux-3d/${id}/__installe.json`);
      if (!marque) continue; // téléchargement pas terminé
      const rep = await cache.match(url.pathname, { ignoreSearch: true });
      if (!rep) continue;
      // Avec du réseau, un fichier qui a changé en ligne vient du réseau : une ancienne copie ne cache jamais une mise à jour.
      const ligne = await empreintesEnLigne(id, e.request.mode === "navigate");
      if (ligne && ligne.has(url.pathname)) {
        if (!COPIES.has(nom)) COPIES.set(nom, (await marque.json()).empreintes || {});
        if (COPIES.get(nom)[url.pathname] !== ligne.get(url.pathname)) {
          try { const neuf = await fetch(e.request); if (neuf.ok) return neuf; } catch {}
        }
      }
      return morceau(e.request, rep);
    }
  } catch {}
  return fetch(e.request);
}
// Les empreintes de la version en ligne, relues à chaque ouverture du jeu puis toutes les cinq minutes.
// Sans réponse en 4 secondes (pas de réseau), la copie de l'appareil sert seule.
const COPIES = new Map(), LIGNE = new Map();
function empreintesEnLigne(id, ouverture) {
  const l = LIGNE.get(id);
  if (l && !ouverture && Date.now() - l.t < 300000) return l.p;
  const stop = new AbortController();
  const fin = setTimeout(() => stop.abort(), 4000);
  const p = fetch(`/jeux-3d/${id}/hors-ligne.json`, { cache: "no-store", credentials: "same-origin", signal: stop.signal })
    .then((r) => (r.ok ? r.json() : null)).then((j) => j && new Map(j.fichiers.map((f) => [f.u, f.h])))
    .catch(() => null).finally(() => clearTimeout(fin));
  LIGNE.set(id, { t: Date.now(), p });
  return p;
}
// Safari demande les sons par morceaux (Range) et refuse une réponse entière.
async function morceau(requete, rep) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(requete.headers.get("range") || "");
  if (!m || (!m[1] && !m[2])) return rep;
  const b = await rep.blob();
  const debut = m[1] ? Number(m[1]) : Math.max(0, b.size - Number(m[2]));
  const fin = m[1] && m[2] ? Math.min(Number(m[2]), b.size - 1) : b.size - 1;
  if (debut > fin) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${b.size}` } });
  return new Response(b.slice(debut, fin + 1), { status: 206, headers: {
    "Content-Type": rep.headers.get("Content-Type") || "application/octet-stream",
    "Content-Range": `bytes ${debut}-${fin}/${b.size}`, "Accept-Ranges": "bytes", "Content-Length": String(fin - debut + 1),
  } });
}

// Préparer les jeux pour le hors connexion : on garde chaque page de jeu et tous ses fichiers
self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.kw !== "prechauffer" || !Array.isArray(d.urls)) return;
  e.waitUntil((async () => {
    const pages = await caches.open(CACHE_PAGES);
    const statiques = await caches.open(CACHE);
    let fait = 0;
    for (const u of d.urls) {
      try {
        const rep = await fetch(u, { credentials: "same-origin" });
        if (!rep.ok || (rep.redirected && u.startsWith("/studio"))) continue; // jamais une page de connexion gardée à la place d'une page Studio
        const html = await rep.clone().text();
        await pages.put(new URL(u, location.origin).pathname, rep);
        const fichiers = [...new Set(html.match(/\/(_next\/static|jeux|avatars)\/[^"'\s)\\]+/g) || [])];
        for (const f of fichiers) {
          const c = f.startsWith("/_next/") ? statiques : pages;
          if (!(await c.match(f))) { try { const r = await fetch(f); if (r.ok) await c.put(f, r); } catch {} }
        }
      } catch {}
      fait++;
      const clients = await self.clients.matchAll();
      clients.forEach((c) => c.postMessage({ kw: "progression-hors-ligne", fait, total: d.urls.length }));
    }
  })());
});

// Livres téléchargés : déchiffrés à la volée, jamais stockés en clair
function ouvrirHL() {
  return new Promise((ok, ko) => { const r = indexedDB.open("kwelafe-hl", 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore("cle"); d.createObjectStore("livres"); d.createObjectStore("fichiers"); }; r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
}
function lireHL(d, magasin, cle) {
  return new Promise((ok) => { const r = d.transaction(magasin).objectStore(magasin).get(cle); r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined); });
}
async function livreHorsLigne(chemin) {
  try {
    const reste = decodeURIComponent(chemin.slice("/c/hl/".length));
    const id = reste.split("/")[0];
    const d = await ouvrirHL();
    const [livre, k, f] = await Promise.all([lireHL(d, "livres", id), lireHL(d, "cle", "k"), lireHL(d, "fichiers", reste)]);
    if (!livre || !k || !f) return new Response("Introuvable", { status: 404 });
    if (livre.expire < Date.now()) return new Response("Expiré", { status: 403 });
    const clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: f.iv }, k, f.data);
    return new Response(clair, { headers: { "Content-Type": f.type, "Cache-Control": "no-store" } });
  } catch { return new Response("Erreur", { status: 500 }); }
}

/* ---------------------------------------------------------------------------
   Rappel du jour (notifications). v1, 30 nov. 2026.
   Le message arrive chiffré depuis le serveur Kwélafé ; on l'affiche, et le
   toucher ouvre l'app à la bonne page. Rien n'est enregistré ici.
   --------------------------------------------------------------------------- */
self.addEventListener("push", (e) => {
  let d = { titre: "Kwélafé", texte: "Votre rendez-vous du jour vous attend.", lien: "/" };
  try { if (e.data) d = Object.assign(d, e.data.json()); } catch { try { d.texte = e.data.text(); } catch {} }
  e.waitUntil(
    self.registration.showNotification(d.titre, {
      body: d.texte,
      icon: "/icone-192.png?v=2",
      badge: "/icone-192.png?v=2",
      tag: "kwelafe-zordi",
      renotify: true,
      data: { lien: d.lien || "/" },
    })
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const lien = (e.notification.data && e.notification.data.lien) || "/";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((fenetres) => {
      for (const f of fenetres) {
        if (f.url.indexOf(self.location.origin) === 0 && "focus" in f) { f.navigate(lien); return f.focus(); }
      }
      return self.clients.openWindow(lien);
    })
  );
});
