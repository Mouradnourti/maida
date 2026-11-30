import { getMenu } from "@/lib/data";

/** GET /api/menu — current menu with availability (refetched live by the customer menu). */
export async function GET() {
  return Response.json(await getMenu());
}
