import { Comment } from "../models/Comment.js";
import { Course } from "../models/Course.js";
import { AppError } from "../utils/AppError.js";
import { sanitizePlainText } from "../utils/sanitize.js";
import { assertEnrolledOrPrivileged } from "./enrollmentService.js";

function assertLessonExists(course, lessonId) {
  for (const mod of course.modules || []) {
    if (mod.lessons.id(lessonId)) return true;
  }
  return false;
}

export async function listLessonComments(courseId, lessonId, user) {
  const { course } = await assertEnrolledOrPrivileged(courseId, user);
  if (!assertLessonExists(course, lessonId)) {
    throw new AppError("Lesson not found", 404, "LESSON_NOT_FOUND");
  }

  return Comment.find({ courseId, lessonId })
    .populate("authorId", "name role")
    .sort({ createdAt: -1 })
    .lean();
}

export async function createLessonComment(courseId, lessonId, user, data) {
  const { course } = await assertEnrolledOrPrivileged(courseId, user);
  if (!assertLessonExists(course, lessonId)) {
    throw new AppError("Lesson not found", 404, "LESSON_NOT_FOUND");
  }

  const sanitizedBody = sanitizePlainText(data.body);
  if (!sanitizedBody) {
    throw new AppError("Comment text cannot be empty after sanitization", 400, "EMPTY_COMMENT");
  }

  const comment = await Comment.create({
    courseId,
    lessonId,
    authorId: user._id,
    parentCommentId: data.parentCommentId || null,
    body: sanitizedBody
  });

  return comment.populate("authorId", "name role");
}

export async function toggleCommentResolved(commentId, user) {
  const comment = await Comment.findById(commentId);
  if (!comment) throw new AppError("Comment not found", 404, "COMMENT_NOT_FOUND");

  const course = await Course.findById(comment.courseId);
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");

  const isOwnerInstructor = String(course.instructorId) === String(user._id);
  const isAdmin = user.role === "admin";
  if (!isOwnerInstructor && !isAdmin) {
    throw new AppError(
      "Only the course instructor or admin can resolve Q&A threads",
      403,
      "FORBIDDEN"
    );
  }

  comment.isResolved = !comment.isResolved;
  await comment.save();
  return comment;
}

export async function deleteComment(commentId, user) {
  const comment = await Comment.findById(commentId);
  if (!comment) throw new AppError("Comment not found", 404, "COMMENT_NOT_FOUND");

  const course = await Course.findById(comment.courseId);
  const isAuthor = String(comment.authorId) === String(user._id);
  const isCourseOwner =
    course && String(course.instructorId) === String(user._id);
  const isAdmin = user.role === "admin";

  if (!isAuthor && !isCourseOwner && !isAdmin) {
    throw new AppError("Not authorized to delete this comment", 403, "FORBIDDEN");
  }

  await Comment.deleteMany({
    $or: [{ _id: comment._id }, { parentCommentId: comment._id }]
  });
  return { deletedId: comment._id };
}
