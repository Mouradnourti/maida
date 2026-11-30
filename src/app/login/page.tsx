import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Utensils } from "lucide-react";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Staff login" };

async function Form({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  return <LoginForm next={typeof sp.next === "string" ? sp.next : ""} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-night p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-terracotta/30 blur-3xl" />
        <Link href="/" className="relative flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-terracotta"><Utensils size={18} /></span>
          <span className="font-display text-xl font-semibold">Dar Safran</span>
        </Link>
        <div className="relative">
          <h1 className="font-display text-5xl font-semibold leading-tight">The whole service,<br />on one screen.</h1>
          <p className="mt-4 max-w-md text-white/60">Live orders for the kitchen, sales and menu control for the manager — updated the moment a customer orders.</p>
        </div>
        <p className="relative text-sm text-white/40">Powered by Maida</p>
      </div>
      <div className="grid place-items-center px-5 py-16">
        <Suspense>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
