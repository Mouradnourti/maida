import type { Metadata } from "next";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { getActiveOrders, requestTime } from "@/lib/data";
import { KitchenBoard } from "@/components/kitchen-board";

export const metadata: Metadata = { title: "Kitchen display" };

async function Board() {
  const session = await requireStaff(["admin", "kitchen"], "/kitchen");
  const [orders, now] = await Promise.all([getActiveOrders(), requestTime()]);
  return <KitchenBoard initial={orders} initialNow={now} staffName={session.name} isAdmin={session.role === "admin"} />;
}

export default function KitchenPage() {
  return (
    <div className="min-h-screen bg-night">
      <Suspense fallback={<div className="grid min-h-screen place-items-center text-white/40">Loading orders…</div>}>
        <Board />
      </Suspense>
    </div>
  );
}
