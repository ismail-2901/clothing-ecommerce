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

  test("qty stepper clamps invalid and out-of-range inputs and disables + at max", async ({
    page
  }) => {
    const qtyInput = page.getByRole("textbox", { name: "Item quantity" });
    await qtyInput.fill("abc");
    await qtyInput.blur();
    await expect(qtyInput).toHaveValue("1");

    await qtyInput.fill("99");
    await qtyInput.blur();
    await expect(qtyInput).toHaveValue("5");

    const incBtn = page.getByRole("button", { name: "Increase item quantity" });
    await expect(incBtn).toBeDisabled();
  });

  test("error input sets aria-invalid and wires aria-describedby", async ({ page }) => {
    const input = page.getByLabel("Coupon code");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    const describedBy = await input.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    const errorEl = page.locator(`#${describedBy!.split(" ")[0]}`);
    await expect(errorEl).toHaveText("Invalid coupon code");
  });

  test("switch toggles aria-checked on Space", async ({ page }) => {
    const sw = page.getByRole("switch", { name: "SMS delivery updates" });
    await expect(sw).toHaveAttribute("aria-checked", "false");
    await sw.focus();
    await page.keyboard.press("Space");
    await expect(sw).toHaveAttribute("aria-checked", "true");
  });

  test("dialog traps focus, closes on Esc and backdrop, restores focus, locks scroll", async ({
    page
  }) => {
    const trigger = page.getByRole("button", { name: "Open dialog" });
    await trigger.click();
    const dlg = page.getByRole("dialog", { name: "Confirm size" });
    await expect(dlg).toBeVisible();
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).overflow)
    ).toBe("hidden");
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(dlg).toBeVisible();
    await page.mouse.click(5, 5); // backdrop
    await expect(dlg).toBeHidden();
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).overflow)
    ).not.toBe("hidden");
  });

  test("sheet uses bottom placement on small screens and right on wide", async ({
    page,
    viewport
  }) => {
    await page.getByRole("button", { name: "Open sheet" }).click();
    const panel = page.getByRole("dialog", { name: "Filters" });
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute(
      "data-side",
      viewport!.width < 768 ? "bottom" : "right"
    );
  });

  test("toast announces and auto-dismisses", async ({ page }) => {
    await page.getByRole("button", { name: "Show toast" }).click();
    const toast = page.getByRole("status").filter({ hasText: "Added to bag" });
    await expect(toast).toBeVisible();
    await expect(toast).toBeHidden({ timeout: 6000 });
  });

  test("glass falls back to opaque under more contrast", async ({ page }) => {
    await page.emulateMedia({ contrast: "more" });
    await page.reload();
    const { backdropFilter, backgroundColor } = await page
      .locator("[data-testid=glass-sample]")
      .evaluate((el) => {
        const s = getComputedStyle(el);
        return { backdropFilter: s.backdropFilter, backgroundColor: s.backgroundColor };
      });
    expect(backdropFilter === "none" || backdropFilter === "").toBe(true);
    expect(backgroundColor).toBe("rgb(255, 253, 249)");
  });
});
