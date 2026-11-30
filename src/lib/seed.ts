import type { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { hashPassword } from "./password";
import type { OptionGroup } from "./types";
import { tzOffsetMs } from "./format";

/*
 * Demo data for "Dar Safran", a fictional restaurant in Casablanca:
 * the menu, 14 tables, two staff accounts and 30 days of realistic orders
 * (lunch and dinner peaks, busier weekends) ending with a few live orders.
 */

type SeedItem = [name: string, desc: string, price: number, tags: string[], prep: number, options?: OptionGroup[], image?: string];

const size = (extra: number): OptionGroup => ({
  name: "Size", required: true, multi: false,
  choices: [{ label: "Regular", price: 0 }, { label: "Large", price: extra }],
});
const extras = (choices: [string, number][]): OptionGroup => ({
  name: "Extras", required: false, multi: true, choices: choices.map(([label, price]) => ({ label, price })),
});
const choice = (name: string, labels: string[]): OptionGroup => ({
  name, required: true, multi: false, choices: labels.map((label) => ({ label, price: 0 })),
});

export const MENU: { name: string; slug: string; items: SeedItem[] }[] = [
  {
    name: "Starters", slug: "starters", items: [
      ["Harira", "Slow-cooked tomato, lentil and chickpea soup with dates and chebakia on the side.", 3500, ["vegetarian", "popular"], 5],
      ["Chicken pastilla", "Crisp warqa pastry filled with spiced chicken and almonds, dusted with cinnamon and sugar.", 6500, ["signature"], 12],
      ["Zaalouk & taktouka", "Smoky aubergine and roasted pepper salads with warm khobz.", 4000, ["vegetarian", "vegan"], 5],
      ["Briouates trio", "Golden pastry triangles: kefta, cheese and seafood.", 5500, [], 10],
      ["Moroccan salad", "Tomato, cucumber, onion, parsley and olive oil.", 3000, ["vegan"], 4],
    ],
  },
  {
    name: "Tagines", slug: "tagines", items: [
      ["Chicken tagine, lemon & olives", "Free-range chicken slow-cooked with preserved lemon, green olives and saffron.", 9500, ["popular", "signature"], 18, [extras([["Extra khobz", 500], ["Side salad", 2000]])]],
      ["Lamb tagine with prunes", "Tender lamb shoulder, prunes, toasted almonds and sesame.", 13500, ["signature"], 20, [extras([["Extra khobz", 500], ["Side salad", 2000]])]],
      ["Kefta & egg tagine", "Spiced beef meatballs in tomato sauce, finished with eggs.", 8500, ["spicy"], 15, [choice("Spice level", ["Mild", "Medium", "Hot"])]],
      ["Vegetable tagine", "Seasonal vegetables, chickpeas and ras el hanout.", 7500, ["vegan"], 15],
      ["Fish tagine (chermoula)", "Catch of the day marinated in chermoula with potatoes and peppers.", 12500, [], 20],
    ],
  },
  {
    name: "Couscous & grills", slug: "couscous-grills", items: [
      ["Couscous seven vegetables", "Hand-rolled semolina, seven vegetables and a rich broth.", 9000, ["vegetarian", "popular"], 15, [{ name: "Topping", required: true, multi: false, choices: [{ label: "Vegetables only", price: 0 }, { label: "Chicken", price: 1500 }, { label: "Lamb", price: 3000 }] }]],
      ["Couscous tfaya", "Couscous with caramelised onions, raisins, chicken and almonds.", 11000, ["signature"], 18],
      ["Mixed grill", "Lamb kefta, chicken brochettes and merguez with fries and salad.", 12000, [], 18, [choice("Cooking", ["Medium", "Well done"])]],
      ["Chicken brochettes", "Marinated chicken skewers, rice and grilled vegetables.", 8500, [], 14],
    ],
  },
  {
    name: "Burgers & sandwiches", slug: "burgers", items: [
      ["Safran burger", "Beef patty, caramelised onions, cheddar and harissa mayo in a brioche bun.", 7500, ["popular", "spicy"], 12, [size(2500), extras([["Extra cheese", 800], ["Egg", 600], ["Fries upgrade", 1500]])]],
      ["Chicken shawarma wrap", "Spit-roasted chicken, garlic sauce, pickles and fries.", 5500, [], 10, [size(1500)]],
      ["Kefta sandwich", "Grilled kefta in khobz with tomato, onions and cumin.", 4500, [], 8],
      ["Falafel bowl", "Falafel, hummus, tabbouleh and pickled vegetables.", 6500, ["vegan"], 10],
    ],
  },
  {
    name: "Desserts", slug: "desserts", items: [
      ["Pastilla au lait", "Layers of crisp pastry with orange-blossom milk cream and almonds.", 4500, ["signature"], 6],
      ["Moroccan pastries", "Six assorted pastries: kaab el ghazal, ghriba and chebakia.", 4000, ["vegetarian"], 3],
      ["Orange & cinnamon", "Fresh orange slices with cinnamon and orange-blossom water.", 3000, ["vegan"], 3],
      ["Chocolate fondant", "Warm chocolate fondant with vanilla ice cream.", 5000, [], 10],
    ],
  },
  {
    name: "Drinks", slug: "drinks", items: [
      ["Mint tea (pot)", "Gunpowder green tea with fresh mint, for two.", 2500, ["popular"], 4, [choice("Sugar", ["Sweet", "Light", "No sugar"])]],
      ["Fresh orange juice", "Freshly squeezed.", 2500, ["vegan"], 3, [size(1000)]],
      ["Avocado smoothie", "Avocado, milk, dates and almonds.", 3500, ["vegetarian"], 4],
      ["Spiced coffee", "Coffee with cinnamon, ginger and cardamom.", 2000, [], 3],
      ["Sparkling water", "50 cl.", 1500, [], 1],
    ],
  },
];

/** File name of a dish photo in public/menu (photos credited in PHOTO_CREDITS.md). */
function photoFor(name: string): string {
  const slug = name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return `/menu/${slug}.jpg`;
}

const TABLES = [
  ...Array.from({ length: 10 }, (_, i) => [`T${i + 1}`, `Table ${i + 1}`, i < 4 ? 2 : i < 8 ? 4 : 6] as const),
  ["TER1", "Terrace 1", 4] as const, ["TER2", "Terrace 2", 4] as const, ["TER3", "Terrace 3", 2] as const, ["BAR", "Bar counter", 1] as const,
];

const FIRST = ["Yassine", "Salma", "Omar", "Imane", "Mehdi", "Kawtar", "Hamza", "Sara", "Anas", "Ghita", "Rachid", "Nadia", "Ilyas", "Meryem", "Reda", "Hiba"];
const LAST = ["Bennani", "Alami", "Tazi", "Berrada", "El Idrissi", "Chraibi", "Fassi", "Lahlou", "Naciri", "Sqalli", "Amrani", "Kettani"];
const STREETS = ["Bd Zerktouni", "Rue Ibnou Mounir", "Bd d'Anfa", "Rue Abou Bakr Seddik", "Bd Massira", "Rue Al Moutanabi", "Bd Ghandi", "Rue Taha Houcine"];
const NOTES = ["", "", "", "", "No onions please", "Extra harissa on the side", "Allergic to nuts", "Call when outside", "Cutlery for 3"];

/** Small deterministic PRNG so the demo data is the same on every machine. */
function prng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function seedDatabase(conn: DatabaseSync, now = new Date()): void {
  const rand = prng(2026);
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(rand() * a.length)];
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

  conn.exec("BEGIN");
  try {
    conn.exec("DELETE FROM order_lines; DELETE FROM orders; DELETE FROM items; DELETE FROM categories; DELETE FROM tables; DELETE FROM staff; DELETE FROM settings;");

    const insCat = conn.prepare("INSERT INTO categories (name, slug, sort) VALUES (?, ?, ?)");
    const insItem = conn.prepare("INSERT INTO items (category_id, name, description, price, image, tags, options, available, prep_minutes, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    const items: { id: number; name: string; price: number; options: OptionGroup[]; weight: number; cat: string }[] = [];
    MENU.forEach((cat, ci) => {
      const catId = Number(insCat.run(cat.name, cat.slug, ci).lastInsertRowid);
      cat.items.forEach(([name, desc, price, tags, prep, options = [], image], ii) => {
        const available = name === "Fish tagine (chermoula)" ? 0 : 1; // one dish "sold out" for the demo
        const id = Number(insItem.run(catId, name, desc, price, image ?? photoFor(name), JSON.stringify(tags), JSON.stringify(options), available, prep, ii).lastInsertRowid);
        items.push({ id, name, price, options, weight: tags.includes("popular") ? 4 : tags.includes("signature") ? 2.5 : 1, cat: cat.slug });
      });
    });

    const insTable = conn.prepare("INSERT INTO tables (code, label, seats) VALUES (?, ?, ?)");
    TABLES.forEach(([code, label, seats]) => insTable.run(code, label, seats));
    const tableIds = (conn.prepare("SELECT id, label FROM tables").all() as { id: number; label: string }[]);

    const insStaff = conn.prepare("INSERT INTO staff (name, email, password_hash, role) VALUES (?, ?, ?, ?)");
    insStaff.run("Sofia Manager", "admin@maida.test", hashPassword("Admin123!"), "admin");
    insStaff.run("Kitchen Team", "kitchen@maida.test", hashPassword("Kitchen123!"), "kitchen");

    const insSetting = conn.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
    insSetting.run("delivery_fee", "1500");
    insSetting.run("free_delivery_from", "20000");
    insSetting.run("seeded_at", now.toISOString());

    // ---- order history
    const insOrder = conn.prepare(`INSERT INTO orders (number, token, channel, table_id, customer_name, phone, address, note, payment, status,
      subtotal, delivery_fee, total, created_at, accepted_at, ready_at, completed_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    const insLine = conn.prepare("INSERT INTO order_lines (order_id, item_id, name, unit_price, qty, options, note, line_total) VALUES (?,?,?,?,?,?,?,?)");
    const totalWeight = items.reduce((s, i) => s + i.weight, 0);
    const pickItem = () => {
      let r = rand() * totalWeight;
      for (const it of items) { r -= it.weight; if (r <= 0) return it; }
      return items[0];
    };

    let number = 1000;
    const offsetMs = tzOffsetMs(now); // restaurant time zone (Casablanca)
    const localMidnight = new Date(now.getTime() + offsetMs);
    localMidnight.setUTCHours(0, 0, 0, 0);
    const minute = 60 * 1000;

    const plan: Date[] = [];
    for (let day = 30; day >= 0; day--) {
      const dayStart = localMidnight.getTime() - day * 24 * 60 * minute - offsetMs; // UTC instant of local midnight
      const weekday = new Date(dayStart + offsetMs).getUTCDay();
      const weekend = weekday === 5 || weekday === 6 || weekday === 0;
      const count = int(weekend ? 46 : 30, weekend ? 62 : 44);
      for (let i = 0; i < count; i++) {
        const r = rand();
        // Lunch 12:00-15:00, dinner 19:00-23:00, a few in the afternoon
        const hour = r < 0.42 ? 12 + rand() * 3 : r < 0.9 ? 19 + rand() * 4 : 15 + rand() * 4;
        const t = new Date(dayStart + hour * 60 * minute);
        if (t.getTime() < now.getTime() - 25 * minute) plan.push(t);
      }
    }
    // Live orders in the last 25 minutes
    for (let i = 0; i < 9; i++) plan.push(new Date(now.getTime() - (24 - i * 2.6) * minute));
    plan.sort((a, b) => a.getTime() - b.getTime());

    for (const created of plan) {
      number++;
      const r = rand();
      const channel = r < 0.45 ? "dine_in" : r < 0.65 ? "pickup" : "delivery";
      const lines: [typeof items[number], number, string, number][] = [];
      const nLines = channel === "dine_in" ? int(2, 5) : int(1, 4);
      for (let l = 0; l < nLines; l++) {
        const it = pickItem();
        let unit = it.price;
        const chosen: string[] = [];
        for (const g of it.options) {
          if (g.required) {
            const c = rand() < 0.75 ? g.choices[0] : pick(g.choices);
            unit += c.price; chosen.push(c.label);
          } else if (rand() < 0.3) {
            const c = pick(g.choices); unit += c.price; chosen.push(c.label);
          }
        }
        lines.push([it, rand() < 0.2 ? 2 : 1, chosen.join(", "), unit]);
      }
      const subtotal = lines.reduce((s, [, q, , u]) => s + q * u, 0);
      const fee = channel === "delivery" && subtotal < 20000 ? 1500 : 0;
      const ageMin = (now.getTime() - created.getTime()) / minute;
      let status = "completed";
      if (ageMin < 26) {
        status = ageMin < 6 ? "new" : ageMin < 15 ? "preparing" : channel === "delivery" && ageMin > 20 ? "out_for_delivery" : "ready";
      } else if (rand() < 0.03) {
        status = "cancelled";
      }
      const accepted = status === "new" ? null : new Date(created.getTime() + int(1, 4) * minute);
      const ready = ["ready", "out_for_delivery", "completed"].includes(status) ? new Date(created.getTime() + int(12, 24) * minute) : null;
      const done = status === "completed" ? new Date(created.getTime() + (channel === "delivery" ? int(32, 50) : int(20, 35)) * minute) : null;
      const table = channel === "dine_in" ? pick(tableIds) : null;
      const name = channel === "dine_in" ? "" : `${pick(FIRST)} ${pick(LAST)}`;
      const res = insOrder.run(
        `#${number}`, randomBytes(9).toString("base64url"), channel, table ? table.id : null, name,
        channel === "dine_in" ? "" : `06${int(10000000, 99999999)}`,
        channel === "delivery" ? `${int(2, 160)} ${pick(STREETS)}, Casablanca` : "",
        pick(NOTES), rand() < 0.55 ? "cash" : "card", status, subtotal, fee, subtotal + fee,
        created.toISOString(), accepted?.toISOString() ?? null, ready?.toISOString() ?? null, done?.toISOString() ?? null,
      );
      const orderId = Number(res.lastInsertRowid);
      for (const [it, q, opts, unit] of lines) insLine.run(orderId, it.id, it.name, unit, q, opts, "", unit * q);
    }
    conn.exec("COMMIT");
  } catch (e) {
    conn.exec("ROLLBACK");
    throw e;
  }
}
