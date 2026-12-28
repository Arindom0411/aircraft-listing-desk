import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aircraft Listing Desk",
  description: "Turns a seller's message into a checked aircraft listing.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <strong>Aircraft Listing Desk</strong>
          <nav>
            <Link href="/">Marketplace</Link>
            <Link href="/desk">Check a listing</Link>
          </nav>
          <span className="note">Demo with sample data</span>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
