import { SITE_URL } from "@/lib/site";

const ORG_ID = `${SITE_URL}/#org`;

// Organization and WebSite in one graph. No contact, social, rating or search markup: those values
// are placeholders, so they stay out until the real ones are confirmed.
export const organizationSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: "Masters Hub",
      url: SITE_URL,
      logo: `${SITE_URL}/assets/brand/masters-hub-logo.png`,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "Masters Hub",
      url: SITE_URL,
      publisher: { "@id": ORG_ID },
    },
  ],
};

/** A BreadcrumbList that starts at Home. `path` is site-relative, e.g. "/blog". */
export function breadcrumbSchema(items: { name: string; path: string }[]) {
  const trail = [{ name: "Home", path: "/" }, ...items];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}
