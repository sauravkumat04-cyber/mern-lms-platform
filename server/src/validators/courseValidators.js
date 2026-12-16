import { z } from "zod";

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

export const courseIdParamSchema = {
  params: z.object({ courseId: objectIdString })
};

export const moduleParamSchema = {
  params: z.object({ courseId: objectIdString, moduleId: objectIdString })
};

export const lessonParamSchema = {
  params: z.object({
    courseId: objectIdString,
    moduleId: objectIdString,
    lessonId: objectIdString
  })
};

export const listCoursesQuerySchema = {
  query: z.object({
    search: z.string().trim().max(120).optional().default(""),
    category: z.string().trim().max(60).optional().default(""),
    difficulty: z.enum(["", "beginner", "intermediate", "advanced"]).optional().default(""),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12)
  })
};

export const createCourseSchema = {
  body: z
    .object({
      title: z.string().trim().min(3).max(160),
      description: z.string().trim().min(10).max(3000),
      category: z.string().trim().min(2).max(60),
      difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
      thumbnailUrl: z.string().url().optional().or(z.literal("")),
      status: z.enum(["draft", "pending_review", "published"]).optional()
    })
    .strict()
};

export const updateCourseSchema = {
  params: z.object({ courseId: objectIdString }),
  body: z
    .object({
      title: z.string().trim().min(3).max(160).optional(),
      description: z.string().trim().min(10).max(3000).optional(),
      category: z.string().trim().min(2).max(60).optional(),
      difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
      thumbnailUrl: z.string().url().optional().or(z.literal("")),
      status: z.enum(["draft", "pending_review", "published", "archived"]).optional()
    })
    .strict()
};

export const createModuleSchema = {
  params: z.object({ courseId: objectIdString }),
  body: z
    .object({
      title: z.string().trim().min(2).max(160),
      description: z.string().trim().max(500).optional().default(""),
      order: z.coerce.number().int().min(1).optional()
    })
    .strict()
};

export const updateModuleSchema = {
  params: z.object({ courseId: objectIdString, moduleId: objectIdString }),
  body: z
    .object({
      title: z.string().trim().min(2).max(160).optional(),
      description: z.string().trim().max(500).optional(),
      order: z.coerce.number().int().min(1).optional()
    })
    .strict()
};

export const createLessonSchema = {
  params: z.object({ courseId: objectIdString, moduleId: objectIdString }),
  body: z
    .object({
      title: z.string().trim().min(2).max(160),
      type: z.enum(["video", "pdf", "article", "link"]),
      contentUrl: z.string().trim().max(1000).optional().default(""),
      cloudinaryPublicId: z.string().trim().max(300).optional().default(""),
      markdownNotes: z.string().max(15000).optional().default(""),
      durationMinutes: z.coerce.number().min(0).max(600).default(10),
      order: z.coerce.number().int().min(1).optional()
    })
    .strict()
};

export const updateLessonSchema = {
  params: z.object({
    courseId: objectIdString,
    moduleId: objectIdString,
    lessonId: objectIdString
  }),
  body: z
    .object({
      title: z.string().trim().min(2).max(160).optional(),
      type: z.enum(["video", "pdf", "article", "link"]).optional(),
      contentUrl: z.string().trim().max(1000).optional(),
      cloudinaryPublicId: z.string().trim().max(300).optional(),
      markdownNotes: z.string().max(15000).optional(),
      durationMinutes: z.coerce.number().min(0).max(600).optional(),
      order: z.coerce.number().int().min(1).optional()
    })
    .strict()
};
