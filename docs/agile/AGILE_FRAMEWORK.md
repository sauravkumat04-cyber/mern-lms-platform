# Agile Scrum & Jira Delivery Framework (`LMS` Project)

## 1. Scrum Roles & Governance
| Role | Responsibilities in This Project |
| :--- | :--- |
| **Product Owner (PO)** | Prioritizes the centralized LMS Product Backlog, defines Business Value, validates `Given/When/Then` Acceptance Criteria, and signs off Sprint Demos. |
| **Scrum Master** | Facilitates Sprint Planning, Daily Standups, Sprint Reviews, and Retrospectives; enforces WIP limits, Definition of Ready (DoR), and Definition of Done (DoD). |
| **Full-Stack Developer & QA** | Estimates User Stories in Fibonacci Story Points (`1, 2, 3, 5, 8`), implements `/server` + `/client` tickets, writes API/UI tests, and verifies security/IDOR constraints. |

---

## 2. Kanban Board Workflow
Every Jira ticket flows strictly across these 5 columns:

`To Do` -> `In Progress` -> `Code Review` -> `QA` -> `Done`

---

## 3. Jira Hierarchy & Branch/Commit Conventions
- **Project Key:** `LMS`
- **Hierarchy:** `Epic` (`LMS-E1`..`LMS-E5`) -> `Story` (`LMS-101`..`LMS-404`) -> `Sub-task` (`API`, `UI`, `Test`)
- **Branch Naming:**
  - Feature: `feat/LMS-<id>-<short-slug>` (e.g., `feat/LMS-102-jwt-refresh-rotation`)
  - Bugfix: `fix/LMS-<id>-<short-slug>`
- **Commit Messages:**
  - `<type>(<scope>): [LMS-<id>] <concise summary>`
  - Example: `feat(auth): [LMS-102] implement refresh token rotation with reuse detection`

---

## 4. Definition of Ready (DoR)
A ticket may enter a Sprint only when:
1. User Story follows `As a <role>, I want <feature>, so that <benefit>`.
2. Acceptance Criteria are written in `Given / When / Then` format.
3. Fibonacci Story Points (`1, 2, 3, 5, 8`) and parent Epic are assigned.
4. Security/IDOR and API contract dependencies are identified.
5. Testing subtasks (Backend Jest/Supertest or Frontend Vitest/RTL) are attached.

---

## 5. Definition of Done (DoD)
A ticket moves to `Done` only when:
1. Acceptance Criteria pass end-to-end.
2. Backend endpoints enforce Zod schema validation, RBAC, IDOR ownership checks, and sanitization.
3. Automated tests (`mongodb-memory-server` / Supertest / Vitest) pass locally and in GitHub Actions CI.
4. ESLint passes with zero errors and `npm run build:client` succeeds.
5. No secrets or `.env` files are tracked; PR template checklist is completed.

---

## 6. Sprint Roadmap (4 Sprints)

| Sprint | Goal | Epics | Total Points |
| :--- | :--- | :--- | :---: |
| **Sprint 1** | Monorepo foundation, fail-fast env/health, JWT rotation + RBAC, password reset & lockout | `LMS-E1` | 21 |
| **Sprint 2** | Hierarchical Course/Module/Lesson CRUD, Cloudinary PDF/thumbnail uploads, Admin approval, soft-archive | `LMS-E2` | 21 |
| **Sprint 3** | Catalog search, idempotent enrollment, Course Player, dynamic progress %, Lesson Q&A, Server-graded Quizzes, PDFKit Certificates, Recharts Analytics | `LMS-E3`, `LMS-E4` | 29 |
| **Sprint 4** | Full Jest/Supertest & Vitest/RTL suite, GitHub Actions CI, Render + Vercel + Atlas deploy runbook | `LMS-E5` | 13 |

---

## 7. Sprint Review Demo Checklist
- [ ] Verify `/api/health` returns `{ status: "ok", dbState: "connected" }`.
- [ ] Demonstrate Admin approving a new Instructor and publishing a Course.
- [ ] Demonstrate Instructor uploading a PDF via Cloudinary + creating a Module MCQ Quiz.
- [ ] Demonstrate Student enrolling, watching/reading lessons, toggling completion, posting a Q&A question, passing the quiz (`>= 70%`), and downloading a verifiable `PDFKit` certificate.
- [ ] Confirm GitHub Actions CI workflow is green.

---

## 8. Sprint Retrospective Template
1. **What went well?** (Velocity, zero-regression CI catches, modular API reuse)
2. **What didn't go well?** (Blockers, schema migrations, cross-origin cookie quirks)
3. **Action items for next sprint:** (Owner + due date + Jira follow-up ticket)
