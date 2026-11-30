"use client";

import { useActionState, useEffect, useMemo, useOptimistic, useState, useTransition } from "react";
import { Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { deleteItemAction, saveItemAction, toggleAvailabilityAction } from "@/app/actions";
import { DishArt } from "./dish-art";
import { cn, money } from "@/lib/format";
import type { Category, MenuItem } from "@/lib/types";

const TAGS = ["popular", "signature", "vegetarian", "vegan", "spicy"];

export function MenuManager({ categories, items }: { categories: Category[]; items: MenuItem[] }) {
  const [editing, setEditing] = useState<MenuItem | "new" | null>(null);
  const [q, setQ] = useState("");
  const [optimistic, setOptimistic] = useOptimistic(items, (state, change: { id: number; available: boolean }) =>
    state.map((i) => (i.id === change.id ? { ...i, available: change.available } : i)));
  const [, start] = useTransition();
  const soldOut = optimistic.filter((i) => !i.available).length;
  const slug = useMemo(() => new Map(categories.map((c) => [c.id, c.slug])), [categories]);
  const shown = optimistic.filter((i) => `${i.name} ${i.description}`.toLowerCase().includes(q.toLowerCase()));

  const toggle = (item: MenuItem) =>
    start(async () => {
      setOptimistic({ id: item.id, available: !item.available });
      await toggleAvailabilityAction(item.id, !item.available);
    });

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Menu</h1>
          <p className="text-ink-2">{optimistic.length} dishes · {soldOut ? <span className="font-semibold text-terracotta">{soldOut} sold out</span> : "everything available"} · changes appear instantly on customers’ phones</p>
        </div>
        <div className="flex gap-2">
          <label className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a dish" className="field h-11 w-52 rounded-full pl-10 text-sm" />
          </label>
          <button onClick={() => setEditing("new")} className="btn btn-primary"><Plus size={17} /> Add a dish</button>
        </div>
      </div>

      <div className="space-y-6">
        {categories.map((c) => {
          const list = shown.filter((i) => i.categoryId === c.id);
          if (!list.length) return null;
          return (
            <section key={c.id} className="card overflow-hidden">
              <h2 className="border-b border-line bg-sand/40 px-5 py-3 font-display text-lg font-semibold">{c.name} <span className="text-sm font-normal text-ink-3">· {list.length}</span></h2>
              <ul className="divide-y divide-line">
                {list.map((item) => (
                  <li key={item.id} className={cn("flex items-center gap-4 px-5 py-3", !item.available && "bg-cream/70")}>
                    <DishArt category={slug.get(item.categoryId) ?? ""} image={item.image} name={item.name} className={cn("h-14 w-14 shrink-0 rounded-xl", !item.available && "grayscale")} iconSize={20} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{item.name}</p>
                      <p className="truncate text-sm text-ink-3">{item.description}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {item.tags.map((t) => <span key={t} className="chip bg-sand text-[11px] text-ink-2">{t}</span>)}
                        {item.options.length > 0 && <span className="chip bg-sand text-[11px] text-ink-2">{item.options.map((o) => o.name).join(" · ")}</span>}
                      </div>
                    </div>
                    <p className="w-28 whitespace-nowrap text-right font-semibold tabular-nums">{money(item.price)}</p>
                    <button onClick={() => toggle(item)} role="switch" aria-checked={item.available} aria-label={`${item.name} available`}
                      className="flex w-32 items-center justify-end gap-2.5 text-sm font-semibold">
                      <span className={item.available ? "text-olive" : "text-terracotta"}>{item.available ? "Available" : "Sold out"}</span>
                      <span className={cn("relative h-6 w-11 rounded-full transition", item.available ? "bg-olive" : "bg-line")}>
                        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", item.available ? "left-[22px]" : "left-0.5")} />
                      </span>
                    </button>
                    <button onClick={() => setEditing(item)} className="grid h-9 w-9 place-items-center rounded-lg text-ink-2 hover:bg-sand" aria-label={`Edit ${item.name}`}><Pencil size={16} /></button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {editing && <ItemDialog key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} categories={categories} onClose={() => setEditing(null)} />}
    </>
  );
}

function ItemDialog({ item, categories, onClose }: { item: MenuItem | null; categories: Category[]; onClose: () => void }) {
  const [state, action, pending] = useActionState(saveItemAction, undefined);
  const [deleting, startDelete] = useTransition();
  const [delError, setDelError] = useState("");
  useEffect(() => { if (state?.ok) onClose(); }, [state, onClose]);
  // After a failed save, keep what was typed (React resets uncontrolled forms after an action)
  const v = state?.values;
  const val = (k: string, fallback: string | number | undefined) => (v && typeof v[k] === "string" ? (v[k] as string) : fallback);
  const tagOn = (t: string) => (v ? (v.tags as string[]).includes(t) : item?.tags.includes(t));

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-night/50 p-4" onClick={onClose}>
      <form action={action} onClick={(e) => e.stopPropagation()} className="max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-lift animate-pop">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold">{item ? "Edit dish" : "New dish"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-ink-3"><X size={20} /></button>
        </div>
        {item && <input type="hidden" name="id" value={item.id} />}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="label">Name</span><input name="name" required defaultValue={val("name", item?.name)} className="field" /></label>
          <label className="sm:col-span-2"><span className="label">Description</span><textarea name="description" rows={2} defaultValue={val("description", item?.description)} className="field" /></label>
          <label><span className="label">Price (MAD)</span><input name="price" required inputMode="decimal" defaultValue={val("price", item ? (item.price / 100).toFixed(2) : "")} className="field" /></label>
          <label><span className="label">Prep time (min)</span><input name="prepMinutes" type="number" min={1} max={120} required defaultValue={val("prepMinutes", item?.prepMinutes ?? 10)} className="field" /></label>
          <label className="sm:col-span-2"><span className="label">Category</span>
            <select name="categoryId" defaultValue={val("categoryId", item?.categoryId ?? categories[0]?.id)} className="field">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <fieldset className="sm:col-span-2">
            <legend className="label">Labels</legend>
            <div className="flex flex-wrap gap-2">
              {TAGS.map((t) => (
                <label key={t} className="cursor-pointer">
                  <input type="checkbox" name="tags" value={t} defaultChecked={tagOn(t)} className="peer sr-only" />
                  <span className="chip border border-line bg-white py-1.5 text-ink-2 peer-checked:border-terracotta peer-checked:bg-terracotta-50 peer-checked:text-terracotta-600">{t}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        {(state?.error || delError) && <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">{state?.error ?? delError}</p>}
        <div className="mt-6 flex items-center gap-2">
          {item && (
            <button type="button" disabled={deleting}
              onClick={() => confirm(`Remove “${item.name}” from the menu? Past orders keep their copy.`) &&
                startDelete(async () => { const r = await deleteItemAction(item.id); if (r?.error) setDelError(r.error); else onClose(); })}
              className="btn btn-ghost text-red-700"><Trash2 size={16} /> Remove</button>
          )}
          <button type="button" onClick={onClose} className="btn btn-ghost ml-auto">Cancel</button>
          <button disabled={pending} className="btn btn-primary">{pending && <Loader2 size={16} className="animate-spin" />}{item ? "Save" : "Add dish"}</button>
        </div>
      </form>
    </div>
  );
}
