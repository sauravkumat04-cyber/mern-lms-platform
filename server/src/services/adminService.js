import { Course } from "../models/Course.js";
import { EnrollmentProgress } from "../models/EnrollmentProgress.js";
import { Certificate } from "../models/Certificate.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

export async function getPlatformOverview() {
  const [totalUsers, pendingInstructors, totalCourses, pendingCourses, totalEnrollments, totalCertificates] =
    await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "instructor", instructorApproved: false }),
      Course.countDocuments(),
      Course.countDocuments({ status: "pending_review" }),
      EnrollmentProgress.countDocuments(),
      Certificate.countDocuments()
    ]);

  return {
    totalUsers,
    pendingInstructors,
    totalCourses,
    pendingCourses,
    totalEnrollments,
    totalCertificates
  };
}

export async function listUsers({ role = "", search = "", page = 1, limit = 20 }) {
  const filter = {};
  if (role) filter.role = role;
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: new RegExp(escaped, "i") },
      { email: new RegExp(escaped, "i") }
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    User.find(filter)
      .select("name email role instructorApproved isActive createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter)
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

export async function updateUserGovernance(targetUserId, updates, actingAdminId) {
  const user = await User.findById(targetUserId);
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  if (String(user._id) === String(actingAdminId) && updates.isActive === false) {
    throw new AppError("Admin cannot deactivate their own account", 400, "SELF_DEACTIVATE");
  }

  if (updates.role !== undefined) user.role = updates.role;
  if (updates.instructorApproved !== undefined)
    user.instructorApproved = updates.instructorApproved;
  if (updates.isActive !== undefined) user.isActive = updates.isActive;

  await user.save();
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    instructorApproved: user.instructorApproved,
    isActive: user.isActive
  };
}

export async function listCoursesForModeration({ status = "", page = 1, limit = 20 }) {
  const filter = {};
  if (status) filter.status = status;

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Course.find(filter)
      .select("title category difficulty status isArchived enrollmentCount instructorId createdAt")
      .populate("instructorId", "name email instructorApproved")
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

export async function moderateCourse(courseId, updates) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");

  if (updates.status !== undefined) {
    course.status = updates.status;
    course.isArchived = updates.status === "archived";
  }
  if (updates.isArchived !== undefined) {
    course.isArchived = updates.isArchived;
    if (updates.isArchived) course.status = "archived";
  }

  await course.save();
  return course;
}
