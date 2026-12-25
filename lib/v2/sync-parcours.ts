"use client";
// Côté appareil : envoie les parcours au compte et reprend l'état commun.
// Sans réseau ou sans compte, rien ne change : l'appareil garde sa copie.
const CLES = { kreol: "kw-kreol-v3", ile: "kw-ile-v3" };
function cleDefi() { return "kw-defi-" + new Date(Date.now() + 4 * 3600 * 1000).toISOString().slice(0, 10); }
function lit<T>(cle: string, defaut: T): T { try { const v = localStorage.getItem(cle); return v ? (JSON.parse(v) as T) : defaut; } catch { return defaut; } }

let enCours: Promise<void> | null = null;
let relance = false;

export function synchroniserParcours(): Promise<void> {
  if (enCours) { relance = true; return enCours; }
  enCours = (async () => {
    try {
      const jour = cleDefi().slice(9);
      const corps = { kreol: lit(CLES.kreol, {}), ile: Number(lit(CLES.ile, 0)) || 0, defiJour: jour, defi: lit(cleDefi(), []) };
      const r = await fetch("/api/parcours-v3", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
      if (!r.ok) return;
      const d = await r.json();
      if (!d.actif) return;
      localStorage.setItem(CLES.kreol, JSON.stringify(d.etat.kreol));
      localStorage.setItem(CLES.ile, String(d.etat.ile));
      localStorage.setItem("kw-defi-" + d.etat.defiJour, JSON.stringify(d.etat.defi));
      // Les letchis gagnés dans l'app sont maintenant sur le compte : le compteur de l'appareil repart de zéro
      localStorage.setItem("kw-letchis", "0");
      window.dispatchEvent(new CustomEvent("kw-parcours", { detail: d.etat }));
      if (typeof d.solde === "number") window.dispatchEvent(new CustomEvent("kw-solde", { detail: d.solde }));
    } catch { /* hors ligne : on réessaiera */ }
    finally {
      enCours = null;
      if (relance) { relance = false; void synchroniserParcours(); }
    }
  })();
  return enCours;
}
