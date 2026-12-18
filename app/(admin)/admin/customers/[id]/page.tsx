export const dynamic = "force-dynamic";

import { notFound, redirect } from "next/navigation";
import { Mail, MapPin, Phone, ShieldAlert, ShoppingBag, TrendingUp } from "lucide-react";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { CustomerOrdersTable } from "@/components/admin/customers/customer-orders-table";
import { prisma } from "@/db/prisma";
import { getServerUser } from "@/lib/auth/server";
import { formatMoney } from "@/lib/utils/money";

type PageProps = { params: Promise<{ id: string }> };

export default async function AdminCustomerDetailPage({ params }: PageProps) {
  const user = await getServerUser();
  const isAdmin =
    user?.roles?.some(
      (ur) => ur.role.name === "ADMIN" || ur.role.name === "SUPER_ADMIN"
    ) ?? false;
  if (!isAdmin) redirect("/login");

  const { id } = await params;

  const customer = await prisma.user.findUnique({
    where: { id, deletedAt: null },
    include: {
      orders: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          items: { select: { quantity: true } },
          payments: { select: { provider: true, status: true }, take: 1 }
        }
      },
      riskAssessments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { signals: true }
      },
      addresses: { where: { deletedAt: null }, orderBy: { isDefault: "desc" } }
    }
  });

  if (!customer) notFound();

  const delivered = customer.orders.filter((o) => o.status === "DELIVERED");
  const gross = customer.orders
    .filter((o) => !["CANCELLED", "FAILED_DELIVERY"].includes(o.status))
    .reduce((sum, o) => sum + o.grandTotal, 0);
  const aov = customer.orders.length > 0 ? Math.round(gross / customer.orders.length) : 0;
  const risk = customer.riskAssessments[0];

  const orderRows = customer.orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    createdAt: o.createdAt,
    status: o.status,
    grandTotal: o.grandTotal,
    itemsCount: o.items.reduce((sum, item) => sum + item.quantity, 0),
    paymentProvider: o.payments[0]?.provider ?? "COD",
    paymentStatus: o.paymentStatus || o.payments[0]?.status || "PENDING"
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Customer Profile"
        title={customer.name || "Customer"}
        description={`Joined ${new Date(customer.createdAt).toLocaleDateString("en-BD", {
          dateStyle: "medium",
          timeZone: "Asia/Dhaka"
        })}`}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Customers", href: "/admin/customers" },
          { label: customer.name || "Profile" }
        ]}
      />

      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <AdminKpiCard label="Total Orders" value={customer.orders.length} icon={<ShoppingBag size={17} />} />
        <AdminKpiCard label="Delivered" value={delivered.length} tone="success" />
        <AdminKpiCard label="Gross LTV" value={formatMoney(gross)} delta={`AOV ${formatMoney(aov)}`} tone="accent" icon={<TrendingUp size={17} />} />
        <AdminKpiCard
          label="Risk Score"
          value={risk?.score ?? 0}
          hint={risk?.level ?? "LOW"}
          tone={(risk?.score ?? 0) >= 60 ? "danger" : (risk?.score ?? 0) >= 30 ? "warning" : "success"}
          icon={<ShieldAlert size={17} />}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <CustomerOrdersTable orders={orderRows} />

        <aside className="space-y-4">
          <section className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-5 text-sm">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Contact Details
            </h2>
            <p className="flex items-center gap-2 text-xs text-foreground break-all">
              <Mail size={14} aria-hidden="true" className="shrink-0 text-muted-foreground" />
              <span>{customer.email}</span>
            </p>
            {customer.phone && (
              <p className="tabular flex items-center gap-2 text-xs text-foreground">
                <Phone size={14} aria-hidden="true" className="shrink-0 text-muted-foreground" />
                <span>{customer.phone}</span>
              </p>
            )}
          </section>

          <section className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-5 text-sm">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <MapPin size={14} aria-hidden="true" />
              <span>Saved Addresses ({customer.addresses.length})</span>
            </h2>
            {customer.addresses.length === 0 ? (
              <p className="text-xs text-muted-foreground">No saved addresses.</p>
            ) : (
              <ul className="space-y-3 text-xs">
                {customer.addresses.map((addr) => (
                  <li key={addr.id} className="rounded-[var(--radius-sm)] border border-border bg-muted/40 p-3 space-y-0.5">
                    <p className="font-semibold text-foreground">
                      {addr.recipientName} {addr.isDefault ? "(Default)" : ""}
                    </p>
                    <p className="text-muted-foreground">
                      {[addr.line1, addr.line2, addr.city, addr.postalCode].filter(Boolean).join(", ")}
                    </p>
                    <p className="tabular text-muted-foreground">{addr.phone}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
