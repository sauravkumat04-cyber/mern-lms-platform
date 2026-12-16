import bcrypt from "bcryptjs";
import { connectDB, disconnectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { Comment } from "../models/Comment.js";
import { Course } from "../models/Course.js";
import { EnrollmentProgress } from "../models/EnrollmentProgress.js";
import { Quiz } from "../models/Quiz.js";
import { User } from "../models/User.js";

async function seed() {
  await connectDB(env.MONGO_URI);

  const passwordHash = await bcrypt.hash("Password@123", 10);

  const admin = await User.findOneAndUpdate(
    { email: "admin@lms.dev" },
    {
      $setOnInsert: {
        name: "Platform Admin",
        email: "admin@lms.dev",
        passwordHash,
        role: "admin",
        instructorApproved: true,
        isActive: true
      }
    },
    { upsert: true, new: true }
  );

  const instructor = await User.findOneAndUpdate(
    { email: "instructor@lms.dev" },
    {
      $setOnInsert: {
        name: "Prof. Aarav Sharma",
        email: "instructor@lms.dev",
        passwordHash,
        role: "instructor",
        instructorApproved: true,
        isActive: true
      }
    },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { email: "pending.instructor@lms.dev" },
    {
      $setOnInsert: {
        name: "Neha Verma (Pending)",
        email: "pending.instructor@lms.dev",
        passwordHash,
        role: "instructor",
        instructorApproved: false,
        isActive: true
      }
    },
    { upsert: true, new: true }
  );

  const student = await User.findOneAndUpdate(
    { email: "student@lms.dev" },
    {
      $setOnInsert: {
        name: "Riya Patel",
        email: "student@lms.dev",
        passwordHash,
        role: "student",
        instructorApproved: true,
        isActive: true
      }
    },
    { upsert: true, new: true }
  );

  let course = await Course.findOne({ slug: "mern-fullstack-mastery-seed" });
  if (!course) {
    course = await Course.create({
      title: "Full-Stack MERN Architecture & Security",
      slug: "mern-fullstack-mastery-seed",
      description:
        "Master centralized course design, MongoDB modeling, Express JWT rotation, and responsive React dashboards in one structured curriculum.",
      category: "Web Development",
      difficulty: "intermediate",
      instructorId: instructor._id,
      status: "published",
      enrollmentCount: 1,
      modules: [
        {
          title: "Module 1: Backend Security & MongoDB Modeling",
          description: "Hybrid Mongoose schemas, Zod validation, and JWT rotation.",
          order: 1,
          lessons: [
            {
              title: "Designing Hybrid Mongoose Schemas & Indexes",
              order: 1,
              type: "article",
              markdownNotes:
                "## Hybrid Modeling\nEmbed module outlines inside Course for fast reads, while normalizing EnrollmentProgress, QuizAttempt, and Certificate collections.",
              durationMinutes: 15
            },
            {
              title: "JWT Access + Refresh Token Rotation Explained",
              order: 2,
              type: "link",
              contentUrl: "https://jwt.io/introduction",
              markdownNotes:
                "Store SHA-256 hashed refresh tokens in MongoDB with a TTL index and revoke the full family upon reuse detection.",
              durationMinutes: 20
            }
          ]
        },
        {
          title: "Module 2: React Course Player & Analytics",
          description: "Protected routes, Axios refresh interceptors, and Recharts.",
          order: 2,
          lessons: [
            {
              title: "Building ProtectedRoute & Axios Token Refresh",
              order: 1,
              type: "article",
              markdownNotes:
                "Queue concurrent 401 requests during a refresh cycle so users never get logged out mid-flight.",
              durationMinutes: 18
            }
          ]
        }
      ]
    });

    const mod1 = course.modules[0];
    await Quiz.create({
      courseId: course._id,
      moduleId: mod1._id,
      title: "Backend Security Checkpoint",
      passingScore: 70,
      questions: [
        {
          prompt: "Why do we store SHA-256 hashes of refresh tokens in MongoDB instead of raw tokens?",
          options: [
            "To reduce token size",
            "To prevent leaked DB records from allowing session hijacking",
            "Because MongoDB cannot index JWT strings"
          ],
          correctOptionIndex: 1,
          explanation: "Hashing ensures raw refresh tokens cannot be replayed even if DB backups leak."
        },
        {
          prompt: "What happens when refresh token reuse is detected?",
          options: [
            "Issue another token silently",
            "Revoke the entire token family immediately",
            "Lock the database"
          ],
          correctOptionIndex: 1,
          explanation: "Family revocation stops both attacker and compromised session."
        }
      ]
    });

    await EnrollmentProgress.create({
      studentId: student._id,
      courseId: course._id,
      completedLessonIds: [mod1.lessons[0]._id],
      progressPercent: 33,
      lastAccessedLessonId: mod1.lessons[0]._id
    });

    await Comment.create({
      courseId: course._id,
      lessonId: mod1.lessons[0]._id,
      authorId: student._id,
      body: "Why do we keep EnrollmentProgress in a separate collection instead of inside User?",
      isResolved: false
    });
  }

  console.log("Seed completed:", {
    admin: admin.email,
    instructor: instructor.email,
    student: student.email,
    course: course.title,
    demoPassword: "Password@123"
  });

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error("Seed failed:", err);
  await disconnectDB();
  process.exit(1);
});
