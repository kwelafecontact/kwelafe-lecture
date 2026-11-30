/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        // Polices de l'app (dont OpenDyslexic du mode dys) : lisibles depuis les pages de
        // livre, qui s'affichent dans une iframe isolée et comptent donc comme une autre origine.
        source: "/polices/:fichier*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        // Les contenus des livres ne sont jamais mis en cache.
        source: "/c/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store, max-age=0" }],
      },
    ];
  },
};
export default nextConfig;
