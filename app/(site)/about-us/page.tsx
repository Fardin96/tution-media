import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SitePageView } from "@/components/site-page";
import { getSitePageForPage } from "@/lib/site-content.server";
import { breadcrumbSchema } from "@/lib/schema";
import { JsonLd } from "@/components/json-ld";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getSitePageForPage("about-us");
  return {
    title: `${page.title} · Masters Hub`,
    description: page.description,
    alternates: { canonical: "/about-us" },
  };
}

export default async function AboutUsPage() {
  const page = await getSitePageForPage("about-us");
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([{ name: page.title, path: "/about-us" }])}
      />
      <SitePageView page={page} />
      <SiteFooter strict />
    </>
  );
}
