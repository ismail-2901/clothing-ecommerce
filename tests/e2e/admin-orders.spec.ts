import { expect, test } from "@playwright/test";

test.describe("Admin Orders Security & Auth Gate", () => {
  test("unauthenticated /admin/orders redirects to /login and bulk API rejects unauthorized calls", async ({
    page,
    request
  }) => {
    await page.goto("/admin/orders");
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fadmin%2Forders/);

    const bulkRes = await request.post("/api/admin/orders/bulk-status", {
      data: { orderIds: ["fake"], newStatus: "CONFIRMED" }
    });
    expect(bulkRes.status()).toBe(401);

    const statusRes = await request.patch("/api/admin/orders/fake/status", {
      data: { newStatus: "CONFIRMED" }
    });
    expect(statusRes.status()).toBe(401);
  });
});
