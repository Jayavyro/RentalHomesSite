import { NextResponse } from "next/server";
import { AUTH_COOKIE, createAdminSession, validAdminCredentials } from "@/lib/admin-auth";
import { isRateLimited, tooManyRequests } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    if (await isRateLimited(request, "login", 10, 15 * 60)) return tooManyRequests();
  } catch (error) {
    console.error("Login rate limit check failed", error);
    return NextResponse.json({ ok: false, error: "Login is temporarily unavailable." }, { status: 503 });
  }

  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = body.email || "";
    const password = body.password || "";

    if (!validAdminCredentials(email, password)) {
      return NextResponse.json(
        { ok: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(AUTH_COOKIE, createAdminSession(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    if (error instanceof Error && (error.message.includes("configured") || error.message.includes("ADMIN_SESSION_SECRET"))) {
      return NextResponse.json({ ok: false, error: "Admin login is not configured." }, { status: 503 });
    }
    return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
}

