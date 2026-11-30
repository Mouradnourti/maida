import type { Metadata } from "next";
import { Suspense } from "react";
import { getMenu } from "@/lib/data";
import { MenuManager } from "@/components/menu-manager";
import { BlockSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Menu" };

async function Manager() {
  const { categories, items } = await getMenu();
  return <MenuManager categories={categories} items={items} />;
}

export default function MenuAdminPage() {
  return (
    <Suspense fallback={<BlockSkeleton rows={5} />}>
      <Manager />
    </Suspense>
  );
}
