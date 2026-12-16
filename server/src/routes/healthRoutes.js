import { Router } from "express";
import { getDbStatus } from "../config/db.js";

const router = Router();

router.get("/", (_req, res) => {
  const db = getDbStatus();
  const healthy = db.state === "connected";

  res.status(healthy ? 200 : 503).json({
    success: healthy,
    status: healthy ? "ok" : "degraded",
    dbState: db.state,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

export default router;
