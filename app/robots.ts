import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

// Les pages publiques sont ouvertes aux moteurs de recherche ; comptes, admin et API restent fermés.
export default function robots(): MetadataRoute.Robots {
  if (config.studio) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/compte", "/auth", "/nouveau", "/test", "/c/"] },
    sitemap: `${config.appUrl}/sitemap.xml`,
  };
}
