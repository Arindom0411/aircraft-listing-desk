import { ListingDesk } from "./listing-desk";

export default function DeskPage() {
  return (
    <>
      <h1>Check a seller&apos;s listing</h1>
      <p className="soft">Paste the seller&apos;s message, fix the problems, then approve it.</p>
      <ListingDesk />
    </>
  );
}
