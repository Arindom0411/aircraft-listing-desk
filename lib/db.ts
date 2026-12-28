import { PGlite } from "@electric-sql/pglite";
import { createStore, type Store } from "@/lib/store";

// One database for the whole process. Next.js reloads modules in development, so it is kept on globalThis.
const shared = globalThis as unknown as { store?: Promise<Store> };

export function getStore(): Promise<Store> {
  shared.store ??= PGlite.create("./.data").then(createStore);
  return shared.store;
}
