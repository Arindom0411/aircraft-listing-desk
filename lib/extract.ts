import type { Conflict, Extraction, Sources } from "@/lib/listing";
import { sentenceWith } from "@/lib/source";

/** Anything that turns a seller's message into listing fields. */
export interface Extractor {
  name: "rules" | "ai";
  extract(message: string): Promise<Extraction>;
}

const plain = (n: string) => n.replace(/,/g, "");

/** Simple text rules. Free, needs no API key, but only understands messages written like the sample. */
export const ruleExtractor: Extractor = {
  name: "rules",
  async extract(message) {
    const sources: Sources = {};
    const find = (field: keyof Sources, pattern: RegExp) => {
      const match = message.match(pattern);
      const value = match?.[1]?.trim() ?? "";
      if (match && value) sources[field] = [...new Set([...(sources[field] ?? []), sentenceWith(message, match[0])])];
      return value;
    };

    const totalTime = plain(find("airframeHours", /total time\s+([\d,]+)/i));
    const logbook = plain(find("airframeHours", /airframe\s+([\d,]+)/i));
    const conflicts: Conflict[] = [];
    if (totalTime && logbook && totalTime !== logbook) {
      conflicts.push({ field: "airframeHours", values: [totalTime, logbook] });
    }

    return {
      draft: {
        year: find("year", /\b((?:19|20)\d\d)\b/),
        model: find("model", /\b(?:19|20)\d\d\s+([A-Z][^,\n.]+)/),
        registration: find("registration", /\breg(?:istration)?\s+([A-Z0-9-]+)/i).toUpperCase(),
        location: find("location", /based in\s+([^.\n]+)/i),
        airframeHours: totalTime || logbook,
        engineHours: plain(find("engineHours", /engine\s+([\d,]+)/i)),
        price: plain(find("price", /\$\s?([\d,]+)/)),
        annual: find("annual", /annual(?: inspection)?(?: done| completed)?(?: in|:)?\s+((?:[A-Z][a-z]+ )?\d{4})/i),
        damage: find("damage", /(no damage[^.,\n]*)/i) || find("damage", /damage(?: history)?:\s*([^.\n]+)/i),
      },
      conflicts,
      sources,
    };
  },
};
