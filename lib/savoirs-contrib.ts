// Savoirs péi : règles des contributions du public (types de fichiers vérifiés, tailles, textes).
export const CATEGORIES = ["tisane", "cuisine", "remede", "culture", "patrimoine", "histoire", "nature", "faire", "langue"] as const;
export const NOMS_CATEGORIES: Record<string, string> = {
  tisane: "Tisanes", cuisine: "Cuisine", remede: "Remèdes lontan", culture: "Culture et fêtes", patrimoine: "Patrimoine",
  histoire: "Histoire", nature: "Nature et richesses", faire: "Savoir-faire", langue: "Langue créole",
};
export const MAX_FICHIERS = 6;
export const MAX_TOTAL = 60 * 1024 * 1024;
export const MAX_PAR_GENRE: Record<Genre, number> = { image: 12 * 1024 * 1024, document: 20 * 1024 * 1024, audio: 20 * 1024 * 1024, video: 40 * 1024 * 1024 };
export const ENVOIS_PAR_HEURE = 5;

export type Genre = "image" | "video" | "audio" | "document";
export type Reconnu = { type: string; genre: Genre; ext: string };

const ascii = (o: Uint8Array, de: number, n: number) => String.fromCharCode(...Array.from(o.slice(de, de + n)));

/** Reconnaît le vrai type d'un fichier d'après ses premiers octets (le nom et le type annoncé ne comptent pas). */
export function reconnaitre(o: Uint8Array): Reconnu | { refus: string } {
  if (o.length < 12) return { refus: "fichier vide ou illisible" };
  if (o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff) return { type: "image/jpeg", genre: "image", ext: "jpg" };
  if (o[0] === 0x89 && ascii(o, 1, 3) === "PNG") return { type: "image/png", genre: "image", ext: "png" };
  if (ascii(o, 0, 4) === "RIFF" && ascii(o, 8, 4) === "WEBP") return { type: "image/webp", genre: "image", ext: "webp" };
  if (ascii(o, 0, 4) === "%PDF") return { type: "application/pdf", genre: "document", ext: "pdf" };
  if (o[0] === 0x1a && o[1] === 0x45 && o[2] === 0xdf && o[3] === 0xa3) return { type: "video/webm", genre: "video", ext: "webm" };
  if (ascii(o, 0, 3) === "ID3" || (o[0] === 0xff && (o[1] & 0xe0) === 0xe0)) return { type: "audio/mpeg", genre: "audio", ext: "mp3" };
  if (ascii(o, 4, 4) === "ftyp") {
    const marque = ascii(o, 8, 4);
    if (["heic", "heix", "hevc", "mif1", "msf1"].includes(marque)) return { refus: "photo au format HEIC : envoie-la en JPEG (réglage Appareil photo > Formats > Le plus compatible)" };
    if (marque === "M4A " || marque === "M4B ") return { type: "audio/mp4", genre: "audio", ext: "m4a" };
    if (marque === "qt  ") return { type: "video/quicktime", genre: "video", ext: "mov" };
    return { type: "video/mp4", genre: "video", ext: "mp4" };
  }
  return { refus: "format non accepté (photos JPEG, PNG ou WebP, PDF, son MP3 ou M4A, vidéo MP4, MOV ou WebM)" };
}

export type Champs = { categorie: string; titre: string; texte: string; lieu: string; nom: string; contact: string };

/** Nettoie et contrôle les champs du formulaire ; renvoie un message d'erreur ou les champs propres. */
export function controlerChamps(brut: Record<string, unknown>): { erreur: string } | { champs: Champs } {
  const s = (k: string, max: number) => String(brut[k] ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  const texte = String(brut.texte ?? "").replace(/\r/g, "").trim().slice(0, 5000);
  const champs: Champs = { categorie: s("categorie", 20), titre: s("titre", 120), texte, lieu: s("lieu", 80), nom: s("nom", 60), contact: s("contact", 120) };
  if (!(CATEGORIES as readonly string[]).includes(champs.categorie)) return { erreur: "Choisis une catégorie." };
  if (champs.titre.length < 3) return { erreur: "Donne un titre à ta contribution." };
  if (champs.texte.length < 10) return { erreur: "Raconte ton savoir en quelques mots au moins." };
  return { champs };
}

export function genreAffiche(g: string) { return g === "image" ? "Photo" : g === "video" ? "Vidéo" : g === "audio" ? "Son" : "Document"; }
