import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { AUTH_COOKIE, verifyAdminSession } from "@/lib/admin-auth";

export function proxy(request: NextRequest) {
  if (!verifyAdminSession(request.cookies.get(AUTH_COOKIE)?.value)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: "/dashboard/:path*" };
