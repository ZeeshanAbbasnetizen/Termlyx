import { z } from "zod";

export const alertChannelEnum = z.enum(["EMAIL", "SLACK", "IN_APP", "WEBHOOK"]);

export const updateNotificationSettingSchema = z.object({
  alertChannels: z.array(alertChannelEnum).min(1, "At least one alert channel is required"),
  leadTimesInDays: z
    .array(z.number().int().min(1, "Lead time must be at least 1 day").max(365, "Lead time cannot exceed 365 days"))
    .min(1, "At least one lead time threshold is required")
    .transform((val) => Array.from(new Set(val)).sort((a, b) => b - a)), // remove duplicates and sort descending
});

export type UpdateNotificationSettingInput = z.infer<typeof updateNotificationSettingSchema>;
