import type { Channel, OrderStatus } from "./types";

/** 4550 centimes -> "45.50 MAD" */
export function money(centimes: number, withUnit = true): string {
  const v = (centimes / 100).toFixed(2);
  return withUnit ? `${v} MAD` : v;
}

export function moneyShort(centimes: number): string {
  const v = centimes / 100;
  return `${v.toLocaleString("en-US", { maximumFractionDigits: 0 })} MAD`;
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "New",
  preparing: "Preparing",
  ready: "Ready",
  out_for_delivery: "Out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const CHANNEL_LABEL: Record<Channel, string> = {
  dine_in: "Dine-in",
  pickup: "Pickup",
  delivery: "Delivery",
};

/** Label of the final step, which depends on how the customer ordered. */
export function completedLabel(channel: Channel): string {
  return channel === "dine_in" ? "Served" : channel === "pickup" ? "Picked up" : "Delivered";
}

export function statusLabel(status: OrderStatus, channel: Channel): string {
  return status === "completed" ? completedLabel(channel) : STATUS_LABEL[status];
}

export function minutesSince(iso: string, now = Date.now()): number {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
}

export function timeOf(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" });
}

export function dateTimeOf(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca",
  });
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export const TIME_ZONE = "Africa/Casablanca";

/** Offset of the restaurant's time zone from UTC at a given instant, in ms (from the tz database). */
export function tzOffsetMs(d: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(d.getTime() / 1000) * 1000;
}
