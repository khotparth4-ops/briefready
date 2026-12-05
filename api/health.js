import { getHealthPayload } from "../server/src/services/analyzeHandler.js";

export default function handler(_req, res) {
  return res.status(200).json(getHealthPayload("briefready-vercel"));
}
