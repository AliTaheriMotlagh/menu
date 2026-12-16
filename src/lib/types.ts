export type Tag = "chef" | "popular" | "veg" | "spicy" | "new";

export type Category = {
  id: number;
  name: string;
  icon: string;
  description: string;
  sort: number;
  active: boolean;
  count: number;
};

export type Product = {
  id: number;
  category_id: number | null;
  category_name?: string;
  name: string;
  description: string;
  ingredients: string;
  price: number;
  old_price: number | null;
  image: string;
  tags: Tag[];
  available: boolean;
  featured: boolean;
  sort: number;
  created_at?: string;
};

export type Settings = Record<string, string>;

export type MenuData = {
  settings: Settings;
  categories: Category[];
  products: Product[];
};

export const TAG_LABELS: Record<Tag, string> = {
  chef: "پیشنهاد سرآشپز",
  popular: "پرفروش",
  veg: "گیاهی",
  spicy: "تند",
  new: "تازه به منو",
};

export const TAG_ORDER: Tag[] = ["chef", "popular", "new", "spicy", "veg"];

export const CATEGORY_ICONS = [
  { key: "starter", label: "پیش‌غذا" },
  { key: "flame", label: "کباب و آتش" },
  { key: "pot", label: "خورش و دیگ" },
  { key: "fish", label: "دریایی" },
  { key: "salad", label: "سالاد" },
  { key: "dessert", label: "دسر" },
  { key: "drink", label: "نوشیدنی" },
  { key: "bread", label: "نان و صبحانه" },
] as const;

export type CategoryIcon = (typeof CATEGORY_ICONS)[number]["key"];
