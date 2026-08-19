import { NextRequest } from "next/server";
import { runSeed } from "../../../../prisma/seed";
import { apiSuccess, apiError } from "@/lib/tenant";

export async function POST(req: NextRequest) {
  try {
    await runSeed();
    return apiSuccess({
      message: "Database successfully seeded with Acme Technologies Inc., demo users, and 5 realistic vendors & contracts.",
      demoCredentials: {
        admin: { email: "admin@acme.com", password: "Password123!", role: "ADMIN" },
        finance: { email: "finance@acme.com", password: "Password123!", role: "MEMBER" },
      },
    });
  } catch (error: any) {
    console.error("Seed API error:", error);
    return apiError("Failed to run seed script", 500, error.message);
  }
}

export async function GET() {
  return apiSuccess({
    message: "POST to this endpoint to seed sample data into the database.",
    sampleVendorsCount: 5,
  });
}
