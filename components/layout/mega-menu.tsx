"use client";

import type { MutableRefObject } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type CategoryNavItem = {
  id?: string;
  name: string;
  slug: string;
  parentId?: string | null;
  children?: Array<{ id?: string; name: string; slug: string }>;
};

export type MegaMenuKey = "Women" | "Men" | "Accessories";

export type MegaMenuCategoryLink = {
  label: string;
  href: string;
};

export type MegaMenuData = {
  title: string;
  categories: MegaMenuCategoryLink[];
  featured: {
    title: string;
    subtitle: string;
    href: string;
    image: string;
  };
};

const DEFAULT_MEGA_MENU_DATA: Record<MegaMenuKey, MegaMenuData> = {
  Women: {
    title: "Women's Collection",
    categories: [
      { label: "View All Women's", href: "/shop?category=women" },
      { label: "Sarees", href: "/shop?category=women-saree" },
      { label: "Ethnic Wear", href: "/shop?category=women-single-ethnic" },
      { label: "Shirts & Blouses", href: "/shop?category=women-shirts-blouses" },
      { label: "T-Shirts & Tank Tops", href: "/shop?category=women-tshirts-tanks" },
      { label: "Dresses", href: "/shop?category=women-dresses" },
      { label: "Co-ord Sets", href: "/shop?category=women-cord-set" },
      { label: "Jeans & Bottoms", href: "/shop?category=women-baggy-jeans" },
      { label: "Outerwear", href: "/shop?category=women-jacket" }
    ],
    featured: {
      title: "The Feminine Silhouette",
      subtitle: "Clean drape and breathable textiles tailored for ease.",
      href: "/shop?category=women",
      image: "/elaris-women.jpg"
    }
  },
  Men: {
    title: "Men's Collection",
    categories: [
      { label: "View All Men's", href: "/shop?category=men" },
      { label: "Panjabi", href: "/shop?category=men-panjabi" },
      { label: "Ethnic Wear", href: "/shop?category=men-waistcoat" },
      { label: "Shirts", href: "/shop?category=men-shirt" },
      { label: "Polo Shirts", href: "/shop?category=men-polo-shirt" },
      { label: "T-Shirts", href: "/shop?category=men-t-shirt" },
      { label: "Bottoms", href: "/shop?category=men-pants" },
      { label: "Outerwear", href: "/shop?category=men-winter-wear" },
      { label: "Blazers & Suits", href: "/shop?category=men-blazer-suit" }
    ],
    featured: {
      title: "Urban Architecture",
      subtitle: "Structured essentials crafted to endure beyond seasons.",
      href: "/shop?category=men",
      image: "/elaris-men.jpg"
    }
  },
  Accessories: {
    title: "Accessories Collection",
    categories: [
      { label: "View All Accessories", href: "/shop?category=accessories" },
      { label: "Bags & Wallets", href: "/shop?category=accessories-bags-wallets" },
      { label: "Belts & Leather", href: "/shop?category=accessories-belts-leather" },
      { label: "Men's Accessories", href: "/shop?category=accessories-men" },
      { label: "Scarves & Stoles", href: "/shop?category=accessories-scarves-stoles" }
    ],
    featured: {
      title: "Finishing Accents",
      subtitle: "Handcrafted leather goods, woven stoles, and daily pieces.",
      href: "/shop?category=accessories",
      image: "/elaris-accessories.jpg"
    }
  }
};

export function buildMegaMenuData(
  categories?: CategoryNavItem[]
): Record<MegaMenuKey, MegaMenuData> {
  if (!categories || categories.length === 0) {
    return DEFAULT_MEGA_MENU_DATA;
  }

  const childMap = new Map<string, CategoryNavItem[]>();
  for (const cat of categories) {
    if (cat.parentId) {
      const list = childMap.get(cat.parentId) ?? [];
      list.push(cat);
      childMap.set(cat.parentId, list);
    }
  }

  const resolveLinks = (
    parentSlug: string,
    fallback: MegaMenuCategoryLink[]
  ): MegaMenuCategoryLink[] => {
    const parent = categories.find((c) => !c.parentId && c.slug === parentSlug);
    if (!parent) return fallback;

    const combined = [
      ...(parent.children ?? []),
      ...(parent.id ? childMap.get(parent.id) ?? [] : [])
    ];

    const unique: Array<{ name: string; slug: string }> = [];
    for (const child of combined) {
      if (!unique.some((existing) => existing.slug === child.slug)) {
        unique.push(child);
      }
    }

    if (unique.length === 0) return fallback;

    return [
      fallback[0],
      ...unique.map((child) => ({
        label: child.name,
        href: `/shop?category=${child.slug}`
      }))
    ];
  };

  return {
    Women: {
      ...DEFAULT_MEGA_MENU_DATA.Women,
      categories: resolveLinks("women", DEFAULT_MEGA_MENU_DATA.Women.categories)
    },
    Men: {
      ...DEFAULT_MEGA_MENU_DATA.Men,
      categories: resolveLinks("men", DEFAULT_MEGA_MENU_DATA.Men.categories)
    },
    Accessories: {
      ...DEFAULT_MEGA_MENU_DATA.Accessories,
      categories: resolveLinks(
        "accessories",
        DEFAULT_MEGA_MENU_DATA.Accessories.categories
      )
    }
  };
}

const MEGA_ITEMS: Array<{ label: MegaMenuKey; slugPrefix: string }> = [
  { label: "Women", slugPrefix: "women" },
  { label: "Men", slugPrefix: "men" },
  { label: "Accessories", slugPrefix: "accessories" }
];

export function DesktopNav({
  activeMega,
  megaMenuId,
  onHoverMega,
  onOpenMegaFromKeyboard,
  onToggleMega,
  onLeaveMega,
  triggerRefs
}: {
  activeMega: MegaMenuKey | null;
  megaMenuId: string;
  onHoverMega: (key: MegaMenuKey) => void;
  onOpenMegaFromKeyboard: (key: MegaMenuKey) => void;
  onToggleMega: (key: MegaMenuKey) => void;
  onLeaveMega: () => void;
  triggerRefs: MutableRefObject<Partial<Record<MegaMenuKey, HTMLButtonElement | null>>>;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const cat = searchParams.get("category")?.toLowerCase() ?? "";
  const isNewIn = pathname === "/shop" && !cat && searchParams.get("sort") === "newest";
  const isSale = pathname === "/offers";

  return (
    <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
      <Link
        href="/shop?sort=newest"
        className={cn(
          "inline-flex min-h-[44px] items-center rounded-full px-3 text-xs font-semibold uppercase tracking-[0.12em] transition-colors",
          isNewIn ? "text-foreground underline underline-offset-8 decoration-2 decoration-accent" : "text-foreground/80 hover:text-foreground"
        )}
      >
        New In
      </Link>
      {MEGA_ITEMS.map(({ label, slugPrefix }) => {
        const isActive = pathname === "/shop" && (cat === slugPrefix || cat.startsWith(`${slugPrefix}-`));
        const isOpen = activeMega === label;
        return (
          <div key={label} onMouseEnter={() => onHoverMega(label)} onMouseLeave={onLeaveMega}>
            <button
              ref={(el) => {
                triggerRefs.current[label] = el;
              }}
              type="button"
              aria-expanded={isOpen}
              aria-controls={megaMenuId}
              onClick={() => onToggleMega(label)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  onOpenMegaFromKeyboard(label);
                }
              }}
              className={cn(
                "inline-flex min-h-[44px] items-center gap-1 rounded-full px-3 text-xs font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer",
                isActive || isOpen
                  ? "text-foreground underline underline-offset-8 decoration-2 decoration-accent"
                  : "text-foreground/80 hover:text-foreground"
              )}
            >
              <span>{label}</span>
              <ChevronDown size={14} aria-hidden="true" className={cn("transition-transform duration-[var(--dur-fast)]", isOpen && "rotate-180")} />
            </button>
          </div>
        );
      })}
      <Link
        href="/offers"
        className={cn(
          "inline-flex min-h-[44px] items-center rounded-full px-3 text-xs font-semibold uppercase tracking-[0.12em] transition-colors",
          isSale ? "text-accent underline underline-offset-8 decoration-2 decoration-accent" : "text-accent hover:opacity-80"
        )}
      >
        Sale
      </Link>
    </nav>
  );
}

export function MegaMenu({
  id,
  activeItem,
  menuData,
  firstLinkRef,
  onMouseEnter,
  onMouseLeave,
  onNavigate,
  onClose
}: {
  id: string;
  activeItem: MegaMenuKey | null;
  menuData: Record<MegaMenuKey, MegaMenuData>;
  firstLinkRef?: MutableRefObject<HTMLAnchorElement | null>;
  onMouseEnter: (item: MegaMenuKey) => void;
  onMouseLeave: () => void;
  onNavigate: () => void;
  onClose: (restoreTriggerFocus?: boolean) => void;
}) {
  if (!activeItem) {
    return null;
  }

  const section = menuData[activeItem];
  const useTwoColumns = section.categories.length > 5;

  return (
    <section
      id={id}
      aria-label={`${activeItem} collection menu`}
      onMouseEnter={() => onMouseEnter(activeItem)}
      onMouseLeave={onMouseLeave}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose(true);
        }
      }}
      className="glass-strong absolute top-full left-0 right-0 z-50 border-x-0 border-t-0"
    >
      <div className="container-shell py-8">
        <div className="grid grid-cols-12 items-start gap-8">
          <div className="col-span-7 space-y-4 border-r border-border/70 pr-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {section.title}
            </p>
            <ul
              className={
                useTwoColumns
                  ? "grid grid-cols-2 gap-x-4 gap-y-1"
                  : "space-y-1"
              }
            >
              {section.categories.map((cat, idx) => (
                <li
                  key={cat.href + cat.label}
                  className={
                    idx === 0 && useTwoColumns
                      ? "col-span-2 mb-1 border-b border-border/60 pb-2"
                      : undefined
                  }
                >
                  <Link
                    ref={idx === 0 ? firstLinkRef : undefined}
                    href={cat.href}
                    onClick={onNavigate}
                    className={
                      idx === 0
                        ? "group flex min-h-[44px] items-center justify-between rounded-md px-3 text-sm font-semibold text-accent transition-colors hover:bg-muted/70"
                        : "group flex min-h-[44px] items-center justify-between rounded-md px-3 text-sm font-medium text-foreground/85 transition-colors hover:bg-muted/70 hover:text-foreground"
                    }
                  >
                    <span className="transition-transform duration-[var(--dur-fast)] group-hover:translate-x-1">
                      {cat.label}
                    </span>
                    <ArrowRight
                      size={14}
                      aria-hidden="true"
                      className="opacity-0 transition-opacity duration-[var(--dur-fast)] group-hover:opacity-100"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-5">
            <Link
              href={section.featured.href}
              onClick={onNavigate}
              className="group block overflow-hidden rounded-xl border border-border bg-surface shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-muted">
                <Image
                  src={section.featured.image}
                  alt={section.featured.title}
                  fill
                  className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  sizes="(min-width: 1024px) 420px, 100vw"
                />
              </div>
              <div className="space-y-1 bg-surface p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                  Curated Editorial
                </p>
                <p className="text-base font-semibold text-foreground">
                  {section.featured.title}
                </p>
                <p className="text-sm text-muted-foreground">
                  {section.featured.subtitle}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
