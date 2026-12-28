import { PGlite } from "@electric-sql/pglite";
import { expect, test } from "vitest";
import { canPublish, checkDraft, parseDraft } from "@/lib/checks";
import { ruleExtractor } from "@/lib/extract";
import { SAMPLE_MESSAGE, type Draft } from "@/lib/listing";
import { createStore } from "@/lib/store";

const ready: Draft = {
  year: "2006", model: "Cessna 172S", registration: "N0172S", location: "Tulsa, Oklahoma",
  airframeHours: "3240", engineHours: "", price: "289000", annual: "May 2026", damage: "",
};

test("reads the sample message and finds the conflicting hours", async () => {
  const { draft, conflicts } = await ruleExtractor.extract(SAMPLE_MESSAGE);
  expect(draft).toEqual({ ...ready, airframeHours: "3420", engineHours: "1180", annual: "" });
  expect(conflicts).toEqual([{ field: "airframeHours", values: ["3420", "3240"] }]);
});

test("blocks publishing until the conflict and the missing inspection are fixed", async () => {
  const { draft, conflicts } = await ruleExtractor.extract(SAMPLE_MESSAGE);
  const errors = checkDraft(draft, conflicts, []).filter((issue) => issue.level === "error");
  expect(errors.map((issue) => issue.field)).toEqual(["airframeHours", "annual"]);

  const withInspection = { ...draft, annual: "May 2026" };
  expect(canPublish(checkDraft(withInspection, conflicts, []))).toBe(false);
  expect(canPublish(checkDraft(withInspection, conflicts, ["airframeHours"]))).toBe(true);
});

test("a price in words is an error, and missing damage history is only a warning", () => {
  expect(canPublish(checkDraft({ ...ready, price: "call me" }, [], []))).toBe(false);
  expect(checkDraft(ready, [], []).map((issue) => issue.level)).toEqual(["warning"]);
});

test("request data keeps only known fields that contain text", () => {
  const draft = parseDraft({ year: 2006, model: " Cessna ", admin: "yes" });
  expect(draft.year).toBe("");
  expect(draft.model).toBe("Cessna");
  expect(draft).not.toHaveProperty("admin");
});

test("saves, searches, and refuses the same registration twice", async () => {
  const store = await createStore(await PGlite.create());
  const id = await store.publish(ready, "message");
  expect(await store.get(id!)).toMatchObject({ model: "Cessna 172S", airframeHours: 3240, engineHours: null, damage: "Not stated" });
  expect(await store.search("tulsa")).toHaveLength(1);
  expect(await store.search("%")).toHaveLength(0);
  expect(await store.search("", 100_000)).toHaveLength(0);
  expect(await store.publish({ ...ready, registration: "n0172s" }, "message")).toBeNull();
});
