import { z } from "zod";

export const registerSchema = z.object({
  organizationName: z.string().min(2, "Organization name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email address").toLowerCase().trim(),
  password: z.string().min(8, "Password must be at least 8 characters long"),
  name: z.string().min(2).max(100).optional(),
  billingPlan: z.enum(["FREE", "STARTER", "PRO", "ENTERPRISE"]).default("FREE"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address").toLowerCase().trim(),
  password: z.string().min(1, "Password is required"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
