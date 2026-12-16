import { Course } from "../models/Course.js";
import { EnrollmentProgress } from "../models/EnrollmentProgress.js";
import { Quiz } from "../models/Quiz.js";
import { QuizAttempt } from "../models/QuizAttempt.js";
import { Certificate } from "../models/Certificate.js";
import { AppError } from "../utils/AppError.js";
import {
  computeProgressPercent,
  extractCourseLessonIds
} from "./courseService.js";

export async function assertEnrolledOrPrivileged(courseId, user) {
  const course = await Course.findById(courseId).populate("instructorId", "name email");
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");

  const isInstructorOwner =
    String(course.instructorId?._id || course.instructorId) === String(user._id);
  const isAdmin = user.role === "admin";

  if (isInstructorOwner || isAdmin) {
    const enrollment = await EnrollmentProgress.findOne({
      studentId: user._id,
      courseId
    });
    return { course, enrollment, isPrivileged: true };
  }

  const enrollment = await EnrollmentProgress.findOne({
    studentId: user._id,
    courseId
  });
  if (!enrollment) {
    throw new AppError(
      "You must be enrolled in this course to access its learning content",
      403,
      "NOT_ENROLLED"
    );
  }

  return { course, enrollment, isPrivileged: false };
}

export async function enrollInCourse(courseId, studentId) {
  const course = await Course.findById(courseId);
  if (!course || course.status !== "published" || course.isArchived) {
    throw new AppError("Course is not available for enrollment", 404, "COURSE_UNAVAILABLE");
  }

  const existing = await EnrollmentProgress.findOne({ studentId, courseId });
  if (existing) {
    return { enrollment: existing, alreadyEnrolled: true };
  }

  try {
    const enrollment = await EnrollmentProgress.create({
      studentId,
      courseId,
      completedLessonIds: [],
      progressPercent: 0
    });
    await Course.updateOne({ _id: courseId }, { $inc: { enrollmentCount: 1 } });
    return { enrollment, alreadyEnrolled: false };
  } catch (err) {
    if (err.code === 11000) {
      const concurrent = await EnrollmentProgress.findOne({ studentId, courseId });
      return { enrollment: concurrent, alreadyEnrolled: true };
    }
    throw err;
  }
}

export async function getStudentEnrollments(studentId) {
  const [enrollments, certificates, attempts] = await Promise.all([
    EnrollmentProgress.find({ studentId })
      .populate({
        path: "courseId",
        select: "title slug category difficulty thumbnailUrl instructorId status isArchived modules._id modules.lessons._id",
        populate: { path: "instructorId", select: "name" }
      })
      .sort({ updatedAt: -1 })
      .lean(),
    Certificate.find({ studentId }).lean(),
    QuizAttempt.find({ studentId }).sort({ submittedAt: -1 }).lean()
  ]);

  const certMap = new Map(certificates.map((c) => [String(c.courseId), c]));

  return {
    enrollments: enrollments
      .filter((e) => e.courseId)
      .map((e) => ({
        ...e,
        certificate: certMap.get(String(e.courseId._id)) || null
      })),
    recentQuizAttempts: attempts.slice(0, 10)
  };
}

export async function getCoursePlayerData(courseId, user) {
  const { course, enrollment } = await assertEnrolledOrPrivileged(courseId, user);

  const [quizzes, attempts, certificate] = await Promise.all([
    Quiz.find({ courseId }).select("moduleId title passingScore questions._id").lean(),
    QuizAttempt.find({ studentId: user._id, courseId }).sort({ submittedAt: -1 }).lean(),
    Certificate.findOne({ studentId: user._id, courseId }).lean()
  ]);

  const quizByModule = new Map(quizzes.map((q) => [String(q.moduleId), q]));
  const passedModules = new Set(
    attempts.filter((a) => a.passed).map((a) => String(a.moduleId))
  );

  const modules = (course.modules || []).map((mod) => {
    const q = quizByModule.get(String(mod._id));
    return {
      ...mod.toObject(),
      quizMeta: q
        ? {
            quizId: q._id,
            title: q.title,
            passingScore: q.passingScore,
            questionCount: q.questions?.length || 0,
            passed: passedModules.has(String(mod._id))
          }
        : null
    };
  });

  const allQuizzesPassed = quizzes.every((q) => passedModules.has(String(q.moduleId)));
  const lessonsCompleted = (enrollment?.progressPercent || 0) === 100;

  return {
    course: {
      _id: course._id,
      title: course.title,
      description: course.description,
      category: course.category,
      difficulty: course.difficulty,
      thumbnailUrl: course.thumbnailUrl,
      instructor: course.instructorId,
      isArchived: course.isArchived,
      modules
    },
    enrollment,
    certificate,
    certificateEligible: Boolean(enrollment && lessonsCompleted && allQuizzesPassed)
  };
}

export async function toggleLessonCompletion(courseId, lessonId, user) {
  const { course, enrollment } = await assertEnrolledOrPrivileged(courseId, user);
  if (!enrollment) {
    throw new AppError("Enroll in the course to track lesson progress", 400, "NOT_ENROLLED");
  }

  const allLessonIds = extractCourseLessonIds(course);
  if (!allLessonIds.includes(String(lessonId))) {
    throw new AppError("Lesson not found in this course", 404, "LESSON_NOT_FOUND");
  }

  const alreadyDone = enrollment.completedLessonIds.some(
    (id) => String(id) === String(lessonId)
  );

  if (alreadyDone) {
    enrollment.completedLessonIds = enrollment.completedLessonIds.filter(
      (id) => String(id) !== String(lessonId)
    );
  } else {
    enrollment.completedLessonIds.push(lessonId);
  }

  enrollment.lastAccessedLessonId = lessonId;
  enrollment.progressPercent = computeProgressPercent(
    enrollment.completedLessonIds,
    allLessonIds
  );
  enrollment.completedAt = enrollment.progressPercent === 100 ? new Date() : null;
  await enrollment.save();

  return enrollment;
}
