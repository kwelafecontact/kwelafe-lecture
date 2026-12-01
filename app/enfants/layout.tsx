import PauseEnfants from "@/components/PauseEnfants";

// La pause écran réglée par les parents couvre tout le Coin des enfants,
// pas seulement un atelier : le minuteur suit l'enfant de page en page.
export default function LayoutEnfants({ children }: { children: React.ReactNode }) {
  return (<>{children}<PauseEnfants /></>);
}
