import { z } from "zod";
import {
  BRIEF_FIELD_DEFS,
  CATEGORIES,
  PROJECT_TYPES,
  STATUSES,
} from "../../../shared/types.js";

const BRIEF_FIELD_KEYS = BRIEF_FIELD_DEFS.map((d) => d.key);

export const MAX_REQUEST_LENGTH = 5000;
export const MAX_RAW_REQUEST_LENGTH = 20000;

export const analyzeRequestSchema = z
  .object({
    text: z
      .string()
      .max(
        MAX_RAW_REQUEST_LENGTH,
        "Project request is too long (maximum 5,000 characters)."
      )
      .optional(),
    requestText: z
      .string()
      .max(
        MAX_RAW_REQUEST_LENGTH,
        "Project request is too long (maximum 5,000 characters)."
      )
      .optional(),
    rulesOnly: z.boolean().optional().default(false),
    maskPii: z.boolean().optional().default(true),
  })
  .superRefine((data, ctx) => {
    const raw = typeof data.text === "string" ? data.text : data.requestText;
    if (typeof raw !== "string" || raw.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["text"],
        message: "Please paste a project request before analyzing.",
      });
      return;
    }
    if (raw.trim().length > MAX_REQUEST_LENGTH) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["text"],
        message: "Project request is too long (maximum 5,000 characters).",
      });
    }
  })
  .transform((data) => {
    const raw =
      typeof data.text === "string" ? data.text : data.requestText || "";
    return {
      text: raw.trim(),
      rulesOnly: Boolean(data.rulesOnly),
      maskPii: data.maskPii !== false,
    };
  });

const optionalNullishString = (maxLen) =>
  z
    .string()
    .max(maxLen)
    .nullish()
    .transform((v) => (typeof v === "string" ? v : undefined));

// AI explanations are trimmed, not rejected: one long reason must not throw away the whole AI review.
const clippedString = (maxLen) =>
  z
    .string()
    .nullish()
    .transform((v) => (typeof v === "string" ? v.slice(0, maxLen) : undefined));

export const llmRawItemSchema = z.object({
  category: z.enum(CATEGORIES).catch("other"),
  status: z.enum(STATUSES),
  summary: z.string().trim().min(1).max(300),
  quote: optionalNullishString(300),
  reason: clippedString(500),
  question: clippedString(500),
  priority: z
    .number()
    .nullish()
    .transform((v) => {
      if (typeof v !== "number" || !Number.isFinite(v)) return 2;
      return Math.min(3, Math.max(1, Math.round(v)));
    }),
});

export const llmContradictionSchema = z.object({
  quoteA: z.string().max(300),
  quoteB: z.string().max(300),
  reason: clippedString(500),
});

export const llmRawResponseSchema = z.object({
  projectType: z.enum(PROJECT_TYPES).catch("other"),
  items: z.array(llmRawItemSchema).max(50),
  // Optional: a bad or absent contradictions list never fails the whole AI review.
  contradictions: z.array(llmContradictionSchema).max(10).catch([]).default([]),
});

export const quoteSchema = z
  .object({
    text: z.string().min(1),
    start: z.number().int().min(0),
    end: z.number().int().min(1),
  })
  .refine((q) => q.end > q.start, {
    message: "Quote end offset must be greater than start offset.",
  });

export const reviewItemSchema = z
  .object({
    id: z.string().min(1),
    category: z.enum(CATEGORIES),
    status: z.enum(STATUSES),
    summary: z.string().min(1),
    quote: quoteSchema.optional(),
    conflictQuote: quoteSchema.optional(),
    reason: z.string().optional(),
    question: z.string().optional(),
    priority: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    source: z.enum(["llm", "rules", "template"]),
    verified: z.boolean(),
    templateKey: z.string().optional(),
  })
  .superRefine((item, ctx) => {
    if (item.status === "confirmed") {
      if (!item.verified || !item.quote) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["quote"],
          message:
            "Confirmed review items must have verified: true and a verified quote.",
        });
      }
    }
    if (item.status === "missing" && item.quote !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["quote"],
        message: "Missing review items must never carry a quote.",
      });
    }
  });

export const vagueTermSchema = z.object({
  term: z.string().min(1),
  start: z.number().int().min(0),
  end: z.number().int().min(1),
  why: z.string(),
});

export const redFlagSchema = z.object({
  id: z.string().min(1),
  phrase: z.string().min(1),
  start: z.number().int().min(0),
  end: z.number().int().min(1),
  label: z.string(),
  risk: z.string(),
  counterReply: z.string(),
});

export const briefFieldSchema = z.object({
  key: z.enum(BRIEF_FIELD_KEYS),
  label: z.string(),
  value: z.string(),
  fromItemIds: z.array(z.string()),
  provenance: z.enum(["confirmed", "edited", "user-added"]).optional(),
});

export const checklistEntrySchema = z.object({
  id: z.string().min(1),
  text: z.string(),
  done: z.boolean(),
  fromItemId: z.string().optional(),
  verified: z.boolean(),
});

export const clientQuestionSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  fromItemId: z.string().optional(),
  category: z.enum(CATEGORIES).optional(),
});

export const reviewSchema = z.object({
  original: z.string(),
  projectType: z.enum(PROJECT_TYPES),
  items: z.array(reviewItemSchema),
  vagueTerms: z.array(vagueTermSchema),
  redFlags: z.array(redFlagSchema),
  injectionWarnings: z
    .array(z.object({ text: z.string(), start: z.number().int(), end: z.number().int() }))
    .optional(),
  brief: z.array(briefFieldSchema),
  checklist: z.array(checklistEntrySchema),
  questions: z.array(clientQuestionSchema),
  mode: z.enum(["ai", "rules-only"]),
  createdAt: z.string(),
});

export const analyzeResponseSchema = z.object({
  review: reviewSchema,
  fallbackReason: z.string().nullable(),
});

export const geminiResponseJsonSchema = {
  type: "OBJECT",
  properties: {
    projectType: {
      type: "STRING",
      enum: [...PROJECT_TYPES],
    },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          category: {
            type: "STRING",
            enum: [...CATEGORIES],
          },
          status: {
            type: "STRING",
            enum: [...STATUSES],
          },
          summary: { type: "STRING" },
          quote: { type: "STRING" },
          reason: { type: "STRING" },
          question: { type: "STRING" },
          priority: { type: "INTEGER" },
        },
        required: ["category", "status", "summary", "priority"],
      },
    },
    contradictions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          quoteA: { type: "STRING" },
          quoteB: { type: "STRING" },
          reason: { type: "STRING" },
        },
        required: ["quoteA", "quoteB"],
      },
    },
  },
  required: ["projectType", "items"],
};
