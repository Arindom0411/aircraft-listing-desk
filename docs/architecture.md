# Architecture

```mermaid
flowchart LR
  B[Browser: listing desk] -->|message| E["POST /api/extract"]
  E --> X[Extractor: text rules or AI]
  E -->|save reading| S
  B -->|reading id, draft, confirmed| P["POST /api/listings"]
  S -->|saved conflicts| P
  P --> C[checkDraft]
  C -->|no errors| S[store]
  S --> D[(PGlite)]
  M[Marketplace pages] --> S
```

| File | Job |
|---|---|
| `lib/listing.ts` | Field list and types used everywhere |
| `lib/extract.ts` | The `Extractor` interface and the text rules |
| `lib/ai-extract.ts` | Asks the AI model, and rejects values that are not in the message |
| `lib/reader.ts` | Chooses text rules or AI from the `READER` setting |
| `lib/source.ts` | Finds numbers and sentences in a message |
| `lib/checks.ts` | Fixed rules that find errors and warnings |
| `lib/request.ts` | Reads and limits incoming request data |
| `lib/store.ts` | Table and all SQL |
| `lib/db.ts` | Opens one database for the process |
| `data/messages.ts`, `scripts/measure.ts` | 20 example messages, and the script that measures accuracy |
| `app/api/` | Checks requests and returns JSON |
| `app/desk/` | Screen for the editor |
| `app/page.tsx`, `app/aircraft/` | Pages for the buyer |

## Decisions

- **AI and rules are separate.** A model can misread, but rules give the same answer every time and can be tested.
- **The server saves each reading and checks against it when publishing.** Otherwise a changed request could hide a conflict. Reading again would not be safe, because an AI model can give different results on two calls.
- **The AI must quote the message for every value.** The code then checks that the quote is in the message and the value is in the quote. This stops invented values, but the AI can still pick the wrong number from the message, so a person checks.
- **If the AI fails, the app shows an error.** It does not switch to the text rules silently, because the editor should know what read the message.
- **PGlite first.** It needs no installation or account and uses PostgreSQL's SQL. Moving to a hosted PostgreSQL mostly means changing `lib/db.ts` and the database type in `lib/store.ts`.
- **The original message is saved with the listing**, so that a detail can be traced back to it.
