import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";

export interface SessionPayload {
  userId: string;
  orgId: string;
  email: string;
  role: "ADMIN" | "MEMBER" | "VIEWER";
  name?: string | null;
}

const JWT_SECRET = process.env.JWT_SECRET || "vendor_renewer_super_secret_jwt_key_2026_change_in_prod";
const secretKey = new TextEncoder().encode(JWT_SECRET);

/**
 * Hash a plain text password with bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

/**
 * Compare plain text password against hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate a signed JWT session token (valid for 7 days)
 */
export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey);
}

/**
 * Verify and decode a JWT session token
 */
export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey);
    return {
      userId: payload.userId as string,
      orgId: payload.orgId as string,
      email: payload.email as string,
      role: payload.role as "ADMIN" | "MEMBER" | "VIEWER",
      name: (payload.name as string) || null,
    };
  } catch (error) {
    return null;
  }
}

/**
 * Extract auth token from Request headers or cookies
 */
export function extractAuthToken(req: Request): string | null {
  // 1. Check Authorization Bearer header
  const authHeader = req.headers.get("Authorization") || req.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.substring(7).trim();
  }

  // 2. Check cookie header
  const cookieHeader = req.headers.get("cookie");
  if (cookieHeader) {
    const cookies = Object.fromEntries(
      cookieHeader.split(";").map((c) => {
        const [k, ...v] = c.trim().split("=");
        return [k, decodeURIComponent(v.join("="))];
      })
    );
    if (cookies.auth_token) return cookies.auth_token;
    if (cookies.session) return cookies.session;
  }

  return null;
}
