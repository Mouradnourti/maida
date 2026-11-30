import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDeliverySettings, getMenu, getTableByCode } from "@/lib/data";
import { MenuApp } from "@/components/menu-app";
import { MenuSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Order at your table" };

/** Reached by scanning the QR code printed on each table. */
async function TableMenu({ params }: { params: PageProps<"/t/[code]">["params"] }) {
  const { code } = await params;
  const table = await getTableByCode(code);
  if (!table) notFound();
  const [{ categories, items }, delivery] = await Promise.all([getMenu(), getDeliverySettings()]);
  return <MenuApp initialCategories={categories} initialItems={items} channel="dine_in" table={{ code: table.code, label: table.label }} delivery={delivery} />;
}

export default function TablePage({ params }: PageProps<"/t/[code]">) {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <TableMenu params={params} />
    </Suspense>
  );
}
