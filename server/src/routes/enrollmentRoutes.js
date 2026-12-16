import { Router } from "express";
import * as enrollmentController from "../controllers/enrollmentController.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  enrollmentCourseParamSchema,
  toggleLessonParamSchema
} from "../validators/learningValidators.js";

const router = Router();

router.use(authenticate);

router.get("/my", enrollmentController.getMyEnrollments);
router.post(
  "/courses/:courseId",
  validate(enrollmentCourseParamSchema),
  enrollmentController.enrollInCourse
);
router.get(
  "/courses/:courseId/player",
  validate(enrollmentCourseParamSchema),
  enrollmentController.getCoursePlayer
);
router.post(
  "/courses/:courseId/lessons/:lessonId/toggle",
  validate(toggleLessonParamSchema),
  enrollmentController.toggleLessonCompletion
);

export default router;
