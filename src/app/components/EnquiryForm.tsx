"use client";

import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { getOrCreateSessionId } from "./AnalyticsTracker";

type EnquiryFormProps = {
  variant: "home" | "contact";
  formSource: string;
  pagePath: string;
};

export default function EnquiryForm({ variant, formSource, pagePath }: EnquiryFormProps) {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "submitting") return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const interest = String(formData.get("interest") || "").trim();
    const message = String(formData.get("message") || "").trim();

    setStatus("submitting");
    setErrorMsg("");

    try {
      const sessionId = getOrCreateSessionId();
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          website: String(formData.get("website") || ""),
          name,
          email,
          phone: phone || undefined,
          interest,
          message,
          formSource,
          pagePath,
          referrer: typeof document !== "undefined" ? document.referrer : undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setStatus("error");
        setErrorMsg(data.error || "Could not submit your enquiry. Please try again.");
        return;
      }
      form.reset();
      setStatus("success");
    } catch {
      setStatus("error");
      setErrorMsg("Network error while sending your enquiry. Please try again.");
    }
  };

  // Off-screen field for catching spam bots. People never see or reach it.
  const honeypot = (
    <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
      style={{ position: "absolute", left: "-10000px", width: 1, height: 1 }} />
  );

  if (variant === "home") {
    return (
      <form className="contact-form" onSubmit={handleSubmit}>
        {honeypot}
        <label>
          <span>Your name</span>
          <input type="text" name="name" autoComplete="name" placeholder="Full name" required />
        </label>
        <label>
          <span>Email address</span>
          <input type="email" name="email" autoComplete="email" placeholder="you@example.com" required />
        </label>
        <label>
          <span>I&apos;m interested in</span>
          <select name="interest" defaultValue="" required>
            <option value="" disabled>Select an option</option>
            <option>1 BHK · One-Bedroom Cottage</option>
            <option>2 BHK · Two-Bedroom Cottage</option>
            <option>Rental availability</option>
            <option>Location and visits</option>
            <option>Something else</option>
          </select>
        </label>
        <label className="message-field">
          <span>Your message</span>
          <textarea name="message" placeholder="Tell us what you would like to know" rows={4} required />
        </label>
        {status === "success" && (
          <p style={{ gridColumn: "1 / -1", margin: 0, display: "flex", alignItems: "center", gap: "8px", color: "#d0b98e", fontSize: "13px" }}>
            <CheckCircle2 size={16} /> Thank you — your enquiry has been received and logged in our dashboard.
          </p>
        )}
        {status === "error" && (
          <p style={{ gridColumn: "1 / -1", margin: 0, color: "#e88b78", fontSize: "13px" }}>{errorMsg}</p>
        )}
        <button type="submit" disabled={status === "submitting"}>
          {status === "submitting" ? "Sending..." : "Send enquiry"} <ArrowUpRight size={15} />
        </button>
      </form>
    );
  }

  return (
    <form className="cp-form" onSubmit={handleSubmit} aria-label="Contact form">
      <h2>Send an enquiry</h2>
      {honeypot}
      <div className="cp-row">
        <label htmlFor="name">
          <span>Your name</span>
          <input id="name" type="text" name="name" autoComplete="name" placeholder="Full name" required />
        </label>
        <label htmlFor="email">
          <span>Email address</span>
          <input id="email" type="email" name="email" autoComplete="email" placeholder="you@example.com" required />
        </label>
      </div>
      <label htmlFor="phone">
        <span>Phone (optional)</span>
        <input id="phone" type="tel" name="phone" autoComplete="tel" placeholder="(555) 000-0000" />
      </label>
      <label htmlFor="interest">
        <span>I’m interested in</span>
        <select id="interest" name="interest" defaultValue="" required>
          <option value="" disabled>Select an option</option>
          <option>1 BHK · One-Bedroom Cottage</option>
          <option>2 BHK · Two-Bedroom Cottage</option>
          <option>Rental availability</option>
          <option>Location and visits</option>
          <option>Something else</option>
        </select>
      </label>
      <label htmlFor="message">
        <span>Your message</span>
        <textarea id="message" name="message" rows={5} placeholder="Tell us what you would like to know" required />
      </label>
      {status === "success" && (
        <p style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px", color: "#bfa75a", fontSize: "13px" }}>
          <CheckCircle2 size={16} /> Thank you — your enquiry has been received. We will respond within one business day.
        </p>
      )}
      {status === "error" && (
        <p style={{ margin: 0, color: "#e88b78", fontSize: "13px" }}>{errorMsg}</p>
      )}
      <button type="submit" disabled={status === "submitting"}>
        {status === "submitting" ? "Sending..." : "Send enquiry"} <ArrowUpRight size={16} aria-hidden="true" />
      </button>
    </form>
  );
}

