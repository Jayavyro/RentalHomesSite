import { EventEmitter } from "events";
import fs from "fs";
import path from "path";

export type ClickEvent = {
  id: string;
  timestamp: string;
  type: "page_view" | "click" | "cottage_like" | "tour_room" | "form_submit";
  path: string;
  label: string;
  cottage?: "1BHK" | "2BHK";
  meta?: Record<string, string>;
};

export type VisitorSession = {
  sessionId: string;
  firstSeen: string;
  lastSeen: string;
  referrer: string;
  sourceLabel: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  landingPage: string;
  currentPage: string;
  device: "Desktop" | "Mobile" | "Tablet";
  userAgent?: string;
  likedCottages: ("1BHK" | "2BHK")[];
  score1BHK: number;
  score2BHK: number;
  preferredCottage: "1BHK" | "2BHK" | "Undecided";
  events: ClickEvent[];
  submittedLeadIds: string[];
};

export type LeadRecord = {
  id: string;
  sessionId: string;
  createdAt: string;
  name: string;
  email: string;
  phone?: string;
  interest: string;
  message: string;
  formSource: string; // e.g. "Contact Page (/contact)" or "Home Masterplan Form (/#contact)"
  pagePath: string;
  referrer: string;
  sourceLabel: string;
  preferredCottage: "1BHK" | "2BHK" | "Undecided";
  likedCottages: ("1BHK" | "2BHK")[];
  lastCottageViewed?: "1BHK" | "2BHK";
  journeySnapshot: { timestamp: string; path: string; label: string }[];
};

export type AnalyticsDatabase = {
  sessions: Record<string, VisitorSession>;
  leads: LeadRecord[];
};

// Global singleton EventEmitter so Next.js hot-reloads and API routes share the exact same SSE bus
const globalForAnalytics = globalThis as unknown as {
  __mariettaAnalyticsEmitter?: EventEmitter;
  __mariettaAnalyticsCache?: AnalyticsDatabase;
};

export const analyticsEmitter =
  globalForAnalytics.__mariettaAnalyticsEmitter ??
  (globalForAnalytics.__mariettaAnalyticsEmitter = new EventEmitter());

analyticsEmitter.setMaxListeners(100);

const DATA_FILE = process.env.ANALYTICS_DB_PATH || path.join(process.cwd(), "data", "analytics.json");
const DATA_DIR = path.dirname(DATA_FILE);

function createSeedDatabase(): AnalyticsDatabase {
  const now = Date.now();
  const iso = (msAgo: number) => new Date(now - msAgo).toISOString();

  const s1: VisitorSession = {
    sessionId: "sess_demo_oklahoma_01",
    firstSeen: iso(1000 * 60 * 42),
    lastSeen: iso(1000 * 60 * 35),
    referrer: "https://www.google.com/",
    sourceLabel: "Google Search",
    utmSource: "google",
    utmMedium: "organic",
    landingPage: "/",
    currentPage: "/contact",
    device: "Desktop",
    likedCottages: ["2BHK"],
    score1BHK: 10,
    score2BHK: 115,
    preferredCottage: "2BHK",
    submittedLeadIds: ["lead_demo_01"],
    events: [
      { id: "e1", timestamp: iso(1000 * 60 * 42), type: "page_view", path: "/", label: "Arrived on Masterplan (/)" },
      { id: "e2", timestamp: iso(1000 * 60 * 41), type: "click", path: "/", label: "Clicked Private Cottages pin on Masterplan" },
      { id: "e3", timestamp: iso(1000 * 60 * 40), type: "page_view", path: "/cottages", label: "Viewed Cottages Collection" },
      { id: "e4", timestamp: iso(1000 * 60 * 39), type: "click", path: "/cottages", label: "Selected 2 BHK · Room to grow", cottage: "2BHK" },
      { id: "e5", timestamp: iso(1000 * 60 * 38), type: "page_view", path: "/cottages/two-bedroom/plan", label: "Opened 2 BHK Floor Plan", cottage: "2BHK" },
      { id: "e6", timestamp: iso(1000 * 60 * 37), type: "page_view", path: "/cottages/two-bedroom/interior", label: "Started 2 BHK Interior Tour", cottage: "2BHK" },
      { id: "e7", timestamp: iso(1000 * 60 * 36), type: "tour_room", path: "/cottages/two-bedroom/interior", label: "Viewed Living Room in 2 BHK Tour", cottage: "2BHK" },
      { id: "e8", timestamp: iso(1000 * 60 * 36), type: "cottage_like", path: "/cottages/two-bedroom/interior", label: "Liked 2 BHK Cottage ♥", cottage: "2BHK" },
      { id: "e9", timestamp: iso(1000 * 60 * 35), type: "form_submit", path: "/contact", label: "Submitted Enquiry from Contact Page (/contact)", cottage: "2BHK" },
    ],
  };

  const s2: VisitorSession = {
    sessionId: "sess_demo_dallas_02",
    firstSeen: iso(1000 * 60 * 18),
    lastSeen: iso(1000 * 60 * 12),
    referrer: "https://www.instagram.com/",
    sourceLabel: "Instagram",
    utmSource: "instagram",
    utmMedium: "social",
    utmCampaign: "red-river-retreat",
    landingPage: "/cottages",
    currentPage: "/#contact",
    device: "Mobile",
    likedCottages: ["1BHK"],
    score1BHK: 120,
    score2BHK: 0,
    preferredCottage: "1BHK",
    submittedLeadIds: ["lead_demo_02"],
    events: [
      { id: "e10", timestamp: iso(1000 * 60 * 18), type: "page_view", path: "/cottages", label: "Arrived on Cottages Collection (/cottages)" },
      { id: "e11", timestamp: iso(1000 * 60 * 17), type: "click", path: "/cottages", label: "Selected 1 BHK · Full feeling", cottage: "1BHK" },
      { id: "e12", timestamp: iso(1000 * 60 * 16), type: "page_view", path: "/cottages/one-bedroom/plan", label: "Opened 1 BHK Floor Plan", cottage: "1BHK" },
      { id: "e13", timestamp: iso(1000 * 60 * 15), type: "page_view", path: "/cottages/one-bedroom/interior", label: "Started 1 BHK Interior Tour", cottage: "1BHK" },
      { id: "e14", timestamp: iso(1000 * 60 * 14), type: "tour_room", path: "/cottages/one-bedroom/interior", label: "Explored Bedroom & Outdoor Deck in 1 BHK Tour", cottage: "1BHK" },
      { id: "e15", timestamp: iso(1000 * 60 * 13), type: "cottage_like", path: "/cottages/one-bedroom", label: "Liked 1 BHK Cottage ♥", cottage: "1BHK" },
      { id: "e16", timestamp: iso(1000 * 60 * 12), type: "form_submit", path: "/", label: "Submitted Enquiry from Home Masterplan Form (/#contact)", cottage: "1BHK" },
    ],
  };

  const leads: LeadRecord[] = [
    {
      id: "lead_demo_01",
      sessionId: s1.sessionId,
      createdAt: iso(1000 * 60 * 35),
      name: "Clara & Marcus Vance",
      email: "clara.vance@example.com",
      phone: "(214) 555-0194",
      interest: "2 BHK · Two-Bedroom Cottage",
      message: "We live in North Dallas and loved the 2-bedroom plan with the side deck. We'd love to visit this weekend.",
      formSource: "Contact Page (/contact)",
      pagePath: "/contact",
      referrer: s1.referrer,
      sourceLabel: s1.sourceLabel,
      preferredCottage: "2BHK",
      likedCottages: ["2BHK"],
      lastCottageViewed: "2BHK",
      journeySnapshot: s1.events.map((e) => ({ timestamp: e.timestamp, path: e.path, label: e.label })),
    },
    {
      id: "lead_demo_02",
      sessionId: s2.sessionId,
      createdAt: iso(1000 * 60 * 12),
      name: "Ethan Mercer",
      email: "ethan.mercer@example.com",
      phone: "(405) 555-0148",
      interest: "1 BHK · One-Bedroom Cottage",
      message: "Interested in rental availability for the 1 BHK cottage near Lake Murray.",
      formSource: "Home Masterplan Form (/#contact)",
      pagePath: "/#contact",
      referrer: s2.referrer,
      sourceLabel: s2.sourceLabel,
      preferredCottage: "1BHK",
      likedCottages: ["1BHK"],
      lastCottageViewed: "1BHK",
      journeySnapshot: s2.events.map((e) => ({ timestamp: e.timestamp, path: e.path, label: e.label })),
    },
  ];

  return {
    sessions: {
      [s1.sessionId]: s1,
      [s2.sessionId]: s2,
    },
    leads,
  };
}

export function readAnalyticsDB(): AnalyticsDatabase {
  if (globalForAnalytics.__mariettaAnalyticsCache) {
    return globalForAnalytics.__mariettaAnalyticsCache;
  }
  if (fs.existsSync(/* turbopackIgnore: true */ DATA_FILE)) {
    const raw = fs.readFileSync(/* turbopackIgnore: true */ DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw) as AnalyticsDatabase;
    globalForAnalytics.__mariettaAnalyticsCache = parsed;
    return parsed;
  }
  const initial = process.env.SEED_DEMO_ANALYTICS === "true"
    ? createSeedDatabase()
    : { sessions: {}, leads: [] };
  saveAnalyticsDB(initial);
  return initial;
}

export function saveAnalyticsDB(db: AnalyticsDatabase): void {
  const temporaryFile = `${DATA_FILE}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(temporaryFile, JSON.stringify(db, null, 2), "utf-8");
    fs.renameSync(temporaryFile, DATA_FILE);
  } catch {
    globalForAnalytics.__mariettaAnalyticsCache = undefined;
    try { fs.unlinkSync(temporaryFile); } catch { /* No temporary file to remove. */ }
    throw new Error("Could not persist analytics data.");
  }
  globalForAnalytics.__mariettaAnalyticsCache = db;
  analyticsEmitter.emit("update", db);
}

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
  if (!ref || ref.includes("localhost") || ref.includes("mariettamews.com")) return "Direct";
  try {
    const url = new URL(referrer);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return "Referral";
  }
}

export function detectCottageFromPath(pagePath: string): "1BHK" | "2BHK" | undefined {
  if (pagePath.includes("/cottages/one-bedroom")) return "1BHK";
  if (pagePath.includes("/cottages/two-bedroom")) return "2BHK";
  return undefined;
}

export function computePreferredCottage(session: VisitorSession): "1BHK" | "2BHK" | "Undecided" {
  const liked1 = session.likedCottages.includes("1BHK");
  const liked2 = session.likedCottages.includes("2BHK");
  if (liked1 && !liked2) return "1BHK";
  if (liked2 && !liked1) return "2BHK";
  if (session.score1BHK > session.score2BHK && session.score1BHK >= 10) return "1BHK";
  if (session.score2BHK > session.score1BHK && session.score2BHK >= 10) return "2BHK";
  return "Undecided";
}

