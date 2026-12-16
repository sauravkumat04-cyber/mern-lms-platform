import mongoose from "mongoose";
import { logger } from "./logger.js";

const READY_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting"
};

export async function connectDB(uri) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  logger.info({ msg: "MongoDB connected", host: mongoose.connection.host });
}

export async function disconnectDB() {
  await mongoose.disconnect();
  logger.info({ msg: "MongoDB disconnected" });
}

export function getDbStatus() {
  const code = mongoose.connection.readyState;
  return {
    code,
    state: READY_STATES[code] || "unknown"
  };
}
