import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import analyzeRouter from "./routes/analyze.js";
import { getHealthPayload } from "./services/analyzeHandler.js";

export const app = express();
const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json(getHealthPayload("briefready-server"));
});

app.use("/api", analyzeRouter);

// Return clean JSON errors without leaking stack traces or filesystem paths
app.use((err, _req, res, _next) => {
  if (err && err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body is too large." });
  }
  if (err && (err.type === "entity.parse.failed" || err instanceof SyntaxError)) {
    return res.status(400).json({ error: "Malformed JSON in request body." });
  }
  return res.status(500).json({ error: "Internal server error." });
});

const isMainModule =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  app.listen(PORT, () => {
    console.log(`BriefReady server running on http://localhost:${PORT}`);
  });
}

export default app;
