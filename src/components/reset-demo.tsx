"use client";

import { useState, useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { resetDemoAction } from "@/app/actions";

export function ResetDemoButton() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <span className="flex items-center gap-3">
      {msg && <span className="text-sm text-olive">{msg}</span>}
      <button
        disabled={pending}
        onClick={() => {
          if (!confirm("Restore the demo menu and 30 days of sample orders? Orders placed since will be removed.")) return;
          start(async () => {
            const r = await resetDemoAction();
            setMsg(r?.error ?? r?.ok ?? "");
          });
        }}
        className="btn btn-ghost btn-sm"
      >
        <RotateCcw size={15} className={pending ? "animate-spin" : ""} /> Reset demo data
      </button>
    </span>
  );
}
