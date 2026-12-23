import { getBlogFirstPage } from "@/lib/blog";
import { getSitePage } from "@/lib/site-content.server";
import type { PageSlug } from "@/lib/site-content-schema";

// One list feeds both /sitemap.xml and the HTML /sitemap page, so the two cannot drift apart.
// Sign-in, sign-up, dashboards, onboarding, demo tutor profiles and ?query URLs are left out on
// purpose: they are either private, noindex, or not real content.

export type RouteGroup = "Find a tutor" | "Company" | "Legal" | "Blog";

export type SiteRoute = {
  path: string;
  label: string;
  group: RouteGroup;
};

/** A route plus its real last-modified date. Absent when no data source has one. */
export type SitemapRoute = SiteRoute & { lastModified?: string };

export const publicRoutes: SiteRoute[] = [
  { path: "/", label: "Home", group: "Find a tutor" },
  { path: "/tutors", label: "Find tutors", group: "Find a tutor" },
  { path: "/about-us", label: "About us", group: "Company" },
  { path: "/contact", label: "Contact", group: "Company" },
  { path: "/terms", label: "Terms and conditions", group: "Legal" },
  { path: "/privacy", label: "Privacy policy", group: "Legal" },
];

// Static pages whose CMS record carries an updatedAt. Keyed by path, so the sitemap date comes
// from the same record the page renders.
const CMS_PAGE_BY_PATH: Partial<Record<string, PageSlug>> = {
  "/about-us": "about-us",
  "/contact": "contact",
  "/terms": "terms",
  "/privacy": "privacy",
};

/** A date string only when it parses, so the sitemap never carries an invalid lastmod. */
function validDate(value: string | null | undefined): string | undefined {
  return value && !Number.isNaN(Date.parse(value)) ? value : undefined;
}

/**
 * Every route for the sitemaps. `/blog` and its posts are included only when the blog has
 * published posts. A failed blog request drops them too, so an outage never sends crawlers to
 * an empty page.
 */
export async function getSitemapEntries(): Promise<SitemapRoute[]> {
  const entries: SitemapRoute[] = await Promise.all(
    publicRoutes.map(async (route): Promise<SitemapRoute> => {
      const slug = CMS_PAGE_BY_PATH[route.path];
      if (!slug) return { ...route };
      const page = await getSitePage(slug);
      const lastModified = validDate(page.updatedAt);
      return lastModified ? { ...route, lastModified } : { ...route };
    }),
  );

  const blog = await getBlogFirstPage();
  if (!blog.ok || blog.data.posts.length === 0) return entries;

  entries.push({ path: "/blog", label: "Blog", group: "Blog" });
  for (const post of blog.data.posts) {
    const lastModified = validDate(post.publishedAt);
    entries.push({
      path: `/blog/${encodeURIComponent(post.slug)}`,
      label: post.title,
      group: "Blog",
      ...(lastModified ? { lastModified } : {}),
    });
  }
  return entries;
}
