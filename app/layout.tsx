import AccueilProjet from "@/components/AccueilProjet";
import AppliquerReglages from "@/components/AppliquerReglages";
import RetourGlobal from "@/components/RetourGlobal";
import type { Metadata, Viewport } from "next";
import "./tokens.css";
import "./globals.css";
import EnregistrerSW from "@/components/EnregistrerSW";
import Presence from "@/components/Presence";
import { config } from "@/lib/config";
import ManetteStudio from "@/components/studio/ManetteStudio";

const NOM = config.studio ? "Kwélafé Studio" : "Kwélafé";
export const metadata: Metadata = {
  title: NOM,
  description: config.studio
    ? "Tous les jeux péi de La Réunion : anti-stress, stratégie, quiz famille et coin des enfants."
    : "La bibliothèque numérique de Kwélafé Production : culture, créole et patrimoine de La Réunion.",
  manifest: config.studio ? "/manifest-studio.webmanifest" : "/manifest.webmanifest",
  appleWebApp: { capable: true, title: config.studio ? "Studio" : "Kwélafé", statusBarStyle: "default" },
  applicationName: NOM,
  metadataBase: new URL(config.appUrl),
  openGraph: {
    type: "website", locale: "fr_FR", siteName: NOM, title: NOM,
    description: config.studio ? "Les jeux péi de La Réunion." : "Explore La Réunion : lis, joue, découvre.",
    images: [{ url: config.studio ? "/studio/icone-180.png" : "/visuels/accueil-reunion.webp" }],
  },
  twitter: { card: "summary_large_image" },
  icons: config.studio
    ? { icon: "/studio/favicon.png?v=2", shortcut: "/studio/favicon.png?v=2", apple: "/studio/icone-180.png?v=2" }
    : { icon: "/icone-192.png?v=2", shortcut: "/icone-192.png?v=2", apple: "/icone-180.png?v=2" },
};

export const viewport: Viewport = {
  themeColor: config.studio ? "#ffc400" : "#c8361d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Nunito:wght@400;600;700;800&display=swap"
        />
      </head>
      <body className={config.studio ? "mode-studio" : undefined}>
        <AppliquerReglages />
        <RetourGlobal />
        {children}
        <AccueilProjet studio={config.studio} paliers={[
          { prix: "2,99", titre: "Un coup de pouce", url: config.studioAbonnementUrl },
          ...(config.studioSoutien5Url ? [{ prix: "5,99", titre: "Je soutiens vraiment", url: config.studioSoutien5Url }] : []),
          ...(config.studioSoutien9Url ? [{ prix: "9,99", titre: "Un grand soutien", url: config.studioSoutien9Url }] : []),
        ]} />
        <EnregistrerSW />
        <Presence />
        {config.studio && <ManetteStudio />}
      </body>
    </html>
  );
}
