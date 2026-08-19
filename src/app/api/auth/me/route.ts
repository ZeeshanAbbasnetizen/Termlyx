import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireOrgAuth, apiSuccess, apiNotFound, apiError } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const authResult = await requireOrgAuth(req);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }

    const { session } = authResult;

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        org: {
          select: {
            id: true,
            name: true,
            billingPlan: true,
            createdAt: true,
            _count: {
              select: {
                vendors: true,
                contracts: true,
                users: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return apiNotFound("User account not found");
    }

    return apiSuccess({ user });
  } catch (error: any) {
    console.error("Auth me error:", error);
    return apiError("Failed to fetch session user data", 500, error.message);
  }
}
