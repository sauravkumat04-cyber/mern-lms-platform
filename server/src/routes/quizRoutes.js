import { Router } from "express";
import * as quizController from "../controllers/quizController.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  quizParamSchema,
  submitQuizAttemptSchema,
  upsertQuizSchema
} from "../validators/learningValidators.js";

const router = Router();

router.use(authenticate);

router.put(
  "/courses/:courseId/modules/:moduleId",
  authorize("instructor", "admin"),
  validate(upsertQuizSchema),
  quizController.upsertModuleQuiz
);

router.get(
  "/courses/:courseId/modules/:moduleId",
  validate(quizParamSchema),
  quizController.getModuleQuiz
);

router.post(
  "/courses/:courseId/modules/:moduleId/attempts",
  validate(submitQuizAttemptSchema),
  quizController.submitQuizAttempt
);

router.get(
  "/courses/:courseId/modules/:moduleId/attempts",
  validate(quizParamSchema),
  quizController.getAttemptHistory
);

export default router;
