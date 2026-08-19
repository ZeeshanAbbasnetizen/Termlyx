import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = process.env.JWT_SECRET || "vendor_renewer_super_secret_jwt_key_2026_change_in_prod";
const secretKey = new TextEncoder().encode(JWT_SECRET);

// Public paths that do not require authentication
const PUBLIC_PATHS = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/seed",
  "/api/health",
  "/login",
  "/register",
  "/favicon.ico",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Allow public paths without auth
  if (PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith("/_next") || pathname.startsWith("/static"))) {
    return NextResponse.next();
  }

  // 2. Extract token from Authorization header or cookies
  let token: string | null = null;
  const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.substring(7).trim();
  } else {
    token = request.cookies.get("auth_token")?.value || request.cookies.get("session")?.value || null;
  }

  // If targeting protected API endpoints
  if (pathname.startsWith("/api/")) {
    if (!token) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized: Missing authentication token. Please provide Authorization: Bearer <token> or session cookie.",
        },
        { status: 401 }
      );
    }

    try {
      const { payload } = await jwtVerify(token, secretKey);

      if (!payload.orgId || !payload.userId) {
        return NextResponse.json(
          {
            success: false,
            error: "Unauthorized: Token missing organization context.",
          },
          { status: 401 }
        );
      }

      // Clone request headers and inject tenant context for downstream handlers
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set("x-user-id", payload.userId as string);
      requestHeaders.set("x-org-id", payload.orgId as string);
      requestHeaders.set("x-user-role", (payload.role as string) || "VIEWER");
      requestHeaders.set("x-user-email", (payload.email as string) || "");

      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });
    } catch (err) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized: Token has expired or signature is invalid.",
        },
        { status: 401 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for static files and images
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
