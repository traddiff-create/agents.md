export const MAX_NOTE_LENGTH = 160;
export const MAX_ITEM_QUANTITY = 12;

export type OrderStatus = "new" | "claimed" | "delivered" | "cancelled";

export type Drink = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  priceCents: number;
  available: boolean;
  sortOrder: number;
};

export type TableInfo = {
  id: string;
  tableCode: string;
  tableNumber: number;
  label: string | null;
};

export type OrderInputItem = {
  drinkId: string;
  quantity: number;
};

export type DrinkOrderItem = {
  id: string;
  orderId: string;
  drinkMenuItemId: string;
  drinkName: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
};

export type DrinkOrder = {
  id: string;
  tableId: string;
  tableCode: string;
  tableNumber: number;
  tableLabel: string | null;
  note: string;
  status: OrderStatus;
  totalCents: number;
  claimedBy: string | null;
  placedAt: string;
  claimedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  items: DrinkOrderItem[];
};

export type OrderingContext = {
  table: TableInfo;
  drinks: Drink[];
};
