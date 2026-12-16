import app from "./app.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

let server;

async function start() {
  await connectDB(env.MONGO_URI);
  server = app.listen(env.PORT, () => {
    logger.info({
      msg: `MERN LMS API server listening on port ${env.PORT}`,
      env: env.NODE_ENV
    });
  });
}

async function shutdown(signal) {
  logger.info({ msg: `Received ${signal}. Gracefully shutting down...` });
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

start().catch((err) => {
  logger.error({ msg: "Failed to start server", err: err.message });
  process.exit(1);
});
