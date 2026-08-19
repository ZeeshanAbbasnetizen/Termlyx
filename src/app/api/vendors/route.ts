import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireOrgAuth, apiSuccess, apiBadRequest, apiError } from "@/lib/tenant";
import { createVendorSchema, vendorQuerySchema } from "@/lib/validations/vendor.schema";

export const dynamic = "force-dynamic";

/**
 * GET /api/vendors
 * List all vendors scoped to the authenticated organization
 */
export async function GET(req: NextRequest) {
  try {
    const authResult = await requireOrgAuth(req);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    // Parse and validate query parameters
    const url = new URL(req.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const parsedQuery = vendorQuerySchema.safeParse(queryParams);

    if (!parsedQuery.success) {
      return apiBadRequest("Invalid query parameters", parsedQuery.error.format());
    }

    const { search, category, page, limit, sortBy, sortOrder } = parsedQuery.data;
    const skip = (page - 1) * limit;

    // Build tenant-isolated where filter
    const where: any = {
      orgId: session.orgId,
    };

    if (category) {
      where.category = category;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { supportContact: { contains: search } },
        { website: { contains: search } },
      ];
    }

    // Determine orderBy
    let orderBy: any = { createdAt: "desc" };
    if (sortBy === "name") {
      orderBy = { name: sortOrder };
    } else if (sortBy === "createdAt") {
      orderBy = { createdAt: sortOrder };
    } else if (sortBy === "contractsCount") {
      orderBy = { contracts: { _count: sortOrder } };
    }

    // Fetch vendors and total count concurrently
    const [vendors, total] = await Promise.all([
      prisma.vendor.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          contracts: {
            select: {
              id: true,
              cost: true,
              currency: true,
              billingCycle: true,
              renewalDate: true,
              status: true,
            },
          },
          _count: {
            select: { contracts: true },
          },
        },
      }),
      prisma.vendor.count({ where }),
    ]);

    // Calculate aggregated metrics for each vendor
    const enrichedVendors = vendors.map((vendor) => {
      const activeContracts = vendor.contracts.filter((c) => c.status === "ACTIVE");
      const annualSpend = activeContracts.reduce((sum, c) => {
        const costNum = Number(c.cost);
        if (c.billingCycle === "MONTHLY") return sum + costNum * 12;
        if (c.billingCycle === "ANNUAL") return sum + costNum;
        if (c.billingCycle === "MULTI_YEAR") return sum + costNum / 3; // normalized
        return sum + costNum;
      }, 0);

      return {
        id: vendor.id,
        name: vendor.name,
        category: vendor.category,
        website: vendor.website,
        supportContact: vendor.supportContact,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
        contractsCount: vendor._count.contracts,
        activeContractsCount: activeContracts.length,
        normalizedAnnualSpend: annualSpend,
        contracts: vendor.contracts,
      };
    });

    return apiSuccess(enrichedVendors, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    console.error("GET /api/vendors error:", error);
    return apiError("Failed to retrieve vendors", 500, error.message);
  }
}

/**
 * POST /api/vendors
 * Create a new vendor for the authenticated organization
 */
export async function POST(req: NextRequest) {
  try {
    const authResult = await requireOrgAuth(req, ["ADMIN", "MEMBER"]);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const body = await req.json();
    const parsed = createVendorSchema.safeParse(body);

    if (!parsed.success) {
      return apiBadRequest("Validation failed", parsed.error.format());
    }

    const { name, category, website, supportContact } = parsed.data;

    // Check if a vendor with same name already exists in this tenant
    const existing = await prisma.vendor.findFirst({
      where: {
        orgId: session.orgId,
        name,
      },
    });

    if (existing) {
      return apiBadRequest(`A vendor named '${name}' already exists in your organization.`);
    }

    // Create vendor scoped strictly to current org
    const vendor = await prisma.vendor.create({
      data: {
        orgId: session.orgId,
        name,
        category,
        website: website || null,
        supportContact: supportContact || null,
      },
    });

    return apiSuccess(vendor, undefined, 201);
  } catch (error: any) {
    console.error("POST /api/vendors error:", error);
    return apiError("Failed to create vendor", 500, error.message);
  }
}
