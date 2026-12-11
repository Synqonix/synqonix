import type { Metadata } from "next";
import { notFound } from "next/navigation";
import View from "./view";

export const metadata: Metadata = { title: "Design preview", robots: { index: false, follow: false } };

/** A visual direction preview. Hidden in production unless NEXT_PUBLIC_ENABLE_DESIGN=1. */
export default function Page() {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_ENABLE_DESIGN !== "1") notFound();
  return <View />;
}
