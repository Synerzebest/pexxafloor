import type { Metadata } from "next";
import { Navbar, Footer } from "@/components";
import NotFoundContent from "@/components/NotFoundContent";

export const metadata: Metadata = {
  title: "404",
  robots: { index: false, follow: true },
};

export default function LocaleNotFound() {
  return (
    <>
      <Navbar />
      <NotFoundContent />
      <Footer />
    </>
  );
}
