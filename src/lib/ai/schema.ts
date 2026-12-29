import { z } from "zod";
import { LIMITS, MODES } from "./protocol";

export const requestSchema = z.object({
  question: z.string().trim().min(2).max(LIMITS.question),
  lang: z.enum(["bn", "en", "ar"]).default("bn"),
  mode: z.enum(MODES).default("auto"),
  s: z.number().int().min(1).max(114).optional(),
  a: z.number().int().min(1).max(286).optional(),
  history: z
    .array(z.object({ role: z.enum(["user", "model"]), text: z.string().max(LIMITS.turnText) }))
    .max(LIMITS.turns)
    .default([]),
});

export type AiRequest = z.infer<typeof requestSchema>;
