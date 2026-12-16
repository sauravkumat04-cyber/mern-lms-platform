import * as courseService from "../services/courseService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listPublicCourses = asyncHandler(async (req, res) => {
  const result = await courseService.listPublishedCourses(req.query);
  res.status(200).json({ success: true, data: result });
});

export const getCourseDetail = asyncHandler(async (req, res) => {
  const course = await courseService.getCoursePublicDetail(
    req.params.courseId,
    req.user || null
  );
  res.status(200).json({ success: true, data: { course } });
});

export const listMyInstructorCourses = asyncHandler(async (req, res) => {
  const courses = await courseService.listInstructorCourses(req.user._id);
  res.status(200).json({ success: true, data: { courses } });
});

export const createCourse = asyncHandler(async (req, res) => {
  const course = await courseService.createCourse(req.user, req.body);
  res.status(201).json({ success: true, data: { course } });
});

export const updateCourse = asyncHandler(async (req, res) => {
  const course = await courseService.updateCourse(
    req.params.courseId,
    req.user,
    req.body
  );
  res.status(200).json({ success: true, data: { course } });
});

export const deleteOrArchiveCourse = asyncHandler(async (req, res) => {
  const result = await courseService.deleteOrArchiveCourse(
    req.params.courseId,
    req.user
  );
  res.status(200).json({ success: true, data: result });
});

export const addModule = asyncHandler(async (req, res) => {
  const course = await courseService.addModule(
    req.params.courseId,
    req.user,
    req.body
  );
  res.status(201).json({ success: true, data: { course } });
});

export const updateModule = asyncHandler(async (req, res) => {
  const course = await courseService.updateModule(
    req.params.courseId,
    req.params.moduleId,
    req.user,
    req.body
  );
  res.status(200).json({ success: true, data: { course } });
});

export const deleteModule = asyncHandler(async (req, res) => {
  const course = await courseService.deleteModule(
    req.params.courseId,
    req.params.moduleId,
    req.user
  );
  res.status(200).json({ success: true, data: { course } });
});

export const addLesson = asyncHandler(async (req, res) => {
  const course = await courseService.addLesson(
    req.params.courseId,
    req.params.moduleId,
    req.user,
    req.body
  );
  res.status(201).json({ success: true, data: { course } });
});

export const updateLesson = asyncHandler(async (req, res) => {
  const course = await courseService.updateLesson(
    req.params.courseId,
    req.params.moduleId,
    req.params.lessonId,
    req.user,
    req.body
  );
  res.status(200).json({ success: true, data: { course } });
});

export const deleteLesson = asyncHandler(async (req, res) => {
  const course = await courseService.deleteLesson(
    req.params.courseId,
    req.params.moduleId,
    req.params.lessonId,
    req.user
  );
  res.status(200).json({ success: true, data: { course } });
});

export const uploadPdf = asyncHandler(async (req, res) => {
  const uploaded = await courseService.uploadCourseMaterialFile(req.file, "pdf");
  res.status(201).json({ success: true, data: uploaded });
});

export const uploadThumbnail = asyncHandler(async (req, res) => {
  const uploaded = await courseService.uploadCourseMaterialFile(
    req.file,
    "thumbnail"
  );
  res.status(201).json({ success: true, data: uploaded });
});

export const getCourseAnalytics = asyncHandler(async (req, res) => {
  const analytics = await courseService.getCourseAnalytics(
    req.params.courseId,
    req.user
  );
  res.status(200).json({ success: true, data: analytics });
});
