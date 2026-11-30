import Link from "next/link";
import { ArrowRight, Bike, ChefHat, LayoutDashboard, QrCode, Store, Utensils } from "lucide-react";
import { DishArt } from "@/components/dish-art";

const WAYS = [
  { Icon: QrCode, title: "At your table", text: "Scan the QR code on your table, order and pay when you leave — no waiting for the menu.", href: "/t/T4", cta: "Try it as Table 4" },
  { Icon: Store, title: "Pickup", text: "Order ahead and collect at the counter. We tell you the moment it’s ready.", href: "/order?mode=pickup", cta: "Order for pickup" },
  { Icon: Bike, title: "Delivery", text: "Hot from our kitchen to your door across Casablanca, tracked live.", href: "/order", cta: "Order delivery" },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="relative overflow-hidden bg-night text-white">
        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Cpath d='M32 0 L41 23 L64 32 L41 41 L32 64 L23 41 L0 32 L23 23 Z' fill='white'/%3E%3C/svg%3E\")" }} />
        <div className="absolute -left-32 top-20 h-96 w-96 rounded-full bg-terracotta/30 blur-3xl" />
        <div className="absolute -right-20 -top-10 h-80 w-80 rounded-full bg-saffron/25 blur-3xl" />
        <nav className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-6">
          <span className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-terracotta"><Utensils size={18} /></span>
            <span className="font-display text-xl font-semibold">Dar Safran</span>
          </span>
          <Link href="/login" className="text-sm font-semibold text-white/70 hover:text-white">Staff login</Link>
        </nav>
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pb-28 lg:pt-16">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.2em] text-saffron">Moroccan kitchen · Casablanca</p>
            <h1 className="mt-4 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">Home cooking,<br />ordered your way.</h1>
            <p className="mt-5 max-w-lg text-lg text-white/70">Slow-cooked tagines, hand-rolled couscous and fresh mint tea — at your table, for pickup or delivered, and followed live from kitchen to plate.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/order" className="btn btn-primary h-12 px-6 text-[15px]">Order delivery <ArrowRight size={17} /></Link>
              <Link href="/order?mode=pickup" className="btn h-12 bg-white/10 px-6 text-[15px] text-white ring-1 ring-white/20 hover:bg-white/15">Pickup</Link>
            </div>
            <p className="mt-6 text-sm text-white/50">Open every day · 12:00 – 23:30 · 24 Bd Zerktouni</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <DishArt category="tagines" image="/menu/lamb-tagine-with-prunes.jpg" name="Lamb tagine with prunes" className="h-48 w-full rounded-3xl shadow-lift sm:h-56" iconSize={52} />
            <DishArt category="drinks" image="/menu/mint-tea-pot.jpg" name="Moroccan mint tea" className="mt-10 h-48 w-full rounded-3xl shadow-lift sm:h-56" iconSize={52} />
            <DishArt category="couscous-grills" image="/menu/couscous-seven-vegetables.jpg" name="Couscous with seven vegetables" className="-mt-6 h-40 w-full rounded-3xl shadow-lift sm:h-48" iconSize={48} />
            <DishArt category="desserts" image="/menu/moroccan-pastries.jpg" name="Moroccan pastries" className="mt-4 h-40 w-full rounded-3xl shadow-lift sm:h-48" iconSize={48} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-16 sm:px-6">
        <h2 className="font-display text-3xl font-semibold">Three ways to order</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {WAYS.map(({ Icon, title, text, href, cta }) => (
            <Link key={title} href={href} className="group card p-6 transition hover:-translate-y-1 hover:shadow-lift">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-terracotta-50 text-terracotta"><Icon size={22} /></span>
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{text}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta">{cta} <ArrowRight size={15} className="transition group-hover:translate-x-1" /></span>
            </Link>
          ))}
        </div>

        <section className="mt-16 overflow-hidden rounded-[2rem] bg-sand p-8 sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-olive">Behind the counter</p>
              <h2 className="mt-2 font-display text-3xl font-semibold">Every order reaches the kitchen in real time.</h2>
              <p className="mt-3 max-w-xl text-ink-2">The kitchen display shows new orders the second they are placed, the team moves them along in one tap, and customers see each step on their phone. Managers follow sales, best-sellers and the menu from the dashboard.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/kitchen" className="btn btn-dark h-12 px-6"><ChefHat size={18} /> Kitchen display</Link>
              <Link href="/admin" className="btn btn-ghost h-12 px-6"><LayoutDashboard size={18} /> Dashboard</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8 text-center text-sm text-ink-3">
        Dar Safran is a fictional restaurant · Demo of <span className="font-semibold text-ink-2">Maida</span>, a restaurant ordering platform
      </footer>
    </div>
  );
}
