"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { getSession, login, logout } from "@/lib/auth";
import { db } from "@/lib/db";
import { seedDatabase } from "@/lib/seed";
import { deleteItem, OrderError, saveItem, setItemAvailability, setOrderStatus } from "@/lib/orders";
import type { OrderStatus, Role } from "@/lib/types";

export type ActionState = { error?: string; ok?: string; values?: Record<string, string | string[]> } | undefined;

async function staff(roles: Role[] = ["admin", "kitchen"]) {
  const s = await getSession();
  if (!s || !roles.includes(s.role)) throw new OrderError("You are not allowed to do this.");
  return s;
}

function safeNext(next: string, role: Role): string {
  const fallback = role === "admin" ? "/admin" : "/kitchen";
  if (!next.startsWith("/") || next.startsWith("//")) return fallback;
  if (role === "kitchen" && next.startsWith("/admin")) return "/kitchen";
  return next;
}

export async function loginAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const session = await login(String(form.get("email") ?? ""), String(form.get("password") ?? ""));
  if (!session) return { error: "Wrong email or password.", values: { email: String(form.get("email") ?? "") } };
  redirect(safeNext(String(form.get("next") ?? ""), session.role));
}

export async function logoutAction() {
  await logout();
  redirect("/login");
}

export async function setStatusAction(orderId: number, status: OrderStatus): Promise<ActionState> {
  try {
    await staff();
    setOrderStatus(orderId, status);
    refresh();
    return { ok: "Updated" };
  } catch (e) {
    return { error: e instanceof OrderError ? e.message : "Could not update the order." };
  }
}

export async function toggleAvailabilityAction(itemId: number, available: boolean): Promise<ActionState> {
  try {
    await staff();
    setItemAvailability(itemId, available);
    refresh();
    return { ok: available ? "Back on the menu" : "Marked as sold out" };
  } catch (e) {
    return { error: e instanceof OrderError ? e.message : "Could not update the dish." };
  }
}

export async function saveItemAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  try {
    await staff(["admin"]);
    const id = Number(form.get("id") ?? 0) || undefined;
    saveItem({
      name: String(form.get("name") ?? ""),
      description: String(form.get("description") ?? ""),
      price: String(form.get("price") ?? ""),
      categoryId: Number(form.get("categoryId")),
      prepMinutes: Number(form.get("prepMinutes")),
      tags: form.getAll("tags").map(String),
    }, id);
    refresh();
    return { ok: id ? "Dish updated" : "Dish added to the menu" };
  } catch (e) {
    return {
      error: e instanceof OrderError ? e.message : "Could not save the dish.",
      values: {
        name: String(form.get("name") ?? ""), description: String(form.get("description") ?? ""), price: String(form.get("price") ?? ""),
        categoryId: String(form.get("categoryId") ?? ""), prepMinutes: String(form.get("prepMinutes") ?? ""), tags: form.getAll("tags").map(String),
      },
    };
  }
}

export async function deleteItemAction(itemId: number): Promise<ActionState> {
  try {
    await staff(["admin"]);
    deleteItem(itemId);
    refresh();
    return { ok: "Dish removed" };
  } catch (e) {
    return { error: e instanceof OrderError ? e.message : "Could not remove the dish." };
  }
}

/** Restores the demo data (menu, tables and 30 days of orders) relative to now. */
export async function resetDemoAction(): Promise<ActionState> {
  try {
    await staff(["admin"]);
    seedDatabase(db());
    refresh();
    return { ok: "Demo data restored" };
  } catch (e) {
    return { error: e instanceof OrderError ? e.message : "Could not reset the demo." };
  }
}
