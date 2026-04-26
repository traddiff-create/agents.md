import type { NextApiRequest, NextApiResponse } from "next";
import {
  OrderingApiError,
  updateOrderStatus,
} from "@/lib/silent-ordering/supabase";
import { isStaffRequest } from "@/lib/silent-ordering/staff-session";
import type { OrderStatus } from "@/lib/silent-ordering/types";

function getOrderId(req: NextApiRequest) {
  return Array.isArray(req.query.orderId)
    ? req.query.orderId[0]
    : req.query.orderId;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!isStaffRequest(req)) {
    return res.status(401).json({ error: "Staff PIN required." });
  }

  if (req.method !== "PATCH") {
    res.setHeader("Allow", "PATCH");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const orderId = getOrderId(req);
  const status = req.body?.status as OrderStatus | undefined;

  if (!orderId || !status) {
    return res.status(400).json({ error: "Missing order status." });
  }

  try {
    const order = await updateOrderStatus({ id: orderId, status });
    return res.status(200).json({ order });
  } catch (error) {
    console.error("[silent-ordering] staff order status API error", error);
    if (error instanceof OrderingApiError) {
      return res.status(error.statusCode).json({ error: error.publicMessage });
    }
    return res.status(500).json({ error: "Could not update order." });
  }
}
