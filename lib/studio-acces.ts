// Qui peut voir les écrans de Studio : le même contrôle que l'accueil et les fiches de jeux.
import { lireSession } from "./session";

export async function accesStudio() {
  const session = await lireSession();
  if (!session) return { session: null, acces: false };
  // Les jeux de Studio sont gratuits pour tout le monde (plus d'abonnement Studio depuis le 8/12/2026).
  return { session, acces: true };
}
