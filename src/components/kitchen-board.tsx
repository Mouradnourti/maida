"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, BellOff, Bike, ChefHat, LayoutDashboard, LogOut, MessageSquareText, Store, Utensils, X } from "lucide-react";
import { logoutAction } from "@/app/actions";
import { cn, completedLabel, minutesSince, timeOf } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";

const COLUMNS: { status: OrderStatus; title: string; hint: string; dot: string }[] = [
  { status: "new", title: "New", hint: "Accept to start cooking", dot: "bg-saffron" },
  { status: "preparing", title: "Cooking", hint: "Mark ready when plated", dot: "bg-orange-500" },
  { status: "ready", title: "Ready", hint: "Serve, hand over or dispatch", dot: "bg-emerald-400" },
  { status: "out_for_delivery", title: "On the road", hint: "Delivery riders", dot: "bg-sky-400" },
];

function nextAction(o: Order): { to: OrderStatus; label: string } | null {
  if (o.status === "new") return { to: "preparing", label: "Accept" };
  if (o.status === "preparing") return { to: "ready", label: "Ready" };
  if (o.status === "ready") return o.channel === "delivery" ? { to: "out_for_delivery", label: "Dispatch" } : { to: "completed", label: completedLabel(o.channel) };
  if (o.status === "out_for_delivery") return { to: "completed", label: "Delivered" };
  return null;
}

function chime() {
  try {
    const ctx = new AudioContext();
    [880, 1320].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = f;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const t = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  } catch { /* audio unavailable */ }
}

export function KitchenBoard({ initial, initialNow, staffName, isAdmin }: { initial: Order[]; initialNow: number; staffName: string; isAdmin: boolean }) {
  const [orders, setOrders] = useState(initial);
  const [now, setNow] = useState(initialNow);
  const [live, setLive] = useState(false);
  const [sound, setSound] = useState(true);
  const [fresh, setFresh] = useState<Set<number>>(new Set());
  const [error, setError] = useState("");
  const soundRef = useRef(sound);
  useEffect(() => { soundRef.current = sound; }, [sound]);

  const reload = useCallback(async () => {
    const res = await fetch("/api/kitchen/orders", { cache: "no-store" });
    if (res.ok) setOrders(await res.json());
  }, []);

  useEffect(() => {
    const es = new EventSource("/api/kitchen/stream");
    es.onopen = () => setLive(true);
    es.onerror = () => setLive(false);
    es.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.type === "created") {
        if (soundRef.current) chime();
        setFresh((s) => new Set(s).add(data.orderId));
        setTimeout(() => setFresh((s) => { const n = new Set(s); n.delete(data.orderId); return n; }), 8000);
      }
      if (data.type === "created" || data.type === "status") reload();
    };
    const tick = setInterval(() => setNow(Date.now()), 15000);
    return () => { es.close(); clearInterval(tick); };
  }, [reload]);

  async function move(o: Order, to: OrderStatus) {
    setError("");
    setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, status: to } : x)).filter((x) => x.status !== "completed" && x.status !== "cancelled"));
    const res = await fetch(`/api/kitchen/orders/${o.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: to }) });
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error ?? "Could not update the order.");
      reload();
    }
  }

  const clock = new Date(now).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" });
  const counts = Object.fromEntries(COLUMNS.map((c) => [c.status, orders.filter((o) => o.status === c.status).length]));

  return (
    <div className="flex min-h-screen flex-col text-white">
      <header className="flex flex-wrap items-center gap-4 border-b border-white/10 bg-night-2 px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-terracotta"><ChefHat size={20} /></span>
          <div>
            <p className="font-display text-lg font-semibold leading-tight">Kitchen</p>
            <p className="text-xs text-white/50">Dar Safran · {staffName}</p>
          </div>
        </div>
        <div className="ml-2 hidden items-center gap-5 md:flex">
          {COLUMNS.map((c) => (
            <span key={c.status} className="flex items-center gap-2 text-sm text-white/70"><i className={cn("h-2 w-2 rounded-full", c.dot)} />{c.title} <b className="text-white">{counts[c.status]}</b></span>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-xs text-white/70">
            <span className={cn("h-2 w-2 rounded-full", live ? "bg-emerald-400 shadow-[0_0_0_3px_rgb(52_211_153/0.25)]" : "bg-white/30")} />{live ? "Live" : "Reconnecting"}
          </span>
          <span className="font-display text-2xl font-semibold tabular-nums">{clock}</span>
          <button onClick={() => setSound((s) => !s)} className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 text-white/70 hover:bg-white/10" aria-label={sound ? "Mute new-order sound" : "Turn sound on"}>
            {sound ? <Bell size={18} /> : <BellOff size={18} />}
          </button>
          {isAdmin && <Link href="/admin" className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 text-white/70 hover:bg-white/10" aria-label="Dashboard"><LayoutDashboard size={18} /></Link>}
          <form action={logoutAction}><button className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 text-white/70 hover:bg-white/10" aria-label="Log out"><LogOut size={18} /></button></form>
        </div>
      </header>
      {error && <p className="bg-red-600/90 px-5 py-2 text-sm">{error}</p>}

      <div className="grid flex-1 gap-4 overflow-x-auto p-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const list = orders.filter((o) => o.status === col.status);
          return (
            <section key={col.status} className="flex min-w-0 flex-col rounded-2xl bg-white/[0.03] ring-1 ring-white/5">
              <div className="flex items-center justify-between px-4 py-3">
                <h2 className="flex items-center gap-2 font-semibold"><i className={cn("h-2.5 w-2.5 rounded-full", col.dot)} />{col.title}</h2>
                <span className="text-xs text-white/40">{col.hint}</span>
              </div>
              <div className="flex-1 space-y-3 px-3 pb-3">
                {list.length === 0 && <p className="rounded-xl border border-dashed border-white/10 py-10 text-center text-sm text-white/30">Nothing here</p>}
                {list.map((o) => {
                  const age = minutesSince(o.createdAt, now);
                  const late = col.status !== "out_for_delivery" && age >= 25;
                  const warn = col.status !== "out_for_delivery" && age >= 15;
                  const act = nextAction(o);
                  return (
                    <article key={o.id} className={cn("overflow-hidden rounded-xl bg-night-3 ring-1 ring-white/10 animate-pop", fresh.has(o.id) && "animate-flash ring-saffron")}>
                      <div className={cn("flex items-center justify-between px-4 py-2.5", late ? "bg-red-600" : warn ? "bg-amber-600/80" : "bg-white/5")}>
                        <span className="font-display text-xl font-semibold">{o.number}</span>
                        <span className="text-sm font-semibold tabular-nums">{age} min</span>
                      </div>
                      <div className="px-4 py-3">
                        <p className="flex items-center gap-2 text-sm text-white/70">
                          {o.channel === "dine_in" ? <Utensils size={14} /> : o.channel === "pickup" ? <Store size={14} /> : <Bike size={14} />}
                          <span className="font-semibold text-white">{o.channel === "dine_in" ? o.tableLabel : o.customerName}</span>
                          <span className="text-white/40">· {o.channel === "dine_in" ? "Dine-in" : o.channel === "pickup" ? "Pickup" : "Delivery"} · {timeOf(o.createdAt)}</span>
                        </p>
                        <ul className="mt-2.5 space-y-1.5">
                          {o.lines.map((l) => (
                            <li key={l.id} className="text-[15px] leading-snug">
                              <span className="mr-1.5 inline-grid h-6 min-w-6 place-items-center rounded-md bg-white/10 px-1 text-sm font-bold">{l.qty}</span>
                              {l.name}
                              {l.options && <span className="block pl-8 text-[13px] text-saffron">{l.options}</span>}
                              {l.note && <span className="block pl-8 text-[13px] italic text-orange-300">“{l.note}”</span>}
                            </li>
                          ))}
                        </ul>
                        {o.note && <p className="mt-3 flex gap-2 rounded-lg bg-saffron/15 px-3 py-2 text-[13px] text-saffron"><MessageSquareText size={14} className="mt-0.5 shrink-0" />{o.note}</p>}
                      </div>
                      {act && (
                        <div className="flex gap-2 px-3 pb-3">
                          {o.status === "new" && (
                            <button onClick={() => confirm(`Reject order ${o.number}?`) && move(o, "cancelled")} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-white/5 text-white/60 hover:bg-red-600 hover:text-white" aria-label="Reject"><X size={18} /></button>
                          )}
                          <button onClick={() => move(o, act.to)}
                            className={cn("h-11 flex-1 rounded-lg text-sm font-bold transition active:scale-[0.98]",
                              o.status === "new" ? "bg-saffron text-night hover:brightness-110" : o.status === "preparing" ? "bg-emerald-500 text-night hover:brightness-110" : "bg-white text-night hover:bg-white/90")}>
                            {act.label}
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
