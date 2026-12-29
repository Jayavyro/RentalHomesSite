import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/cottages/one-bedroom/interior",
  "One-Bedroom Interior Tour · Marietta Mews",
  "Take a video tour inside the one-bedroom cottage: kitchen and living space, bedroom, bathroom and deck.",
);

export default function CottagesOneBedroomInteriorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
