import { NextRequest, NextResponse } from "next/server";
import { evaluateContractAlerts } from "@/lib/alerts/alertEngine";
import { requireOrgAuth, apiSuccess, apiError } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/**
 * POST /api/cron/evaluate-alerts
 * Trigger contract deadline evaluation engine
 * Authenticated via CRON_SECRET or Admin session token
 */
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
    const cronSecret = process.env.CRON_SECRET || "vendor_renewer_cron_secret_2026";

    let targetOrgId: string | undefined;

    // Check if called via CRON_SECRET bearer
    if (authHeader && authHeader === `Bearer ${cronSecret}`) {
      // Cron authorized globally across all tenants
      targetOrgId = undefined;
    } else {
      // Otherwise require admin session
      const authResult = await requireOrgAuth(req, ["ADMIN"]);
      if ("errorResponse" in authResult) {
        return authResult.errorResponse;
      }
      targetOrgId = authResult.session.orgId;
    }

    const body = await req.json().catch(() => ({}));
    const forceSend = Boolean(body.forceSend);

    const result = await evaluateContractAlerts({
      targetOrgId,
      forceSend,
    });

    return apiSuccess({
      message: `Alert evaluation completed successfully in ${result.executionTimeMs}ms`,
      result,
    });
  } catch (error: any) {
    console.error("POST /api/cron/evaluate-alerts error:", error);
    return apiError("Alert evaluation engine failed", 500, error.message);
  }
}

/**
 * GET /api/cron/evaluate-alerts
 * Status and health endpoint for background cron scheduler
 */
export async function GET() {
  return apiSuccess({
    service: "Vendor Renewal Alert Scheduler Engine",
    cronSchedule: "0 0 * * * (Daily at 00:00 UTC)",
    status: "HEALTHY",
    alertLeadTimesStandard: [90, 60, 30, 14, 7, 3, 1],
    currentTimeUTC: new Date().toISOString(),
  });
}
