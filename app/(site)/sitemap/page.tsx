import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { getSitemapEntries, type RouteGroup } from "@/lib/routes";
import { breadcrumbSchema } from "@/lib/schema";
import { MeshGradient } from "@/components/mesh-gradient/mesh-gradient";
import { JsonLd } from "@/components/json-ld";

export const metadata: Metadata = {
  title: "Sitemap · Masters Hub",
  description: "Every public page on Masters Hub in one list.",
  alternates: { canonical: "/sitemap" },
};

// Matches the sitemap.xml revalidate, so both lists refresh together.
export const revalidate = 3600;

const GROUP_ORDER: RouteGroup[] = ["Find a tutor", "Company", "Legal", "Blog"];

export default async function SitemapPage() {
  const entries = await getSitemapEntries();
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([{ name: "Sitemap", path: "/sitemap" }])}
      />
      {/* Same container as the other static pages, so the list sits below the navbar. */}
      <MeshGradient
        as="main"
        className="flex min-h-dvh flex-1 flex-col px-4 pt-[calc(var(--navbar-top-offset)+var(--navbar-height)+32px)] pb-16 sm:px-6 lg:px-8"
      >
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-10">
          <h1 className="text-3xl font-semibold tracking-tight text-balance text-[var(--color-neutral-charcoal)] sm:text-4xl">
            Sitemap
          </h1>

          {GROUP_ORDER.map((group) => {
            const items = entries.filter((entry) => entry.group === group);
            if (items.length === 0) return null;
            return (
              <section key={group} className="flex flex-col gap-3">
                <h2 className="text-xl font-semibold text-[var(--color-neutral-charcoal)]">
                  {group}
                </h2>
                <ul className="flex flex-col gap-2.5">
                  {items.map((entry) => (
                    <li key={entry.path}>
                      <Link
                        href={entry.path}
                        className="text-base text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-primary-core)]"
                      >
                        {entry.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </MeshGradient>
      <SiteFooter strict />
    </>
  );
}
