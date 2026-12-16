import { z } from "zod";

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

export const enrollmentCourseParamSchema = {
  params: z.object({ courseId: objectIdString })
};

export const toggleLessonParamSchema = {
  params: z.object({ courseId: objectIdString, lessonId: objectIdString })
};

export const upsertQuizSchema = {
  params: z.object({ courseId: objectIdString, moduleId: objectIdString }),
  body: z
    .object({
      title: z.string().trim().min(2).max(160),
      passingScore: z.coerce.number().int().min(1).max(100).default(70),
      questions: z
        .array(
          z.object({
            prompt: z.string().trim().min(3).max(1000),
            options: z.array(z.string().trim().min(1).max(400)).min(2).max(6),
            correctOptionIndex: z.coerce.number().int().min(0).max(5),
            explanation: z.string().trim().max(1000).optional().default("")
          })
        )
        .min(1)
        .max(50)
    })
    .strict()
};

export const submitQuizAttemptSchema = {
  params: z.object({ courseId: objectIdString, moduleId: objectIdString }),
  body: z
    .object({
      answers: z
        .array(
          z.object({
            questionId: objectIdString,
            selectedIndex: z.coerce.number().int().min(0).max(5)
          })
        )
        .min(1)
    })
    .strict()
};

export const quizParamSchema = {
  params: z.object({ courseId: objectIdString, moduleId: objectIdString })
};

export const lessonCommentsParamSchema = {
  params: z.object({ courseId: objectIdString, lessonId: objectIdString })
};

export const createCommentSchema = {
  params: z.object({ courseId: objectIdString, lessonId: objectIdString }),
  body: z
    .object({
      body: z.string().trim().min(1).max(2000),
      parentCommentId: objectIdString.nullable().optional().default(null)
    })
    .strict()
};

export const commentIdParamSchema = {
  params: z.object({ commentId: objectIdString })
};

export const certificateIdParamSchema = {
  params: z.object({
    certificateId: z.string().trim().min(5).max(64)
  })
};
