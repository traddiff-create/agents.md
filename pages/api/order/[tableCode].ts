import type { NextApiRequest, NextApiResponse } from "next";
import {
  createDrinkOrder,
  fetchOrderingContext,
  OrderingApiError,
} from "@/lib/silent-ordering/supabase";

function sendError(res: NextApiResponse, error: unknown) {
  console.error("[silent-ordering] order API error", error);

  if (error instanceof OrderingApiError) {
    return res.status(error.statusCode).json({ error: error.publicMessage });
  }

  return res.status(500).json({ error: "Silent ordering request failed." });
}

function getTableCode(req: NextApiRequest) {
  return Array.isArray(req.query.tableCode)
    ? req.query.tableCode[0]
    : req.query.tableCode;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const tableCode = getTableCode(req);
  if (!tableCode) {
    return res.status(400).json({ error: "Missing table code." });
  }

  try {
    if (req.method === "GET") {
      const context = await fetchOrderingContext(tableCode);
      if (!context) {
        return res.status(404).json({ error: "Table QR code is not active." });
      }
      return res.status(200).json(context);
    }

    if (req.method === "POST") {
      const order = await createDrinkOrder({
        tableCode,
        note: typeof req.body?.note === "string" ? req.body.note : "",
        items: Array.isArray(req.body?.items) ? req.body.items : [],
        idempotencyKey:
          typeof req.body?.idempotencyKey === "string"
            ? req.body.idempotencyKey
            : "",
      });
      return res.status(201).json({ order });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed." });
  } catch (error) {
    return sendError(res, error);
  }
}
