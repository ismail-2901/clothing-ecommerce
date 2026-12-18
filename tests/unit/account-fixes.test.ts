import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ProfileSectionView } from "@/components/account/account-section-views";

const mockFindMany = vi.fn().mockResolvedValue([]);

vi.mock("@/lib/auth/server", () => ({
  getServerSession: vi.fn().mockResolvedValue({ userId: "user-test-1" })
}));

vi.mock("@/db/prisma", () => ({
  prisma: {
    session: {
      findMany: (...args: unknown[]) => mockFindMany(...args)
    }
  }
}));

describe("Task 8 Review Fixes — Account & Auth Invariants", () => {
  it("Finding 1: sign-out handler inspects Better Auth { error } response before confirming logout", async () => {
    const mod = (await import("@/components/account/account-sign-out-row")) as {
      performSignOut?: (opts: {
        signOutFn: () => Promise<{ error?: { message?: string } | null } | undefined>;
        onSuccess: () => void;
        onError: (message?: string) => void;
      }) => Promise<boolean>;
    };

    expect(typeof mod.performSignOut).toBe("function");

    const onSuccess = vi.fn();
    const onError = vi.fn();
    const okOnHttpError = await mod.performSignOut!({
      signOutFn: async () => ({ error: { message: "Session revocation failed" } }),
      onSuccess,
      onError
    });
    expect(okOnHttpError).toBe(false);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith("Session revocation failed");

    onSuccess.mockReset();
    onError.mockReset();
    const okOnThrow = await mod.performSignOut!({
      signOutFn: async () => {
        throw new Error("Network down");
      },
      onSuccess,
      onError
    });
    expect(okOnThrow).toBe(false);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);

    onSuccess.mockReset();
    onError.mockReset();
    const okOnClean = await mod.performSignOut!({
      signOutFn: async () => ({ error: null }),
      onSuccess,
      onError
    });
    expect(okOnClean).toBe(true);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
  });

  it("Finding 2: account initials avatar uses Onest (font-sans), never font-display below 28px", () => {
    const src = readFileSync(
      resolve(process.cwd(), "app/(account)/account/page.tsx"),
      "utf8"
    );
    const avatarBlock = src.match(/getInitials\(user\.name,\s*user\.email\)/);
    expect(avatarBlock).not.toBeNull();
    const windowStart = Math.max(0, (avatarBlock?.index ?? 0) - 260);
    const avatarSnippet = src.slice(windowStart, (avatarBlock?.index ?? 0) + 60);
    expect(avatarSnippet).not.toContain("font-display");
    expect(avatarSnippet).toContain("font-sans");
    expect(avatarSnippet).toContain("text-lg");
    expect(avatarSnippet).toContain("font-semibold");
  });

  it("Finding 3: OTP cooldown, paste on any input, and invalidation clearing helpers behave accurately", async () => {
    const mod = (await import("@/components/account/otp-form")) as {
      INITIAL_OTP_COOLDOWN_SECONDS?: number;
      shouldStartResendCooldown?: (status: number, ok: boolean) => boolean;
      shouldClearOtpDigits?: (status: number, message?: string) => boolean;
      applyOtpPaste?: (current: string[], index: number, rawText: string) => { digits: string[]; focusIndex: number } | null;
    };

    expect(mod.INITIAL_OTP_COOLDOWN_SECONDS).toBe(60);
    expect(mod.shouldStartResendCooldown?.(200, true)).toBe(true);
    expect(mod.shouldStartResendCooldown?.(429, false)).toBe(true);
    expect(mod.shouldStartResendCooldown?.(500, false)).toBe(false);
    expect(mod.shouldStartResendCooldown?.(400, false)).toBe(false);

    expect(mod.shouldClearOtpDigits?.(400, "Too many failed attempts. Code has been invalidated.")).toBe(true);
    expect(mod.shouldClearOtpDigits?.(429, "Too many verification attempts")).toBe(true);
    expect(mod.shouldClearOtpDigits?.(400, "Code has expired. Request a new one.")).toBe(true);
    expect(mod.shouldClearOtpDigits?.(400, "Incorrect code. 3 attempts remaining.")).toBe(false);

    const pastedFromMiddle = mod.applyOtpPaste?.(["", "", "", "", "", ""], 3, "98-76-54");
    expect(pastedFromMiddle).toEqual({
      digits: ["9", "8", "7", "6", "5", "4"],
      focusIndex: 5
    });
  });

  it("Finding 4: profile view separates Email and Verification rows with wrap-safe long email layout", () => {
    const longEmail = "very.long.customer.email.address.for.atelier@dhaka-luxury-storefront.example.com";
    const html = renderToStaticMarkup(
      ProfileSectionView({
        user: {
          name: "Farhana Rahman Chowdhury-Siddiqui",
          email: longEmail,
          phone: "+8801712345678",
          emailVerified: true,
          createdAt: new Date("2026-01-15T00:00:00Z")
        }
      })
    );

    expect(html).not.toContain(`${longEmail} · Verified`);
    expect(html).toContain(longEmail);
    expect(html).toContain("Verification");
    expect(html).toContain("Verified");
    expect(html).toContain("break-all");
  });

  it("Finding 5: wishlist remove awaits DELETE /api/wishlist before mutating client state or refreshing", async () => {
    const mod = (await import("@/components/wishlist/wishlist-remove-button")) as {
      removeWishlistProduct?: (opts: {
        productId: string;
        fetcher: (url: string, init: RequestInit) => Promise<{ ok: boolean }>;
        onLocalRemove: (id: string) => void;
        onSuccess: () => void;
        onError: () => void;
      }) => Promise<boolean>;
    };

    expect(typeof mod.removeWishlistProduct).toBe("function");

    const order: string[] = [];
    const okResult = await mod.removeWishlistProduct!({
      productId: "prod-42",
      fetcher: async () => {
        order.push("fetch");
        return { ok: true };
      },
      onLocalRemove: () => order.push("localRemove"),
      onSuccess: () => order.push("success+refresh"),
      onError: () => order.push("error")
    });
    expect(okResult).toBe(true);
    expect(order).toEqual(["fetch", "localRemove", "success+refresh"]);

    const failOrder: string[] = [];
    const failResult = await mod.removeWishlistProduct!({
      productId: "prod-42",
      fetcher: async () => {
        failOrder.push("fetch");
        return { ok: false };
      },
      onLocalRemove: () => failOrder.push("localRemove"),
      onSuccess: () => failOrder.push("success+refresh"),
      onError: () => failOrder.push("error")
    });
    expect(failResult).toBe(false);
    expect(failOrder).toEqual(["fetch", "error"]);
  });

  it("Finding 6: security section explicitly selects safe session columns and omits Session.token", async () => {
    mockFindMany.mockClear();
    const { default: AccountSectionPage } = await import(
      "@/app/(account)/account/[section]/page"
    );

    await AccountSectionPage({ params: Promise.resolve({ section: "security" }) });

    expect(mockFindMany).toHaveBeenCalledTimes(1);
    const queryArg = mockFindMany.mock.calls[0]?.[0] as {
      select?: Record<string, boolean>;
    };
    expect(queryArg.select).toEqual({
      id: true,
      userAgent: true,
      ipAddress: true,
      createdAt: true
    });
    expect(queryArg.select?.token).toBeUndefined();
  });
});
