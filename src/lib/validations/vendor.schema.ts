import { z } from "zod";

export const vendorCategoryEnum = z.enum(["SAAS", "INSURANCE", "LEASE", "DOMAIN", "OTHER"]);

export const createVendorSchema = z.object({
  name: z.string().min(1, "Vendor name is required").max(120),
  category: vendorCategoryEnum.default("SAAS"),
  website: z.string().url("Must be a valid URL").optional().nullable().or(z.literal("")),
  supportContact: z.string().max(255).optional().nullable().or(z.literal("")),
});

export const updateVendorSchema = createVendorSchema.partial();

export const vendorQuerySchema = z.object({
  search: z.string().optional(),
  category: vendorCategoryEnum.optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["name", "createdAt", "contractsCount"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateVendorInput = z.infer<typeof createVendorSchema>;
export type UpdateVendorInput = z.infer<typeof updateVendorSchema>;
export type VendorQueryInput = z.infer<typeof vendorQuerySchema>;
