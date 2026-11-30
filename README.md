# Maida — real-time restaurant ordering

Maida lets a restaurant take orders **at the table (QR code), for pickup and for delivery**, sends them to a **live kitchen display**, lets customers **follow their order in real time**, and gives the manager a **dashboard, menu control and printable table QR codes**.

The demo runs a fictional Moroccan restaurant, **Dar Safran**, with a full menu and 30 days of sample orders.

Built with **Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · SQLite (Node's built-in `node:sqlite`) · Server-Sent Events**.

![Customer menu](docs/screenshots/menu.jpg)

## Features

**Customers**
- **Three ways to order** — scan the QR code on a table (`/t/T4`), or order online for pickup or delivery.
- **Menu** with categories, search, dietary labels, and dishes with options (size, extras, spice level) priced live.
- **Cart** that survives a page reload, free-delivery threshold, cash or card.
- **Live tracking page** — received → in the kitchen → ready → out for delivery → served / picked up / delivered, updated instantly with an ETA. Tracking links use an unguessable token, not the order number.
- **Sold out instantly** — when the kitchen marks a dish sold out, it greys out on every open menu and in carts.

**Kitchen**
- **Kitchen display** with New / Cooking / Ready / On the road columns, tickets with options and notes, a timer that turns amber then red, a chime and highlight for new orders, and one-tap steps.

**Manager**
- **Dashboard** — revenue and orders today vs the same time last week, average ticket, average prep time, 14-day revenue chart, busiest hours, channel split, best-sellers, sales by category and the live queue.
- **Orders** — filter by status and channel, search by number, name, phone or table, and move or cancel orders.
- **Menu** — add, edit or remove dishes, and switch availability with a toggle.
- **Tables & QR** — a printable QR code per table, linking straight to that table's menu.

| Kitchen display | Live order tracking |
|---|---|
| ![Kitchen](docs/screenshots/kitchen.jpg) | ![Tracking](docs/screenshots/tracking.jpg) |

| Manager dashboard | Menu management |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.jpg) | ![Menu admin](docs/screenshots/admin-menu.jpg) |

| Dish options | Table QR codes |
|---|---|
| ![Dish](docs/screenshots/dish.jpg) | ![Tables](docs/screenshots/tables.jpg) |

## How it works

- **Real time without extra services** — order changes are published on an in-process event bus and streamed to browsers with Server-Sent Events (`/api/kitchen/stream`, `/api/orders/:token/stream`, `/api/menu/stream`).
- **The server owns the prices** — the browser only sends dish ids, quantities and option labels; the server checks every option, availability, quantity, table and phone number and recomputes the total (`src/lib/orders.ts`).
- **Data** — SQLite through Node's built-in `node:sqlite` driver: no native module to compile. Orders are written in transactions; past orders keep their own copy of names and prices.
- **Staff sessions** — passwords hashed with scrypt; HMAC-signed, httpOnly session cookie; `src/proxy.ts` redirects before staff pages render and every page and API re-checks the session and role.
- **Next.js 16 Cache Components** — pages prerender a static shell and stream request-time data inside `<Suspense>`; synchronous SQLite reads call `connection()` so they always run at request time.

```
src/
  app/                 Pages (menu, table menu, tracking, kitchen, admin), API routes, server actions
  components/          Menu app, cart & checkout, tracking, kitchen board, admin screens
  lib/
    db.ts              SQLite connection and schema
    seed.ts            Demo menu, tables, staff and 30 days of orders
    data.ts            Read queries and dashboard statistics
    orders.ts          Placing orders, workflow, menu changes (all validation)
    events.ts          Event bus and Server-Sent Events
    auth.ts, session-token.ts, password.ts   Staff sessions
  proxy.ts             Redirects for staff pages
scripts/smoke-test.mjs API checks (17 cases)
```

## Run it locally

Requirements: **Node.js 22.5 or newer** (for `node:sqlite`).

```bash
npm install
npm run dev          # http://localhost:3000
```

The database (`data/maida.db`) is created and filled with demo data on first start.

| Page | URL |
|---|---|
| Home | `/` |
| Order online | `/order` |
| Order at a table | `/t/T4` (any of T1–T10, TER1–TER3, BAR) |
| Kitchen display | `/kitchen` |
| Manager | `/admin` |

**Demo staff accounts** (also shown on the login page):

| Role | Email | Password |
|---|---|---|
| Manager | admin@maida.test | Admin123! |
| Kitchen | kitchen@maida.test | Kitchen123! |

Other commands:

```bash
npm run build && npm start   # production
npm run smoke                # API smoke test against http://localhost:3000 (app must be running)
npm run reset                # delete the local database; it is re-created on next start
```

The manager dashboard also has a **Reset demo data** button. For production, set `MAIDA_SECRET` to a long random string to sign staff sessions.

## Credits

Dish photos from [Unsplash](https://unsplash.com) — see [PHOTO_CREDITS.md](PHOTO_CREDITS.md). Dar Safran is fictional.

## Author

**Mourad Nourti** — [Portfolio](https://mouradnourti.github.io/Portfolio/) · [LinkedIn](https://www.linkedin.com/in/mourad-nourti-106b57246/)
