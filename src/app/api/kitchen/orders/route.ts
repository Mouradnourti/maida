import { cookies } from "next/headers";
import { readSessionToken, SESSION_COOKIE } from "@/lib/auth";
import { getActiveOrders } from "@/lib/data";

/** GET /api/kitchen/orders — orders still in progress. */
export async function GET() {
  const session = readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json(await getActiveOrders());
}
