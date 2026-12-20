import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SampleEbookReader from "@/components/sample-ebook-reader";

export const metadata: Metadata = {
  title: "The Quiet Archive — ORVANIA Sample Reader",
  description: "Preview the ORVANIA eBook reading experience.",
};

export default async function ReaderBookPage({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = await params;
  if (bookId !== "sample-preview") notFound();
  return <SampleEbookReader />;
}
