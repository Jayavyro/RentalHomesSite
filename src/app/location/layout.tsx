import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/location",
  "Location · Marietta, Oklahoma · Marietta Mews",
  "Find Marietta Mews in Marietta, Oklahoma, and see what is close by.",
);

export default function LocationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
