import { cookies } from "next/headers";
import { after, NextResponse } from "next/server";
import { AUTH_COOKIE, verifyAdminSession } from "@/lib/admin-auth";
import { createLead, deleteExpiredRateLimits, listLeads } from "@/lib/analytics-store";
import { isRateLimited, tooManyRequests } from "@/lib/rate-limit";

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export async function GET(request: Request) {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(AUTH_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const params = new URL(request.url).searchParams;
    const filter = params.get("filter");
    const page = await listLeads({
      filter: filter === "1BHK" || filter === "2BHK" || filter === "Undecided" ? filter : undefined,
      search: text(params.get("q"), 100),
      limit: Math.min(Math.max(Math.trunc(Number(params.get("limit"))) || 6, 1), 600),
    });
    return NextResponse.json(page, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load enquiries", error);
    return NextResponse.json({ ok: false, error: "Could not load enquiries." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    // Hidden form field that people leave empty and spam bots fill in.
    if (text(body.website, 200)) return NextResponse.json({ ok: true });

    const name = text(body.name, 120);
    const email = text(body.email, 200);
    if (!name || !email) {
      return NextResponse.json({ ok: false, error: "Name and email are required." }, { status: 400 });
    }
    if (await isRateLimited(request, "leads", 5, 10 * 60)) return tooManyRequests();

    const leadId = await createLead({
      name,
      email,
      phone: text(body.phone, 40) || undefined,
      interest: text(body.interest, 100) || "General Enquiry",
      message: text(body.message, 4000),
      formSource: text(body.formSource, 100) || "Contact Page (/contact)",
      pagePath: text(body.pagePath, 200) || "/contact",
      referrer: text(body.referrer, 500),
    });

    // Occasional cleanup, run after the response is sent. No scheduled job is needed.
    if (Math.random() < 0.05) after(deleteExpiredRateLimits);

    return NextResponse.json({ ok: true, leadId });
  } catch (error) {
    console.error("Failed to save enquiry", error);
    return NextResponse.json({ ok: false, error: "Could not save enquiry." }, { status: 500 });
  }
}
