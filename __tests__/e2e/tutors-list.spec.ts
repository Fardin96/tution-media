import { test, expect, type Page } from "@playwright/test";
import type { components } from "@/lib/api-types";
import { areasMock, subjectsMock } from "./profile-mocks";

type Schemas = components["schemas"];

// Physics is id 5 in subjectsMock.
const PHYSICS_ID = 5;

const TUTORS = [
  {
    id: "tutor-public-1",
    name: "Nusrat Jahan",
    instituteName: "University of Dhaka",
    gender: "FEMALE",
    avatarUrl: null,
    ratingAvg: 4.5,
    ratingCount: 12,
    verifiedBadge: true,
    areas: [{ id: 1, name: "Dhanmondi" }],
    subjects: [{ id: PHYSICS_ID, name: "Physics" }],
  },
  {
    id: "tutor-public-2",
    name: "Rafi Ahmed",
    instituteName: "BUET",
    gender: "MALE",
    avatarUrl: null,
    ratingAvg: 0,
    ratingCount: 0,
    verifiedBadge: false,
    areas: [{ id: 2, name: "Gulshan" }],
    subjects: [{ id: 7, name: "Biology" }],
  },
] satisfies Schemas["TutorSearchResult"][];

/** The subject and area lists the landing search and the list pickers read. */
async function mockLookups(page: Page) {
  await page.route("**/api/v1/subjects", (route) =>
    route.fulfill({ json: subjectsMock }),
  );
  await page.route("**/api/v1/areas", (route) =>
    route.fulfill({ json: areasMock }),
  );
}

/** Answers GET /api/v1/tutors?… with two tutors and records every request URL. */
async function mockTutors(page: Page) {
  const requests: URL[] = [];
  await page.route("**/api/v1/tutors?**", (route) => {
    requests.push(new URL(route.request().url()));
    return route.fulfill({
      json: {
        tutors: TUTORS,
        nextCursor: null,
      } satisfies Schemas["TutorSearchList"],
    });
  });
  return requests;
}

test("the landing search opens the tutors list for a typed skill", async ({
  page,
}) => {
  await mockLookups(page);
  await mockTutors(page);
  await page.goto("/");

  const skill = page.getByRole("combobox", { name: "Subject" });
  await skill.fill("phys");
  const popup = page.getByRole("listbox", { name: "Subject suggestions" });
  await expect(popup.getByRole("option", { name: /Physics/ })).toBeVisible();
  await skill.press("ArrowDown");
  await skill.press("Enter");
  await page.getByRole("button", { name: /search/i }).click();

  await expect(page).toHaveURL(new RegExp(`/tutors\\?subject=${PHYSICS_ID}$`));
  await expect(page.getByRole("link", { name: /Nusrat Jahan/ })).toBeVisible();
});

test("View All on the landing opens the emerging masters list", async ({
  page,
}) => {
  await mockLookups(page);
  const requests = await mockTutors(page);
  await page.goto("/");

  await page.getByRole("link", { name: "View All" }).click();

  await expect(page).toHaveURL(/\/tutors\?sort=emerging$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Emerging masters" }),
  ).toBeVisible();
  await expect
    .poll(() =>
      requests.some((url) => url.searchParams.get("recent") === "true"),
    )
    .toBe(true);
});

test("a signed-out visitor who opens a tutor is asked to sign up as a student", async ({
  page,
}) => {
  await mockLookups(page);
  await mockTutors(page);
  await page.goto("/tutors");

  await page.getByRole("link", { name: /Nusrat Jahan/ }).click();

  await expect(page).toHaveURL(
    /\/sign-up\?role=student&next=%2Ftutors%2Ftutor-public-1$/,
  );
  await expect(page.getByRole("button", { name: /Student/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("the header Sign in on the list keeps the list URL as next", async ({
  page,
}) => {
  await mockLookups(page);
  await mockTutors(page);
  await page.goto("/tutors?sort=emerging");

  const signIn = page.locator("header").getByRole("link", { name: "Sign in" });
  await expect(signIn).toHaveAttribute("href", /^\/sign-in\?next=%2Ftutors/);
});

test("a free-text subject that matches nothing shows the notice", async ({
  page,
}) => {
  await mockLookups(page);
  await mockTutors(page);
  await page.goto("/tutors?q=zzzz");

  await expect(
    page.getByText("No subject matches “zzzz”, so all subjects are shown."),
  ).toBeVisible();
});

test("the tutors list and the landing suggestions fit at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await mockLookups(page);
  await mockTutors(page);

  await page.goto("/tutors");
  await expect(
    page.getByRole("heading", { level: 1, name: "Find tutors" }),
  ).toBeVisible();
  const listOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(listOverflow).toBe(false);

  await page.goto("/");
  await page.getByRole("combobox", { name: "Subject" }).fill("phys");
  const popup = page.getByRole("listbox", { name: "Subject suggestions" });
  await expect(popup).toBeVisible();
  const box = await popup.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(320);
});
