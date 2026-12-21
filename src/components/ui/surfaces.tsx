import Link from "next/link";
import type { ReactNode } from "react";

export function Card({ children, tone = "surface" }: {
  children: ReactNode;
  tone?: "surface" | "blue" | "teal" | "amber";
}) {
  return <section className={`card card--${tone}`}>{children}</section>;
}

export function ActionLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="action">{children}</Link>;
}
