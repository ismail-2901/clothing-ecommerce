import { describe, expect, it } from "vitest";
import {
  ADMIN_NAV_GROUPS,
  filterAdminCommands,
  resolveAdminSearchTarget
} from "@/lib/admin/nav";

describe("resolveAdminSearchTarget", () => {
  it("routes order numbers and numeric lookups to /admin/orders", () => {
    expect(resolveAdminSearchTarget("ORD-2026-1001")).toBe(
      "/admin/orders?q=ORD-2026-1001"
    );
    expect(resolveAdminSearchTarget("ord 55")).toBe("/admin/orders?q=ord%2055");
    expect(resolveAdminSearchTarget("#1042")).toBe("/admin/orders?q=%231042");
    expect(resolveAdminSearchTarget("1042")).toBe("/admin/orders?q=1042");
  });

  it("routes email and cust-prefixed queries to /admin/customers", () => {
    expect(resolveAdminSearchTarget("aisha@example.com")).toBe(
      "/admin/customers?q=aisha%40example.com"
    );
    expect(resolveAdminSearchTarget("cust-123")).toBe(
      "/admin/customers?q=cust-123"
    );
  });

  it("routes catalog terms to /admin/products and trims whitespace", () => {
    expect(resolveAdminSearchTarget("  pashmina shawl  ")).toBe(
      "/admin/products?q=pashmina%20shawl"
    );
    expect(resolveAdminSearchTarget("   ")).toBeNull();
  });
});

describe("filterAdminCommands", () => {
  it("returns all route commands for empty or whitespace queries", () => {
    const total = ADMIN_NAV_GROUPS.reduce((sum, g) => sum + g.items.length, 0);
    expect(filterAdminCommands("")).toHaveLength(total);
    expect(filterAdminCommands("   ")).toHaveLength(total);
  });

  it("matches by label, group, or keyword case-insensitively", () => {
    const couponHits = filterAdminCommands("coupon");
    expect(couponHits.some((item) => item.href === "/admin/offers")).toBe(true);

    const riskHits = filterAdminCommands("RISK");
    expect(riskHits.some((item) => item.href === "/admin/risk")).toBe(true);

    expect(filterAdminCommands("zzzz-no-match-999")).toEqual([]);
  });
});
