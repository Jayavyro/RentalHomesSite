import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { analyticsEmitter, AnalyticsDatabase, readAnalyticsDB } from "@/lib/analytics-store";
import { AUTH_COOKIE } from "../../auth/login/route";

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (token !== "authenticated_marietta_admin") {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const sendSnapshot = (db: AnalyticsDatabase) => {
        try {
          const payload = `data: ${JSON.stringify(db)}\n\n`;
          controller.enqueue(encoder.encode(payload));
        } catch {
          // Stream already closed
        }
      };

      // Send immediate snapshot on connect
      sendSnapshot(readAnalyticsDB());

      const onUpdate = (db: AnalyticsDatabase) => {
        sendSnapshot(db);
      };

      analyticsEmitter.on("update", onUpdate);

      // Keep-alive heartbeat every 15 seconds
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: heartbeat ${Date.now()}\n\n`));
        } catch {
          clearInterval(heartbeat);
        }
      }, 15000);

      request.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        analyticsEmitter.off("update", onUpdate);
        try {
          controller.close();
        } catch {
          // Ignore already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

