import { Course } from "../models/Course.js";
import { Quiz } from "../models/Quiz.js";
import { QuizAttempt } from "../models/QuizAttempt.js";
import { AppError } from "../utils/AppError.js";
import { sanitizePlainText } from "../utils/sanitize.js";
import { assertCourseOwnerOrAdmin } from "./courseService.js";
import { assertEnrolledOrPrivileged } from "./enrollmentService.js";

export async function upsertModuleQuiz(courseId, moduleId, user, data) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  assertCourseOwnerOrAdmin(course, user);

  const mod = course.modules.id(moduleId);
  if (!mod) throw new AppError("Module not found", 404, "MODULE_NOT_FOUND");

  const sanitizedQuestions = data.questions.map((q, idx) => {
    if (q.correctOptionIndex >= q.options.length) {
      throw new AppError(
        `Question ${idx + 1} has correctOptionIndex out of range`,
        400,
        "INVALID_QUIZ_OPTION"
      );
    }
    return {
      prompt: sanitizePlainText(q.prompt),
      options: q.options.map((opt) => sanitizePlainText(opt)),
      correctOptionIndex: q.correctOptionIndex,
      explanation: sanitizePlainText(q.explanation || "")
    };
  });

  const quiz = await Quiz.findOneAndUpdate(
    { courseId, moduleId },
    {
      $set: {
        title: sanitizePlainText(data.title),
        passingScore: data.passingScore ?? 70,
        questions: sanitizedQuestions
      }
    },
    { upsert: true, new: true, runValidators: true }
  );

  return quiz;
}

export async function getModuleQuiz(courseId, moduleId, user) {
  const { isPrivileged } = await assertEnrolledOrPrivileged(courseId, user);
  const quiz = await Quiz.findOne({ courseId, moduleId }).lean();
  if (!quiz) throw new AppError("Quiz not found for this module", 404, "QUIZ_NOT_FOUND");

  if (isPrivileged) {
    return quiz;
  }

  // Anti-cheat: strip correctOptionIndex and explanation before sending to student
  return {
    _id: quiz._id,
    courseId: quiz.courseId,
    moduleId: quiz.moduleId,
    title: quiz.title,
    passingScore: quiz.passingScore,
    questions: quiz.questions.map((q) => ({
      _id: q._id,
      prompt: q.prompt,
      options: q.options
    }))
  };
}

export async function submitQuizAttempt(courseId, moduleId, user, { answers }) {
  const { enrollment } = await assertEnrolledOrPrivileged(courseId, user);
  if (!enrollment) {
    throw new AppError("Enroll in course before attempting quiz", 403, "NOT_ENROLLED");
  }

  const quiz = await Quiz.findOne({ courseId, moduleId });
  if (!quiz) throw new AppError("Quiz not found for this module", 404, "QUIZ_NOT_FOUND");

  const answerMap = new Map(
    answers.map((a) => [String(a.questionId), a.selectedIndex])
  );

  let correctCount = 0;
  const gradedAnswers = quiz.questions.map((q) => {
    const selectedIndex = answerMap.has(String(q._id))
      ? answerMap.get(String(q._id))
      : -1;
    const isCorrect = selectedIndex === q.correctOptionIndex;
    if (isCorrect) correctCount += 1;
    return {
      questionId: q._id,
      selectedIndex,
      isCorrect
    };
  });

  const totalQuestions = quiz.questions.length;
  const scorePercent = totalQuestions
    ? Math.round((correctCount / totalQuestions) * 100)
    : 0;
  const passed = scorePercent >= quiz.passingScore;

  const attempt = await QuizAttempt.create({
    studentId: user._id,
    courseId,
    moduleId,
    quizId: quiz._id,
    answers: gradedAnswers,
    scorePercent,
    passed
  });

  return {
    attempt,
    passingScore: quiz.passingScore,
    correctCount,
    totalQuestions
  };
}

export async function getQuizAttemptHistory(courseId, moduleId, user) {
  await assertEnrolledOrPrivileged(courseId, user);
  return QuizAttempt.find({ studentId: user._id, courseId, moduleId })
    .sort({ submittedAt: -1 })
    .limit(20)
    .lean();
}
