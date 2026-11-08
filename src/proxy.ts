import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";

/**
 * Optimistic gate for dashboard pages: no session cookie means straight to /login.
 * The cookie is fully verified by every API route, which is where data is actually read.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const login = new URL("/login", request.url);
  login.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/inbox/:path*", "/sites/:path*", "/canned/:path*", "/team/:path*", "/account/:path*"],
};
