import { Router } from "express";
import * as courseController from "../controllers/courseController.js";
import { authenticate, authorize, optionalAuth } from "../middlewares/auth.js";
import { uploadLimiter } from "../middlewares/rateLimiters.js";
import {
  imageUpload,
  pdfUpload,
  verifyImageBuffer,
  verifyPdfBuffer
} from "../middlewares/upload.js";
import { validate } from "../middlewares/validate.js";
import {
  courseIdParamSchema,
  createCourseSchema,
  createLessonSchema,
  createModuleSchema,
  lessonParamSchema,
  listCoursesQuerySchema,
  moduleParamSchema,
  updateCourseSchema,
  updateLessonSchema,
  updateModuleSchema
} from "../validators/courseValidators.js";

const router = Router();

// Public catalog & preview
router.get("/", validate(listCoursesQuerySchema), courseController.listPublicCourses);

// Instructor owned courses
router.get(
  "/instructor/my",
  authenticate,
  authorize("instructor", "admin"),
  courseController.listMyInstructorCourses
);

// Cloudinary upload endpoints (with Multer size + MIME + magic-byte validation)
router.post(
  "/uploads/pdf",
  authenticate,
  authorize("instructor", "admin"),
  uploadLimiter,
  pdfUpload.single("file"),
  verifyPdfBuffer,
  courseController.uploadPdf
);

router.post(
  "/uploads/thumbnail",
  authenticate,
  authorize("instructor", "admin"),
  uploadLimiter,
  imageUpload.single("file"),
  verifyImageBuffer,
  courseController.uploadThumbnail
);

router.get(
  "/:courseId",
  optionalAuth,
  validate(courseIdParamSchema),
  courseController.getCourseDetail
);

// Instructor / Admin course CRUD
router.post(
  "/",
  authenticate,
  authorize("instructor", "admin"),
  validate(createCourseSchema),
  courseController.createCourse
);

router.patch(
  "/:courseId",
  authenticate,
  authorize("instructor", "admin"),
  validate(updateCourseSchema),
  courseController.updateCourse
);

router.delete(
  "/:courseId",
  authenticate,
  authorize("instructor", "admin"),
  validate(courseIdParamSchema),
  courseController.deleteOrArchiveCourse
);

router.get(
  "/:courseId/analytics",
  authenticate,
  authorize("instructor", "admin"),
  validate(courseIdParamSchema),
  courseController.getCourseAnalytics
);

// Module CRUD
router.post(
  "/:courseId/modules",
  authenticate,
  authorize("instructor", "admin"),
  validate(createModuleSchema),
  courseController.addModule
);

router.patch(
  "/:courseId/modules/:moduleId",
  authenticate,
  authorize("instructor", "admin"),
  validate(updateModuleSchema),
  courseController.updateModule
);

router.delete(
  "/:courseId/modules/:moduleId",
  authenticate,
  authorize("instructor", "admin"),
  validate(moduleParamSchema),
  courseController.deleteModule
);

// Lesson CRUD
router.post(
  "/:courseId/modules/:moduleId/lessons",
  authenticate,
  authorize("instructor", "admin"),
  validate(createLessonSchema),
  courseController.addLesson
);

router.patch(
  "/:courseId/modules/:moduleId/lessons/:lessonId",
  authenticate,
  authorize("instructor", "admin"),
  validate(updateLessonSchema),
  courseController.updateLesson
);

router.delete(
  "/:courseId/modules/:moduleId/lessons/:lessonId",
  authenticate,
  authorize("instructor", "admin"),
  validate(lessonParamSchema),
  courseController.deleteLesson
);

export default router;
