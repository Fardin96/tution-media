import type { Metadata } from "next";
import { BlogIndex } from "@/components/blog/blog-index";
import { SiteFooter } from "@/components/site-footer";
import { getBlogFirstPage } from "@/lib/blog";
import { breadcrumbSchema } from "@/lib/schema";
import { JsonLd } from "@/components/json-ld";

export async function generateMetadata(): Promise<Metadata> {
  const first = await getBlogFirstPage();
  // Only a list that loaded and is empty is noindexed. A failed fetch must never drop the page from search.
  const emptyList = first.ok && first.data.posts.length === 0;
  return {
    title: "Blog · Masters Hub",
    description:
      "Articles from Masters Hub for guardians, students and tutors in Bangladesh.",
    alternates: { canonical: "/blog" },
    ...(emptyList ? { robots: { index: false, follow: true } } : {}),
  };
}

// Matches the fetch's 5-minute revalidate, so the route is never cached without a deadline.
export const revalidate = 300;

export default async function BlogPage() {
  const first = await getBlogFirstPage();
  return (
    <>
      <BlogIndex initialPage={first.ok ? first.data : undefined} />
      <JsonLd data={breadcrumbSchema([{ name: "Blog", path: "/blog" }])} />
      <SiteFooter />
    </>
  );
}
