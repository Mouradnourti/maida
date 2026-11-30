import { NextResponse, type NextRequest } from "next/server";
import { parseToken, SESSION_COOKIE } from "@/lib/session-token";

/*
 * Runs before staff pages render: visitors without a valid session are redirected to the login page,
 * and the kitchen account cannot open the manager area. Pages still re-check the session against the database.
 */
export function proxy(request: NextRequest) {
  const session = parseToken(request.cookies.get(SESSION_COOKIE)?.value);
  const { pathname, search } = request.nextUrl;
  if (!session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (pathname.startsWith("/admin") && session.role !== "admin") {
    return NextResponse.redirect(new URL("/kitchen", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/kitchen"],
};
