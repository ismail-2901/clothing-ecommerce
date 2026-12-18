import { expect, test } from "@playwright/test";

test.describe("Admin Inventory Security & Auth Gate", () => {
  test("unauthenticated /admin/inventory redirects to /login and APIs reject unauthorized writes", async ({
    page,
    request
  }) => {
    await page.goto("/admin/inventory");
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fadmin%2Finventory/);

    const patchRes = await request.patch("/api/admin/inventory", {
      data: { variantId: "fake", stockQuantity: 10 }
    });
    expect(patchRes.status()).toBe(401);

    const bulkRes = await request.post("/api/admin/inventory/bulk", {
      data: { items: [{ variantId: "fake", mode: "ADD", quantity: 5 }] }
    });
    expect(bulkRes.status()).toBe(401);
  });
});
