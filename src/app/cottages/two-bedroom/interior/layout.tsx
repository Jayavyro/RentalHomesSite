import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/cottages/two-bedroom/interior",
  "Two-Bedroom Interior Tour · Marietta Mews",
  "Take a video tour inside the two-bedroom cottage: kitchen, living room and bedroom.",
);

export default function CottagesTwoBedroomInteriorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
