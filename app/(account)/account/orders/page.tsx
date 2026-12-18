import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AccountOrdersList } from "@/components/account/account-orders-list";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Price } from "@/components/ui/price";
import { prisma } from "@/db/prisma";
import { getServerUser } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export default async function AccountOrdersPage() {
  const user = await getServerUser();
  if (!user) {
    redirect("/login?callbackUrl=/account/orders");
  }

  const [orders, totalSpentAgg] = await Promise.all([
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          select: {
            id: true,
            quantity: true,
            productSnapshot: true
          }
        },
        history: {
          select: { newStatus: true, note: true, createdAt: true },
          orderBy: { createdAt: "asc" }
        }
      }
    }),
    prisma.order.aggregate({
      where: { userId: user.id, status: { not: "CANCELLED" } },
      _sum: { grandTotal: true }
    })
  ]);

  const totalSpent = totalSpentAgg._sum.grandTotal ?? 0;
  const memberSince = user.createdAt.toLocaleDateString("en-BD", {
    month: "short",
    year: "numeric"
  });

  return (
    <div className="container-shell max-w-4xl space-y-8 py-8 sm:py-12">
      <div className="space-y-4 border-b border-border pb-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Account", href: "/account" },
            { label: "Orders" }
          ]}
          className="text-xs"
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.5rem]">
              My Orders
            </h1>
            <p className="text-sm text-muted-foreground">
              Track fulfillment milestones, courier updates, and itemized receipts.
            </p>
          </div>
          <Link
            href="/account"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to account</span>
          </Link>
        </div>

        <dl className="grid grid-cols-3 gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4 shadow-sm sm:p-5">
          <div>
            <dt className="text-xs text-muted-foreground">Total orders</dt>
            <dd className="tabular mt-1 text-base font-semibold text-foreground sm:text-lg">
              {orders.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Total spent</dt>
            <dd className="mt-1">
              <Price amountMinor={totalSpent} size="md" />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Member since</dt>
            <dd className="tabular mt-1 text-base font-semibold text-foreground sm:text-lg">
              {memberSince}
            </dd>
          </div>
        </dl>
      </div>

      <h2 className="sr-only">Order history</h2>
      <AccountOrdersList orders={orders} />
    </div>
  );
}
