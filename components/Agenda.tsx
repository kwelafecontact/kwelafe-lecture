import Link from "next/link";
import Ico from "./Ico";
import { agenda } from "@/lib/evenements";

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function quand(date: Date | null, jours: number | null, periode?: string) {
  if (!date || jours === null) return periode ? periode[0].toUpperCase() + periode.slice(1) : "Date à venir";
  const d = `${date.getUTCDate()} ${MOIS[date.getUTCMonth()]}`;
  if (jours === 0) return `Aujourd'hui, ${d}`;
  if (jours === 1) return `Demain, ${d}`;
  return `${d} · dans ${jours} jours`;
}

/** « Prochain rendez-vous péi » : la fête la plus proche en grand, les suivantes en liste. */
export default function Agenda() {
  const liste = agenda();
  if (!liste.length) return null;
  const [premier, ...suite] = liste;
  const p = premier.e;

  return (
    <section className="section agenda" aria-label="Prochain rendez-vous culturel">
      <div className="bloc-editorial petit">
        <div className="eyebrow">À retenir</div>
        <h2>Prochain rendez-vous péi</h2>
      </div>

      <div className="ag-une" style={{ ["--c" as any]: p.couleur }}>
        <span className="ag-ico"><Ico n={p.ico} t={40} /></span>
        <div className="ag-texte">
          <div className="ag-quand">{quand(premier.date, premier.jours, p.periode)}</div>
          <h3>{p.nom}{p.creole ? <small> · {p.creole}</small> : null}</h3>
          <p>{p.texte}</p>
          {p.lieu && <div className="ag-lieu"><Ico n="carte" t={14} /> {p.lieu}</div>}
          {p.livre
            ? <Link className="btn" href={`/livre/${p.livre}`}>Lire le livre</Link>
            : p.univers && <Link className="btn" href={`/univers/${p.univers}`}>Lire autour de ça</Link>}
        </div>
      </div>

      <ul className="ag-suite">
        {suite.slice(0, 5).map(({ e, date, jours }) => (
          <li key={e.id} style={{ ["--c" as any]: e.couleur }}>
            <span className="ag-pastille"><Ico n={e.ico} t={20} /></span>
            <div>
              <b>{e.nom}</b>
              <small>{quand(date, jours, e.periode)}{e.lieu ? ` · ${e.lieu}` : ""}</small>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
