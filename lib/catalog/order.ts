/**
 * Display order of the catalog (categories, subcategories, sub-subcategories), managed by
 * drag and drop in the admin: `order` ascending, items without an order last, then by French name.
 */
type Orderable = { order?: number | null; name_fr?: string | null };

export function byCatalogOrder(a: Orderable, b: Orderable) {
  const ao = a.order ?? Number.POSITIVE_INFINITY;
  const bo = b.order ?? Number.POSITIVE_INFINITY;
  if (ao !== bo) return ao < bo ? -1 : 1;
  return (a.name_fr ?? "").localeCompare(b.name_fr ?? "", "fr");
}

export function sortByCatalogOrder<T extends Orderable>(items: T[] | null | undefined): T[] {
  return [...(items ?? [])].sort(byCatalogOrder);
}

/** Sorts a level and its nested `subcategories` / `subsubcategories` (returns copies). */
export function sortCatalogTree<T extends Orderable>(items: T[] | null | undefined): T[] {
  return sortByCatalogOrder(items).map((item) => sortCatalogChildren(item));
}

export function sortCatalogChildren<T>(item: T): T {
  const node = item as T & { subcategories?: Orderable[]; subsubcategories?: Orderable[] };
  if (!node || typeof node !== "object") return item;
  const next: any = { ...node };
  if (Array.isArray(node.subcategories)) next.subcategories = sortCatalogTree(node.subcategories);
  if (Array.isArray(node.subsubcategories)) next.subsubcategories = sortCatalogTree(node.subsubcategories);
  return next;
}
