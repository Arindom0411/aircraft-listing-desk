// Measures how often each reader finds the right value.
//   npm run measure            text rules only, free
//   npm run measure -- --ai    text rules and the AI model, costs money
import { EXAMPLES, same } from "@/data/messages";
import { createAiExtractor, MODEL } from "@/lib/ai-extract";
import { ruleExtractor, type Extractor } from "@/lib/extract";
import { FIELDS, type Extraction } from "@/lib/listing";

const AT_ONCE = 5; // messages read at the same time

async function readAll(extractor: Extractor): Promise<(Extraction | null)[]> {
  const results: (Extraction | null)[] = [];
  for (let start = 0; start < EXAMPLES.length; start += AT_ONCE) {
    const group = EXAMPLES.slice(start, start + AT_ONCE).map(({ message }, index) =>
      extractor.extract(message).catch((cause: unknown) => {
        console.error(`Message ${start + index + 1} failed:`, cause instanceof Error ? cause.message : cause);
        return null; // a failed reading counts as wrong for every field
      }),
    );
    results.push(...(await Promise.all(group)));
  }
  return results;
}

function score(results: (Extraction | null)[]): number[] {
  const perField = FIELDS.map(({ key }) =>
    EXAMPLES.filter((example, i) => { const result = results[i]; return result !== null && same(key, example, result.draft[key]); }).length,
  );
  const conflicts = EXAMPLES.filter((example, i) => {
    const values = results[i]?.conflicts.find(({ field }) => field === "airframeHours")?.values ?? [];
    return results[i] !== null && [...values].sort().join() === [...(example.hoursConflict ?? [])].sort().join();
  }).length;
  return [...perField, conflicts];
}

async function main() {
  const readers: [string, Extractor][] = [["Text rules", ruleExtractor]];
  if (process.argv.includes("--ai")) readers.push([MODEL, createAiExtractor()]);

  const scores: number[][] = [];
  for (const [, extractor] of readers) scores.push(score(await readAll(extractor)));

  const total = EXAMPLES.length;
  console.log(`| Field | ${readers.map(([name]) => name).join(" | ")} |\n|---|${readers.map(() => "---|").join("")}`);
  [...FIELDS.map((field) => field.label), "Conflicting hours handled"].forEach((label, row) => {
    console.log(`| ${label} | ${scores.map((column) => `${column[row]}/${total}`).join(" | ")} |`);
  });
  const all = scores.map((column) => Math.round((100 * column.slice(0, FIELDS.length).reduce((a, b) => a + b, 0)) / (total * FIELDS.length)));
  console.log(`| **All fields** | ${all.map((percent) => `**${percent}%**`).join(" | ")} |`);
}

main();
