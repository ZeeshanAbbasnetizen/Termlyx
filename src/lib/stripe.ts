import Stripe from "stripe";
import { prisma } from "./db";

export type BillingPlan = "FREE" | "PRO" | "ENTERPRISE";

export const PLAN_LIMITS = {
  FREE: {
    maxActiveContracts: 5,
    name: "Free Starter",
    priceMonthly: 0,
    features: [
      "Up to 5 Active Contracts",
      "Financial Analytics & Spend Normalization",
      "Manual Contract Entry",
      "Basic Email Alerts",
    ],
  },
  PRO: {
    maxActiveContracts: Infinity,
    name: "Professional Plan",
    priceMonthly: 49,
    features: [
      "Unlimited Active Contracts & Vendors",
      "Multimodal AI Contract Extraction (Gemini)",
      "Daily 00:00 UTC Scheduled Alerts with Deduplication",
      "1-Click CSV & JSON Ledger Exports",
      "Multi-Channel Slack & Email Integration",
    ],
  },
  ENTERPRISE: {
    maxActiveContracts: Infinity,
    name: "Enterprise Global",
    priceMonthly: 199,
    features: [
      "Unlimited Contracts across Multi-Entity Orgs",
      "Dedicated Procurement Concierge",
      "Custom Webhook & ERP Integrations",
      "Custom SLA & Audit Log Retention",
      "Single Sign-On (SAML/Okta)",
    ],
  },
} as const;

/**
 * Initialize Stripe client instance if API key is provided
 */
export function getStripeClient(): Stripe | null {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return null;
  }
  return new Stripe(secretKey, {
    apiVersion: "2024-06-20" as any,
    typescript: true,
  });
}

/**
 * Create a Stripe Checkout session for upgrading to PRO
 */
export async function createStripeCheckoutSession(params: {
  orgId: string;
  userEmail: string;
  returnUrl?: string;
}): Promise<{ checkoutUrl: string; sessionId?: string; isSimulated?: boolean }> {
  const stripe = getStripeClient();
  const baseUrl = params.returnUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  // 1. If live Stripe credentials are configured in environment
  if (stripe) {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Vendor & Contract Renewal Tracker PRO",
              description: "Unlimited contracts, AI document parsing, automated alerts, and CSV exports",
            },
            unit_amount: 4900, // $49.00 USD
            recurring: { interval: "month" },
          },
          quantity: 1,
        },
      ],
      mode: "subscription",
      customer_email: params.userEmail,
      client_reference_id: params.orgId,
      metadata: {
        orgId: params.orgId,
        userEmail: params.userEmail,
      },
      success_url: `${baseUrl}?billing_status=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}?billing_status=cancelled`,
    });

    return {
      checkoutUrl: session.url || baseUrl,
      sessionId: session.id,
      isSimulated: false,
    };
  }

  // 2. Development & Test Simulation Mode (Zero-Config)
  return {
    checkoutUrl: `${baseUrl}?billing_status=simulated_success&org_id=${params.orgId}`,
    sessionId: `sim_cs_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    isSimulated: true,
  };
}

/**
 * Handle Stripe webhook events and update Organization billing plans
 */
export async function handleStripeWebhookEvent(event: any): Promise<{
  success: boolean;
  action: string;
  orgId?: string;
  newPlan?: BillingPlan;
  message?: string;
}> {
  const eventType = event.type;
  const dataObject = event.data?.object;

  switch (eventType) {
    case "checkout.session.completed": {
      const orgId = dataObject.client_reference_id || dataObject.metadata?.orgId;
      if (!orgId) {
        return { success: false, action: "checkout.session.completed", message: "Missing orgId in session" };
      }

      await prisma.organization.update({
        where: { id: orgId },
        data: { billingPlan: "PRO" },
      });

      return {
        success: true,
        action: "checkout.session.completed",
        orgId,
        newPlan: "PRO",
        message: `Organization ${orgId} upgraded to PRO tier`,
      };
    }

    case "customer.subscription.deleted": {
      const orgId = dataObject.metadata?.orgId;
      if (orgId) {
        await prisma.organization.update({
          where: { id: orgId },
          data: { billingPlan: "FREE" },
        });
        return {
          success: true,
          action: "customer.subscription.deleted",
          orgId,
          newPlan: "FREE",
          message: `Organization ${orgId} downgraded to FREE tier after cancellation`,
        };
      }
      return { success: true, action: "customer.subscription.deleted", message: "Subscription deleted without orgId metadata" };
    }

    default:
      return { success: true, action: eventType, message: `Unhandled event type: ${eventType}` };
  }
}
