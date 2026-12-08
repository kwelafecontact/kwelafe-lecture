// Cadre du nouveau style (celui de la section Jeux de l'app Kwélafé) pour les écrans de Studio.
import "../../app/v2.css";
import "../../app/v2-refonte.css";

export default function CadreV2({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,600;9..144,700&display=swap" />
      <div className="v2 v2-studio">{children}</div>
    </>
  );
}
