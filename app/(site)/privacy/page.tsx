import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SitePageView } from "@/components/site-page";
import { getSitePageForPage } from "@/lib/site-content.server";
import { breadcrumbSchema } from "@/lib/schema";
import { JsonLd } from "@/components/json-ld";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getSitePageForPage("privacy");
  return {
    title: `${page.title} · Masters Hub`,
    description: page.description,
    alternates: { canonical: "/privacy" },
  };
}

export default async function PrivacyPage() {
  const page = await getSitePageForPage("privacy");
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([{ name: page.title, path: "/privacy" }])}
      />
      <SitePageView page={page} />
      <SiteFooter strict />
    </>
  );
}
