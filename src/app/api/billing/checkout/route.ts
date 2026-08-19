import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireOrgAuth, apiSuccess, apiBadRequest, apiError } from "@/lib/tenant";
import { createStripeCheckoutSession, PLAN_LIMITS, BillingPlan } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/**
 * POST /api/billing/checkout
 * Create Stripe checkout session or simulate instant upgrade
 */
export async function POST(req: NextRequest) {
  try {
    const authResult = await requireOrgAuth(req, ["ADMIN"]);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const body = await req.json().catch(() => ({}));
    const targetPlan: BillingPlan = body.plan === "ENTERPRISE" ? "ENTERPRISE" : "PRO";
    const simulateUpgrade = Boolean(body.simulateUpgrade);

    // 1. If instant simulated upgrade is requested (or in local zero-config test mode)
    if (simulateUpgrade || body.action === "simulate_upgrade") {
      const updatedOrg = await prisma.organization.update({
        where: { id: session.orgId },
        data: { billingPlan: targetPlan },
      });

      return apiSuccess({
        message: `Organization successfully upgraded to ${targetPlan} tier (Simulated)`,
        organization: updatedOrg,
        plan: targetPlan,
        simulated: true,
      });
    }

    // 2. Create Stripe Checkout Session
    const origin = req.headers.get("origin") || "http://localhost:3000";
    const checkoutResult = await createStripeCheckoutSession({
      orgId: session.orgId,
      userEmail: session.email,
      returnUrl: origin,
    });

    return apiSuccess({
      checkoutUrl: checkoutResult.checkoutUrl,
      sessionId: checkoutResult.sessionId,
      isSimulated: checkoutResult.isSimulated,
      plan: targetPlan,
    });
  } catch (error: any) {
    console.error("POST /api/billing/checkout error:", error);
    return apiError("Failed to initiate billing checkout", 500, error.message);
  }
}

/**
 * GET /api/billing/checkout
 * Get current organization subscription plan and quota metrics
 */
export async function GET(req: NextRequest) {
  try {
    const authResult = await requireOrgAuth(req);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const [org, activeContractsCount] = await Promise.all([
      prisma.organization.findUnique({
        where: { id: session.orgId },
      }),
      prisma.contract.count({
        where: {
          orgId: session.orgId,
          status: { in: ["ACTIVE", "REVIEWING"] },
        },
      }),
    ]);

    const planKey = (org?.billingPlan || "FREE") as BillingPlan;
    const planConfig = PLAN_LIMITS[planKey] || PLAN_LIMITS.FREE;

    return apiSuccess({
      currentPlan: planKey,
      planDetails: planConfig,
      usage: {
        activeContractsCount,
        maxAllowed: planConfig.maxActiveContracts,
        isLimitReached: activeContractsCount >= planConfig.maxActiveContracts,
        remainingSlots:
          planConfig.maxActiveContracts === Infinity
            ? "unlimited"
            : Math.max(0, planConfig.maxActiveContracts - activeContractsCount),
      },
      availablePlans: PLAN_LIMITS,
    });
  } catch (error: any) {
    console.error("GET /api/billing/checkout error:", error);
    return apiError("Failed to fetch billing status", 500, error.message);
  }
}
