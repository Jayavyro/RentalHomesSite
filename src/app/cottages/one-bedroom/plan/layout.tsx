import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/cottages/one-bedroom/plan",
  "One-Bedroom Floor Plan · Marietta Mews",
  "See the room-by-room floor plan of the one-bedroom cottage at Marietta Mews.",
);

export default function CottagesOneBedroomPlanLayout({ children }: { children: React.ReactNode }) {
  return children;
}
