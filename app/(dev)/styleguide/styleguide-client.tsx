"use client";

import { useState } from "react";
import {
  Heart,
  MapPin,
  Package,
  Search,
  Shield,
  ShoppingBag,
  SlidersHorizontal
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Chip } from "@/components/ui/chip";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { InsetList, InsetListItem } from "@/components/ui/inset-list";
import { Price } from "@/components/ui/price";
import { QtyStepper } from "@/components/ui/qty-stepper";
import { Radio } from "@/components/ui/radio";
import { Rating } from "@/components/ui/rating";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useToast } from "@/components/ui/toast";

export function StyleguideClient() {
  const { toast } = useToast();
  const [selectedSizes, setSelectedSizes] = useState<string[]>(["M"]);
  const [density, setDensity] = useState<"cozy" | "compact">("cozy");
  const [qty, setQty] = useState(2);
  const [smsUpdates, setSmsUpdates] = useState(false);
  const [deliveryMethod, setDeliveryMethod] = useState("inside-dhaka");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [conditionalDialogOpen, setConditionalDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const toggleSize = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  return (
    <div className="pb-20">
      {/* Sticky liquid-glass chrome bar */}
      <header className="sticky top-0 z-30 glass border-x-0 border-t-0">
        <div className="container-shell flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="space-y-0.5">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
              Elaris Design System
            </p>
            <h1 className="font-display text-3xl leading-none tracking-tight text-foreground">
              Primitives &amp; Tokens
            </h1>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="container-shell space-y-12 pt-8">
        {/* Breadcrumbs */}
        <section className="space-y-4">
          <h2 className="font-display text-3xl text-foreground">Navigation &amp; Hierarchy</h2>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Women", href: "/shop?category=women" },
              { label: "Linen Tailoring" }
            ]}
          />
        </section>

        {/* Typography & Glass */}
        <section className="space-y-6">
          <h2 className="font-display text-3xl text-foreground">Typography &amp; Liquid Glass</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface p-6 space-y-3">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Instrument Serif (Display)
              </p>
              <p className="font-display text-4xl leading-tight text-foreground">
                Quiet tailoring for{" "}
                <em className="italic">unhurried</em> days.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Onest carries interface copy, labels, and tabular pricing like{" "}
                <span className="tabular font-medium text-foreground">৳4,850</span>.
              </p>
            </div>

            <div className="relative overflow-hidden rounded-lg border border-border bg-muted p-6">
              <div className="grid gap-3">
                <div data-testid="glass-sample" className="glass rounded-md p-4">
                  <p className="text-sm font-semibold text-foreground">Standard .glass</p>
                  <p className="text-xs text-muted-foreground">
                    Header, floating bottom bar, sticky filter chrome.
                  </p>
                </div>
                <div className="glass-strong rounded-md p-4">
                  <p className="text-sm font-semibold text-foreground">Strong .glass-strong</p>
                  <p className="text-xs text-muted-foreground">
                    Dialogs, sheets, drawers, command palette.
                  </p>
                </div>
                <div className="glass-subtle rounded-md p-4">
                  <p className="text-sm font-semibold text-foreground">Subtle .glass-subtle</p>
                  <p className="text-xs text-muted-foreground">
                    Floating chips over editorial photography.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Buttons */}
        <section className="space-y-6">
          <h2 className="font-display text-3xl text-foreground">Buttons &amp; Actions</h2>

          <div className="rounded-lg border border-border bg-surface p-6 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" data-testid="touch-target">
                Add to bag
              </Button>
              <Button variant="secondary" data-testid="touch-target">
                Checkout
              </Button>
              <Button variant="outline" data-testid="touch-target">
                Size guide
              </Button>
              <Button variant="ghost" data-testid="touch-target">
                Cancel
              </Button>
              <Button variant="glass" data-testid="touch-target">
                Quick view
              </Button>
              <Button variant="danger" data-testid="touch-target">
                Remove
              </Button>
              <Button variant="primary" loading data-testid="touch-target">
                Saving
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <Button size="sm" variant="outline">
                Compact sm
              </Button>
              <Button size="md" variant="primary" data-testid="touch-target">
                Standard md
              </Button>
              <Button size="lg" variant="primary" data-testid="touch-target">
                Hero lg
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Legacy aliases
              </span>
              <Button variant="solid" data-testid="touch-target">
                Legacy solid
              </Button>
              <Button variant="gold" data-testid="touch-target">
                Legacy gold
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <IconButton label="Search catalog" variant="ghost" data-testid="touch-target">
                <Search size={18} aria-hidden="true" />
              </IconButton>
              <IconButton label="Open filters" variant="outline" data-testid="touch-target">
                <SlidersHorizontal size={18} aria-hidden="true" />
              </IconButton>
              <IconButton label="Save to wishlist" variant="glass" data-testid="touch-target">
                <Heart size={18} aria-hidden="true" />
              </IconButton>
              <IconButton label="View bag" variant="outline" size="md" data-testid="touch-target">
                <ShoppingBag size={20} aria-hidden="true" />
              </IconButton>
              <Spinner size="sm" />
              <Spinner size="md" />
            </div>
          </div>
        </section>

        {/* Chips, Badges, Price, Rating */}
        <section className="space-y-6">
          <h2 className="font-display text-3xl text-foreground">
            Chips, Badges, Pricing &amp; Ratings
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface p-6 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                {["XS", "S", "M", "L", "XL"].map((size) => (
                  <Chip
                    key={size}
                    selected={selectedSizes.includes(size)}
                    onClick={() => toggleSize(size)}
                    data-testid="touch-target"
                  >
                    {size}
                  </Chip>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">New in</Badge>
                <Badge variant="accent">20% Off</Badge>
                <Badge variant="success">In stock</Badge>
                <Badge variant="warning">Low stock</Badge>
                <Badge variant="danger">Sold out</Badge>
                <Badge variant="outline">Organic cotton</Badge>
                <Badge variant="default">Legacy default</Badge>
                <Badge variant="muted">Legacy muted</Badge>
                <Badge variant="gold">Legacy gold</Badge>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-6 space-y-4">
              <div className="flex flex-wrap items-baseline gap-6">
                <Price amountMinor={385000} size="sm" />
                <Price amountMinor={385000} compareAtMinor={480000} size="md" />
                <Price amountMinor={640000} compareAtMinor={790000} size="lg" />
              </div>
              <div className="flex flex-wrap items-center gap-6">
                <Rating value={4.8} count={142} />
                <Rating value={3.5} />
              </div>
              <div className="space-y-2 pt-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          </div>
        </section>

        {/* Segmented & Tabs */}
        <section className="space-y-6">
          <h2 className="font-display text-3xl text-foreground">Segmented &amp; Tabs</h2>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface p-6 space-y-4">
              <p className="text-sm font-medium text-foreground">Grid density</p>
              <Segmented
                label="Grid density"
                value={density}
                onChange={setDensity}
                options={[
                  { value: "cozy", label: "Cozy" },
                  { value: "compact", label: "Compact" }
                ]}
              />
            </div>

            <div className="rounded-lg border border-border bg-surface p-6">
              <Tabs
                tabs={[
                  {
                    id: "details",
                    label: "Details",
                    content: (
                      <p>
                        Relaxed drape in 240 GSM combed cotton twill with horn buttons and French
                        internal seams.
                      </p>
                    )
                  },
                  {
                    id: "care",
                    label: "Care",
                    content: (
                      <p>Machine wash cold on gentle cycle. Line dry in shade. Warm iron inside out.</p>
                    )
                  },
                  {
                    id: "delivery",
                    label: "Delivery",
                    content: (
                      <p>
                        Dhaka metro in 2–3 business days; nationwide in 3–5 business days. Free
                        shipping over ৳3,000.
                      </p>
                    )
                  }
                ]}
              />
            </div>
          </div>
        </section>

        {/* Form Primitives */}
        <section className="space-y-6">
          <h2 className="font-display text-3xl text-foreground">Form Controls</h2>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface p-6 space-y-4">
              <Input
                label="Full name"
                placeholder="Nadia Rahman"
                hint="Used on your delivery parcel."
              />
              <Input
                label="Coupon code"
                defaultValue="EXPIRED99"
                error="Invalid coupon code"
              />
              <Select
                label="Division"
                defaultValue="dhaka"
                options={[
                  { value: "dhaka", label: "Dhaka" },
                  { value: "chattogram", label: "Chattogram" },
                  { value: "sylhet", label: "Sylhet" }
                ]}
              />
              <Textarea
                label="Delivery notes"
                placeholder="Call 10 minutes before arriving at the gate..."
              />
            </div>

            <div className="rounded-lg border border-border bg-surface p-6 space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">Quantity stepper (max 5)</p>
                <QtyStepper
                  value={qty}
                  min={1}
                  max={5}
                  onChange={setQty}
                  label="Item quantity"
                />
              </div>

              <div className="space-y-1 border-t border-border pt-4">
                <Checkbox
                  label="Gift wrapping"
                  description="Hand-folded in recycled bone linen paper."
                  defaultChecked
                />
                <fieldset className="space-y-1 pt-2">
                  <legend className="px-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Delivery speed
                  </legend>
                  <Radio
                    name="delivery"
                    value="inside-dhaka"
                    checked={deliveryMethod === "inside-dhaka"}
                    onChange={() => setDeliveryMethod("inside-dhaka")}
                    label="Inside Dhaka — ৳80"
                    description="2–3 business days"
                  />
                  <Radio
                    name="delivery"
                    value="outside-dhaka"
                    checked={deliveryMethod === "outside-dhaka"}
                    onChange={() => setDeliveryMethod("outside-dhaka")}
                    label="Outside Dhaka — ৳150"
                    description="3–5 business days"
                  />
                </fieldset>
              </div>

              <div className="border-t border-border pt-4">
                <Switch
                  label="SMS delivery updates"
                  description="Receive dispatch and courier notifications."
                  checked={smsUpdates}
                  onCheckedChange={setSmsUpdates}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Overlays & Feedback */}
        <section className="space-y-6">
          <h2 className="font-display text-3xl text-foreground">Overlays &amp; Feedback</h2>
          <div className="rounded-lg border border-border bg-surface p-6 flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              onClick={() => setDialogOpen(true)}
              data-testid="touch-target"
            >
              Open dialog
            </Button>
            <Button
              variant="outline"
              onClick={() => setConditionalDialogOpen(true)}
              data-testid="touch-target"
            >
              Open conditional dialog
            </Button>
            <Button
              variant="outline"
              onClick={() => setSheetOpen(true)}
              data-testid="touch-target"
            >
              Open sheet
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                toast({
                  title: "Added to bag",
                  description: "Ivory Linen Shirt · Size M",
                  tone: "success"
                })
              }
              data-testid="touch-target"
            >
              Show toast
            </Button>
          </div>

          <Dialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            title="Confirm size"
            description="Based on your usual fit, Medium offers a relaxed shoulder drape."
            footer={
              <>
                <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    toast({
                      title: "Saved while modal open",
                      tone: "success"
                    })
                  }
                >
                  Notify while open
                </Button>
                <Button variant="primary" onClick={() => setDialogOpen(false)}>
                  Confirm Medium
                </Button>
              </>
            }
          >
            <p className="text-muted-foreground">
              Free 14-day size exchanges are included with every order across Bangladesh.
            </p>
          </Dialog>

          {conditionalDialogOpen && (
            <Dialog
              open
              onOpenChange={(next) => {
                if (!next) setConditionalDialogOpen(false);
              }}
              title="Conditional modal"
              description="Mounted only while open; unmounting restores focus to the trigger."
            >
              <p className="text-muted-foreground">
                Press Escape or click outside to unmount this dialog.
              </p>
            </Dialog>
          )}

          <Sheet
            open={sheetOpen}
            onOpenChange={setSheetOpen}
            title="Filters"
            description="Refine pieces by size, availability, and collection."
            footer={
              <>
                <Button variant="ghost" onClick={() => setSheetOpen(false)}>
                  Reset
                </Button>
                <Button variant="primary" onClick={() => setSheetOpen(false)}>
                  Show 24 pieces
                </Button>
              </>
            }
          >
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {["XS", "S", "M", "L", "XL"].map((size) => (
                  <Chip
                    key={size}
                    selected={selectedSizes.includes(size)}
                    onClick={() => toggleSize(size)}
                  >
                    {size}
                  </Chip>
                ))}
              </div>
              <Switch
                label="In stock only"
                checked={smsUpdates}
                onCheckedChange={setSmsUpdates}
              />
            </div>
          </Sheet>
        </section>

        {/* InsetList & EmptyState */}
        <section className="space-y-6">
          <h2 className="font-display text-3xl text-foreground">Grouped Lists &amp; Empty States</h2>
          <div className="grid gap-6 md:grid-cols-2">
            <InsetList title="Account">
              <InsetListItem icon={Package} label="Orders" value="3 active" href="/account/orders" />
              <InsetListItem icon={MapPin} label="Saved addresses" value="Dhaka" href="/account/addresses" />
              <InsetListItem icon={Shield} label="Security" value="2FA off" onClick={() => {}} />
            </InsetList>

            <EmptyState
              icon={ShoppingBag}
              title="Your bag is empty"
              description="Explore curated pieces tailored for everyday ease and effortless layering."
              action={
                <Button variant="primary" data-testid="touch-target">
                  Browse new arrivals
                </Button>
              }
            />
          </div>
        </section>
      </main>
    </div>
  );
}
