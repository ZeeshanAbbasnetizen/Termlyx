import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireOrgAuth, apiSuccess, apiError } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/**
 * GET /api/alerts/logs
 * Retrieve all alert dispatch audit logs for the authenticated organization
 */
export async function GET(req: NextRequest) {
  try {
    const authResult = await requireOrgAuth(req);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const url = new URL(req.url);
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit")) || 30));
    const contractId = url.searchParams.get("contractId");

    const where: any = {
      contract: {
        orgId: session.orgId,
      },
    };

    if (contractId) {
      where.contractId = contractId;
    }

    const [alertLogs, total] = await Promise.all([
      prisma.alertLog.findMany({
        where,
        take: limit,
        orderBy: { alertDate: "desc" },
        include: {
          contract: {
            select: {
              id: true,
              cost: true,
              currency: true,
              billingCycle: true,
              renewalDate: true,
              cancellationNoticeDays: true,
              vendor: {
                select: { id: true, name: true, category: true },
              },
            },
          },
        },
      }),
      prisma.alertLog.count({ where }),
    ]);

    return apiSuccess(alertLogs, { total, limit });
  } catch (error: any) {
    console.error("GET /api/alerts/logs error:", error);
    return apiError("Failed to fetch alert logs", 500, error.message);
  }
}
