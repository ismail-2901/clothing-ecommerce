import { expect, test } from "@playwright/test";

test.describe("Admin Intelligence Auth Gate", () => {
  test("analytics and risk center require admin auth and reject unauthorized calls", async ({
    page,
    request
  }) => {
    for (const route of ["/admin/analytics", "/admin/risk"]) {
      await page.goto(route);
      await expect(page).toHaveURL(new RegExp(`/login\\?callbackUrl=${encodeURIComponent(route)}`));
    }

    expect((await request.get("/api/admin/analytics/sales")).status()).toBe(401);
    expect((await request.post("/api/admin/risk/fake/review", { data: {} })).status()).toBe(401);
  });
});
