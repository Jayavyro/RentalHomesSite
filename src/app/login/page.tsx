"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "./login.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      <header className={styles.topBar}>
        <div className={styles.brandGroup}>
          <div className={styles.brandIcon} aria-hidden="true">M</div>
          <div>
            <strong>Marietta Mews</strong>
            <span className={styles.badge}>Private workspace</span>
          </div>
        </div>
        <Link className={styles.backBtn} href="/#masterplan">
          <ArrowLeft size={14} /> Back to Marietta Mews
        </Link>
      </header>

      <section className={styles.centerStage}>
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <span className={styles.pillTag}>Marietta Mews / Admin</span>
            <h1>Welcome back.</h1>
            <p>Sign in to view enquiries and visitor activity.</p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>
            <label>
              <span>Work Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@mariettamews.com"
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
              <span>{loading ? "Signing in..." : "Sign in"}</span>
              <ArrowRight size={15} />
            </button>
          </form>

          <div className={styles.cardFooter}>
            <div className={styles.footerRow}>
              <ShieldCheck size={14} />
              <span>Private admin access</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
