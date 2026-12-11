import type { Metadata } from "next";
import { notFound } from "next/navigation";
import View from "./view";

export const metadata: Metadata = { title: "Components", robots: { index: false, follow: false } };

/** The real UI components on the real tokens. Hidden in production unless NEXT_PUBLIC_ENABLE_DESIGN=1. */
export default function Page() {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_ENABLE_DESIGN !== "1") notFound();
  return <View />;
}
