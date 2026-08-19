import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword, createSessionToken } from "@/lib/auth";
import { loginSchema } from "@/lib/validations/auth.schema";
import { apiSuccess, apiBadRequest, apiUnauthorized, apiError } from "@/lib/tenant";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return apiBadRequest("Validation failed", parsed.error.format());
    }

    const { email, password } = parsed.data;

    // Find user by email along with their organization
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        org: true,
      },
    });

    if (!user) {
      return apiUnauthorized("Invalid email or password");
    }

    // Verify password
    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return apiUnauthorized("Invalid email or password");
    }

    // Generate JWT token
    const token = await createSessionToken({
      userId: user.id,
      orgId: user.orgId,
      email: user.email,
      role: user.role as "ADMIN" | "MEMBER" | "VIEWER",
      name: user.name,
    });

    const response = apiSuccess({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      organization: {
        id: user.org.id,
        name: user.org.name,
        billingPlan: user.org.billingPlan,
      },
    });

    // Set HTTP-only auth cookie
    response.cookies.set("auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("Login error:", error);
    return apiError("An unexpected error occurred during login", 500, error.message);
  }
}
