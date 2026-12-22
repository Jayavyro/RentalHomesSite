import { NextResponse } from "next/server";
import {
  classifySource,
  computePreferredCottage,
  LeadRecord,
  readAnalyticsDB,
  saveAnalyticsDB,
} from "@/lib/analytics-store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      sessionId?: string;
      name?: string;
      email?: string;
      phone?: string;
      interest?: string;
      message?: string;
      formSource?: string;
      pagePath?: string;
      referrer?: string;
    };

    const name = (body.name || "").trim();
    const email = (body.email || "").trim();
    if (!name || !email) {
      return NextResponse.json({ ok: false, error: "Name and email are required." }, { status: 400 });
    }

    const db = readAnalyticsDB();
    const now = new Date().toISOString();
    const sessionId = (body.sessionId || `sess_anon_${Date.now()}`).trim();
    const session = db.sessions[sessionId];

    // Determine if the user mentioned or selected 1BHK / 2BHK in the form dropdown
    const interestText = (body.interest || "General Enquiry").trim();
    let explicitCottage: "1BHK" | "2BHK" | undefined;
    if (/1\s*bhk|one[- ]bedroom/i.test(interestText)) explicitCottage = "1BHK";
    else if (/2\s*bhk|two[- ]bedroom/i.test(interestText)) explicitCottage = "2BHK";

    let lastCottageViewed: "1BHK" | "2BHK" | undefined = explicitCottage;
    if (session) {
      for (let i = session.events.length - 1; i >= 0; i--) {
        if (session.events[i].cottage) {
          lastCottageViewed = session.events[i].cottage;
          break;
        }
      }
      if (explicitCottage === "1BHK") session.score1BHK += 35;
      if (explicitCottage === "2BHK") session.score2BHK += 35;
      session.preferredCottage = computePreferredCottage(session);
      session.lastSeen = now;
      session.events.push({
        id: `evt_${Date.now()}`,
        timestamp: now,
        type: "form_submit",
        path: body.pagePath || "/contact",
        label: `Submitted Enquiry via ${body.formSource || "Contact Form"} (${interestText})`,
        cottage: explicitCottage || (session.preferredCottage !== "Undecided" ? session.preferredCottage : undefined),
      });
    }

    const preferredCottage: "1BHK" | "2BHK" | "Undecided" =
      explicitCottage || (session ? session.preferredCottage : "Undecided");

    const lead: LeadRecord = {
      id: `lead_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sessionId,
      createdAt: now,
      name,
      email,
      phone: (body.phone || "").trim() || undefined,
      interest: interestText,
      message: (body.message || "").trim(),
      formSource: body.formSource || "Contact Page (/contact)",
      pagePath: body.pagePath || "/contact",
      referrer: session?.referrer || body.referrer || "Direct",
      sourceLabel: session?.sourceLabel || classifySource(body.referrer || ""),
      preferredCottage,
      likedCottages: session?.likedCottages || (explicitCottage ? [explicitCottage] : []),
      lastCottageViewed,
      journeySnapshot: session
        ? session.events.map((e) => ({ timestamp: e.timestamp, path: e.path, label: e.label }))
        : [{ timestamp: now, path: body.pagePath || "/contact", label: `Submitted ${body.formSource || "Form"}` }],
    };

    if (session) {
      session.submittedLeadIds.push(lead.id);
    }

    db.leads.unshift(lead);
    saveAnalyticsDB(db);

    return NextResponse.json({ ok: true, leadId: lead.id });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not save enquiry." }, { status: 500 });
  }
}

