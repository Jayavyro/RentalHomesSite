import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/cottages",
  "Cottages for Rent in Marietta, Oklahoma · Marietta Mews",
  "Compare the one-bedroom and two-bedroom cottages at Marietta Mews, a nature-connected community in Marietta, Oklahoma.",
);

export default function CottagesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
