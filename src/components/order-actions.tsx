"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { setStatusAction } from "@/app/actions";
import { cn } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

export function OrderActions({ id, options }: { id: number; options: { status: OrderStatus; label: string }[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <div className="inline-flex flex-col items-end gap-1">
      <div className="inline-flex gap-1.5">
        {options.map((o) => (
          <button key={o.status} disabled={pending}
            onClick={() => {
              if (o.status === "cancelled" && !confirm("Cancel this order?")) return;
              start(async () => { const r = await setStatusAction(id, o.status); setError(r?.error ?? ""); });
            }}
            className={cn("btn btn-sm", o.status === "cancelled" ? "btn-ghost text-red-700" : "btn-dark")}>
            {pending && <Loader2 size={13} className="animate-spin" />}{o.status === "cancelled" ? "Cancel" : o.label}
          </button>
        ))}
      </div>
      {error && <span className="text-xs text-red-700">{error}</span>}
    </div>
  );
}
