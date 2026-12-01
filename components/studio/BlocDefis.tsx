// Liste de défis avec barres de progression. Aucune échéance affichée : on joue à son rythme.
import type { DefiEtat } from "@/lib/studio-defis";

export default function BlocDefis({ titre, aide, defis }: { titre: string; aide: string; defis: DefiEtat[] }) {
  return (
    <section className="sp-bloc" aria-label={titre}>
      <h2>{titre}</h2>
      <p className="texte-doux">{aide}</p>
      <ul className="sp-defis">
        {defis.map((d) => (
          <li key={d.id} className={d.reussi ? "reussi" : ""}>
            <div className="sp-defi-haut"><b>{d.titre}</b><span>{d.reussi ? "Réussi" : `${d.fait} / ${d.cible}`}</span></div>
            <div className="sp-barre" role="progressbar" aria-valuemin={0} aria-valuemax={d.cible} aria-valuenow={d.fait} aria-label={d.titre}>
              <i style={{ width: `${Math.round((100 * d.fait) / d.cible)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
