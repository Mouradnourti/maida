import { cookies } from "next/headers";
import { readSessionToken, SESSION_COOKIE } from "@/lib/auth";
import { setOrderStatus, OrderError } from "@/lib/orders";
import type { OrderStatus } from "@/lib/types";

/** PATCH /api/kitchen/orders/:id — move an order to its next step. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/kitchen/orders/[id]">) {
  const session = readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  let body: { status?: OrderStatus };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
  try {
    setOrderStatus(Number(id), body.status as OrderStatus);
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 422 });
    throw e;
  }
}
