import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { AppError } from "../utils/AppError.js";
import { sanitizePlainText } from "../utils/sanitize.js";
import {
  hashToken,
  REFRESH_TOKEN_TTL_MS,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken
} from "../utils/tokens.js";

const BCRYPT_ROUNDS = 10;
const MAX_FAILED_ATTEMPTS = 5;

function sanitizeUserResponse(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    instructorApproved: user.instructorApproved,
    isActive: user.isActive,
    createdAt: user.createdAt
  };
}

async function issueSessionTokens(user, ip = "", existingFamilyId = null) {
  const familyId = existingFamilyId || crypto.randomUUID();
  const jti = crypto.randomUUID();
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken({
    userId: user._id,
    familyId,
    jti
  });
  const tokenHash = hashToken(refreshToken);

  await RefreshToken.create({
    userId: user._id,
    tokenHash,
    familyId,
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    createdByIp: ip
  });

  return { accessToken, refreshToken, tokenHash, familyId };
}

export async function registerUser({ name, email, password, role, ip }) {
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new AppError("An account with this email already exists", 409, "EMAIL_EXISTS");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({
    name: sanitizePlainText(name),
    email,
    passwordHash,
    role,
    instructorApproved: role !== "instructor"
  });

  const { accessToken, refreshToken } = await issueSessionTokens(user, ip);
  return {
    user: sanitizeUserResponse(user),
    accessToken,
    refreshToken
  };
}

export async function loginUser({ email, password, ip }) {
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  if (!user.isActive) {
    throw new AppError("Your account has been deactivated", 403, "ACCOUNT_DISABLED");
  }

  if (user.isLocked()) {
    const minutesLeft = Math.max(
      1,
      Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000)
    );
    throw new AppError(
      `Account temporarily locked due to repeated failed attempts. Try again in ${minutesLeft} minute(s).`,
      423,
      "ACCOUNT_LOCKED"
    );
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    user.failedLoginAttempts += 1;
    if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
      const exponent = user.failedLoginAttempts - MAX_FAILED_ATTEMPTS;
      const lockMinutes = Math.min(30, 2 ** exponent);
      user.lockUntil = new Date(Date.now() + lockMinutes * 60 * 1000);
    }
    await user.save();
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  if (user.failedLoginAttempts > 0 || user.lockUntil) {
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();
  }

  const { accessToken, refreshToken } = await issueSessionTokens(user, ip);
  return {
    user: sanitizeUserResponse(user),
    accessToken,
    refreshToken
  };
}

export async function rotateRefreshSession({ rawRefreshToken, ip }) {
  if (!rawRefreshToken) {
    throw new AppError("Refresh token missing", 401, "REFRESH_MISSING");
  }

  let payload;
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AppError("Invalid or expired refresh token", 401, "REFRESH_INVALID");
  }

  const tokenHash = hashToken(rawRefreshToken);
  const storedToken = await RefreshToken.findOne({ tokenHash });

  // Reuse detection: token verified cryptographically, but missing or already rotated/revoked
  if (!storedToken || storedToken.revokedAt || storedToken.replacedByTokenHash) {
    await RefreshToken.updateMany(
      { familyId: payload.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    throw new AppError(
      "Refresh token reuse detected. All sessions in this family were revoked.",
      401,
      "TOKEN_REUSE_DETECTED"
    );
  }

  if (storedToken.expiresAt.getTime() <= Date.now()) {
    storedToken.revokedAt = new Date();
    await storedToken.save();
    throw new AppError("Refresh token expired", 401, "REFRESH_EXPIRED");
  }

  const user = await User.findById(storedToken.userId);
  if (!user || !user.isActive) {
    throw new AppError("Account is inactive or missing", 401, "ACCOUNT_INACTIVE");
  }

  const nextTokens = await issueSessionTokens(user, ip, storedToken.familyId);
  storedToken.revokedAt = new Date();
  storedToken.replacedByTokenHash = nextTokens.tokenHash;
  await storedToken.save();

  return {
    user: sanitizeUserResponse(user),
    accessToken: nextTokens.accessToken,
    refreshToken: nextTokens.refreshToken
  };
}

export async function logoutSession({ rawRefreshToken }) {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  await RefreshToken.updateOne(
    { tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export async function logoutAllSessions({ userId }) {
  await RefreshToken.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export async function requestPasswordReset({ email }) {
  const user = await User.findOne({ email });
  if (!user) {
    return { issued: false, resetToken: null };
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  user.passwordResetTokenHash = hashToken(rawToken);
  user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  return { issued: true, resetToken: rawToken };
}

export async function resetUserPassword({ token, newPassword }) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() }
  }).select("+passwordHash +passwordResetTokenHash +passwordResetExpires");

  if (!user) {
    throw new AppError("Invalid or expired password reset token", 400, "INVALID_RESET_TOKEN");
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.passwordResetTokenHash = null;
  user.passwordResetExpires = null;
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  await logoutAllSessions({ userId: user._id });
}
