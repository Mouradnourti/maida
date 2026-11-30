// Smoke test for the ordering API. Start the app first (npm run dev or npm start), then:
//   node scripts/smoke-test.mjs [http://localhost:3000]
const BASE = process.argv[2] ?? "http://localhost:3000";
let passed = 0, failed = 0;

function check(name, ok, detail = "") {
  if (ok) { passed++; console.log(`PASS  ${name}`); }
  else { failed++; console.log(`FAIL  ${name} ${detail}`); }
}

async function post(body) {
  const res = await fetch(`${BASE}/api/orders`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

const menu = await (await fetch(`${BASE}/api/menu`)).json();
const byName = (n) => menu.items.find((i) => i.name === n);
const harira = byName("Harira"), tea = byName("Mint tea (pot)"), burger = byName("Safran burger");
const soldOut = menu.items.find((i) => !i.available);
check("menu loads with categories and dishes", menu.categories.length > 0 && menu.items.length > 20);

// A valid table order, with prices computed by the server
const ok = await post({ channel: "dine_in", tableCode: "T3", lines: [{ itemId: harira.id, qty: 2, choices: {} }, { itemId: tea.id, qty: 1, choices: { Sugar: ["Light"] } }] });
check("dine-in order accepted", ok.status === 201 && /^#\d+$/.test(ok.body.number), JSON.stringify(ok.body));
const tracked = await (await fetch(`${BASE}/api/orders/${ok.body.token}`)).json();
check("server computed the total (2 × harira + tea)", tracked.total === harira.price * 2 + tea.price, `got ${tracked.total}`);
check("tracking hides the phone number", tracked.phone === "");

// Options add their price
const big = await post({ channel: "pickup", customerName: "Test Client", phone: "0612345678", lines: [{ itemId: burger.id, qty: 1, choices: { Size: ["Large"], Extras: ["Extra cheese", "Egg"] } }] });
const bigOrder = await (await fetch(`${BASE}/api/orders/${big.body.token}`)).json();
const extra = burger.options.flatMap((g) => g.choices).filter((c) => ["Large", "Extra cheese", "Egg"].includes(c.label)).reduce((s, c) => s + c.price, 0);
check("options are priced by the server", bigOrder.total === burger.price + extra, `got ${bigOrder.total}`);

// Rules the server must enforce
const cases = [
  ["empty cart refused", { channel: "pickup", customerName: "A B", phone: "0612345678", lines: [] }],
  ["unknown table refused", { channel: "dine_in", tableCode: "NOPE", lines: [{ itemId: harira.id, qty: 1, choices: {} }] }],
  ["invalid phone refused", { channel: "pickup", customerName: "A B", phone: "123", lines: [{ itemId: harira.id, qty: 1, choices: {} }] }],
  ["delivery without address refused", { channel: "delivery", customerName: "A B", phone: "0612345678", lines: [{ itemId: harira.id, qty: 1, choices: {} }] }],
  ["quantity above 20 refused", { channel: "dine_in", tableCode: "T3", lines: [{ itemId: harira.id, qty: 50, choices: {} }] }],
  ["unknown option refused", { channel: "dine_in", tableCode: "T3", lines: [{ itemId: burger.id, qty: 1, choices: { Size: ["Huge"] } }] }],
  ["missing required option refused", { channel: "dine_in", tableCode: "T3", lines: [{ itemId: burger.id, qty: 1, choices: {} }] }],
  ["two choices for a single option refused", { channel: "dine_in", tableCode: "T3", lines: [{ itemId: burger.id, qty: 1, choices: { Size: ["Regular", "Large"] } }] }],
];
if (soldOut) cases.push(["sold-out dish refused", { channel: "dine_in", tableCode: "T3", lines: [{ itemId: soldOut.id, qty: 1, choices: {} }] }]);
for (const [name, body] of cases) {
  const r = await post(body);
  check(name, r.status === 422 && typeof r.body.error === "string", `status ${r.status}`);
}

// Staff endpoints need a session
const k = await fetch(`${BASE}/api/kitchen/orders`);
check("kitchen API requires login", k.status === 401);
const patch = await fetch(`${BASE}/api/kitchen/orders/1`, { method: "PATCH", body: JSON.stringify({ status: "ready" }) });
check("status changes require login", patch.status === 401);
const admin = await fetch(`${BASE}/admin`, { redirect: "manual" });
check("manager area redirects to login", admin.status === 307 && (admin.headers.get("location") ?? "").includes("/login"));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
