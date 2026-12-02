"use client";
import { AVATARS, imageAvatar } from "@/lib/avatars";

/** L'avatar d'un profil de la famille. Les nouveaux profils gardent l'identifiant d'un avatar
 *  illustré ; les profils créés avant le 2/12/2026 ont un emoji, qui continue de s'afficher. */
export default function AvatarProfil({ v, t = 42 }: { v: string | null; t?: number }) {
  if (v && AVATARS.some((a) => a.id === v && a.illu)) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img src={imageAvatar(v)} alt="" width={t} height={t} loading="lazy"
           style={{ width: t, height: t, borderRadius: "50%", display: "block" }} />
    );
  }
  return <>{v || "🐢"}</>;
}
