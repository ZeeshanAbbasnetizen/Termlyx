import { NextResponse } from "next/server";
import { extractAuthToken, verifySessionToken, SessionPayload } from "./auth";

export type Role = "ADMIN" | "MEMBER" | "VIEWER";

/**
 * Standard API Response Structures
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  details?: any;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    [key: string]: any;
  };
}

export function apiSuccess<T>(data: T, meta?: ApiResponse["meta"], status = 200) {
  return NextResponse.json<ApiResponse<T>>(
    {
      success: true,
      data,
      ...(meta ? { meta } : {}),
    },
    { status }
  );
}

export function apiError(error: string, status = 500, details?: any) {
  return NextResponse.json<ApiResponse>(
    {
      success: false,
      error,
      ...(details ? { details } : {}),
    },
    { status }
  );
}

export function apiUnauthorized(message = "Unauthorized: Authentication required") {
  return apiError(message, 401);
}

export function apiForbidden(message = "Forbidden: Insufficient permissions for this action") {
  return apiError(message, 403);
}

export function apiNotFound(message = "Resource not found or does not belong to your organization") {
  return apiError(message, 404);
}

export function apiBadRequest(message = "Invalid request payload", details?: any) {
  return apiError(message, 400, details);
}

/**
 * Authenticate request and enforce organization tenant isolation
 */
export async function requireOrgAuth(
  req: Request,
  allowedRoles: Role[] = ["ADMIN", "MEMBER", "VIEWER"]
): Promise<{ session: SessionPayload } | { errorResponse: NextResponse }> {
  // Check header-injected tenant context (from middleware if passed)
  const headerUserId = req.headers.get("x-user-id");
  const headerOrgId = req.headers.get("x-org-id");
  const headerRole = req.headers.get("x-user-role") as Role | null;
  const headerEmail = req.headers.get("x-user-email");

  let session: SessionPayload | null = null;

  if (headerUserId && headerOrgId && headerRole && headerEmail) {
    session = {
      userId: headerUserId,
      orgId: headerOrgId,
      email: headerEmail,
      role: headerRole,
    };
  } else {
    // Extract token directly from request
    const token = extractAuthToken(req);
    if (!token) {
      return { errorResponse: apiUnauthorized("Missing or invalid authentication token") };
    }

    session = await verifySessionToken(token);
    if (!session || !session.orgId) {
      return { errorResponse: apiUnauthorized("Invalid or expired session token") };
    }
  }

  // RBAC Permission Check
  if (!allowedRoles.includes(session.role)) {
    return {
      errorResponse: apiForbidden(
        `Role '${session.role}' does not have permission for this resource. Required: ${allowedRoles.join(", ")}`
      ),
    };
  }

  return { session };
}

/**
 * Helper to ensure a tenant where-clause is always attached to Prisma queries
 */
export function scopeToTenant(orgId: string, additionalWhere: Record<string, any> = {}) {
  return {
    ...additionalWhere,
    orgId,
  };
}
