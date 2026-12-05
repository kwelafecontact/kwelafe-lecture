// La nouvelle interface de Kwélafé (direction validée le 5 décembre 2026).
// Elle vit à des adresses neuves, sous /nouveau : l'application d'aujourd'hui n'est pas touchée.
// Quand KWélafé donnera son accord, ces écrans prendront la place des anciens.
import "../v2.css";

export const metadata = { title: "Kwélafé" };

export default function LayoutNouveau({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Lora:wght@400;500;600&display=swap" />
      <div className="v2">{children}</div>
    </>
  );
}
