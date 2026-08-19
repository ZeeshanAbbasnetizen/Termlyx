import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireOrgAuth, apiSuccess, apiNotFound, apiBadRequest, apiError } from "@/lib/tenant";
import { updateVendorSchema } from "@/lib/validations/vendor.schema";

interface RouteParams {
  params: { id: string };
}

/**
 * GET /api/vendors/[id]
 * Fetch single vendor with contract details scoped to tenant
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await requireOrgAuth(req);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const vendor = await prisma.vendor.findFirst({
      where: {
        id: params.id,
        orgId: session.orgId,
      },
      include: {
        contracts: {
          orderBy: { renewalDate: "asc" },
          include: {
            ownerUser: {
              select: { id: true, name: true, email: true },
            },
            alertLogs: {
              orderBy: { alertDate: "desc" },
              take: 5,
            },
          },
        },
      },
    });

    if (!vendor) {
      return apiNotFound("Vendor not found or does not belong to your organization");
    }

    return apiSuccess(vendor);
  } catch (error: any) {
    console.error("GET /api/vendors/[id] error:", error);
    return apiError("Failed to fetch vendor", 500, error.message);
  }
}

/**
 * PUT /api/vendors/[id]
 * Update vendor scoped to tenant
 */
export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await requireOrgAuth(req, ["ADMIN", "MEMBER"]);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const body = await req.json();
    const parsed = updateVendorSchema.safeParse(body);

    if (!parsed.success) {
      return apiBadRequest("Validation failed", parsed.error.format());
    }

    // Verify vendor exists in current org
    const existing = await prisma.vendor.findFirst({
      where: { id: params.id, orgId: session.orgId },
    });

    if (!existing) {
      return apiNotFound("Vendor not found or does not belong to your organization");
    }

    // If updating name, check for duplicate within organization
    if (parsed.data.name && parsed.data.name.toLowerCase() !== existing.name.toLowerCase()) {
      const duplicate = await prisma.vendor.findFirst({
        where: {
          orgId: session.orgId,
          name: parsed.data.name,
          id: { not: params.id },
        },
      });

      if (duplicate) {
        return apiBadRequest(`A vendor named '${parsed.data.name}' already exists in your organization.`);
      }
    }

    const updated = await prisma.vendor.update({
      where: { id: params.id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.category ? { category: parsed.data.category } : {}),
        ...(parsed.data.website !== undefined ? { website: parsed.data.website || null } : {}),
        ...(parsed.data.supportContact !== undefined ? { supportContact: parsed.data.supportContact || null } : {}),
      },
    });

    return apiSuccess(updated);
  } catch (error: any) {
    console.error("PUT /api/vendors/[id] error:", error);
    return apiError("Failed to update vendor", 500, error.message);
  }
}

/**
 * DELETE /api/vendors/[id]
 * Delete vendor scoped to tenant (Admin only)
 */
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await requireOrgAuth(req, ["ADMIN"]);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    // Verify vendor exists in current org
    const existing = await prisma.vendor.findFirst({
      where: { id: params.id, orgId: session.orgId },
    });

    if (!existing) {
      return apiNotFound("Vendor not found or does not belong to your organization");
    }

    await prisma.vendor.delete({
      where: { id: params.id },
    });

    return apiSuccess({ deleted: true, id: params.id });
  } catch (error: any) {
    console.error("DELETE /api/vendors/[id] error:", error);
    return apiError("Failed to delete vendor", 500, error.message);
  }
}
