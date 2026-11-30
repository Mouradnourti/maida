import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import QRCode from "qrcode";
import { Users } from "lucide-react";
import { getTables } from "@/lib/data";
import { BlockSkeleton } from "@/components/skeletons";
import { PrintButton } from "@/components/print-button";

export const metadata: Metadata = { title: "Tables & QR codes" };

async function TableGrid() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = process.env.MAIDA_PUBLIC_URL ?? `${proto}://${host}`;
  const tables = await getTables();
  const codes = await Promise.all(tables.map((t) =>
    QRCode.toString(`${origin}/t/${t.code}`, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1f1a17", light: "#ffffff" } })));

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-display text-3xl font-semibold">Tables & QR codes</h1>
          <p className="text-ink-2">{tables.length} tables · guests scan the code to open the menu already linked to their table.</p>
        </div>
        <PrintButton />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 print:grid-cols-3">
        {tables.map((t, i) => (
          <article key={t.id} className="card flex flex-col items-center p-6 text-center print:break-inside-avoid print:shadow-none">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-terracotta">Dar Safran</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">{t.label}</h2>
            <div className="mt-4 w-40 rounded-2xl border border-line bg-white p-3" dangerouslySetInnerHTML={{ __html: codes[i] }} />
            <p className="mt-4 text-sm font-semibold">Scan to order</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-3"><Users size={12} /> {t.seats} seat{t.seats > 1 ? "s" : ""} · /t/{t.code}</p>
            <a href={`/t/${t.code}`} target="_blank" className="mt-3 text-xs font-semibold text-terracotta hover:underline print:hidden">Open this table’s menu</a>
          </article>
        ))}
      </div>
    </>
  );
}

export default function TablesPage() {
  return (
    <Suspense fallback={<BlockSkeleton rows={3} />}>
      <TableGrid />
    </Suspense>
  );
}
