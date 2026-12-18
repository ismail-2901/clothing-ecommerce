"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type CategoryFilterOption = {
  id: string;
  name: string;
  parentId?: string | null;
  children?: Array<{ id: string; name: string }>;
};

export function AdminCategoryFilter({
  categories
}: {
  categories: CategoryFilterOption[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentCategory = searchParams.get("category") || "";
  const topLevel = categories.filter((c) => !c.parentId);

  function handleChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set("category", value);
    } else {
      params.delete("category");
    }
    params.delete("page");
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  return (
    <select
      id="admin-category-filter"
      value={currentCategory}
      onChange={(e) => handleChange(e.target.value)}
      disabled={isPending}
      aria-label="Filter by category"
      className="h-12 w-full rounded-md border border-border-strong bg-surface px-3.5 text-base text-foreground transition-colors hover:border-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:opacity-60 sm:w-auto sm:min-w-[180px] cursor-pointer"
    >
      <option value="">All Categories</option>
      {topLevel.map((cat) => (
        <optgroup key={cat.id} label={cat.name}>
          <option value={cat.id}>{cat.name} (All)</option>
          {cat.children?.map((sub) => (
            <option key={sub.id} value={sub.id}>
              — {sub.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
