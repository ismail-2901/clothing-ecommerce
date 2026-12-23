import { expect, test } from "@playwright/test";

test.describe("Admin Customers & Moderation Auth Gate", () => {
  test("customers, abandoned-checkouts, and reviews require admin authentication", async ({
    page,
    request
  }) => {
    for (const route of ["/admin/customers", "/admin/abandoned-checkouts", "/admin/reviews"]) {
      await page.goto(route);
      await expect(page).toHaveURL(new RegExp(`/login\\?callbackUrl=${encodeURIComponent(route)}`));
    }

    expect((await request.patch("/api/admin/reviews/fake", { data: { isVisible: true } })).status()).toBe(401);
    expect((await request.post("/api/admin/abandoned-checkouts/fake/recover", { data: {} })).status()).toBe(401);
  });
});
