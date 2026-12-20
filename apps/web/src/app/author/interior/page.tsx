import type { Metadata } from "next";
import { InteriorStudio } from "@/components/interior-studio";
export const metadata: Metadata = { title: "Interior Formatter" };
export default function InteriorPage(){ return <InteriorStudio/>; }
