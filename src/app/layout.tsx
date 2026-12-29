import type { Metadata } from "next";
import AnalyticsTracker from "./components/AnalyticsTracker";
import { pageMetadata, SITE_NAME, SITE_URL } from "@/lib/seo";
import "./globals.css";

// Defaults, and the home page's own tags. Every other public route overrides them.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  ...pageMetadata(
    "/",
    "Marietta Mews — A Quieter Kind of Home",
    "Thoughtfully designed tiny homes in a nature-connected community in Marietta, Oklahoma.",
  ),
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/icon-512.png`,
  email: "hello@mariettamews.com",
  address: { "@type": "PostalAddress", addressLocality: "Marietta", addressRegion: "OK", addressCountry: "US" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
        />
        {children}
        <AnalyticsTracker />
      </body>
    </html>
  );
}
