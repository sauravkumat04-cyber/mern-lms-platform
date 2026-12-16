import { Router } from "express";
import * as adminController from "../controllers/adminController.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  listAdminCoursesQuerySchema,
  listUsersQuerySchema,
  moderateCourseSchema,
  updateUserGovernanceSchema
} from "../validators/adminValidators.js";

const router = Router();

router.use(authenticate, authorize("admin"));

router.get("/overview", adminController.getOverview);
router.get("/users", validate(listUsersQuerySchema), adminController.listUsers);
router.patch(
  "/users/:userId",
  validate(updateUserGovernanceSchema),
  adminController.updateUserGovernance
);
router.get(
  "/courses",
  validate(listAdminCoursesQuerySchema),
  adminController.listCourses
);
router.patch(
  "/courses/:courseId",
  validate(moderateCourseSchema),
  adminController.moderateCourse
);

export default router;
