// Point d'entrée Cloudflare de Kwélafé et de Studio : le worker OpenNext, plus un verrou sur les jeux en chantier.
// Seules les adresses listées dans run_worker_first (voir scripts/chantier.ts) arrivent ici avant les fichiers.
// Un jeu en chantier ne s'ouvre qu'à l'éditeur : on demande la réponse à /api/acces-jeu avec le cookie de session.
import ouvreNext from "./.open-next/worker.js";
import chantier from "./chantier.json";

export * from "./.open-next/worker.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/hors-ligne" || url.pathname === "/studio-hors-ligne") {
      return env.ASSETS.fetch(new URL(`${url.pathname}.html`, url.origin), { headers: request.headers, redirect: "manual" });
    }
    const m = url.pathname.match(/^\/jeux-3d\/([^/]+)/);
    if (m) {
      const id = decodeURIComponent(m[1]);
      const liste = env.APP_MODE === "studio" ? chantier.studio : chantier.app;
      if (liste.includes(id)) {
        const verif = await ouvreNext.fetch(
          new Request(new URL(`/api/acces-jeu?id=${encodeURIComponent(id)}`, url.origin), { headers: { cookie: request.headers.get("cookie") || "" } }),
          env, ctx);
        if (verif.status !== 200) {
          return new Response("Ce jeu n'est pas encore ouvert.", { status: 403, headers: { "cache-control": "no-store", "content-type": "text/plain; charset=utf-8" } });
        }
      }
      // Jeu ouvert (ou éditeur reconnu) : on sert le fichier tel quel, sans suivre les redirections (ex. ajout du « / » final).
      return env.ASSETS.fetch(request, { redirect: "manual" });
    }
    return ouvreNext.fetch(request, env, ctx);
  },
};
