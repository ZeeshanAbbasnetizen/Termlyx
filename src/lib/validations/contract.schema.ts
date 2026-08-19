import { z } from "zod";

export const billingCycleEnum = z.enum(["MONTHLY", "ANNUAL", "MULTI_YEAR"]);
export const contractStatusEnum = z.enum(["ACTIVE", "REVIEWING", "CANCELLED"]);

export const createContractSchema = z
  .object({
    vendorId: z.string().uuid("Invalid vendor ID"),
    cost: z.coerce.number().positive("Cost must be greater than zero"),
    currency: z.string().min(3).max(3).toUpperCase().default("USD"),
    billingCycle: billingCycleEnum.default("ANNUAL"),
    startDate: z.string().datetime({ message: "Invalid start date format (ISO 8601 expected)" }).or(z.string().date()),
    renewalDate: z.string().datetime({ message: "Invalid renewal date format (ISO 8601 expected)" }).or(z.string().date()),
    cancellationNoticeDays: z.coerce.number().int().min(0, "Cancellation notice days cannot be negative").default(30),
    autoRenews: z.boolean().default(true),
    ownerUserId: z.string().uuid().optional().nullable().or(z.literal("")),
    status: contractStatusEnum.default("ACTIVE"),
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate);
      const renewal = new Date(data.renewalDate);
      return renewal >= start;
    },
    {
      message: "Renewal date must be equal to or after the start date",
      path: ["renewalDate"],
    }
  );

export const updateContractSchema = z
  .object({
    vendorId: z.string().uuid().optional(),
    cost: z.coerce.number().positive().optional(),
    currency: z.string().min(3).max(3).toUpperCase().optional(),
    billingCycle: billingCycleEnum.optional(),
    startDate: z.string().datetime().or(z.string().date()).optional(),
    renewalDate: z.string().datetime().or(z.string().date()).optional(),
    cancellationNoticeDays: z.coerce.number().int().min(0).optional(),
    autoRenews: z.boolean().optional(),
    ownerUserId: z.string().uuid().optional().nullable().or(z.literal("")),
    status: contractStatusEnum.optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.renewalDate) {
        return new Date(data.renewalDate) >= new Date(data.startDate);
      }
      return true;
    },
    {
      message: "Renewal date must be equal to or after the start date",
      path: ["renewalDate"],
    }
  );

export const contractQuerySchema = z.object({
  vendorId: z.string().optional(),
  status: contractStatusEnum.optional(),
  billingCycle: billingCycleEnum.optional(),
  upcomingDays: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["renewalDate", "cost", "createdAt", "startDate"]).default("renewalDate"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type CreateContractInput = z.infer<typeof createContractSchema>;
export type UpdateContractInput = z.infer<typeof updateContractSchema>;
export type ContractQueryInput = z.infer<typeof contractQuerySchema>;
