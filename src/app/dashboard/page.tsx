"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, LogOut, Mail, Phone, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { AnalyticsDatabase, LeadRecord } from "@/lib/analytics-store";
import styles from "./dashboard.module.css";

type CottageFilter = "ALL" | "1BHK" | "2BHK" | "Undecided";
const PAGE_SIZE = 6;

export default function DashboardPage() {
  const router = useRouter();
  const [db, setDb] = useState<AnalyticsDatabase | null>(null);
  const [connected, setConnected] = useState(false);
  const [authError, setAuthError] = useState(false);
  const [filter, setFilter] = useState<CottageFilter>("ALL");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [expandedLeadId, setExpandedLeadId] = useState<string | null>(null);

  useEffect(() => {
    const source = new EventSource("/api/analytics/stream");

    source.onopen = () => {
      setConnected(true);
      setAuthError(false);
    };
    source.onmessage = (event) => {
      try {
        setDb(JSON.parse(event.data) as AnalyticsDatabase);
        setConnected(true);
      } catch {
        // Ignore malformed stream messages.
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

    return () => source.close();
  }, [router]);

  const leads = useMemo(() => {
    return [...(db?.leads ?? [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [db]);

  const filteredLeads = useMemo(() => {
    const query = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (filter !== "ALL" && lead.preferredCottage !== filter) return false;
      if (!query) return true;
      return [lead.name, lead.email, lead.phone, lead.interest, lead.message, lead.formSource]
        .some((value) => value?.toLowerCase().includes(query));
    });
  }, [leads, filter, search]);

  const counts = useMemo(() => ({
    oneBedroom: leads.filter((lead) => lead.preferredCottage === "1BHK").length,
    twoBedroom: leads.filter((lead) => lead.preferredCottage === "2BHK").length,
  }), [leads]);

  const changeFilter = (next: CottageFilter) => {
    setFilter(next);
    setVisibleCount(PAGE_SIZE);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  if (authError) return null;

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <Link href="/#masterplan" className={styles.brand} aria-label="Marietta Mews home">
          <span className={styles.brandMark} aria-hidden="true">M</span>
          <span>
            <strong>Marietta Mews</strong>
            <small>Private workspace</small>
          </span>
        </Link>
        <nav className={styles.topLinks} aria-label="Workspace links">
          <Link href="/#masterplan"><ArrowLeft size={14} /> Website</Link>
          <button type="button" onClick={handleLogout}><LogOut size={14} /> Sign out</button>
        </nav>
      </header>

      <main className={styles.main}>
        <div className={styles.pageHeading}>
          <div>
            <span className={styles.eyebrow}>Marietta Mews / Admin</span>
            <h1>Enquiries</h1>
            <p>Recent messages from people interested in Marietta Mews.</p>
          </div>
          <span className={`${styles.liveStatus} ${connected ? styles.liveStatusConnected : ""}`}>
            <i aria-hidden="true" /> {connected ? "Live updates" : "Connecting"}
          </span>
        </div>

        <section className={styles.summary} aria-label="Enquiry summary">
          <div className={styles.summaryItem}>
            <span>Total enquiries</span>
            <strong>{leads.length}</strong>
          </div>
          <div className={styles.summaryItem}>
            <span>1 BHK interest</span>
            <strong>{counts.oneBedroom}</strong>
          </div>
          <div className={styles.summaryItem}>
            <span>2 BHK interest</span>
            <strong>{counts.twoBedroom}</strong>
          </div>
        </section>

        <section className={styles.enquiries} aria-labelledby="enquiries-heading">
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.eyebrow}>Messages</span>
              <h2 id="enquiries-heading">All enquiries <span>({filteredLeads.length})</span></h2>
            </div>
            <label className={styles.searchBox}>
              <Search size={16} aria-hidden="true" />
              <span className={styles.srOnly}>Search enquiries</span>
              <input
                type="search"
                value={search}
                onChange={(event) => { setSearch(event.target.value); setVisibleCount(PAGE_SIZE); }}
                placeholder="Search enquiries"
              />
            </label>
          </div>

          <div className={styles.filters} role="group" aria-label="Filter by cottage interest">
            {(["ALL", "1BHK", "2BHK", "Undecided"] as const).map((option) => (
              <button
                key={option}
                type="button"
                className={filter === option ? styles.filterActive : styles.filterButton}
                onClick={() => changeFilter(option)}
                aria-pressed={filter === option}
              >
                {option === "ALL" ? "All" : option === "1BHK" ? "1 BHK" : option === "2BHK" ? "2 BHK" : "Undecided"}
              </button>
            ))}
          </div>

          <div className={styles.leadList}>
            {!db && <p className={styles.emptyState}>Loading enquiries…</p>}
            {db && filteredLeads.length === 0 && (
              <p className={styles.emptyState}>
                {leads.length === 0 ? "No enquiries yet. New messages will appear here." : "No enquiries match your search or filter."}
              </p>
            )}
            {filteredLeads.slice(0, visibleCount).map((lead: LeadRecord) => {
              const expanded = expandedLeadId === lead.id;
              return (
                <article key={lead.id} className={styles.leadCard}>
                  <div className={styles.leadHeader}>
                    <div>
                      <h3>{lead.name}</h3>
                      <span className={styles.interest}>{lead.interest || "General enquiry"}</span>
                    </div>
                    <time dateTime={lead.createdAt}>
                      {new Date(lead.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                    </time>
                  </div>

                  <div className={styles.contactRow}>
                    <a href={`mailto:${lead.email}`}><Mail size={15} /> {lead.email}</a>
                    {lead.phone && <a href={`tel:${lead.phone}`}><Phone size={15} /> {lead.phone}</a>}
                  </div>

                  <p className={styles.message}>{lead.message || "No message provided."}</p>

                  <div className={styles.leadFooter}>
                    <span>{lead.preferredCottage === "Undecided" ? "Cottage undecided" : `${lead.preferredCottage === "1BHK" ? "1 BHK" : "2 BHK"} preferred`}</span>
                    <button type="button" onClick={() => setExpandedLeadId(expanded ? null : lead.id)} aria-expanded={expanded}>
                      {expanded ? "Hide details" : "More details"}
                      {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>
                  </div>

                  {expanded && (
                    <div className={styles.extraDetails}>
                      <dl>
                        <div><dt>Enquiry form</dt><dd>{lead.formSource}</dd></div>
                        <div><dt>Source</dt><dd>{lead.sourceLabel}</dd></div>
                        {lead.referrer && <div><dt>Referrer</dt><dd>{lead.referrer}</dd></div>}
                      </dl>
                      {lead.journeySnapshot.length > 0 && (
                        <details className={styles.journey}>
                          <summary>View page journey ({lead.journeySnapshot.length} steps)</summary>
                          <ol>
                            {lead.journeySnapshot.map((step, index) => (
                              <li key={`${lead.id}-${index}`}>
                                <span>{step.label}</span>
                                <small>{step.path}</small>
                              </li>
                            ))}
                          </ol>
                        </details>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {filteredLeads.length > visibleCount && (
            <button type="button" className={styles.showMore} onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
              Show more enquiries <ArrowRight size={15} />
            </button>
          )}
        </section>
      </main>
    </div>
  );
}
