import bcrypt from "bcryptjs";
import request from "supertest";
import app from "../src/app.js";
import { User } from "../src/models/User.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./setup.js";

describe("Sprints 2-3: RBAC, IDOR, Uploads, Enrollment, Quizzes, Q&A & PDFKit Certificates", () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  async function createVerifiedUser({ name, email, role, instructorApproved = true }) {
    const passwordHash = await bcrypt.hash("Password@123", 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      instructorApproved,
      isActive: true
    });
    const login = await request(app).post("/api/v1/auth/login").send({
      email,
      password: "Password@123"
    });
    return {
      user,
      token: login.body.data.accessToken
    };
  }

  test("Full E2E LMS flow: Admin, Instructor IDOR, Upload guard, Enrollment, Progress, Quiz, Q&A & Certificate", async () => {
    const admin = await createVerifiedUser({
      name: "Admin",
      email: "admin@e2e.dev",
      role: "admin"
    });
    const instA = await createVerifiedUser({
      name: "Instructor A",
      email: "insta@e2e.dev",
      role: "instructor",
      instructorApproved: false
    });
    const instB = await createVerifiedUser({
      name: "Instructor B",
      email: "instb@e2e.dev",
      role: "instructor",
      instructorApproved: true
    });
    const student = await createVerifiedUser({
      name: "Student One",
      email: "student@e2e.dev",
      role: "student"
    });

    // 1. Admin approves Instructor A
    const approveRes = await request(app)
      .patch(`/api/v1/admin/users/${instA.user._id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ instructorApproved: true });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.user.instructorApproved).toBe(true);

    // 2. Instructor A creates & publishes course
    const courseRes = await request(app)
      .post("/api/v1/courses")
      .set("Authorization", `Bearer ${instA.token}`)
      .send({
        title: "Node.js Production Architecture",
        description: "Deep dive into Express security, MongoDB indexes, and testing.",
        category: "Backend",
        difficulty: "intermediate",
        status: "published"
      });
    expect(courseRes.status).toBe(201);
    const courseId = courseRes.body.data.course._id;

    // 3. IDOR check: Instructor B cannot modify Instructor A's course
    const idorRes = await request(app)
      .patch(`/api/v1/courses/${courseId}`)
      .set("Authorization", `Bearer ${instB.token}`)
      .send({ title: "Hijacked Title" });
    expect(idorRes.status).toBe(403);

    // 4. Multer magic-byte guard rejects disguised non-PDF
    const fakePdfRes = await request(app)
      .post("/api/v1/courses/uploads/pdf")
      .set("Authorization", `Bearer ${instA.token}`)
      .attach("file", Buffer.from("not-a-real-pdf-script"), {
        filename: "evil.pdf",
        contentType: "application/pdf"
      });
    expect(fakePdfRes.status).toBe(400);
    expect(fakePdfRes.body.code).toBe("INVALID_PDF_SIGNATURE");

    // 5. Add Module & 2 Lessons
    const modRes = await request(app)
      .post(`/api/v1/courses/${courseId}/modules`)
      .set("Authorization", `Bearer ${instA.token}`)
      .send({ title: "Module 1: Auth & Tokens" });
    expect(modRes.status).toBe(201);
    const moduleId = modRes.body.data.course.modules[0]._id;

    const l1Res = await request(app)
      .post(`/api/v1/courses/${courseId}/modules/${moduleId}/lessons`)
      .set("Authorization", `Bearer ${instA.token}`)
      .send({
        title: "Lesson 1: JWT Basics",
        type: "article",
        markdownNotes: "Understand signing and expiration."
      });
    const l2Res = await request(app)
      .post(`/api/v1/courses/${courseId}/modules/${moduleId}/lessons`)
      .set("Authorization", `Bearer ${instA.token}`)
      .send({
        title: "Lesson 2: Refresh Rotation",
        type: "link",
        contentUrl: "https://example.com/refresh"
      });
    const lessons = l2Res.body.data.course.modules[0].lessons;
    expect(l1Res.status).toBe(201);
    expect(lessons).toHaveLength(2);

    // 6. Instructor creates Module Quiz
    const quizCreate = await request(app)
      .put(`/api/v1/quizzes/courses/${courseId}/modules/${moduleId}`)
      .set("Authorization", `Bearer ${instA.token}`)
      .send({
        title: "Module 1 Quiz",
        passingScore: 70,
        questions: [
          {
            prompt: "Which cookie flag prevents JS document.cookie access?",
            options: ["Secure", "HttpOnly", "SameSite"],
            correctOptionIndex: 1,
            explanation: "HttpOnly blocks client JS access."
          }
        ]
      });
    expect(quizCreate.status).toBe(200);
    const questionId = quizCreate.body.data.quiz.questions[0]._id;

    // 7. Unenrolled student cannot access player or quiz
    const unauthPlayer = await request(app)
      .get(`/api/v1/enrollments/courses/${courseId}/player`)
      .set("Authorization", `Bearer ${student.token}`);
    expect(unauthPlayer.status).toBe(403);

    // 8. Idempotent enrollment
    const enroll1 = await request(app)
      .post(`/api/v1/enrollments/courses/${courseId}`)
      .set("Authorization", `Bearer ${student.token}`);
    const enroll2 = await request(app)
      .post(`/api/v1/enrollments/courses/${courseId}`)
      .set("Authorization", `Bearer ${student.token}`);
    expect(enroll1.status).toBe(201);
    expect(enroll2.status).toBe(200);
    expect(enroll2.body.data.alreadyEnrolled).toBe(true);

    // 9. Toggle Lesson 1 -> 50%, then Lesson 2 -> 100%
    const t1 = await request(app)
      .post(`/api/v1/enrollments/courses/${courseId}/lessons/${lessons[0]._id}/toggle`)
      .set("Authorization", `Bearer ${student.token}`);
    expect(t1.status).toBe(200);
    expect(t1.body.data.enrollment.progressPercent).toBe(50);

    // Certificate blocked before 100% lessons & passing quiz
    const certBlocked = await request(app)
      .post(`/api/v1/certificates/courses/${courseId}`)
      .set("Authorization", `Bearer ${student.token}`);
    expect(certBlocked.status).toBe(400);

    const t2 = await request(app)
      .post(`/api/v1/enrollments/courses/${courseId}/lessons/${lessons[1]._id}/toggle`)
      .set("Authorization", `Bearer ${student.token}`);
    expect(t2.body.data.enrollment.progressPercent).toBe(100);

    // 10. Anti-cheat GET quiz strips correctOptionIndex for student
    const studentQuiz = await request(app)
      .get(`/api/v1/quizzes/courses/${courseId}/modules/${moduleId}`)
      .set("Authorization", `Bearer ${student.token}`);
    expect(studentQuiz.status).toBe(200);
    expect(studentQuiz.body.data.quiz.questions[0].correctOptionIndex).toBeUndefined();

    // 11. Submit quiz -> server grades 100% passed
    const attemptRes = await request(app)
      .post(`/api/v1/quizzes/courses/${courseId}/modules/${moduleId}/attempts`)
      .set("Authorization", `Bearer ${student.token}`)
      .send({ answers: [{ questionId, selectedIndex: 1 }] });
    expect(attemptRes.status).toBe(201);
    expect(attemptRes.body.data.attempt.scorePercent).toBe(100);
    expect(attemptRes.body.data.attempt.passed).toBe(true);

    // 12. Lesson Q&A XSS sanitization strips <script>
    const commentRes = await request(app)
      .post(`/api/v1/comments/courses/${courseId}/lessons/${lessons[0]._id}`)
      .set("Authorization", `Bearer ${student.token}`)
      .send({ body: 'Great lesson!<script>alert("xss")</script>' });
    expect(commentRes.status).toBe(201);
    expect(commentRes.body.data.comment.body).toBe("Great lesson!");

    // 13. Claim Certificate -> PDFKit download & public verify
    const certRes = await request(app)
      .post(`/api/v1/certificates/courses/${courseId}`)
      .set("Authorization", `Bearer ${student.token}`);
    expect(certRes.status).toBe(201);
    const certId = certRes.body.data.certificate.certificateId;
    expect(certId).toMatch(/^CERT-/);

    const pdfRes = await request(app).get(`/api/v1/certificates/${certId}/download`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers["content-type"]).toContain("application/pdf");
    expect(pdfRes.body.subarray(0, 5).toString("ascii")).toBe("%PDF-");

    const verifyRes = await request(app).get(`/api/v1/certificates/verify/${certId}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.verified).toBe(true);
    expect(verifyRes.body.data.certificate.studentName).toBe("Student One");

    // 14. Dynamic progress recalculation when instructor adds a 3rd lesson (2/3 -> 67%)
    await request(app)
      .post(`/api/v1/courses/${courseId}/modules/${moduleId}/lessons`)
      .set("Authorization", `Bearer ${instA.token}`)
      .send({ title: "Lesson 3: Token Revocation", type: "article" });

    const playerAfterAdd = await request(app)
      .get(`/api/v1/enrollments/courses/${courseId}/player`)
      .set("Authorization", `Bearer ${student.token}`);
    expect(playerAfterAdd.body.data.enrollment.progressPercent).toBe(67);

    // 15. Soft-archive course with active enrollments
    const delRes = await request(app)
      .delete(`/api/v1/courses/${courseId}`)
      .set("Authorization", `Bearer ${instA.token}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.action).toBe("archived");

    // 16. Instructor analytics shows student row
    const analyticsRes = await request(app)
      .get(`/api/v1/courses/${courseId}/analytics`)
      .set("Authorization", `Bearer ${instA.token}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.totalStudents).toBe(1);
    expect(analyticsRes.body.data.students[0].avgQuizScore).toBe(100);
  });
});
