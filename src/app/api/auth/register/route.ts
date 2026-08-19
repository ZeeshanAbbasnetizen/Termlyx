import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, createSessionToken } from "@/lib/auth";
import { registerSchema } from "@/lib/validations/auth.schema";
import { apiSuccess, apiBadRequest, apiError } from "@/lib/tenant";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return apiBadRequest("Validation failed", parsed.error.format());
    }

    const { organizationName, email, password, name, billingPlan } = parsed.data;

    // Check if user email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return apiBadRequest("A user with this email address already exists.");
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create Organization, Admin User, and default NotificationSetting in a single transaction
    const result = await prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: {
          name: organizationName,
          billingPlan,
        },
      });

      const user = await tx.user.create({
        data: {
          orgId: organization.id,
          email,
          name: name || organizationName + " Admin",
          passwordHash,
          role: "ADMIN",
        },
      });

      const notificationSetting = await tx.notificationSetting.create({
        data: {
          orgId: organization.id,
          alertChannels: JSON.stringify(["EMAIL"]),
          leadTimesInDays: JSON.stringify([90, 60, 30, 7]),
        },
      });

      return { organization, user, notificationSetting };
    });

    // Generate JWT token
    const token = await createSessionToken({
      userId: result.user.id,
      orgId: result.organization.id,
      email: result.user.email,
      role: result.user.role as "ADMIN" | "MEMBER" | "VIEWER",
      name: result.user.name,
    });

    const response = apiSuccess(
      {
        token,
        user: {
          id: result.user.id,
          email: result.user.email,
          name: result.user.name,
          role: result.user.role,
        },
        organization: {
          id: result.organization.id,
          name: result.organization.name,
          billingPlan: result.organization.billingPlan,
        },
      },
      undefined,
      201
    );

    // Set HTTP-only auth cookie
    response.cookies.set("auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("Registration error:", error);
    return apiError("An unexpected error occurred during registration", 500, error.message);
  }
}
