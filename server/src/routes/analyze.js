import { Router } from "express";
import { handleAnalyzeRequest } from "../services/analyzeHandler.js";

const router = Router();

router.post("/analyze", async (req, res, next) => {
  try {
    const clientIp = req.ip || req.socket?.remoteAddress || "unknown";
    const result = await handleAnalyzeRequest(req.body, { clientIp });
    return res.status(result.status).json(result.body);
  } catch (err) {
    return next(err);
  }
});

export default router;
