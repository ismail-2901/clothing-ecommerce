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
    expect(
      await page.evaluate(() => getComputedStyle(document.body).overflow)
    ).toBe("hidden");
    const overscroll = await dlg.evaluate(
      (el) =>
        getComputedStyle(el).getPropertyValue("overscroll-behavior-y") ||
        getComputedStyle(el).overscrollBehavior ||
        ""
    );
    if (overscroll) {
      expect(overscroll).toBe("contain");
    }
    // Instrument Serif display heading must be >= 28px
    const headingSize = await dlg
      .getByRole("heading", { name: "Confirm size" })
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(headingSize).toBeGreaterThanOrEqual(28);

    // Drag-select starting inside dialog and releasing on backdrop must NOT close dialog
    const box = await dlg.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();
    await page.mouse.move(5, 5);
    await page.mouse.up();
    await expect(dlg).toBeVisible();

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
    expect(
      await page.evaluate(() => getComputedStyle(document.body).overflow)
    ).not.toBe("hidden");
  });

  test("conditionally mounted dialog restores focus on unmount", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "Open conditional dialog" });
    await trigger.click();
    const dlg = page.getByRole("dialog", { name: "Conditional modal" });
    await expect(dlg).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    await expect(trigger).toBeFocused();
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
    const headingSize = await panel
      .getByRole("heading", { name: "Filters" })
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(headingSize).toBeGreaterThanOrEqual(28);
  });

  test("bottom sheet swipe drag moves visually, cancels on drag-up, and closes past 80px", async ({
    page,
    viewport
  }) => {
    test.skip(viewport!.width >= 768, "Bottom sheet swipe applies to mobile viewports");
    await page.getByRole("button", { name: "Open sheet" }).click();
    const panel = page.getByRole("dialog", { name: "Filters" });
    await expect(panel).toBeVisible();

    // Drag down 100px: panel transform must reflect vertical translation (not overridden by CSS animation)
    const movedTransform = await panel.evaluate((dlg) => {
      const inner = dlg.firstElementChild!;
      const dispatchTouch = (type: string, clientY: number) => {
        const evt = new Event(type, { bubbles: true, cancelable: true });
        const list = type === "touchend" ? [] : [{ clientX: 100, clientY }];
        Object.defineProperty(evt, "touches", { value: list });
        Object.defineProperty(evt, "changedTouches", {
          value: [{ clientX: 100, clientY }]
        });
        inner.dispatchEvent(evt);
      };
      dispatchTouch("touchstart", 200);
      dispatchTouch("touchmove", 300);
      return getComputedStyle(dlg).transform;
    });
    expect(movedTransform).not.toBe("none");
    expect(movedTransform).not.toBe("matrix(1, 0, 0, 1, 0, 0)");

    // Drag back up above start and release: must NOT dismiss sheet
    await panel.evaluate((dlg) => {
      const inner = dlg.firstElementChild!;
      const dispatchTouch = (type: string, clientY: number) => {
        const evt = new Event(type, { bubbles: true, cancelable: true });
        const list = type === "touchend" ? [] : [{ clientX: 100, clientY }];
        Object.defineProperty(evt, "touches", { value: list });
        Object.defineProperty(evt, "changedTouches", {
          value: [{ clientX: 100, clientY }]
        });
        inner.dispatchEvent(evt);
      };
      dispatchTouch("touchmove", 180);
      dispatchTouch("touchend", 180);
    });
    await expect(panel).toBeVisible();

    // Swipe down > 80px and release: closes sheet
    await panel.evaluate((dlg) => {
      const inner = dlg.firstElementChild!;
      const dispatchTouch = (type: string, clientY: number) => {
        const evt = new Event(type, { bubbles: true, cancelable: true });
        const list = type === "touchend" ? [] : [{ clientX: 100, clientY }];
        Object.defineProperty(evt, "touches", { value: list });
        Object.defineProperty(evt, "changedTouches", {
          value: [{ clientX: 100, clientY }]
        });
        inner.dispatchEvent(evt);
      };
      dispatchTouch("touchstart", 200);
      dispatchTouch("touchmove", 320);
      dispatchTouch("touchend", 320);
    });
    await expect(panel).toBeHidden();
  });

  test("toast announces, has >= 44px dismiss target, stays interactive above open dialog, and auto-dismisses", async ({
    page
  }) => {
    await page.getByRole("button", { name: "Show toast" }).click();
    const toast = page.getByRole("status").filter({ hasText: "Added to bag" });
    await expect(toast).toBeVisible();

    const dismissBtn = toast.getByRole("button", { name: "Dismiss notification" });
    const box = await dismissBtn.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);

    await expect(toast).toBeHidden({ timeout: 6000 });

    // Toast triggered while a modal <dialog> is open remains visible & clickable above top layer
    await page.getByRole("button", { name: "Open dialog" }).click();
    const dlg = page.getByRole("dialog", { name: "Confirm size" });
    await expect(dlg).toBeVisible();
    await dlg.getByRole("button", { name: "Notify while open" }).click();
    const modalToast = page.getByRole("status").filter({ hasText: "Saved while modal open" });
    await expect(modalToast).toBeVisible();
    await modalToast.getByRole("button", { name: "Dismiss notification" }).click();
    await expect(modalToast).toBeHidden();
    await expect(dlg).toBeVisible();
  });

  test("glass button hover overrides .glass background via @layer components", async ({
    page,
    hasTouch
  }) => {
    test.skip(hasTouch, "Hover test applies to pointer (non-touch) devices");
    const glassBtn = page.getByRole("button", { name: "Quick view" });
    const beforeBg = await glassBtn.evaluate((el) => getComputedStyle(el).backgroundColor);
    await glassBtn.hover();
    await expect(glassBtn).toHaveCSS("background-color", "rgb(255, 253, 249)");
    expect(beforeBg).not.toBe("rgb(255, 253, 249)");
  });

  test("rating exposes review count outside role=img for screen readers", async ({ page }) => {
    const ratingImg = page.getByRole("img", { name: "Rated 4.8 out of 5" });
    await expect(ratingImg).toBeVisible();
    await expect(ratingImg).not.toContainText("(142)");
    await expect(page.getByText("(142)")).toBeVisible();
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
