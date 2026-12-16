import { Router } from "express";
import * as commentController from "../controllers/commentController.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  commentIdParamSchema,
  createCommentSchema,
  lessonCommentsParamSchema
} from "../validators/learningValidators.js";

const router = Router();

router.use(authenticate);

router.get(
  "/courses/:courseId/lessons/:lessonId",
  validate(lessonCommentsParamSchema),
  commentController.listLessonComments
);

router.post(
  "/courses/:courseId/lessons/:lessonId",
  validate(createCommentSchema),
  commentController.createLessonComment
);

router.patch(
  "/:commentId/resolve",
  validate(commentIdParamSchema),
  commentController.toggleCommentResolved
);

router.delete(
  "/:commentId",
  validate(commentIdParamSchema),
  commentController.deleteComment
);

export default router;
