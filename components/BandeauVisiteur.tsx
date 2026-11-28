// Rappel affiché en mode visiteur : ce qui est ouvert, et comment tout débloquer.
import { config } from "@/lib/config";

export default function BandeauVisiteur() {
  return (
    <section className="bandeau-visiteur" aria-label="Mode visiteur">
      <div>
        <b>Mode visiteur</b>
        <span>Tu peux voir toutes les couvertures et tous les résumés, et jouer au jeu Nouvel an. Pour lire les livres, il faut un abonnement.</span>
      </div>
      <div className="actions-visiteur">
        <a className="btn" href="/auth/login">Me connecter</a>
        <a className="btn secondaire" href={config.abonnementUrl}>S'abonner</a>
      </div>
    </section>
  );
}
