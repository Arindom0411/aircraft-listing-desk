# Aircraft Listing Desk

Turns a seller's messy message into a checked aircraft listing. A person approves it before anything is published.

> A personal project. All sellers, aircraft and messages are made up.

![Checks on a seller's message](docs/screenshots/checks.png)

## The problem

Sellers send aircraft details as free text. Details are often missing, or two parts of the message disagree. Somebody has to read, retype and check everything, and one wrong number can mislead a buyer.

## What it does

- **Fills in the listing.** Paste a message and get the fields, each with the sentence it came from.
- **Reads in two ways.** Simple text rules, which are free, or an AI model for messages written in different styles.
- **Rejects invented values.** A value from the AI is dropped when it is not in the message.
- **Finds problems.** Missing details, wrong numbers and conflicting airframe hours are flagged.
- **Waits for a person.** Publishing is locked until the errors are fixed, and the server repeats every check.
- **Shows the result.** Approved aircraft appear in a marketplace with search and a price filter. The same registration cannot be listed twice.

![Marketplace](docs/screenshots/marketplace.png)

## How it works

```
Seller's message → text rules or AI → fixed checks → a person approves → server checks again → marketplace
```

The [specification](docs/spec.md) lists every rule, and the [architecture notes](docs/architecture.md) explain the main decisions.

## Accuracy

Measured on 20 made-up messages in different styles ([data/messages.ts](data/messages.ts)). A field is right only when the value matches the correct answer, or is left empty because the message does not state it.

| Field | Text rules | AI (`claude-opus-5-6`) |
|---|---|---|
| Year | 18/20 | 20/20 |
| Make and model | 12/20 | 20/20 |
| Registration | 13/20 | 20/20 |
| Location | 9/20 | 19/20 |
| Airframe hours | 12/20 | 20/20 |
| Engine hours since overhaul | 13/20 | 20/20 |
| Asking price (USD) | 14/20 | 19/20 |
| Last annual inspection | 16/20 | 20/20 |
| Damage history | 16/20 | 20/20 |
| Conflicting hours handled | 18/20 | 20/20 |
| **All fields** | **68%** | **99%** |

One run, December 2026. This is a small set of made-up messages, so real messages may score lower, and the AI can answer a little differently each time.

The two AI misses:

- **Price:** "dropped from $189,000 to $174,000" gave the old price first. The app also flagged the two prices as a conflict, so it could not be published until a person confirmed the price.
- **Location:** it gave "a grass strip near Lancaster, Pennsylvania" where the correct answer was "Lancaster, Pennsylvania".

To repeat the test, run `npm run measure -- --ai` with an API key. It costs money.

## What it can't do

- **It doesn't replace the editor.** The AI can still pick the wrong number from a message, so a person checks every listing.
- **There is no login.** It is a working demo to run on your own computer, not to put online.
- **The database is local.** It uses PGlite, which is PostgreSQL running inside the app, and saves data in `.data/`.
- **Messages leave your computer in AI mode.** They go to the AI provider, Anthropic. The text rules send nothing.

## Run it

You need Node.js LTS. No API key is needed for the text rules.

```
npm install
npm run dev
```

Open http://localhost:3000 and choose **Check a listing**.

To use the AI reader, copy `.env.example` to `.env.local`, set `READER=ai` and add an [API key](https://platform.claude.com). This costs money for each message.

To run the tests and checks:

```
npm test
npm run typecheck
npm run build
```

On Windows, if PowerShell blocks `npm`, use `npm.cmd` in the same commands. If the tests say "failed to find the current suite", open the folder with a capital drive letter: `cd C:\...`, not `cd c:\...`.

## Built with

Next.js, React, TypeScript, PostgreSQL (PGlite), Vitest, and the Claude API for the optional AI reader.
