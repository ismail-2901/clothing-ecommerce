import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  AddressesSectionView,
  NotificationsSectionView,
  ProfileSectionView,
  SecuritySectionView,
  SupportSectionView
} from "@/components/account/account-section-views";
import { WishlistPreview } from "@/components/account/wishlist-preview";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { prisma } from "@/db/prisma";
import { getServerSession } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

function AccountSectionHeader({
  title,
  subtitle
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="space-y-4 border-b border-border pb-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Account", href: "/account" },
          { label: title }
        ]}
        className="text-xs"
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.5rem]">
            {title}
          </h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <Link
          href="/account"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to account</span>
        </Link>
      </div>
    </div>
  );
}

const SECTIONS: Record<string, { title: string; subtitle: string }> = {
  profile: {
    title: "Profile",
    subtitle: "Your personal contact details and membership status."
  },
  addresses: {
    title: "Addresses",
    subtitle: "Saved delivery locations for faster checkout across Bangladesh."
  },
  wishlist: {
    title: "Wishlist",
    subtitle: "Pieces you saved to revisit later."
  },
  notifications: {
    title: "Notifications",
    subtitle: "Order updates, shipping alerts, and atelier notices."
  },
  security: {
    title: "Security",
    subtitle: "Password management and active sign-in sessions."
  },
  support: {
    title: "Support",
    subtitle: "Track inquiries submitted to the Elaris care team."
  }
};

type Props = { params: Promise<{ section: string }> };

export default async function AccountSectionPage({ params }: Props) {
  const { section } = await params;
  const meta = SECTIONS[section];
  if (!meta) notFound();

  const session = await getServerSession();
  if (!session?.userId) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/account/${section}`)}`);
  }

  if (section === "profile") {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        name: true,
        email: true,
        phone: true,
        emailVerified: true,
        createdAt: true
      }
    });

    return (
      <div className="container-shell max-w-2xl space-y-6 py-8 sm:py-12">
        <AccountSectionHeader title={meta.title} subtitle={meta.subtitle} />
        <ProfileSectionView user={user} />
      </div>
    );
  }

  if (section === "addresses") {
    const addresses = await prisma.address.findMany({
      where: { userId: session.userId, deletedAt: null },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }]
    });

    return (
      <div className="container-shell max-w-2xl space-y-6 py-8 sm:py-12">
        <AccountSectionHeader title={meta.title} subtitle={meta.subtitle} />
        <AddressesSectionView addresses={addresses} />
      </div>
    );
  }

  if (section === "security") {
    const sessions = await prisma.session.findMany({
      where: { userId: session.userId, expiresAt: { gte: new Date() } },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        createdAt: true
      },
      orderBy: { createdAt: "desc" },
      take: 5
    });

    return (
      <div className="container-shell max-w-2xl space-y-6 py-8 sm:py-12">
        <AccountSectionHeader title={meta.title} subtitle={meta.subtitle} />
        <SecuritySectionView sessions={sessions} />
      </div>
    );
  }

  if (section === "notifications") {
    const notifications = await prisma.notification.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 20
    });

    return (
      <div className="container-shell max-w-2xl space-y-6 py-8 sm:py-12">
        <AccountSectionHeader title={meta.title} subtitle={meta.subtitle} />
        <NotificationsSectionView notifications={notifications} />
      </div>
    );
  }

  if (section === "wishlist") {
    return (
      <div className="container-shell max-w-4xl space-y-6 py-8 sm:py-12">
        <AccountSectionHeader title={meta.title} subtitle={meta.subtitle} />
        <h2 className="sr-only">Saved pieces</h2>
        <WishlistPreview />
      </div>
    );
  }

  const tickets = await prisma.supportTicket.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: 10
  });

  return (
    <div className="container-shell max-w-2xl space-y-6 py-8 sm:py-12">
      <AccountSectionHeader title={meta.title} subtitle={meta.subtitle} />
      <SupportSectionView tickets={tickets} />
    </div>
  );
}
