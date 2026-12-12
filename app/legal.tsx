import Link from "next/link";
import type { ReactNode } from "react";

export default function Legal({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <main
      style={{
        maxWidth: 680,
        margin: "0 auto",
        padding: "24px 20px 64px",
        lineHeight: 1.65,
      }}
    >
      <Link href="/" style={{ color: "var(--link)" }}>
        &larr; Back to Inkwell
      </Link>
      <h1 style={{ fontSize: "2rem", letterSpacing: "-0.03em", margin: "16px 0 4px" }}>
        {title}
      </h1>
      <p style={{ color: "var(--muted)", margin: "0 0 24px" }}>Last updated: {updated}</p>
      {children}
    </main>
  );
}