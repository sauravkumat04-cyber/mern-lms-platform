import * as commentService from "../services/commentService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listLessonComments = asyncHandler(async (req, res) => {
  const comments = await commentService.listLessonComments(
    req.params.courseId,
    req.params.lessonId,
    req.user
  );
  res.status(200).json({ success: true, data: { comments } });
});

export const createLessonComment = asyncHandler(async (req, res) => {
  const comment = await commentService.createLessonComment(
    req.params.courseId,
    req.params.lessonId,
    req.user,
    req.body
  );
  res.status(201).json({ success: true, data: { comment } });
});

export const toggleCommentResolved = asyncHandler(async (req, res) => {
  const comment = await commentService.toggleCommentResolved(
    req.params.commentId,
    req.user
  );
  res.status(200).json({ success: true, data: { comment } });
});

export const deleteComment = asyncHandler(async (req, res) => {
  const result = await commentService.deleteComment(req.params.commentId, req.user);
  res.status(200).json({ success: true, data: result });
});
