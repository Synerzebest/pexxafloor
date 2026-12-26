import type { Metadata } from "next";
import NotFoundContent from "@/components/NotFoundContent";

export const metadata: Metadata = {
  title: "404",
  robots: { index: false, follow: true },
};

// Fallback outside a locale segment (no navbar/providers here): content only
export default function NotFoundPage() {
  return <NotFoundContent withCategories={false} />;
}
