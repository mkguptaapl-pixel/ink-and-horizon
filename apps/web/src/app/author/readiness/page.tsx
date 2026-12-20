import type { Metadata } from "next";
import { PublishingReadinessCheck } from "@/components/publishing-readiness-check";

export const metadata: Metadata = {
  title: "Publishing Readiness Check",
  description: "A practical self-assessment checklist for preparing a book for publishing.",
};

export default function PublishingReadinessPage() {
  return <PublishingReadinessCheck />;
}
