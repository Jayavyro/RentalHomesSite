import { NextResponse } from "next/server";
import {
  classifySource,
  ClickEvent,
  computePreferredCottage,
  detectCottageFromPath,
  readAnalyticsDB,
  saveAnalyticsDB,
  VisitorSession,
} from "@/lib/analytics-store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      sessionId?: string;
      type?: ClickEvent["type"];
      path?: string;
      label?: string;
      cottage?: "1BHK" | "2BHK";
      referrer?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      device?: "Desktop" | "Mobile" | "Tablet";
      liked?: boolean;
    };

    const sessionId = (body.sessionId || "").trim();
    if (!sessionId) {
      return NextResponse.json({ ok: false, error: "Missing sessionId" }, { status: 400 });
    }

    const db = readAnalyticsDB();
    const now = new Date().toISOString();
    const pagePath = body.path || "/";
    const cottage = body.cottage || detectCottageFromPath(pagePath);

    let session: VisitorSession | undefined = db.sessions[sessionId];
    if (!session) {
      const ref = body.referrer || "";
      session = {
        sessionId,
        firstSeen: now,
        lastSeen: now,
        referrer: ref || "Direct",
        sourceLabel: classifySource(ref, body.utmSource),
        utmSource: body.utmSource,
        utmMedium: body.utmMedium,
        utmCampaign: body.utmCampaign,
        landingPage: pagePath,
        currentPage: pagePath,
        device: body.device || "Desktop",
        userAgent: request.headers.get("user-agent") || undefined,
        likedCottages: [],
        score1BHK: 0,
        score2BHK: 0,
        preferredCottage: "Undecided",
        events: [],
        submittedLeadIds: [],
      };
      db.sessions[sessionId] = session;
    }

    session.lastSeen = now;
    session.currentPage = pagePath;
    if (body.utmSource && !session.utmSource) {
      session.utmSource = body.utmSource;
      session.sourceLabel = classifySource(session.referrer, body.utmSource);
    }

    const eventType = body.type || "page_view";
    let points = 0;
    if (eventType === "page_view") {
      if (pagePath.endsWith("/interior")) points = 30;
      else if (pagePath.endsWith("/plan")) points = 20;
      else if (cottage) points = 12;
    } else if (eventType === "tour_room") {
      points = 15;
    } else if (eventType === "click") {
      points = 8;
    } else if (eventType === "cottage_like" && cottage) {
      if (body.liked === false) {
        session.likedCottages = session.likedCottages.filter((c) => c !== cottage);
        points = -40;
      } else {
        if (!session.likedCottages.includes(cottage)) {
          session.likedCottages.push(cottage);
        }
        points = 50;
      }
    }

    if (cottage === "1BHK") {
      session.score1BHK = Math.max(0, session.score1BHK + points);
    } else if (cottage === "2BHK") {
      session.score2BHK = Math.max(0, session.score2BHK + points);
    }

    session.preferredCottage = computePreferredCottage(session);

    const newEvent: ClickEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      type: eventType,
      path: pagePath,
      label: body.label || `Visited ${pagePath}`,
      cottage,
    };

    // Avoid duplicate consecutive page_view entries on fast refresh
    const lastEvt = session.events[session.events.length - 1];
    const isDuplicatePageView =
      lastEvt &&
      lastEvt.type === "page_view" &&
      eventType === "page_view" &&
      lastEvt.path === pagePath &&
      Date.now() - new Date(lastEvt.timestamp).getTime() < 2500;

    if (!isDuplicatePageView) {
      session.events.push(newEvent);
      if (session.events.length > 80) {
        session.events = session.events.slice(-80);
      }
    }

    saveAnalyticsDB(db);
    return NextResponse.json({
      ok: true,
      likedCottages: session.likedCottages,
      preferredCottage: session.preferredCottage,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to track event" }, { status: 500 });
  }
}

