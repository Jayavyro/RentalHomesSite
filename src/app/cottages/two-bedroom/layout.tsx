import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/cottages/two-bedroom",
  "Two-Bedroom Cottage · Marietta Mews",
  "A two-bedroom cottage with an open kitchen and living space and an outdoor deck in Marietta, Oklahoma.",
);

export default function CottagesTwoBedroomLayout({ children }: { children: React.ReactNode }) {
  return children;
}
