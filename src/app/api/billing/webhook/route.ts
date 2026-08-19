import { NextRequest, NextResponse } from "next/server";
import { getStripeClient, handleStripeWebhookEvent } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/**
 * POST /api/billing/webhook
 * Stripe webhook handler for subscription lifecycle events
 */
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const sig = req.headers.get("stripe-signature");
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event: any;

    const stripe = getStripeClient();

    // 1. If live Stripe webhook signature verification is active
    if (stripe && webhookSecret && sig) {
      try {
        event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
      } catch (err: any) {
        console.error("Webhook signature verification failed:", err.message);
        return new NextResponse(`Webhook Signature Error: ${err.message}`, { status: 400 });
      }
    } else {
      // 2. Parse payload directly in development / test mode
      try {
        event = JSON.parse(rawBody);
      } catch (e) {
        return new NextResponse("Invalid JSON payload", { status: 400 });
      }
    }

    const result = await handleStripeWebhookEvent(event);

    return NextResponse.json({
      received: true,
      result,
    });
  } catch (error: any) {
    console.error("Stripe Webhook processing error:", error);
    return new NextResponse(`Webhook Error: ${error.message}`, { status: 500 });
  }
}
