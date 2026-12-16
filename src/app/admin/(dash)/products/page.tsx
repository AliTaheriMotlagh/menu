import type { Metadata } from "next";
import { getCategories, getProducts, getSettings } from "@/lib/data";
import { ProductsManager } from "./ProductsManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "محصولات",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const params = await searchParams;
  const products = getProducts(true);
  const categories = getCategories(true);
  const settings = getSettings();

  return (
    <ProductsManager
      products={products}
      categories={categories}
      currency={settings.currency || "تومان"}
      initialNew={params.new === "1"}
    />
  );
}
