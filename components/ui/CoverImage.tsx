import Image from "next/image";
import { ImageIcon } from "lucide-react";

/**
 * Image band at the top of a catalog card (category / subcategory). The images are product
 * visuals on white (not photos to crop): shown whole (object-contain) on white, soft placeholder when missing. Expects a `group` parent for the hover zoom.
 */
export default function CoverImage({
  src,
  alt,
  sizes = "(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw",
}: {
  src?: string | null;
  alt: string;
  sizes?: string;
}) {
  return (
    <div className={`relative aspect-[16/10] overflow-hidden border-b border-gray-100 ${src ? "bg-white" : "bg-gradient-to-br from-orange-50 to-amber-50"}`}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className="object-contain p-4 transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="grid h-full place-items-center text-orange-200">
          <ImageIcon className="h-10 w-10" strokeWidth={1.4} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
