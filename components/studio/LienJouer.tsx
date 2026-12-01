"use client";
// Bouton « Jouer » d'une fiche de jeu : retient le jeu pour « Reprendre ma progression ».
import Link from "next/link";
import { noterDernier } from "@/lib/studio-sauvegarde";

export default function LienJouer({ jeu, titre, href, className, children }: { jeu: string; titre: string; href: string; className?: string; children: React.ReactNode }) {
  return <Link className={className} href={href} onClick={() => noterDernier({ jeu, titre, lien: href })}>{children}</Link>;
}
