import { count, desc, eq, ilike, lt, or, and, sql, SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { leads, PreferredCottage, rateLimits } from "@/db/schema";

export type { PreferredCottage };
export type LeadRecord = typeof leads.$inferSelect;
export type LeadPage = {
  leads: LeadRecord[];
  matching: number;
  total: number;
  oneBedroom: number;
  twoBedroom: number;
};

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

export type LeadInput = {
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
  // The cottage the visitor picked in the form, if any.
  let preferred: PreferredCottage = "Undecided";
  if (/1\s*bhk|one[- ]bedroom/i.test(input.interest)) preferred = "1BHK";
  else if (/2\s*bhk|two[- ]bedroom/i.test(input.interest)) preferred = "2BHK";

  const id = `lead_${crypto.randomUUID()}`;
  await getDb().insert(leads).values({
    ...input,
    id,
    referrer: input.referrer || "Direct",
    sourceLabel: classifySource(input.referrer),
    preferredCottage: preferred,
  });
  return id;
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

/** Removes rate limit counters that are no longer needed. */
export async function deleteExpiredRateLimits(): Promise<void> {
  await getDb().delete(rateLimits).where(lt(rateLimits.resetAt, new Date().toISOString()));
}
