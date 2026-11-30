import { cookies } from "next/headers";
import { readSessionToken, SESSION_COOKIE } from "@/lib/auth";
import { sseResponse } from "@/lib/events";

/** GET /api/kitchen/stream — every order change, for signed-in staff. */
export async function GET(request: Request) {
  const session = readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return new Response("Unauthorized", { status: 401 });
  return sseResponse("kitchen", request.signal);
}
