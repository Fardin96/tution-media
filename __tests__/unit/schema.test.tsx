import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, organizationSchema } from "@/lib/schema";
import { SITE_URL } from "@/lib/site";

const FORBIDDEN_KEYS = [
  "telephone",
  "sameAs",
  "email",
  "address",
  "aggregateRating",
  "review",
  "potentialAction",
  "SearchAction",
];

function collectKeys(value: unknown, keys: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, keys);
  } else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      keys.push(key);
      collectKeys(child, keys);
    }
  }
  return keys;
}

describe("breadcrumbSchema", () => {
  it("starts at Home and numbers items from 1", () => {
    const schema = breadcrumbSchema([
      { name: "Blog", path: "/blog" },
      { name: "A post", path: "/blog/a-post" },
    ]);
    expect(schema["@type"]).toBe("BreadcrumbList");
    expect(schema.itemListElement.map((item) => item.position)).toEqual([
      1, 2, 3,
    ]);
    expect(schema.itemListElement.map((item) => item.name)).toEqual([
      "Home",
      "Blog",
      "A post",
    ]);
  });

  it("builds absolute URLs from SITE_URL, with the home URL ending in a slash", () => {
    const schema = breadcrumbSchema([{ name: "Blog", path: "/blog" }]);
    expect(schema.itemListElement.map((item) => item.item)).toEqual([
      `${SITE_URL}/`,
      `${SITE_URL}/blog`,
    ]);
  });
});

describe("organizationSchema", () => {
  it("contains none of the forbidden keys", () => {
    const keys = collectKeys(organizationSchema);
    for (const forbidden of FORBIDDEN_KEYS) {
      expect(keys).not.toContain(forbidden);
    }
  });

  it("links WebSite to Organization by @id", () => {
    const [org, site] = organizationSchema["@graph"];
    expect(org["@id"]).toBe(`${SITE_URL}/#org`);
    expect(site["@id"]).toBe(`${SITE_URL}/#website`);
    expect(site.publisher).toEqual({ "@id": `${SITE_URL}/#org` });
  });
});

describe("JsonLd", () => {
  it("escapes < so a value cannot close the script tag early", () => {
    const html = renderToStaticMarkup(
      <JsonLd data={{ name: "</script><b>x</b>" }} />,
    );
    // Only the real closing tag may contain "</script".
    expect(html.split("</script").length - 1).toBe(1);
    expect(html).toContain("\\u003c/script>");
    expect(html.startsWith('<script type="application/ld+json">')).toBe(true);
  });
});
