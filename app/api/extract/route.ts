import { getStore } from "@/lib/db";
import { getExtractor } from "@/lib/reader";
import { isMessage, MAX_MESSAGE, readBody } from "@/lib/request";

export async function POST(request: Request) {
  const message = (await readBody(request))?.message;
  if (!isMessage(message)) {
    return Response.json({ error: `Send a message of 1 to ${MAX_MESSAGE} characters.` }, { status: 400 });
  }

  const extractor = getExtractor();
  let extraction;
  try {
    extraction = await extractor.extract(message);
  } catch (cause) {
    console.error("Reading failed:", cause instanceof Error ? cause.message : cause);
    return Response.json({ error: "The message could not be read. Try again in a moment." }, { status: 502 });
  }

  const id = await (await getStore()).saveReading(message, extractor.name, extraction);
  return Response.json({ id, reader: extractor.name, ...extraction });
}
