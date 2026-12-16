import multer from "multer";
import { AppError } from "../utils/AppError.js";

const PDF_MAX_BYTES = 10 * 1024 * 1024; // 10MB
const IMAGE_MAX_BYTES = 2 * 1024 * 1024; // 2MB

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

function hasPdfMagicBytes(buffer) {
  return (
    Buffer.isBuffer(buffer) &&
    buffer.length >= 5 &&
    buffer.subarray(0, 5).toString("ascii") === "%PDF-"
  );
}

function hasImageMagicBytes(buffer, mimetype) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  if (mimetype === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimetype === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

export const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: PDF_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      return cb(new AppError("Only PDF files are allowed", 400, "INVALID_FILE_TYPE"));
    }
    return cb(null, true);
  }
});

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: IMAGE_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      return cb(
        new AppError("Only JPEG, PNG, or WEBP images are allowed", 400, "INVALID_FILE_TYPE")
      );
    }
    return cb(null, true);
  }
});

export function verifyPdfBuffer(req, _res, next) {
  if (!req.file) {
    return next(new AppError("PDF file is required", 400, "FILE_REQUIRED"));
  }
  if (!hasPdfMagicBytes(req.file.buffer)) {
    return next(
      new AppError(
        "File content does not match a valid PDF signature",
        400,
        "INVALID_PDF_SIGNATURE"
      )
    );
  }
  return next();
}

export function verifyImageBuffer(req, _res, next) {
  if (!req.file) {
    return next(new AppError("Image file is required", 400, "FILE_REQUIRED"));
  }
  if (!hasImageMagicBytes(req.file.buffer, req.file.mimetype)) {
    return next(
      new AppError(
        "File content does not match a valid image signature",
        400,
        "INVALID_IMAGE_SIGNATURE"
      )
    );
  }
  return next();
}
