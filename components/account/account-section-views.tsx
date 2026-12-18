import Link from "next/link";
import {
  Bell,
  Headphones,
  KeyRound,
  MapPin,
  Shield,
  UserRound
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { InsetList, InsetListItem } from "@/components/ui/inset-list";

export function ProfileSectionView({
  user
}: {
  user: {
    name: string | null;
    email: string;
    phone: string | null;
    emailVerified: boolean;
    createdAt: Date;
  } | null;
}) {
  const memberSince = user?.createdAt.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  return (
    <>
      <h2 className="sr-only">Profile details</h2>
      <InsetList title="Personal Information">
        <div className="flex min-h-[52px] items-start justify-between gap-4 px-4 py-3">
          <span className="flex shrink-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-muted text-foreground"
            >
              <UserRound size={16} />
            </span>
            <span className="text-sm font-medium text-foreground">
              Full name
            </span>
          </span>
          <span className="min-w-0 flex-1 break-words pt-1 text-right text-sm text-muted-foreground">
            {user?.name ?? "—"}
          </span>
        </div>

        <div className="flex min-h-[52px] items-start justify-between gap-4 px-4 py-3">
          <span className="shrink-0 text-sm font-medium text-foreground">
            Email
          </span>
          <span className="min-w-0 flex-1 break-all text-right text-sm text-muted-foreground">
            {user?.email ?? "—"}
          </span>
        </div>

        <div className="flex min-h-[52px] items-center justify-between gap-4 px-4 py-3">
          <span className="shrink-0 text-sm font-medium text-foreground">
            Verification
          </span>
          <Badge variant={user?.emailVerified ? "success" : "warning"}>
            {user?.emailVerified ? "Verified" : "Unverified"}
          </Badge>
        </div>

        <InsetListItem label="Phone" value={user?.phone ?? "Not added"} />
        <InsetListItem label="Member since" value={memberSince ?? "—"} />
      </InsetList>

      <InsetList title="Manage">
        <InsetListItem
          href="/account/security"
          icon={Shield}
          label="Security & password"
          value="Manage"
        />
        <InsetListItem
          href="/contact"
          icon={Headphones}
          label="Request detail update"
          value="Support"
        />
      </InsetList>
    </>
  );
}

export function AddressesSectionView({
  addresses
}: {
  addresses: Array<{
    id: string;
    name: string;
    line1: string;
    line2: string | null;
    city: string;
    area: string | null;
    postalCode: string | null;
    phone: string;
    isDefault: boolean;
  }>;
}) {
  if (addresses.length === 0) {
    return (
      <>
        <h2 className="sr-only">Saved addresses</h2>
        <EmptyState
          icon={MapPin}
          title="No saved addresses yet"
          description="Your shipping address will be saved automatically after your first checkout."
          action={
            <Button asChild variant="outline" size="md">
              <Link href="/shop">Continue shopping</Link>
            </Button>
          }
        />
      </>
    );
  }

  return (
    <>
      <h2 className="sr-only">Saved addresses</h2>
      <div className="grid gap-4">
        {addresses.map((addr) => (
          <article
            key={addr.id}
            className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-4">
              <address className="not-italic space-y-1 text-sm text-muted-foreground">
                <p className="font-semibold text-foreground">{addr.name}</p>
                <p>{addr.line1}</p>
                {addr.line2 && <p>{addr.line2}</p>}
                <p>
                  {addr.city}
                  {addr.area ? `, ${addr.area}` : ""}
                </p>
                {addr.postalCode && <p className="tabular">{addr.postalCode}</p>}
                <p className="tabular pt-1 text-foreground">{addr.phone}</p>
              </address>
              {addr.isDefault && <Badge variant="accent">Default</Badge>}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

export function SecuritySectionView({
  sessions
}: {
  sessions: Array<{
    id: string;
    userAgent: string | null;
    ipAddress: string | null;
    createdAt: Date;
  }>;
}) {
  return (
    <>
      <h2 className="sr-only">Security controls</h2>
      <InsetList title="Password">
        <InsetListItem
          href="/forgot-password"
          icon={KeyRound}
          label="Reset password"
          value="Email link"
        />
      </InsetList>

      <section
        aria-labelledby="active-sessions-heading"
        className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
          <h3
            id="active-sessions-heading"
            className="text-sm font-semibold text-foreground"
          >
            Active sessions
          </h3>
          <span className="tabular text-xs text-muted-foreground">
            {sessions.length} active
          </span>
        </div>

        {sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No active sessions found.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {sessions.map((s) => (
              <li
                key={s.id}
                className="flex items-start justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate font-medium text-foreground">
                    {s.userAgent ?? "Recognized browser session"}
                  </p>
                  <p className="tabular text-xs text-muted-foreground">
                    {s.ipAddress ?? "Private IP"} &middot; since{" "}
                    {s.createdAt.toLocaleDateString("en-BD", {
                      day: "numeric",
                      month: "short",
                      year: "numeric"
                    })}
                  </p>
                </div>
                <Badge variant="success">Active</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export function NotificationsSectionView({
  notifications
}: {
  notifications: Array<{
    id: string;
    title: string;
    body: string;
    readAt: Date | null;
    createdAt: Date;
  }>;
}) {
  if (notifications.length === 0) {
    return (
      <>
        <h2 className="sr-only">Notification inbox</h2>
        <EmptyState
          icon={Bell}
          title="All caught up"
          description="Order confirmations, courier dispatch notices, and atelier updates will appear here."
        />
      </>
    );
  }

  return (
    <>
      <h2 className="sr-only">Notification inbox</h2>
      <div className="space-y-3">
        {notifications.map((n) => (
          <article
            key={n.id}
            className={`rounded-[var(--radius-lg)] border border-border bg-surface p-4 shadow-sm ${
              !n.readAt ? "border-l-2 border-l-accent" : ""
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-foreground">{n.title}</p>
              {!n.readAt && <Badge variant="accent">New</Badge>}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {n.body}
            </p>
            <p className="tabular mt-2 text-xs text-muted-foreground">
              {n.createdAt.toLocaleDateString("en-BD", {
                day: "numeric",
                month: "short",
                year: "numeric"
              })}
            </p>
          </article>
        ))}
      </div>
    </>
  );
}

export function SupportSectionView({
  tickets
}: {
  tickets: Array<{
    id: string;
    subject: string;
    status: string;
    createdAt: Date;
  }>;
}) {
  if (tickets.length === 0) {
    return (
      <>
        <h2 className="sr-only">Support tickets</h2>
        <EmptyState
          icon={Headphones}
          title="No support tickets yet"
          description="Have a question about sizing, delivery, or returns? Our Dhaka care team is ready to help."
          action={
            <Button asChild variant="primary" size="md">
              <Link href="/contact">Contact support</Link>
            </Button>
          }
        />
      </>
    );
  }

  return (
    <>
      <h2 className="sr-only">Support tickets</h2>
      <div className="space-y-4">
        <div className="space-y-3">
          {tickets.map((t) => (
            <article
              key={t.id}
              className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <p className="text-sm font-semibold text-foreground">
                  {t.subject}
                </p>
                <Badge variant="outline" className="capitalize">
                  {t.status.toLowerCase()}
                </Badge>
              </div>
              <p className="tabular mt-2 text-xs text-muted-foreground">
                {t.createdAt.toLocaleDateString("en-BD", {
                  day: "numeric",
                  month: "short",
                  year: "numeric"
                })}
              </p>
            </article>
          ))}
        </div>
        <Button asChild variant="outline" size="md">
          <Link href="/contact">Start a new inquiry</Link>
        </Button>
      </div>
    </>
  );
}
