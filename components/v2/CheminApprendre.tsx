"use client";
// Le chemin d'Apprendre : une unité après l'autre, lu dans la progression déjà enregistrée par l'espace Apprendre.
// Aucun chiffre inventé : série, points et étoiles viennent de ce que l'apprenant a vraiment fait.
import Link from "next/link";
import { useEffect, useState } from "react";

type U = { id: number; titre: string; couleur: string };
type Progres = { xp: number; serie: number; finies: Record<string, number> };

const DECALAGE = [0, 46, 74, 46, 0, -46, -74, -46];

export default function CheminApprendre({ unites, cle, total }: { unites: U[]; cle: string; total: number }) {
  const [p, setP] = useState<Progres | null>(null);

  useEffect(() => {
    const controleur = new AbortController();
    let profil = "";
    let local: Progres = { xp: 0, serie: 0, finies: {} };
    try {
      profil = sessionStorage.getItem("kw-app-profil") || "";
      const brut = JSON.parse(localStorage.getItem(profil ? `${cle}-${profil}` : cle) || "{}") as Partial<Progres>;
      local = { xp: brut.xp || 0, serie: brut.serie || 0, finies: brut.finies || {} };
    } catch { /* stockage indisponible : on part de zéro */ }
    setP(local);
    fetch(`/api/apprendre${profil ? `?profil=${encodeURIComponent(profil)}` : ""}`, { signal: controleur.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { progres?: Partial<Progres> } | null) => {
        const s = d?.progres;
        if (s?.finies && Object.keys(s.finies).length >= Object.keys(local.finies).length) {
          setP({ xp: s.xp || 0, serie: s.serie || 0, finies: s.finies });
        }
      })
      .catch(() => {});
    return () => controleur.abort();
  }, [cle]);

  const finies = p?.finies || {};
  const faites = Object.keys(finies).length;
  const prochaine = unites.find((u) => finies[u.id] === undefined)?.id ?? -1;

  return (
    <div className="v2-chemin">
      <div className="v2-chemin-stats" aria-label="Ma progression">
        <div><strong>{p?.serie ?? 0}</strong><small>{(p?.serie ?? 0) > 1 ? "jours de suite" : "jour de suite"}</small></div>
        <div><strong>{p?.xp ?? 0}</strong><small>points</small></div>
        <div><strong>{faites}<i>/{total}</i></strong><small>unités faites</small></div>
      </div>

      <ol className="v2-chemin-liste">
        {unites.map((u, i) => {
          const fait = finies[u.id] !== undefined;
          const ici = u.id === prochaine;
          const ouverte = fait || ici;
          const etoiles = Math.max(0, Math.min(3, finies[u.id] || 0));
          const corps = (
            <>
              <span className="v2-noeud" style={{ ["--c" as never]: u.couleur }} aria-hidden="true">
                {fait ? (
                  <svg width="34" height="34" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#5a3b00" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                ) : ici ? (
                  <svg width="30" height="30" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#fff" /></svg>
                ) : (
                  <svg width="26" height="26" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="#9aa59d" /><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="#9aa59d" strokeWidth="2.2" strokeLinecap="round" /></svg>
                )}
                {fait && etoiles > 0 && <em className="v2-noeud-etoiles">{"★".repeat(etoiles)}</em>}
              </span>
              <span className="v2-noeud-texte">
                {ici && <small>{faites === 0 ? "Commence ici" : "Ton prochain pas"}</small>}
                <b>{u.titre}</b>
              </span>
            </>
          );
          const classe = `v2-chemin-etape${fait ? " fait" : ""}${ici ? " ici" : ""}${ouverte ? "" : " ferme"}`;
          const style = { ["--dx" as never]: `${DECALAGE[i % DECALAGE.length]}px` };
          return (
            <li key={u.id} style={style}>
              {ouverte
                ? <Link href="/apprendre" className={classe}>{corps}</Link>
                : <span className={classe} aria-disabled="true">{corps}</span>}
            </li>
          );
        })}
      </ol>
      {total > unites.length && (
        <Link href="/apprendre" className="v2-chemin-suite">Voir les {total - unites.length} autres unités</Link>
      )}
    </div>
  );
}
