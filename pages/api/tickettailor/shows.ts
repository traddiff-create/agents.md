import { getTicketTailorShowsPayload } from "@/lib/tickettailor/client";
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const payload = await getTicketTailorShowsPayload({
    limit: parseLimit(req.query.limit),
  });

  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=900");
  return res.status(200).json(payload);
}

function parseLimit(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number.parseInt(raw ?? "6", 10);

  return Number.isFinite(parsed) ? parsed : 6;
}
