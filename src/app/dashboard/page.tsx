"use client";

import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Heart,
  Home,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Monitor,
  MousePointerClick,
  Radio,
  Search,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { AnalyticsDatabase, LeadRecord, VisitorSession } from "@/lib/analytics-store";
import styles from "./dashboard.module.css";

type ActiveTab = "overview" | "cottages" | "leads" | "sessions";

export default function DashboardPage() {
  const router = useRouter();
  const [db, setDb] = useState<AnalyticsDatabase | null>(null);
  const [connected, setConnected] = useState(false);
  const [authError, setAuthError] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [cottageFilter, setCottageFilter] = useState<"ALL" | "1BHK" | "2BHK">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedLeadId, setExpandedLeadId] = useState<string | null>(null);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const updateNow = () => setNow(Date.now());
    updateNow();
    const timer = window.setInterval(updateNow, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const source = new EventSource("/api/analytics/stream");

    source.onopen = () => {
      setConnected(true);
      setAuthError(false);
    };

    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as AnalyticsDatabase;
        setDb(parsed);
        setConnected(true);
      } catch {
        // Ignore malformed payload
      }
    };

    source.onerror = () => {
      setConnected(false);
      void fetch("/api/analytics/stream", { method: "HEAD" }).then((res) => {
        if (res.status === 401) {
          setAuthError(true);
          source.close();
          router.push("/login");
        }
      });
    };

    return () => {
      source.close();
    };
  }, [router]);

  const sessions = useMemo<VisitorSession[]>(() => {
    if (!db) return [];
    return Object.values(db.sessions).sort(
      (a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime()
    );
  }, [db]);

  const analytics = useMemo(() => {
    const pageViewsByRoute: Record<string, number> = {};
    const landingPages: Record<string, number> = {};
    const exitPages: Record<string, number> = {};
    const sources: Record<string, number> = {};
    const referrers: Record<string, number> = {};
    const utmCampaigns: Record<string, number> = {};
    const devices: Record<string, number> = { Desktop: 0, Mobile: 0, Tablet: 0 };
    const topClickedLabels: Record<string, number> = {};
    const formSources: Record<string, number> = {};
    const interestCategories: Record<string, number> = {};

    const funnel = {
      "1BHK": { overview: 0, plan: 0, tour: 0, roomClicks: 0, likes: 0, leads: 0, totalScore: 0 },
      "2BHK": { overview: 0, plan: 0, tour: 0, roomClicks: 0, likes: 0, leads: 0, totalScore: 0 },
    };

    const roomViews: Record<string, number> = {
      "1BHK · Bedroom": 0,
      "1BHK · Bath & Laundry": 0,
      "1BHK · Kitchen & Living": 0,
      "1BHK · Outdoor Deck": 0,
      "2BHK · Bedroom": 0,
      "2BHK · Kitchen": 0,
      "2BHK · Living room": 0,
    };

    let totalPageViews = 0;
    let totalClicks = 0;
    let totalLikes = 0;
    let totalDurationSec = 0;
    let multiEventSessions = 0;
    let activeNowCount = 0;
    const liveEventStream: {
      id: string;
      sessionId: string;
      timestamp: string;
      sourceLabel: string;
      device: string;
      type: string;
      path: string;
      label: string;
      cottage?: "1BHK" | "2BHK";
    }[] = [];

    for (const s of sessions) {
      sources[s.sourceLabel] = (sources[s.sourceLabel] || 0) + 1;
      referrers[s.referrer || "Direct"] = (referrers[s.referrer || "Direct"] || 0) + 1;
      if (s.utmCampaign) {
        utmCampaigns[`${s.utmSource || "utm"} / ${s.utmCampaign}`] =
          (utmCampaigns[`${s.utmSource || "utm"} / ${s.utmCampaign}`] || 0) + 1;
      }
      landingPages[s.landingPage] = (landingPages[s.landingPage] || 0) + 1;
      exitPages[s.currentPage] = (exitPages[s.currentPage] || 0) + 1;
      devices[s.device] = (devices[s.device] || 0) + 1;

      const dur = Math.max(
        5,
        Math.round((new Date(s.lastSeen).getTime() - new Date(s.firstSeen).getTime()) / 1000)
      );
      totalDurationSec += dur;
      if (s.events.length > 1) multiEventSessions++;
      if (now - new Date(s.lastSeen).getTime() < 1000 * 60 * 15) activeNowCount++;

      funnel["1BHK"].totalScore += s.score1BHK;
      funnel["2BHK"].totalScore += s.score2BHK;

      if (s.likedCottages.includes("1BHK")) {
        funnel["1BHK"].likes++;
        totalLikes++;
      }
      if (s.likedCottages.includes("2BHK")) {
        funnel["2BHK"].likes++;
        totalLikes++;
      }

      let visited1Overview = false,
        visited1Plan = false,
        visited1Tour = false;
      let visited2Overview = false,
        visited2Plan = false,
        visited2Tour = false;

      for (const evt of s.events) {
        liveEventStream.push({
          id: evt.id,
          sessionId: s.sessionId,
          timestamp: evt.timestamp,
          sourceLabel: s.sourceLabel,
          device: s.device,
          type: evt.type,
          path: evt.path,
          label: evt.label,
          cottage: evt.cottage,
        });

        if (evt.type === "page_view") {
          totalPageViews++;
          pageViewsByRoute[evt.path] = (pageViewsByRoute[evt.path] || 0) + 1;
        } else {
          totalClicks++;
          topClickedLabels[evt.label] = (topClickedLabels[evt.label] || 0) + 1;
        }

        if (evt.path === "/cottages/one-bedroom" || evt.cottage === "1BHK") visited1Overview = true;
        if (evt.path === "/cottages/one-bedroom/plan") visited1Plan = true;
        if (evt.path === "/cottages/one-bedroom/interior") visited1Tour = true;

        if (evt.path === "/cottages/two-bedroom" || evt.cottage === "2BHK") visited2Overview = true;
        if (evt.path === "/cottages/two-bedroom/plan") visited2Plan = true;
        if (evt.path === "/cottages/two-bedroom/interior") visited2Tour = true;

        if (evt.type === "tour_room") {
          if (evt.cottage === "1BHK") {
            funnel["1BHK"].roomClicks++;
            if (/bedroom/i.test(evt.label)) roomViews["1BHK · Bedroom"]++;
            if (/bath|laundry/i.test(evt.label)) roomViews["1BHK · Bath & Laundry"]++;
            if (/kitchen/i.test(evt.label)) roomViews["1BHK · Kitchen & Living"]++;
            if (/deck/i.test(evt.label)) roomViews["1BHK · Outdoor Deck"]++;
          } else if (evt.cottage === "2BHK") {
            funnel["2BHK"].roomClicks++;
            if (/bedroom/i.test(evt.label)) roomViews["2BHK · Bedroom"]++;
            if (/kitchen/i.test(evt.label)) roomViews["2BHK · Kitchen"]++;
            if (/living/i.test(evt.label)) roomViews["2BHK · Living room"]++;
          }
        }
      }

      if (visited1Overview) funnel["1BHK"].overview++;
      if (visited1Plan) funnel["1BHK"].plan++;
      if (visited1Tour) funnel["1BHK"].tour++;

      if (visited2Overview) funnel["2BHK"].overview++;
      if (visited2Plan) funnel["2BHK"].plan++;
      if (visited2Tour) funnel["2BHK"].tour++;
    }

    for (const lead of db?.leads || []) {
      formSources[lead.formSource] = (formSources[lead.formSource] || 0) + 1;
      interestCategories[lead.interest] = (interestCategories[lead.interest] || 0) + 1;
      if (lead.preferredCottage === "1BHK") funnel["1BHK"].leads++;
      if (lead.preferredCottage === "2BHK") funnel["2BHK"].leads++;
    }

    liveEventStream.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const sortEntries = (obj: Record<string, number>) =>
      Object.entries(obj).sort((a, b) => b[1] - a[1]);

    const totalVisitors = sessions.length;
    const totalLeads = db?.leads.length || 0;
    const conversionRate = totalVisitors ? ((totalLeads / totalVisitors) * 100).toFixed(1) : "0.0";
    const engagementRate = totalVisitors
      ? Math.round((multiEventSessions / totalVisitors) * 100)
      : 0;
    const avgDurationSec = totalVisitors ? Math.round(totalDurationSec / totalVisitors) : 0;

    return {
      totalVisitors,
      activeNowCount,
      totalPageViews,
      totalClicks,
      totalLikes,
      totalLeads,
      conversionRate,
      engagementRate,
      avgDurationSec,
      funnel,
      topRoutes: sortEntries(pageViewsByRoute),
      topLandingPages: sortEntries(landingPages),
      topExitPages: sortEntries(exitPages),
      topSources: sortEntries(sources),
      topReferrers: sortEntries(referrers),
      topCampaigns: sortEntries(utmCampaigns),
      topClicks: sortEntries(topClickedLabels).slice(0, 8),
      topFormSources: sortEntries(formSources),
      topInterests: sortEntries(interestCategories),
      topRooms: sortEntries(roomViews),
      devices: sortEntries(devices),
      liveEventStream: liveEventStream.slice(0, 25),
    };
  }, [sessions, db, now]);

  const filteredLeads = useMemo<LeadRecord[]>(() => {
    if (!db) return [];
    return db.leads.filter((lead) => {
      const matchesCottage =
        cottageFilter === "ALL" ? true : lead.preferredCottage === cottageFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        lead.name.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.formSource.toLowerCase().includes(q) ||
        lead.sourceLabel.toLowerCase().includes(q) ||
        lead.interest.toLowerCase().includes(q);
      return matchesCottage && matchesSearch;
    });
  }, [db, cottageFilter, searchQuery]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const exportMarkdownReport = () => {
    if (!db) return;
    const lines: string[] = [
      "# Marietta Muse — Visitor & Lead Attribution Report",
      `Generated: ${new Date().toLocaleString()}`,
      "",
      "## 1. Executive KPIs",
      `- **Unique Visitors**: ${analytics.totalVisitors} (${analytics.activeNowCount} active in last 15m)`,
      `- **Total Page Views**: ${analytics.totalPageViews}`,
      `- **Total Clicks & Interactions**: ${analytics.totalClicks}`,
      `- **Engagement Rate**: ${analytics.engagementRate}% (Avg Session Duration: ${Math.floor(analytics.avgDurationSec / 60)}m ${analytics.avgDurationSec % 60}s)`,
      `- **Form Conversion Rate**: ${analytics.conversionRate}% (${analytics.totalLeads} leads)`,
      "",
      "## 2. Cottage Conversion Funnel (1 BHK vs 2 BHK)",
      "| Metric | 1 BHK · One-Bedroom | 2 BHK · Two-Bedroom |",
      "|---|---|---|",
      `| Cottage Overview Visits | ${analytics.funnel["1BHK"].overview} | ${analytics.funnel["2BHK"].overview} |`,
      `| Floor Plan Views (/plan) | ${analytics.funnel["1BHK"].plan} | ${analytics.funnel["2BHK"].plan} |`,
      `| Interior Video Tours (/interior) | ${analytics.funnel["1BHK"].tour} | ${analytics.funnel["2BHK"].tour} |`,
      `| Room Walkthrough Clicks | ${analytics.funnel["1BHK"].roomClicks} | ${analytics.funnel["2BHK"].roomClicks} |`,
      `| Explicit Likes (♥) | ${analytics.funnel["1BHK"].likes} | ${analytics.funnel["2BHK"].likes} |`,
      `| Form Leads Attributed | ${analytics.funnel["1BHK"].leads} | ${analytics.funnel["2BHK"].leads} |`,
      `| Cumulative Affinity Score | ${analytics.funnel["1BHK"].totalScore} pts | ${analytics.funnel["2BHK"].totalScore} pts |`,
      "",
      "## 3. Traffic Acquisition Sources",
      ...analytics.topSources.map(([src, count]) => `- **${src}**: ${count} visitors`),
      "",
      "## 4. Top Visited Routes",
      ...analytics.topRoutes.map(([route, count]) => `- \`${route}\`: ${count} views`),
      "",
      "## 5. Form Submissions & Full Click Attribution",
    ];

    for (const lead of db.leads) {
      lines.push(`### ${lead.name} <${lead.email}> ${lead.phone ? `(${lead.phone})` : ""}`);
      lines.push(`- **Form Filled At**: ${lead.formSource} (\`${lead.pagePath}\`)`);
      lines.push(`- **Traffic Source**: ${lead.sourceLabel} (Referrer: \`${lead.referrer}\`)`);
      lines.push(`- **Preferred / Liked Cottage**: **${lead.preferredCottage}** (Explicit Likes: ${lead.likedCottages.join(", ") || "None"})`);
      lines.push(`- **Selected Interest**: ${lead.interest}`);
      lines.push(`- **Message**: "${lead.message}"`);
      lines.push(`- **Chronological Click Trail (${lead.journeySnapshot.length} steps)**:`);
      for (const step of lead.journeySnapshot) {
        lines.push(`  1. \`[${new Date(step.timestamp).toLocaleTimeString()}]\` \`${step.path}\` — ${step.label}`);
      }
      lines.push("");
    }

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `marietta-muse-telemetry-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authError) return null;

  return (
    <div className={styles.layout}>
      <div className={styles.ambientMesh} aria-hidden="true" />

      {/* Left shadcn/ui Sidebar Navigation */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarBrand}>
          <div className={styles.brandOrb}>
            <BarChart3 size={17} />
          </div>
          <div>
            <strong>Marietta Pulse</strong>
            <span>shadcn · Framer Telemetry</span>
          </div>
        </div>

        <div className={styles.navGroupLabel}>Workspace Views</div>
        <nav className={styles.sideNav} aria-label="Dashboard sections">
          <button
            type="button"
            className={activeTab === "overview" ? styles.sideItemActive : styles.sideItem}
            onClick={() => setActiveTab("overview")}
          >
            <LayoutDashboard size={15} />
            <span>Overview &amp; Pointers</span>
          </button>

          <button
            type="button"
            className={activeTab === "cottages" ? styles.sideItemActive : styles.sideItem}
            onClick={() => setActiveTab("cottages")}
          >
            <Heart size={15} />
            <span>1 BHK vs 2 BHK Funnel</span>
          </button>

          <button
            type="button"
            className={activeTab === "leads" ? styles.sideItemActive : styles.sideItem}
            onClick={() => setActiveTab("leads")}
          >
            <Mail size={15} />
            <span>Form Attribution</span>
            <em className={styles.countChip}>{analytics.totalLeads}</em>
          </button>

          <button
            type="button"
            className={activeTab === "sessions" ? styles.sideItemActive : styles.sideItem}
            onClick={() => setActiveTab("sessions")}
          >
            <Compass size={15} />
            <span>Visitor Journeys</span>
            <em className={styles.countChip}>{analytics.totalVisitors}</em>
          </button>
        </nav>

        <div className={styles.navGroupLabel}>Quick Jump</div>
        <div className={styles.quickLinks}>
          <Link href="/#masterplan">
            <Home size={14} /> Masterplan Home <ExternalLink size={12} />
          </Link>
          <Link href="/cottages/one-bedroom">
            <Sparkles size={14} /> 1 BHK Cottage <ExternalLink size={12} />
          </Link>
          <Link href="/cottages/two-bedroom">
            <Sparkles size={14} /> 2 BHK Cottage <ExternalLink size={12} />
          </Link>
          <Link href="/contact">
            <FileText size={14} /> Contact Form <ExternalLink size={12} />
          </Link>
        </div>

        <div className={styles.sidebarFooter}>
          <div className={`${styles.sseCard} ${connected ? styles.sseConnected : ""}`}>
            <div className={styles.sseHeader}>
              <Radio size={13} />
              <strong>{connected ? "SSE Stream Online" : "Connecting SSE..."}</strong>
            </div>
            <p>{analytics.activeNowCount} active visitors in last 15m</p>
          </div>

          <button type="button" className={styles.logoutFullBtn} onClick={handleLogout}>
            <LogOut size={14} /> Sign out of Admin
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={styles.mainArea}>
        {/* Top Command Header */}
        <header className={styles.topbar}>
          <div className={styles.titleBlock}>
            <span className={styles.breadcrumb}>
              Marietta Muse <i>/</i>{" "}
              {activeTab === "overview"
                ? "Executive Telemetry"
                : activeTab === "cottages"
                  ? "Cottage Affinity & Rooms"
                  : activeTab === "leads"
                    ? "Enquiry Form Attribution"
                    : "Visitor Click Streams"}
            </span>
            <h1>
              {activeTab === "overview"
                ? "Visitor Acquisition & Conversion Console"
                : activeTab === "cottages"
                  ? "1 BHK vs 2 BHK Engagement Funnel"
                  : activeTab === "leads"
                    ? "Form Submissions & Journey Inspector"
                    : "Real-Time Visitor Click Paths"}
            </h1>
          </div>

          <div className={styles.topActions}>
            <div className={styles.searchPill}>
              <Search size={14} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== "leads") setActiveTab("leads");
                }}
                placeholder="Search leads, sources, forms..."
              />
            </div>

            <button type="button" className={styles.primaryActionBtn} onClick={exportMarkdownReport}>
              <Download size={14} /> Export .MD Report
            </button>
          </div>
        </header>

        <main className={styles.contentGrid}>
          {/* 6 Framer Bento KPI Cards with Mini Visual Sparkbars */}
          <section className={styles.bentoKpiGrid} aria-label="Key telemetry pointers">
            <article className={styles.bentoKpi}>
              <div className={styles.kpiTop}>
                <span>Unique Visitors</span>
                <div className={styles.iconBadgeIndigo}>
                  <Users size={15} />
                </div>
              </div>
              <div className={styles.kpiMain}>
                <strong>{analytics.totalVisitors}</strong>
                <span className={styles.chipEmerald}>+{analytics.activeNowCount} active</span>
              </div>
              <p>
                Top channel: <b>{analytics.topSources[0]?.[0] || "Direct"}</b> ({analytics.topSources[0]?.[1] || 0})
              </p>
            </article>

            <article className={styles.bentoKpi}>
              <div className={styles.kpiTop}>
                <span>Page Views</span>
                <div className={styles.iconBadgeViolet}>
                  <Globe size={15} />
                </div>
              </div>
              <div className={styles.kpiMain}>
                <strong>{analytics.totalPageViews}</strong>
                <span className={styles.chipMuted}>
                  {(analytics.totalVisitors ? analytics.totalPageViews / analytics.totalVisitors : 0).toFixed(1)} / session
                </span>
              </div>
              <p>
                Top route: <code>{analytics.topRoutes[0]?.[0] || "/"}</code>
              </p>
            </article>

            <article className={styles.bentoKpi}>
              <div className={styles.kpiTop}>
                <span>Clicks &amp; Room Views</span>
                <div className={styles.iconBadgeAmber}>
                  <MousePointerClick size={15} />
                </div>
              </div>
              <div className={styles.kpiMain}>
                <strong>{analytics.totalClicks}</strong>
                <span className={styles.chipIndigo}>{analytics.engagementRate}% engaged</span>
              </div>
              <p>
                {analytics.funnel["1BHK"].tour + analytics.funnel["2BHK"].tour} interior video tours started
              </p>
            </article>

            <article className={styles.bentoKpi}>
              <div className={styles.kpiTop}>
                <span>Cottage Likes (1BHK vs 2BHK)</span>
                <div className={styles.iconBadgeRose}>
                  <Heart size={15} />
                </div>
              </div>
              <div className={styles.kpiMain}>
                <strong>
                  {analytics.funnel["1BHK"].likes} <em>:</em> {analytics.funnel["2BHK"].likes}
                </strong>
                <span className={styles.chipRose}>♥ Saved</span>
              </div>
              <p>
                Affinity score: <b>{analytics.funnel["1BHK"].totalScore}pt</b> vs{" "}
                <b>{analytics.funnel["2BHK"].totalScore}pt</b>
              </p>
            </article>

            <article className={styles.bentoKpi}>
              <div className={styles.kpiTop}>
                <span>Form Submissions</span>
                <div className={styles.iconBadgeEmerald}>
                  <Mail size={15} />
                </div>
              </div>
              <div className={styles.kpiMain}>
                <strong>{analytics.totalLeads}</strong>
                <span className={styles.chipEmerald}>{analytics.conversionRate}% CVR</span>
              </div>
              <p>
                Top form: <b>{analytics.topFormSources[0]?.[0] || "Contact Page"}</b>
              </p>
            </article>

            <article className={styles.bentoKpi}>
              <div className={styles.kpiTop}>
                <span>Avg. Session Dwell</span>
                <div className={styles.iconBadgeCyan}>
                  <Clock size={15} />
                </div>
              </div>
              <div className={styles.kpiMain}>
                <strong>
                  {Math.floor(analytics.avgDurationSec / 60)}m {analytics.avgDurationSec % 60}s
                </strong>
                <span className={styles.chipMuted}>active time</span>
              </div>
              <p>
                {analytics.funnel["1BHK"].roomClicks + analytics.funnel["2BHK"].roomClicks} room photos panned
              </p>
            </article>
          </section>

          {/* TAB 1: OVERVIEW & DATA POINTERS */}
          {activeTab === "overview" && (
            <>
              {/* Framer Split Funnel Card: 1 BHK vs 2 BHK */}
              <section className={styles.bentoCard}>
                <div className={styles.cardHeaderRow}>
                  <div>
                    <span className={styles.sectionEyebrow}>Cottage Conversion Pipeline</span>
                    <h2>Which Cottage Visitors Liked &amp; Explored (1 BHK vs 2 BHK)</h2>
                  </div>
                  <div className={styles.legendPills}>
                    <span className={styles.legendIndigo}><i /> 1 BHK · One-Bedroom</span>
                    <span className={styles.legendEmerald}><i /> 2 BHK · Two-Bedroom</span>
                  </div>
                </div>

                <div className={styles.funnelStagesGrid}>
                  {[
                    { step: "01", title: "Cottage Overview", k1: analytics.funnel["1BHK"].overview, k2: analytics.funnel["2BHK"].overview },
                    { step: "02", title: "3D Floor Plan", k1: analytics.funnel["1BHK"].plan, k2: analytics.funnel["2BHK"].plan },
                    { step: "03", title: "Interior Video Tour", k1: analytics.funnel["1BHK"].tour, k2: analytics.funnel["2BHK"].tour },
                    { step: "04", title: "Room Slides Clicked", k1: analytics.funnel["1BHK"].roomClicks, k2: analytics.funnel["2BHK"].roomClicks },
                    { step: "05", title: "Explicit Likes (♥)", k1: analytics.funnel["1BHK"].likes, k2: analytics.funnel["2BHK"].likes },
                    { step: "06", title: "Form Leads", k1: analytics.funnel["1BHK"].leads, k2: analytics.funnel["2BHK"].leads },
                  ].map((item) => {
                    const max = Math.max(1, item.k1, item.k2);
                    return (
                      <div key={item.step} className={styles.stageBox}>
                        <div className={styles.stageHead}>
                          <span>STEP {item.step}</span>
                          <strong>{item.title}</strong>
                        </div>

                        <div className={styles.dualBarGroup}>
                          <div className={styles.barMetric}>
                            <div className={styles.barMeta}>
                              <span>1 BHK</span>
                              <b>{item.k1}</b>
                            </div>
                            <div className={styles.barRail}>
                              <div
                                className={styles.barFillIndigo}
                                style={{ width: `${Math.max(8, Math.round((item.k1 / max) * 100))}%` }}
                              />
                            </div>
                          </div>

                          <div className={styles.barMetric}>
                            <div className={styles.barMeta}>
                              <span>2 BHK</span>
                              <b>{item.k2}</b>
                            </div>
                            <div className={styles.barRail}>
                              <div
                                className={styles.barFillEmerald}
                                style={{ width: `${Math.max(8, Math.round((item.k2 / max) * 100))}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 3-Column Bento Pointers: Acquisition Sources | Top Routes & Entry | Where They Clicked & Form Origin */}
              <section className={styles.threeBentoGrid}>
                {/* Pointer Card 1: Where Visitors Came From */}
                <article className={styles.bentoCard}>
                  <div className={styles.cardHeaderRow}>
                    <div>
                      <span className={styles.sectionEyebrow}>Acquisition Channels</span>
                      <h3>Where Visitors Came From</h3>
                    </div>
                    <Compass size={16} className={styles.headerIcon} />
                  </div>

                  <ul className={styles.meterList}>
                    {analytics.topSources.map(([src, count]) => {
                      const pct = analytics.totalVisitors
                        ? Math.round((count / analytics.totalVisitors) * 100)
                        : 0;
                      return (
                        <li key={src}>
                          <div className={styles.meterBarViolet} style={{ width: `${Math.max(5, pct)}%` }} />
                          <span className={styles.meterLabel}>{src}</span>
                          <span className={styles.meterRight}>
                            <strong>{count}</strong>
                            <small>{pct}%</small>
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <div className={styles.subHeader}>Referrers &amp; UTM Campaigns</div>
                  <ul className={styles.compactKeyVal}>
                    {analytics.topReferrers.slice(0, 3).map(([ref, count]) => (
                      <li key={ref}>
                        <span>{ref}</span>
                        <strong>{count}</strong>
                      </li>
                    ))}
                    {analytics.topCampaigns.map(([camp, count]) => (
                      <li key={camp}>
                        <span className={styles.utmText}>UTM: {camp}</span>
                        <strong>{count}</strong>
                      </li>
                    ))}
                  </ul>
                </article>

                {/* Pointer Card 2: Top Pages & Entry Landing Routes */}
                <article className={styles.bentoCard}>
                  <div className={styles.cardHeaderRow}>
                    <div>
                      <span className={styles.sectionEyebrow}>Route Telemetry</span>
                      <h3>Top Visited Pages</h3>
                    </div>
                    <Globe size={16} className={styles.headerIcon} />
                  </div>

                  <ul className={styles.meterList}>
                    {analytics.topRoutes.map(([route, count]) => {
                      const pct = analytics.totalPageViews
                        ? Math.round((count / analytics.totalPageViews) * 100)
                        : 0;
                      return (
                        <li key={route}>
                          <div className={styles.meterBarIndigo} style={{ width: `${Math.max(5, pct)}%` }} />
                          <span className={styles.meterLabel}>
                            <code>{route}</code>
                          </span>
                          <span className={styles.meterRight}>
                            <strong>{count}</strong>
                            <small>{pct}%</small>
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <div className={styles.subHeader}>First Entry (Landing) Pages</div>
                  <ul className={styles.compactKeyVal}>
                    {analytics.topLandingPages.map(([route, count]) => (
                      <li key={route}>
                        <code>{route}</code>
                        <strong>{count} arrivals</strong>
                      </li>
                    ))}
                  </ul>
                </article>

                {/* Pointer Card 3: Where Visitors Clicked & Which Form Converted */}
                <article className={styles.bentoCard}>
                  <div className={styles.cardHeaderRow}>
                    <div>
                      <span className={styles.sectionEyebrow}>Interaction Hotspots</span>
                      <h3>Where Visitors Clicked</h3>
                    </div>
                    <MousePointerClick size={16} className={styles.headerIcon} />
                  </div>

                  <ul className={styles.meterList}>
                    {analytics.topClicks.map(([label, count]) => {
                      const maxC = analytics.topClicks[0]?.[1] || 1;
                      const pct = Math.round((count / maxC) * 100);
                      return (
                        <li key={label}>
                          <div className={styles.meterBarAmber} style={{ width: `${Math.max(6, pct)}%` }} />
                          <span className={styles.meterLabel}>{label}</span>
                          <span className={styles.meterRight}>
                            <strong>{count}</strong>
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <div className={styles.subHeader}>Form Conversion Origin &amp; Device</div>
                  <ul className={styles.compactKeyVal}>
                    {analytics.topFormSources.map(([fSrc, count]) => (
                      <li key={fSrc}>
                        <span className={styles.amberText}>{fSrc}</span>
                        <strong>{count} leads</strong>
                      </li>
                    ))}
                    {analytics.devices.map(([dev, count]) => (
                      <li key={dev}>
                        <span>
                          {dev === "Mobile" ? <Smartphone size={12} /> : <Monitor size={12} />} {dev}
                        </span>
                        <strong>{count} sessions</strong>
                      </li>
                    ))}
                  </ul>
                </article>
              </section>

              {/* Bottom Split: Form Leads with Full Attribution + Live SSE Pulse Feed */}
              <section className={styles.twoBentoGrid}>
                <article className={styles.bentoCard}>
                  <div className={styles.cardHeaderRow}>
                    <div>
                      <span className={styles.sectionEyebrow}>Lead Intelligence</span>
                      <h2>Recent Form Submissions &amp; Click Attribution</h2>
                    </div>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => setActiveTab("leads")}
                    >
                      All Leads ({analytics.totalLeads}) <ArrowUpRight size={13} />
                    </button>
                  </div>

                  <div className={styles.leadStack}>
                    {filteredLeads.slice(0, 4).map((lead) => {
                      const isExpanded = expandedLeadId === lead.id;
                      return (
                        <div key={lead.id} className={styles.leadBentoItem}>
                          <div className={styles.leadTopBar}>
                            <div>
                              <strong>{lead.name}</strong>
                              <a href={`mailto:${lead.email}`} className={styles.emailLink}>
                                {lead.email}
                              </a>
                              {lead.phone && <span className={styles.phoneText}> · {lead.phone}</span>}
                            </div>
                            <time className={styles.timestamp}>
                              {new Date(lead.createdAt).toLocaleString()}
                            </time>
                          </div>

                          <div className={styles.attributionBadges}>
                            <span className={styles.badgeSource}>
                              <Compass size={11} /> Came from: <b>{lead.sourceLabel}</b>
                            </span>
                            <span className={styles.badgeForm}>
                              <FileText size={11} /> Filled at: <b>{lead.formSource}</b>
                            </span>
                            <span
                              className={
                                lead.preferredCottage === "1BHK"
                                  ? styles.badge1BHK
                                  : lead.preferredCottage === "2BHK"
                                    ? styles.badge2BHK
                                    : styles.badgeNeutral
                              }
                            >
                              <Heart size={11} fill={lead.likedCottages.length ? "currentColor" : "none"} />{" "}
                              Preferred: <b>{lead.preferredCottage}</b> ({lead.interest})
                            </span>
                          </div>

                          <p className={styles.leadQuote}>&ldquo;{lead.message}&rdquo;</p>

                          <button
                            type="button"
                            className={styles.trailCollapseBtn}
                            onClick={() => setExpandedLeadId(isExpanded ? null : lead.id)}
                          >
                            <span>
                              {isExpanded ? "Hide" : "Inspect"} {lead.journeySnapshot.length}-step click trail prior to form
                            </span>
                            {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          </button>

                          {isExpanded && (
                            <ol className={styles.trailList}>
                              {lead.journeySnapshot.map((step, i) => (
                                <li key={`${lead.id}_s_${i}`}>
                                  <span className={styles.trailStepNum}>{String(i + 1).padStart(2, "0")}</span>
                                  <code>{step.path}</code>
                                  <span>{step.label}</span>
                                  <time>{new Date(step.timestamp).toLocaleTimeString()}</time>
                                </li>
                              ))}
                            </ol>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>

                {/* Live SSE Event Feed */}
                <article className={styles.bentoCard}>
                  <div className={styles.cardHeaderRow}>
                    <div>
                      <span className={styles.sectionEyebrow}>Real-Time Event Bus</span>
                      <h2>Live Visitor Telemetry Stream</h2>
                    </div>
                    <span className={styles.livePulseChip}>
                      <i /> LIVE SSE
                    </span>
                  </div>

                  <div className={styles.sseFeed}>
                    {analytics.liveEventStream.map((evt) => (
                      <div key={evt.id} className={styles.sseRow}>
                        <span
                          className={`${styles.evtBadge} ${
                            evt.type === "form_submit"
                              ? styles.evtLead
                              : evt.type === "cottage_like"
                                ? styles.evtLike
                                : evt.type === "tour_room"
                                  ? styles.evtTour
                                  : evt.type === "click"
                                    ? styles.evtClick
                                    : styles.evtView
                          }`}
                        >
                          {evt.type === "form_submit"
                            ? "LEAD"
                            : evt.type === "cottage_like"
                              ? "LIKE ♥"
                              : evt.type === "tour_room"
                                ? "ROOM"
                                : evt.type === "click"
                                  ? "CLICK"
                                  : "VIEW"}
                        </span>

                        <div className={styles.sseText}>
                          <strong>{evt.label}</strong>
                          <small>
                            <code>{evt.path}</code> · {evt.sourceLabel} · {evt.device}
                            {evt.cottage ? ` · ${evt.cottage}` : ""}
                          </small>
                        </div>

                        <time className={styles.sseTime}>
                          {new Date(evt.timestamp).toLocaleTimeString()}
                        </time>
                      </div>
                    ))}
                  </div>
                </article>
              </section>
            </>
          )}

          {/* TAB 2: COTTAGE FUNNEL & ROOM HEATMAP */}
          {activeTab === "cottages" && (
            <section className={styles.twoBentoGrid}>
              <article className={styles.bentoCard}>
                <div className={styles.cardHeaderRow}>
                  <div>
                    <span className={styles.sectionEyebrow}>Head-to-Head Comparison</span>
                    <h2>1 BHK vs 2 BHK Telemetry Matrix</h2>
                  </div>
                  <Sparkles size={16} className={styles.headerIcon} />
                </div>

                <table className={styles.shadcnTable}>
                  <thead>
                    <tr>
                      <th>Telemetry Pointer</th>
                      <th>1 BHK · One-Bedroom</th>
                      <th>2 BHK · Two-Bedroom</th>
                      <th>Leading Model</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { name: "Overview Page Visits", v1: analytics.funnel["1BHK"].overview, v2: analytics.funnel["2BHK"].overview },
                      { name: "3D Floor Plan Views (/plan)", v1: analytics.funnel["1BHK"].plan, v2: analytics.funnel["2BHK"].plan },
                      { name: "Interior Video Tours (/interior)", v1: analytics.funnel["1BHK"].tour, v2: analytics.funnel["2BHK"].tour },
                      { name: "Room Walkthrough Clicks", v1: analytics.funnel["1BHK"].roomClicks, v2: analytics.funnel["2BHK"].roomClicks },
                      { name: "Explicit Likes Saved (♥)", v1: analytics.funnel["1BHK"].likes, v2: analytics.funnel["2BHK"].likes },
                      { name: "Attributed Form Enquiries", v1: analytics.funnel["1BHK"].leads, v2: analytics.funnel["2BHK"].leads },
                      { name: "Total Affinity Score Points", v1: analytics.funnel["1BHK"].totalScore, v2: analytics.funnel["2BHK"].totalScore },
                    ].map((row) => (
                      <tr key={row.name}>
                        <td>{row.name}</td>
                        <td><strong>{row.v1}</strong></td>
                        <td><strong>{row.v2}</strong></td>
                        <td>
                          <span className={row.v1 >= row.v2 ? styles.badge1BHK : styles.badge2BHK}>
                            {row.v1 === row.v2 ? "Even" : row.v1 > row.v2 ? "1 BHK Leads" : "2 BHK Leads"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </article>

              <article className={styles.bentoCard}>
                <div className={styles.cardHeaderRow}>
                  <div>
                    <span className={styles.sectionEyebrow}>Room-by-Room Interest</span>
                    <h2>Interior Tour Room Popularity</h2>
                  </div>
                  <Layers size={16} className={styles.headerIcon} />
                </div>

                <ul className={styles.meterList}>
                  {analytics.topRooms.map(([roomName, count]) => {
                    const maxR = Math.max(1, analytics.topRooms[0]?.[1] || 1);
                    const pct = Math.round((count / maxR) * 100);
                    return (
                      <li key={roomName}>
                        <div className={styles.meterBarIndigo} style={{ width: `${Math.max(6, pct)}%` }} />
                        <span className={styles.meterLabel}>{roomName}</span>
                        <span className={styles.meterRight}>
                          <strong>{count} views</strong>
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className={styles.subHeader}>Form Interest Dropdown Breakdown</div>
                <ul className={styles.compactKeyVal}>
                  {analytics.topInterests.map(([interest, count]) => (
                    <li key={interest}>
                      <span>{interest}</span>
                      <strong>{count} enquiries</strong>
                    </li>
                  ))}
                </ul>
              </article>
            </section>
          )}

          {/* TAB 3: FORM ATTRIBUTION INSPECTOR */}
          {activeTab === "leads" && (
            <section className={styles.bentoCard}>
              <div className={styles.cardHeaderRow}>
                <div>
                  <span className={styles.sectionEyebrow}>Form Attribution &amp; Journey Trail</span>
                  <h2>All Enquiry Submissions ({filteredLeads.length})</h2>
                </div>

                <div className={styles.segmentedControl}>
                  {(["ALL", "1BHK", "2BHK"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      className={cottageFilter === f ? styles.segBtnActive : styles.segBtn}
                      onClick={() => setCottageFilter(f)}
                    >
                      {f === "ALL" ? "All Cottages" : `${f} Preferred`}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.leadStack}>
                {filteredLeads.map((lead) => {
                  const isExpanded = expandedLeadId === lead.id;
                  return (
                    <div key={lead.id} className={styles.leadBentoItem}>
                      <div className={styles.leadTopBar}>
                        <div>
                          <strong>{lead.name}</strong>
                          <a href={`mailto:${lead.email}`} className={styles.emailLink}>
                            {lead.email}
                          </a>
                          {lead.phone && <span className={styles.phoneText}> · {lead.phone}</span>}
                        </div>
                        <time className={styles.timestamp}>
                          {new Date(lead.createdAt).toLocaleString()}
                        </time>
                      </div>

                      <div className={styles.attributionBadges}>
                        <span className={styles.badgeSource}>
                          <Compass size={11} /> Came from: <b>{lead.sourceLabel}</b> ({lead.referrer})
                        </span>
                        <span className={styles.badgeForm}>
                          <FileText size={11} /> Filled Form: <b>{lead.formSource}</b>
                        </span>
                        <span
                          className={
                            lead.preferredCottage === "1BHK"
                              ? styles.badge1BHK
                              : lead.preferredCottage === "2BHK"
                                ? styles.badge2BHK
                                : styles.badgeNeutral
                          }
                        >
                          <Heart size={11} fill={lead.likedCottages.length ? "currentColor" : "none"} />{" "}
                          Preferred: <b>{lead.preferredCottage}</b> · Selected: <b>{lead.interest}</b>
                        </span>
                      </div>

                      <p className={styles.leadQuote}>&ldquo;{lead.message}&rdquo;</p>

                      <button
                        type="button"
                        className={styles.trailCollapseBtn}
                        onClick={() => setExpandedLeadId(isExpanded ? null : lead.id)}
                      >
                        <span>
                          {isExpanded ? "Hide" : "Show"} full {lead.journeySnapshot.length}-step click trail prior to form submission
                        </span>
                        {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>

                      {isExpanded && (
                        <ol className={styles.trailList}>
                          {lead.journeySnapshot.map((step, i) => (
                            <li key={`${lead.id}_f_${i}`}>
                              <span className={styles.trailStepNum}>{String(i + 1).padStart(2, "0")}</span>
                              <code>{step.path}</code>
                              <span>{step.label}</span>
                              <time>{new Date(step.timestamp).toLocaleTimeString()}</time>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* TAB 4: VISITOR SESSIONS & CLICK PATHS */}
          {activeTab === "sessions" && (
            <section className={styles.bentoCard}>
              <div className={styles.cardHeaderRow}>
                <div>
                  <span className={styles.sectionEyebrow}>First-Party Session Store</span>
                  <h2>All Tracked Visitor Journeys ({sessions.length})</h2>
                </div>
                <Activity size={16} className={styles.headerIcon} />
              </div>

              <div className={styles.leadStack}>
                {sessions.map((s) => {
                  const isOpen = expandedSessionId === s.sessionId;
                  const dwellSec = Math.max(
                    5,
                    Math.round((new Date(s.lastSeen).getTime() - new Date(s.firstSeen).getTime()) / 1000)
                  );
                  return (
                    <div key={s.sessionId} className={styles.leadBentoItem}>
                      <div className={styles.leadTopBar}>
                        <div className={styles.attributionBadges}>
                          <span className={styles.badgeSource}>
                            <Compass size={11} /> <b>{s.sourceLabel}</b>
                          </span>
                          <span className={styles.badgeNeutral}>
                            {s.device === "Mobile" ? <Smartphone size={11} /> : <Monitor size={11} />} {s.device}
                          </span>
                          <span className={styles.badgeNeutral}>
                            <TrendingUp size={11} /> Entry: <code>{s.landingPage}</code> → Current:{" "}
                            <code>{s.currentPage}</code>
                          </span>
                          <span
                            className={
                              s.preferredCottage === "1BHK"
                                ? styles.badge1BHK
                                : s.preferredCottage === "2BHK"
                                  ? styles.badge2BHK
                                  : styles.badgeNeutral
                            }
                          >
                            <Heart size={11} fill={s.likedCottages.length ? "currentColor" : "none"} />{" "}
                            Affinity: <b>{s.preferredCottage}</b> (1BHK: {s.score1BHK}pt · 2BHK: {s.score2BHK}pt)
                          </span>
                          {s.submittedLeadIds.length > 0 && (
                            <span className={styles.badgeConverted}>✓ Converted to Lead</span>
                          )}
                        </div>
                        <time className={styles.timestamp}>
                          Dwell: {Math.floor(dwellSec / 60)}m {dwellSec % 60}s ·{" "}
                          {new Date(s.lastSeen).toLocaleTimeString()}
                        </time>
                      </div>

                      <button
                        type="button"
                        className={styles.trailCollapseBtn}
                        onClick={() => setExpandedSessionId(isOpen ? null : s.sessionId)}
                      >
                        <span>
                          {isOpen ? "Hide" : "Inspect"} {s.events.length} chronological clicks &amp; page views (Session{" "}
                          <code>{s.sessionId.slice(0, 16)}</code>)
                        </span>
                        {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>

                      {isOpen && (
                        <ol className={styles.trailList}>
                          {s.events.map((evt, i) => (
                            <li key={evt.id}>
                              <span className={styles.trailStepNum}>{String(i + 1).padStart(2, "0")}</span>
                              <code>{evt.path}</code>
                              <span>{evt.label}</span>
                              <time>{new Date(evt.timestamp).toLocaleTimeString()}</time>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
