import type { Carnet } from "@/lib/carnets-types";
import { QUESTION_MOT, QUESTION_PROMESSE, type ModeleCarnet } from "@/lib/jeux/serie3/carnets";

export function dateLongue(d: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return "";
  return new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

/** « Raconté par Mamie Rose (grand-mère), recueilli par Léa, à Saint-Denis, le 30 novembre 2026. » */
export function signature(c: Carnet): string {
  const qui = c.raconte.trim() ? `Raconté par ${c.raconte.trim()}${c.lien ? ` (${c.lien.toLowerCase()})` : ""}` : "Raconté par un gramoun";
  const ou = c.commune ? `, à ${c.commune}` : "";
  const quand = dateLongue(c.date) ? `, le ${dateLongue(c.date)}` : "";
  return `${qui}, recueilli par ${c.recueille.trim() || "un enfant"}${ou}${quand}.`;
}

/** Le carnet en texte simple, pour le partager dans un message. */
export function texteCarnet(m: ModeleCarnet, c: Carnet): string {
  const l: string[] = [`${m.titre} (${m.sous})`, signature(c), ""];
  m.feuillets.forEach((f, i) => {
    const p = c.pages[String(i)];
    if (p?.t.trim()) l.push(f.q, p.t.trim(), "");
  });
  if (c.pages.mot?.t.trim()) l.push(QUESTION_MOT, c.pages.mot.t.trim(), "");
  if (c.pages.promesse?.t.trim()) l.push(QUESTION_PROMESSE, c.pages.promesse.t.trim(), "");
  l.push("Nout Léritaz · kwelafeproduction.com");
  return l.join("\n");
}
