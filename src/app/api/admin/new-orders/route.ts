import { getSessionUser } from "@/lib/auth-guard";
import { isAdminRole } from "@/lib/roles";
import { getOrderPulse } from "@/lib/data/admin";

/**
 * Pending-order count and the latest orders, polled by the admin pages for the Orders badge
 * and new-order alerts. A GET route rather than a Server Action, so polling never queues up
 * behind (or delays) the admin's own form submissions.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user || !isAdminRole(user.role)) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json(await getOrderPulse(), { headers: { "Cache-Control": "no-store" } });
}
