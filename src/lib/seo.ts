import type { Metadata } from "next";

// Set NEXT_PUBLIC_SITE_URL in .env. Canonical links, social cards, sitemap and robots all follow it.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://mariettamews.com").replace(/\/+$/, "");
export const SITE_NAME = "Marietta Mews";

const OG_IMAGE = { url: "/og-image.png", width: 1200, height: 630, alt: `${SITE_NAME} logo` };

/** Title, description, canonical and social cards for one public route. */
export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", url: path, title, description, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}
