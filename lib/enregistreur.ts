// Le moteur du studio : prise de son, coupe des silences, mise à niveau, encodage MP3.
// Tout se passe dans le navigateur, rien ne part avant que la prise soit gardée.
import { Mp3Encoder } from "@breezystack/lamejs";

export const SORTIE_HZ = 24000;   // largement assez pour la voix, et trois fois plus léger que le CD
export const DEBIT_KBPS = 64;
const SEUIL_SILENCE = 0.012;      // en dessous, on considère qu'il n'y a plus de voix
const MARGE = 0.08;               // on garde 80 ms avant et après la parole
const CIBLE_CRETE = 0.89;         // niveau visé après mise à niveau

export type Prise = {
  mp3: Blob;
  duree: number;
  creteAvant: number;   // le niveau le plus fort avant mise à niveau, pour juger la prise
  satures: number;      // part d'échantillons collés au plafond
  trop_court: boolean;
};

export type Micro = {
  arreter: () => Promise<Float32Array>;
  fermer: () => void;
  tauxHz: number;
};

/** Ouvre le micro et commence à empiler le son. `surNiveau` sert au vumètre. */
export async function ouvrirMicro(surNiveau: (rms: number) => void): Promise<Micro> {
  const flux = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false, channelCount: 1 },
  });
  const ctx = new AudioContext();
  const code = `class Cap extends AudioWorkletProcessor{
    process(e){ const c = e[0] && e[0][0]; if (c && c.length) this.port.postMessage(c.slice(0)); return true; }
  } registerProcessor('cap', Cap);`;
  const url = URL.createObjectURL(new Blob([code], { type: "application/javascript" }));
  await ctx.audioWorklet.addModule(url);
  URL.revokeObjectURL(url);

  const source = ctx.createMediaStreamSource(flux);
  const noeud = new AudioWorkletNode(ctx, "cap");
  const morceaux: Float32Array[] = [];
  let total = 0;
  noeud.port.onmessage = (e) => {
    const c = e.data as Float32Array;
    morceaux.push(c);
    total += c.length;
    let s = 0;
    for (let i = 0; i < c.length; i++) s += c[i] * c[i];
    surNiveau(Math.sqrt(s / c.length));
  };
  source.connect(noeud);
  // On ne renvoie rien aux haut-parleurs : sinon le micro s'entend lui-même.

  const fermer = () => {
    try { noeud.port.onmessage = null; noeud.disconnect(); source.disconnect(); } catch {}
    flux.getTracks().forEach((t) => t.stop());
    ctx.close().catch(() => {});
  };

  return {
    tauxHz: ctx.sampleRate,
    fermer,
    arreter: async () => {
      const tout = new Float32Array(total);
      let p = 0;
      for (const m of morceaux) { tout.set(m, p); p += m.length; }
      fermer();
      return tout;
    },
  };
}

/** Coupe le silence au début et à la fin, sans toucher au milieu. */
export function couperSilences(a: Float32Array, hz: number) {
  const fen = Math.max(1, Math.round(0.01 * hz));
  let crete = 0;
  for (let i = 0; i < a.length; i++) crete = Math.max(crete, Math.abs(a[i]));
  const seuil = Math.max(SEUIL_SILENCE, crete * 0.06);
  const fort = (d: number) => {
    let s = 0;
    for (let i = d; i < Math.min(d + fen, a.length); i++) s += a[i] * a[i];
    return Math.sqrt(s / fen) > seuil;
  };
  let deb = 0, fin = a.length;
  for (let i = 0; i < a.length; i += fen) if (fort(i)) { deb = Math.max(0, i - Math.round(MARGE * hz)); break; }
  for (let i = a.length - fen; i >= 0; i -= fen) if (fort(i)) { fin = Math.min(a.length, i + fen + Math.round(MARGE * hz)); break; }
  return { coupe: a.subarray(deb, Math.max(deb + 1, fin)), crete };
}

/** Met la prise au bon niveau et adoucit le tout début et la toute fin. */
export function mettreANiveau(a: Float32Array) {
  let crete = 0;
  for (let i = 0; i < a.length; i++) crete = Math.max(crete, Math.abs(a[i]));
  const g = crete > 0.0001 ? Math.min(CIBLE_CRETE / crete, 12) : 1;
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = Math.max(-1, Math.min(1, a[i] * g));
  const f = Math.min(Math.round(a.length * 0.02), 480);
  for (let i = 0; i < f; i++) { out[i] *= i / f; out[a.length - 1 - i] *= i / f; }
  return out;
}

/** Ramène au taux de sortie, par interpolation simple : suffisant pour la voix. */
export function reechantillonner(a: Float32Array, de: number, vers: number) {
  if (de === vers) return a;
  const n = Math.round((a.length * vers) / de);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * de) / vers;
    const j = Math.floor(x), r = x - j;
    out[i] = j + 1 < a.length ? a[j] * (1 - r) + a[j + 1] * r : a[a.length - 1];
  }
  return out;
}

export function versMp3(a: Float32Array, hz: number): Blob {
  const pcm = new Int16Array(a.length);
  for (let i = 0; i < a.length; i++) pcm[i] = Math.max(-32768, Math.min(32767, Math.round(a[i] * 32767)));
  const enc = new Mp3Encoder(1, hz, DEBIT_KBPS);
  const bouts: Uint8Array[] = [];
  const pas = 1152;
  for (let i = 0; i < pcm.length; i += pas) {
    const b = enc.encodeBuffer(pcm.subarray(i, Math.min(i + pas, pcm.length)));
    if (b.length) bouts.push(new Uint8Array(b));
  }
  const q = enc.flush();
  if (q.length) bouts.push(new Uint8Array(q));
  return new Blob(bouts as BlobPart[], { type: "audio/mpeg" });
}

/** Toute la chaîne : du son brut à la prise prête à envoyer. */
export function preparer(brut: Float32Array, hz: number): Prise {
  const { coupe, crete } = couperSilences(brut, hz);
  let satures = 0;
  for (let i = 0; i < coupe.length; i++) if (Math.abs(coupe[i]) > 0.985) satures++;
  const net = mettreANiveau(coupe);
  const bas = reechantillonner(net, hz, SORTIE_HZ);
  return {
    mp3: versMp3(bas, SORTIE_HZ),
    duree: bas.length / SORTIE_HZ,
    creteAvant: crete,
    satures: coupe.length ? satures / coupe.length : 0,
    trop_court: bas.length / SORTIE_HZ < 0.25,
  };
}

/** Le conseil à afficher après une prise, en français simple. */
export function avisPrise(p: Prise): { ton: "bien" | "attention" | "refaire"; texte: string } {
  if (p.trop_court) return { ton: "refaire", texte: "Trop court, on n'entend presque rien. Reprenez." };
  if (p.creteAvant < 0.02) return { ton: "refaire", texte: "Le son est très faible. Rapprochez-vous du micro et reprenez." };
  if (p.satures > 0.002) return { ton: "attention", texte: "Le son sature un peu. Éloignez-vous de quelques centimètres." };
  if (p.creteAvant < 0.08) return { ton: "attention", texte: "Un peu loin du micro, mais c'est écoutable." };
  if (p.duree > 12) return { ton: "attention", texte: "Prise longue. Vérifiez qu'il n'y a pas de blanc au milieu." };
  return { ton: "bien", texte: "Belle prise." };
}
