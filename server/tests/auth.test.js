import request from "supertest";
import app from "../src/app.js";
import { validateEnv } from "../src/config/env.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./setup.js";

describe("Sprint 1: Health, Env Validation, JWT Rotation & Lockout", () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  test("GET /api/health returns 200 and connected dbState", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.dbState).toBe("connected");
    expect(res.headers["x-request-id"]).toBeTruthy();
  });

  test("validateEnv fails fast when required secrets are missing in production", () => {
    expect(() =>
      validateEnv({
        NODE_ENV: "production",
        PORT: "5000",
        MONGO_URI: "",
        JWT_ACCESS_SECRET: "short",
        JWT_REFRESH_SECRET: "short"
      })
    ).toThrow(/Invalid environment configuration/);
  });

  test("Refresh token rotation works and reuse detection revokes token family", async () => {
    const agent = request.agent(app);

    const regRes = await agent.post("/api/v1/auth/register").send({
      name: "Alice Student",
      email: "alice@test.dev",
      password: "Password@123",
      role: "student"
    });
    expect(regRes.status).toBe(201);
    const cookie1 = regRes.headers["set-cookie"];
    expect(cookie1).toBeDefined();

    // Rotate once -> succeeds and returns cookie2
    const refresh1 = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", cookie1);
    expect(refresh1.status).toBe(200);
    expect(refresh1.body.data.accessToken).toBeTruthy();
    const cookie2 = refresh1.headers["set-cookie"];
    expect(cookie2).toBeDefined();

    // Replay old cookie1 -> reuse detected, entire family revoked
    const replay = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", cookie1);
    expect(replay.status).toBe(401);
    expect(replay.body.code).toBe("TOKEN_REUSE_DETECTED");

    // Even newer cookie2 in same family is now revoked
    const afterRevoke = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", cookie2);
    expect(afterRevoke.status).toBe(401);
  });

  test("Failed login exponential lockout triggers after 5 invalid attempts", async () => {
    await request(app).post("/api/v1/auth/register").send({
      name: "Lock Test",
      email: "lock@test.dev",
      password: "Password@123",
      role: "student"
    });

    for (let i = 0; i < 5; i += 1) {
      const bad = await request(app).post("/api/v1/auth/login").send({
        email: "lock@test.dev",
        password: "WrongPassword!"
      });
      expect(bad.status).toBe(401);
    }

    const locked = await request(app).post("/api/v1/auth/login").send({
      email: "lock@test.dev",
      password: "Password@123"
    });
    expect(locked.status).toBe(423);
    expect(locked.body.code).toBe("ACCOUNT_LOCKED");
  });

  test("Forgot & reset password flow works end-to-end", async () => {
    await request(app).post("/api/v1/auth/register").send({
      name: "Reset User",
      email: "reset@test.dev",
      password: "Password@123",
      role: "student"
    });

    const forgot = await request(app)
      .post("/api/v1/auth/forgot-password")
      .send({ email: "reset@test.dev" });
    expect(forgot.status).toBe(200);
    expect(forgot.body.devResetToken).toBeTruthy();

    const reset = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({ token: forgot.body.devResetToken, newPassword: "NewPassword@456" });
    expect(reset.status).toBe(200);

    const loginNew = await request(app).post("/api/v1/auth/login").send({
      email: "reset@test.dev",
      password: "NewPassword@456"
    });
    expect(loginNew.status).toBe(200);
  });
});
