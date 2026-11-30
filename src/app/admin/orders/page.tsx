import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bike, Search, Store, Utensils } from "lucide-react";
import { listOrders } from "@/lib/data";
import { nextStatuses } from "@/lib/orders";
import { CHANNEL_LABEL, cn, dateTimeOf, money, statusLabel } from "@/lib/format";
import { BlockSkeleton } from "@/components/skeletons";
import { OrderActions } from "@/components/order-actions";
import type { OrderStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Orders" };

const TABS = [
  { key: "", label: "All" }, { key: "active", label: "In progress" }, { key: "completed", label: "Completed" }, { key: "cancelled", label: "Cancelled" },
];

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = { preparing: "Accept", ready: "Mark ready", out_for_delivery: "Dispatch" };

const STATUS_STYLE: Record<OrderStatus, string> = {
  new: "bg-saffron-50 text-[#9a5a06]",
  preparing: "bg-terracotta-50 text-terracotta-600",
  ready: "bg-olive-50 text-olive",
  out_for_delivery: "bg-sky-50 text-sky-700",
  completed: "bg-sand text-ink-2",
  cancelled: "bg-red-50 text-red-700",
};

async function OrdersTable({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const channel = typeof sp.channel === "string" ? sp.channel : "";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const orders = await listOrders({ status, channel, q, limit: 80 });
  const link = (over: Record<string, string>) => {
    const p = new URLSearchParams({ ...(status && { status }), ...(channel && { channel }), ...(q && { q }), ...over });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    return `/admin/orders${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-full border border-line bg-white p-1 shadow-soft">
          {TABS.map((t) => (
            <Link key={t.key} href={link({ status: t.key })} className={cn("rounded-full px-3.5 py-1.5 text-[13px] font-semibold", status === t.key ? "bg-ink text-white" : "text-ink-2 hover:bg-sand")}>{t.label}</Link>
          ))}
        </div>
        <div className="flex rounded-full border border-line bg-white p-1 shadow-soft">
          {[["", "All channels"], ["dine_in", "Dine-in"], ["pickup", "Pickup"], ["delivery", "Delivery"]].map(([k, label]) => (
            <Link key={k} href={link({ channel: k })} className={cn("rounded-full px-3.5 py-1.5 text-[13px] font-semibold", channel === k ? "bg-ink text-white" : "text-ink-2 hover:bg-sand")}>{label}</Link>
          ))}
        </div>
        <form className="relative ml-auto w-full sm:w-64" action="/admin/orders">
          {status && <input type="hidden" name="status" value={status} />}
          {channel && <input type="hidden" name="channel" value={channel} />}
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input name="q" defaultValue={q} placeholder="Number, name, phone, table" className="field h-10 rounded-full pl-10 text-sm" />
        </form>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-b border-line bg-sand/50 text-left text-xs font-semibold uppercase tracking-wide text-ink-3">
              <th className="px-5 py-3">Order</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Items</th>
              <th className="px-3 py-3">Status</th><th className="px-3 py-3 text-right">Total</th><th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders.map((o) => {
              const Icon = o.channel === "dine_in" ? Utensils : o.channel === "pickup" ? Store : Bike;
              const next = nextStatuses(o.status, o.channel);
              return (
                <tr key={o.id} className="align-top hover:bg-cream/60">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold">{o.number}</p>
                    <p className="whitespace-nowrap text-xs text-ink-3">{dateTimeOf(o.createdAt)}</p>
                  </td>
                  <td className="px-3 py-3.5">
                    <p className="flex items-center gap-1.5 font-semibold"><Icon size={14} className="text-ink-3" />{o.channel === "dine_in" ? o.tableLabel : o.customerName}</p>
                    <p className="text-xs text-ink-3">{o.channel === "dine_in" ? CHANNEL_LABEL.dine_in : o.phone}{o.channel === "delivery" && ` · ${o.address}`}</p>
                  </td>
                  <td className="max-w-xs px-3 py-3.5 text-ink-2">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}</td>
                  <td className="px-3 py-3.5"><span className={cn("chip", STATUS_STYLE[o.status])}>{statusLabel(o.status, o.channel)}</span></td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold tabular-nums">{money(o.total)}<span className="block text-xs font-normal text-ink-3">{o.payment}</span></td>
                  <td className="px-5 py-3.5 text-right">{next.length ? <OrderActions id={o.id} options={next.map((s) => ({ status: s, label: ACTION_LABEL[s] ?? statusLabel(s, o.channel) }))} /> : <span className="text-ink-3">—</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!orders.length && <p className="py-16 text-center text-ink-3">No order matches these filters.</p>}
      </div>
      <p className="mt-3 text-xs text-ink-3">Showing the {orders.length} most recent orders.</p>
    </>
  );
}

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <div className="mb-6"><h1 className="font-display text-3xl font-semibold">Orders</h1><p className="text-ink-2">Every order from the tables, pickup and delivery.</p></div>
      <Suspense fallback={<BlockSkeleton rows={5} />}>
        <OrdersTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}
