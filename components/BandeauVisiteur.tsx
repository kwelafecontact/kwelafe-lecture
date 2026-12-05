// Rappel affiché en mode visiteur : ce qui est ouvert, et comment tout débloquer.
import { config } from "@/lib/config";

export default function BandeauVisiteur() {
  return (
    <section className="bandeau-visiteur" aria-label="Mode visiteur">
      <div>
        <b>Mode visiteur</b>
        <span>Le Coin des enfants est ouvert et tu peux lire les premières pages de huit livres. Tous les jeux sont gratuits. Pour toute la bibliothèque, les 7 premiers jours sont offerts.</span>
      </div>
      <div className="actions-visiteur">
        <a className="btn" href="/auth/login">Me connecter</a>
        <a className="btn secondaire" href={config.abonnementUrl}>Essayer 7 jours</a>
      </div>
    </section>
  );
}
