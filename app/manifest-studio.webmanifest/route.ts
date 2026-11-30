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
    background_color: "#16264a",
    theme_color: "#ffc400",
    icons: [
      { src: "/studio/icone-192.png?v=1", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/studio/icone-512.png?v=1", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/studio/icone-maskable-512.png?v=1", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifeste), { headers: { "Content-Type": "application/manifest+json" } });
}
