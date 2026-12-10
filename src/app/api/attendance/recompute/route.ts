import { NextRequest, NextResponse } from "next/server";
import { recomputeAttendanceForMonth } from "@/lib/db/db-adapter";
import { authenticateRequest, authFailureResponse, requirePermission } from "@/lib/api-auth";
import { getISTDateString } from "@/lib/attendance/ist-time";

/**
 * Re-applies the current office-timing policy to a month's already-marked attendance (Present/Late/Half
 * Day records with a check-in time), so a timing-rule change also fixes records made under the old rule.
 * Body: { month?: "YYYY-MM" }, defaults to the current IST month.
 */
export async function POST(req: NextRequest) {
  const auth = await authenticateRequest(req);
  if (!auth.authenticated) {
    return authFailureResponse(auth);
  }

  const permError = requirePermission(auth, "attendance:manage");
  if (permError) return permError;

  try {
    const body = await req.json().catch(() => ({}));
    const month: string = body?.month || getISTDateString().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return NextResponse.json({ success: false, error: "month must be YYYY-MM" }, { status: 400 });
    }

    const result = await recomputeAttendanceForMonth(month, { name: auth.actor.name, role: auth.actor.role });
    return NextResponse.json({ success: true, data: { month, ...result } });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
