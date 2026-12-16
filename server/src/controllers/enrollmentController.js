import * as enrollmentService from "../services/enrollmentService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const enrollInCourse = asyncHandler(async (req, res) => {
  const result = await enrollmentService.enrollInCourse(
    req.params.courseId,
    req.user._id
  );
  res.status(result.alreadyEnrolled ? 200 : 201).json({
    success: true,
    data: result
  });
});

export const getMyEnrollments = asyncHandler(async (req, res) => {
  const data = await enrollmentService.getStudentEnrollments(req.user._id);
  res.status(200).json({ success: true, data });
});

export const getCoursePlayer = asyncHandler(async (req, res) => {
  const data = await enrollmentService.getCoursePlayerData(
    req.params.courseId,
    req.user
  );
  res.status(200).json({ success: true, data });
});

export const toggleLessonCompletion = asyncHandler(async (req, res) => {
  const enrollment = await enrollmentService.toggleLessonCompletion(
    req.params.courseId,
    req.params.lessonId,
    req.user
  );
  res.status(200).json({ success: true, data: { enrollment } });
});
