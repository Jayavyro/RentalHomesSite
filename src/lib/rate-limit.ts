import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

/**
 * Counts requests per visitor IP in the database, so the limit holds across server instances.
 * The IP comes from proxy headers: the host in front of the app must set them.
 */
export async function isRateLimited(request: Request, name: string, limit: number, windowSeconds: number) {
  const ip = request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const key = `${name}:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;
  const resetAt = new Date(Date.now() + windowSeconds * 1000).toISOString();

  const [row] = await getDb().insert(rateLimits).values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} < now() then excluded.reset_at else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count });

  return row.count > limit;
}

export function tooManyRequests() {
  return Response.json({ ok: false, error: "Too many requests. Please try again later." }, { status: 429 });
}
