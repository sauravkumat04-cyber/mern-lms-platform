# Centralized MERN Learning Management System (`mern-lms-platform`)

A production-architected **MERN Stack Learning Management System** engineered with **Agile Scrum & Jira** governance, enterprise security controls, centralized study materials, live student progress tracking, server-graded module quizzes, lesson Q&A, and verifiable `PDFKit` completion certificates.

---

## Architecture Highlights

- **Monorepo Layout:**
  - `/server` — Node.js + Express (`Routes -> Controllers -> Services -> Models`)
  - `/client` — React + Vite + Tailwind CSS (feature-based pages, Context API, Axios refresh interceptor, Recharts)
  - `/docs/agile` — Jira-importable CSV/JSON backlog (`LMS-E1`..`LMS-E5`), DoR/DoD, Sprint 1–4 roadmap, ceremonies
  - `/.github/workflows/ci.yml` — Automated lint, Jest/Supertest (`mongodb-memory-server`), Vitest/RTL, and Vite build checks
- **Hybrid MongoDB Schema:**
  - `Course` embeds `Modules -> Lessons` order/metadata for fast curriculum reads.
  - Normalized collections for `User`, `RefreshToken` (TTL index), `EnrollmentProgress` (unique compound index), `Quiz`, `QuizAttempt`, `Comment`, and `Certificate`.
- **Security Hardening:**
  - JWT Access + Rotating Refresh Tokens in `httpOnly` cookies (`sameSite='none'`, `secure: true` in prod) with **token reuse detection & family revocation**.
  - RBAC (`Admin`, `Instructor`, `Student`) + strict **IDOR/ownership checks**.
  - Failed-login exponential lockout, expiring hashed password reset tokens, Zod validation, `express-mongo-sanitize`, XSS sanitization on Q&A/notes, Helmet, CORS allowlist, tiered rate limiting, and Multer magic-byte verification before Cloudinary upload.
  - Quiz anti-cheat (`correctOptionIndex` stripped on student `GET /quiz`; server-side grading).

---

## Quick Start (Local Development)

### 1. Backend (`/server`)
```bash
cd server
cp .env.example .env
# Fill MONGO_URI, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, and optional Cloudinary keys
npm install
npm run seed      # Creates demo Admin, Instructor, Student, and a sample course (Password@123)
npm run dev
```

### 2. Frontend (`/client`)
```bash
cd client
cp .env.example .env
npm install
npm run dev
```

### 3. Automated Tests & Linting
```bash
# Server integration tests (uses mongodb-memory-server — no external DB required)
cd server && npm run lint && npm test

# Client unit tests & production build
cd client && npm run lint && npm test && npm run build
```

---

## Agile & Jira Artifacts
- [Agile Framework & Sprint Plan](./docs/agile/AGILE_FRAMEWORK.md)
- [Jira Backlog CSV (Importable)](./docs/agile/jira-backlog.csv)
- [Jira Backlog JSON](./docs/agile/jira-backlog.json)
- [Cloud Deployment Runbook (Atlas + Render + Vercel)](./docs/DEPLOYMENT_RUNBOOK.md)
