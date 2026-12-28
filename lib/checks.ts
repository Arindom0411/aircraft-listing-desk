import { FIELDS, type Conflict, type Draft, type FieldKey, type Issue } from "@/lib/listing";

const MAX_INTEGER = 2_147_483_647; // largest value a PostgreSQL integer can hold

/** Fixed rules. The same input always gives the same result. Used in the browser and again on the server. */
export function checkDraft(draft: Draft, conflicts: Conflict[], confirmed: FieldKey[]): Issue[] {
  const issues: Issue[] = [];

  for (const { field, values } of conflicts) {
    if (!confirmed.includes(field)) {
      const label = FIELDS.find((item) => item.key === field)?.label;
      issues.push({ level: "error", field, text: `${label} do not match: ${values.join(" and ")}. Confirm the right value with the seller.` });
    }
  }

  for (const { key, label, required, numeric } of FIELDS) {
    const value = draft[key].trim();
    if (!value) {
      if (required) issues.push({ level: "error", field: key, text: `${label} is missing. Ask the seller.` });
      else if (key === "damage") issues.push({ level: "warning", field: key, text: "Damage history is not stated. Buyers will ask about it." });
    } else if (numeric && (!/^\d+$/.test(value) || Number(value) > MAX_INTEGER)) {
      issues.push({ level: "error", field: key, text: `${label} must be a whole number.` });
    }
  }

  return issues;
}

export const canPublish = (issues: Issue[]) => !issues.some((issue) => issue.level === "error");

/** Turns untrusted request data into a draft with only the known fields. */
export function parseDraft(input: unknown): Draft {
  const source = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const text = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, 200) : "");
  return Object.fromEntries(FIELDS.map(({ key }) => [key, text(source[key])])) as Draft;
}
