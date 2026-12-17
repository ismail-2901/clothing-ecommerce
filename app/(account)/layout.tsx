import type { Metadata } from "next";
import { FloatingAssistantLazy } from "@/components/ai/floating-assistant-lazy";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { CartProvider } from "@/components/cart/cart-provider";
import { Footer } from "@/components/layout/footer";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { SiteHeader } from "@/components/layout/site-header";
import { ToastProvider } from "@/components/ui/toast";
import { WishlistProvider } from "@/components/wishlist/wishlist-provider";
import { getServerSession } from "@/lib/auth/server";
import { prisma } from "@/db/prisma";
import { getCachedCategories } from "@/lib/cache/db-cache";

export const metadata: Metadata = {
  title: "My Account – Elaris",
  robots: {
    index: false,
    follow: false
  }
};

async function getWishlistProductIds(userId: string): Promise<string[]> {
  const wishlist = await prisma.wishlist.findUnique({
    where: { userId },
    select: { items: { select: { productId: true } } }
  });
  return (wishlist?.items ?? []).map((i) => i.productId);
}

export default async function AccountLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const [session, categories] = await Promise.all([
    getServerSession(),
    getCachedCategories()
  ]);
  const serverProductIds = session?.userId
    ? await getWishlistProductIds(session.userId)
    : undefined;

  return (
    <ToastProvider>
      <CartProvider>
        <WishlistProvider serverProductIds={serverProductIds}>
          <SiteHeader initialCategories={categories} />
          <main className="pb-24 lg:pb-0">{children}</main>
          <Footer />
          <FloatingAssistantLazy />
          <MobileTabBar />
          <CartDrawer />
        </WishlistProvider>
      </CartProvider>
    </ToastProvider>
  );
}
