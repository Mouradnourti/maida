"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChefHat, ClipboardList, ExternalLink, LayoutDashboard, LogOut, QrCode, UtensilsCrossed, Utensils } from "lucide-react";
import { logoutAction } from "@/app/actions";
import { cn } from "@/lib/format";

const LINKS = [
  { href: "/admin", label: "Overview", Icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", Icon: ClipboardList },
  { href: "/admin/menu", label: "Menu", Icon: UtensilsCrossed },
  { href: "/admin/tables", label: "Tables & QR", Icon: QrCode },
];

export function AdminNav() {
  const path = usePathname();
  const item = (href: string, label: string, Icon: typeof ChefHat, active: boolean) => (
    <Link key={href} href={href} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
      active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white")}>
      <Icon size={18} className={active ? "text-saffron" : ""} />{label}
    </Link>
  );
  return (
    <>
      <aside className="fixed inset-x-0 top-0 z-40 flex items-center gap-1 overflow-x-auto bg-night px-3 py-2 lg:sticky lg:inset-auto lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:items-stretch lg:gap-0 lg:px-4 lg:py-6">
        <Link href="/" className="mr-2 flex shrink-0 items-center gap-2.5 px-1 text-white lg:mb-8 lg:mr-0">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-terracotta"><Utensils size={18} /></span>
          <span className="hidden sm:block"><span className="block font-display text-lg font-semibold leading-tight">Dar Safran</span><span className="block text-xs text-white/40">Manager</span></span>
        </Link>
        <nav className="flex gap-1 lg:flex-col">
          {LINKS.map((l) => item(l.href, l.label, l.Icon, l.href === "/admin" ? path === "/admin" : path.startsWith(l.href)))}
        </nav>
        <div className="hidden lg:mt-6 lg:block lg:border-t lg:border-white/10 lg:pt-6">
          {item("/kitchen", "Kitchen display", ChefHat, false)}
          <Link href="/order" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/60 hover:bg-white/5 hover:text-white">
            <ExternalLink size={18} />Customer menu
          </Link>
        </div>
        <form action={logoutAction} className="ml-auto lg:ml-0 lg:mt-auto">
          <button className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/50 hover:text-white"><LogOut size={18} /><span className="hidden lg:inline">Log out</span></button>
        </form>
      </aside>
    </>
  );
}
