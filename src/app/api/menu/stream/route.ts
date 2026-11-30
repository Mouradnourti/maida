import { connection } from "next/server";
import { sseResponse } from "@/lib/events";

/** GET /api/menu/stream — tells open menus when a dish is sold out or changed. */
export async function GET(request: Request) {
  await connection();
  return sseResponse("menu", request.signal);
}
