import { redirect } from "next/navigation";
import {
  Bell,
  Headphones,
  Heart,
  MapPin,
  MessageSquare,
  Package,
  Shield,
  SunMoon,
  UserRound
} from "lucide-react";
import { AccountSignOutRow } from "@/components/account/account-sign-out-row";
import { Badge } from "@/components/ui/badge";
import { InsetList, InsetListItem } from "@/components/ui/inset-list";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { prisma } from "@/db/prisma";
import { getServerUser } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || "E").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default async function AccountPage() {
  const user = await getServerUser();
  if (!user) {
    redirect("/login?callbackUrl=/account");
  }

  const [orderCount, wishlist, addressCount, unreadNotifications, ticketCount] =
    await Promise.all([
      prisma.order.count({ where: { userId: user.id } }),
      prisma.wishlist.findUnique({
        where: { userId: user.id },
        select: { _count: { select: { items: true } } }
      }),
      prisma.address.count({ where: { userId: user.id, deletedAt: null } }),
      prisma.notification.count({ where: { userId: user.id, readAt: null } }),
      prisma.supportTicket.count({ where: { userId: user.id } })
    ]);

  const wishlistCount = wishlist?._count.items ?? 0;
  const memberSince = user.createdAt.toLocaleDateString("en-BD", {
    month: "short",
    year: "numeric"
  });

  return (
    <div className="container-shell max-w-2xl space-y-6 py-8 sm:py-12">
      {/* Profile Hero Card */}
      <section
        aria-labelledby="account-profile-heading"
        className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div
              aria-hidden="true"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-border bg-muted font-sans text-lg font-semibold text-foreground"
            >
              {getInitials(user.name, user.email)}
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Account
              </p>
              <h1
                id="account-profile-heading"
                className="truncate font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.25rem]"
              >
                {user.name || "Elaris Member"}
              </h1>
              <p className="truncate text-sm text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
            <Badge variant={user.emailVerified ? "success" : "warning"}>
              {user.emailVerified ? "Verified" : "Unverified"}
            </Badge>
            <span className="tabular text-xs text-muted-foreground">
              Member since {memberSince}
            </span>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
          <div>
            <dt className="text-xs text-muted-foreground">Orders</dt>
            <dd className="tabular mt-0.5 text-lg font-semibold text-foreground">
              {orderCount}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Wishlist</dt>
            <dd className="tabular mt-0.5 text-lg font-semibold text-foreground">
              {wishlistCount}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Addresses</dt>
            <dd className="tabular mt-0.5 text-lg font-semibold text-foreground">
              {addressCount}
            </dd>
          </div>
        </dl>
      </section>

      <h2 className="sr-only">Account settings</h2>

      {/* Telegram-style Grouped Inset Lists */}
      <InsetList title="Shopping">
        <InsetListItem
          href="/account/orders"
          icon={Package}
          label="Orders"
          value={orderCount > 0 ? String(orderCount) : "Track"}
        />
        <InsetListItem
          href="/account/wishlist"
          icon={Heart}
          label="Wishlist"
          value={wishlistCount > 0 ? String(wishlistCount) : "Saved"}
        />
        <InsetListItem
          href="/account/addresses"
          icon={MapPin}
          label="Addresses"
          value={addressCount > 0 ? String(addressCount) : "Manage"}
        />
      </InsetList>

      <InsetList title="Account">
        <InsetListItem
          href="/account/profile"
          icon={UserRound}
          label="Profile"
          value={user.phone || "Details"}
        />
        <InsetListItem
          href="/account/notifications"
          icon={Bell}
          label="Notifications"
          value={unreadNotifications > 0 ? `${unreadNotifications} new` : "Inbox"}
        />
        <InsetListItem
          href="/account/security"
          icon={Shield}
          label="Security"
          value="Password & sessions"
        />
      </InsetList>

      <InsetList title="Preferences">
        <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <span className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-muted text-foreground"
            >
              <SunMoon size={16} />
            </span>
            <span className="text-sm font-medium text-foreground">Theme</span>
          </span>
          <ThemeToggle />
        </div>
      </InsetList>

      <InsetList title="Support & Session">
        <InsetListItem
          href="/account/support"
          icon={Headphones}
          label="Support"
          value={ticketCount > 0 ? String(ticketCount) : "Tickets"}
        />
        <InsetListItem
          href="/contact"
          icon={MessageSquare}
          label="Contact Atelier"
          value="Help"
        />
        <AccountSignOutRow />
      </InsetList>
    </div>
  );
}
