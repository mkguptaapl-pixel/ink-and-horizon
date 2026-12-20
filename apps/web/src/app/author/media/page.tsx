import type { Metadata } from "next";
import { MediaProductionWorkspace } from "@/components/media-production-workspace";

export const metadata: Metadata = {
  title: "Media Production Desk",
  description: "Prepare local audiobook and video-book production plans for ORVANIA editions.",
};

export default function AuthorMediaPage() {
  return <MediaProductionWorkspace />;
}
