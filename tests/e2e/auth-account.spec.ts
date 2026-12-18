import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function expectNoCriticalAxe(page: Page, selector: string) {
  const { violations } = await new AxeBuilder({ page }).include(selector).analyze();
  expect(
    violations.filter((v) => v.impact === "serious" || v.impact === "critical")
  ).toEqual([]);
}

async function expectNoOverflow(page: Page) {
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(hasOverflow).toBe(false);
}

async function expectAccessibleInputs(page: Page) {
  const inputs = page.locator("main input:not([type='hidden'])");
  await expect(inputs.first()).toBeVisible({ timeout: 10_000 });
  const count = await inputs.count();
  expect(count).toBeGreaterThan(0);

  for (let i = 0; i < count; i++) {
    const input = inputs.nth(i);
    if (!(await input.isVisible())) continue;
    const fontSize = await input.evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize)
    );
    expect(fontSize).toBeGreaterThanOrEqual(16);
    const box = await input.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
}

async function fillHydrated(page: Page, selector: string, value: string) {
  const field = page.locator(selector).first();
  await expect(field).toBeVisible({ timeout: 10_000 });
  await expect(async () => {
    await field.fill(value);
    await expect(field).toHaveValue(value);
  }).toPass({ timeout: 5_000 });
}

test.describe("Auth Pages & Flows", () => {
  for (const route of [
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password?token=demo-token"
  ]) {
    test(`${route} renders editorial auth layout with zero overflow, >=16px inputs, and zero axe violations`, async ({
      page
    }) => {
      await page.goto(route);

      // Layout already wraps children in <main> — auth pages must not nest <main>
      await expect(page.locator("main")).toHaveCount(1);
      await expect(page.getByTestId("auth-card")).toBeVisible();

      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toBeVisible();
      const h1Size = await heading.evaluate((el) =>
        parseFloat(getComputedStyle(el).fontSize)
      );
      expect(h1Size).toBeGreaterThanOrEqual(28);

      await expectAccessibleInputs(page);
      await expectNoOverflow(page);
      await expectNoCriticalAxe(page, "main");
    });
  }

  test("login password toggle meets 44x44px touch target and invalid login shows accessible alert", async ({
    page
  }) => {
    await page.goto("/login");

    const passwordInput = page.locator("#login-password");
    const toggleBtn = page.getByRole("button", { name: /show password/i });

    await expect(toggleBtn).toBeVisible({ timeout: 10_000 });
    const toggleBox = await toggleBtn.boundingBox();
    expect(toggleBox).not.toBeNull();
    expect(toggleBox!.width).toBeGreaterThanOrEqual(44);
    expect(toggleBox!.height).toBeGreaterThanOrEqual(44);

    // Toggle password visibility
    await expect(passwordInput).toHaveAttribute("type", "password");
    await toggleBtn.click();
    await expect(passwordInput).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: /hide password/i }).click();
    await expect(passwordInput).toHaveAttribute("type", "password");

    // Submit invalid credentials -> accessible role="alert" error
    await fillHydrated(page, 'input[type="email"]', "invalid-user@elaris.test");
    await fillHydrated(page, "#login-password", "WrongPass123!");
    await page.locator("main button[type='submit']").first().click();

    const alert = page.locator("main [role='alert']").first();
    await expect(alert).toBeVisible({ timeout: 10_000 });
    await expect(alert).toContainText(/invalid email or password/i);
    await expect(page).toHaveURL(/\/login/);
  });

  test("register validates password, transitions cleanly to 6-digit OTP UI without overflow", async ({
    page
  }) => {
    await page.goto("/register");
    const submitBtn = page.locator("main button[type='submit']").first();

    // Verify React client hydration is active before filling controlled inputs
    const showBtn = page.getByRole("button", { name: /show password/i });
    await expect(showBtn).toBeVisible();
    await expect(async () => {
      await showBtn.click();
      await expect(page.locator("#register-password")).toHaveAttribute("type", "text", { timeout: 500 });
    }).toPass({ timeout: 5_000 });
    await page.getByRole("button", { name: /hide password/i }).click();

    await fillHydrated(page, "#register-name", "Nadia Rahman");
    await fillHydrated(page, "#register-email", "nadia@example.com");
    await fillHydrated(page, "#register-password", "short");
    await submitBtn.click();

    const registerAlert = page.locator("main [role='alert']").first();
    await expect(registerAlert).toBeVisible();
    await expect(registerAlert).toContainText(/at least 8 characters/i);

    // Exercise OTP step rendering & 44px digit inputs cleanly without DB writes
    await page.route("**/api/auth/sign-up/email", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ user: { id: "demo", email: "nadia@example.com" } })
      });
    });
    await page.route("**/api/auth/send-otp", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true })
      });
    });

    await fillHydrated(page, "#register-password", "StrongPass123!");
    await submitBtn.click();

    await expect(page.getByRole("group", { name: /6-digit verification code/i })).toBeVisible();
    const digit1 = page.getByRole("textbox", { name: "Digit 1" });
    const digit3 = page.getByRole("textbox", { name: "Digit 3" });
    const digit6 = page.getByRole("textbox", { name: "Digit 6" });
    const digitBox = await digit1.boundingBox();
    expect(digitBox).not.toBeNull();
    expect(digitBox!.width).toBeGreaterThanOrEqual(44);
    expect(digitBox!.height).toBeGreaterThanOrEqual(44);

    // Resend starts in 60s cooldown right after registration sent the OTP
    const resendBtn = page.getByRole("button", { name: /resend in \d+s/i });
    await expect(resendBtn).toBeVisible();
    await expect(resendBtn).toBeDisabled();

    // Pasting a 6-digit code into a non-first digit populates all 6 slots cleanly
    await digit3.focus();
    await digit3.evaluate((el) => {
      const evt = new Event("paste", { bubbles: true, cancelable: true });
      Object.defineProperty(evt, "clipboardData", {
        value: { getData: () => "123456" }
      });
      el.dispatchEvent(evt);
    });
    await expect(digit1).toHaveValue("1");
    await expect(digit6).toHaveValue("6");

    // Pressing Enter submits the OTP <form>; lockout/invalidation error clears stale digits
    await page.route("**/api/auth/verify-otp", async (route) => {
      await route.fulfill({
        status: 400,
        contentType: "application/json",
        body: JSON.stringify({
          error: "Too many failed attempts. Code has been invalidated. Please request a new one."
        })
      });
    });
    await digit6.press("Enter");
    await expect(page.locator("main [role='alert']").first()).toContainText(/invalidated/i);
    await expect(digit1).toHaveValue("");
    await expect(digit6).toHaveValue("");
    await expect(page.getByRole("button", { name: /verify email/i })).toHaveCSS("opacity", "1");

    await expectNoOverflow(page);
    await expectNoCriticalAxe(page, "main");

    await page.unroute("**/api/auth/verify-otp");
    await page.unroute("**/api/auth/sign-up/email");
    await page.unroute("**/api/auth/send-otp");
  });

  test("forgot and reset password flows validate, toast, and handle missing tokens", async ({
    page
  }) => {
    await page.route("**/api/auth/request-password-reset", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ status: true })
      });
    });

    await page.goto("/forgot-password");
    await fillHydrated(page, "#forgot-email", "nadia@example.com");
    await page.locator("main button[type='submit']").first().click();

    await expect(page.locator("main")).toContainText(/reset link sent/i);
    await expect(
      page.getByRole("status").filter({ hasText: /reset link sent/i })
    ).toBeVisible();
    await page.unroute("**/api/auth/request-password-reset");

    // Reset password without token shows helpful recovery card
    await page.goto("/reset-password");
    await expect(page.locator("main")).toContainText(
      /invalid or missing reset token/i
    );
    await expect(page.getByRole("link", { name: /request new link/i })).toBeVisible();
    await expectNoCriticalAxe(page, "main");

    // Reset password with token rejects mismatched passwords
    await page.goto("/reset-password?token=demo-token");
    await fillHydrated(page, "#reset-password", "NewSecret123!");
    await fillHydrated(page, "#reset-password-confirm", "Different123!");
    await page.locator("main button[type='submit']").first().click();
    await expect(page.locator("main [role='alert']").first()).toContainText(
      /passwords do not match/i
    );
  });
});

test.describe("Account Area Access Control", () => {
  const protectedRoutes = [
    "/account",
    "/account/orders",
    "/account/wishlist",
    "/account/profile",
    "/account/security"
  ];

  for (const route of protectedRoutes) {
    test(`unauthenticated ${route} redirects to /login?callbackUrl=${route}`, async ({
      page
    }) => {
      await page.goto(route);
      await page.waitForURL((url) => url.pathname === "/login", {
        timeout: 10_000
      });
      const currentUrl = new URL(page.url());
      expect(currentUrl.pathname).toBe("/login");
      expect(currentUrl.searchParams.get("callbackUrl")).toBe(route);
    });
  }
});
