"use client";

import Link from "next/link";
import { useState } from "react";
import { canPublish, checkDraft } from "@/lib/checks";
import { FIELDS, SAMPLE_MESSAGE, type FieldKey, type Reading } from "@/lib/listing";

async function post(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data;
}

export function ListingDesk() {
  const [message, setMessage] = useState(SAMPLE_MESSAGE);
  const [result, setResult] = useState<Reading | null>(null);
  const [confirmed, setConfirmed] = useState<FieldKey[]>([]);
  const [publishedId, setPublishedId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const issues = result ? checkDraft(result.draft, result.conflicts, confirmed) : [];
  const openConflicts = result?.conflicts.filter(({ field }) => !confirmed.includes(field)) ?? [];

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const read = () =>
    run(async () => {
      setResult(await post("/api/extract", { message }));
      setConfirmed([]);
      setPublishedId(null);
    });

  const publish = () =>
    run(async () => {
      const { id } = await post("/api/listings", { readingId: result?.id, draft: result?.draft, confirmed });
      setPublishedId(id);
    });

  function setField(key: FieldKey, value: string) {
    if (result) setResult({ ...result, draft: { ...result.draft, [key]: value } });
  }

  function confirm(field: FieldKey, value: string) {
    setField(field, value);
    setConfirmed([...confirmed, field]);
  }

  return (
    <div className="two">
      <section className="card">
        <label className="title" htmlFor="message">Seller&apos;s message</label>
        <textarea id="message" rows={15} value={message} onChange={(event) => setMessage(event.target.value)} />
        <div className="row">
          <button onClick={read} disabled={busy || !message.trim()}>{busy ? "Working..." : "Read details"}</button>
        </div>
        {result && <span className="soft">Read by {result.reader === "ai" ? "an AI model" : "text rules"}. Check every value.</span>}
      </section>

      <div className="stack">
        {error && <p className="issue error" role="alert">{error}</p>}
        {!result && <section className="card">Choose &quot;Read details&quot; to see the listing and its checks.</section>}
        {result && (
          <>
            <section className="card">
              <h2>Checks</h2>
              <div aria-live="polite">
                {issues.length === 0 && <p className="issue">All required details are present and agree.</p>}
                {issues.map((issue) => (
                  <p className={`issue ${issue.level}`} key={issue.text}>{issue.text}</p>
                ))}
              </div>
              {openConflicts.map(({ field, values }) => (
                <div className="row" key={field}>
                  <span>Confirmed with the seller:</span>
                  {values.map((value) => (
                    <button className="plain" key={value} onClick={() => confirm(field, value)}>{value}</button>
                  ))}
                </div>
              ))}
              {publishedId === null ? (
                <button onClick={publish} disabled={busy || !canPublish(issues)}>Approve and publish</button>
              ) : (
                <p className="issue" role="status">
                  Published. <Link href={`/aircraft/${publishedId}`}>View the listing</Link>
                </p>
              )}
            </section>
            <section className="card">
              <h2>Listing details</h2>
              {FIELDS.map(({ key, label }) => (
                <div className="field" key={key}>
                  <label htmlFor={key}>{label}</label>
                  <input
                    id={key}
                    value={result.draft[key]}
                    placeholder="Not found"
                    readOnly={publishedId !== null}
                    onChange={(event) => setField(key, event.target.value)}
                    aria-describedby={result.sources[key] ? `${key}-source` : undefined}
                  />
                  {result.sources[key] && (
                    <span className="source" id={`${key}-source`}>From the message: {result.sources[key].map((text) => `"${text}"`).join(" and ")}</span>
                  )}
                </div>
              ))}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
