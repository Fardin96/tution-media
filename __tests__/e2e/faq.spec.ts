import { test, expect } from "@playwright/test";

test("FAQ: 04 starts open, one answer at a time, keyboard works, no View All link", async ({
  page,
}) => {
  await page.goto("/");
  const faq = page.locator("#faq");
  await faq.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  const triggers = faq.locator("h3 > button");
  const expanded = () =>
    triggers.evaluateAll((bs) =>
      bs
        .map((b) => (b.getAttribute("aria-expanded") === "true" ? 1 : 0))
        .join(""),
    );

  expect(await expanded()).toBe("00010");
  await expect(faq.getByText(/national ID/)).toBeVisible();

  await triggers.nth(0).click();
  await expect.poll(expanded).toBe("10000");

  await triggers.nth(0).click();
  await expect.poll(expanded).toBe("00000");

  await triggers.nth(2).focus();
  await page.keyboard.press("Enter");
  await expect.poll(expanded).toBe("00100");

  await expect(faq.getByRole("link", { name: "View All" })).toHaveCount(0);
});

test("FAQ: closed answers rest at 0px and are hidden; the open answer is full height", async ({
  page,
}) => {
  await page.goto("/");
  const faq = page.locator("#faq");
  await faq.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  const regions = faq.locator('[role="region"]');
  const triggers = faq.locator("h3 > button");
  const count = await regions.count();

  const measure = () =>
    regions.evaluateAll((els) =>
      els.map((el) => ({
        state: el.getAttribute("data-state"),
        height: el.getBoundingClientRect().height,
        visibility: getComputedStyle(el).visibility,
      })),
    );
  const expectRest = async () => {
    const rows = await measure();
    expect(rows).toHaveLength(count);
    rows.forEach((row) => {
      if (row.state === "open") {
        expect(row.height).toBeGreaterThan(0);
        expect(row.visibility).toBe("visible");
      } else {
        expect(row.state).toBe("closed");
        expect(row.height).toBe(0);
        expect(row.visibility).toBe("hidden");
      }
    });
    return rows.findIndex((row) => row.state === "open");
  };

  // Let the initial open/close animations finish before measuring.
  await expect
    .poll(async () =>
      (await measure())
        .filter((row) => row.state === "closed")
        .every((row) => row.height === 0),
    )
    .toBe(true);
  const open = await expectRest();
  expect(open).toBeGreaterThanOrEqual(0);

  const target = open === 0 ? 1 : 0;
  await triggers.nth(target).click();
  await page.waitForTimeout(500);
  const next = await expectRest();
  expect(next).toBe(target);
});

test("FAQ: a closing answer stays visible until its collapse ends", async ({
  page,
}) => {
  await page.goto("/");
  const faq = page.locator("#faq");
  await faq.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await expect(faq.locator('[role="region"][data-state="open"]')).toHaveCount(
    1,
  );
  await page.waitForTimeout(500);

  // Close the open item in the page, then sample every animation frame for 600ms from the click.
  // requestAnimationFrame timing avoids the jitter of Playwright round trips.
  const frames = await page.evaluate(
    () =>
      new Promise<{ t: number; height: number; visibility: string }[]>(
        (resolve) => {
          const open = document.querySelector<HTMLElement>(
            '#faq [role="region"][data-state="open"]',
          )!;
          const trigger = document.getElementById(
            open.getAttribute("aria-labelledby")!,
          )!;
          const out: { t: number; height: number; visibility: string }[] = [];
          const start = performance.now();
          const sample = () => {
            const t = performance.now() - start;
            out.push({
              t,
              height: open.getBoundingClientRect().height,
              visibility: getComputedStyle(open).visibility,
            });
            if (t < 600) requestAnimationFrame(sample);
            else resolve(out);
          };
          trigger.click();
          requestAnimationFrame(sample);
        },
      ),
  );

  // About 80ms in, the collapse is still running and the text is still visible.
  const mid = frames.find((f) => f.t >= 80)!;
  expect(mid.height).toBeGreaterThan(0);
  expect(mid.visibility).toBe("visible");
  // Text never disappears while the box still has height.
  frames
    .filter((f) => f.height > 0)
    .forEach((f) => expect(f.visibility).toBe("visible"));
  // After the collapse the region is 0px and hidden.
  const last = frames[frames.length - 1];
  expect(last.height).toBe(0);
  expect(last.visibility).toBe("hidden");
});
