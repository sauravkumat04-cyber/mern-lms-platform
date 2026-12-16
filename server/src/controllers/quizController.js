import * as quizService from "../services/quizService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const upsertModuleQuiz = asyncHandler(async (req, res) => {
  const quiz = await quizService.upsertModuleQuiz(
    req.params.courseId,
    req.params.moduleId,
    req.user,
    req.body
  );
  res.status(200).json({ success: true, data: { quiz } });
});

export const getModuleQuiz = asyncHandler(async (req, res) => {
  const quiz = await quizService.getModuleQuiz(
    req.params.courseId,
    req.params.moduleId,
    req.user
  );
  res.status(200).json({ success: true, data: { quiz } });
});

export const submitQuizAttempt = asyncHandler(async (req, res) => {
  const result = await quizService.submitQuizAttempt(
    req.params.courseId,
    req.params.moduleId,
    req.user,
    req.body
  );
  res.status(201).json({ success: true, data: result });
});

export const getAttemptHistory = asyncHandler(async (req, res) => {
  const attempts = await quizService.getQuizAttemptHistory(
    req.params.courseId,
    req.params.moduleId,
    req.user
  );
  res.status(200).json({ success: true, data: { attempts } });
});
