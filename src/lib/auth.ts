import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { db } from "./db";
import { verifyPassword } from "./password";
import { createToken, parseToken, SESSION_COOKIE, SESSION_MAX_AGE } from "./session-token";
import type { Role } from "./types";

/* Staff sessions stored in an HMAC-signed, httpOnly cookie (see session-token.ts). */

export interface StaffSession {
  id: number;
  name: string;
  role: Role;
}

/** Full check: valid signature, not expired, and the staff member still exists with that role. */
export function readSessionToken(value: string | undefined): StaffSession | null {
  const claim = parseToken(value);
  if (!claim) return null;
  const row = db().prepare("SELECT id, name, role FROM staff WHERE id = ?").get(claim.id) as { id: number; name: string; role: Role } | undefined;
  if (!row || row.role !== claim.role) return null;
  return { id: Number(row.id), name: String(row.name), role: row.role };
}

export async function getSession(): Promise<StaffSession | null> {
  await connection(); // the expiry check reads the clock: always run at request time
  const jar = await cookies();
  return readSessionToken(jar.get(SESSION_COOKIE)?.value);
}

/** Use at the top of staff pages: redirects to the login page when the role is not allowed. */
export async function requireStaff(roles: Role[] = ["admin", "kitchen"], next = "/kitchen"): Promise<StaffSession> {
  const s = await getSession();
  if (!s) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!roles.includes(s.role)) redirect("/kitchen");
  return s;
}

export async function login(email: string, password: string): Promise<StaffSession | null> {
  const row = db().prepare("SELECT id, name, role, password_hash FROM staff WHERE email = ? COLLATE NOCASE").get(email.trim()) as
    { id: number; name: string; role: Role; password_hash: string } | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) return null;
  const jar = await cookies();
  jar.set(SESSION_COOKIE, createToken(Number(row.id), row.role), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_MAX_AGE,
  });
  return { id: Number(row.id), name: row.name, role: row.role };
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export { SESSION_COOKIE };
