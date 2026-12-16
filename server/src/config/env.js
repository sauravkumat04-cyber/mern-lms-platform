import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const baseSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGO_URI: z.string().min(1, "MONGO_URI is required"),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),
  CLIENT_URL: z.string().min(1).default("http://localhost:5173"),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(""),
  CLOUDINARY_API_KEY: z.string().optional().default(""),
  CLOUDINARY_API_SECRET: z.string().optional().default(""),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info")
});

export function validateEnv(rawEnv = process.env) {
  const isTest = rawEnv.NODE_ENV === "test";
  const normalized = isTest
    ? {
        MONGO_URI: "mongodb://127.0.0.1:27017/mern_lms_test",
        JWT_ACCESS_SECRET: "test_access_secret_key_must_be_at_least_32_chars",
        JWT_REFRESH_SECRET: "test_refresh_secret_key_must_be_at_least_32_chars",
        LOG_LEVEL: "silent",
        ...rawEnv
      }
    : rawEnv;

  const parsed = baseSchema.safeParse(normalized);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  if (parsed.data.JWT_ACCESS_SECRET === parsed.data.JWT_REFRESH_SECRET) {
    throw new Error(
      "Invalid environment configuration: JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ"
    );
  }

  return parsed.data;
}

export const env = validateEnv(process.env);
export const isProd = env.NODE_ENV === "production";
