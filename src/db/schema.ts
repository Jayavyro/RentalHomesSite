import { index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export type Cottage = "1BHK" | "2BHK";
export type PreferredCottage = Cottage | "Undecided";
export type JourneyStep = { timestamp: string; path: string; label: string; cottage?: Cottage; type?: string };

const time = (name: string) => timestamp(name, { withTimezone: true, mode: "string" });

// Row level security is on with no policies, so Supabase's public API cannot read
// these tables. The server connects as the table owner, which is not restricted.

export const sessions = pgTable("sessions", {
  sessionId: text("session_id").primaryKey(),
  firstSeen: time("first_seen").notNull().defaultNow(),
  lastSeen: time("last_seen").notNull().defaultNow(),
  referrer: text("referrer").notNull(),
  sourceLabel: text("source_label").notNull(),
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  landingPage: text("landing_page").notNull(),
  currentPage: text("current_page").notNull(),
  device: text("device").notNull(),
  likedCottages: text("liked_cottages").array().$type<Cottage[]>().notNull().default([]),
  score1BHK: integer("score_1bhk").notNull().default(0),
  score2BHK: integer("score_2bhk").notNull().default(0),
  journey: jsonb("journey").$type<JourneyStep[]>().notNull().default([]),
}, (table) => [index("sessions_last_seen_idx").on(table.lastSeen)]).enableRLS();

export const leads = pgTable("leads", {
  id: text("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  createdAt: time("created_at").notNull().defaultNow(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  interest: text("interest").notNull(),
  message: text("message").notNull(),
  formSource: text("form_source").notNull(),
  pagePath: text("page_path").notNull(),
  referrer: text("referrer").notNull(),
  sourceLabel: text("source_label").notNull(),
  preferredCottage: text("preferred_cottage").$type<PreferredCottage>().notNull(),
  journeySnapshot: jsonb("journey_snapshot").$type<JourneyStep[]>().notNull().default([]),
}, (table) => [index("leads_created_at_idx").on(table.createdAt)]).enableRLS();

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: time("reset_at").notNull(),
}).enableRLS();
