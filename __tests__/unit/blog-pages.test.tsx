import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";
import { notFound } from "next/navigation";
import BlogPage, {
  generateMetadata as blogIndexMetadata,
} from "@/app/(site)/blog/page";
import BlogPostPage, {
  generateMetadata,
  generateStaticParams,
} from "@/app/(site)/blog/[slug]/page";
import type { BlogPost, BlogPostPage as BlogPostPageData } from "@/lib/blog";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema } from "@/lib/schema";
import { SITE_URL } from "@/lib/site";
import { publicApiGet } from "@/lib/server-fetch";

vi.mock("@/lib/server-fetch", () => ({ publicApiGet: vi.fn() }));

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

const PUBLISHED = "2026-11-01T00:00:00.000Z";

const list: BlogPostPageData = {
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

const post: BlogPost = {
  slug: "first-post",
  title: "First post",
  excerpt: "Hello",
  body: "The body.",
  publishedAt: PUBLISHED,
  updatedAt: PUBLISHED,
  coverUrl: null,
};

type Tree = ReactElement<{ children: ReactElement<Record<string, unknown>>[] }>;

beforeEach(() => {
  vi.mocked(publicApiGet).mockReset();
  vi.mocked(notFound).mockClear();
});

describe("/blog metadata", () => {
  it("is noindex, follow when the list loaded and is empty", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({
      ok: true,
      data: { posts: [], nextCursor: null },
    });
    const meta = await blogIndexMetadata();
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates?.canonical).toBe("/blog");
  });

  it("stays indexable when the request fails", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: false, status: null });
    const meta = await blogIndexMetadata();
    expect(meta.robots).toBeUndefined();
    expect(meta.title).toBe("Blog · Masters Hub");
    expect(meta.description).toBe(
      "Articles from Masters Hub for guardians, students and tutors in Bangladesh.",
    );
  });

  it("stays indexable when the list has posts", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: true, data: list });
    const meta = await blogIndexMetadata();
    expect(meta.robots).toBeUndefined();
  });
});

describe("/blog", () => {
  it("passes the server's first page to the index", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: true, data: list });
    const tree = (await BlogPage()) as Tree;
    expect(tree.props.children[0].props.initialPage).toEqual(list);
  });

  it("passes no initial page when the request fails", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: false, status: 500 });
    const tree = (await BlogPage()) as Tree;
    expect(tree.props.children[0].props.initialPage).toBeUndefined();
  });
});

describe("generateStaticParams", () => {
  it("returns the slugs of the first page", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: true, data: list });
    await expect(generateStaticParams()).resolves.toEqual([
      { slug: "first-post" },
      { slug: "second-post" },
    ]);
  });

  it("returns no params when the API is unavailable", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: false, status: null });
    await expect(generateStaticParams()).resolves.toEqual([]);
  });

  it("returns no params when the request throws", async () => {
    vi.mocked(publicApiGet).mockRejectedValue(new Error("boom"));
    await expect(generateStaticParams()).resolves.toEqual([]);
  });
});

describe("generateMetadata", () => {
  const params = Promise.resolve({ slug: "first-post" });

  it("uses the post's title and excerpt", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: true, data: post });
    await expect(generateMetadata({ params })).resolves.toEqual({
      title: "First post · Masters Hub",
      description: "Hello",
      alternates: { canonical: "/blog/first-post" },
      openGraph: {
        type: "article",
        title: "First post",
        description: "Hello",
        siteName: "Masters Hub",
        locale: "en_BD",
      },
    });
  });

  it("sets the article openGraph type with the post title", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: true, data: post });
    const meta = await generateMetadata({ params });
    expect(meta.openGraph).toMatchObject({
      type: "article",
      title: "First post",
    });
  });

  it("leaves the description out when the post has no excerpt", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({
      ok: true,
      data: { ...post, excerpt: null },
    });
    const meta = await generateMetadata({ params });
    expect(meta.title).toBe("First post · Masters Hub");
    expect(meta.description).toBeUndefined();
  });

  it("falls back to the blog title when the post is not available", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: false, status: 404 });
    await expect(generateMetadata({ params })).resolves.toEqual({
      title: "Blog · Masters Hub",
      alternates: { canonical: "/blog/first-post" },
    });
  });
});

describe("/blog/[slug]", () => {
  const params = Promise.resolve({ slug: "first-post" });

  it("passes the server's post to the view", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: true, data: post });
    const tree = (await BlogPostPage({ params })) as Tree;
    expect(tree.props.children[0].props.initialPost).toEqual(post);
    expect(tree.props.children[0].props.slug).toBe("first-post");
  });

  it("renders the client fallback when the API cannot answer", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: false, status: null });
    const tree = (await BlogPostPage({ params })) as Tree;
    expect(tree.props.children[0].props.initialPost).toBeUndefined();
    expect(notFound).not.toHaveBeenCalled();
  });

  it("answers with not found for a missing or unpublished post", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: false, status: 404 });
    await expect(BlogPostPage({ params })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });

  it("ends the breadcrumb trail at the post's canonical", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: true, data: post });
    const tree = (await BlogPostPage({ params })) as Tree;
    const crumb = tree.props.children.find((child) => child?.type === JsonLd);
    expect(crumb).toBeDefined();
    const schema = crumb?.props.data as ReturnType<typeof breadcrumbSchema>;
    expect(schema["@type"]).toBe("BreadcrumbList");
    expect(schema.itemListElement.map((item) => item.name)).toEqual([
      "Home",
      "Blog",
      "First post",
    ]);
    expect(schema.itemListElement.map((item) => item.item)).toEqual([
      `${SITE_URL}/`,
      `${SITE_URL}/blog`,
      `${SITE_URL}/blog/first-post`,
    ]);

    const meta = await generateMetadata({ params });
    const canonical = new URL(String(meta.alternates?.canonical), SITE_URL);
    expect(schema.itemListElement.at(-1)?.item).toBe(canonical.href);
  });

  it("has no breadcrumb when the post failed to load", async () => {
    vi.mocked(publicApiGet).mockResolvedValue({ ok: false, status: null });
    const tree = (await BlogPostPage({ params })) as Tree;
    expect(tree.props.children.some((child) => child?.type === JsonLd)).toBe(
      false,
    );
  });
});
