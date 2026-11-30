import { randomBytes } from "node:crypto";
import { db, getSetting, transaction } from "./db";
import { mapItem } from "./data";
import { publish } from "./events";
import type { Channel, OrderStatus, PlaceOrderInput } from "./types";

/*
 * Write operations for orders. The server recomputes every price from the menu:
 * the browser only sends item ids, quantities and option labels.
 */

export class OrderError extends Error {}

const PHONE = /^(\+212|0)[5-7]\d{8}$/;
const MAX_QTY = 20;

export function placeOrder(input: PlaceOrderInput): { id: number; number: string; token: string } {
  const channel = input.channel;
  if (!["dine_in", "pickup", "delivery"].includes(channel)) throw new OrderError("Choose dine-in, pickup or delivery.");
  if (!Array.isArray(input.lines) || input.lines.length === 0) throw new OrderError("Your cart is empty.");
  if (input.lines.length > 30) throw new OrderError("Too many lines in one order.");

  const conn = db();
  let tableId: number | null = null;
  const name = (input.customerName ?? "").trim().slice(0, 60);
  const phone = (input.phone ?? "").replace(/[\s.-]/g, "");
  const address = (input.address ?? "").trim().slice(0, 200);
  if (channel === "dine_in") {
    const t = conn.prepare("SELECT id FROM tables WHERE code = ? COLLATE NOCASE").get(input.tableCode ?? "") as { id: number } | undefined;
    if (!t) throw new OrderError("Unknown table — please scan the QR code on your table again.");
    tableId = Number(t.id);
  } else {
    if (name.length < 2) throw new OrderError("Please enter your name.");
    if (!PHONE.test(phone)) throw new OrderError("Please enter a valid Moroccan phone number (e.g. 0612345678).");
    if (channel === "delivery" && address.length < 6) throw new OrderError("Please enter your delivery address.");
  }

  const lines = input.lines.map((l) => {
    const row = conn.prepare("SELECT * FROM items WHERE id = ?").get(Number(l.itemId));
    if (!row) throw new OrderError("An item in your cart no longer exists.");
    const item = mapItem(row as Record<string, unknown>);
    if (!item.available) throw new OrderError(`Sorry, “${item.name}” is sold out right now.`);
    const qty = Math.floor(Number(l.qty));
    if (!(qty >= 1 && qty <= MAX_QTY)) throw new OrderError(`Quantity for “${item.name}” must be between 1 and ${MAX_QTY}.`);
    let unit = item.price;
    const labels: string[] = [];
    const choices = l.choices ?? {};
    for (const group of item.options) {
      const picked = Array.isArray(choices[group.name]) ? choices[group.name] : [];
      if (group.required && picked.length !== 1) throw new OrderError(`Choose a ${group.name.toLowerCase()} for “${item.name}”.`);
      if (!group.multi && picked.length > 1) throw new OrderError(`Only one ${group.name.toLowerCase()} for “${item.name}”.`);
      for (const label of picked) {
        const c = group.choices.find((x) => x.label === label);
        if (!c) throw new OrderError(`Invalid option for “${item.name}”.`);
        unit += c.price;
        labels.push(label);
      }
    }
    for (const key of Object.keys(choices)) {
      if (!item.options.some((g) => g.name === key)) throw new OrderError(`Invalid option for “${item.name}”.`);
    }
    return { item, qty, unit, options: labels.join(", "), note: (l.note ?? "").trim().slice(0, 120) };
  });

  const subtotal = lines.reduce((s, l) => s + l.unit * l.qty, 0);
  const fee = channel === "delivery" && subtotal < Number(getSetting("free_delivery_from", "20000")) ? Number(getSetting("delivery_fee", "1500")) : 0;
  const token = randomBytes(9).toString("base64url");

  const created = transaction(() => {
    const last = conn.prepare("SELECT MAX(CAST(SUBSTR(number, 2) AS INTEGER)) AS n FROM orders").get() as { n: number | null };
    const number = `#${(last.n ?? 1000) + 1}`;
    const res = conn.prepare(`INSERT INTO orders (number, token, channel, table_id, customer_name, phone, address, note, payment, status, subtotal, delivery_fee, total, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?, ?)`).run(
      number, token, channel, tableId, name, channel === "dine_in" ? "" : phone, channel === "delivery" ? address : "",
      (input.note ?? "").trim().slice(0, 200), input.payment === "card" ? "card" : "cash", subtotal, fee, subtotal + fee, new Date().toISOString(),
    );
    const id = Number(res.lastInsertRowid);
    const ins = conn.prepare("INSERT INTO order_lines (order_id, item_id, name, unit_price, qty, options, note, line_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    for (const l of lines) ins.run(id, l.item.id, l.item.name, l.unit, l.qty, l.options, l.note, l.unit * l.qty);
    return { id, number };
  });
  publish({ type: "created", orderId: created.id, token, status: "new" });
  return { ...created, token };
}

/** Allowed next steps of the kitchen workflow. Delivery orders go out before they are completed. */
export function nextStatuses(status: OrderStatus, channel: Channel): OrderStatus[] {
  switch (status) {
    case "new": return ["preparing", "cancelled"];
    case "preparing": return ["ready", "cancelled"];
    case "ready": return channel === "delivery" ? ["out_for_delivery"] : ["completed"];
    case "out_for_delivery": return ["completed"];
    default: return [];
  }
}

export function setOrderStatus(id: number, to: OrderStatus): void {
  const conn = db();
  const result = transaction(() => {
    const o = conn.prepare("SELECT id, token, status, channel FROM orders WHERE id = ?").get(id) as
      { id: number; token: string; status: OrderStatus; channel: Channel } | undefined;
    if (!o) throw new OrderError("Order not found.");
    if (!nextStatuses(o.status, o.channel).includes(to)) throw new OrderError(`Cannot move this order from ${o.status} to ${to}.`);
    const now = new Date().toISOString();
    const stamp = to === "preparing" ? "accepted_at" : to === "ready" ? "ready_at" : to === "completed" || to === "cancelled" ? "completed_at" : null;
    conn.prepare(`UPDATE orders SET status = ?${stamp ? `, ${stamp} = ?` : ""} WHERE id = ?`).run(...(stamp ? [to, now, id] : [to, id]));
    return o.token;
  });
  publish({ type: "status", orderId: id, token: result, status: to });
}

/* ---------------------------------------------------------------- menu management */

export function setItemAvailability(id: number, available: boolean): void {
  const r = db().prepare("UPDATE items SET available = ? WHERE id = ?").run(available ? 1 : 0, id);
  if (r.changes === 0) throw new OrderError("Dish not found.");
  publish({ type: "menu" });
}

export interface ItemInput {
  name: string;
  description: string;
  price: string; // "95.00"
  categoryId: number;
  prepMinutes: number;
  tags: string[];
}

export function saveItem(input: ItemInput, id?: number): number {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 60) throw new OrderError("The dish name must be 2 to 60 characters.");
  const price = Math.round(Number(String(input.price).replace(",", ".")) * 100);
  if (!Number.isFinite(price) || price <= 0 || price > 500000) throw new OrderError("Enter a price between 0.01 and 5000 MAD.");
  const prep = Math.floor(Number(input.prepMinutes));
  if (!(prep >= 1 && prep <= 120)) throw new OrderError("Preparation time must be between 1 and 120 minutes.");
  const cat = db().prepare("SELECT id FROM categories WHERE id = ?").get(Number(input.categoryId));
  if (!cat) throw new OrderError("Choose a category.");
  const allowed = ["vegetarian", "vegan", "spicy", "popular", "signature"];
  const tags = JSON.stringify(input.tags.filter((t) => allowed.includes(t)));
  const desc = input.description.trim().slice(0, 240);
  if (id) {
    const r = db().prepare("UPDATE items SET name = ?, description = ?, price = ?, category_id = ?, prep_minutes = ?, tags = ? WHERE id = ?")
      .run(name, desc, price, Number(input.categoryId), prep, tags, id);
    if (r.changes === 0) throw new OrderError("Dish not found.");
    publish({ type: "menu" });
    return id;
  }
  const sort = (db().prepare("SELECT COALESCE(MAX(sort), 0) + 1 AS s FROM items WHERE category_id = ?").get(Number(input.categoryId)) as { s: number }).s;
  const res = db().prepare("INSERT INTO items (category_id, name, description, price, image, tags, options, available, prep_minutes, sort) VALUES (?, ?, ?, ?, NULL, ?, '[]', 1, ?, ?)")
    .run(Number(input.categoryId), name, desc, price, tags, prep, sort);
  publish({ type: "menu" });
  return Number(res.lastInsertRowid);
}

export function deleteItem(id: number): void {
  // Past orders keep their own copy of the name and price, so a dish can be removed safely.
  const r = db().prepare("DELETE FROM items WHERE id = ?").run(id);
  if (r.changes === 0) throw new OrderError("Dish not found.");
  publish({ type: "menu" });
}
