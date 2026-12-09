import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

const PAGES = ["", "/gratuit", "/decouvrir", "/apprendre", "/jeux", "/univers", "/enfants", "/ecole", "/parents", "/cgu", "/confidentialite", "/mentions-legales"];

export default function sitemap(): MetadataRoute.Sitemap {
  if (config.studio) return [];
  const maintenant = new Date();
  return PAGES.map((p) => ({ url: `${config.appUrl}${p}`, lastModified: maintenant, changeFrequency: p === "" || p === "/gratuit" ? "daily" : "weekly", priority: p === "" ? 1 : 0.7 }));
}
