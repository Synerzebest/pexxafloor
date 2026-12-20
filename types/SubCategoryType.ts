import { Product } from "./ProductType";
import { SubSubCategory } from "./SubSubCategoryType";

export type SubCategory = {
  id: string;
  slug: string;
  name_fr: string;
  name_nl: string;
  name_en: string;
  category_id: string;
  image_url?: string | null;
  products: Product[];
  subsubcategories: SubSubCategory[];
};