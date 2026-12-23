import { expect, test } from "@playwright/test";

test.describe("Admin Products Security & Auth Gate", () => {
  test("unauthenticated /admin/products redirects to /login and API rejects writes", async ({
    page,
    request
  }) => {
    await page.goto("/admin/products");
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fadmin%2Fproducts/);

    const postRes = await request.post("/api/admin/products", { data: {} });
    expect(postRes.status()).toBe(401);

    const bulkRes = await request.post("/api/admin/products/bulk-status", {
      data: { productIds: ["fake"], newStatus: "DRAFT" }
    });
    expect(bulkRes.status()).toBe(401);
  });
});
