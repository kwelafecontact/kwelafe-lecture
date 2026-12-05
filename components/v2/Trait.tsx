// Le trait doré tracé à main levée, sous le nom de chaque entrée.
// C'est la signature de la marque : il ne se remplace pas par un soulignement droit.
export default function Trait({ l = 44, h = 7 }: { l?: number; h?: number }) {
  return (
    <svg className="v2-trait" width={l} height={h} viewBox={`0 0 ${l} 7`} aria-hidden="true">
      <path d={`M1 5C${l * 0.2} 2 ${l * 0.5} 1.5 ${l - 1} 3.4`} strokeWidth="2.5" />
    </svg>
  );
}
