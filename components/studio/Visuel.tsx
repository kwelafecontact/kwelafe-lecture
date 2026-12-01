// Visuel d'un badge, d'une fiche ou d'un avatar : le PNG s'il est prêt, sinon un repli neutre aux couleurs de Kwélafé.
import { urlVisuel } from "@/lib/studio-visuels";

export default function Visuel({ nom, alt = "", taille = 72, verrouille = false }: { nom: string; alt?: string; taille?: number; verrouille?: boolean }) {
  const url = urlVisuel(nom);
  const s = { width: taille, height: taille };
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={alt} width={taille} height={taille} className={verrouille ? "sp-visuel sp-verrou" : "sp-visuel"} loading="lazy" />;
  }
  return (
    <svg className={verrouille ? "sp-visuel sp-verrou" : "sp-visuel"} style={s} viewBox="0 0 48 48" role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <circle cx="24" cy="24" r="22" fill="#f7f5ee" stroke="#1b2a4a" strokeWidth="2" strokeDasharray="4 3" />
      <path d="M24 12l3.5 7.2 7.9 1.1-5.7 5.5 1.4 7.8L24 29.8l-7.1 3.8 1.4-7.8-5.7-5.5 7.9-1.1L24 12Z" fill="#f2b705" opacity=".55" />
    </svg>
  );
}
