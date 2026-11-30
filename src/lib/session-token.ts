import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Role } from "./types";

/*
 * Signed session token "id.role.expiry.signature" (HMAC-SHA256).
 * Shared by the proxy (fast check before rendering) and the server code (full check against the database).
 */

export const SESSION_COOKIE = "maida_staff";
export const SESSION_MAX_AGE = 60 * 60 * 12; // 12 hours

function secret(): string {
  if (process.env.MAIDA_SECRET) return process.env.MAIDA_SECRET;
  const file = path.join(process.cwd(), "data", ".secret");
  if (!existsSync(file)) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, randomBytes(32).toString("hex"));
  }
  return readFileSync(file, "utf8").trim();
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createToken(id: number, role: Role): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const payload = `${id}.${role}.${exp}`;
  return `${payload}.${sign(payload)}`;
}

/** Checks signature and expiry only; returns the claimed id and role. */
export function parseToken(value: string | undefined): { id: number; role: Role } | null {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const [id, role, exp, sig] = parts;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(`${id}.${role}.${exp}`));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  if (role !== "admin" && role !== "kitchen") return null;
  return { id: Number(id), role };
}
