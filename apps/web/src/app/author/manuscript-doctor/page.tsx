import type { Metadata } from "next";
import { LocalManuscriptDoctor } from "@/components/local-manuscript-doctor";

export const metadata: Metadata = {
  title: "Local Manuscript Doctor",
  description: "Private browser-based manuscript structure and repetition checks.",
};

export default function ManuscriptDoctorPage() {
  return <LocalManuscriptDoctor />;
}
