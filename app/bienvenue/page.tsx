import { redirect } from "next/navigation";
import { lireSession } from "@/lib/session";
import { config } from "@/lib/config";

export default async function Bienvenue({ searchParams }: { searchParams: Promise<{ erreur?: string; portail?: string }> }) {
  const { erreur, portail } = await searchParams;
  // ?portail=1 : on revient volontairement à l'écran d'entrée (bouton Retour de Studio), même avec une session ouverte.
  if (!(config.studio && portail) && (await lireSession())) redirect(config.studio ? "/studio" : "/portails");
  if (config.studio) {
    return (
      <main className="bienvenue">
        <div className="bv-carte">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="logo logo-studio"><img src="/studio/logo.png" alt="" /></div>
          <h1>Kwélafé Studio</h1>
          <p className="devise">Les jeux péi de La Réunion : anti-stress, stratégie, quiz famille et coin des enfants.</p>
          <div className="actions">
            <a className="btn large" href="/studio">Jouer gratuitement</a>
            <a className="btn secondaire large" href="/auth/login">J'ai déjà un abonnement</a>
            <p className="texte-doux" style={{ fontSize: 15, margin: "4px 0 0" }}>
              Utilise la même adresse e-mail que sur la boutique Kwélafé. Tu recevras un code pour te connecter.
            </p>
            <a className="lien" href={config.studioAbonnementUrl} style={{ marginTop: 6 }}>Soutenir le projet : dès 2,99 € par mois</a>
            <a className="texte-doux" href="/admin-studio" style={{ fontSize: 14, marginTop: 10, textDecoration: "underline" }}>Entrée éditeur (code)</a>
          </div>
          {erreur && (
            <p className="message erreur" style={{ maxWidth: 360 }}>
              La connexion n'a pas abouti. Ce n'est pas grave, tu peux réessayer dans un instant.
            </p>
          )}
        </div>
        <p className="liens-legaux" style={{ marginTop: 28 }}>
          <a href="/mentions-legales">Mentions légales</a> · <a href="/confidentialite">Confidentialité</a> · <a href="/cgu">Conditions d'utilisation</a>
        </p>
      </main>
    );
  }
  return (
    <main className="bienvenue">
      <div className="bv-carte">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="logo"><img src="/logo-kw-rond.webp" alt="" /></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="marque" src="/logo-kwelafe.webp" alt="Kwélafé Production" />
        <h1>Bonjour !</h1>
        <p className="devise">« Préserver aujourd'hui ce que nous voulons transmettre demain. »</p>
        <div className="actions">
        <a className="btn large" href="/auth/login">Me connecter</a>
        <p className="texte-doux" style={{ fontSize: 15, margin: "4px 0 0" }}>
          Utilise la même adresse e-mail que sur la boutique Kwélafé. Tu recevras un code pour te connecter.
        </p>
        <a className="btn secondaire large" href="/auth/visiteur">Essayer sans compte</a>
        <p className="texte-doux" style={{ fontSize: 14, margin: "0" }}>Mode visiteur, sans inscription : les jeux péi, le Coin des enfants, les leçons de créole et le début de huit livres.</p>
        <a className="lien" href={config.abonnementUrl} style={{ marginTop: 6 }}>Découvrir l'abonnement</a>
        <a className="texte-doux" href="/test" style={{ fontSize: 14, marginTop: 10, textDecoration: "underline" }}>Accès équipe (code test)</a>
        </div>
        {erreur && (
          <p className="message erreur" style={{ maxWidth: 360 }}>
            La connexion n'a pas abouti. Ce n'est pas grave, tu peux réessayer dans un instant.
          </p>
        )}
      </div>
      <p className="liens-legaux" style={{ marginTop: 28 }}>
        <a href="/mentions-legales">Mentions légales</a> · <a href="/confidentialite">Confidentialité</a> · <a href="/cgu">Conditions d'utilisation</a>
      </p>
      {config.demo && <p className="texte-doux" style={{ marginTop: 24, fontSize: 14 }}>Mode démonstration activé</p>}
    </main>
  );
}
