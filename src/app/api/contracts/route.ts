import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireOrgAuth, apiSuccess, apiBadRequest, apiError } from "@/lib/tenant";
import { createContractSchema, contractQuerySchema } from "@/lib/validations/contract.schema";
import { addDays, differenceInCalendarDays, subDays } from "date-fns";

export const dynamic = "force-dynamic";

/**
 * GET /api/contracts
 * List contracts scoped strictly to the authenticated tenant organization
 */
export async function GET(req: NextRequest) {
  try {
    const authResult = await requireOrgAuth(req);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const url = new URL(req.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const parsedQuery = contractQuerySchema.safeParse(queryParams);

    if (!parsedQuery.success) {
      return apiBadRequest("Invalid query parameters", parsedQuery.error.format());
    }

    const { vendorId, status, billingCycle, upcomingDays, search, page, limit, sortBy, sortOrder } =
      parsedQuery.data;
    const skip = (page - 1) * limit;

    const where: any = {
      orgId: session.orgId,
    };

    if (vendorId) {
      where.vendorId = vendorId;
    }

    if (status) {
      where.status = status;
    }

    if (billingCycle) {
      where.billingCycle = billingCycle;
    }

    // Filter by upcoming renewal window (e.g. renewalDate <= now + X days and renewalDate >= now)
    const now = new Date();
    if (upcomingDays) {
      const targetDate = addDays(now, upcomingDays);
      where.renewalDate = {
        gte: now,
        lte: targetDate,
      };
    }

    if (search) {
      where.vendor = {
        name: { contains: search },
      };
    }

    const [contracts, total] = await Promise.all([
      prisma.contract.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          vendor: {
            select: { id: true, name: true, category: true, website: true, supportContact: true },
          },
          ownerUser: {
            select: { id: true, name: true, email: true },
          },
          _count: {
            select: { alertLogs: true },
          },
        },
      }),
      prisma.contract.count({ where }),
    ]);

    // Calculate dynamic renewal alerts & notice dates for each contract
    const enrichedContracts = contracts.map((c) => {
      const daysUntilRenewal = differenceInCalendarDays(new Date(c.renewalDate), now);
      const cancellationDeadline = subDays(new Date(c.renewalDate), c.cancellationNoticeDays);
      const daysUntilCancellationDeadline = differenceInCalendarDays(cancellationDeadline, now);
      const isNoticeWindowActive = daysUntilCancellationDeadline <= 0 && daysUntilRenewal >= 0;

      return {
        ...c,
        cost: Number(c.cost),
        daysUntilRenewal,
        cancellationDeadline: cancellationDeadline.toISOString(),
        daysUntilCancellationDeadline,
        isNoticeWindowActive,
        isOverdue: daysUntilRenewal < 0 && c.status === "ACTIVE",
      };
    });

    return apiSuccess(enrichedContracts, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    console.error("GET /api/contracts error:", error);
    return apiError("Failed to retrieve contracts", 500, error.message);
  }
}

/**
 * POST /api/contracts
 * Create a new contract under tenant organization with automatic cross-tenant validation
 */
export async function POST(req: NextRequest) {
  try {
    const authResult = await requireOrgAuth(req, ["ADMIN", "MEMBER"]);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const body = await req.json();
    const parsed = createContractSchema.safeParse(body);

    if (!parsed.success) {
      return apiBadRequest("Validation failed", parsed.error.format());
    }

    const data = parsed.data;

    // 0. Enforce Free Tier Contract Limit (Max 5 active contracts for Free tier)
    const org = await prisma.organization.findUnique({
      where: { id: session.orgId },
    });

    const plan = org?.billingPlan || "FREE";
    const isFreePlan = plan === "FREE" || plan === "STARTER";

    if (isFreePlan) {
      const activeContractsCount = await prisma.contract.count({
        where: {
          orgId: session.orgId,
          status: { in: ["ACTIVE", "REVIEWING"] },
        },
      });

      if (activeContractsCount >= 5) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Free tier limit reached (5/5 active contracts). Upgrade to PRO for unlimited contracts.",
            code: "PLAN_LIMIT_EXCEEDED",
            currentCount: activeContractsCount,
            maxAllowed: 5,
            upgradeUrl: "/api/billing/checkout",
          }),
          {
            status: 402, // Payment Required
            headers: { "Content-Type": "application/json" },
          }
        );
      }
    }

    // 1. Verify that vendor belongs to this organization
    const vendor = await prisma.vendor.findFirst({
      where: { id: data.vendorId, orgId: session.orgId },
    });

    if (!vendor) {
      return apiBadRequest("Selected vendor does not exist in your organization");
    }

    // 2. If ownerUserId is provided, verify it belongs to this organization
    if (data.ownerUserId) {
      const ownerUser = await prisma.user.findFirst({
        where: { id: data.ownerUserId, orgId: session.orgId },
      });
      if (!ownerUser) {
        return apiBadRequest("Assigned contract owner user does not belong to your organization");
      }
    }

    // 3. Create contract
    const contract = await prisma.contract.create({
      data: {
        orgId: session.orgId,
        vendorId: data.vendorId,
        cost: data.cost,
        currency: data.currency,
        billingCycle: data.billingCycle,
        startDate: new Date(data.startDate),
        renewalDate: new Date(data.renewalDate),
        cancellationNoticeDays: data.cancellationNoticeDays,
        autoRenews: data.autoRenews,
        ownerUserId: data.ownerUserId || session.userId,
        status: data.status,
      },
      include: {
        vendor: true,
        ownerUser: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    // 4. Create initial AlertLog entry for contract creation
    await prisma.alertLog.create({
      data: {
        contractId: contract.id,
        channel: "EMAIL",
        status: "SENT",
        message: `Contract created for vendor ${vendor.name} ($${Number(contract.cost)} / ${contract.billingCycle}). Next renewal on ${new Date(contract.renewalDate).toLocaleDateString()}.`,
      },
    });

    return apiSuccess({ ...contract, cost: Number(contract.cost) }, undefined, 201);
  } catch (error: any) {
    console.error("POST /api/contracts error:", error);
    return apiError("Failed to create contract", 500, error.message);
  }
}
