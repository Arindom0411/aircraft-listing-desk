import { createAiExtractor } from "@/lib/ai-extract";
import { ruleExtractor, type Extractor } from "@/lib/extract";

/** Picks how messages are read. The AI costs money, so it is used only when READER=ai is set. */
export const getExtractor = (): Extractor => (process.env.READER === "ai" ? createAiExtractor() : ruleExtractor);
