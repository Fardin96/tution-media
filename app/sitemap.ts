import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/routes";
import { SITE_URL } from "@/lib/site";

// New blog posts show up within the hour, without a rebuild.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await getSitemapEntries();
  return entries.map((entry) => ({
    url: `${SITE_URL}${entry.path}`,
    // Only real dates. A made-up "now" would change on every build and teach crawlers to ignore it.
    ...(entry.lastModified ? { lastModified: entry.lastModified } : {}),
  }));
}
