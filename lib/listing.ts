// The shape of a listing while it is being checked. Values stay as text until they pass the checks.
export const FIELDS = [
  { key: "year", label: "Year", required: true, numeric: true },
  { key: "model", label: "Make and model", required: true, numeric: false },
  { key: "registration", label: "Registration", required: true, numeric: false },
  { key: "location", label: "Location", required: false, numeric: false },
  { key: "airframeHours", label: "Airframe hours", required: true, numeric: true },
  { key: "engineHours", label: "Engine hours since overhaul", required: false, numeric: true },
  { key: "price", label: "Asking price (USD)", required: true, numeric: true },
  { key: "annual", label: "Last annual inspection", required: true, numeric: false },
  { key: "damage", label: "Damage history", required: false, numeric: false },
] as const;

export type FieldKey = (typeof FIELDS)[number]["key"];
export type Draft = Record<FieldKey, string>;
export type Conflict = { field: FieldKey; values: string[] };
/** The sentences in the message that each value came from. */
export type Sources = Partial<Record<FieldKey, string[]>>;
export type Extraction = { draft: Draft; conflicts: Conflict[]; sources: Sources };
/** An extraction after the server has saved it. */
export type Reading = Extraction & { id: string; reader: "rules" | "ai" };
export type Issue = { level: "error" | "warning"; field: FieldKey; text: string };

export type Listing = {
  id: number;
  year: number;
  model: string;
  registration: string;
  location: string;
  airframeHours: number;
  engineHours: number | null;
  price: number;
  annual: string;
  damage: string;
};

export const SAMPLE_MESSAGE = `Hi, I want to list my plane.

2006 Cessna 172S, reg N0172S, based in Tulsa, Oklahoma.
Total time 3,420 hours. Engine 1,180 hours since overhaul.
Asking $289,000.

Always hangared, flown weekly, very clean inside.

From the logbook page: airframe 3,240 hours.

Photos to follow. Thanks, Sam`;
