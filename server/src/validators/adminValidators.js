import { z } from "zod";

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

export const listUsersQuerySchema = {
  query: z.object({
    role: z.enum(["", "student", "instructor", "admin"]).optional().default(""),
    search: z.string().trim().max(100).optional().default(""),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20)
  })
};

export const updateUserGovernanceSchema = {
  params: z.object({ userId: objectIdString }),
  body: z
    .object({
      role: z.enum(["student", "instructor", "admin"]).optional(),
      instructorApproved: z.boolean().optional(),
      isActive: z.boolean().optional()
    })
    .strict()
};

export const listAdminCoursesQuerySchema = {
  query: z.object({
    status: z
      .enum(["", "draft", "pending_review", "published", "archived"])
      .optional()
      .default(""),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20)
  })
};

export const moderateCourseSchema = {
  params: z.object({ courseId: objectIdString }),
  body: z
    .object({
      status: z.enum(["draft", "pending_review", "published", "archived"]).optional(),
      isArchived: z.boolean().optional()
    })
    .strict()
};
