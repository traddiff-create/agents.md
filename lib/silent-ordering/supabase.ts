import { randomUUID } from "crypto";
import { isDemoOrderingEnabled } from "./config";
import { formatCents } from "./format";
import {
  Drink,
  DrinkOrder,
  DrinkOrderItem,
  MAX_ITEM_QUANTITY,
  MAX_NOTE_LENGTH,
  OrderInputItem,
  OrderingContext,
  OrderStatus,
  TableInfo,
} from "./types";

type VenueTableRow = {
  id: string;
  table_code: string;
  table_number: number;
  label: string | null;
};

type DrinkMenuRow = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price_cents: number;
  available: boolean;
  sort_order: number;
};

type DrinkOrderRow = {
  id: string;
  venue_table_id: string;
  table_code: string;
  table_number: number;
  table_label: string | null;
  idempotency_key?: string | null;
  note: string;
  status: OrderStatus;
  total_cents: number;
  claimed_by: string | null;
  placed_at: string;
  claimed_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
};

type DrinkOrderItemRow = {
  id: string;
  order_id: string;
  drink_menu_item_id: string;
  drink_name: string;
  quantity: number;
  unit_price_cents: number;
  line_total_cents: number;
};

export class OrderingApiError extends Error {
  statusCode: number;
  publicMessage: string;
  cause?: unknown;

  constructor(
    statusCode: number,
    publicMessage: string,
    options: { internalMessage?: string; cause?: unknown } = {}
  ) {
    super(options.internalMessage ?? publicMessage);
    this.name = "OrderingApiError";
    this.statusCode = statusCode;
    this.publicMessage = publicMessage;
    this.cause = options.cause;
  }
}

const ORDER_SELECT =
  "id,venue_table_id,table_code,table_number,table_label,note,status,total_cents,claimed_by,placed_at,claimed_at,delivered_at,cancelled_at";
const ITEM_SELECT =
  "id,order_id,drink_menu_item_id,drink_name,quantity,unit_price_cents,line_total_cents";

let hasWarnedMissingSupabaseConfig = false;

const demoTables: TableInfo[] = [
  {
    id: "00000000-0000-4000-8000-000000000101",
    tableCode: "demo-t01-local",
    tableNumber: 1,
    label: "Table 1",
  },
  {
    id: "00000000-0000-4000-8000-000000000102",
    tableCode: "demo-t02-local",
    tableNumber: 2,
    label: "Table 2",
  },
  {
    id: "00000000-0000-4000-8000-000000000103",
    tableCode: "demo-t03-local",
    tableNumber: 3,
    label: "Table 3",
  },
  {
    id: "00000000-0000-4000-8000-000000000104",
    tableCode: "demo-t04-local",
    tableNumber: 4,
    label: "Table 4",
  },
  {
    id: "00000000-0000-4000-8000-000000000199",
    tableCode: "demo-bar-local",
    tableNumber: 99,
    label: "Bar Rail",
  },
];

const demoDrinks: Drink[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "House Lager",
    description: "Cold draft lager",
    category: "Beer",
    priceCents: 700,
    available: true,
    sortOrder: 10,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "IPA",
    description: "Rotating local IPA",
    category: "Beer",
    priceCents: 800,
    available: true,
    sortOrder: 20,
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    name: "Red Wine",
    description: "House red pour",
    category: "Wine",
    priceCents: 900,
    available: true,
    sortOrder: 30,
  },
  {
    id: "00000000-0000-4000-8000-000000000004",
    name: "White Wine",
    description: "House white pour",
    category: "Wine",
    priceCents: 900,
    available: true,
    sortOrder: 40,
  },
  {
    id: "00000000-0000-4000-8000-000000000005",
    name: "Whiskey Soda",
    description: "Well whiskey, soda, lime",
    category: "Cocktails",
    priceCents: 1000,
    available: true,
    sortOrder: 50,
  },
  {
    id: "00000000-0000-4000-8000-000000000006",
    name: "Sparkling Water",
    description: "Zero-proof bottle",
    category: "Zero Proof",
    priceCents: 500,
    available: true,
    sortOrder: 60,
  },
];

type DemoState = {
  orders: DrinkOrder[];
  orderIdsByIdempotencyKey: Map<string, string>;
};

declare global {
  var __wrcSilentOrderingDemoState: DemoState | undefined;
}

function demoState() {
  globalThis.__wrcSilentOrderingDemoState ??= {
    orders: [],
    orderIdsByIdempotencyKey: new Map(),
  };

  return globalThis.__wrcSilentOrderingDemoState;
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    const internalMessage =
      "Silent ordering is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.";
    if (!hasWarnedMissingSupabaseConfig) {
      console.error("[silent-ordering] missing Supabase config", {
        hasSupabaseUrl: Boolean(url),
        hasServiceRoleKey: Boolean(serviceRoleKey),
        message: internalMessage,
      });
      hasWarnedMissingSupabaseConfig = true;
    }

    throw new OrderingApiError(
      500,
      "Silent ordering is not configured.",
      { internalMessage }
    );
  }

  return { url, serviceRoleKey };
}

function rpcPath(name: string) {
  return `/rest/v1/rpc/${name}`;
}

async function supabaseRequest<T>(
  path: string,
  init: RequestInit & { headers?: Record<string, string> } = {}
): Promise<T> {
  const { url, serviceRoleKey } = getSupabaseConfig();
  let response: Response;

  try {
    response = await fetch(`${url}${path}`, {
      ...init,
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
    });
  } catch (error) {
    console.error("[silent-ordering] Supabase network error", {
      path,
      error,
    });
    throw new OrderingApiError(
      502,
      "Silent ordering is temporarily unavailable.",
      {
        internalMessage: "Supabase request failed before receiving a response.",
        cause: error,
      }
    );
  }

  const body = await response.text();

  if (!response.ok) {
    const publicMessage =
      response.status >= 500
        ? "Silent ordering is temporarily unavailable."
        : "Silent ordering request failed.";
    console.error("[silent-ordering] Supabase response error", {
      status: response.status,
      path,
      body,
    });
    throw new OrderingApiError(
      response.status >= 500 ? 502 : response.status,
      publicMessage,
      {
        internalMessage: body || "Supabase request failed.",
        cause: body,
      }
    );
  }

  return (body ? JSON.parse(body) : undefined) as T;
}

function restPath(table: string, params: Record<string, string>) {
  const search = new URLSearchParams(params);
  return `/rest/v1/${table}?${search.toString()}`;
}

function validateTableCode(tableCode: string) {
  return /^[a-z0-9-]{6,64}$/i.test(tableCode);
}

function validateIdempotencyKey(idempotencyKey: string) {
  return /^[a-zA-Z0-9._:-]{16,128}$/.test(idempotencyKey);
}

function mapTable(row: VenueTableRow): TableInfo {
  return {
    id: row.id,
    tableCode: row.table_code,
    tableNumber: row.table_number,
    label: row.label,
  };
}

function mapDrink(row: DrinkMenuRow): Drink {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    priceCents: row.price_cents,
    available: row.available,
    sortOrder: row.sort_order,
  };
}

function mapOrderItem(row: DrinkOrderItemRow): DrinkOrderItem {
  return {
    id: row.id,
    orderId: row.order_id,
    drinkMenuItemId: row.drink_menu_item_id,
    drinkName: row.drink_name,
    quantity: row.quantity,
    unitPriceCents: row.unit_price_cents,
    lineTotalCents: row.line_total_cents,
  };
}

function mapOrder(row: DrinkOrderRow, items: DrinkOrderItem[]): DrinkOrder {
  return {
    id: row.id,
    tableId: row.venue_table_id,
    tableCode: row.table_code,
    tableNumber: row.table_number,
    tableLabel: row.table_label,
    note: row.note,
    status: row.status,
    totalCents: row.total_cents,
    claimedBy: row.claimed_by,
    placedAt: row.placed_at,
    claimedAt: row.claimed_at,
    deliveredAt: row.delivered_at,
    cancelledAt: row.cancelled_at,
    items,
  };
}

export { formatCents };

export async function fetchTableByCode(
  tableCode: string
): Promise<TableInfo | null> {
  if (!validateTableCode(tableCode)) {
    return null;
  }

  if (isDemoOrderingEnabled()) {
    return demoTables.find((table) => table.tableCode === tableCode) ?? null;
  }

  const rows = await supabaseRequest<VenueTableRow[]>(
    restPath("venue_tables", {
      select: "id,table_code,table_number,label",
      table_code: `eq.${tableCode}`,
      active: "eq.true",
      limit: "1",
    })
  );

  return rows[0] ? mapTable(rows[0]) : null;
}

export async function fetchAvailableDrinks(): Promise<Drink[]> {
  if (isDemoOrderingEnabled()) {
    return demoDrinks.filter((drink) => drink.available);
  }

  const rows = await supabaseRequest<DrinkMenuRow[]>(
    restPath("drink_menu_items", {
      select:
        "id,name,description,category,price_cents,available,sort_order",
      available: "eq.true",
      order: "sort_order.asc,name.asc",
    })
  );

  return rows.map(mapDrink);
}

export async function fetchOrderingContext(
  tableCode: string
): Promise<OrderingContext | null> {
  const table = await fetchTableByCode(tableCode);
  if (!table) {
    return null;
  }

  return {
    table,
    drinks: await fetchAvailableDrinks(),
  };
}

function normalizeItems(items: OrderInputItem[]) {
  const quantities = new Map<string, number>();

  for (const item of items) {
    if (typeof item.drinkId !== "string") {
      throw new OrderingApiError(400, "Invalid drink item.", {
        internalMessage: "Invalid drink item.",
      });
    }

    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      continue;
    }

    quantities.set(item.drinkId, (quantities.get(item.drinkId) ?? 0) + quantity);
  }

  const normalized = Array.from(quantities, ([drinkId, quantity]) => {
    if (quantity > MAX_ITEM_QUANTITY) {
      const message = `Maximum quantity is ${MAX_ITEM_QUANTITY} per drink.`;
      throw new OrderingApiError(
        400,
        message,
        { internalMessage: message }
      );
    }

    return { drinkId, quantity };
  });

  if (normalized.length === 0) {
    throw new OrderingApiError(400, "Select at least one drink.", {
      internalMessage: "Select at least one drink.",
    });
  }

  return normalized;
}

export async function createDrinkOrder({
  tableCode,
  note,
  items,
  idempotencyKey,
}: {
  tableCode: string;
  note: string;
  items: OrderInputItem[];
  idempotencyKey: string;
}): Promise<DrinkOrder> {
  const cleanNote = note.trim();
  if (cleanNote.length > MAX_NOTE_LENGTH) {
    const message = `Notes must be ${MAX_NOTE_LENGTH} characters or fewer.`;
    throw new OrderingApiError(
      400,
      message,
      { internalMessage: message }
    );
  }

  if (!validateIdempotencyKey(idempotencyKey)) {
    throw new OrderingApiError(400, "Invalid order token.", {
      internalMessage: "Invalid order token.",
    });
  }

  const normalized = normalizeItems(items);

  if (isDemoOrderingEnabled()) {
    return createDemoDrinkOrder({
      tableCode,
      note: cleanNote,
      items: normalized,
      idempotencyKey,
    });
  }

  const result = await supabaseRequest<{
    order: DrinkOrderRow;
    items: DrinkOrderItemRow[];
  }>(rpcPath("create_drink_order"), {
    method: "POST",
    body: JSON.stringify({
      p_table_code: tableCode,
      p_note: cleanNote,
      p_idempotency_key: idempotencyKey,
      p_items: normalized.map((item) => ({
        drink_id: item.drinkId,
        quantity: item.quantity,
      })),
    }),
  });

  return mapOrder(result.order, result.items.map(mapOrderItem));
}

function createDemoDrinkOrder({
  tableCode,
  note,
  items,
  idempotencyKey,
}: {
  tableCode: string;
  note: string;
  items: OrderInputItem[];
  idempotencyKey: string;
}) {
  const table = demoTables.find(
    (candidate) => candidate.tableCode === tableCode
  );
  if (!table) {
    throw new OrderingApiError(404, "Table QR code is not active.", {
      internalMessage: "Table QR code is not active.",
    });
  }

  const state = demoState();
  const demoKey = `${table.id}:${idempotencyKey}`;
  const existingOrderId = state.orderIdsByIdempotencyKey.get(demoKey);
  const existingOrder = existingOrderId
    ? state.orders.find((order) => order.id === existingOrderId)
    : null;

  if (existingOrder) {
    return existingOrder;
  }

  const drinksById = new Map(demoDrinks.map((drink) => [drink.id, drink]));
  const orderId = randomUUID();

  const orderItems = items.map((item) => {
    const drink = drinksById.get(item.drinkId);
    if (!drink) {
      throw new OrderingApiError(400, "One or more drinks are unavailable.", {
        internalMessage: "One or more drinks are unavailable.",
      });
    }

    return {
      id: randomUUID(),
      order_id: orderId,
      drink_menu_item_id: drink.id,
      drink_name: drink.name,
      quantity: item.quantity,
      unit_price_cents: drink.priceCents,
      line_total_cents: drink.priceCents * item.quantity,
    };
  });

  const totalCents = orderItems.reduce(
    (sum, item) => sum + item.line_total_cents,
    0
  );
  const now = new Date().toISOString();
  const order = mapOrder(
    {
      id: orderId,
      venue_table_id: table.id,
      table_code: table.tableCode,
      table_number: table.tableNumber,
      table_label: table.label,
      note,
      status: "new",
      total_cents: totalCents,
      claimed_by: null,
      placed_at: now,
      claimed_at: null,
      delivered_at: null,
      cancelled_at: null,
    },
    orderItems.map(mapOrderItem)
  );

  state.orders.unshift(order);
  state.orderIdsByIdempotencyKey.set(demoKey, order.id);
  return order;
}

async function fetchItemsForOrders(orderIds: string[]) {
  if (orderIds.length === 0) {
    return new Map<string, DrinkOrderItem[]>();
  }

  const rows = await supabaseRequest<DrinkOrderItemRow[]>(
    restPath("drink_order_items", {
      select: ITEM_SELECT,
      order_id: `in.(${orderIds.join(",")})`,
      order: "created_at.asc",
    })
  );

  const itemsByOrder = new Map<string, DrinkOrderItem[]>();
  for (const item of rows.map(mapOrderItem)) {
    itemsByOrder.set(item.orderId, [
      ...(itemsByOrder.get(item.orderId) ?? []),
      item,
    ]);
  }

  return itemsByOrder;
}

export async function fetchActiveOrders(): Promise<DrinkOrder[]> {
  if (isDemoOrderingEnabled()) {
    return demoState().orders.filter((order) =>
      ["new", "claimed"].includes(order.status)
    );
  }

  const rows = await supabaseRequest<DrinkOrderRow[]>(
    restPath("drink_orders", {
      select: ORDER_SELECT,
      status: "in.(new,claimed)",
      order: "placed_at.desc",
    })
  );
  const itemsByOrder = await fetchItemsForOrders(rows.map((order) => order.id));

  return rows.map((row) => mapOrder(row, itemsByOrder.get(row.id) ?? []));
}

export async function fetchOrderById(id: string): Promise<DrinkOrder | null> {
  if (isDemoOrderingEnabled()) {
    return demoState().orders.find((order) => order.id === id) ?? null;
  }

  const rows = await supabaseRequest<DrinkOrderRow[]>(
    restPath("drink_orders", {
      select: ORDER_SELECT,
      id: `eq.${id}`,
      limit: "1",
    })
  );

  if (!rows[0]) {
    return null;
  }

  const itemsByOrder = await fetchItemsForOrders([rows[0].id]);
  return mapOrder(rows[0], itemsByOrder.get(rows[0].id) ?? []);
}

export async function updateOrderStatus({
  id,
  status,
}: {
  id: string;
  status: OrderStatus;
}): Promise<DrinkOrder> {
  if (!["claimed", "delivered", "cancelled"].includes(status)) {
    throw new OrderingApiError(400, "Unsupported order status.", {
      internalMessage: "Unsupported order status.",
    });
  }

  if (isDemoOrderingEnabled()) {
    return updateDemoOrderStatus({ id, status });
  }

  const existingOrder = await fetchOrderById(id);
  if (!existingOrder) {
    throw new OrderingApiError(404, "Order not found.", {
      internalMessage: "Order not found.",
    });
  }

  assertStatusTransition(existingOrder.status, status);

  const now = new Date().toISOString();
  const patch: Record<string, string> = {
    status,
    updated_at: now,
  };

  if (status === "claimed") {
    patch.claimed_by = "Staff";
    patch.claimed_at = now;
  }

  if (status === "delivered") {
    patch.delivered_at = now;
  }

  if (status === "cancelled") {
    patch.cancelled_at = now;
  }

  const rows = await supabaseRequest<DrinkOrderRow[]>(
    restPath("drink_orders", {
      select: ORDER_SELECT,
      id: `eq.${id}`,
      status: `eq.${existingOrder.status}`,
    }),
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(patch),
    }
  );

  if (!rows[0]) {
    throw new OrderingApiError(404, "Order not found.", {
      internalMessage: "Order not found.",
    });
  }

  const itemsByOrder = await fetchItemsForOrders([rows[0].id]);
  return mapOrder(rows[0], itemsByOrder.get(rows[0].id) ?? []);
}

function assertStatusTransition(current: OrderStatus, next: OrderStatus) {
  const allowed =
    (current === "new" && (next === "claimed" || next === "cancelled")) ||
    (current === "claimed" && (next === "delivered" || next === "cancelled"));

  if (!allowed) {
    const message = `Cannot move order from ${current} to ${next}.`;
    throw new OrderingApiError(
      409,
      message,
      { internalMessage: message }
    );
  }
}

function updateDemoOrderStatus({
  id,
  status,
}: {
  id: string;
  status: OrderStatus;
}) {
  const state = demoState();
  const index = state.orders.findIndex((order) => order.id === id);
  if (index === -1) {
    throw new OrderingApiError(404, "Order not found.", {
      internalMessage: "Order not found.",
    });
  }

  const order = state.orders[index];
  assertStatusTransition(order.status, status);

  const now = new Date().toISOString();
  const updated: DrinkOrder = {
    ...order,
    status,
    claimedBy: status === "claimed" ? "Staff" : order.claimedBy,
    claimedAt: status === "claimed" ? now : order.claimedAt,
    deliveredAt: status === "delivered" ? now : order.deliveredAt,
    cancelledAt: status === "cancelled" ? now : order.cancelledAt,
  };

  state.orders[index] = updated;
  return updated;
}
