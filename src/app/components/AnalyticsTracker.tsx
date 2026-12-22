"use client";

import { Heart } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const SESSION_KEY = "marietta_session_id";
const LIKES_KEY = "marietta_liked_cottages";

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
  const [likedCottages, setLikedCottages] = useState<("1BHK" | "2BHK")[]>([]);

  const activeCottage: "1BHK" | "2BHK" | undefined = pathname.startsWith("/cottages/one-bedroom")
    ? "1BHK"
    : pathname.startsWith("/cottages/two-bedroom")
      ? "2BHK"
      : undefined;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LIKES_KEY);
      if (saved) setLikedCottages(JSON.parse(saved));
    } catch {
      // Ignore storage parse error
    }
  }, []);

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

      const sessionId = getOrCreateSessionId();
      void fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          type: isRoomSwitch ? "tour_room" : "click",
          path: pathname,
          label: isRoomSwitch ? `Viewed ${rawLabel} in ${cottage || ""} Tour` : `Clicked "${rawLabel}"`,
          cottage,
          device: getDeviceType(),
        }),
      }).catch(() => {});
    };

    document.addEventListener("click", handleClick, { capture: true });
    return () => document.removeEventListener("click", handleClick, { capture: true });
  }, [pathname, activeCottage]);

  const toggleLike = () => {
    if (!activeCottage) return;
    const currentlyLiked = likedCottages.includes(activeCottage);
    const updated = currentlyLiked
      ? likedCottages.filter((c) => c !== activeCottage)
      : [...likedCottages, activeCottage];

    setLikedCottages(updated);
    try {
      window.localStorage.setItem(LIKES_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage error
    }

    const sessionId = getOrCreateSessionId();
    void fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        type: "cottage_like",
        path: pathname,
        cottage: activeCottage,
        liked: !currentlyLiked,
        label: !currentlyLiked
          ? `Liked ${activeCottage === "1BHK" ? "1 BHK" : "2 BHK"} Cottage ♥`
          : `Unliked ${activeCottage === "1BHK" ? "1 BHK" : "2 BHK"} Cottage`,
        device: getDeviceType(),
      }),
    }).catch(() => {});
  };

  if (!activeCottage) return null;

  const isLiked = likedCottages.includes(activeCottage);
  const isDarkScene = pathname.endsWith("/interior");

  return (
    <button
      type="button"
      data-ignore-track="true"
      onClick={toggleLike}
      aria-pressed={isLiked}
      aria-label={isLiked ? `Saved ${activeCottage} as favorite` : `Like ${activeCottage} cottage`}
      style={{
        position: "fixed",
        zIndex: 45,
        top: "84px",
        right: "clamp(20px, 4vw, 68px)",
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        padding: "9px 15px",
        borderRadius: "999px",
        border: isLiked
          ? "1px solid #c9a66b"
          : isDarkScene
            ? "1px solid rgba(255,255,255,0.45)"
            : "1px solid rgba(53,45,36,0.28)",
        background: isLiked
          ? "#263f30"
          : isDarkScene
            ? "rgba(20,37,27,0.72)"
            : "rgba(255,255,255,0.75)",
        color: isLiked ? "#f6eee1" : isDarkScene ? "#fff" : "#2c3a30",
        backdropFilter: "blur(10px)",
        boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
        font: "500 8.5px var(--sans)",
        letterSpacing: "0.16em",
        textTransform: "uppercase",
        cursor: "pointer",
        transition: "all 0.2s ease",
      }}
    >
      <Heart
        size={13}
        fill={isLiked ? "#e07a5f" : "none"}
        color={isLiked ? "#e07a5f" : "currentColor"}
      />
      <span>
        {isLiked
          ? `Liked ${activeCottage === "1BHK" ? "1 BHK" : "2 BHK"}`
          : `Like ${activeCottage === "1BHK" ? "1 BHK" : "2 BHK"}`}
      </span>
    </button>
  );
}

