import type { NextApiRequest, NextApiResponse } from "next";
import {
  fetchActiveOrders,
  OrderingApiError,
} from "@/lib/silent-ordering/supabase";
import { isStaffRequest } from "@/lib/silent-ordering/staff-session";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!isStaffRequest(req)) {
    return res.status(401).json({ error: "Staff PIN required." });
  }

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    return res.status(200).json({ orders: await fetchActiveOrders() });
  } catch (error) {
    console.error("[silent-ordering] staff orders API error", error);
    if (error instanceof OrderingApiError) {
      return res.status(error.statusCode).json({ error: error.publicMessage });
    }
    return res.status(500).json({ error: "Could not fetch orders." });
  }
}
