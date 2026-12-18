import { expect, test } from "@playwright/test";

test.describe("Admin System Auth Gate", () => {
  test("settings, admins, notifications, and audit-logs require admin auth", async ({
    page,
    request
  }) => {
    for (const route of [
      "/admin/settings",
      "/admin/admins",
      "/admin/notifications",
      "/admin/audit-logs"
    ]) {
      await page.goto(route);
      await expect(page).toHaveURL(new RegExp(`/login\\?callbackUrl=${encodeURIComponent(route)}`));
    }

    expect((await request.get("/api/admin/settings")).status()).toBe(401);
    expect((await request.get("/api/admin/staff")).status()).toBe(401);
    expect((await request.get("/api/admin/notifications")).status()).toBe(401);
  });
});
