import { expect, test } from "@playwright/test";

test.describe("Admin Merchandising Auth Gate", () => {
  test("categories, offers, and hero-slides require admin authentication", async ({
    page,
    request
  }) => {
    for (const route of ["/admin/categories", "/admin/offers", "/admin/hero-slides"]) {
      await page.goto(route);
      await expect(page).toHaveURL(new RegExp(`/login\\?callbackUrl=${encodeURIComponent(route)}`));
    }

    expect((await request.post("/api/admin/categories", { data: {} })).status()).toBe(401);
    expect((await request.post("/api/admin/offers", { data: {} })).status()).toBe(401);
    expect((await request.put("/api/admin/hero-slides", { data: { slides: [] } })).status()).toBe(401);
  });
});
