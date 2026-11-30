import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getOrderByToken } from "@/lib/data";
import { TrackOrder } from "@/components/track-order";

export const metadata: Metadata = { title: "Your order" };

async function Tracker({ params }: { params: PageProps<"/track/[token]">["params"] }) {
  const { token } = await params;
  const order = await getOrderByToken(token);
  if (!order) notFound();
  return <TrackOrder initial={{ ...order, phone: "" }} />;
}

export default function TrackPage({ params }: PageProps<"/track/[token]">) {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-ink-3">Loading your order…</div>}>
      <Tracker params={params} />
    </Suspense>
  );
}
