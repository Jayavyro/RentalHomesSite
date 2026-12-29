import { after, NextResponse } from "next/server";
import { deleteExpiredData, detectCottageFromPath, EventType, recordEvent } from "@/lib/analytics-store";
import { isRateLimited, tooManyRequests } from "@/lib/rate-limit";

const EVENT_TYPES: EventType[] = ["page_view", "click", "cottage_like", "tour_room"];

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    const sessionId = text(body.sessionId, 80);
    if (!sessionId) {
      return NextResponse.json({ ok: false, error: "Missing sessionId" }, { status: 400 });
    }
    if (await isRateLimited(request, "track", 120, 60)) return tooManyRequests();

    const path = text(body.path, 200) || "/";
    const result = await recordEvent({
      sessionId,
      type: EVENT_TYPES.find((type) => type === body.type) ?? "page_view",
      path,
      label: text(body.label, 160) || `Visited ${path}`,
      cottage: body.cottage === "1BHK" || body.cottage === "2BHK" ? body.cottage : detectCottageFromPath(path),
      referrer: text(body.referrer, 500),
      utmSource: text(body.utmSource, 100) || undefined,
      utmMedium: text(body.utmMedium, 100) || undefined,
      utmCampaign: text(body.utmCampaign, 100) || undefined,
      device: body.device === "Mobile" || body.device === "Tablet" ? body.device : "Desktop",
    });

    // Occasional cleanup, run after the response is sent. No scheduled job is needed.
    if (Math.random() < 0.002) after(deleteExpiredData);

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("Failed to track event", error);
    return NextResponse.json({ ok: false, error: "Failed to track event" }, { status: 500 });
  }
}
