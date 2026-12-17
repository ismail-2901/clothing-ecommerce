import { CartDrawer } from "@/components/cart/cart-drawer";
import { CartProvider } from "@/components/cart/cart-provider";
import { Footer } from "@/components/layout/footer";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { SiteHeader } from "@/components/layout/site-header";
import { ToastProvider } from "@/components/ui/toast";
import { WishlistProvider } from "@/components/wishlist/wishlist-provider";
import { FloatingAssistantLazy } from "@/components/ai/floating-assistant-lazy";
import { getCachedCategories } from "@/lib/cache/db-cache";

// SSR session fetch removed — it called await headers() which forced
// Cache-Control: no-store on every page, breaking bfcache.
// WishlistProvider handles client-side sync: reads localStorage for guests,
// fetches /api/wishlist on mount for authenticated users.
export default async function StorefrontLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const categories = await getCachedCategories();

  return (
    <ToastProvider>
      <CartProvider>
        <WishlistProvider>
          <SiteHeader initialCategories={categories} />
          <main className="pb-24 lg:pb-0">{children}</main>
          <Footer />
          <FloatingAssistantLazy />
          <MobileTabBar />
          {/* Cart drawer — always mounted, slides in on openDrawer() */}
          <CartDrawer />
        </WishlistProvider>
      </CartProvider>
    </ToastProvider>
  );
}
