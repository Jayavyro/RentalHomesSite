"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, BarChart3, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "./login.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@mariettamuse.com");
  const [password, setPassword] = useState("Marietta2026!");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Invalid credentials");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.ambientGlow} aria-hidden="true" />
      <div className={styles.gridOverlay} aria-hidden="true" />

      <header className={styles.topBar}>
        <div className={styles.brandGroup}>
          <div className={styles.brandIcon}>
            <BarChart3 size={16} />
          </div>
          <div>
            <strong>Marietta Pulse</strong>
            <span className={styles.badge}>Telemetry &amp; Leads</span>
          </div>
        </div>
        <Link className={styles.backBtn} href="/#masterplan">
          <ArrowLeft size={14} /> Back to Marietta Muse
        </Link>
      </header>

      <section className={styles.centerStage}>
        <div className={styles.card}>
          <div className={styles.cardGlowBar} aria-hidden="true" />
          <div className={styles.cardHeader}>
            <div className={styles.pillTag}>
              <Sparkles size={12} /> Admin Workspace
            </div>
            <h1>Sign in to your console</h1>
            <p>
              Inspect visitor acquisition, 1 BHK vs 2 BHK affinity funnels, and real-time enquiry attribution.
            </p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>
            <label>
              <span>Work Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@mariettamuse.com"
                required
              />
            </label>
            <label>
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
              />
            </label>

            {error && <div className={styles.error}>{error}</div>}

            <button type="submit" disabled={loading}>
              <span>{loading ? "Opening workspace..." : "Enter Console"}</span>
              <ArrowRight size={15} />
            </button>
          </form>

          <div className={styles.cardFooter}>
            <div className={styles.footerRow}>
              <ShieldCheck size={14} />
              <span>Pre-filled Demo Credentials</span>
            </div>
            <div className={styles.credPills}>
              <code>admin@mariettamuse.com</code>
              <code>Marietta2026!</code>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
