import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

const paths = [
  "/",
  "/cottages",
  "/cottages/one-bedroom",
  "/cottages/one-bedroom/plan",
  "/cottages/one-bedroom/interior",
  "/cottages/two-bedroom",
  "/cottages/two-bedroom/plan",
  "/cottages/two-bedroom/interior",
  "/location",
  "/contact",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((path) => ({ url: new URL(path, SITE_URL).toString() }));
}
