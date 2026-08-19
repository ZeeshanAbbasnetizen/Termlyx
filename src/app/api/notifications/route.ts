import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireOrgAuth, apiSuccess, apiBadRequest, apiError } from "@/lib/tenant";
import { updateNotificationSettingSchema } from "@/lib/validations/notification.schema";

export const dynamic = "force-dynamic";

/**
 * GET /api/notifications
 * Retrieve notification settings for the organization
 */
export async function GET(req: NextRequest) {
  try {
    const authResult = await requireOrgAuth(req);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    let settings = await prisma.notificationSetting.findUnique({
      where: { orgId: session.orgId },
    });

    if (!settings) {
      settings = await prisma.notificationSetting.create({
        data: {
          orgId: session.orgId,
          alertChannels: JSON.stringify(["EMAIL"]),
          leadTimesInDays: JSON.stringify([90, 60, 30, 7]),
        },
      });
    }

    return apiSuccess({
      ...settings,
      alertChannels: typeof settings.alertChannels === "string" ? JSON.parse(settings.alertChannels) : settings.alertChannels,
      leadTimesInDays: typeof settings.leadTimesInDays === "string" ? JSON.parse(settings.leadTimesInDays) : settings.leadTimesInDays,
    });
  } catch (error: any) {
    console.error("GET /api/notifications error:", error);
    return apiError("Failed to fetch notification settings", 500, error.message);
  }
}

/**
 * PUT /api/notifications
 * Update notification settings for the organization (Admin only)
 */
export async function PUT(req: NextRequest) {
  try {
    const authResult = await requireOrgAuth(req, ["ADMIN"]);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const body = await req.json();
    const parsed = updateNotificationSettingSchema.safeParse(body);

    if (!parsed.success) {
      return apiBadRequest("Validation failed", parsed.error.format());
    }

    const { alertChannels, leadTimesInDays } = parsed.data;

    const updated = await prisma.notificationSetting.upsert({
      where: { orgId: session.orgId },
      update: {
        alertChannels: JSON.stringify(alertChannels),
        leadTimesInDays: JSON.stringify(leadTimesInDays),
      },
      create: {
        orgId: session.orgId,
        alertChannels: JSON.stringify(alertChannels),
        leadTimesInDays: JSON.stringify(leadTimesInDays),
      },
    });

    return apiSuccess({
      ...updated,
      alertChannels: typeof updated.alertChannels === "string" ? JSON.parse(updated.alertChannels) : updated.alertChannels,
      leadTimesInDays: typeof updated.leadTimesInDays === "string" ? JSON.parse(updated.leadTimesInDays) : updated.leadTimesInDays,
    });
  } catch (error: any) {
    console.error("PUT /api/notifications error:", error);
    return apiError("Failed to update notification settings", 500, error.message);
  }
}
