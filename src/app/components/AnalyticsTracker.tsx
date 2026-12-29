"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";

const SESSION_KEY = "marietta_session_id";
// Google Tag Manager loads Google Analytics. It is off until a container ID is set.
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;

function sendToGoogle(name: string, params: Record<string, string | undefined>) {
  (window as { dataLayer?: unknown[] }).dataLayer?.push({ event: name, ...params });
}

export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "";
  let id = window.localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    window.localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

function getDeviceType(): "Desktop" | "Mobile" | "Tablet" {
  if (typeof window === "undefined") return "Desktop";
  const w = window.innerWidth;
  if (w <= 760) return "Mobile";
  if (w <= 1024) return "Tablet";
  return "Desktop";
}

function describeRoute(pathname: string): { label: string; cottage?: "1BHK" | "2BHK" } {
  if (pathname === "/") return { label: "Viewed Masterplan Home (/)" };
  if (pathname === "/cottages") return { label: "Viewed Cottages Collection (/cottages)" };
  if (pathname === "/cottages/one-bedroom") return { label: "Viewed 1 BHK Cottage Overview", cottage: "1BHK" };
  if (pathname === "/cottages/one-bedroom/plan") return { label: "Opened 1 BHK Floor Plan", cottage: "1BHK" };
  if (pathname === "/cottages/one-bedroom/interior") return { label: "Started 1 BHK Interior Tour", cottage: "1BHK" };
  if (pathname === "/cottages/two-bedroom") return { label: "Viewed 2 BHK Cottage Overview", cottage: "2BHK" };
  if (pathname === "/cottages/two-bedroom/plan") return { label: "Opened 2 BHK Floor Plan", cottage: "2BHK" };
  if (pathname === "/cottages/two-bedroom/interior") return { label: "Started 2 BHK Interior Tour", cottage: "2BHK" };
  if (pathname === "/location") return { label: "Viewed Location & Regional Map (/location)" };
  if (pathname === "/contact") return { label: "Opened Contact Page (/contact)" };
  return { label: `Visited ${pathname}` };
}

export default function AnalyticsTracker() {
  const pathname = usePathname() || "/";

  const activeCottage: "1BHK" | "2BHK" | undefined = pathname.startsWith("/cottages/one-bedroom")
    ? "1BHK"
    : pathname.startsWith("/cottages/two-bedroom")
      ? "2BHK"
      : undefined;

  // Track route views automatically (skip admin routes)
  useEffect(() => {
    if (pathname.startsWith("/dashboard") || pathname.startsWith("/login")) return;
    const sessionId = getOrCreateSessionId();
    const params = new URLSearchParams(window.location.search);
    const { label, cottage } = describeRoute(pathname);

    void fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        type: "page_view",
        path: pathname,
        label,
        cottage,
        referrer: document.referrer || undefined,
        utmSource: params.get("utm_source") || undefined,
        utmMedium: params.get("utm_medium") || undefined,
        utmCampaign: params.get("utm_campaign") || undefined,
        device: getDeviceType(),
      }),
    }).catch(() => {});
  }, [pathname]);

  // Global click listener to capture key interactions across the site
  useEffect(() => {
    if (pathname.startsWith("/dashboard") || pathname.startsWith("/login")) return;

    const handleClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement | null)?.closest("a, button");
      if (!target) return;
      if (target.hasAttribute("data-ignore-track")) return;

      const text = (target.textContent || "").replace(/\s+/g, " ").trim();
      const aria = target.getAttribute("aria-label") || "";
      const href = target.getAttribute("href") || "";
      const rawLabel = text || aria || href;
      if (!rawLabel || rawLabel.length > 90) return;

      let cottage: "1BHK" | "2BHK" | undefined = activeCottage;
      if (/1\s*bhk|one[- ]bedroom/i.test(rawLabel) || href.includes("one-bedroom")) cottage = "1BHK";
      else if (/2\s*bhk|two[- ]bedroom/i.test(rawLabel) || href.includes("two-bedroom")) cottage = "2BHK";

      const isRoomSwitch =
        pathname.endsWith("/interior") &&
        /bedroom|bath|kitchen|living|deck/i.test(rawLabel) &&
        !/back to/i.test(rawLabel);

      sendToGoogle(isRoomSwitch ? "tour_room" : "site_click", { label: rawLabel, cottage });
      // Only room views feed the visitor summary shown with an enquiry. Other clicks go to Google alone.
      if (!isRoomSwitch) return;

      const sessionId = getOrCreateSessionId();
      void fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          type: "tour_room",
          path: pathname,
          label: `Viewed ${rawLabel} in ${cottage || ""} Tour`,
          cottage,
          device: getDeviceType(),
        }),
      }).catch(() => {});
    };

    document.addEventListener("click", handleClick, { capture: true });
    return () => document.removeEventListener("click", handleClick, { capture: true });
  }, [pathname, activeCottage]);

  if (!GTM_ID || pathname.startsWith("/dashboard") || pathname.startsWith("/login")) return null;

  return (
    <Script id="google-tag-manager" strategy="afterInteractive">
      {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;
f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
    </Script>
  );
}

