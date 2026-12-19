import { config } from "./config";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { lireSession } from "./session";
import { aAcces, client, livresPublies, progressions, abonnementActif } from "./donnees";
import { favorisDe } from "./stats";
import { groupeDeSession, selectionDe } from "./etablissements";
import { publicsDe } from "./organisation";
import { SESSION_VISITEUR_ANONYME, clientAnonyme } from "./visiteur";

/**
 * Charge tout ce dont une page a besoin, ou renvoie vers l'écran de connexion.
 * { ouvert: true } : page du gratuit (accueil, catalogue, fiches, Gratuit, Découvrir). Sans session,
 * la page s'ouvre avec un visiteur anonyme (aucun droit, aucune écriture en base) au lieu de renvoyer
 * vers /bienvenue. Les droits restent calculés par aAcces : un livre payant ne s'ouvre jamais.
 */
export async function contexte(options?: { ouvert?: boolean; suite?: string }) {
  const lue = await lireSession();
  // suite : page qui a besoin d'un cookie visiteur (jeux, Coin des enfants) : on le crée en passant, sans écran, puis on revient ici.
  if (!lue && options?.suite) redirect(`/auth/visiteur?suite=${encodeURIComponent(options.suite)}`);
  if (!lue && !options?.ouvert) redirect("/bienvenue");
  const anonyme = !lue;
  const session = lue ?? SESSION_VISITEUR_ANONYME;
  const [c, tousLivres, progs, favoris] = anonyme
    ? [clientAnonyme(), await livresPublies(), [] as Awaited<ReturnType<typeof progressions>>, new Set<string>()]
    : await Promise.all([client(session), livresPublies(), progressions(session.cid), favorisDe(session.cid)]);
  let livres = tousLivres;
  if (session.eleve) {
    // Élève : uniquement la sélection de son enseignant ; sans sélection, les livres jeunesse
    const info = await groupeDeSession(session);
    const sel = info ? selectionDe(info.groupe) : [];
    livres = sel.length ? tousLivres.filter((l) => sel.includes(l.id)) : tousLivres.filter((l) => publicsDe(l).some((p) => p === "tout-petits" || p === "enfants"));
  }
  // Réglage « masquer les livres d'horreur » (Réglages de l'app)
  const jar = await cookies();
  if (jar.get("kw_sans_horreur")?.value === "1") livres = livres.filter((l) => l.univers !== "horreur");
  const prog = new Map(progs.map((p) => [p.livre_id, p]));
  const acces = new Map(livres.map((l) => [l.id, aAcces(c, l, session)]));
  return { session, client: c, livres, progs, prog, acces, favoris, abonne: abonnementActif(c) || (config.studio && !!c.studio), studio: !!c.studio };
}
