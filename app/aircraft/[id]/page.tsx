import { notFound } from "next/navigation";
import { Fragment } from "react";
import { getStore } from "@/lib/db";

export default async function AircraftPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = /^\d{1,9}$/.test(id) ? await (await getStore()).get(Number(id)) : null;
  if (!listing) notFound();

  const rows = [
    ["Registration", listing.registration],
    ["Airframe hours", listing.airframeHours.toLocaleString("en-US")],
    ["Engine hours since overhaul", listing.engineHours?.toLocaleString("en-US") ?? "Not stated"],
    ["Last annual inspection", listing.annual],
    ["Damage history", listing.damage],
    ["Location", listing.location],
  ];

  return (
    <article className="card">
      <h1>{listing.year} {listing.model}</h1>
      <p className="price">${listing.price.toLocaleString("en-US")}</p>
      <dl>
        {rows.map(([label, value]) => (
          <Fragment key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </Fragment>
        ))}
      </dl>
    </article>
  );
}
