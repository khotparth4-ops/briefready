import { handleAnalyzeRequest } from "../server/src/services/analyzeHandler.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  let rawBody;
  try {
    rawBody = req.body;
  } catch {
    return res.status(400).json({ error: "Malformed JSON in request body." });
  }

  try {
    const forwarded = req.headers?.["x-forwarded-for"];
    const clientIp =
      (typeof forwarded === "string" && forwarded.split(",")[0].trim()) ||
      req.socket?.remoteAddress ||
      "unknown";
    const result = await handleAnalyzeRequest(rawBody, { clientIp });
    return res.status(result.status).json(result.body);
  } catch {
    return res.status(500).json({ error: "Internal server error." });
  }
}
