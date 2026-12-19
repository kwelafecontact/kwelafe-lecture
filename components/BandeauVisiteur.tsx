// Rappel affiché en mode visiteur : ce qui est ouvert, et comment tout débloquer.

export default function BandeauVisiteur() {
  return (
    <section className="bandeau-visiteur" aria-label="Mode visiteur">
      <div>
        <b>Mode visiteur</b>
        <span>Le Coin des enfants est ouvert et tu peux lire les premières pages de huit livres. Tous les jeux sont gratuits. Chaque livre propose un extrait gratuit, ou s'achète sur la boutique.</span>
      </div>
      <div className="actions-visiteur">
        <a className="btn" href="/auth/login">Me connecter</a>
        <a className="btn secondaire" href="/catalogue">Voir les livres</a>
      </div>
    </section>
  );
}
