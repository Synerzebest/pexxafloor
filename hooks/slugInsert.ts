import { toast } from "sonner";

export async function slugInsert(supabase: any, table: string, values: any) {
  const baseSlug = slugify(values.name_fr);
  let slug = baseSlug;
  let count = 1;

  while (true) {
    const { data } = await supabase
      .from(table)
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (!data) break;
    slug = `${baseSlug}-${count++}`;
  }

  const { error } = await supabase.from(table).insert([{ ...values, slug }]);
  const label = LABELS[table] ?? { name: "Élément", added: "ajouté" };
  if (error) {
    toast.error(`${label.name} non ajouté${label.added.endsWith("e") ? "e" : ""}`, { description: error.message });
    return false;
  }
  toast.success(`${label.name} ${label.added}`, { description: values.name_fr });
  return true;
}

const LABELS: Record<string, { name: string; added: string }> = {
  categories: { name: "Catégorie", added: "ajoutée" },
  subcategories: { name: "Sous-catégorie", added: "ajoutée" },
  subsubcategories: { name: "Sous-sous-catégorie", added: "ajoutée" },
};

function slugify(text: string) {
  return text
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
