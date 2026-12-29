CREATE TABLE "leads" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"interest" text NOT NULL,
	"message" text NOT NULL,
	"form_source" text NOT NULL,
	"page_path" text NOT NULL,
	"referrer" text NOT NULL,
	"source_label" text NOT NULL,
	"preferred_cottage" text NOT NULL,
	"journey_snapshot" jsonb DEFAULT '[]'::jsonb NOT NULL
);

ALTER TABLE "leads" ENABLE ROW LEVEL SECURITY;
CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);

ALTER TABLE "rate_limits" ENABLE ROW LEVEL SECURITY;
CREATE TABLE "sessions" (
	"session_id" text PRIMARY KEY NOT NULL,
	"first_seen" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen" timestamp with time zone DEFAULT now() NOT NULL,
	"referrer" text NOT NULL,
	"source_label" text NOT NULL,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"landing_page" text NOT NULL,
	"current_page" text NOT NULL,
	"device" text NOT NULL,
	"liked_cottages" text[] DEFAULT '{}' NOT NULL,
	"score_1bhk" integer DEFAULT 0 NOT NULL,
	"score_2bhk" integer DEFAULT 0 NOT NULL,
	"journey" jsonb DEFAULT '[]'::jsonb NOT NULL
);

ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;
CREATE INDEX "leads_created_at_idx" ON "leads" USING btree ("created_at");
CREATE INDEX "sessions_last_seen_idx" ON "sessions" USING btree ("last_seen");
-- Only the app's server reads and writes these tables. Keep the public API out.
revoke all on table public.leads, public.sessions, public.rate_limits from anon, authenticated;
