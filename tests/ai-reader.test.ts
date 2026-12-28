import { PGlite } from "@electric-sql/pglite";
import { expect, test, vi } from "vitest";
import { EXAMPLES } from "@/data/messages";
import { createAiExtractor } from "@/lib/ai-extract";
import { FIELDS, SAMPLE_MESSAGE } from "@/lib/listing";
import { includesText, numbersIn } from "@/lib/source";
import { createStore } from "@/lib/store";

// The model's answer is written by hand here, so these tests need no key and no network.
const read = (message: string, details: unknown) =>
  createAiExtractor(async () => JSON.stringify({ details })).extract(message);

test("keeps values that are in the message, with the sentence they came from", async () => {
  const { draft, sources } = await read("Nice plane. Asking $289k.", [{ field: "price", value: "289000", quote: "$289k" }]);
  expect(draft.price).toBe("289000");
  expect(sources.price).toEqual(["Asking $289k."]);
});

test("rejects invented values, invented quotes and unknown fields", async () => {
  const { draft, sources } = await read(SAMPLE_MESSAGE, [
    { field: "annual", value: "May 2026", quote: "Annual done May 2026" },
    { field: "price", value: "1", quote: "Asking $289,000" },
    { field: "location", value: "Dallas", quote: "based in Tulsa, Oklahoma" },
    { field: "admin", value: "yes", quote: "Hi" },
    null,
  ]);
  expect(Object.values(draft).join("")).toBe("");
  expect(sources).toEqual({});
});

test("reports two different hours as a conflict", async () => {
  const { conflicts, sources } = await read(SAMPLE_MESSAGE, [
    { field: "airframeHours", value: "3420", quote: "Total time 3,420 hours" },
    { field: "airframeHours", value: "3240", quote: "airframe 3,240 hours" },
  ]);
  expect(conflicts).toEqual([{ field: "airframeHours", values: ["3420", "3240"] }]);
  expect(sources.airframeHours).toHaveLength(2);
});

test("an answer that is not JSON is an error, not an empty listing", async () => {
  await expect(createAiExtractor(async () => "Sorry").extract("message")).rejects.toThrow();
});

test("the 20 examples use sample registrations and their answers are really in the message", () => {
  expect(EXAMPLES).toHaveLength(20);
  for (const { message, expected } of EXAMPLES) {
    expect(expected.registration).toMatch(/^N0/);
    for (const { key, numeric } of FIELDS) {
      const value = expected[key];
      if (value) expect(numeric ? numbersIn(message).includes(Number(value)) : includesText(message, value), `${key}: ${value}`).toBe(true);
    }
  }
});

test("the server publishes against the saved reading, not what the browser sends", async () => {
  const store = await createStore(await PGlite.create());
  vi.doMock("@/lib/db", () => ({ getStore: async () => store }));
  vi.stubEnv("READER", "rules");
  const extract = (await import("@/app/api/extract/route")).POST;
  const publish = (await import("@/app/api/listings/route")).POST;
  const send = (handler: typeof publish, body: unknown) =>
    handler(new Request("http://localhost", { method: "POST", body: JSON.stringify(body) }));

  const reading = await (await send(extract, { message: SAMPLE_MESSAGE })).json();
  const body = { readingId: reading.id, draft: { ...reading.draft, annual: "May 2026" }, conflicts: [], confirmed: [] };

  expect((await send(publish, { ...body, readingId: "made-up" })).status).toBe(400);
  expect((await send(publish, { ...body, readingId: crypto.randomUUID() })).status).toBe(400);
  expect((await send(publish, body)).status).toBe(422);
  expect((await send(publish, { ...body, confirmed: ["airframeHours"] })).status).toBe(201);
  expect((await send(publish, { ...body, confirmed: ["airframeHours"] })).status).toBe(409);
});
