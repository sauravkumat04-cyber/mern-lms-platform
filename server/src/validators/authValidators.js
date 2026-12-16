import { z } from "zod";

export const registerSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(100),
      email: z.string().trim().email().toLowerCase(),
      password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .max(128),
      role: z.enum(["student", "instructor"]).default("student")
    })
    .strict()
};

export const loginSchema = {
  body: z
    .object({
      email: z.string().trim().email().toLowerCase(),
      password: z.string().min(1, "Password is required")
    })
    .strict()
};

export const forgotPasswordSchema = {
  body: z
    .object({
      email: z.string().trim().email().toLowerCase()
    })
    .strict()
};

export const resetPasswordSchema = {
  body: z
    .object({
      token: z.string().min(10),
      newPassword: z.string().min(8).max(128)
    })
    .strict()
};
