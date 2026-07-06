import { z } from "zod";

export const eventFormSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(200)
    .regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers, and hyphens only"),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  category: z.string().trim().max(100).optional().or(z.literal("")),
  department: z.string().trim().max(100).optional().or(z.literal("")),
  venue: z.string().trim().max(200).optional().or(z.literal("")),
  academic_year: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2,4}$/, "Format: 2025-26")
    .optional()
    .or(z.literal("")),
  event_date: z.string().optional().or(z.literal("")),
  drive_folder_id: z.string().trim().max(200).optional().or(z.literal("")),
  status: z.enum(["draft", "published", "archived"]),
});

export type EventFormValues = z.infer<typeof eventFormSchema>;
