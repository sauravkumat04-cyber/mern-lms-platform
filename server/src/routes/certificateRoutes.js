import { Router } from "express";
import * as certificateController from "../controllers/certificateController.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  certificateIdParamSchema,
  enrollmentCourseParamSchema
} from "../validators/learningValidators.js";

const router = Router();

// Public verification & PDF download by unique verification ID
router.get(
  "/verify/:certificateId",
  validate(certificateIdParamSchema),
  certificateController.verifyCertificate
);

router.get(
  "/:certificateId/download",
  validate(certificateIdParamSchema),
  certificateController.downloadCertificatePdf
);

// Authenticated student certificate endpoints
router.get("/my", authenticate, certificateController.getMyCertificates);
router.post(
  "/courses/:courseId",
  authenticate,
  validate(enrollmentCourseParamSchema),
  certificateController.claimCertificate
);

export default router;
