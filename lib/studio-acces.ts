// Qui peut voir les écrans de Studio : le même contrôle que l'accueil et les fiches de jeux.
import { lireSession } from "./session";
import { client, abonnementActif } from "./donnees";
import { config } from "./config";

export async function accesStudio() {
  const session = await lireSession();
  if (!session) return { session: null, acces: false };
  if (session.admin || config.demo) return { session, acces: true };
  const c = await client(session);
  return { session, acces: abonnementActif(c) || !!c.studio };
}
