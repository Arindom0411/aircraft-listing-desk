// Small helpers that connect a value to the place in the message it came from.

const flat = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();

/** True when `part` appears in `text`. Capital letters and line breaks do not matter. */
export const includesText = (text: string, part: string) => flat(part) !== "" && flat(text).includes(flat(part));

/** Every number written in a text: "3,420" gives 3420 and "$289k" gives 289000. */
export function numbersIn(text: string): number[] {
  const units: Record<string, number> = { k: 1_000, thousand: 1_000, m: 1_000_000, million: 1_000_000 };
  return [...text.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|m|million)?(?![a-z])/gi)].map(([, digits, unit]) =>
    Math.round(Number(digits.replace(/,/g, "")) * (units[unit?.toLowerCase()] ?? 1) * 100) / 100,
  );
}

/** The sentence or line that contains `part`, or `part` itself when it covers more than one. */
export function sentenceWith(message: string, part: string): string {
  const sentences = message.split(/\n+|(?<=[.!?])\s+/).map((sentence) => sentence.trim());
  return sentences.find((sentence) => includesText(sentence, part)) ?? part.trim();
}
