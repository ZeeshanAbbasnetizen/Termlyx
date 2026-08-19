import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireOrgAuth, apiSuccess, apiNotFound, apiBadRequest, apiError } from "@/lib/tenant";
import { updateContractSchema } from "@/lib/validations/contract.schema";
import { differenceInCalendarDays, subDays } from "date-fns";

interface RouteParams {
  params: { id: string };
}

/**
 * GET /api/contracts/[id]
 * Fetch single contract details with vendor and alert logs
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await requireOrgAuth(req);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const contract = await prisma.contract.findFirst({
      where: {
        id: params.id,
        orgId: session.orgId,
      },
      include: {
        vendor: true,
        ownerUser: {
          select: { id: true, name: true, email: true, role: true },
        },
        alertLogs: {
          orderBy: { alertDate: "desc" },
        },
      },
    });

    if (!contract) {
      return apiNotFound("Contract not found or does not belong to your organization");
    }

    const now = new Date();
    const daysUntilRenewal = differenceInCalendarDays(new Date(contract.renewalDate), now);
    const cancellationDeadline = subDays(new Date(contract.renewalDate), contract.cancellationNoticeDays);
    const daysUntilCancellationDeadline = differenceInCalendarDays(cancellationDeadline, now);

    return apiSuccess({
      ...contract,
      cost: Number(contract.cost),
      daysUntilRenewal,
      cancellationDeadline: cancellationDeadline.toISOString(),
      daysUntilCancellationDeadline,
      isNoticeWindowActive: daysUntilCancellationDeadline <= 0 && daysUntilRenewal >= 0,
      isOverdue: daysUntilRenewal < 0 && contract.status === "ACTIVE",
    });
  } catch (error: any) {
    console.error("GET /api/contracts/[id] error:", error);
    return apiError("Failed to fetch contract", 500, error.message);
  }
}

/**
 * PUT /api/contracts/[id]
 * Update contract scoped to tenant
 */
export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await requireOrgAuth(req, ["ADMIN", "MEMBER"]);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const body = await req.json();
    const parsed = updateContractSchema.safeParse(body);

    if (!parsed.success) {
      return apiBadRequest("Validation failed", parsed.error.format());
    }

    const existing = await prisma.contract.findFirst({
      where: { id: params.id, orgId: session.orgId },
    });

    if (!existing) {
      return apiNotFound("Contract not found or does not belong to your organization");
    }

    const data = parsed.data;

    // If updating vendorId, check that new vendor belongs to this org
    if (data.vendorId && data.vendorId !== existing.vendorId) {
      const vendorExists = await prisma.vendor.findFirst({
        where: { id: data.vendorId, orgId: session.orgId },
      });
      if (!vendorExists) {
        return apiBadRequest("Specified vendor does not exist in your organization");
      }
    }

    // If updating ownerUserId, verify user belongs to this org
    if (data.ownerUserId && data.ownerUserId !== existing.ownerUserId) {
      const ownerExists = await prisma.user.findFirst({
        where: { id: data.ownerUserId, orgId: session.orgId },
      });
      if (!ownerExists) {
        return apiBadRequest("Specified owner user does not belong to your organization");
      }
    }

    const updated = await prisma.contract.update({
      where: { id: params.id },
      data: {
        ...(data.vendorId ? { vendorId: data.vendorId } : {}),
        ...(data.cost !== undefined ? { cost: data.cost } : {}),
        ...(data.currency ? { currency: data.currency } : {}),
        ...(data.billingCycle ? { billingCycle: data.billingCycle } : {}),
        ...(data.startDate ? { startDate: new Date(data.startDate) } : {}),
        ...(data.renewalDate ? { renewalDate: new Date(data.renewalDate) } : {}),
        ...(data.cancellationNoticeDays !== undefined ? { cancellationNoticeDays: data.cancellationNoticeDays } : {}),
        ...(data.autoRenews !== undefined ? { autoRenews: data.autoRenews } : {}),
        ...(data.ownerUserId !== undefined ? { ownerUserId: data.ownerUserId || null } : {}),
        ...(data.status ? { status: data.status } : {}),
      },
      include: {
        vendor: true,
        ownerUser: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return apiSuccess({
      ...updated,
      cost: Number(updated.cost),
    });
  } catch (error: any) {
    console.error("PUT /api/contracts/[id] error:", error);
    return apiError("Failed to update contract", 500, error.message);
  }
}

/**
 * DELETE /api/contracts/[id]
 * Delete contract scoped to tenant
 */
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await requireOrgAuth(req, ["ADMIN", "MEMBER"]);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const existing = await prisma.contract.findFirst({
      where: { id: params.id, orgId: session.orgId },
    });

    if (!existing) {
      return apiNotFound("Contract not found or does not belong to your organization");
    }

    await prisma.contract.delete({
      where: { id: params.id },
    });

    return apiSuccess({ deleted: true, id: params.id });
  } catch (error: any) {
    console.error("DELETE /api/contracts/[id] error:", error);
    return apiError("Failed to delete contract", 500, error.message);
  }
}
