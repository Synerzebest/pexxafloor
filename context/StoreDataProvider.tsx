"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { sortCatalogTree } from "@/lib/catalog/order";
import { supabase } from "@/lib/supabaseClient";
import { Category } from "@/types/CategoryType";

type PackRow = { slug: string; image_url: string | null; name_fr: string | null; name_nl: string | null; name_en: string | null };

type StoreDataContextType = {
  categories: Category[];
  loading: boolean;
  refetch: () => Promise<void>;
  /** Pack photo from the catalog; undefined while packs are still loading */
  getPackImage: (slug: string) => string | undefined;
  /** Pack name from the catalog in the given language; "Pack <slug>" until packs are loaded */
  getPackName: (slug: string, locale: string) => string;
};

const PACK_IMAGE_FALLBACK = "/images/box.png";

const StoreDataContext = createContext<StoreDataContextType>({
  categories: [],
  loading: true,
  refetch: async () => {},
  getPackImage: () => undefined,
  getPackName: (slug: string) => `Pack ${slug}`,
});

export function StoreDataProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [packs, setPacks] = useState<Record<string, PackRow> | null>(null);

  const fetchCategories = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("categories")
      .select(`
        id, slug, name_fr, name_nl, name_en, image_url, order,
        subcategories:subcategories!category_id (
          id, slug, name_fr, name_nl, name_en, order,
          subsubcategories:subsubcategories!subsubcategories_subcategory_id_fkey (
            id, slug, name_fr, name_nl, name_en, order
          )
        )
      `);

    if (error) {
      console.error("Erreur fetch catégories:", error);
    } else {
      // Admin drag-and-drop order at every level (menu, mobile menu...)
      setCategories(sortCatalogTree(data as unknown as Category[]));
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchCategories();

    supabase
      .from("packs")
      .select("slug, image_url, name_fr, name_nl, name_en")
      .then(({ data, error }) => {
        if (error) console.error("Erreur fetch packs:", error);
        setPacks(Object.fromEntries(((data as PackRow[] | null) || []).map((pack) => [pack.slug, pack])));
      });
  }, []);

  const getPackImage = (slug: string) =>
    packs === null ? undefined : packs[slug]?.image_url || PACK_IMAGE_FALLBACK;

  const getPackName = (slug: string, locale: string) => {
    const pack = packs?.[slug];
    const name = pack?.[`name_${locale}` as "name_fr"] || pack?.name_fr;
    return name || `Pack ${slug}`;
  };

  return (
    <StoreDataContext.Provider
      value={{
        categories,
        loading,
        refetch: fetchCategories,
        getPackImage,
        getPackName,
      }}
    >
      {children}
    </StoreDataContext.Provider>
  );
}

export const useStoreData = () => useContext(StoreDataContext);
