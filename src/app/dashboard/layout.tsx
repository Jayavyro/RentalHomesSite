import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Dashboard · Marietta Mews" },
  robots: { index: false, follow: false },
  alternates: {},
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
