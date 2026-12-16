import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { verifyAccessToken } from "../utils/tokens.js";

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (typeof header === "string" && header.startsWith("Bearer ")) {
    return header.slice(7).trim();
  }
  return null;
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError("Authentication required", 401, "AUTH_REQUIRED");
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new AppError("Invalid or expired access token", 401, "INVALID_TOKEN");
  }

  const user = await User.findById(payload.sub).select(
    "name email role instructorApproved isActive"
  );
  if (!user || !user.isActive) {
    throw new AppError("Account is inactive or not found", 401, "ACCOUNT_INACTIVE");
  }

  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) return next();

  try {
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub).select(
      "name email role instructorApproved isActive"
    );
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional token on public routes
  }
  next();
});

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401, "AUTH_REQUIRED"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError("Insufficient permissions for this resource", 403, "FORBIDDEN")
      );
    }
    return next();
  };
}
