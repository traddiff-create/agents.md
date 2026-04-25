import type { NextApiRequest, NextApiResponse } from "next";
import { clearStaffSessionCookie } from "@/lib/silent-ordering/staff-session";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  clearStaffSessionCookie(res);
  return res.status(200).json({ ok: true });
}
