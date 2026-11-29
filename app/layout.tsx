import AppliquerReglages from "@/components/AppliquerReglages";
import RetourGlobal from "@/components/RetourGlobal";
import type { Metadata, Viewport } from "next";
import "./tokens.css";
import "./globals.css";
import EnregistrerSW from "@/components/EnregistrerSW";
import Presence from "@/components/Presence";

export const metadata: Metadata = {
  title: "Kwélafé",
  description: "La bibliothèque numérique de Kwélafé Production : culture, créole et patrimoine de La Réunion.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Kwélafé", statusBarStyle: "default" },
  applicationName: "Kwélafé",
  icons: { icon: "/icone-192.png?v=2", shortcut: "/icone-192.png?v=2", apple: "/icone-180.png?v=2" },
};

export const viewport: Viewport = {
  themeColor: "#c8361d",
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
      <body>
        <AppliquerReglages />
        <RetourGlobal />
        {children}
        <EnregistrerSW />
        <Presence />
      </body>
    </html>
  );
}
