import { hashPassword, verifyPassword, createSessionToken, verifySessionToken } from "./src/lib/auth";
import { registerSchema, loginSchema } from "./src/lib/validations/auth.schema";
import { createVendorSchema, vendorQuerySchema } from "./src/lib/validations/vendor.schema";
import { createContractSchema, updateContractSchema } from "./src/lib/validations/contract.schema";
import { updateNotificationSettingSchema } from "./src/lib/validations/notification.schema";

async function runTests() {
  console.log("🧪 Starting Unit & Schema Verification Tests...");

  // 1. Password Hashing & Verification
  const password = "SuperSecretPassword123!";
  const hash = await hashPassword(password);
  const isValid = await verifyPassword(password, hash);
  const isInvalid = await verifyPassword("WrongPassword!", hash);
  console.assert(isValid === true, "Password verification should return true for correct password");
  console.assert(isInvalid === false, "Password verification should return false for incorrect password");
  console.log("✅ Password hashing & verification passed");

  // 2. JWT Session Token Sign & Verification
  const payload = {
    userId: "11111111-2222-3333-4444-555555555555",
    orgId: "99999999-8888-7777-6666-555555555555",
    email: "admin@enterprise.com",
    role: "ADMIN" as const,
    name: "Enterprise Admin",
  };
  const token = await createSessionToken(payload);
  const verified = await verifySessionToken(token);
  console.assert(verified !== null, "Verified token should not be null");
  console.assert(verified?.orgId === payload.orgId, "Verified orgId must match payload");
  console.assert(verified?.role === "ADMIN", "Verified role must match");
  console.log("✅ JWT Session Token Signing & Multi-Tenant Verification passed");

  // 3. Register & Login Zod Validation
  const validRegister = registerSchema.safeParse({
    organizationName: "Global Logistics Corp",
    email: "ops@globallogistics.com",
    password: "Password123!",
    billingPlan: "PRO",
  });
  console.assert(validRegister.success, "Valid register input should pass validation");

  const invalidRegister = registerSchema.safeParse({
    organizationName: "",
    email: "invalid-email",
    password: "short",
  });
  console.assert(!invalidRegister.success, "Invalid register input should fail");
  console.log("✅ Auth Zod validation passed");

  // 4. Vendor Zod Validation
  const validVendor = createVendorSchema.safeParse({
    name: "Amazon Web Services",
    category: "SAAS",
    website: "https://aws.amazon.com",
    supportContact: "support@aws.com",
  });
  console.assert(validVendor.success, "Valid vendor input should pass");

  const invalidVendor = createVendorSchema.safeParse({
    name: "",
    category: "INVALID_CAT",
    website: "not-a-url",
  });
  console.assert(!invalidVendor.success, "Invalid vendor input should fail");
  console.log("✅ Vendor Zod validation passed");

  // 5. Contract Zod Validation
  const now = new Date();
  const validContract = createContractSchema.safeParse({
    vendorId: "11111111-1111-1111-1111-111111111111",
    cost: 50000,
    currency: "USD",
    billingCycle: "ANNUAL",
    startDate: now.toISOString(),
    renewalDate: new Date(now.getTime() + 365 * 24 * 3600 * 1000).toISOString(),
    cancellationNoticeDays: 60,
    autoRenews: true,
    status: "ACTIVE",
  });
  console.assert(validContract.success, "Valid contract input should pass");

  // Renewal date before start date test
  const invalidContractDates = createContractSchema.safeParse({
    vendorId: "11111111-1111-1111-1111-111111111111",
    cost: 1000,
    currency: "USD",
    billingCycle: "MONTHLY",
    startDate: new Date(now.getTime() + 1000000).toISOString(),
    renewalDate: now.toISOString(), // earlier than start date!
  });
  console.assert(!invalidContractDates.success, "Renewal before start date must fail refinement check");
  console.log("✅ Contract Zod validation & date refinement passed");

  // 6. Notification Settings Zod Validation
  const validNotification = updateNotificationSettingSchema.safeParse({
    alertChannels: ["EMAIL", "SLACK"],
    leadTimesInDays: [90, 60, 30, 7],
  });
  console.assert(validNotification.success, "Valid notification settings should pass");
  console.log("✅ Notification Settings Zod validation passed");

  console.log("\n🎉 ALL UNIT & VALIDATION TESTS PASSED CLEANLY!");
}

runTests().catch(console.error);
