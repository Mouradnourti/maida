"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bike, Check, ChefHat, CircleCheckBig, Clock, MapPin, Receipt, Store, Utensils, XCircle } from "lucide-react";
import { cn, completedLabel, money, timeOf } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";

type Step = { key: OrderStatus; title: string; text: string; Icon: typeof Check };

function stepsFor(order: Order): Step[] {
  const steps: Step[] = [
    { key: "new", title: "Order received", text: "The restaurant has your order.", Icon: Receipt },
    { key: "preparing", title: "In the kitchen", text: "Your dishes are being cooked.", Icon: ChefHat },
    {
      key: "ready", title: order.channel === "pickup" ? "Ready for pickup" : order.channel === "dine_in" ? "On its way to your table" : "Packed and ready",
      text: order.channel === "pickup" ? "Come to the counter with your order number." : order.channel === "dine_in" ? "A waiter is bringing it now." : "Waiting for the rider.", Icon: Check,
    },
  ];
  if (order.channel === "delivery") steps.push({ key: "out_for_delivery", title: "Out for delivery", text: "Your rider is on the way.", Icon: Bike });
  steps.push({ key: "completed", title: completedLabel(order.channel), text: "Enjoy your meal!", Icon: CircleCheckBig });
  return steps;
}

export function TrackOrder({ initial }: { initial: Order }) {
  const [order, setOrder] = useState(initial);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const es = new EventSource(`/api/orders/${initial.token}/stream`);
    es.onopen = () => setLive(true);
    es.onerror = () => setLive(false);
    es.onmessage = async (e) => {
      const data = JSON.parse(e.data);
      if (data.type !== "status") return;
      const res = await fetch(`/api/orders/${initial.token}`, { cache: "no-store" });
      if (res.ok) {
        const fresh = await res.json();
        setOrder((o) => ({ ...o, ...fresh }));
      }
    };
    return () => es.close();
  }, [initial.token]);

  const steps = stepsFor(order);
  const current = steps.findIndex((s) => s.key === order.status);
  const cancelled = order.status === "cancelled";
  const done = order.status === "completed";
  const eta = new Date(new Date(order.createdAt).getTime() + (order.channel === "delivery" ? 40 : 20) * 60000).toISOString();

  return (
    <div className="min-h-screen bg-cream">
      <header className="bg-night text-white">
        <div className="mx-auto max-w-2xl px-5 pb-20 pt-6">
          <Link href="/" className="text-sm font-semibold text-white/70 hover:text-white">Dar Safran</Link>
          <div className="mt-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-white/60">Order {order.number}</p>
              <h1 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">
                {cancelled ? "Order cancelled" : done ? "Enjoy your meal!" : steps[Math.max(0, current)].title}
              </h1>
            </div>
            {!cancelled && !done && (
              <div className="text-right">
                <p className="text-sm text-white/60">{order.channel === "delivery" ? "Arrives around" : "Ready around"}</p>
                <p className="font-display text-3xl font-semibold text-saffron">{timeOf(eta)}</p>
              </div>
            )}
          </div>
          <p className="mt-4 flex items-center gap-2 text-[13px] text-white/60">
            <span className={cn("h-2 w-2 rounded-full", live ? "bg-emerald-400 shadow-[0_0_0_4px_rgb(52_211_153/0.25)]" : "bg-white/30")} />
            {live ? "Live — this page updates by itself" : "Connecting…"}
          </p>
        </div>
      </header>

      <main className="mx-auto -mt-12 max-w-2xl space-y-4 px-5 pb-16">
        <section className="card p-6">
          {cancelled ? (
            <div className="flex items-start gap-3 text-red-700">
              <XCircle className="mt-0.5 shrink-0" />
              <p>The restaurant could not accept this order. Nothing was charged — please call us on 05 22 00 00 00.</p>
            </div>
          ) : (
            <ol className="relative">
              {steps.map((s, i) => {
                const state = i < current || done ? "done" : i === current ? "now" : "todo";
                return (
                  <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">
                    {i < steps.length - 1 && <span className={cn("absolute left-[19px] top-10 h-[calc(100%-2.5rem)] w-0.5", state === "done" ? "bg-olive" : "bg-line")} />}
                    <span className={cn("relative grid h-10 w-10 shrink-0 place-items-center rounded-full transition",
                      state === "done" ? "bg-olive text-white" : state === "now" ? "bg-terracotta text-white animate-flash" : "bg-sand text-ink-3")}>
                      {state === "done" ? <Check size={18} /> : <s.Icon size={18} />}
                    </span>
                    <div className="pt-1.5">
                      <p className={cn("font-semibold", state === "todo" && "text-ink-3")}>{s.title}</p>
                      {state === "now" && <p className="text-sm text-ink-2">{s.text}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Your order</h2>
            <span className="chip bg-sand text-ink-2">
              {order.channel === "dine_in" ? <><Utensils size={12} /> {order.tableLabel}</> : order.channel === "pickup" ? <><Store size={12} /> Pickup</> : <><Bike size={12} /> Delivery</>}
            </span>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {order.lines.map((l) => (
              <li key={l.id} className="flex justify-between gap-4 py-2.5 text-[15px]">
                <span><span className="font-semibold">{l.qty}×</span> {l.name}{l.options && <span className="block text-[13px] text-ink-2">{l.options}</span>}</span>
                <span className="shrink-0">{money(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-1 border-t border-line pt-3 text-sm">
            {order.deliveryFee > 0 && <div className="flex justify-between text-ink-2"><dt>Delivery</dt><dd>{money(order.deliveryFee)}</dd></div>}
            <div className="flex justify-between text-base font-semibold"><dt>Total · {order.payment === "cash" ? "cash" : "card"}</dt><dd>{money(order.total)}</dd></div>
          </dl>
          {order.channel === "delivery" && order.address && (
            <p className="mt-4 flex gap-2 rounded-xl bg-sand px-4 py-3 text-sm text-ink-2"><MapPin size={16} className="mt-0.5 shrink-0" />{order.address}</p>
          )}
          <p className="mt-4 flex items-center gap-2 text-[13px] text-ink-3"><Clock size={14} /> Ordered at {timeOf(order.createdAt)}</p>
        </section>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href={order.channel === "dine_in" && order.tableLabel ? "/" : "/order"} className="btn btn-ghost">Order something else</Link>
        </div>
      </main>
    </div>
  );
}
