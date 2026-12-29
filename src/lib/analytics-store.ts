import { count, desc, eq, ilike, lt, or, and, sql, SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { Cottage, JourneyStep, leads, PreferredCottage, rateLimits, sessions } from "@/db/schema";

export type { Cottage, JourneyStep, PreferredCottage };
export type EventType = "page_view" | "click" | "cottage_like" | "tour_room" | "form_submit";
export type LeadRecord = typeof leads.$inferSelect;
export type LeadPage = {
  leads: LeadRecord[];
  matching: number;
  total: number;
  oneBedroom: number;
  twoBedroom: number;
};

/** Visitor history is kept this long. Enquiries are never deleted. */
const SESSION_RETENTION_DAYS = 30;
const JOURNEY_LIMIT = 40;

export function classifySource(referrer: string, utmSource?: string): string {
  const src = (utmSource || "").toLowerCase();
  const ref = (referrer || "").toLowerCase();

  if (src.includes("chatgpt") || ref.includes("chatgpt.com") || ref.includes("openai.com")) return "ChatGPT / OpenAI";
  if (src.includes("perplexity") || ref.includes("perplexity.ai")) return "Perplexity AI";
  if (src.includes("claude") || ref.includes("claude.ai")) return "Claude AI";
  if (src.includes("instagram") || ref.includes("instagram.com")) return "Instagram";
  if (src.includes("facebook") || src.includes("meta") || ref.includes("facebook.com")) return "Facebook / Meta";
  if (src.includes("google") || ref.includes("google.")) return "Google Search";
  if (src.includes("bing") || ref.includes("bing.com")) return "Bing Search";
  if (utmSource) return `Campaign (${utmSource})`;
  if (!ref || ref === "direct" || ref.includes("localhost") || ref.includes("mariettamews.com")) return "Direct";
  try {
    const url = new URL(referrer);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return "Referral";
  }
}

export function detectCottageFromPath(pagePath: string): Cottage | undefined {
  if (pagePath.includes("/cottages/one-bedroom")) return "1BHK";
  if (pagePath.includes("/cottages/two-bedroom")) return "2BHK";
  return undefined;
}

export function computePreferredCottage(session: {
  likedCottages: Cottage[];
  score1BHK: number;
  score2BHK: number;
}): PreferredCottage {
  const liked1 = session.likedCottages.includes("1BHK");
  const liked2 = session.likedCottages.includes("2BHK");
  if (liked1 && !liked2) return "1BHK";
  if (liked2 && !liked1) return "2BHK";
  if (session.score1BHK > session.score2BHK && session.score1BHK >= 10) return "1BHK";
  if (session.score2BHK > session.score1BHK && session.score2BHK >= 10) return "2BHK";
  return "Undecided";
}

export type TrackInput = {
  sessionId: string;
  type: EventType;
  path: string;
  label: string;
  cottage?: Cottage;
  referrer: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  device: string;
};

function pointsFor(type: EventType, path: string, cottage?: Cottage): number {
  if (type === "page_view") {
    if (path.endsWith("/interior")) return 30;
    if (path.endsWith("/plan")) return 20;
    return cottage ? 12 : 0;
  }
  if (type === "tour_room") return 15;
  if (type === "click") return 8;
  return 0;
}

export async function recordEvent(input: TrackInput) {
  return getDb().transaction(async (tx) => {
    const now = new Date().toISOString();
    await tx.insert(sessions).values({
      sessionId: input.sessionId,
      referrer: input.referrer || "Direct",
      sourceLabel: classifySource(input.referrer, input.utmSource),
      utmSource: input.utmSource,
      utmMedium: input.utmMedium,
      utmCampaign: input.utmCampaign,
      landingPage: input.path,
      currentPage: input.path,
      device: input.device,
    }).onConflictDoNothing();

    // Lock the row so simultaneous events from one visitor do not overwrite each other.
    const [session] = await tx.select().from(sessions).where(eq(sessions.sessionId, input.sessionId)).for("update");

    const points = pointsFor(input.type, input.path, input.cottage);
    if (input.cottage === "1BHK") session.score1BHK += points;
    if (input.cottage === "2BHK") session.score2BHK += points;

    // Skip the repeated page view a fast refresh produces.
    const last = session.journey.at(-1);
    const duplicate = last?.type === "page_view" && input.type === "page_view" && last.path === input.path &&
      Date.now() - Date.parse(last.timestamp) < 2500;
    const journey = duplicate
      ? session.journey
      : [...session.journey, { timestamp: now, path: input.path, label: input.label, cottage: input.cottage, type: input.type }]
          .slice(-JOURNEY_LIMIT);

    const addUtm = Boolean(input.utmSource && !session.utmSource);
    await tx.update(sessions).set({
      lastSeen: now,
      currentPage: input.path,
      score1BHK: session.score1BHK,
      score2BHK: session.score2BHK,
      journey,
      ...(addUtm
        ? { utmSource: input.utmSource, sourceLabel: classifySource(session.referrer, input.utmSource) }
        : {}),
    }).where(eq(sessions.sessionId, input.sessionId));

    return { likedCottages: session.likedCottages, preferredCottage: computePreferredCottage(session) };
  });
}

export type LeadInput = {
  sessionId: string;
  name: string;
  email: string;
  phone?: string;
  interest: string;
  message: string;
  formSource: string;
  pagePath: string;
  referrer: string;
};

export async function createLead(input: LeadInput): Promise<string> {
  return getDb().transaction(async (tx) => {
    const now = new Date().toISOString();
    const [session] = await tx.select().from(sessions).where(eq(sessions.sessionId, input.sessionId)).for("update");

    // The cottage the visitor picked in the form, if any.
    let explicit: Cottage | undefined;
    if (/1\s*bhk|one[- ]bedroom/i.test(input.interest)) explicit = "1BHK";
    else if (/2\s*bhk|two[- ]bedroom/i.test(input.interest)) explicit = "2BHK";

    const step: JourneyStep = {
      timestamp: now,
      path: input.pagePath,
      label: `Submitted Enquiry via ${input.formSource} (${input.interest})`,
      cottage: explicit,
      type: "form_submit",
    };
    const journey = [...(session?.journey ?? []), step].slice(-JOURNEY_LIMIT);

    let preferred: PreferredCottage = explicit ?? "Undecided";
    if (session) {
      if (explicit === "1BHK") session.score1BHK += 35;
      if (explicit === "2BHK") session.score2BHK += 35;
      preferred = explicit ?? computePreferredCottage(session);
      await tx.update(sessions)
        .set({ lastSeen: now, score1BHK: session.score1BHK, score2BHK: session.score2BHK, journey })
        .where(eq(sessions.sessionId, input.sessionId));
    }

    const id = `lead_${crypto.randomUUID()}`;
    await tx.insert(leads).values({
      ...input,
      id,
      createdAt: now,
      referrer: session?.referrer || input.referrer || "Direct",
      sourceLabel: session?.sourceLabel || classifySource(input.referrer),
      preferredCottage: preferred,
      journeySnapshot: journey,
    });
    return id;
  });
}

export async function listLeads(options: {
  filter?: PreferredCottage;
  search?: string;
  limit: number;
}): Promise<LeadPage> {
  const db = getDb();
  const conditions: (SQL | undefined)[] = [];
  if (options.filter) conditions.push(eq(leads.preferredCottage, options.filter));
  if (options.search) {
    const pattern = `%${options.search.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(or(
      ...[leads.name, leads.email, leads.phone, leads.interest, leads.message, leads.formSource]
        .map((column) => ilike(column, pattern)),
    ));
  }
  const where = and(...conditions);

  const rows = await db.select().from(leads).where(where).orderBy(desc(leads.createdAt)).limit(options.limit);
  const [{ matching }] = await db.select({ matching: count() }).from(leads).where(where);
  const [totals] = await db.select({
    total: count(),
    oneBedroom: sql<number>`count(*) filter (where ${leads.preferredCottage} = '1BHK')`.mapWith(Number),
    twoBedroom: sql<number>`count(*) filter (where ${leads.preferredCottage} = '2BHK')`.mapWith(Number),
  }).from(leads);

  return { leads: rows, matching, ...totals };
}

/** Deletes visitor history past the retention period, and expired rate limit counters. */
export async function deleteExpiredData(): Promise<void> {
  const db = getDb();
  const cutoff = new Date(Date.now() - SESSION_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await db.delete(sessions).where(lt(sessions.lastSeen, cutoff));
  await db.delete(rateLimits).where(lt(rateLimits.resetAt, new Date().toISOString()));
}
