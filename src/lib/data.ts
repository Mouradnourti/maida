import { connection } from "next/server";
import { db, getSetting } from "./db";
import { tzOffsetMs } from "./format";
import type { Category, DiningTable, MenuItem, Order, OrderLine, OrderStatus } from "./types";

/*
 * Read queries. Every exported reader awaits connection() first: node:sqlite is synchronous,
 * so without it Next.js would run the query once at build time and serve stale data.
 */

type Row = Record<string, unknown>;

export function mapItem(r: Row): MenuItem {
  return {
    id: Number(r.id), categoryId: Number(r.category_id), name: String(r.name), description: String(r.description),
    price: Number(r.price), image: r.image ? String(r.image) : null, tags: JSON.parse(String(r.tags)),
    options: JSON.parse(String(r.options)), available: Number(r.available) === 1, prepMinutes: Number(r.prep_minutes),
  };
}

function mapOrder(r: Row, lines: OrderLine[] = []): Order {
  return {
    id: Number(r.id), number: String(r.number), token: String(r.token), channel: r.channel as Order["channel"],
    tableId: r.table_id == null ? null : Number(r.table_id), tableLabel: r.table_label == null ? null : String(r.table_label),
    customerName: String(r.customer_name), phone: String(r.phone), address: String(r.address), note: String(r.note),
    payment: r.payment as Order["payment"], status: r.status as OrderStatus, subtotal: Number(r.subtotal),
    deliveryFee: Number(r.delivery_fee), total: Number(r.total), createdAt: String(r.created_at),
    acceptedAt: r.accepted_at ? String(r.accepted_at) : null, readyAt: r.ready_at ? String(r.ready_at) : null,
    completedAt: r.completed_at ? String(r.completed_at) : null, lines,
  };
}

function mapLine(r: Row): OrderLine {
  return {
    id: Number(r.id), itemId: r.item_id == null ? null : Number(r.item_id), name: String(r.name), unitPrice: Number(r.unit_price),
    qty: Number(r.qty), options: String(r.options), note: String(r.note), lineTotal: Number(r.line_total),
  };
}

const ORDER_SELECT = "SELECT o.*, t.label AS table_label FROM orders o LEFT JOIN tables t ON t.id = o.table_id";

function withLines(rows: Row[]): Order[] {
  if (!rows.length) return [];
  const ids = rows.map((r) => Number(r.id));
  const lines = db().prepare(`SELECT * FROM order_lines WHERE order_id IN (${ids.map(() => "?").join(",")}) ORDER BY id`).all(...ids) as Row[];
  const byOrder = new Map<number, OrderLine[]>();
  for (const l of lines) {
    const k = Number(l.order_id);
    if (!byOrder.has(k)) byOrder.set(k, []);
    byOrder.get(k)!.push(mapLine(l));
  }
  return rows.map((r) => mapOrder(r, byOrder.get(Number(r.id)) ?? []));
}

/* ---------------------------------------------------------------- menu */

export async function getMenu(): Promise<{ categories: Category[]; items: MenuItem[] }> {
  await connection();
  const categories = (db().prepare("SELECT * FROM categories ORDER BY sort").all() as Row[]).map((r) => ({
    id: Number(r.id), name: String(r.name), slug: String(r.slug), sort: Number(r.sort),
  }));
  const items = (db().prepare("SELECT * FROM items ORDER BY sort, id").all() as Row[]).map(mapItem);
  return { categories, items };
}

export async function getTables(): Promise<DiningTable[]> {
  await connection();
  return (db().prepare("SELECT * FROM tables ORDER BY id").all() as Row[]).map((r) => ({
    id: Number(r.id), code: String(r.code), label: String(r.label), seats: Number(r.seats),
  }));
}

export async function getTableByCode(code: string): Promise<DiningTable | null> {
  await connection();
  const r = db().prepare("SELECT * FROM tables WHERE code = ? COLLATE NOCASE").get(code) as Row | undefined;
  return r ? { id: Number(r.id), code: String(r.code), label: String(r.label), seats: Number(r.seats) } : null;
}

export async function getDeliverySettings(): Promise<{ fee: number; freeFrom: number }> {
  await connection();
  return { fee: Number(getSetting("delivery_fee", "1500")), freeFrom: Number(getSetting("free_delivery_from", "20000")) };
}

/* ---------------------------------------------------------------- orders */

export async function getOrderByToken(token: string): Promise<Order | null> {
  await connection();
  const r = db().prepare(`${ORDER_SELECT} WHERE o.token = ?`).get(token) as Row | undefined;
  return r ? withLines([r])[0] : null;
}

export async function getActiveOrders(): Promise<Order[]> {
  await connection();
  const rows = db().prepare(`${ORDER_SELECT} WHERE o.status IN ('new','preparing','ready','out_for_delivery') ORDER BY o.created_at`).all() as Row[];
  return withLines(rows);
}

export async function listOrders(filter: { status?: string; channel?: string; q?: string; limit?: number }): Promise<Order[]> {
  await connection();
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (filter.status === "active") where.push("o.status IN ('new','preparing','ready','out_for_delivery')");
  else if (filter.status) { where.push("o.status = ?"); args.push(filter.status); }
  if (filter.channel) { where.push("o.channel = ?"); args.push(filter.channel); }
  if (filter.q) {
    where.push("(o.number LIKE ? OR o.customer_name LIKE ? OR o.phone LIKE ? OR t.label LIKE ?)");
    const like = `%${filter.q}%`;
    args.push(like, like, like, like);
  }
  const sql = `${ORDER_SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY o.created_at DESC LIMIT ?`;
  args.push(filter.limit ?? 60);
  return withLines(db().prepare(sql).all(...args) as Row[]);
}

/* ---------------------------------------------------------------- dashboard */

/** UTC instant of the restaurant's local midnight, `daysAgo` days back. */
function localMidnight(daysAgo = 0, now = new Date()): Date {
  const offset = tzOffsetMs(now);
  const d = new Date(now.getTime() + offset);
  d.setUTCHours(0, 0, 0, 0);
  return new Date(d.getTime() - offset - daysAgo * 86400000);
}

export interface Dashboard {
  today: { revenue: number; orders: number; avg: number; live: number; cancelled: number };
  lastWeek: { revenue: number; orders: number };
  avgPrepMinutes: number;
  days: { date: string; revenue: number; orders: number }[];
  hours: { hour: number; orders: number }[];
  channels: { channel: string; orders: number; revenue: number }[];
  topItems: { name: string; qty: number; revenue: number }[];
  categories: { name: string; revenue: number }[];
}

export async function getDashboard(): Promise<Dashboard> {
  await connection();
  const now = new Date();
  const conn = db();
  const t0 = localMidnight(0, now).toISOString();
  const nowIso = now.toISOString();
  const w0 = localMidnight(7, now).toISOString();
  const wNow = new Date(now.getTime() - 7 * 86400000).toISOString();
  const sum = (from: string, to: string) => conn.prepare(
    "SELECT COALESCE(SUM(total),0) AS revenue, COUNT(*) AS orders FROM orders WHERE status <> 'cancelled' AND created_at >= ? AND created_at < ?",
  ).get(from, to) as { revenue: number; orders: number };
  const today = sum(t0, nowIso);
  const lastWeek = sum(w0, wNow);
  const live = (conn.prepare("SELECT COUNT(*) AS n FROM orders WHERE status IN ('new','preparing','ready','out_for_delivery')").get() as { n: number }).n;
  const cancelled = (conn.prepare("SELECT COUNT(*) AS n FROM orders WHERE status = 'cancelled' AND created_at >= ?").get(t0) as { n: number }).n;
  const prep = conn.prepare(
    "SELECT AVG((julianday(ready_at) - julianday(created_at)) * 1440) AS m FROM orders WHERE ready_at IS NOT NULL AND created_at >= ?",
  ).get(localMidnight(7, now).toISOString()) as { m: number | null };

  const days: Dashboard["days"] = [];
  for (let i = 13; i >= 0; i--) {
    const from = localMidnight(i, now);
    const to = i === 0 ? now : localMidnight(i - 1, now);
    const s = sum(from.toISOString(), to.toISOString());
    days.push({ date: new Date(from.getTime() + tzOffsetMs(now) + 3600000).toISOString().slice(0, 10), revenue: Number(s.revenue), orders: Number(s.orders) });
  }

  const hourRows = conn.prepare(
    "SELECT CAST(strftime('%H', created_at, ?) AS INTEGER) AS h, COUNT(*) AS n FROM orders WHERE status <> 'cancelled' AND created_at >= ? GROUP BY h",
  ).all(`${Math.round(tzOffsetMs(now) / 60000)} minutes`, localMidnight(6, now).toISOString()) as { h: number; n: number }[];
  const hours = Array.from({ length: 13 }, (_, i) => {
    const hour = i + 11;
    const row = hourRows.find((r) => Number(r.h) === hour);
    return { hour, orders: row ? Math.round(Number(row.n) / 7) : 0 };
  });

  const channels = (conn.prepare(
    "SELECT channel, COUNT(*) AS orders, SUM(total) AS revenue FROM orders WHERE status <> 'cancelled' AND created_at >= ? GROUP BY channel",
  ).all(localMidnight(29, now).toISOString()) as Row[]).map((r) => ({ channel: String(r.channel), orders: Number(r.orders), revenue: Number(r.revenue) }));

  const topItems = (conn.prepare(`SELECT l.name, SUM(l.qty) AS qty, SUM(l.line_total) AS revenue FROM order_lines l JOIN orders o ON o.id = l.order_id
    WHERE o.status <> 'cancelled' AND o.created_at >= ? GROUP BY l.name ORDER BY qty DESC LIMIT 6`).all(localMidnight(6, now).toISOString()) as Row[])
    .map((r) => ({ name: String(r.name), qty: Number(r.qty), revenue: Number(r.revenue) }));

  const categories = (conn.prepare(`SELECT c.name, SUM(l.line_total) AS revenue FROM order_lines l JOIN orders o ON o.id = l.order_id
    JOIN items i ON i.id = l.item_id JOIN categories c ON c.id = i.category_id
    WHERE o.status <> 'cancelled' AND o.created_at >= ? GROUP BY c.id ORDER BY revenue DESC`).all(localMidnight(29, now).toISOString()) as Row[])
    .map((r) => ({ name: String(r.name), revenue: Number(r.revenue) }));

  return {
    today: { revenue: Number(today.revenue), orders: Number(today.orders), avg: today.orders ? Math.round(Number(today.revenue) / Number(today.orders)) : 0, live, cancelled },
    lastWeek: { revenue: Number(lastWeek.revenue), orders: Number(lastWeek.orders) },
    avgPrepMinutes: Math.round(prep.m ?? 0),
    days, hours, channels, topItems, categories,
  };
}

/** The current time, read at request time (for components that show elapsed minutes). */
export async function requestTime(): Promise<number> {
  await connection();
  return Date.now();
}
