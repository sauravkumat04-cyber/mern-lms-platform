import crypto from "node:crypto";
import pino from "pino";
import morgan from "morgan";
import { env } from "./env.js";

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "password",
      "passwordHash",
      "refreshToken"
    ],
    censor: "[REDACTED]"
  }
});

export function requestIdMiddleware(req, res, next) {
  const incomingId = req.headers["x-request-id"];
  req.id =
    typeof incomingId === "string" && incomingId.trim().length > 0
      ? incomingId.trim()
      : crypto.randomUUID();
  res.setHeader("X-Request-Id", req.id);
  next();
}

morgan.token("reqId", (req) => req.id || "-");

export const httpLoggerMiddleware = morgan(
  ':reqId :method :url :status :res[content-length] - :response-time ms',
  {
    skip: () => env.NODE_ENV === "test",
    stream: {
      write: (message) => {
        logger.info({ msg: message.trim() });
      }
    }
  }
);
