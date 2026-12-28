import { canPublish, checkDraft, parseDraft } from "@/lib/checks";
import { getStore } from "@/lib/db";
import { FIELDS } from "@/lib/listing";
import { isReadingId, readBody } from "@/lib/request";

export async function POST(request: Request) {
  const body = await readBody(request);
  const store = await getStore();
  const reading = isReadingId(body?.readingId) ? await store.getReading(body.readingId) : null;
  if (!reading) {
    return Response.json({ error: "Read the seller's message first, then publish." }, { status: 400 });
  }

  // Never trust the browser: take the conflicts from the saved reading and run every check again here.
  const draft = parseDraft(body?.draft);
  const sent: unknown[] = Array.isArray(body?.confirmed) ? body.confirmed : [];
  const confirmed = FIELDS.map((field) => field.key).filter((key) => sent.includes(key));
  const issues = checkDraft(draft, reading.conflicts, confirmed);
  if (!canPublish(issues)) {
    return Response.json({ error: "The listing still has problems to fix.", issues }, { status: 422 });
  }

  const id = await store.publish(draft, reading.message);
  if (id === null) {
    return Response.json({ error: "An aircraft with this registration is already listed." }, { status: 409 });
  }
  return Response.json({ id }, { status: 201 });
}
