import { describe, expect, it } from "vitest";
import { clampQty } from "@/lib/ui/qty";

describe("clampQty", () => {
  it.each([
    ["", 1],
    ["abc", 1],
    [-3, 1],
    [0, 1],
    [3, 3],
    ["4", 4],
    [999, 10],
    [2.7, 2],
    [NaN, 1],
    [Infinity, 10],
    [-Infinity, 1],
    ["  5  ", 5],
    [null, 1],
    [undefined, 1]
  ])("clampQty(%s) -> %s", (raw, out) => {
    expect(clampQty(raw, 1, 10)).toBe(out);
  });
});
