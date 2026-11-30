import { placeOrder, OrderError } from "@/lib/orders";
import type { PlaceOrderInput } from "@/lib/types";

/** POST /api/orders — place an order from the customer menu. */
export async function POST(request: Request) {
  let body: PlaceOrderInput;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  try {
    const order = placeOrder(body);
    return Response.json({ number: order.number, token: order.token }, { status: 201 });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 422 });
    throw e;
  }
}
