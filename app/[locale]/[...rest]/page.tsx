import { notFound } from "next/navigation";

// Unknown URLs under /fr, /nl, /en: render the localized 404 (with navbar, footer and providers)
export default function CatchAllPage() {
  notFound();
}
