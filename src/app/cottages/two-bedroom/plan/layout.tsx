import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/cottages/two-bedroom/plan",
  "Two-Bedroom Floor Plan · Marietta Mews",
  "See the room-by-room floor plan of the two-bedroom cottage at Marietta Mews.",
);

export default function CottagesTwoBedroomPlanLayout({ children }: { children: React.ReactNode }) {
  return children;
}
