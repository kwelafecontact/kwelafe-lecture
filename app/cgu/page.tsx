import { config } from "@/lib/config";
import PageLegale from "@/components/PageLegale";

export const metadata = { title: "Conditions d'utilisation · Kwélafé" };

export default function CGU() {
  return (
    <PageLegale titre="Conditions générales d'utilisation" maj="26 novembre 2026">
      <h2>1. L'application</h2>
      <p>
        Kwélafé Lecture est une bibliothèque numérique consacrée à La Réunion : livres, jeux et ressources pédagogiques, à lire en ligne
        sur téléphone, tablette ou ordinateur. Elle est éditée par Kwélafé Production.
      </p>
      <h2>2. Accès</h2>
      <ul>
        <li><b>Mode visiteur :</b> consultation du catalogue (couvertures et résumés) et accès à un jeu de découverte (Nouvel an). La lecture des livres n'est pas comprise.</li>
        <li><b>Achat d'un livre :</b> le livre acheté sur la boutique reste accessible dans l'application.</li>
        <li><b>Abonnement :</b> accès à tous les livres et jeux marqués « Inclus » pendant la durée de l'abonnement.</li>
        <li><b>Établissements :</b> accès pour les classes ou groupes selon le contrat signé avec l'école, la médiathèque ou la collectivité.</li>
      </ul>
      <h2>3. Période d'essai</h2>
      <p>
        L'abonnement mensuel débute par une période d'essai de 7 jours à compter de la souscription. Pendant cette période, l'accès à la
        bibliothèque est complet et aucun montant n'est prélevé. À l'issue des 7 jours, l'abonnement se poursuit automatiquement au tarif
        indiqué lors de la souscription, puis à chaque échéance, jusqu'à résiliation. Une résiliation intervenant avant la fin de la période
        d'essai n'entraîne aucun paiement. Un courriel de rappel est adressé deux jours avant le premier prélèvement. La période d'essai est
        limitée à une par client et ne s'applique pas à l'abonnement annuel.
      </p>
      <h2>4. Abonnement et résiliation</h2>
      <p>
        L'abonnement est souscrit et payé sur la boutique kwelafeproduction.com. Il se renouvelle automatiquement à chaque échéance.
        Vous pouvez le résilier à tout moment depuis votre compte sur la boutique, en quelques clics ; l'accès reste ouvert jusqu'à la fin
        de la période déjà payée. Vous pouvez aussi utiliser la fonctionnalité « Résilier votre contrat » accessible sur le site, ou écrire à kwelafe.contact@gmail.com.
      </p>
      <h2>5. Droit de rétractation</h2>
      <p>
        Les livres numériques sont accessibles immédiatement. En commençant la lecture, vous acceptez que l'accès soit fourni tout de suite
        et vous renoncez à votre droit de rétractation de 14 jours pour ce contenu, conformément à l'article L221-28 du Code de la consommation.
      </p>
      {config.studioVente && (
        <p>
          Kwélafé Studio propose des jeux gratuits et un Pass, payé une seule fois sur la boutique, qui ouvre les grands jeux de l&apos;application
          pour le compte de l&apos;acheteur. Ce n&apos;est pas un abonnement. L&apos;accès est ouvert dès le paiement : avant de payer, vous demandez cet accès immédiat et
          renoncez expressément à votre droit de rétractation de 14 jours. Un remboursement ferme l&apos;accès.
        </p>
      )}
      <h2>6. Usage personnel et protection des livres</h2>
      <p>
        Les livres et jeux sont réservés à un usage personnel, familial ou, pour les établissements, pédagogique dans le cadre de leur contrat.
        Il est interdit de copier, capturer, enregistrer, imprimer, partager ou revendre tout ou partie des contenus, et de transmettre ses
        identifiants ou un code de classe en dehors de la classe concernée. En cas d'abus, l'accès peut être suspendu.
      </p>
      <h2>7. Disponibilité</h2>
      <p>
        Nous faisons de notre mieux pour que l'application soit disponible à tout moment, mais des interruptions peuvent arriver pour
        maintenance ou en cas de problème technique. Le catalogue peut évoluer.
      </p>
      <h2>8. Vidéos de la rubrique Découvrir</h2>
      <p>
        Les vidéos de la rubrique Découvrir sont diffusées par YouTube au moyen de son lecteur intégré ; elles appartiennent aux chaînes qui
        les ont publiées, citées sous chaque vidéo, et ne sont ni hébergées ni modifiées par Kwélafé. Elles sont accessibles gratuitement à
        tous, abonnés ou non. En lançant une vidéo, vous utilisez le service YouTube et acceptez ses conditions d'utilisation et la politique de
        confidentialité de Google. Si vous êtes l'auteur d'une vidéo et souhaitez qu'elle ne soit plus proposée ici, écrivez-nous.
      </p>
      <h2>8 bis. Contributions « Savoirs péi »</h2>
      <p>
        La page <a href="/savoirs">Savoirs péi</a> permet à chacun de partager témoignages, photos, documents, sons et vidéos. Vous restez
        l'auteur de ce que vous envoyez et nous garantissez en avoir le droit, y compris l'accord des personnes reconnaissables (et des parents
        pour un enfant). Chaque contribution est relue avant publication : nous pouvons la refuser, la modifier légèrement ou la retirer. Votre
        contact, s'il est donné, reste privé. Les remèdes et tisanes partagés sont des témoignages, pas des conseils médicaux. Pour retirer une
        contribution, écrivez à kwelafe.contact@gmail.com.
      </p>
      <h2>9. Données personnelles</h2>
      <p>Voir notre <a href="/confidentialite">politique de confidentialité</a>.</p>
      <h2>10. Droit applicable</h2>
      <p>
        Ces conditions sont soumises au droit français. En cas de difficulté, contactez-nous d'abord à kwelafe.contact@gmail.com ;
        vous pouvez aussi recourir gratuitement au médiateur de la consommation désigné dans les conditions générales de vente de la boutique.
        Les conditions générales de vente de la boutique (achats et abonnements) s'appliquent en complément des présentes conditions.
      </p>
    </PageLegale>
  );
}
