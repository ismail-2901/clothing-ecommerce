import { describe, expect, it } from "vitest";
import {
  BD_DIVISIONS,
  deriveCheckoutShippingFee,
  getAreasForDistrict,
  getDistrictsForDivision,
  normalizeBdPhone
} from "@/lib/checkout/bd-locations";

describe("normalizeBdPhone", () => {
  it("normalizes local 01[3-9] numbers to canonical +880 format", () => {
    expect(normalizeBdPhone("01712345678")).toBe("+8801712345678");
    expect(normalizeBdPhone("01312345678")).toBe("+8801312345678");
    expect(normalizeBdPhone("01412345678")).toBe("+8801412345678");
    expect(normalizeBdPhone("01512345678")).toBe("+8801512345678");
    expect(normalizeBdPhone("01612345678")).toBe("+8801612345678");
    expect(normalizeBdPhone("01812345678")).toBe("+8801812345678");
    expect(normalizeBdPhone("01912345678")).toBe("+8801912345678");
  });

  it("normalizes +880 and 880 prefixed numbers with optional spaces and dashes", () => {
    expect(normalizeBdPhone("+8801812345678")).toBe("+8801812345678");
    expect(normalizeBdPhone("880-19-1234-5678")).toBe("+8801912345678");
    expect(normalizeBdPhone("  +880 1712 345 678  ")).toBe("+8801712345678");
    expect(normalizeBdPhone("017 1234-5678")).toBe("+8801712345678");
    expect(normalizeBdPhone("8801612345678")).toBe("+8801612345678");
  });

  it("rejects invalid operator prefixes, wrong lengths, non-digits, and empty strings", () => {
    expect(normalizeBdPhone("01212345678")).toBeNull();
    expect(normalizeBdPhone("01012345678")).toBeNull();
    expect(normalizeBdPhone("01112345678")).toBeNull();
    expect(normalizeBdPhone("+8801212345678")).toBeNull();
    expect(normalizeBdPhone("0171234567")).toBeNull();
    expect(normalizeBdPhone("017123456789")).toBeNull();
    expect(normalizeBdPhone("01712abc678")).toBeNull();
    expect(normalizeBdPhone("+01712345678")).toBeNull();
    expect(normalizeBdPhone("++8801712345678")).toBeNull();
    expect(normalizeBdPhone("")).toBeNull();
    expect(normalizeBdPhone("   ")).toBeNull();
  });
});

describe("BD_DIVISIONS and location lookups", () => {
  it("lists all 8 Bangladesh divisions", () => {
    expect(BD_DIVISIONS).toHaveLength(8);
    expect(BD_DIVISIONS).toContain("Dhaka");
    expect(BD_DIVISIONS).toContain("Chattogram");
    expect(BD_DIVISIONS).toContain("Rajshahi");
    expect(BD_DIVISIONS).toContain("Khulna");
    expect(BD_DIVISIONS).toContain("Barishal");
    expect(BD_DIVISIONS).toContain("Sylhet");
    expect(BD_DIVISIONS).toContain("Rangpur");
    expect(BD_DIVISIONS).toContain("Mymensingh");
  });

  it("returns non-empty district lists for every division", () => {
    for (const division of BD_DIVISIONS) {
      const districts = getDistrictsForDivision(division);
      expect(districts.length).toBeGreaterThan(0);
      expect(districts).toContain(division);
    }
  });

  it("supports legacy Chittagong/Barisal spelling aliases and returns empty for unknown divisions", () => {
    expect(getDistrictsForDivision("Chittagong")).toEqual(
      getDistrictsForDivision("Chattogram")
    );
    expect(getDistrictsForDivision("Barisal")).toEqual(
      getDistrictsForDivision("Barishal")
    );
    expect(getDistrictsForDivision("Atlantis")).toEqual([]);
    expect(getDistrictsForDivision("")).toEqual([]);
  });

  it("provides popular areas for major districts and empty array for districts without presets", () => {
    const dhakaAreas = getAreasForDistrict("Dhaka");
    expect(dhakaAreas.length).toBeGreaterThan(5);
    expect(dhakaAreas).toContain("Banani");
    expect(dhakaAreas).toContain("Gulshan");
    expect(dhakaAreas).toContain("Dhanmondi");
    expect(getAreasForDistrict("UnknownDistrict")).toEqual([]);
  });

  it("derives Dhaka, outside-Dhaka, and complimentary threshold shipping fees", () => {
    expect(deriveCheckoutShippingFee(0, "Dhaka")).toBe(0);
    expect(deriveCheckoutShippingFee(200_000, "Dhaka")).toBe(8_000);
    expect(deriveCheckoutShippingFee(200_000, "Chattogram")).toBe(15_000);
    expect(deriveCheckoutShippingFee(300_000, "Chattogram")).toBe(0);
  });
});
