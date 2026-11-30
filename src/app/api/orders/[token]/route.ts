import { getOrderByToken } from "@/lib/data";

/** GET /api/orders/:token — public order status, reachable only with the unguessable token. */
export async function GET(_request: Request, ctx: RouteContext<"/api/orders/[token]">) {
  const { token } = await ctx.params;
  const order = await getOrderByToken(token);
  if (!order) return Response.json({ error: "Order not found." }, { status: 404 });
  return Response.json({ ...order, phone: "", address: order.channel === "delivery" ? order.address : "" });
}
