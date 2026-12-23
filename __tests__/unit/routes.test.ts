import { beforeEach, describe, expect, it, vi } from "vitest";
import { getBlogFirstPage, type BlogPostPage } from "@/lib/blog";
import { getSitemapEntries } from "@/lib/routes";
import { getSitePage } from "@/lib/site-content.server";

vi.mock("@/lib/blog", () => ({ getBlogFirstPage: vi.fn() }));

vi.mock("@/lib/site-content.server", () => ({ getSitePage: vi.fn() }));

const PUBLISHED = "2026-11-01T00:00:00.000Z";
const UPDATED = "2026-12-01T00:00:00.000Z";

const posts: BlogPostPage = {
  posts: [
    {
      slug: "first-post",
      title: "First post",
      excerpt: "Hello",
      publishedAt: PUBLISHED,
      coverUrl: null,
    },
    {
      slug: "second-post",
      title: "Second post",
      excerpt: null,
      publishedAt: PUBLISHED,
      coverUrl: null,
    },
  ],
  nextCursor: null,
};

beforeEach(() => {
  vi.mocked(getBlogFirstPage).mockReset();
  vi.mocked(getSitePage).mockReset();
  vi.mocked(getSitePage).mockImplementation(async (slug) => {
    // Only the about page has a real updatedAt; the others have none.
    return {
      slug,
      title: slug,
      description: "",
      body: "",
      updatedAt: slug === "about-us" ? UPDATED : null,
    } as unknown as Awaited<ReturnType<typeof getSitePage>>;
  });
});

describe("getSitemapEntries", () => {
  it("includes /blog and each post with its date when posts exist", async () => {
    vi.mocked(getBlogFirstPage).mockResolvedValue({ ok: true, data: posts });

    const entries = await getSitemapEntries();
    const paths = entries.map((entry) => entry.path);

    expect(paths).toContain("/blog");
    expect(paths).toContain("/blog/first-post");
    expect(paths).toContain("/blog/second-post");
    expect(entries.find((e) => e.path === "/blog/first-post")).toMatchObject({
      label: "First post",
      group: "Blog",
      lastModified: PUBLISHED,
    });
  });

  it("leaves /blog out when there are zero posts", async () => {
    vi.mocked(getBlogFirstPage).mockResolvedValue({
      ok: true,
      data: { posts: [], nextCursor: null },
    });

    const paths = (await getSitemapEntries()).map((entry) => entry.path);

    expect(paths).not.toContain("/blog");
    expect(paths.some((path) => path.startsWith("/blog/"))).toBe(false);
  });

  it("leaves /blog out when the blog request fails", async () => {
    vi.mocked(getBlogFirstPage).mockResolvedValue({ ok: false, status: null });

    const paths = (await getSitemapEntries()).map((entry) => entry.path);

    expect(paths).not.toContain("/blog");
    expect(paths).toContain("/about-us");
  });

  it("attaches the CMS updatedAt only where it exists, and omits it otherwise", async () => {
    vi.mocked(getBlogFirstPage).mockResolvedValue({ ok: false, status: null });

    const entries = await getSitemapEntries();

    expect(entries.find((e) => e.path === "/about-us")?.lastModified).toBe(
      UPDATED,
    );
    expect(entries.find((e) => e.path === "/contact")).not.toHaveProperty(
      "lastModified",
    );
    expect(entries.find((e) => e.path === "/")).not.toHaveProperty(
      "lastModified",
    );
  });

  it("never lists sign-in, sign-up, dashboards, onboarding, tutor profiles or query URLs", async () => {
    vi.mocked(getBlogFirstPage).mockResolvedValue({ ok: true, data: posts });

    const paths = (await getSitemapEntries()).map((entry) => entry.path);
    const forbidden = [
      "?",
      "/sign-in",
      "/sign-up",
      "/dashboard",
      "/onboarding",
      "/tutors/",
    ];

    for (const path of paths) {
      for (const bad of forbidden) {
        expect(path).not.toContain(bad);
      }
    }
  });
});
