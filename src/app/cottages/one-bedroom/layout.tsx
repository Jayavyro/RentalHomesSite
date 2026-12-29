import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/cottages/one-bedroom",
  "One-Bedroom Cottage · Marietta Mews",
  "A one-bedroom cottage with an open living space, full kitchen, private bedroom and outdoor deck in Marietta, Oklahoma.",
);

export default function CottagesOneBedroomLayout({ children }: { children: React.ReactNode }) {
  return children;
}
