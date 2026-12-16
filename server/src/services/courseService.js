import crypto from "node:crypto";
import { Course } from "../models/Course.js";
import { EnrollmentProgress } from "../models/EnrollmentProgress.js";
import { QuizAttempt } from "../models/QuizAttempt.js";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";
import { AppError } from "../utils/AppError.js";
import { sanitizeMarkdownText, sanitizePlainText } from "../utils/sanitize.js";

function makeSlug(title) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "course"}-${suffix}`;
}

export function extractCourseLessonIds(course) {
  const ids = [];
  for (const mod of course.modules || []) {
    for (const lesson of mod.lessons || []) {
      ids.push(String(lesson._id));
    }
  }
  return ids;
}

export function computeProgressPercent(completedIds, allLessonIds) {
  if (!allLessonIds.length) return 0;
  const validSet = new Set(allLessonIds);
  const completedCount = completedIds.filter((id) => validSet.has(String(id))).length;
  return Math.round((completedCount / allLessonIds.length) * 100);
}

export async function recalculateCourseEnrollments(course) {
  const allLessonIds = extractCourseLessonIds(course);
  const validSet = new Set(allLessonIds);
  const enrollments = await EnrollmentProgress.find({ courseId: course._id });

  for (const enrollment of enrollments) {
    const filtered = enrollment.completedLessonIds.filter((id) =>
      validSet.has(String(id))
    );
    const nextPercent = computeProgressPercent(filtered, allLessonIds);
    enrollment.completedLessonIds = filtered;
    enrollment.progressPercent = nextPercent;
    if (nextPercent < 100) {
      enrollment.completedAt = null;
    } else if (!enrollment.completedAt) {
      enrollment.completedAt = new Date();
    }
    await enrollment.save();
  }
}

export function assertCourseOwnerOrAdmin(course, user) {
  const isOwner = String(course.instructorId) === String(user._id);
  const isAdmin = user.role === "admin";
  if (!isOwner && !isAdmin) {
    throw new AppError(
      "You do not have permission to modify this course",
      403,
      "COURSE_FORBIDDEN"
    );
  }
}

export async function listPublishedCourses({
  search = "",
  category = "",
  difficulty = "",
  page = 1,
  limit = 12
}) {
  const filter = { status: "published", isArchived: false };
  if (category) {
    filter.category = new RegExp(`^${category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
  }
  if (difficulty) {
    filter.difficulty = difficulty;
  }
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: new RegExp(escaped, "i") },
      { description: new RegExp(escaped, "i") },
      { category: new RegExp(escaped, "i") }
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Course.find(filter)
      .select(
        "title slug description category difficulty thumbnailUrl instructorId enrollmentCount modules.title modules._id modules.order modules.lessons._id modules.lessons.title modules.lessons.type modules.lessons.durationMinutes createdAt"
      )
      .populate("instructorId", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Course.countDocuments(filter)
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit))
    }
  };
}

export async function getCoursePublicDetail(courseId, currentUser = null) {
  const course = await Course.findById(courseId)
    .populate("instructorId", "name email")
    .lean();

  if (!course) {
    throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  }

  const isPrivileged =
    currentUser &&
    (currentUser.role === "admin" ||
      String(course.instructorId?._id || course.instructorId) === String(currentUser._id));

  if ((course.status !== "published" || course.isArchived) && !isPrivileged) {
    throw new AppError("Course is not available", 404, "COURSE_NOT_FOUND");
  }

  // Strip direct contentUrl/notes on public preview unless privileged
  const sanitizedModules = (course.modules || []).map((mod) => ({
    _id: mod._id,
    title: mod.title,
    description: mod.description,
    order: mod.order,
    lessons: (mod.lessons || []).map((lesson) => ({
      _id: lesson._id,
      title: lesson.title,
      order: lesson.order,
      type: lesson.type,
      durationMinutes: lesson.durationMinutes,
      ...(isPrivileged
        ? {
            contentUrl: lesson.contentUrl,
            markdownNotes: lesson.markdownNotes
          }
        : {})
    }))
  }));

  return {
    ...course,
    modules: sanitizedModules
  };
}

export async function listInstructorCourses(instructorId) {
  return Course.find({ instructorId })
    .sort({ updatedAt: -1 })
    .lean();
}

export async function createCourse(user, data) {
  const requestedStatus = data.status || "draft";
  let resolvedStatus = requestedStatus;
  if (requestedStatus === "published" && !user.instructorApproved && user.role !== "admin") {
    resolvedStatus = "pending_review";
  }

  const course = await Course.create({
    title: sanitizePlainText(data.title),
    slug: makeSlug(data.title),
    description: sanitizePlainText(data.description),
    category: sanitizePlainText(data.category),
    difficulty: data.difficulty || "beginner",
    thumbnailUrl: data.thumbnailUrl || "",
    instructorId: user._id,
    status: resolvedStatus
  });

  return course;
}

export async function updateCourse(courseId, user, data) {
  const course = await Course.findById(courseId);
  if (!course) {
    throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  }
  assertCourseOwnerOrAdmin(course, user);

  if (data.title !== undefined) course.title = sanitizePlainText(data.title);
  if (data.description !== undefined) course.description = sanitizePlainText(data.description);
  if (data.category !== undefined) course.category = sanitizePlainText(data.category);
  if (data.difficulty !== undefined) course.difficulty = data.difficulty;
  if (data.thumbnailUrl !== undefined) course.thumbnailUrl = data.thumbnailUrl;

  if (data.status !== undefined) {
    if (
      data.status === "published" &&
      user.role !== "admin" &&
      !user.instructorApproved
    ) {
      throw new AppError(
        "Instructor account requires Admin approval before publishing courses directly. Submit as pending_review.",
        403,
        "APPROVAL_REQUIRED"
      );
    }
    course.status = data.status;
    course.isArchived = data.status === "archived";
  }

  await course.save();
  return course;
}

export async function deleteOrArchiveCourse(courseId, user) {
  const course = await Course.findById(courseId);
  if (!course) {
    throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  }
  assertCourseOwnerOrAdmin(course, user);

  const activeEnrollments = await EnrollmentProgress.countDocuments({ courseId: course._id });
  if (activeEnrollments > 0 || course.enrollmentCount > 0) {
    course.status = "archived";
    course.isArchived = true;
    await course.save();
    return {
      action: "archived",
      course
    };
  }

  await Course.deleteOne({ _id: course._id });
  return {
    action: "deleted",
    courseId: course._id
  };
}

export async function addModule(courseId, user, data) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  assertCourseOwnerOrAdmin(course, user);

  const nextOrder = data.order || course.modules.length + 1;
  course.modules.push({
    title: sanitizePlainText(data.title),
    description: sanitizePlainText(data.description || ""),
    order: nextOrder,
    lessons: []
  });

  await course.save();
  return course;
}

export async function updateModule(courseId, moduleId, user, data) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  assertCourseOwnerOrAdmin(course, user);

  const mod = course.modules.id(moduleId);
  if (!mod) throw new AppError("Module not found", 404, "MODULE_NOT_FOUND");

  if (data.title !== undefined) mod.title = sanitizePlainText(data.title);
  if (data.description !== undefined) mod.description = sanitizePlainText(data.description);
  if (data.order !== undefined) mod.order = data.order;

  await course.save();
  return course;
}

export async function deleteModule(courseId, moduleId, user) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  assertCourseOwnerOrAdmin(course, user);

  const mod = course.modules.id(moduleId);
  if (!mod) throw new AppError("Module not found", 404, "MODULE_NOT_FOUND");

  mod.deleteOne();
  await course.save();
  await recalculateCourseEnrollments(course);
  return course;
}

export async function addLesson(courseId, moduleId, user, data) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  assertCourseOwnerOrAdmin(course, user);

  const mod = course.modules.id(moduleId);
  if (!mod) throw new AppError("Module not found", 404, "MODULE_NOT_FOUND");

  const nextOrder = data.order || mod.lessons.length + 1;
  mod.lessons.push({
    title: sanitizePlainText(data.title),
    type: data.type,
    contentUrl: data.contentUrl || "",
    cloudinaryPublicId: data.cloudinaryPublicId || "",
    markdownNotes: sanitizeMarkdownText(data.markdownNotes || ""),
    durationMinutes: data.durationMinutes ?? 10,
    order: nextOrder
  });

  await course.save();
  await recalculateCourseEnrollments(course);
  return course;
}

export async function updateLesson(courseId, moduleId, lessonId, user, data) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  assertCourseOwnerOrAdmin(course, user);

  const mod = course.modules.id(moduleId);
  if (!mod) throw new AppError("Module not found", 404, "MODULE_NOT_FOUND");

  const lesson = mod.lessons.id(lessonId);
  if (!lesson) throw new AppError("Lesson not found", 404, "LESSON_NOT_FOUND");

  if (data.title !== undefined) lesson.title = sanitizePlainText(data.title);
  if (data.type !== undefined) lesson.type = data.type;
  if (data.contentUrl !== undefined) lesson.contentUrl = data.contentUrl;
  if (data.cloudinaryPublicId !== undefined)
    lesson.cloudinaryPublicId = data.cloudinaryPublicId;
  if (data.markdownNotes !== undefined)
    lesson.markdownNotes = sanitizeMarkdownText(data.markdownNotes);
  if (data.durationMinutes !== undefined) lesson.durationMinutes = data.durationMinutes;
  if (data.order !== undefined) lesson.order = data.order;

  await course.save();
  return course;
}

export async function deleteLesson(courseId, moduleId, lessonId, user) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  assertCourseOwnerOrAdmin(course, user);

  const mod = course.modules.id(moduleId);
  if (!mod) throw new AppError("Module not found", 404, "MODULE_NOT_FOUND");

  const lesson = mod.lessons.id(lessonId);
  if (!lesson) throw new AppError("Lesson not found", 404, "LESSON_NOT_FOUND");

  lesson.deleteOne();
  await course.save();
  await recalculateCourseEnrollments(course);
  return course;
}

export async function uploadCourseMaterialFile(file, kind = "pdf") {
  const folder = kind === "thumbnail" ? "mern-lms/thumbnails" : "mern-lms/materials";
  const resourceType = kind === "thumbnail" ? "image" : "raw";
  return uploadBufferToCloudinary(file.buffer, {
    folder,
    resourceType,
    filename: file.originalname
  });
}

export async function getCourseAnalytics(courseId, user) {
  const course = await Course.findById(courseId).lean();
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  assertCourseOwnerOrAdmin(course, user);

  const [enrollments, quizAttempts] = await Promise.all([
    EnrollmentProgress.find({ courseId })
      .populate("studentId", "name email")
      .sort({ progressPercent: -1 })
      .lean(),
    QuizAttempt.find({ courseId }).lean()
  ]);

  const attemptsByStudent = new Map();
  for (const att of quizAttempts) {
    const key = String(att.studentId);
    const list = attemptsByStudent.get(key) || [];
    list.push(att);
    attemptsByStudent.set(key, list);
  }

  const studentRows = enrollments.map((enr) => {
    const sid = String(enr.studentId?._id || enr.studentId);
    const studentAttempts = attemptsByStudent.get(sid) || [];
    const avgQuizScore = studentAttempts.length
      ? Math.round(
          studentAttempts.reduce((sum, a) => sum + a.scorePercent, 0) /
            studentAttempts.length
        )
      : null;

    return {
      studentId: sid,
      name: enr.studentId?.name || "Student",
      email: enr.studentId?.email || "",
      progressPercent: enr.progressPercent,
      completedLessons: enr.completedLessonIds?.length || 0,
      enrolledAt: enr.enrolledAt,
      completedAt: enr.completedAt,
      avgQuizScore
    };
  });

  const totalStudents = studentRows.length;
  const avgCompletion = totalStudents
    ? Math.round(
        studentRows.reduce((sum, r) => sum + r.progressPercent, 0) / totalStudents
      )
    : 0;
  const completedCount = studentRows.filter((r) => r.progressPercent === 100).length;

  return {
    courseId: course._id,
    courseTitle: course.title,
    totalStudents,
    completedCount,
    avgCompletion,
    students: studentRows
  };
}
