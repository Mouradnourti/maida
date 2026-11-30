import { getOrderByToken } from "@/lib/data";
import { sseResponse } from "@/lib/events";

/** GET /api/orders/:token/stream — Server-Sent Events for one order's status. */
export async function GET(request: Request, ctx: RouteContext<"/api/orders/[token]/stream">) {
  const { token } = await ctx.params;
  if (!(await getOrderByToken(token))) return new Response("Not found", { status: 404 });
  return sseResponse(`order:${token}`, request.signal);
}
