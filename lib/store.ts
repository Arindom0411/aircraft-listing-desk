import type { PGlite } from "@electric-sql/pglite";
import type { Conflict, Draft, Extraction, Listing } from "@/lib/listing";

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS readings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message TEXT NOT NULL,
    reader TEXT NOT NULL,
    extraction JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS listings (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL,
    model TEXT NOT NULL,
    registration TEXT NOT NULL UNIQUE,
    location TEXT NOT NULL,
    airframe_hours INTEGER NOT NULL,
    engine_hours INTEGER,
    price INTEGER NOT NULL,
    annual TEXT NOT NULL,
    damage TEXT NOT NULL,
    source_message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`;

const COLUMNS = `id, year, model, registration, location, airframe_hours AS "airframeHours",
  engine_hours AS "engineHours", price, annual, damage`;

export async function createStore(db: PGlite) {
  await db.exec(SCHEMA);

  return {
    async search(text = "", maxPrice?: number): Promise<Listing[]> {
      const { rows } = await db.query<Listing>(
        `SELECT ${COLUMNS} FROM listings
         WHERE strpos(lower(year || ' ' || model || ' ' || location), lower($1::text)) > 0
           AND ($2::bigint IS NULL OR price <= $2::bigint)
         ORDER BY price, id`,
        [text, maxPrice ?? null],
      );
      return rows;
    },

    async get(id: number): Promise<Listing | null> {
      const { rows } = await db.query<Listing>(`SELECT ${COLUMNS} FROM listings WHERE id = $1`, [id]);
      return rows[0] ?? null;
    },

    /** Keeps what was read from a message, so that publishing is checked against the same result. */
    async saveReading(message: string, reader: string, extraction: Extraction): Promise<string> {
      const { rows } = await db.query<{ id: string }>(
        "INSERT INTO readings (message, reader, extraction) VALUES ($1, $2, $3::jsonb) RETURNING id",
        [message, reader, JSON.stringify(extraction)],
      );
      return rows[0].id;
    },

    async getReading(id: string): Promise<{ message: string; conflicts: Conflict[] } | null> {
      const { rows } = await db.query<{ message: string; conflicts: Conflict[] }>(
        "SELECT message, extraction->'conflicts' AS conflicts FROM readings WHERE id = $1",
        [id],
      );
      return rows[0] ?? null;
    },

    /** Saves a draft that has already passed checkDraft. Returns null if the registration is already listed. */
    async publish(draft: Draft, sourceMessage: string): Promise<number | null> {
      const { rows } = await db.query<{ id: number }>(
        `INSERT INTO listings (year, model, registration, location, airframe_hours, engine_hours, price, annual, damage, source_message)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (registration) DO NOTHING RETURNING id`,
        [
          Number(draft.year), draft.model, draft.registration.toUpperCase(), draft.location || "Not stated",
          Number(draft.airframeHours), draft.engineHours ? Number(draft.engineHours) : null,
          Number(draft.price), draft.annual, draft.damage || "Not stated", sourceMessage,
        ],
      );
      return rows[0]?.id ?? null;
    },
  };
}

export type Store = Awaited<ReturnType<typeof createStore>>;
