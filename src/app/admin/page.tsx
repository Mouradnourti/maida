import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowDownRight, ArrowUpRight, Bike, ChefHat, Clock, Receipt, Store, Utensils, Wallet } from "lucide-react";
import { getActiveOrders, getDashboard } from "@/lib/data";
import { CHANNEL_LABEL, cn, minutesSince, money, moneyShort, statusLabel } from "@/lib/format";
import { BlockSkeleton } from "@/components/skeletons";
import { ResetDemoButton } from "@/components/reset-demo";

export const metadata: Metadata = { title: "Overview" };

function Trend({ now, before }: { now: number; before: number }) {
  if (!before) return null;
  const pct = Math.round(((now - before) / before) * 100);
  const up = pct >= 0;
  return (
    <span className={cn("chip", up ? "bg-olive-50 text-olive" : "bg-red-50 text-red-700")}>
      {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{up ? "+" : ""}{pct}%
    </span>
  );
}

function Kpi({ label, value, Icon, foot, trend }: { label: string; value: string; Icon: typeof Wallet; foot: string; trend?: React.ReactNode }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-terracotta-50 text-terracotta"><Icon size={19} /></span>
        {trend}
      </div>
      <p className="mt-4 font-display text-3xl font-semibold tabular-nums">{value}</p>
      <p className="mt-0.5 text-sm font-medium text-ink-2">{label}</p>
      <p className="mt-3 border-t border-dashed border-line pt-3 text-xs text-ink-3">{foot}</p>
    </div>
  );
}

function RevenueChart({ days }: { days: { date: string; revenue: number; orders: number }[] }) {
  const max = Math.max(...days.map((d) => d.revenue), 1);
  const top = Math.ceil(max / 500000) * 500000;
  const W = 700, H = 230, L = 44, B = 26, plot = H - B - 12;
  const slot = (W - L) / days.length, bw = Math.min(30, slot * 0.6);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Revenue over the last 14 days">
      {[0, 1, 2, 3, 4].map((i) => {
        const y = 12 + plot - (plot * i) / 4;
        return (
          <g key={i}>
            <line x1={L} x2={W} y1={y} y2={y} stroke="#efe7dc" />
            <text x={L - 8} y={y + 4} textAnchor="end" className="fill-ink-3 text-[11px]">{Math.round((top * i) / 4 / 100000)}k</text>
          </g>
        );
      })}
      {days.map((d, i) => {
        const h = Math.max(2, (plot * d.revenue) / top);
        const x = L + slot * i + (slot - bw) / 2;
        const today = i === days.length - 1;
        const date = new Date(`${d.date}T12:00:00Z`);
        return (
          <g key={d.date}>
            <title>{`${date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}: ${moneyShort(d.revenue)} · ${d.orders} orders`}</title>
            <rect x={x} y={12 + plot - h} width={bw} height={h} rx={6} fill={today ? "#c2491d" : "#f2c9a8"} className="transition hover:opacity-80" />
            <text x={x + bw / 2} y={H - 8} textAnchor="middle" className={cn("text-[11px]", today ? "fill-ink font-semibold" : "fill-ink-3")}>
              {today ? "Today" : date.toLocaleDateString("en-GB", { day: "numeric" })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

async function Overview() {
  const [d, active] = await Promise.all([getDashboard(), getActiveOrders()]);
  const maxHour = Math.max(...d.hours.map((h) => h.orders), 1);
  const chTotal = d.channels.reduce((s, c) => s + c.orders, 0) || 1;
  const topQty = d.topItems[0]?.qty ?? 1;
  const catTotal = d.categories.reduce((s, c) => s + c.revenue, 0) || 1;
  const CH_ICON = { dine_in: Utensils, pickup: Store, delivery: Bike } as const;
  const CH_COLOR = { dine_in: "bg-terracotta", pickup: "bg-saffron", delivery: "bg-olive" } as const;

  return (
    <div className="space-y-5">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Revenue today" value={moneyShort(d.today.revenue)} Icon={Wallet} foot="vs the same time last week" trend={<Trend now={d.today.revenue} before={d.lastWeek.revenue} />} />
        <Kpi label="Orders today" value={String(d.today.orders)} Icon={Receipt} foot={`${d.today.cancelled} cancelled`} trend={<Trend now={d.today.orders} before={d.lastWeek.orders} />} />
        <Kpi label="Average ticket" value={moneyShort(d.today.avg)} Icon={Wallet} foot="per order today" />
        <Kpi label="Average prep time" value={`${d.avgPrepMinutes} min`} Icon={Clock} foot="order to ready, last 7 days" />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="card p-6">
          <div className="flex items-start justify-between">
            <div><h2 className="font-display text-xl font-semibold">Revenue</h2><p className="text-sm text-ink-3">Last 14 days · cancelled orders excluded</p></div>
            <p className="text-right"><span className="block font-display text-2xl font-semibold">{moneyShort(d.days.reduce((s, x) => s + x.revenue, 0))}</span><span className="text-xs text-ink-3">{d.days.reduce((s, x) => s + x.orders, 0)} orders</span></p>
          </div>
          <div className="mt-4"><RevenueChart days={d.days} /></div>
        </div>
        <div className="card flex flex-col p-6">
          <div className="flex items-start justify-between">
            <div><h2 className="font-display text-xl font-semibold">Live now</h2><p className="text-sm text-ink-3">{active.length} orders in progress</p></div>
            <Link href="/kitchen" className="btn btn-dark btn-sm"><ChefHat size={15} /> Kitchen</Link>
          </div>
          <ul className="mt-4 flex-1 divide-y divide-line">
            {active.slice(0, 6).map((o) => {
              const Icon = CH_ICON[o.channel];
              return (
                <li key={o.id} className="flex items-center gap-3 py-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-sand text-ink-2"><Icon size={16} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{o.number} · {o.channel === "dine_in" ? o.tableLabel : o.customerName}</span>
                    <span className="block text-xs text-ink-3">{o.lines.reduce((s, l) => s + l.qty, 0)} items · {money(o.total)} · {minutesSince(o.createdAt)} min ago</span>
                  </span>
                  <span className={cn("chip", o.status === "new" ? "bg-saffron-50 text-[#9a5a06]" : o.status === "preparing" ? "bg-terracotta-50 text-terracotta-600" : "bg-olive-50 text-olive")}>{statusLabel(o.status, o.channel)}</span>
                </li>
              );
            })}
            {!active.length && <li className="py-10 text-center text-sm text-ink-3">No order in progress.</li>}
          </ul>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <div className="card p-6">
          <h2 className="font-display text-xl font-semibold">Busiest hours</h2>
          <p className="text-sm text-ink-3">Average orders per hour, last 7 days</p>
          <div className="mt-5 flex h-40 items-end gap-1.5">
            {d.hours.map((h) => (
              <div key={h.hour} className="flex flex-1 flex-col items-center gap-1.5" title={`${h.hour}:00 — ${h.orders} orders`}>
                <div className={cn("w-full rounded-md", h.orders === maxHour ? "bg-terracotta" : "bg-[#f2c9a8]")} style={{ height: `${Math.max(4, (h.orders / maxHour) * 130)}px` }} />
                <span className="text-[10px] text-ink-3">{h.hour}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-6">
          <h2 className="font-display text-xl font-semibold">How guests order</h2>
          <p className="text-sm text-ink-3">Last 30 days</p>
          <div className="mt-5 flex h-3 overflow-hidden rounded-full">
            {d.channels.map((c) => <i key={c.channel} className={CH_COLOR[c.channel as keyof typeof CH_COLOR]} style={{ width: `${(c.orders / chTotal) * 100}%` }} />)}
          </div>
          <ul className="mt-5 space-y-3">
            {d.channels.map((c) => {
              const Icon = CH_ICON[c.channel as keyof typeof CH_ICON];
              return (
                <li key={c.channel} className="flex items-center gap-3">
                  <span className={cn("grid h-9 w-9 place-items-center rounded-xl text-white", CH_COLOR[c.channel as keyof typeof CH_COLOR])}><Icon size={16} /></span>
                  <span className="flex-1"><span className="block font-semibold">{CHANNEL_LABEL[c.channel as keyof typeof CHANNEL_LABEL]}</span><span className="text-xs text-ink-3">{c.orders} orders · {moneyShort(c.revenue)}</span></span>
                  <span className="font-display text-lg font-semibold">{Math.round((c.orders / chTotal) * 100)}%</span>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="card p-6">
          <h2 className="font-display text-xl font-semibold">Best-sellers</h2>
          <p className="text-sm text-ink-3">Portions sold, last 7 days</p>
          <ol className="mt-4 space-y-3">
            {d.topItems.map((t, i) => (
              <li key={t.name} className="flex items-center gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-sand text-xs font-bold text-ink-2">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex justify-between gap-2 text-sm"><span className="truncate font-semibold">{t.name}</span><span className="shrink-0 text-ink-2">{t.qty}</span></span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-sand"><i className="block h-full rounded-full bg-gradient-to-r from-saffron to-terracotta" style={{ width: `${(t.qty / topQty) * 100}%` }} /></span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-display text-xl font-semibold">Sales by category</h2><p className="text-sm text-ink-3">Last 30 days</p></div>
          <ResetDemoButton />
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {d.categories.map((c) => (
            <div key={c.name} className="rounded-2xl bg-sand/60 p-4">
              <p className="text-sm font-semibold text-ink-2">{c.name}</p>
              <p className="mt-1 font-display text-xl font-semibold">{moneyShort(c.revenue)}</p>
              <p className="text-xs text-ink-3">{Math.round((c.revenue / catTotal) * 100)}% of sales</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function AdminHome() {
  return (
    <>
      <div className="mb-6">
        <h1 className="font-display text-3xl font-semibold">Good service today</h1>
        <p className="text-ink-2">Everything happening at Dar Safran, updated with every order.</p>
      </div>
      <Suspense fallback={<BlockSkeleton rows={4} />}>
        <Overview />
      </Suspense>
    </>
  );
}
