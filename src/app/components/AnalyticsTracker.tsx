"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";

// Google Tag Manager loads Google Analytics. It is off until a container ID is set.
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;

function sendToGoogle(name: string, params: Record<string, string | undefined>) {
  (window as { dataLayer?: unknown[] }).dataLayer?.push({ event: name, ...params });
}

export default function AnalyticsTracker() {
  const pathname = usePathname() || "/";

  const activeCottage: "1BHK" | "2BHK" | undefined = pathname.startsWith("/cottages/one-bedroom")
    ? "1BHK"
    : pathname.startsWith("/cottages/two-bedroom")
      ? "2BHK"
      : undefined;

  // Page views are counted by Google Analytics itself. This reports button and link clicks.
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

