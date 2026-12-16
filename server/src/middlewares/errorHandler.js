import multer from "multer";
import { isProd } from "../config/env.js";
import { logger } from "../config/logger.js";
import { AppError } from "../utils/AppError.js";

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, "NOT_FOUND"));
}

export function errorHandler(err, req, res, _next) {
  let normalized = err;

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file exceeds maximum allowed size"
        : err.message;
    normalized = new AppError(message, 400, "UPLOAD_ERROR");
  } else if (err.name === "CastError") {
    normalized = new AppError(`Invalid ${err.path}: ${err.value}`, 400, "INVALID_ID");
  } else if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "resource";
    normalized = new AppError(`Duplicate value for ${field}`, 409, "DUPLICATE_KEY");
  } else if (err.name === "ValidationError") {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    normalized = new AppError(messages.join("; ") || "Validation error", 400, "VALIDATION_ERROR");
  }

  const statusCode = normalized.statusCode || 500;
  const code = normalized.code || "INTERNAL_ERROR";

  if (statusCode >= 500) {
    logger.error({
      reqId: req.id,
      err: normalized.message,
      stack: normalized.stack
    });
  }

  const responseBody = {
    success: false,
    code,
    message:
      isProd && statusCode >= 500
        ? "An unexpected internal server error occurred"
        : normalized.message || "Internal server error",
    requestId: req.id
  };

  if (normalized.details && !isProd) {
    responseBody.details = normalized.details;
  }

  res.status(statusCode).json(responseBody);
}
