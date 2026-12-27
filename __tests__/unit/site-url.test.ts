import { afterEach, describe, expect, it, vi } from "vitest";

// SITE_URL is read once at import time, so each case re-imports the module with its own env.
async function loadSiteUrl(value: string | undefined): Promise<string> {
  vi.resetModules();
  vi.unstubAllEnvs();
  if (value !== undefined) vi.stubEnv("NEXT_PUBLIC_SITE_URL", value);
  else vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
  const { SITE_URL } = await import("@/lib/site");
  return SITE_URL;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("SITE_URL", () => {
  it("defaults to the public address when unset or empty", async () => {
    await expect(loadSiteUrl(undefined)).resolves.toBe(
      "https://tution-media-mocha.vercel.app",
    );
  });

  it("uses NEXT_PUBLIC_SITE_URL and strips trailing slashes", async () => {
    await expect(loadSiteUrl("https://example.test/")).resolves.toBe(
      "https://example.test",
    );
  });
});
