export function clampQty(raw: unknown, min: number, max: number): number {
  const safeMin = Math.floor(Number.isFinite(min) ? min : 1);
  const safeMax = Math.max(
    safeMin,
    Math.floor(Number.isFinite(max) ? max : safeMin)
  );

  if (raw === null || raw === undefined) return safeMin;
  if (typeof raw === "string" && raw.trim() === "") return safeMin;

  const num = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (Number.isNaN(num)) return safeMin;
  if (num === Infinity) return safeMax;
  if (num === -Infinity) return safeMin;

  return Math.max(safeMin, Math.min(safeMax, Math.floor(num)));
}
