export type Channel = "dine_in" | "pickup" | "delivery";
export type OrderStatus = "new" | "preparing" | "ready" | "out_for_delivery" | "completed" | "cancelled";
export type Role = "admin" | "kitchen";

export interface OptionChoice {
  label: string;
  price: number; // extra price in centimes
}

export interface OptionGroup {
  name: string;
  required: boolean;
  multi: boolean;
  choices: OptionChoice[];
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  sort: number;
}

export interface MenuItem {
  id: number;
  categoryId: number;
  name: string;
  description: string;
  price: number; // centimes
  image: string | null;
  tags: string[];
  options: OptionGroup[];
  available: boolean;
  prepMinutes: number;
}

export interface DiningTable {
  id: number;
  code: string;
  label: string;
  seats: number;
}

export interface OrderLine {
  id: number;
  itemId: number | null;
  name: string;
  unitPrice: number;
  qty: number;
  options: string;
  note: string;
  lineTotal: number;
}

export interface Order {
  id: number;
  number: string;
  token: string;
  channel: Channel;
  tableId: number | null;
  tableLabel: string | null;
  customerName: string;
  phone: string;
  address: string;
  note: string;
  payment: "cash" | "card";
  status: OrderStatus;
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
  acceptedAt: string | null;
  readyAt: string | null;
  completedAt: string | null;
  lines: OrderLine[];
}

/** What the browser sends when placing an order. Prices are never trusted from the client. */
export interface CartLineInput {
  itemId: number;
  qty: number;
  choices: Record<string, string[]>; // option group name -> chosen labels
  note?: string;
}

export interface PlaceOrderInput {
  channel: Channel;
  tableCode?: string;
  customerName?: string;
  phone?: string;
  address?: string;
  note?: string;
  payment?: "cash" | "card";
  lines: CartLineInput[];
}
