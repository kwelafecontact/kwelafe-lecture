// Manifeste de l'app installable Kwélafé Studio (l'app Kwélafé garde le sien : /manifest.webmanifest).
export const dynamic = "force-static";

export function GET() {
  const manifeste = {
    name: "Kwélafé Studio",
    short_name: "Studio",
    description: "Tous les jeux péi de La Réunion, à 2,99 € par mois.",
    lang: "fr",
    start_url: "/studio",
    scope: "/",
    display: "standalone",
    background_color: "#0f1626",
    theme_color: "#1e6ec8",
    icons: [
      { src: "/icone-192.png?v=2", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icone-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icone-maskable-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifeste), { headers: { "Content-Type": "application/manifest+json" } });
}
