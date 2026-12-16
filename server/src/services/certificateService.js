import crypto from "node:crypto";
import PDFDocument from "pdfkit";
import { Certificate } from "../models/Certificate.js";
import { Course } from "../models/Course.js";
import { EnrollmentProgress } from "../models/EnrollmentProgress.js";
import { Quiz } from "../models/Quiz.js";
import { QuizAttempt } from "../models/QuizAttempt.js";
import { AppError } from "../utils/AppError.js";

export async function issueOrGetCertificate(courseId, student) {
  const [course, enrollment, quizzes, attempts] = await Promise.all([
    Course.findById(courseId).populate("instructorId", "name"),
    EnrollmentProgress.findOne({ studentId: student._id, courseId }),
    Quiz.find({ courseId }).lean(),
    QuizAttempt.find({ studentId: student._id, courseId, passed: true }).lean()
  ]);

  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  if (!enrollment) {
    throw new AppError("You are not enrolled in this course", 403, "NOT_ENROLLED");
  }

  if (enrollment.progressPercent < 100) {
    throw new AppError(
      `Complete 100% of lessons before claiming your certificate (current: ${enrollment.progressPercent}%)`,
      400,
      "LESSONS_INCOMPLETE"
    );
  }

  const passedModuleIds = new Set(attempts.map((a) => String(a.moduleId)));
  const unpassedQuizzes = quizzes.filter(
    (q) => !passedModuleIds.has(String(q.moduleId))
  );

  if (unpassedQuizzes.length > 0) {
    throw new AppError(
      `Pass all module quizzes (>=70%) before claiming your certificate (${unpassedQuizzes.length} remaining)`,
      400,
      "QUIZZES_INCOMPLETE"
    );
  }

  const existing = await Certificate.findOne({
    studentId: student._id,
    courseId
  });
  if (existing) return existing;

  const certificateId = `CERT-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
  const verificationHash = crypto
    .createHash("sha256")
    .update(`${certificateId}:${student._id}:${course._id}`)
    .digest("hex");

  try {
    return await Certificate.create({
      certificateId,
      studentId: student._id,
      courseId: course._id,
      studentName: student.name,
      courseTitle: course.title,
      instructorName: course.instructorId?.name || "LMS Instructor",
      verificationHash
    });
  } catch (err) {
    if (err.code === 11000) {
      return Certificate.findOne({ studentId: student._id, courseId });
    }
    throw err;
  }
}

export async function getStudentCertificates(studentId) {
  return Certificate.find({ studentId }).sort({ issuedAt: -1 }).lean();
}

export async function getCertificateByCertificateId(certificateId) {
  const cert = await Certificate.findOne({ certificateId }).lean();
  if (!cert) throw new AppError("Certificate not found", 404, "CERTIFICATE_NOT_FOUND");
  return cert;
}

export function renderCertificatePdfBuffer(cert) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margin: 50
    });

    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const { width, height } = doc.page;

    // Outer & inner decorative border
    doc.rect(24, 24, width - 48, height - 48).lineWidth(4).stroke("#4f46e5");
    doc.rect(34, 34, width - 68, height - 68).lineWidth(1).stroke("#94a3b8");

    doc
      .fontSize(14)
      .fillColor("#4f46e5")
      .text("CENTRALIZED MERN LMS", 0, 75, { align: "center" });

    doc
      .fontSize(34)
      .fillColor("#0f172a")
      .text("Certificate of Completion", 0, 110, { align: "center" });

    doc
      .fontSize(15)
      .fillColor("#475569")
      .text("This proudly certifies that", 0, 175, { align: "center" });

    doc
      .fontSize(28)
      .fillColor("#1e293b")
      .text(cert.studentName, 0, 210, { align: "center" });

    doc
      .fontSize(15)
      .fillColor("#475569")
      .text("has successfully completed 100% of lessons and passed all assessments in", 0, 260, {
        align: "center"
      });

    doc
      .fontSize(22)
      .fillColor("#4f46e5")
      .text(cert.courseTitle, 70, 295, { align: "center", width: width - 140 });

    doc
      .fontSize(13)
      .fillColor("#334155")
      .text(`Instructor: ${cert.instructorName}`, 90, 415);

    doc
      .fontSize(13)
      .fillColor("#334155")
      .text(
        `Issued: ${new Date(cert.issuedAt).toISOString().slice(0, 10)}`,
        90,
        438
      );

    doc
      .fontSize(12)
      .fillColor("#475569")
      .text(`Verification ID: ${cert.certificateId}`, width - 340, 415, {
        width: 250,
        align: "right"
      });

    doc
      .fontSize(10)
      .fillColor("#64748b")
      .text(`Verify at /verify/${cert.certificateId}`, width - 340, 438, {
        width: 250,
        align: "right"
      });

    doc.end();
  });
}
