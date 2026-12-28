export const MAX_MESSAGE = 20_000;

/** Reads a JSON object from a request. Returns null when the body is not one. */
export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return typeof body === "object" && body !== null ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const isReadingId = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

export const isMessage = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "" && value.length <= MAX_MESSAGE;
