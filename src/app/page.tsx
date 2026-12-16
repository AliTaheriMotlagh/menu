import type { Metadata } from "next";
import { MenuExperience } from "@/components/menu/MenuExperience";
import { getMenu } from "@/lib/data";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ t?: string; p?: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = getMenu();
  return {
    title: `${settings.name} — منوی دیجیتال`,
    description: settings.about,
  };
}

export default async function MenuPage({ searchParams }: Props) {
  const params = await searchParams;
  const data = getMenu();
  const productId = Number(params.p);
  const table = params.t ? String(params.t).slice(0, 24) : null;

  return (
    <MenuExperience
      data={data}
      initialProductId={
        Number.isInteger(productId) && productId > 0 ? productId : null
      }
      table={table}
    />
  );
}
