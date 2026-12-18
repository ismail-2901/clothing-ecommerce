import {
  Bell,
  Boxes,
  ChartNoAxesCombined,
  ClipboardList,
  Gauge,
  ImagePlay,
  LayoutGrid,
  Megaphone,
  PackageSearch,
  ScrollText,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Star,
  UserCheck,
  Users,
  type LucideIcon
} from "lucide-react";

export type AdminNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  keywords: string[];
};

export type AdminNavGroup = {
  label: string;
  items: readonly AdminNavItem[];
};

export type AdminCommandItem = AdminNavItem & {
  group: string;
};

export const ADMIN_COMMAND_EVENT = "elaris-open-admin-command";

export function openAdminCommandPalette(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ADMIN_COMMAND_EVENT));
  }
}

export const ADMIN_NAV_GROUPS: readonly AdminNavGroup[] = [
  {
    label: "OVERVIEW",
    items: [
      {
        label: "Dashboard",
        href: "/admin",
        icon: Gauge,
        keywords: ["overview", "home", "kpi", "revenue", "summary"]
      }
    ]
  },
  {
    label: "COMMERCE",
    items: [
      {
        label: "Orders",
        href: "/admin/orders",
        icon: ClipboardList,
        keywords: ["fulfillment", "dispatch", "ship", "invoice", "tracking"]
      },
      {
        label: "Products",
        href: "/admin/products",
        icon: PackageSearch,
        keywords: ["catalog", "garments", "sku", "edit", "create", "new"]
      },
      {
        label: "Inventory",
        href: "/admin/inventory",
        icon: Boxes,
        keywords: ["stock", "variants", "replenish", "low stock", "quantity"]
      },
      {
        label: "Categories",
        href: "/admin/categories",
        icon: LayoutGrid,
        keywords: ["collections", "taxonomy", "menu", "hierarchy"]
      },
      {
        label: "Offers",
        href: "/admin/offers",
        icon: Megaphone,
        keywords: ["coupons", "coupon", "promo", "discount", "sale", "codes"]
      },
      {
        label: "Hero Slides",
        href: "/admin/hero-slides",
        icon: ImagePlay,
        keywords: ["banners", "carousel", "homepage", "campaign"]
      }
    ]
  },
  {
    label: "CUSTOMERS",
    items: [
      {
        label: "Customers",
        href: "/admin/customers",
        icon: Users,
        keywords: ["buyers", "accounts", "email", "crm", "profiles"]
      },
      {
        label: "Abandoned Carts",
        href: "/admin/abandoned-checkouts",
        icon: ShoppingCart,
        keywords: ["checkouts", "recovery", "lost", "reminder"]
      },
      {
        label: "Reviews",
        href: "/admin/reviews",
        icon: Star,
        keywords: ["ratings", "moderation", "feedback", "testimonials"]
      }
    ]
  },
  {
    label: "INTELLIGENCE",
    items: [
      {
        label: "Risk Center",
        href: "/admin/risk",
        icon: ShieldAlert,
        keywords: ["fraud", "risk", "flag", "review", "security"]
      },
      {
        label: "Analytics",
        href: "/admin/analytics",
        icon: ChartNoAxesCombined,
        keywords: ["sales", "reports", "metrics", "charts", "conversion"]
      }
    ]
  },
  {
    label: "SYSTEM",
    items: [
      {
        label: "Settings",
        href: "/admin/settings",
        icon: Settings,
        keywords: ["shipping", "payments", "store", "security", "password"]
      },
      {
        label: "Notifications",
        href: "/admin/notifications",
        icon: Bell,
        keywords: ["alerts", "inbox", "events"]
      },
      {
        label: "Audit Logs",
        href: "/admin/audit-logs",
        icon: ScrollText,
        keywords: ["history", "trail", "compliance", "export"]
      },
      {
        label: "Admins",
        href: "/admin/admins",
        icon: UserCheck,
        keywords: ["staff", "roles", "team", "invite", "rbac"]
      }
    ]
  }
] as const;

export function resolveAdminSearchTarget(raw: string): string | null {
  const term = raw.trim();
  if (!term) return null;

  const lower = term.toLowerCase();
  if (lower.startsWith("ord") || /^#?\d+$/.test(term)) {
    return `/admin/orders?q=${encodeURIComponent(term)}`;
  }
  if (lower.startsWith("cust") || term.includes("@")) {
    return `/admin/customers?q=${encodeURIComponent(term)}`;
  }
  return `/admin/products?q=${encodeURIComponent(term)}`;
}

export function filterAdminCommands(query: string): AdminCommandItem[] {
  const all: AdminCommandItem[] = ADMIN_NAV_GROUPS.flatMap((group) =>
    group.items.map((item) => ({ ...item, group: group.label }))
  );
  const needle = query.trim().toLowerCase();
  if (!needle) return all;

  return all.filter(
    (item) =>
      item.label.toLowerCase().includes(needle) ||
      item.group.toLowerCase().includes(needle) ||
      item.href.toLowerCase().includes(needle) ||
      item.keywords.some((kw) => kw.includes(needle))
  );
}
