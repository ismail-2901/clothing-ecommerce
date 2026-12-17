import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("styleguide", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/styleguide");
  });

  for (const theme of ["light", "dark"] as const) {
    test(`no serious a11y violations (${theme})`, async ({ page }) => {
      await page
        .getByRole("radiogroup", { name: "Theme" })
        .getByRole("radio", { name: theme === "light" ? "Light" : "Dark" })
        .click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const r = await new AxeBuilder({ page }).analyze();
      expect(
        r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
      ).toEqual([]);
    });
  }

  test("touch targets >= 44px", async ({ page }) => {
    const targets = await page.locator("[data-testid=touch-target]").all();
    expect(targets.length).toBeGreaterThan(0);
    for (const el of targets) {
      const b = await el.boundingBox();
      expect(b).not.toBeNull();
      expect(b!.height).toBeGreaterThanOrEqual(44);
      expect(b!.width).toBeGreaterThanOrEqual(44);
    }
  });

  test("legacy variants render", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Legacy solid" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Legacy gold" })).toBeVisible();
  });

  test("segmented and tabs are keyboard operable", async ({ page }) => {
    const tab = page.getByRole("tab", { name: "Details" });
    await tab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Care" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
  });

  test("no horizontal overflow", async ({ page }) => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
  });
});
