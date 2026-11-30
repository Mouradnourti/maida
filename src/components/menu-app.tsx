"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useStored } from "@/lib/use-stored";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bike, Clock, Flame, Leaf, Minus, Plus, Search, ShoppingBag, Sparkles, Star, Store, Trash2, Utensils, X, ChevronLeft, Loader2,
} from "lucide-react";
import { DishArt } from "./dish-art";
import { cn, money } from "@/lib/format";
import type { Category, Channel, MenuItem, OptionGroup } from "@/lib/types";

interface CartLine {
  key: string;
  itemId: number;
  qty: number;
  choices: Record<string, string[]>;
  note: string;
}

interface Props {
  initialCategories: Category[];
  initialItems: MenuItem[];
  channel: Channel;
  table?: { code: string; label: string };
  delivery: { fee: number; freeFrom: number };
}

const EMPTY_CART: CartLine[] = [];

const TAG_STYLE: Record<string, { label: string; cls: string; Icon: typeof Leaf }> = {
  popular: { label: "Popular", cls: "bg-saffron-50 text-[#9a5a06]", Icon: Star },
  signature: { label: "Chef's pick", cls: "bg-terracotta-50 text-terracotta-600", Icon: Sparkles },
  vegetarian: { label: "Vegetarian", cls: "bg-olive-50 text-olive", Icon: Leaf },
  vegan: { label: "Vegan", cls: "bg-olive-50 text-olive", Icon: Leaf },
  spicy: { label: "Spicy", cls: "bg-red-50 text-red-700", Icon: Flame },
};

function unitPrice(item: MenuItem, choices: Record<string, string[]>): number {
  let p = item.price;
  for (const g of item.options) for (const label of choices[g.name] ?? []) p += g.choices.find((c) => c.label === label)?.price ?? 0;
  return p;
}

function defaultChoices(options: OptionGroup[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const g of options) out[g.name] = g.required ? [g.choices[0].label] : [];
  return out;
}

export function MenuApp({ initialCategories, initialItems, channel: initialChannel, table, delivery }: Props) {
  const router = useRouter();
  const [categories] = useState(initialCategories);
  const [items, setItems] = useState(initialItems);
  const [channel, setChannel] = useState<Channel>(initialChannel);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(initialCategories[0]?.slug ?? "");
  const [open, setOpen] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [step, setStep] = useState<"cart" | "details">("cart");
  const storageKey = `maida-cart-${table ? `table-${table.code}` : "online"}`;
  const [cart, setCart] = useStored<CartLine[]>(storageKey, EMPTY_CART);

  // Live menu: a dish marked sold out in the admin disappears from carts immediately
  useEffect(() => {
    const es = new EventSource("/api/menu/stream");
    es.onmessage = async (e) => {
      const data = JSON.parse(e.data);
      if (data.type !== "menu") return;
      const res = await fetch("/api/menu", { cache: "no-store" });
      if (res.ok) setItems((await res.json()).items);
    };
    return () => es.close();
  }, []);

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const catSlug = useMemo(() => new Map(categories.map((c) => [c.id, c.slug])), [categories]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => `${i.name} ${i.description} ${i.tags.join(" ")}`.toLowerCase().includes(q)) : items;
  }, [items, query]);

  const lines = cart.map((l) => ({ ...l, item: byId.get(l.itemId) })).filter((l) => l.item) as (CartLine & { item: MenuItem })[];
  const unavailable = lines.filter((l) => !l.item.available);
  const subtotal = lines.reduce((s, l) => s + unitPrice(l.item, l.choices) * l.qty, 0);
  const fee = channel === "delivery" && subtotal > 0 && subtotal < delivery.freeFrom ? delivery.fee : 0;
  const count = lines.reduce((s, l) => s + l.qty, 0);

  // Highlight the category in view
  useEffect(() => {
    const obs = new IntersectionObserver((entries) => {
      const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (top) setActive(top.target.id.replace("cat-", ""));
    }, { rootMargin: "-140px 0px -60% 0px" });
    document.querySelectorAll("[data-cat]").forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [visible]);

  const addToCart = useCallback((item: MenuItem, qty: number, choices: Record<string, string[]>, note: string) => {
    const key = `${item.id}|${JSON.stringify(choices)}|${note}`;
    setCart((c) => {
      const existing = c.find((l) => l.key === key);
      if (existing) return c.map((l) => (l.key === key ? { ...l, qty: Math.min(20, l.qty + qty) } : l));
      return [...c, { key, itemId: item.id, qty, choices, note }];
    });
  }, [setCart]);

  const changeQty = (key: string, delta: number) =>
    setCart((c) => c.flatMap((l) => (l.key !== key ? [l] : l.qty + delta <= 0 ? [] : [{ ...l, qty: Math.min(20, l.qty + delta) }])));

  const cartPanel = (
    <CartPanel
      channel={channel}
      setChannel={table ? undefined : setChannel}
      table={table}
      lines={lines}
      unavailable={unavailable.length}
      subtotal={subtotal}
      fee={fee}
      freeFrom={delivery.freeFrom}
      step={step}
      setStep={setStep}
      changeQty={changeQty}
      onClose={() => setCartOpen(false)}
      onPlaced={(token) => {
        setCart([]);
        router.push(`/track/${token}`);
      }}
    />
  );

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <header className="relative overflow-hidden bg-night text-white">
        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56'%3E%3Cpath d='M28 0 L36 20 L56 28 L36 36 L28 56 L20 36 L0 28 L20 20 Z' fill='white'/%3E%3C/svg%3E\")" }} />
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-terracotta/40 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 pb-8 pt-5 sm:px-6">
          <nav className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-white/80 hover:text-white">
              <ChevronLeft size={18} /> Dar Safran
            </Link>
            {table ? (
              <span className="chip bg-white/10 text-white ring-1 ring-white/20"><Utensils size={13} /> {table.label}</span>
            ) : (
              <div className="flex rounded-full bg-white/10 p-1 ring-1 ring-white/15">
                {(["delivery", "pickup"] as const).map((c) => (
                  <button key={c} onClick={() => setChannel(c)}
                    className={cn("flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition",
                      channel === c ? "bg-white text-ink" : "text-white/80 hover:text-white")}>
                    {c === "delivery" ? <Bike size={15} /> : <Store size={15} />}{c === "delivery" ? "Delivery" : "Pickup"}
                  </button>
                ))}
              </div>
            )}
          </nav>
          <div className="mt-8 max-w-2xl">
            <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-saffron">Moroccan kitchen · Casablanca</p>
            <h1 className="mt-2 font-display text-4xl font-semibold leading-tight sm:text-5xl">Dar Safran</h1>
            <p className="mt-3 text-white/70">
              {table ? `Welcome! Order from ${table.label} — we bring everything to you.` : "Slow-cooked tagines, hand-rolled couscous and fresh juices, ready when you are."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[13px]">
              <span className="chip bg-white/10 py-1 text-white/90"><Clock size={13} /> {channel === "delivery" ? "35–45 min" : channel === "pickup" ? "Ready in ~20 min" : "Served in ~20 min"}</span>
              {channel === "delivery" && <span className="chip bg-white/10 py-1 text-white/90"><Bike size={13} /> {money(delivery.fee)} · free from {money(delivery.freeFrom)}</span>}
              <span className="chip bg-white/10 py-1 text-white/90">Open 12:00 – 23:30</span>
            </div>
          </div>
        </div>
      </header>

      {/* Category bar */}
      <div className="sticky top-0 z-30 border-b border-line bg-cream/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <label className="relative hidden w-56 shrink-0 sm:block">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the menu" className="field h-10 rounded-full pl-9 text-sm" />
          </label>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {categories.map((c) => (
              <a key={c.id} href={`#cat-${c.slug}`}
                className={cn("whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-semibold transition",
                  active === c.slug ? "bg-ink text-white" : "text-ink-2 hover:bg-sand")}>
                {c.name}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-32 pt-6 sm:px-6 lg:grid-cols-[1fr_360px]">
        <main>
          <label className="relative mb-5 block sm:hidden">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the menu" className="field rounded-full pl-9" />
          </label>
          {categories.map((c) => {
            const list = visible.filter((i) => i.categoryId === c.id);
            if (!list.length) return null;
            return (
              <section key={c.id} id={`cat-${c.slug}`} data-cat className="scroll-mt-20 pb-8">
                <h2 className="mb-3 font-display text-2xl font-semibold">{c.name}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {list.map((item) => (
                    <button key={item.id} disabled={!item.available} onClick={() => setOpen(item)}
                      className="group card flex gap-4 overflow-hidden p-3 text-left transition hover:-translate-y-0.5 hover:shadow-lift disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0">
                      <div className="min-w-0 flex-1 py-1 pl-1">
                        <div className="flex flex-wrap gap-1">
                          {item.tags.slice(0, 2).map((t) => TAG_STYLE[t] && (
                            <span key={t} className={cn("chip text-[11px]", TAG_STYLE[t].cls)}>{TAG_STYLE[t].label}</span>
                          ))}
                        </div>
                        <h3 className="mt-1.5 font-semibold leading-snug">{item.name}</h3>
                        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-ink-2">{item.description}</p>
                        <p className="mt-2 font-semibold text-terracotta">
                          {item.available ? money(item.price) : <span className="text-ink-3">Sold out today</span>}
                        </p>
                      </div>
                      <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl">
                        <DishArt category={catSlug.get(item.categoryId) ?? ""} image={item.image} name={item.name} className="h-full w-full transition duration-300 group-hover:scale-105" iconSize={30} />
                        {item.available && (
                          <span className="absolute bottom-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-white text-ink shadow-soft">
                            <Plus size={17} />
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
          {!visible.length && <p className="py-16 text-center text-ink-2">No dish matches “{query}”.</p>}
        </main>

        <aside className="hidden lg:block">
          <div className="sticky top-20">{cartPanel}</div>
        </aside>
      </div>

      {/* Mobile cart bar */}
      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-4 lg:hidden">
          <button onClick={() => { setStep("cart"); setCartOpen(true); }} className="btn-primary btn h-14 w-full justify-between rounded-2xl px-5 text-[15px] animate-slide-up">
            <span className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-full bg-white/20 text-sm">{count}</span> View order</span>
            <span>{money(subtotal + fee)}</span>
          </button>
        </div>
      )}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-night/50 lg:hidden" onClick={() => setCartOpen(false)}>
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-cream animate-slide-up" onClick={(e) => e.stopPropagation()}>{cartPanel}</div>
        </div>
      )}

      {open && <ItemSheet item={open} category={catSlug.get(open.categoryId) ?? ""} onClose={() => setOpen(null)} onAdd={(q, ch, n) => { addToCart(open, q, ch, n); setOpen(null); }} />}
    </div>
  );
}

/* ------------------------------------------------------------------ item sheet */

function ItemSheet({ item, category, onClose, onAdd }: {
  item: MenuItem; category: string; onClose: () => void; onAdd: (qty: number, choices: Record<string, string[]>, note: string) => void;
}) {
  const [qty, setQty] = useState(1);
  const [choices, setChoices] = useState(() => defaultChoices(item.options));
  const [note, setNote] = useState("");
  const price = unitPrice(item, choices) * qty;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggle = (g: OptionGroup, label: string) =>
    setChoices((c) => {
      const cur = c[g.name] ?? [];
      if (!g.multi) return { ...c, [g.name]: [label] };
      return { ...c, [g.name]: cur.includes(label) ? cur.filter((x) => x !== label) : [...cur, label] };
    });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-night/50 sm:items-center sm:p-6" onClick={onClose} role="dialog" aria-modal="true" aria-label={item.name}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white sm:max-w-lg sm:rounded-3xl animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <div className="relative">
          <DishArt category={category} image={item.image} name={item.name} className="h-52 w-full" iconSize={56} />
          <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink shadow-soft"><X size={18} /></button>
        </div>
        <div className="p-6">
          <h2 className="font-display text-2xl font-semibold">{item.name}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{item.description}</p>
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-3"><Clock size={14} /> About {item.prepMinutes} min to prepare</p>

          {item.options.map((g) => (
            <fieldset key={g.name} className="mt-6">
              <legend className="mb-2 flex w-full items-center justify-between text-sm font-semibold">
                {g.name}
                <span className={cn("chip", g.required ? "bg-terracotta-50 text-terracotta-600" : "bg-sand text-ink-2")}>{g.required ? "Required" : "Optional"}</span>
              </legend>
              <div className="space-y-2">
                {g.choices.map((c) => {
                  const on = (choices[g.name] ?? []).includes(c.label);
                  return (
                    <label key={c.label} className={cn("flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 transition", on ? "border-terracotta bg-terracotta-50/50" : "border-line hover:border-ink-3")}>
                      <span className="flex items-center gap-3">
                        <input type={g.multi ? "checkbox" : "radio"} name={g.name} checked={on} onChange={() => toggle(g, c.label)} className="h-4 w-4 accent-terracotta" />
                        <span className="text-[15px]">{c.label}</span>
                      </span>
                      {c.price > 0 && <span className="text-sm text-ink-2">+{money(c.price)}</span>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <label className="mt-6 block">
            <span className="label">Note for the kitchen</span>
            <input value={note} onChange={(e) => setNote(e.target.value.slice(0, 120))} placeholder="e.g. no onions" className="field" />
          </label>

          <div className="mt-6 flex items-center gap-3">
            <div className="flex items-center rounded-full border border-line">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-11 w-11 place-items-center" aria-label="Fewer"><Minus size={16} /></button>
              <span className="w-6 text-center font-semibold">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(20, q + 1))} className="grid h-11 w-11 place-items-center" aria-label="More"><Plus size={16} /></button>
            </div>
            <button onClick={() => onAdd(qty, choices, note.trim())} className="btn btn-primary flex-1 justify-between">
              <span>Add to order</span><span>{money(price)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ cart & checkout */

function CartPanel(p: {
  channel: Channel; setChannel?: (c: Channel) => void; table?: { code: string; label: string };
  lines: (CartLine & { item: MenuItem })[]; unavailable: number; subtotal: number; fee: number; freeFrom: number;
  step: "cart" | "details"; setStep: (s: "cart" | "details") => void; changeQty: (key: string, d: number) => void;
  onClose: () => void; onPlaced: (token: string) => void;
}) {
  const [form, setForm] = useState(() => {
    const base = { name: "", phone: "", address: "", note: "", payment: "cash" as "cash" | "card" };
    if (typeof window === "undefined") return base;
    try { return { ...base, ...JSON.parse(localStorage.getItem("maida-customer") ?? "{}") }; } catch { return base; }
  });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const empty = p.lines.length === 0;

  async function place() {
    setError("");
    setSending(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: p.channel, tableCode: p.table?.code, customerName: form.name, phone: form.phone, address: form.address,
          note: form.note, payment: form.payment,
          lines: p.lines.map((l) => ({ itemId: l.itemId, qty: l.qty, choices: l.choices, note: l.note })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      try { localStorage.setItem("maida-customer", JSON.stringify({ name: form.name, phone: form.phone, address: form.address })); } catch { /* ignore */ }
      p.onPlaced(data.token);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setSending(false);
    }
  }

  const needsDetails = p.channel !== "dine_in";
  return (
    <div className="card overflow-hidden lg:shadow-lift">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          {p.step === "details" && <button onClick={() => p.setStep("cart")} aria-label="Back" className="-ml-1 text-ink-2"><ChevronLeft size={20} /></button>}
          {p.step === "cart" ? "Your order" : "Almost there"}
        </h2>
        <button onClick={p.onClose} className="text-ink-3 lg:hidden" aria-label="Close"><X size={20} /></button>
        {p.table && <span className="chip hidden bg-sand text-ink-2 lg:inline-flex"><Utensils size={12} /> {p.table.label}</span>}
      </div>

      {p.step === "cart" ? (
        <div className="p-5">
          {empty ? (
            <div className="py-10 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-sand text-ink-2"><ShoppingBag size={24} /></span>
              <p className="mt-3 font-semibold">Your order is empty</p>
              <p className="mt-1 text-sm text-ink-2">Tap a dish to add it.</p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {p.lines.map((l) => {
                const unit = unitPrice(l.item, l.choices);
                const opts = Object.values(l.choices).flat().join(", ");
                return (
                  <li key={l.key} className="flex gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className={cn("font-semibold leading-snug", !l.item.available && "text-ink-3 line-through")}>{l.item.name}</p>
                      {opts && <p className="text-[13px] text-ink-2">{opts}</p>}
                      {l.note && <p className="text-[13px] italic text-ink-3">“{l.note}”</p>}
                      {!l.item.available && <p className="text-[13px] font-semibold text-terracotta">Just sold out — please remove it</p>}
                      <p className="mt-1 text-sm font-semibold">{money(unit * l.qty)}</p>
                    </div>
                    <div className="flex h-9 items-center self-center rounded-full border border-line">
                      <button onClick={() => p.changeQty(l.key, -1)} className="grid h-9 w-9 place-items-center text-ink-2" aria-label="Remove one">
                        {l.qty === 1 ? <Trash2 size={15} /> : <Minus size={15} />}
                      </button>
                      <span className="w-5 text-center text-sm font-semibold">{l.qty}</span>
                      <button onClick={() => p.changeQty(l.key, 1)} className="grid h-9 w-9 place-items-center text-ink-2" aria-label="Add one"><Plus size={15} /></button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {!empty && (
            <>
              <dl className="mt-3 space-y-1.5 border-t border-line pt-4 text-sm">
                <div className="flex justify-between text-ink-2"><dt>Subtotal</dt><dd>{money(p.subtotal)}</dd></div>
                {p.channel === "delivery" && (
                  <div className="flex justify-between text-ink-2"><dt>Delivery</dt><dd>{p.fee ? money(p.fee) : "Free"}</dd></div>
                )}
                {p.channel === "delivery" && p.fee > 0 && (
                  <p className="rounded-lg bg-olive-50 px-3 py-2 text-[13px] text-olive">Add {money(p.freeFrom - p.subtotal)} more for free delivery</p>
                )}
                <div className="flex justify-between pt-1 text-base font-semibold"><dt>Total</dt><dd>{money(p.subtotal + p.fee)}</dd></div>
              </dl>
              <button disabled={p.unavailable > 0} onClick={() => p.setStep("details")} className="btn btn-primary mt-4 w-full">
                {needsDetails ? "Continue" : "Review & send to kitchen"}
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4 p-5">
          {p.setChannel && (
            <div className="grid grid-cols-2 gap-2">
              {(["delivery", "pickup"] as const).map((c) => (
                <button key={c} onClick={() => p.setChannel?.(c)}
                  className={cn("flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition", p.channel === c ? "border-terracotta bg-terracotta-50 text-terracotta-600" : "border-line text-ink-2")}>
                  {c === "delivery" ? <Bike size={16} /> : <Store size={16} />}{c === "delivery" ? "Delivery" : "Pickup"}
                </button>
              ))}
            </div>
          )}
          {needsDetails && (
            <>
              <label className="block"><span className="label">Name</span>
                <input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" placeholder="Your name" /></label>
              <label className="block"><span className="label">Phone</span>
                <input className="field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" inputMode="tel" placeholder="06 12 34 56 78" /></label>
              {p.channel === "delivery" && (
                <label className="block"><span className="label">Delivery address</span>
                  <textarea className="field" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} autoComplete="street-address" placeholder="Street, building, floor — Casablanca" /></label>
              )}
            </>
          )}
          <div>
            <span className="label">Payment</span>
            <div className="grid grid-cols-2 gap-2">
              {(["cash", "card"] as const).map((m) => (
                <button key={m} onClick={() => setForm({ ...form, payment: m })}
                  className={cn("rounded-xl border py-2.5 text-sm font-semibold transition", form.payment === m ? "border-ink bg-ink text-white" : "border-line text-ink-2")}>
                  {m === "cash" ? "Cash" : "Card"}{p.channel === "delivery" ? " on delivery" : p.channel === "pickup" ? " at pickup" : " at the table"}
                </button>
              ))}
            </div>
          </div>
          <label className="block"><span className="label">Note for the restaurant <span className="font-normal text-ink-3">(optional)</span></span>
            <input className="field" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder={p.channel === "dine_in" ? "e.g. bring the tea with the mains" : "e.g. call when outside"} /></label>
          {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">{error}</p>}
          <button onClick={place} disabled={sending || empty} className="btn btn-primary w-full justify-between">
            <span className="flex items-center gap-2">{sending && <Loader2 size={16} className="animate-spin" />} Place order</span>
            <span>{money(p.subtotal + p.fee)}</span>
          </button>
          <p className="text-center text-xs text-ink-3">You’ll follow your order live on the next screen.</p>
        </div>
      )}
    </div>
  );
}
