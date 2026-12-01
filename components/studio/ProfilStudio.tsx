"use client";
// Profil joueur : choix du pseudo et de l'avatar, enregistrés sur l'appareil puis sur le compte.
import { useEffect, useState } from "react";
import { AVATARS } from "@/lib/avatars";
import { urlAvatar } from "@/lib/studio-visuels";
import { lire, sauverProfil, synchroniser } from "@/lib/studio-sauvegarde";

export default function ProfilStudio({ pseudo: p0, avatar: a0, invite = false }: { pseudo: string; avatar: string; invite?: boolean }) {
  const [pseudo, setPseudo] = useState(p0);
  const [avatar, setAvatar] = useState(a0);
  const [etat, setEtat] = useState<"" | "ok" | "attente" | "erreur">("");
  useEffect(() => {
    // Un profil rangé sur l'appareil et pas encore envoyé passe avant celui du compte
    const l = lire();
    if (l.profil && l.aEnvoyer) { setPseudo(l.profil.pseudo); setAvatar(l.profil.avatar); void synchroniser(); }
  }, []);
  const enregistrer = async (p: string, a: string) => {
    if (!p.trim()) { setEtat("erreur"); return; }
    setEtat((await sauverProfil(p.trim(), a)) ? "ok" : "attente");
  };
  return (
    <div className="sp-bloc">
      <label className="sp-champ" htmlFor="sp-pseudo">Ton pseudo</label>
      <input id="sp-pseudo" className="sp-saisie" value={pseudo} maxLength={20} autoComplete="off"
        onChange={(e) => setPseudo(e.target.value)} onBlur={() => pseudo.trim() && enregistrer(pseudo, avatar)} />
      <div className="sp-champ" id="sp-avatars-titre">Ton avatar</div>
      <div className="sp-avatars" role="radiogroup" aria-labelledby="sp-avatars-titre">
        {AVATARS.map((x) => (
          <button key={x.id} type="button" role="radio" aria-checked={avatar === x.id} aria-label={x.nom}
            className={avatar === x.id ? "sp-avatar actif" : "sp-avatar"}
            onClick={() => { setAvatar(x.id); if (pseudo.trim()) void enregistrer(pseudo, x.id); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urlAvatar(x.id)} alt="" width={56} height={56} />
            <span>{x.nom}</span>
          </button>
        ))}
      </div>
      <p className="sp-etat" role="status">
        {etat === "ok" && "Enregistré sur ton compte."}
        {etat === "attente" && (invite ? "Gardé sur cet appareil. Il sera sur ton compte dès que tu rejoins Kwélafé Studio." : "Gardé sur cet appareil. Il sera envoyé dès que le réseau revient.")}
        {etat === "erreur" && "Choisis un pseudo."}
      </p>
    </div>
  );
}
