import type { Metadata } from "next";
import { getCategories } from "@/lib/data";
import { CategoriesManager } from "./CategoriesManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "دسته‌بندی‌ها",
};

export default function CategoriesPage() {
  const categories = getCategories(true);
  return <CategoriesManager categories={categories} />;
}
