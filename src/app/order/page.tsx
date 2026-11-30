import { Suspense } from "react";
import type { Metadata } from "next";
import { getDeliverySettings, getMenu } from "@/lib/data";
import { MenuApp } from "@/components/menu-app";
import { MenuSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Order online" };

async function OnlineMenu({ searchParams }: { searchParams: PageProps<"/order">["searchParams"] }) {
  const [{ categories, items }, delivery, sp] = await Promise.all([getMenu(), getDeliverySettings(), searchParams]);
  const channel = sp.mode === "pickup" ? "pickup" : "delivery";
  return <MenuApp initialCategories={categories} initialItems={items} channel={channel} delivery={delivery} />;
}

export default function OrderPage({ searchParams }: PageProps<"/order">) {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <OnlineMenu searchParams={searchParams} />
    </Suspense>
  );
}
