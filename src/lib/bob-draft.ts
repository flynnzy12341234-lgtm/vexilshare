import { z } from "zod";
import { generatedCodeSchema } from "@/lib/ai-code";
import { CATEGORIES } from "@/lib/auth";

const draftSchema = generatedCodeSchema.extend({
  language: z.literal("html"),
  category: z.enum(CATEGORIES),
});
export type BobDraft = z.infer<typeof draftSchema>;
const DRAFT_KEY = "vexil.bob-draft";

export function saveBobDraft(storage: Pick<Storage, "setItem">, draft: BobDraft) {
  storage.setItem(DRAFT_KEY, JSON.stringify(draftSchema.parse(draft)));
}

export function takeBobDraft(storage: Pick<Storage, "getItem" | "removeItem">): BobDraft | null {
  const value = storage.getItem(DRAFT_KEY);
  if (!value) return null;
  storage.removeItem(DRAFT_KEY);
  try {
    const result = draftSchema.safeParse(JSON.parse(value));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}