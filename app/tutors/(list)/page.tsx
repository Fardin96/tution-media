import { Suspense } from "react";
import type { Metadata } from "next";
import { BackToTop } from "@/components/back-to-top";
import {
  PublicTutorsFallback,
  PublicTutorsFrame,
  PublicTutorsPage,
} from "@/components/browse/public-tutors-page";
import { JsonLd } from "@/components/json-ld";
import { getPublicTutorsFirstPage } from "@/lib/browse";
import { breadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Find tutors · Masters Hub",
  description:
    "Find tutors by subject, area and gender, or see the newest tutors. Sign in to see full profiles.",
  // Static on purpose: every query string (sort, filters, cursor) canonicalises to /tutors.
  alternates: { canonical: "/tutors" },
};

// Prerendered and refreshed every 60 s. Filters, sort and signed-in state are read in the browser,
// so the first page of tutors is in the HTML for crawlers and for LCP.
export const revalidate = 60;

// Public list outside the (site) group, with the same slim frame as the tutor profile page.
// The (list) folder is a route group that holds only this page; it has no loading.tsx.
export default async function PublicTutorsRoute() {
  const first = await getPublicTutorsFirstPage();
  const initialPage = first.ok ? first.data : undefined;
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([{ name: "Find tutors", path: "/tutors" }])}
      />
      <PublicTutorsFrame>
        <Suspense fallback={<PublicTutorsFallback initialPage={initialPage} />}>
          <PublicTutorsPage initialPage={initialPage} />
        </Suspense>
      </PublicTutorsFrame>
      <BackToTop />
    </>
  );
}
