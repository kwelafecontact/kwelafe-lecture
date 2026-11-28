// Encart « Apprendre le créole réunionnais » sur l'accueil : le parcours façon Duolingo,
// avec la série de jours, les XP et le nombre d'unités terminées quand on en a déjà fait.
import Link from "next/link";

type Props = { serie: number; xp: number; finies: number; total: number; mots: number };

export default function EncartApprendre({ serie, xp, finies, total, mots }: Props) {
  const commence = xp > 0 || finies > 0;
  const pct = total > 0 ? Math.min(100, Math.round((finies / total) * 100)) : 0;
  return (
    <Link href="/apprendre" className="encart-apprendre">
      <div className="ea-texte">
        <div className="eyebrow">Apprendre le créole</div>
        <h2>Lo kréol, ti pa ti pa.</h2>
        <p>
          {commence
            ? `Tu as terminé ${finies} unité${finies > 1 ? "s" : ""} sur ${total}. On continue ?`
            : `${total} unités, ${mots} mots et phrases tirés de nos livres. Dix minutes par jour suffisent.`}
        </p>

        {commence && (
          <>
            <div className="ea-barre" role="img" aria-label={`Progression : ${pct} %`}>
              <i style={{ width: `${Math.max(3, pct)}%` }} />
            </div>
            <div className="ea-stats">
              <span title="Série de jours">🔥 <b>{serie}</b> jour{serie > 1 ? "s" : ""}</span>
              <span title="Points gagnés">⚡ <b>{xp}</b> XP</span>
              <span title="Unités terminées">✅ <b>{finies}</b> / {total}</span>
            </div>
          </>
        )}

        <span className="ea-bouton">{commence ? "Continuer ma leçon" : "Commencer la première leçon"}</span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ea-mascotte" src="/apprendre/mascotte-detouree.webp" alt="" width={132} height={119} />
    </Link>
  );
}
