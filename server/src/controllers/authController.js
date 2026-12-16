import { env } from "../config/env.js";
import * as authService from "../services/authService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getClearRefreshCookieOptions,
  getRefreshCookieOptions
} from "../utils/tokens.js";

const REFRESH_COOKIE_NAME = "refreshToken";

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser({
    ...req.body,
    ip: req.ip
  });

  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
  res.status(201).json({
    success: true,
    data: {
      user: result.user,
      accessToken: result.accessToken
    }
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser({
    ...req.body,
    ip: req.ip
  });

  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
  res.status(200).json({
    success: true,
    data: {
      user: result.user,
      accessToken: result.accessToken
    }
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  try {
    const result = await authService.rotateRefreshSession({
      rawRefreshToken,
      ip: req.ip
    });

    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
    res.status(200).json({
      success: true,
      data: {
        user: result.user,
        accessToken: result.accessToken
      }
    });
  } catch (err) {
    res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());
    throw err;
  }
});

export const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  await authService.logoutSession({ rawRefreshToken });
  res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());
  res.status(200).json({
    success: true,
    message: "Logged out successfully"
  });
});

export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAllSessions({ userId: req.user._id });
  res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());
  res.status(200).json({
    success: true,
    message: "All sessions revoked"
  });
});

export const me = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        instructorApproved: req.user.instructorApproved,
        isActive: req.user.isActive
      }
    }
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset({ email: req.body.email });
  const payload = {
    success: true,
    message: "If an account with that email exists, a password reset token has been generated."
  };

  // Expose raw reset token only outside production for testing/local verification
  if (env.NODE_ENV !== "production" && result.issued) {
    payload.devResetToken = result.resetToken;
  }

  res.status(200).json(payload);
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetUserPassword(req.body);
  res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());
  res.status(200).json({
    success: true,
    message: "Password reset successful. Please log in again."
  });
});
