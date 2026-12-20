import type { Metadata } from "next";
import { CoverStudio } from "@/components/cover-studio";
export const metadata: Metadata = { title: "Book Design Studio" };
export default function DesignPage(){ return <CoverStudio/>; }
