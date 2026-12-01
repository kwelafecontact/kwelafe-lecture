"use client";
// Sauvegarde de Kwélafé Studio : écriture locale immédiate, puis envoi au compte quand le réseau le permet.
// Rien n'est perdu en cas de coupure : le profil reste sur l'appareil et repart à la reconnexion.
// Les parties, étoiles et badges sont enregistrés par le serveur à la fin de chaque partie ; ici on garde
// le profil, le dernier jeu ouvert (pour « Reprendre ma progression ») et les badges déjà fêtés.
const CLE = "kw-studio-sauv";
export type Dernier = { jeu: string; titre: string; lien: string; maj: number };
export type Local = { profil?: { pseudo: string; avatar: string; maj: number }; aEnvoyer?: boolean; dernier?: Dernier; badgesVus?: string[] };

export function lire(): Local { try { return JSON.parse(localStorage.getItem(CLE) || "{}"); } catch { return {}; } }
function ecrire(l: Local) { try { localStorage.setItem(CLE, JSON.stringify(l)); } catch { /* stockage plein ou refusé */ } }

/** Envoie le profil en attente. Renvoie vrai si le compte est à jour. */
export async function synchroniser(): Promise<boolean> {
  const l = lire();
  if (!l.profil || !l.aEnvoyer) return true;
  try {
    const r = await fetch("/api/studio/profil", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(l.profil) });
    if (r.status === 400) { ecrire({ ...lire(), aEnvoyer: false }); return false; }
    if (!r.ok) return false;
    ecrire({ ...lire(), aEnvoyer: false });
    return true;
  } catch { return false; }
}

export async function sauverProfil(pseudo: string, avatar: string) {
  ecrire({ ...lire(), profil: { pseudo, avatar, maj: Date.now() }, aEnvoyer: true });
  return synchroniser();
}

export function noterDernier(d: Omit<Dernier, "maj">) { ecrire({ ...lire(), dernier: { ...d, maj: Date.now() } }); }

/** Badges pas encore fêtés sur cet appareil ; les marque comme vus. */
export function nouveauxBadges(debloques: string[]): string[] {
  const l = lire();
  if (!l.badgesVus) { ecrire({ ...l, badgesVus: debloques }); return []; } // premier passage : rien à fêter
  const neufs = debloques.filter((b) => !l.badgesVus!.includes(b));
  if (neufs.length) ecrire({ ...l, badgesVus: debloques });
  return neufs;
}

if (typeof window !== "undefined") window.addEventListener("online", () => { void synchroniser(); });
