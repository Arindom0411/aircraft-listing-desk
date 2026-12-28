import Link from "next/link";
import { getStore } from "@/lib/db";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Marketplace({ searchParams }: Props) {
  const params = await searchParams;
  const text = typeof params.q === "string" ? params.q.trim() : "";
  const max = typeof params.max === "string" && /^\d{1,12}$/.test(params.max) ? params.max : "";
  const listings = await (await getStore()).search(text, max ? Number(max) : undefined);

  return (
    <>
      <h1>Aircraft for sale</h1>
      <form className="row">
        <label>Search make, model or place<input type="search" name="q" defaultValue={text} /></label>
        <label>Highest price (USD)<input type="number" name="max" min="0" defaultValue={max} /></label>
        <button>Search</button>
      </form>
      {listings.length === 0 ? (
        <p>
          {text || max ? "No aircraft match. Try a wider search." : "There are no listings yet."}{" "}
          <Link href="/desk">Check and publish one</Link>
        </p>
      ) : (
        <div className="grid">
          {listings.map((item) => (
            <article className="card" key={item.id}>
              <h2><Link href={`/aircraft/${item.id}`}>{item.year} {item.model}</Link></h2>
              <p className="price">${item.price.toLocaleString("en-US")}</p>
              <span className="soft">{item.airframeHours.toLocaleString("en-US")} hours, {item.location}</span>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
