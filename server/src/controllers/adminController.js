import * as adminService from "../services/adminService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getOverview = asyncHandler(async (_req, res) => {
  const overview = await adminService.getPlatformOverview();
  res.status(200).json({ success: true, data: overview });
});

export const listUsers = asyncHandler(async (req, res) => {
  const result = await adminService.listUsers(req.query);
  res.status(200).json({ success: true, data: result });
});

export const updateUserGovernance = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserGovernance(
    req.params.userId,
    req.body,
    req.user._id
  );
  res.status(200).json({ success: true, data: { user } });
});

export const listCourses = asyncHandler(async (req, res) => {
  const result = await adminService.listCoursesForModeration(req.query);
  res.status(200).json({ success: true, data: result });
});

export const moderateCourse = asyncHandler(async (req, res) => {
  const course = await adminService.moderateCourse(req.params.courseId, req.body);
  res.status(200).json({ success: true, data: { course } });
});
