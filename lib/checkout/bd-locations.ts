import { storePolicies } from "@/config/store";

export const BD_DIVISIONS = [
  "Dhaka",
  "Chattogram",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Sylhet",
  "Rangpur",
  "Mymensingh"
] as const;

export type BdDivision = (typeof BD_DIVISIONS)[number];

const DIVISION_ALIASES: Record<string, BdDivision> = {
  dhaka: "Dhaka",
  chattogram: "Chattogram",
  chittagong: "Chattogram",
  rajshahi: "Rajshahi",
  khulna: "Khulna",
  barishal: "Barishal",
  barisal: "Barishal",
  sylhet: "Sylhet",
  rangpur: "Rangpur",
  mymensingh: "Mymensingh"
};

export const BD_DISTRICTS_BY_DIVISION: Record<BdDivision, readonly string[]> = {
  Dhaka: [
    "Dhaka",
    "Gazipur",
    "Narayanganj",
    "Tangail",
    "Narsingdi",
    "Munshiganj",
    "Manikganj",
    "Faridpur",
    "Gopalganj",
    "Madaripur",
    "Rajbari",
    "Shariatpur",
    "Kishoreganj"
  ],
  Chattogram: [
    "Chattogram",
    "Cox's Bazar",
    "Cumilla",
    "Brahmanbaria",
    "Chandpur",
    "Feni",
    "Lakshmipur",
    "Noakhali",
    "Khagrachari",
    "Rangamati",
    "Bandarban"
  ],
  Rajshahi: [
    "Rajshahi",
    "Bogura",
    "Pabna",
    "Sirajganj",
    "Natore",
    "Naogaon",
    "Chapainawabganj",
    "Joypurhat"
  ],
  Khulna: [
    "Khulna",
    "Jashore",
    "Satkhira",
    "Bagerhat",
    "Kushtia",
    "Jhenaidah",
    "Magura",
    "Narail",
    "Chuadanga",
    "Meherpur"
  ],
  Barishal: [
    "Barishal",
    "Patuakhali",
    "Bhola",
    "Pirojpur",
    "Barguna",
    "Jhalokati"
  ],
  Sylhet: ["Sylhet", "Moulvibazar", "Habiganj", "Sunamganj"],
  Rangpur: [
    "Rangpur",
    "Dinajpur",
    "Kurigram",
    "Gaibandha",
    "Lalmonirhat",
    "Nilphamari",
    "Panchagarh",
    "Thakurgaon"
  ],
  Mymensingh: ["Mymensingh", "Jamalpur", "Netrokona", "Sherpur"]
};

export const BD_AREAS_BY_DISTRICT: Record<string, readonly string[]> = {
  Dhaka: [
    "Banani",
    "Baridhara",
    "Bashundhara R/A",
    "Badda",
    "Dhanmondi",
    "Farmgate",
    "Gulshan",
    "Keraniganj",
    "Khilgaon",
    "Mirpur",
    "Mohammadpur",
    "Motijheel",
    "Old Dhaka",
    "Ramna",
    "Rampura",
    "Savar",
    "Shahbagh",
    "Shyamoli",
    "Tejgaon",
    "Uttara",
    "Wari"
  ],
  Gazipur: ["Tongi", "Joydebpur", "Sreepur", "Kaliakoir", "Kapasia"],
  Narayanganj: ["Chashara", "Fatullah", "Siddhirganj", "Rupganj", "Bandar"],
  Chattogram: [
    "Agrabad",
    "GEC Circle",
    "Halishahar",
    "Khulshi",
    "Kotwali",
    "Nasirabad",
    "Panchlaish",
    "Patenga"
  ],
  "Cox's Bazar": ["Kolatoli", "Sugandha", "Laboni", "Bazarghata", "Link Road"],
  Cumilla: ["Kandirpar", "Tomsom Bridge", "Ranir Bazar", "Racecourse"],
  Sylhet: [
    "Amberkhana",
    "Shahjalal Uposhohor",
    "Shibganj",
    "Tilagarh",
    "Zindabazar"
  ],
  Khulna: ["Boyra", "Daulatpur", "Khalishpur", "Shibbari", "Sonadanga"],
  Rajshahi: ["Boalia", "Kazla", "Motihar", "Shaheb Bazar", "Uposhohor"],
  Barishal: ["Alekanda", "Nathullabad", "Rupatoli", "Sadar Road"],
  Rangpur: ["Dhap", "Jahaj Company More", "Lalbagh", "Modern More"],
  Mymensingh: ["Charpara", "Ganginar Par", "Maskanda", "Town Hall"]
};

export function resolveDivision(division: string): BdDivision | null {
  const key = division.trim().toLowerCase();
  return DIVISION_ALIASES[key] ?? null;
}

export function getDistrictsForDivision(division: string): string[] {
  const resolved = resolveDivision(division);
  if (!resolved) return [];
  return [...BD_DISTRICTS_BY_DIVISION[resolved]];
}

export function getAreasForDistrict(district: string): string[] {
  const normalized = district.trim().toLowerCase();
  if (!normalized) return [];

  for (const [key, areas] of Object.entries(BD_AREAS_BY_DISTRICT)) {
    if (key.toLowerCase() === normalized) {
      return [...areas];
    }
  }
  return [];
}

/**
 * Validates and normalizes Bangladesh mobile numbers.
 * Accepts 01[3-9]XXXXXXXX, +8801[3-9]XXXXXXXX, or 8801[3-9]XXXXXXXX
 * with optional spaces or dashes, returning canonical +8801XXXXXXXXX or null.
 */
export function normalizeBdPhone(raw: string): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (!/^\+?\d[\d\s-]*$/.test(trimmed)) return null;

  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/[\s+-]/g, "");

  if (hasPlus) {
    return /^8801[3-9]\d{8}$/.test(digits) ? `+${digits}` : null;
  }

  if (/^01[3-9]\d{8}$/.test(digits)) {
    return `+88${digits}`;
  }

  if (/^8801[3-9]\d{8}$/.test(digits)) {
    return `+${digits}`;
  }

  return null;
}

export function isInsideDhaka(districtOrCity: string): boolean {
  return /\bdhaka\b/i.test(districtOrCity);
}

/**
 * Mirrors server-side shipping derivation in app/api/orders/route.ts.
 */
export function deriveCheckoutShippingFee(
  subtotalMinor: number,
  districtOrCity: string
): number {
  if (subtotalMinor <= 0) return 0;
  if (subtotalMinor >= storePolicies.shipping.freeThreshold * 100) return 0;
  const feeBdt = isInsideDhaka(districtOrCity)
    ? storePolicies.shipping.insideDhakaFee
    : storePolicies.shipping.outsideDhakaFee;
  return feeBdt * 100;
}
